import React, { useState } from 'react';
import {
  Users,
  ShieldCheck,
  Activity,
  Wallet,
  Receipt,
  Building2,
  Printer,
  Plus,
  Clock,
  PieChart,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AdminFinanceModulesPage({ mode }) {
  const {
    invoices,
    purchases,
    expenses,
    products,
    settings,
    updateSettings,
    formatMoney,
    showToast,
    t,
  } = useApp();

  // Users / Staff state
  const [staff, setStaff] = useState([
    { id: 1, name: 'مصطفى المغربي', email: 'admin@elmghrabi.com', role: 'مدير عام', branch: 'الفرع الرئيسي', commission: 0, active: true },
    { id: 2, name: 'أحمد سامي', email: 'cashier1@elmghrabi.com', role: 'كاشير مبيعات', branch: 'الفرع الرئيسي', commission: 2.5, active: true },
    { id: 3, name: 'سارة محمد', email: 'acc@elmghrabi.com', role: 'محاسب مالي', branch: 'الفرع الرئيسي', commission: 0, active: true },
  ]);
  const [newStaff, setNewStaff] = useState({ name: '', email: '', role: 'كاشير مبيعات', commission: 2 });

  // Vouchers (السندات)
  const [vouchers, setVouchers] = useState([
    { id: 'VCH-101', type: 'receipt', date: '2026-12-14', party: 'سوبر ماركت النور الحديث', amount: 5000, note: 'دفعة من حساب الفاتورة ELM-2026-1001' },
    { id: 'VCH-102', type: 'payment', date: '2026-12-13', party: 'شركة الدلتا لتقنيات الكاشير', amount: 8500, note: 'سداد دفعة مشتريات' },
  ]);
  const [newVoucher, setNewVoucher] = useState({ type: 'receipt', party: '', amount: '', note: '' });

  // Equity Partners (الشركاء)
  const [partners, setPartners] = useState([
    { id: 1, name: 'أ. مصطفى المغربي', share: 60, capital: 150000 },
    { id: 2, name: 'شريك استثماري 2', share: 40, capital: 100000 },
  ]);

  // Branches (الفروع والمخازن)
  const [branches, setBranches] = useState([
    { id: 'BL0001', name: settings.branchName || 'الفرع الرئيسي', city: 'القاهرة', phone: '01124158545', active: true },
    { id: 'BL0002', name: 'فرع المعادي', city: 'القاهرة', phone: '01124158545', active: true },
  ]);
  const [newBranch, setNewBranch] = useState({ name: '', city: '', phone: '01124158545' });

  const totalSales = invoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const totalCollected = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const totalPurchases = purchases.reduce((s, p) => s + Number(p.total || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const stockValue = products.reduce(
    (s, p) => s + (p.stock < 900 ? Number(p.stock) * Number(p.costPrice || 0) : 0),
    0
  );
  const netProfit = totalSales - totalExpenses;

  // 1. POS REGISTER SHIFT LOG (سجل الكاشير)
  if (mode === 'pos-register') {
    const cashSales = invoices
      .filter((i) => i.paymentMethod === 'نقدي')
      .reduce((s, i) => s + Number(i.paidAmount || 0), 0);
    const cardSales = invoices
      .filter((i) => i.paymentMethod === 'بطاقة / شبكة')
      .reduce((s, i) => s + Number(i.paidAmount || 0), 0);
    const transferSales = invoices
      .filter((i) => i.paymentMethod === 'تحويل بنكي')
      .reduce((s, i) => s + Number(i.paidAmount || 0), 0);

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-600" />
            {t('سجل ومناوبة الكاشير (POS Register)', 'POS Shift Register')}
          </h1>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print"
          >
            <Printer className="w-4 h-4" />
            {t('طباعة إقفال الوردية (Z-Report)', 'Print Z-Report')}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
            <div className="text-xs font-bold text-slate-500">{t('مبيعات النقدي (الدرج)', 'Cash Drawer Sales')}</div>
            <div className="text-2xl font-black text-emerald-600 mt-1">{formatMoney(cashSales)}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
            <div className="text-xs font-bold text-slate-500">{t('مبيعات البطاقة / الشبكة', 'Card Sales')}</div>
            <div className="text-2xl font-black text-blue-600 mt-1">{formatMoney(cardSales)}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
            <div className="text-xs font-bold text-slate-500">{t('تحويلات بنكية / محافظ', 'Bank & Wallets')}</div>
            <div className="text-2xl font-black text-indigo-600 mt-1">{formatMoney(transferSales)}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
            <div className="text-xs font-bold text-slate-500">{t('إجمالي المحصل بالوردية', 'Total Collected')}</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{formatMoney(totalCollected)}</div>
          </div>
        </div>
      </div>
    );
  }

  // 2. USERS & SALES AGENTS (الموظفين ومندوبي المبيعات)
  if (mode === 'users') {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600" />
          {t('الموظفين ومندوبي المبيعات', 'Staff & Sales Commission Agents')}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newStaff.name || !newStaff.email) return;
            setStaff((prev) => [
              ...prev,
              { id: Date.now(), ...newStaff, branch: settings.branchName, active: true },
            ]);
            setNewStaff({ name: '', email: '', role: 'كاشير مبيعات', commission: 2 });
            showToast(t('تم إضافة الموظف بنجاح', 'Staff member added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-5 gap-2.5"
        >
          <input
            required
            placeholder={t('اسم الموظف *', 'Name *')}
            value={newStaff.name}
            onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <input
            type="email"
            required
            placeholder={t('البريد الإلكتروني *', 'Email *')}
            value={newStaff.email}
            onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <select
            value={newStaff.role}
            onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
          >
            <option value="مدير عام">مدير عام</option>
            <option value="كاشير مبيعات">كاشير مبيعات</option>
            <option value="محاسب مالي">محاسب مالي</option>
            <option value="أمين مخزن">أمين مخزن</option>
            <option value="مندوب مبيعات">مندوب مبيعات</option>
          </select>
          <input
            type="number"
            step="0.5"
            placeholder={t('العمولة %', 'Comm %')}
            value={newStaff.commission}
            onChange={(e) => setNewStaff({ ...newStaff, commission: Number(e.target.value) })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-center font-bold"
          />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            <Plus className="w-3.5 h-3.5 inline me-1" />
            {t('إضافة موظف', 'Add User')}
          </button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الاسم', 'Name')}</th>
                <th className="px-4 py-3 text-start">{t('البريد', 'Email')}</th>
                <th className="px-4 py-3 text-center">{t('الدور', 'Role')}</th>
                <th className="px-4 py-3 text-center">{t('نسبة العمولة', 'Commission')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold">{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-center font-black text-emerald-700">{u.commission}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. ROLES & PERMISSIONS (الأدوار والصلاحيات)
  if (mode === 'roles') {
    const rolesMatrix = [
      { role: 'مدير عام (Super Admin)', pos: true, sales: true, stock: true, reports: true, settings: true },
      { role: 'كاشير مبيعات', pos: true, sales: true, stock: false, reports: false, settings: false },
      { role: 'محاسب مالي', pos: false, sales: true, stock: true, reports: true, settings: false },
      { role: 'أمين مخزن', pos: false, sales: false, stock: true, reports: false, settings: false },
    ];
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          {t('مصفوفة الأدوار والصلاحيات', 'Roles & Permissions Matrix')}
        </h1>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الدور الوظيفي', 'Role')}</th>
                <th className="px-4 py-3 text-center">{t('الكاشير POS', 'POS')}</th>
                <th className="px-4 py-3 text-center">{t('المبيعات', 'Sales')}</th>
                <th className="px-4 py-3 text-center">{t('المخزون', 'Stock')}</th>
                <th className="px-4 py-3 text-center">{t('التقارير المالية', 'Reports')}</th>
                <th className="px-4 py-3 text-center">{t('الإعدادات', 'Settings')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rolesMatrix.map((r, i) => (
                <tr key={i}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{r.role}</td>
                  {['pos', 'sales', 'stock', 'reports', 'settings'].map((k) => (
                    <td key={k} className="px-4 py-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                          r[k] ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {r[k] ? '✓' : '—'}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 4. ACTIVITY LOG (سجل نشاطات الموظفين)
  if (mode === 'activity-log') {
    const feed = [
      ...invoices.map((i) => ({ date: i.date, type: 'فاتورة مبيعات', desc: `إصدار الفاتورة ${i.invoiceNumber} للعميل ${i.customerName}`, amount: i.total })),
      ...purchases.map((p) => ({ date: p.date, type: 'فاتورة مشتريات', desc: `شراء ${p.productName} من ${p.supplierName}`, amount: p.total })),
      ...expenses.map((e) => ({ date: e.date, type: 'مصروف', desc: `${e.category}: ${e.description}`, amount: e.amount })),
    ].sort((a, b) => String(b.date).localeCompare(String(a.date)));

    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-600" />
          {t('سجل نشاطات النظام والموظفين', 'System & Staff Activity Log')}
        </h1>
        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {feed.map((ev, idx) => (
            <div key={idx} className="p-4 flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold me-2">{ev.type}</span>
                <span className="font-bold text-slate-800">{ev.desc}</span>
                <div className="text-[11px] text-slate-400 font-mono mt-1">{ev.date}</div>
              </div>
              <span className="font-black text-slate-900 shrink-0">{formatMoney(ev.amount)}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 5. CHART OF ACCOUNTS / TRIAL BALANCE / BALANCE SHEET (شجرة الحسابات وميزان المراجعة)
  if (mode === 'accounts-chart') {
    const accounts = [
      { code: '1010', name: 'الخزينة والنقدية', type: 'أصول', debit: totalCollected, credit: totalExpenses },
      { code: '1200', name: 'المخزون السلعي', type: 'أصول', debit: stockValue, credit: 0 },
      { code: '1300', name: 'ذمم العملاء (المدينون)', type: 'أصول', debit: Math.max(0, totalSales - totalCollected), credit: 0 },
      { code: '2010', name: 'ذمم الموردين (الدائنون)', type: 'خصوم', debit: 0, credit: totalPurchases },
      { code: '4010', name: 'إيرادات المبيعات', type: 'إيرادات', debit: 0, credit: totalSales },
      { code: '5010', name: 'المصروفات التشغيلية', type: 'مصروفات', debit: totalExpenses, credit: 0 },
    ];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-600" />
            {t('شجرة الحسابات وميزان المراجعة والمركز المالي', 'Chart of Accounts & Trial Balance')}
          </h1>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print"
          >
            <Printer className="w-4 h-4" />
            {t('طباعة', 'Print')}
          </button>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('كود الحساب', 'Code')}</th>
                <th className="px-4 py-3 text-start">{t('اسم الحساب', 'Account Name')}</th>
                <th className="px-4 py-3 text-center">{t('التصنيف', 'Type')}</th>
                <th className="px-4 py-3 text-end">{t('مدين', 'Debit')}</th>
                <th className="px-4 py-3 text-end">{t('دائن', 'Credit')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((acc) => (
                <tr key={acc.code}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-500">{acc.code}</td>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{acc.name}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-xs">{acc.type}</span>
                  </td>
                  <td className="px-4 py-3 text-end font-bold text-emerald-700">{formatMoney(acc.debit)}</td>
                  <td className="px-4 py-3 text-end font-bold text-blue-700">{formatMoney(acc.credit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 6. VOUCHERS (السندات — قبض / صرف)
  if (mode === 'vouchers') {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Receipt className="w-5 h-5 text-blue-600" />
          {t('سندات القبض والصرف', 'Receipt & Payment Vouchers')}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newVoucher.party || !newVoucher.amount) return;
            setVouchers((prev) => [
              {
                id: `VCH-${100 + prev.length + 1}`,
                date: new Date().toISOString().slice(0, 10),
                ...newVoucher,
                amount: Number(newVoucher.amount),
              },
              ...prev,
            ]);
            setNewVoucher({ type: 'receipt', party: '', amount: '', note: '' });
            showToast(t('تم إصدار السند بنجاح', 'Voucher recorded'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-5 gap-2.5"
        >
          <select
            value={newVoucher.type}
            onChange={(e) => setNewVoucher({ ...newVoucher, type: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
          >
            <option value="receipt">{t('سند قبض (وارد)', 'Receipt Voucher')}</option>
            <option value="payment">{t('سند صرف (صادر)', 'Payment Voucher')}</option>
          </select>
          <input
            required
            placeholder={t('الجهة / العميل / المورد *', 'Party *')}
            value={newVoucher.party}
            onChange={(e) => setNewVoucher({ ...newVoucher, party: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <input
            type="number"
            required
            placeholder={t('المبلغ *', 'Amount *')}
            value={newVoucher.amount}
            onChange={(e) => setNewVoucher({ ...newVoucher, amount: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <input
            placeholder={t('البيان / ملاحظة', 'Note')}
            value={newVoucher.note}
            onChange={(e) => setNewVoucher({ ...newVoucher, note: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            {t('+ إصدار سند', '+ Issue Voucher')}
          </button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الرقم', 'ID')}</th>
                <th className="px-4 py-3 text-center">{t('النوع', 'Type')}</th>
                <th className="px-4 py-3 text-start">{t('الجهة', 'Party')}</th>
                <th className="px-4 py-3 text-start">{t('البيان', 'Note')}</th>
                <th className="px-4 py-3 text-end">{t('المبلغ', 'Amount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vouchers.map((v) => (
                <tr key={v.id}>
                  <td className="px-4 py-3 font-mono font-bold text-blue-600">{v.id}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2.5 py-0.5 rounded-full font-bold ${v.type === 'receipt' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {v.type === 'receipt' ? t('سند قبض', 'Receipt') : t('سند صرف', 'Payment')}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold">{v.party}</td>
                  <td className="px-4 py-3 text-slate-500">{v.note}</td>
                  <td className="px-4 py-3 text-end font-black">{formatMoney(v.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 7. EQUITY PARTNERS (الشركاء وتوزيع الأرباح)
  if (mode === 'partners') {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <PieChart className="w-5 h-5 text-indigo-600" />
          {t('الشركاء ورأس المال وتوزيع الأرباح', 'Equity Partners & Profit Sharing')}
        </h1>
        <div className="grid md:grid-cols-2 gap-4">
          {partners.map((pt) => (
            <div key={pt.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-base text-slate-900">{pt.name}</h3>
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 font-black text-xs">
                  {pt.share}% {t('نسبة الملكية', 'Equity')}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>{t('رأس المال المدفوع:', 'Paid Capital:')}</span>
                <span className="font-bold">{formatMoney(pt.capital)}</span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-slate-100">
                <span className="font-bold text-slate-700">{t('نصيبه من صافي الربح الحالي:', 'Current Profit Share:')}</span>
                <span className="font-black text-emerald-600">
                  {formatMoney(Math.round((netProfit * pt.share) / 100))}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 8. BRANCHES / WAREHOUSES (الفروع والمخازن)
  if (mode === 'branches') {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-emerald-600" />
          {t('إدارة الفروع والمخازن', 'Branches & Warehouses')}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newBranch.name) return;
            setBranches((prev) => [
              ...prev,
              { id: `BL000${prev.length + 1}`, ...newBranch, active: true },
            ]);
            setNewBranch({ name: '', city: '', phone: '01124158545' });
            showToast(t('تمت إضافة الفرع بنجاح', 'Branch added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-4 gap-3"
        >
          <input
            required
            placeholder={t('اسم الفرع / المخزن *', 'Branch Name *')}
            value={newBranch.name}
            onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <input
            placeholder={t('المدينة', 'City')}
            value={newBranch.city}
            onChange={(e) => setNewBranch({ ...newBranch, city: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <input
            placeholder={t('رقم الهاتف', 'Phone')}
            value={newBranch.phone}
            onChange={(e) => setNewBranch({ ...newBranch, phone: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            {t('+ إضافة فرع', '+ Add Branch')}
          </button>
        </form>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {branches.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-slate-900 text-sm">{b.name}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[11px] font-bold">
                  {b.id}
                </span>
              </div>
              <div className="text-xs text-slate-500">{b.city} • {b.phone}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 9. INVOICE SCHEMES, PRINTERS & TAX RATES
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-black text-slate-900">
        {t('شكل الفاتورة وطابعات الإيصالات ومعدلات الضرائب', 'Invoice Schemes, Printers & Tax Rates')}
      </h1>
      <div className="grid md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-3 text-xs">
          <h3 className="font-black text-sm text-slate-900">{t('إعدادات الترقيم والطباعة', 'Numbering & Thermal Printer')}</h3>
          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500">{t('بادئة الفاتورة:', 'Invoice Prefix:')}</span>
            <span className="font-mono font-black text-blue-600">ELM-2026-</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500">{t('حجم الطباعة الافتراضي:', 'Default Receipt Size:')}</span>
            <span className="font-bold">80mm Thermal + A4 PDF</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-slate-500">{t('رمز QR الإلكتروني:', 'E-Invoice QR Code:')}</span>
            <span className="font-bold text-emerald-600">{t('مفعّل تلقائياً', 'Auto Enabled')}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-3 text-xs">
          <h3 className="font-black text-sm text-slate-900">{t('معدلات الضرائب السريعة', 'Quick Tax Rates')}</h3>
          <div className="flex flex-wrap gap-2">
            {[0, 5, 14, 15].map((rate) => (
              <button
                key={rate}
                onClick={() => updateSettings({ vatRate: rate })}
                className={`px-4 py-2 rounded-xl font-extrabold cursor-pointer ${
                  Number(settings.vatRate) === rate
                    ? 'gradient-brand-rtl text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {rate}% {rate === 0 ? t('(معفى)', '(Exempt)') : 'VAT'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
