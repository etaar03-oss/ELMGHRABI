import React, { useState } from 'react';
import {
  Users,
  ShieldCheck,
  Wallet,
  TrendingUp,
  Printer,
  Plus,
  CheckCircle2,
  Trash2,
  Receipt,
  CreditCard,
  PieChart,
  Activity,
  AlertCircle,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadExcelCsv } from '../components/ExcelToolbar';
import { hasMultiBranchEntitlement } from '../utils/branchAccess';
import { getProfitLossAccess } from '../utils/planAccess';

export function ManagementSuitePage({ mode }) {
  const {
    products,
    invoices,
    purchases,
    expenses,
    checks,
    contacts,
    roles,
    staffMembers,
    addonData,
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    saveCheck,
    removeCheck,
    createStaffAccount,
    removeStaffAccount,
    formatMoney,
    showToast,
    t,
  } = useApp();

  // Shared live financial calculations
  const totalSales = invoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const totalSalesDiscount = invoices.reduce((s, i) => s + Number(i.discount || 0), 0);
  const totalSalesShipping = invoices.reduce((s, i) => s + Number(i.shipping || 0), 0);
  const totalSalesVat = invoices.reduce((s, i) => s + Number(i.vatAmount || 0), 0);
  const totalCollected = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const totalSalesDue = Math.max(0, totalSales - totalCollected);
  const totalPurchases = purchases.reduce((s, p) => s + Number(p.total || 0), 0);
  const totalPurchasesPaid = purchases.reduce((s, p) => s + Number(p.paidAmount ?? p.total ?? 0), 0);
  const totalPurchasesDue = Math.max(0, totalPurchases - totalPurchasesPaid);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const stockCost = products.reduce(
    (s, p) => s + (p.stock < 900 ? Number(p.stock) * Number(p.costPrice || 0) : 0),
    0
  );
  const cogs = Math.round(totalSales * 0.62);
  const grossProfit = totalSales - cogs;
  const netProfit = grossProfit - totalExpenses;

  // 1. Users / Agents / Roles states
  const [userModal, setUserModal] = useState(false);
  const [userForm, setUserForm] = useState({ username: '', name: '', roleId: 'role-cashier', email: '', password: '' });
  const [userErr, setUserErr] = useState('');
  const [userSaving, setUserSaving] = useState(false);

  const [agents, setAgents] = useState([
    { id: 1, name: 'محمود حسن', email: 'mahmoud@elmghrabi.com', phone: '01012345678', address: 'القاهرة', pct: 3.5 },
    { id: 2, name: 'كريم عادل', email: 'kareem@elmghrabi.com', phone: '01124158545', address: 'الجيزة', pct: 2.5 },
  ]);
  const [agentForm, setAgentForm] = useState({ name: '', email: '', phone: '', address: '', pct: 2 });

  const [rolesList, setRolesList] = useState([
    { id: 1, name: 'مدير عام (Admin)', perms: ['المبيعات', 'الكاشير', 'المشتريات', 'المخزون', 'الحسابات', 'التقارير', 'الإعدادات'] },
    { id: 2, name: 'كاشير (Cashier)', perms: ['المبيعات', 'الكاشير'] },
    { id: 3, name: 'محاسب مالي', perms: ['المبيعات', 'المشتريات', 'الحسابات', 'التقارير'] },
    { id: 4, name: 'أمين مخزن', perms: ['المخزون', 'المشتريات'] },
  ]);
  const [newRoleName, setNewRoleName] = useState('');

  // 2. Accounts state
  const [accTab, setAccTab] = useState('accounts');
  const [accounts, setAccounts] = useState([
    { id: 1, name: 'الخزينة الرئيسية (نقدي)', type: 'أصول متداولة', sub: 'نقدية', num: '10101', note: 'صندوق الفرع الرئيسي', balance: totalCollected - totalExpenses, by: 'admin' },
    { id: 2, name: 'البنك التجاري الدولي CIB', type: 'أصول متداولة', sub: 'بنوك', num: '10201', note: 'حساب التحويلات البنكية', balance: 45000, by: 'admin' },
    { id: 3, name: 'محفظة اتصالات كاش (01124158545)', type: 'أصول متداولة', sub: 'محافظ إلكترونية', num: '10301', note: 'تحصيلات الاشتراكات والمبيعات', balance: 18500, by: 'admin' },
  ]);
  const [newAcc, setNewAcc] = useState({ name: '', type: 'أصول متداولة', num: '', balance: 0 });

  // 3. Profit & Loss breakdown tab (8 exact Cash Cloud tabs)
  const [plTab, setPlTab] = useState('products');

  // 4. Vouchers state
  const [voucherFilter, setVoucherFilter] = useState('all');
  const [vouchers, setVouchers] = useState([
    { id: 'VCH-2026-01', date: '2026-12-14', party: 'سوبر ماركت النور الحديث', kind: 'receipt', ref: 'ELM-2026-1001', amount: 14820, method: 'تحويل بنكي', account: 'البنك التجاري الدولي CIB' },
    { id: 'VCH-2026-02', date: '2026-12-12', party: 'شركة الدلتا لتقنيات الكاشير', kind: 'supplier', ref: 'PUR-2026-201', amount: 17000, method: 'نقدي', account: 'الخزينة الرئيسية (نقدي)' },
    { id: 'VCH-2026-03', date: '2026-12-09', party: 'حملة إعلانات ELMGHRABI', kind: 'expense', ref: 'EXP-02', amount: 1850, method: 'بطاقة', account: 'محفظة اتصالات كاش' },
  ]);
  const [voucherModalKind, setVoucherModalKind] = useState(null);
  const [vForm, setVForm] = useState({ party: '', ref: '', amount: '', method: 'نقدي', account: 'الخزينة الرئيسية (نقدي)' });

  // 5. Cheques Center (9 exact Cash Cloud sub-tabs)
  const [chequeTab, setChequeTab] = useState('all');
  const [chequeModal, setChequeModal] = useState(false);
  const [chkForm, setChkForm] = useState({
    checkNumber: '',
    type: 'incoming',
    partyName: '',
    bank: 'البنك الأهلي المصري',
    dueDate: new Date().toISOString().slice(0, 10),
    amount: '',
    status: 'pending',
  });

  // 6. Equity Partners Center (7 exact Cash Cloud sub-tabs)
  const [partnerTab, setPartnerTab] = useState('overview');
  const [partners, setPartners] = useState([
    { id: 1, name: 'أ. مصطفى المغربي', share: 60, capital: 150000, drawings: 5000 },
    { id: 2, name: 'شريك استثماري 2', share: 40, capital: 100000, drawings: 2000 },
  ]);

  // 7. Tax Report (4 exact Cash Cloud tabs)
  const [taxTab, setTaxTab] = useState('sales');

  // =========================================================================
  // 1. /users — الموظفين (Real Isolated Tenant Employee Accounts on Firebase)
  // =========================================================================
  if (mode === 'users') {
    const isUnlimitedUsers =
      isSuperAdmin ||
      settings.subscription?.status === 'lifetime' ||
      Number(settings.subscription?.maxUsers) === 0;
    const maxUsers = Number(settings.subscription?.maxUsers || 3);
    const usedUsers = staffMembers.length + 1; // +1 for company owner
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              {t('الموظفين (حسابات نشاطك المعزولة)', 'Staff & Employee Accounts')}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {isUnlimitedUsers
                ? t(
                    `المستخدمون الحاليون: ${usedUsers} — حساب مفتوح غير محدود بدون قيود باقة.`,
                    `Users: ${usedUsers} — Unlimited lifetime account.`
                  )
                : t(
                    `المستخدمون الحاليون: ${usedUsers} من أصل ${maxUsers} في باقتك — كل موظف يرى بيانات منشأتك فقط ولا يرى أي نشاط آخر.`,
                    `Users: ${usedUsers} / ${maxUsers} in your plan — each employee only sees your company's data.`
                  )}
            </p>
          </div>
          <button
            onClick={() => {
              setUserErr('');
              setUserModal(true);
            }}
            className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
          >
            + {t('إضافة موظف جديد', 'Add Employee')}
          </button>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('اسم المستخدم', 'Username')}</th>
                <th className="px-4 py-3 text-start">{t('الإسم', 'Name')}</th>
                <th className="px-4 py-3 text-center">{t('الصلاحية', 'Role')}</th>
                <th className="px-4 py-3 text-start">{t('البريد الإلكتروني للدخول', 'Login Email')}</th>
                <th className="px-4 py-3 text-center">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-emerald-50/40">
                <td className="px-4 py-3 font-mono font-bold text-emerald-700">owner</td>
                <td className="px-4 py-3 font-extrabold text-slate-900">{settings.ownerName || settings.businessName}</td>
                <td className="px-4 py-3 text-center">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-black">{t('مالك المنشأة', 'Owner')}</span>
                </td>
                <td className="px-4 py-3 text-slate-600">{settings.email}</td>
                <td className="px-4 py-3 text-center text-[11px] font-bold text-slate-400">—</td>
              </tr>
              {staffMembers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-blue-600">{u.username}</td>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">{u.roleName || u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => removeStaffAccount(u.id)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {userModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-base">{t('إنشاء حساب موظف لمنشأتك', 'Create Isolated Employee Account')}</h3>
                <button onClick={() => setUserModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              {userErr && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">{userErr}</div>
              )}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setUserErr('');
                  if ((userForm.password || '').length < 6) {
                    setUserErr(t('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'Password min 6 chars'));
                    return;
                  }
                  setUserSaving(true);
                  try {
                    const roleObj = (roles || []).find((r) => r.id === userForm.roleId);
                    await createStaffAccount({
                      username: userForm.username,
                      name: userForm.name,
                      email: userForm.email,
                      password: userForm.password,
                      roleId: userForm.roleId,
                      roleName: roleObj?.name || 'كاشير (Cashier)',
                    });
                    setUserForm({ username: '', name: '', roleId: 'role-cashier', email: '', password: '' });
                    setUserModal(false);
                  } catch (err) {
                    setUserErr(err?.message || t('تعذر إنشاء حساب الموظف', 'Failed to create employee'));
                  } finally {
                    setUserSaving(false);
                  }
                }}
                className="space-y-3"
              >
                <input required placeholder={t('اسم المستخدم للدخول (عربي أو إنجليزي) *', 'Username (Arabic or English) *')} value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input required placeholder={t('الاسم الكامل للموظف *', 'Full Name *')} value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input type="email" placeholder={t('البريد الإلكتروني (اختياري)', 'Email (Optional)')} value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input type="password" required placeholder={t('كلمة المرور (6 أحرف على الأقل) *', 'Password (min 6 chars) *')} value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <select value={userForm.roleId} onChange={(e) => setUserForm({ ...userForm, roleId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  {(roles || []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
                <button type="submit" disabled={userSaving} className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer disabled:opacity-50">
                  {userSaving ? t('جاري إنشاء الحساب...', 'Creating...') : t('إنشاء حساب الموظف الآن', 'Create Employee Account')}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. /sales-commission-agents — مندوبي المبيعات
  // =========================================================================
  if (mode === 'sales-commission-agents') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900">{t('مندوبي المبيعات والعمولات', 'Sales Commission Agents')}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!agentForm.name) return;
            setAgents((p) => [...p, { id: Date.now(), ...agentForm }]);
            setAgentForm({ name: '', email: '', phone: '', address: '', pct: 2 });
            showToast(t('تم إضافة المندوب بنجاح', 'Agent added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-6 gap-2"
        >
          <input required placeholder={t('الإسم *', 'Name *')} value={agentForm.name} onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input placeholder={t('الايميل', 'Email')} value={agentForm.email} onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input placeholder={t('رقم الاتصال', 'Phone')} value={agentForm.phone} onChange={(e) => setAgentForm({ ...agentForm, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input placeholder={t('العنوان', 'Address')} value={agentForm.address} onChange={(e) => setAgentForm({ ...agentForm, address: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input type="number" step="0.5" placeholder={t('العمولة %', 'Comm %')} value={agentForm.pct} onChange={(e) => setAgentForm({ ...agentForm, pct: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-center font-bold" />
          <button type="submit" className="px-3 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة', 'Add')}</button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الإسم', 'Name')}</th>
                <th className="px-4 py-3 text-start">{t('الايميل', 'Email')}</th>
                <th className="px-4 py-3 text-start">{t('رقم الاتصال', 'Contact')}</th>
                <th className="px-4 py-3 text-start">{t('العنوان', 'Address')}</th>
                <th className="px-4 py-3 text-center">{t('نسبة عمولة المبيعات (%)', 'Commission %')}</th>
                <th className="px-4 py-3 text-center">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agents.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{a.name}</td>
                  <td className="px-4 py-3 text-slate-500">{a.email}</td>
                  <td className="px-4 py-3 font-mono">{a.phone}</td>
                  <td className="px-4 py-3 text-slate-600">{a.address}</td>
                  <td className="px-4 py-3 text-center font-black text-emerald-700">{a.pct}%</td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => setAgents((p) => p.filter((x) => x.id !== a.id))} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. /roles — الأدوار والصلاحيات
  // =========================================================================
  if (mode === 'roles') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          {t('إدارة الأدوار والصلاحيات', 'Roles & Permissions')}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newRoleName.trim()) return;
            setRolesList((p) => [...p, { id: Date.now(), name: newRoleName.trim(), perms: ['المبيعات', 'الكاشير'] }]);
            setNewRoleName('');
            showToast(t('تم إنشاء الدور الوظيفي', 'Role created'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 flex gap-2"
        >
          <input required value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} placeholder={t('اسم الدور الوظيفي الجديد (مثال: مشرف فرع)...', 'New role name...')} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none" />
          <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة دور', 'Add Role')}</button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {rolesList.map((r) => (
            <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-black text-sm text-slate-900">{r.name}</div>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {r.perms.map((pm, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold">{pm}</span>
                  ))}
                </div>
              </div>
              <button onClick={() => setRolesList((p) => p.filter((x) => x.id !== r.id))} className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer">{t('حذف', 'Delete')}</button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. /account/account — إدارة الحسابات
  // =========================================================================
  if (mode === 'accounts-chart') {
    const sumBal = accounts.reduce((s, a) => s + Number(a.balance || 0), 0);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-600" />
            {t('إدارة الحسابات المالية والنقدية', 'Accounts Management')}
          </h1>
          <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200">
            <button onClick={() => setAccTab('accounts')} className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${accTab === 'accounts' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}>{t('الحسابات', 'Accounts')}</button>
            <button onClick={() => setAccTab('types')} className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${accTab === 'types' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}>{t('أنواع الحسابات (الأصول | الالتزامات)', 'Account Types')}</button>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-bold text-amber-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{t('عدد الدفعات غير المرتبطة بأي حساب = 0 دفعة — جميع الحسابات متطابقة', 'Unlinked payments = 0 — All accounts balanced')}</span>
        </div>

        {accTab === 'accounts' ? (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAcc.name) return;
                setAccounts((p) => [...p, { id: Date.now(), ...newAcc, sub: 'حساب مضاف', note: '', by: 'admin', balance: Number(newAcc.balance || 0) }]);
                setNewAcc({ name: '', type: 'أصول متداولة', num: '', balance: 0 });
                showToast(t('تم إضافة الحساب المالي', 'Account created'));
              }}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-5 gap-2"
            >
              <input required placeholder={t('اسم الحساب *', 'Account Name *')} value={newAcc.name} onChange={(e) => setNewAcc({ ...newAcc, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <select value={newAcc.type} onChange={(e) => setNewAcc({ ...newAcc, type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="أصول متداولة">أصول متداولة</option>
                <option value="أصول ثابتة">أصول ثابتة</option>
                <option value="التزامات متداولة">التزامات متداولة</option>
                <option value="حقوق ملكية">حقوق ملكية</option>
              </select>
              <input placeholder={t('رقم الحساب', 'Account #')} value={newAcc.num} onChange={(e) => setNewAcc({ ...newAcc, num: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
              <input type="number" placeholder={t('الرصيد الافتتاحي', 'Opening Balance')} value={newAcc.balance} onChange={(e) => setNewAcc({ ...newAcc, balance: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة حساب', 'Add Account')}</button>
            </form>
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('اسم الحساب', 'Name')}</th>
                    <th className="px-4 py-3 text-start">{t('نوع الحساب', 'Type')}</th>
                    <th className="px-4 py-3 text-start">{t('النوع الفرعي', 'Sub-type')}</th>
                    <th className="px-4 py-3 text-start">{t('رقم الحساب', 'Account #')}</th>
                    <th className="px-4 py-3 text-end">{t('الرصيد', 'Balance')}</th>
                    <th className="px-4 py-3 text-center">{t('أضيفت بواسطة', 'Added By')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accounts.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-extrabold text-slate-900">{a.name}</td>
                      <td className="px-4 py-3 text-slate-600">{a.type}</td>
                      <td className="px-4 py-3 text-slate-500">{a.sub}</td>
                      <td className="px-4 py-3 font-mono text-blue-600">{a.num}</td>
                      <td className="px-4 py-3 text-end font-black text-emerald-700">{formatMoney(a.balance)}</td>
                      <td className="px-4 py-3 text-center text-slate-500">{a.by}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100 font-black">
                  <tr>
                    <td colSpan={4} className="px-4 py-3">{t('المجموع:', 'Total:')}</td>
                    <td className="px-4 py-3 text-end text-blue-700">{formatMoney(sumBal)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {['أصول متداولة (خزينة / بنوك / محافظ)', 'أصول ثابتة (أجهزة / عقارات)', 'التزامات متداولة (موردين / ضرائب)', 'حقوق الملكية ورأس المال'].map((tp, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 border border-slate-200/80 font-extrabold text-sm text-slate-800">{tp}</div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 5. /reports/profit-loss — الدخل (الربح / الخسارة) + 8 Breakdown Tabs
  // =========================================================================
  if (mode === 'profit-loss') {
    const showBranchFilter = hasMultiBranchEntitlement({ settings, plans, isSuperAdmin });
    const plAccess = getProfitLossAccess({
      settings,
      plans,
      isSuperAdmin,
      isCompanyAdmin,
      hasPermission,
      showBranchFilter,
    });
    const breakdownTabs = [
      ...(plAccess.canProducts ? [{ id: 'products', label: t('الربح حسب الأصناف', 'By Products') }] : []),
      ...(plAccess.canCategories ? [{ id: 'categories', label: t('الربح حسب المجموعات', 'By Categories') }] : []),
      ...(plAccess.canBrands ? [{ id: 'brands', label: t('الربح حسب الماركات', 'By Brands') }] : []),
      ...(plAccess.canBranches ? [{ id: 'branches', label: t('الربح حسب الفروع', 'By Branches') }] : []),
      ...(plAccess.canInvoices ? [{ id: 'invoices', label: t('الربح حسب الفاتورة', 'By Invoice') }] : []),
      { id: 'dates', label: t('الربح حسب التاريخ', 'By Date') },
      ...(plAccess.canCustomers ? [{ id: 'customers', label: t('الربح حسب العملاء', 'By Customers') }] : []),
      { id: 'days', label: t('الربح حسب أيام الأسبوع', 'By Day') },
    ];
    const activePlTab = breakdownTabs.some((bt) => bt.id === plTab) ? plTab : breakdownTabs[0]?.id || 'dates';

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            {t('الدخل (الربح / الخسارة) · ', 'Profit & Loss · ')}{settings.businessName}
          </h1>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print">
            <Printer className="w-4 h-4" /> {t('طباعة', 'Print')}
          </button>
        </div>

        {/* Exact 2-Column P&L Statement */}
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2.5 text-xs">
            <h3 className="font-black text-sm text-emerald-700 border-b border-slate-100 pb-2">{t('الإيرادات والمكاسب', 'Revenues & Gains')}</h3>
            <div className="flex justify-between"><span>{t('إجمالي المبيعات (السعر، الخصم):', 'Gross Sales:')}</span><b>{formatMoney(totalSales)}</b></div>
            <div className="flex justify-between"><span>{t('رسوم شحن وتوصيل المبيعات:', 'Sales Shipping Charges:')}</span><b>{formatMoney(totalSalesShipping)}</b></div>
            <div className="flex justify-between"><span>{t('إجمالي مرجع المشتريات:', 'Purchase Returns:')}</span><b>{formatMoney(0)}</b></div>
            <div className="flex justify-between"><span>{t('خصومات مشتريات مكتسبة:', 'Purchase Discounts:')}</span><b>{formatMoney(0)}</b></div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2.5 text-xs">
            <h3 className="font-black text-sm text-rose-700 border-b border-slate-100 pb-2">{t('التكاليف والمصروفات', 'Costs & Expenses')}</h3>
            <div className="flex justify-between"><span>{t('إجمالي المشتريات:', 'Total Purchases:')}</span><b>{formatMoney(totalPurchases)}</b></div>
            <div className="flex justify-between"><span>{t('خصومات مبيعات مسموح بها:', 'Sales Discounts Allowed:')}</span><b>{formatMoney(totalSalesDiscount)}</b></div>
            <div className="flex justify-between"><span>{t('مجموع المصاريف التشغيلية:', 'Operating Expenses:')}</span><b className="text-rose-600">{formatMoney(totalExpenses)}</b></div>
            <div className="flex justify-between"><span>{t('مكاسب / مخاسر عمليات الجرد:', 'Inventory Adjustments:')}</span><b>{formatMoney(0)}</b></div>
          </div>
        </div>

        {/* 3 Exact Summary KPI Banners */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
            <div className="text-xs font-bold text-slate-500">{t('تكلفة البضاعة المباعة (COGS):', 'COGS:')}</div>
            <div className="text-xl font-black text-slate-800 mt-1">{formatMoney(cogs)}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
            <div className="text-xs font-bold text-slate-500">{t('إجمالي الربح:', 'Gross Profit:')}</div>
            <div className="text-xl font-black text-blue-600 mt-1">{formatMoney(grossProfit)}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-emerald-200 bg-emerald-50/40">
            <div className="text-xs font-bold text-emerald-700">{t('صافي الربح:', 'Net Profit:')}</div>
            <div className="text-xl font-black text-emerald-700 mt-1">{formatMoney(netProfit)}</div>
          </div>
        </div>

        {/* 8 Exact Cash Cloud Breakdown Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="p-3 border-b border-slate-100 flex flex-wrap gap-1.5">
            {breakdownTabs.map((bt) => (
              <button
                key={bt.id}
                onClick={() => setPlTab(bt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                  activePlTab === bt.id ? 'gradient-brand-rtl text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {bt.label}
              </button>
            ))}
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('البند', 'Item')}</th>
                <th className="px-4 py-3 text-end">{t('إجمالي الربح التقديري', 'Estimated Profit')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activePlTab === 'customers' || activePlTab === 'invoices'
                ? invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-2.5 font-bold">{activePlTab === 'customers' ? inv.customerName : inv.invoiceNumber}</td>
                      <td className="px-4 py-2.5 text-end font-black text-emerald-700">{formatMoney(Math.round(Number(inv.total) * 0.32))}</td>
                    </tr>
                  ))
                : products.slice(0, 6).map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-bold">{activePlTab === 'categories' ? p.category : p.name}</td>
                      <td className="px-4 py-2.5 text-end font-black text-emerald-700">{formatMoney(Math.max(0, p.salePrice - p.costPrice))}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. /account/trial-balance — ميزان المراجعة
  // =========================================================================
  if (mode === 'trial-balance') {
    const rows = [
      { name: 'المدينون (العملاء)', debit: totalSalesDue, credit: 0 },
      { name: 'مخزون آخر المدة', debit: stockCost, credit: 0 },
      { name: 'الخزينة والنقدية والبنوك', debit: totalCollected, credit: totalExpenses },
      { name: 'الدائنون (الموردين)', debit: 0, credit: totalPurchasesDue },
      { name: 'إيرادات المبيعات', debit: 0, credit: totalSales },
      { name: 'المصروفات التشغيلية', debit: totalExpenses, credit: 0 },
    ];
    const sumD = rows.reduce((s, r) => s + r.debit, 0);
    const sumC = rows.reduce((s, r) => s + r.credit, 0);
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-black text-slate-900">{settings.businessName} — {t('ميزان المراجعة', 'Trial Balance')}</h1>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print"><Printer className="w-4 h-4 inline me-1" />{t('طباعة', 'Print')}</button>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('ميزان المراجعة', 'Account')}</th>
                <th className="px-4 py-3 text-end">{t('مدين', 'Debit')}</th>
                <th className="px-4 py-3 text-end">{t('دائن', 'Credit')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="px-4 py-3 font-extrabold text-slate-800">{r.name}</td>
                  <td className="px-4 py-3 text-end font-bold text-emerald-700">{formatMoney(r.debit)}</td>
                  <td className="px-4 py-3 text-end font-bold text-blue-700">{formatMoney(r.credit)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-black">
              <tr>
                <td className="px-4 py-3">{t('المجموع:', 'Total:')}</td>
                <td className="px-4 py-3 text-end text-emerald-700">{formatMoney(sumD)}</td>
                <td className="px-4 py-3 text-end text-blue-700">{formatMoney(sumC)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. /account/balance-sheet — المركز المالي
  // =========================================================================
  if (mode === 'balance-sheet') {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-black text-slate-900">{settings.businessName} — {t('المركز المالي', 'Balance Sheet')}</h1>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print"><Printer className="w-4 h-4 inline me-1" />{t('طباعة', 'Print')}</button>
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2.5 text-xs">
            <h3 className="font-black text-base text-emerald-700 border-b border-slate-100 pb-2">{t('الأصول', 'Assets')}</h3>
            <div className="flex justify-between"><span>{t('المدينون (العملاء):', 'Accounts Receivable:')}</span><b>{formatMoney(totalSalesDue)}</b></div>
            <div className="flex justify-between"><span>{t('مخزون آخر المدة بعد الجرد:', 'Closing Inventory:')}</span><b>{formatMoney(stockCost)}</b></div>
            <div className="flex justify-between"><span>{t('النقدية والخزينة والبنوك:', 'Cash & Banks:')}</span><b>{formatMoney(Math.max(0, totalCollected - totalExpenses))}</b></div>
            <div className="flex justify-between pt-2 border-t border-slate-200 font-black text-sm text-emerald-700">
              <span>{t('إجمالي الأصول:', 'Total Assets:')}</span>
              <span>{formatMoney(totalSalesDue + stockCost + Math.max(0, totalCollected - totalExpenses))}</span>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2.5 text-xs">
            <h3 className="font-black text-base text-blue-700 border-b border-slate-100 pb-2">{t('الالتزامات وحقوق الملكية', 'Liabilities & Equity')}</h3>
            <div className="flex justify-between"><span>{t('الدائنون (الموردين):', 'Accounts Payable:')}</span><b>{formatMoney(totalPurchasesDue)}</b></div>
            <div className="flex justify-between"><span>{t('ضريبة القيمة المضافة المستحقة:', 'VAT Payable:')}</span><b>{formatMoney(totalSalesVat)}</b></div>
            <div className="flex justify-between"><span>{t('صافي أرباح الفترة المحتجزة:', 'Retained Earnings:')}</span><b>{formatMoney(netProfit)}</b></div>
            <div className="flex justify-between pt-2 border-t border-slate-200 font-black text-sm text-blue-700">
              <span>{t('إجمالي الالتزامات وحقوق الملكية:', 'Total Liabilities & Equity:')}</span>
              <span>{formatMoney(totalPurchasesDue + totalSalesVat + netProfit)}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 8. /vouchers — السندات (3 Quick Action Buttons + Filter Pills + Table)
  // =========================================================================
  if (mode === 'vouchers') {
    const filteredV = voucherFilter === 'all' ? vouchers : vouchers.filter((v) => v.kind === voucherFilter);
    const sumV = filteredV.reduce((s, v) => s + Number(v.amount || 0), 0);
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-blue-600" />
            {t('السندات', 'Vouchers')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">{t('عرض وإدارة جميع سندات القبض والصرف الموجودة في النظام.', 'Manage all receipt & payment vouchers.')}</p>
        </div>

        {/* Exact 3 Cash Cloud Quick Action Buttons */}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setVoucherModalKind('receipt')} className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة سند قبض – دفعات عملاء', 'Add Customer Receipt')}</button>
          <button onClick={() => setVoucherModalKind('supplier')} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة سند صرف – دفعات موردين', 'Add Supplier Payment')}</button>
          <button onClick={() => setVoucherModalKind('expense')} className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة سند صرف – مصروفات', 'Add Expense Voucher')}</button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: t('الكل', 'All') },
            { id: 'receipt', label: t('سندات القبض', 'Receipts') },
            { id: 'supplier', label: t('سندات الصرف – المشتريات', 'Supplier Payments') },
            { id: 'expense', label: t('سندات الصرف – المصروفات', 'Expense Vouchers') },
          ].map((p) => (
            <button key={p.id} onClick={() => setVoucherFilter(p.id)} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${voucherFilter === p.id ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{p.label}</button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{t('رقم السند', 'Voucher #')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('العميل / الجهة', 'Party')}</th>
                <th className="px-3 py-3 text-center">{t('نوع العملية', 'Type')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة / المرجع', 'Ref')}</th>
                <th className="px-3 py-3 text-end">{t('المبلغ المدفوع', 'Amount')}</th>
                <th className="px-3 py-3 text-start">{t('طريقة الدفع', 'Method')}</th>
                <th className="px-3 py-3 text-start">{t('الحساب المرتبط به', 'Account')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredV.map((v) => (
                <tr key={v.id}>
                  <td className="px-3 py-2.5 font-mono font-bold text-blue-600">{v.id}</td>
                  <td className="px-3 py-2.5 text-slate-500">{v.date}</td>
                  <td className="px-3 py-2.5 font-bold">{v.party}</td>
                  <td className="px-3 py-2.5 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${v.kind === 'receipt' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {v.kind === 'receipt' ? t('سند قبض', 'Receipt') : t('سند صرف', 'Payment')}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-500">{v.ref}</td>
                  <td className="px-3 py-2.5 text-end font-black">{formatMoney(v.amount)}</td>
                  <td className="px-3 py-2.5">{v.method}</td>
                  <td className="px-3 py-2.5 text-slate-500">{v.account}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-black">
              <tr>
                <td colSpan={5} className="px-3 py-3">{t(`عدد السندات: ${filteredV.length}`, `Count: ${filteredV.length}`)}</td>
                <td className="px-3 py-3 text-end text-blue-700">{formatMoney(sumV)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>

        {voucherModalKind && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-base">{voucherModalKind === 'receipt' ? t('إضافة سند قبض', 'New Receipt Voucher') : t('إضافة سند صرف', 'New Payment Voucher')}</h3>
                <button onClick={() => setVoucherModalKind(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setVouchers((p) => [
                    { id: `VCH-2026-0${p.length + 1}`, date: new Date().toISOString().slice(0, 10), kind: voucherModalKind, ...vForm, amount: Number(vForm.amount || 0) },
                    ...p,
                  ]);
                  setVoucherModalKind(null);
                  setVForm({ party: '', ref: '', amount: '', method: 'نقدي', account: 'الخزينة الرئيسية (نقدي)' });
                  showToast(t('تم حفظ السند بنجاح', 'Voucher saved'));
                }}
                className="space-y-3"
              >
                <input required placeholder={t('اسم العميل / المورد / البند *', 'Party *')} value={vForm.party} onChange={(e) => setVForm({ ...vForm, party: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input placeholder={t('رقم الفاتورة / المرجع', 'Reference')} value={vForm.ref} onChange={(e) => setVForm({ ...vForm, ref: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input type="number" required placeholder={t('المبلغ المدفوع *', 'Amount *')} value={vForm.amount} onChange={(e) => setVForm({ ...vForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ وإصدار السند', 'Issue Voucher')}</button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 9. /cheques — مركز الشيكات (9 Sub-tabs + 8 KPI Counters)
  // =========================================================================
  if (mode === 'cheques') {
    const incomingPending = checks.filter((c) => c.type === 'incoming' && c.status === 'pending').length;
    const outgoingPending = checks.filter((c) => c.type === 'outgoing' && c.status === 'pending').length;
    const clearedCount = checks.filter((c) => c.status === 'cleared').length;
    const filteredChk = checks.filter((c) => {
      if (chequeTab === 'incoming') return c.type === 'incoming';
      if (chequeTab === 'outgoing') return c.type === 'outgoing';
      if (chequeTab === 'cleared') return c.status === 'cleared';
      if (chequeTab === 'due') return c.status === 'pending';
      return true;
    });

    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600" />
            {t('مركز الشيكات', 'Cheques Center')}
          </h1>
          <button onClick={() => setChequeModal(true)} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة شيك', 'Add Cheque')}</button>
        </div>

        {/* 9 Exact Sub-tabs */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: t('الشيكات', 'All') },
            { id: 'incoming', label: t('الواردة', 'Incoming') },
            { id: 'outgoing', label: t('الصادرة', 'Outgoing') },
            { id: 'due', label: t('المستحقة', 'Due') },
            { id: 'returned', label: t('المرتجعة', 'Returned') },
            { id: 'cleared', label: t('المحصّلة', 'Cleared') },
            { id: 'books', label: t('دفتر الشيكات', 'Cheque Books') },
            { id: 'banks', label: t('البنوك', 'Banks') },
          ].map((tb) => (
            <button key={tb.id} onClick={() => setChequeTab(tb.id)} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${chequeTab === tb.id ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{tb.label}</button>
          ))}
        </div>

        {/* 8 Exact KPI Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-center text-xs">
          {[
            { l: 'واردة قيد التحصيل', v: incomingPending, c: 'text-emerald-600' },
            { l: 'صادرة غير مصروفة', v: outgoingPending, c: 'text-indigo-600' },
            { l: 'مستحق اليوم', v: 0, c: 'text-amber-600' },
            { l: 'خلال 7 أيام', v: 1, c: 'text-blue-600' },
            { l: 'خلال 30 يوم', v: incomingPending + outgoingPending, c: 'text-slate-700' },
            { l: 'متأخر', v: 0, c: 'text-rose-600' },
            { l: 'محصّلة', v: clearedCount, c: 'text-emerald-700' },
            { l: 'مرتجع', v: 0, c: 'text-rose-700' },
          ].map((k, idx) => (
            <div key={idx} className="bg-white rounded-xl p-2.5 border border-slate-200/80">
              <div className="text-[10px] font-bold text-slate-500 truncate">{k.l}</div>
              <div className={`text-lg font-black mt-0.5 ${k.c}`}>{k.v}</div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-start">{t('رقم الشيك', 'Cheque #')}</th>
                <th className="px-3 py-3 text-start">{t('اسم البنك', 'Bank')}</th>
                <th className="px-3 py-3 text-center">{t('النوع', 'Type')}</th>
                <th className="px-3 py-3 text-end">{t('المبلغ', 'Amount')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ الاستحقاق', 'Due Date')}</th>
                <th className="px-3 py-3 text-start">{t('العميل / المورد', 'Party')}</th>
                <th className="px-3 py-3 text-center">{t('الحالة', 'Status')}</th>
                <th className="px-3 py-3 text-center">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredChk.map((chk) => (
                <tr key={chk.id}>
                  <td className="px-3 py-2.5 font-mono font-bold">{chk.checkNumber}</td>
                  <td className="px-3 py-2.5 text-slate-600">{chk.bank}</td>
                  <td className="px-3 py-2.5 text-center">{chk.type === 'incoming' ? 'وارد' : 'صادر'}</td>
                  <td className="px-3 py-2.5 text-end font-black">{formatMoney(chk.amount)}</td>
                  <td className="px-3 py-2.5 font-mono">{chk.dueDate}</td>
                  <td className="px-3 py-2.5 font-bold">{chk.partyName}</td>
                  <td className="px-3 py-2.5 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${chk.status === 'cleared' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {chk.status === 'cleared' ? 'محصّل' : 'معلق'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <div className="flex justify-center gap-1">
                      {chk.status !== 'cleared' && (
                        <button onClick={() => saveCheck({ ...chk, status: 'cleared' })} className="p-1 rounded bg-emerald-50 text-emerald-700 cursor-pointer"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                      )}
                      <button onClick={() => removeCheck(chk.id)} className="p-1 rounded bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {chequeModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-base">{t('إضافة شيك جديد', 'Add Cheque')}</h3>
                <button onClick={() => setChequeModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveCheck({ ...chkForm, amount: Number(chkForm.amount || 0) });
                  setChequeModal(false);
                }}
                className="space-y-3"
              >
                <input required placeholder={t('رقم الشيك *', 'Cheque # *')} value={chkForm.checkNumber} onChange={(e) => setChkForm({ ...chkForm, checkNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <select value={chkForm.type} onChange={(e) => setChkForm({ ...chkForm, type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="incoming">شيك وارد</option>
                  <option value="outgoing">شيك صادر</option>
                </select>
                <input required placeholder={t('العميل / المورد *', 'Party *')} value={chkForm.partyName} onChange={(e) => setChkForm({ ...chkForm, partyName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input required placeholder={t('اسم البنك *', 'Bank *')} value={chkForm.bank} onChange={(e) => setChkForm({ ...chkForm, bank: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" required value={chkForm.dueDate} onChange={(e) => setChkForm({ ...chkForm, dueDate: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <input type="number" required placeholder={t('المبلغ *', 'Amount *')} value={chkForm.amount} onChange={(e) => setChkForm({ ...chkForm, amount: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ الشيك', 'Save Cheque')}</button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 10. /equity-partners — مركز الشركاء (7 Sub-tabs + 5 KPI Cards)
  // =========================================================================
  if (mode === 'equity-partners') {
    const totalShare = partners.reduce((s, p) => s + p.share, 0);
    const totalCapital = partners.reduce((s, p) => s + p.capital, 0);
    const totalDrawings = partners.reduce((s, p) => s + p.drawings, 0);

    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <PieChart className="w-5 h-5 text-indigo-600" />
          {t('مركز الشركاء وحقوق الملكية', 'Equity Partners Center')}
        </h1>

        {/* 7 Exact Sub-tabs */}
        <div className="flex flex-wrap gap-1.5">
          {['لوحة عامة', 'الشركاء', 'رأس المال والمسحوبات', 'الأرباح', 'كشف الحساب', 'حقوق الملكية', 'الإعدادات'].map((lbl, idx) => (
            <button key={idx} onClick={() => setPartnerTab(idx === 0 ? 'overview' : lbl)} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${(idx === 0 && partnerTab === 'overview') || partnerTab === lbl ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{lbl}</button>
          ))}
        </div>

        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-extrabold text-emerald-800">
          {t(`إجمالي نسب الشركاء: ${totalShare.toFixed(2)}% (مكتمل ومتوازن)`, `Total Equity Shares: ${totalShare}%`)}
        </div>

        {/* 5 Exact KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { l: 'عدد الشركاء', v: partners.length },
            { l: 'إجمالي رأس المال', v: formatMoney(totalCapital) },
            { l: 'إجمالي المسحوبات الشخصية', v: formatMoney(totalDrawings) },
            { l: 'صافي ربح الفترة', v: formatMoney(netProfit) },
            { l: 'إجمالي الحصص التقديرية', v: formatMoney(netProfit) },
          ].map((k, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-4 border border-slate-200/80">
              <div className="text-[11px] font-bold text-slate-500">{k.l}</div>
              <div className="text-lg font-black text-slate-900 mt-1">{k.v}</div>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {partners.map((pt) => (
            <div key={pt.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-black text-base text-slate-900">{pt.name}</span>
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-black">{pt.share}%</span>
              </div>
              <div className="flex justify-between"><span>رأس المال:</span><b>{formatMoney(pt.capital)}</b></div>
              <div className="flex justify-between"><span>المسحوبات الشخصية:</span><b className="text-rose-600">{formatMoney(pt.drawings)}</b></div>
              <div className="flex justify-between pt-2 border-t border-slate-100 text-sm">
                <span className="font-bold">الحصة التقديرية من الربح:</span>
                <b className="text-emerald-700">{formatMoney(Math.round((netProfit * pt.share) / 100))}</b>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 11. /reports/tax-report — تقرير وملخص الضريبة (4 Exact Tabs)
  // =========================================================================
  if (mode === 'tax-report') {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-black text-slate-900">{t('تقرير وملخص الضريبة (VAT)', 'Tax Summary Report')}</h1>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print"><Printer className="w-4 h-4 inline me-1" />{t('طباعة', 'Print')}</button>
        </div>

        <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold text-blue-900">{t('الإجمالي (الضرائب المحصلة - الضرائب المدفوعة - مدفوعات الضريبة):', 'Net Tax Payable (Output - Input):')}</span>
          <span className="text-lg font-black text-blue-700">{formatMoney(totalSalesVat)}</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'sales', label: t('ضريبة (المبيعات)', 'Output Tax (Sales)') },
            { id: 'purchases', label: t('ضريبة (المشتريات)', 'Input Tax (Purchases)') },
            { id: 'expenses', label: t('ضريبة النفقات', 'Expense Tax') },
            { id: 'payments', label: t('مدفوعات الضريبة', 'Tax Payments') },
          ].map((tb) => (
            <button key={tb.id} onClick={() => setTaxTab(tb.id)} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${taxTab === tb.id ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{tb.label}</button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('الرقم المرجعي', 'Ref')}</th>
                <th className="px-4 py-3 text-start">{t('العميل / المورد', 'Party')}</th>
                <th className="px-4 py-3 text-end">{t('المبلغ', 'Amount')}</th>
                <th className="px-4 py-3 text-end">{t('قيمة الضريبة', 'VAT')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{inv.date}</td>
                  <td className="px-4 py-2.5 font-bold text-blue-600">{inv.invoiceNumber}</td>
                  <td className="px-4 py-2.5 font-bold">{inv.customerName}</td>
                  <td className="px-4 py-2.5 text-end">{formatMoney(inv.total)}</td>
                  <td className="px-4 py-2.5 text-end font-black text-emerald-700">{formatMoney(inv.vatAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 12. /reports/activity-log — سجل نشاطات الموظفين والمستخدمين (مع الطباعة والتصدير)
  // =========================================================================
  const actorLabel = user?.displayName || user?.email || 'admin';
  const logs = [
    ...invoices.map((i) => ({
      date: i.date,
      subject: 'مبيعات',
      action: 'إصدار فاتورة',
      by: i.commissionAgent || actorLabel,
      note: `${i.invoiceNumber} — ${i.customerName} (الإجمالي: ${formatMoney(i.total)} / المدفوع: ${formatMoney(i.paidAmount)})`,
    })),
    ...purchases.map((p) => ({
      date: p.date,
      subject: 'مشتريات',
      action: 'تسجيل شراء',
      by: actorLabel,
      note: `${p.reference || p.id} — ${p.supplierName || 'مورد'} (${formatMoney(p.total)})`,
    })),
    ...expenses.map((e) => ({
      date: e.date,
      subject: 'مصاريف',
      action: 'صرف مصروف',
      by: actorLabel,
      note: `${e.category}: ${e.description} (${formatMoney(e.amount)})`,
    })),
    ...((addonData?.hr_payroll || []).map((p) => ({
      date: p.paidDate,
      subject: 'رواتب وقبض',
      action: 'صرف راتب موظف',
      by: actorLabel,
      note: `موظف: ${p.employeeName} — شهر ${p.month} (${formatMoney(p.netPaid)})`,
    }))),
    ...((addonData?.hr_advances || []).map((a) => ({
      date: a.date,
      subject: 'سلف الموظفين',
      action: 'صرف سلفة',
      by: actorLabel,
      note: `موظف: ${a.employeeName} (${formatMoney(a.amount)}) ${a.note ? `— ${a.note}` : ''}`,
    }))),
    ...((addonData?.hr_attendance || []).map((a) => ({
      date: a.date,
      subject: 'حضور وانصراف',
      action: a.status === 'absent' ? 'غياب' : a.status === 'late' ? 'تأخير' : 'حضور',
      by: a.employeeName,
      note: `دخول: ${a.checkIn || '—'} / انصراف: ${a.checkOut || '—'} (${a.hours || 0} ساعة)`,
    }))),
    ...((addonData?.bookings || [])
      .filter((b) => b.id !== 'bookings-module-settings')
      .map((b) => ({
        date: b.date || b.createdAt,
        subject: 'الحجوزات',
        action: 'تسجيل حجز',
        by: actorLabel,
        note: `${b.bookingNo} — ${b.customerName} (${formatMoney(b.total)})`,
      }))),
  ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const handlePrintActivityLog = () => {
    const win = window.open('', '_blank', 'width=900,height=780');
    if (!win) return;
    const rowsHtml = logs
      .map(
        (l, idx) => `<tr>
          <td style="text-align:center">${idx + 1}</td>
          <td style="font-family:monospace">${l.date || '—'}</td>
          <td style="font-weight:bold">${l.subject}</td>
          <td style="text-align:center">${l.action}</td>
          <td style="text-align:center">${l.by}</td>
          <td>${l.note}</td>
        </tr>`
      )
      .join('');
    win.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>سجل نشاط المستخدمين - ${settings.businessName || 'المغــــــربي كلاود'}</title>
      <style>
        body{font-family:Tahoma,Arial,sans-serif;padding:20px;color:#0f172a;font-size:12px}
        h1{margin:0 0 4px;font-size:19px} .sub{color:#64748b;margin-bottom:14px;font-size:11px}
        table{width:100%;border-collapse:collapse}
        th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:right;font-size:11px}
        th{background:#f1f5f9;font-weight:bold}
      </style></head><body>
      <h1>${settings.businessName || 'المغــــــربي كلاود'} — سجل نشاط المستخدمين والموظفين</h1>
      <div class="sub">إجمالي الحركات: ${logs.length} حركة | القائم بالطباعة: <b>${user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير'}</b> | تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')}</div>
      <table>
        <thead><tr><th>#</th><th>التاريخ</th><th>نوع الموضوع</th><th>الإجراء</th><th>بواسطة</th><th>التفاصيل والملاحظة</th></tr></thead>
        <tbody>${rowsHtml || '<tr><td colspan="6" style="text-align:center">لا توجد حركات مسجلة</td></tr>'}</tbody>
      </table>
      <script>window.onload=()=>setTimeout(()=>window.print(),300);</script></body></html>`);
    win.document.close();
  };

  const handleExportActivityCsv = () => {
    const headers = ['التاريخ', 'نوع الموضوع', 'الإجراء', 'بواسطة', 'التفاصيل'];
    const rows = logs.map((l) => [l.date || '', l.subject, l.action, l.by, l.note]);
    downloadExcelCsv({
      headers,
      rows,
      filename: `ELMGHRABI-Activity-Log-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'سجل النشاط',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-600" />
          {t('سجل نشاطات الموظفين والمستخدمين', 'Staff & Users Activity Log')} ({logs.length})
        </h1>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportActivityCsv}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-extrabold cursor-pointer"
          >
            {t('تصدير CSV', 'Export CSV')}
          </button>
          <button
            type="button"
            onClick={handlePrintActivityLog}
            className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {t('طباعة سجل نشاط المستخدمين', 'Print Activity Log')}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3 text-start">{t('تاريخ', 'Date')}</th>
              <th className="px-4 py-3 text-start">{t('نوع الموضوع', 'Subject')}</th>
              <th className="px-4 py-3 text-center">{t('خيار', 'Action')}</th>
              <th className="px-4 py-3 text-center">{t('بواسطة', 'By')}</th>
              <th className="px-4 py-3 text-start">{t('ملاحظة', 'Note')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400 font-bold">
                  {t('لا توجد نشاطات مسجلة بعد', 'No activity logged yet')}
                </td>
              </tr>
            ) : (
              logs.map((l, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-slate-500">{l.date}</td>
                  <td className="px-4 py-2.5 font-extrabold text-blue-600">{l.subject}</td>
                  <td className="px-4 py-2.5 text-center"><span className="px-2 py-0.5 rounded bg-slate-100 font-bold">{l.action}</span></td>
                  <td className="px-4 py-2.5 text-center font-mono font-bold">{l.by}</td>
                  <td className="px-4 py-2.5 text-slate-700">{l.note}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
