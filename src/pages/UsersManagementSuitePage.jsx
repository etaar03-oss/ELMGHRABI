import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Percent,
  BarChart3,
  Plus,
  Trash2,
  Edit3,
  Eye,
  X,
  ChevronDown,
  ChevronRight,
  Filter,
  Printer,
  ShieldCheck,
  Copy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

export function UsersManagementSuitePage({ mode, onSelectTab }) {
  const {
    staffMembers,
    roles,
    plans,
    isSuperAdmin,
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    createStaffAccount,
    updateStaffAccount,
    removeStaffAccount,
    invoices,
    expenses,
    settings,
    user,
    isCompanyAdmin,
    hasPermission,
    currentWorkspaceCode,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const canViewUsers = isCompanyAdmin || hasPermission('user.view');
  const canCreateUser = isCompanyAdmin || hasPermission('user.create');
  const canEditUser = isCompanyAdmin || hasPermission('user.update');
  const canChangePassword = isCompanyAdmin || hasPermission('user.change_password');
  const canDeleteUser = isCompanyAdmin || hasPermission('user.delete');
  const todayIso = new Date().toISOString().slice(0, 10);
  const yearStartIso = `${new Date().getFullYear()}-01-01`;

  const branchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    return Array.from(s);
  }, [settings.branchName, addonData.branches]);

  const usersQuickNav = [
    { id: 'users', label: 'الموظفين' },
    { id: 'sales-commission-agents', label: 'مندوبي المبيعات' },
    { id: 'roles', label: 'الادوار والصلاحيات' },
    { id: 'pos-register', label: 'تقرير مناوبة الموظفين' },
    { id: 'sales-rep-report', label: 'تقرير مندوبي المبيعات' },
  ];

  const renderQuickNav = () => (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print overflow-x-auto">
      {usersQuickNav.map((r) => (
        <button
          key={r.id}
          onClick={() => onSelectTab?.(r.id)}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer whitespace-nowrap ${
            mode === r.id ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );

  // =========================================================================
  // STATES FOR /users (Dynamic Form with Accordions & Toggles)
  // =========================================================================
  const [userView, setUserView] = useState('list'); // 'list' | 'form'
  const [editingUserId, setEditingUserId] = useState(null);
  const [userLimitModal, setUserLimitModal] = useState(false);
  const [viewUserObj, setViewUserObj] = useState(null);
  const [userSaving, setUserSaving] = useState(false);
  const [userErr, setUserErr] = useState('');
  const [showMoreInfo, setShowMoreInfo] = useState(false);
  const [showSalesDetails, setShowSalesDetails] = useState(false);

  const EMPTY_USER = {
    surname: '',
    firstName: '',
    lastName: '',
    email: '',
    isActive: true,
    enableServicePin: false,
    allowLogin: true,
    username: '',
    password: '',
    confirmPassword: '',
    roleId: roles?.[1]?.id || 'role-cashier',
    accessAllBranches: true,
    allowedBranches: [],
    commissionPercent: '',
    maxSalesDiscount: '',
    selectedContactsOnly: false,
    dob: '',
    gender: '',
    maritalStatus: '',
    bloodGroup: '',
    mobile: '',
    altMobile: '',
    idProofName: '',
    idProofNumber: '',
    permanentAddress: '',
    currentAddress: '',
    bankAccountHolder: '',
    bankAccountNumber: '',
    bankName: '',
    bankCode: '',
    bankBranch: '',
    taxPayerId: '',
  };
  const [uForm, setUForm] = useState(EMPTY_USER);

  // =========================================================================
  // STATES FOR /sales-commission-agents
  // =========================================================================
  const [agentModal, setAgentModal] = useState(false);
  const [editingAgentId, setEditingAgentId] = useState(null);
  const [agentForm, setAgentForm] = useState({
    surname: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    commissionPercent: '2',
  });

  // =========================================================================
  // STATES FOR /reports/sales-representative-report
  // =========================================================================
  const [repUser, setRepUser] = useState('all');
  const [repBranch, setRepBranch] = useState('all');
  const [repFrom, setRepFrom] = useState(yearStartIso);
  const [repTo, setRepTo] = useState(todayIso);
  const [repTab, setRepTab] = useState('sales'); // 'sales' | 'commission' | 'expenses'
  const [repFilterOpen, setRepFilterOpen] = useState(true);

  // =========================================================================
  // 1. /users — الموظفين (Exact Cash Cloud Dynamic User Form + List)
  // =========================================================================
  if (mode === 'users') {
    const activePlanObj = (plans || []).find((p) => p.id === settings.subscription?.planId);
    const rawMaxUsers = settings.subscription?.maxUsers ?? activePlanObj?.maxUsers ?? 3;
    const maxUsers = Number(rawMaxUsers); // 0 means Unlimited Users
    const isUnlimitedUsers = isSuperAdmin || maxUsers === 0;
    const usedUsers = staffMembers.length + 1; // +1 includes the primary account owner
    const quotaReached = !isUnlimitedUsers && usedUsers >= maxUsers;
    const quotaPct = isUnlimitedUsers ? 100 : Math.min(100, Math.round((usedUsers / Math.max(1, maxUsers)) * 100));

    const handleSubmitUser = async (e) => {
      e.preventDefault();
      setUserErr('');
      const fullName = `${uForm.surname ? `${uForm.surname} ` : ''}${uForm.firstName}${uForm.lastName ? ` ${uForm.lastName}` : ''}`.trim();
      if (!fullName) {
        setUserErr(t('الاسم الأول للموظف مطلوب', 'Employee first name is required'));
        return;
      }

      if (uForm.allowLogin && !uForm.username.trim()) {
        setUserErr(t('أدخل اسم المستخدم للدخول (بالعربية أو الإنجليزية)', 'Login username (Arabic or English) is required'));
        return;
      }

      if (!uForm.accessAllBranches && (!uForm.allowedBranches || uForm.allowedBranches.length === 0)) {
        setUserErr(t('اختر فرعاً واحداً على الأقل أو فعّل «كل الفروع»', 'Select at least one branch or enable All Branches'));
        return;
      }

      if (uForm.allowLogin && !editingUserId) {
        if (!uForm.password || uForm.password.length < 6) {
          setUserErr(t('كلمة السر يجب أن تكون 6 أحرف على الأقل', 'Password must be at least 6 chars'));
          return;
        }
        if (uForm.password !== uForm.confirmPassword) {
          setUserErr(t('كلمة السر وتأكيد كلمة السر غير متطابقين', 'Passwords do not match'));
          return;
        }
      }

      if (uForm.allowLogin && editingUserId && uForm.password) {
        if (uForm.password.length < 6) {
          setUserErr(t('كلمة السر يجب أن تكون 6 أحرف على الأقل', 'Password must be at least 6 chars'));
          return;
        }
        if (uForm.password !== uForm.confirmPassword) {
          setUserErr(t('كلمة السر وتأكيد كلمة السر غير متطابقين', 'Passwords do not match'));
          return;
        }
      }

      const roleObj = (roles || []).find((r) => r.id === uForm.roleId);
      const primaryBranch = uForm.accessAllBranches
        ? settings.branchName || 'الفرع الرئيسي'
        : uForm.allowedBranches?.[0] || settings.branchName || 'الفرع الرئيسي';

      if (editingUserId) {
        setUserSaving(true);
        try {
          await updateStaffAccount(editingUserId, {
            username: uForm.username.trim() || fullName,
            name: fullName,
            surname: uForm.surname.trim(),
            firstName: uForm.firstName.trim(),
            lastName: uForm.lastName.trim(),
            email: uForm.email.trim(),
            roleId: uForm.roleId,
            roleName: roleObj?.name || 'كاشير (Cashier)',
            active: uForm.isActive,
            enableServicePin: uForm.enableServicePin,
            allowLogin: uForm.allowLogin,
            commissionPercent: Number(uForm.commissionPercent || 0),
            maxSalesDiscount: Number(uForm.maxSalesDiscount || 0),
            selectedContactsOnly: uForm.selectedContactsOnly,
            accessAllBranches: uForm.accessAllBranches,
            allowedBranches: uForm.accessAllBranches ? [] : uForm.allowedBranches,
            branch: primaryBranch,
            dob: uForm.dob,
            gender: uForm.gender,
            maritalStatus: uForm.maritalStatus,
            idProofNumber: uForm.idProofNumber,
            currentAddress: uForm.currentAddress,
            mobile: uForm.mobile,
            bankAccountHolder: uForm.bankAccountHolder,
            bankName: uForm.bankName,
            bankAccountNumber: uForm.bankAccountNumber,
            ...(uForm.password ? { newPassword: uForm.password } : {}),
          });
          setEditingUserId(null);
          setUForm(EMPTY_USER);
          setUserView('list');
        } catch (err) {
          setUserErr(err?.message || t('تعذر تحديث بيانات الموظف', 'Failed to update employee'));
        } finally {
          setUserSaving(false);
        }
        return;
      }

      if (quotaReached) {
        setUserLimitModal(true);
        return;
      }

      setUserSaving(true);
      try {
        await createStaffAccount({
          username: uForm.username.trim() || fullName,
          name: fullName,
          surname: uForm.surname.trim(),
          firstName: uForm.firstName.trim(),
          lastName: uForm.lastName.trim(),
          email: uForm.email.trim(),
          password: uForm.password || `Tmp${Date.now().toString().slice(-6)}`,
          roleId: uForm.roleId,
          roleName: roleObj?.name || 'كاشير (Cashier)',
          branch: primaryBranch,
          isActive: uForm.isActive,
          enableServicePin: uForm.enableServicePin,
          allowLogin: uForm.allowLogin,
          commissionPercent: Number(uForm.commissionPercent || 0),
          maxSalesDiscount: Number(uForm.maxSalesDiscount || 0),
          selectedContactsOnly: uForm.selectedContactsOnly,
          accessAllBranches: uForm.accessAllBranches,
          allowedBranches: uForm.accessAllBranches ? [] : uForm.allowedBranches,
          dob: uForm.dob,
          gender: uForm.gender,
          maritalStatus: uForm.maritalStatus,
          idProofNumber: uForm.idProofNumber,
          currentAddress: uForm.currentAddress,
          mobile: uForm.mobile,
          bankAccountHolder: uForm.bankAccountHolder,
          bankName: uForm.bankName,
          bankAccountNumber: uForm.bankAccountNumber,
        });
        setUForm(EMPTY_USER);
        setUserView('list');
      } catch (err) {
        setUserErr(err?.message || t('تعذر إنشاء حساب الموظف', 'Failed to create employee'));
      } finally {
        setUserSaving(false);
      }
    };

    if (userView === 'form') {
      return (
        <div className="space-y-4">
          {renderQuickNav()}
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-blue-600" />
              {editingUserId ? t('تعديل بيانات الموظف وصلاحياته', 'Edit Employee') : t('إضافة موظف جديد', 'Add New Employee')}
            </h1>
            <button onClick={() => { setEditingUserId(null); setUserView('list'); }} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold cursor-pointer">
              <ChevronRight className="w-4 h-4" />
              {t('العودة لقائمة الموظفين', 'Back to Users')}
            </button>
          </div>

          {userErr && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">{userErr}</div>
          )}

          <form onSubmit={handleSubmitUser} className="space-y-4">
            {/* Card 1: Basic Info */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('اللقب:', 'Prefix:')}</label>
                  <input placeholder={t('السيد / السيدة / م.', 'Mr / Ms')} value={uForm.surname} onChange={(e) => setUForm({ ...uForm, surname: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الاسم:*', 'First Name:*')}</label>
                  <input required value={uForm.firstName} onChange={(e) => setUForm({ ...uForm, firstName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم العائلة:', 'Last Name:')}</label>
                  <input value={uForm.lastName} onChange={(e) => setUForm({ ...uForm, lastName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الايميل (اختياري):', 'Email (Optional):')}</label>
                  <input
                    type="email"
                    value={uForm.email}
                    onChange={(e) => setUForm({ ...uForm, email: e.target.value })}
                    placeholder={t('اختياري — يمكن الدخول باسم المستخدم', 'Optional — login with username')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-6 pt-2 border-t border-slate-100 text-xs font-bold text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={uForm.isActive} onChange={(e) => setUForm({ ...uForm, isActive: e.target.checked })} className="w-4 h-4 accent-emerald-600" />
                  {t('هل نشط؟ (نشط / غير نشط)', 'Is active?')}
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={uForm.enableServicePin} onChange={(e) => setUForm({ ...uForm, enableServicePin: e.target.checked })} className="w-4 h-4 accent-blue-600" />
                  {t('تمكين رمز الموظف للخدمة (Service Staff PIN)', 'Enable service staff PIN')}
                </label>
              </div>
            </div>

            {/* Card 2: Roles & Permissions (Dynamic Allow Login + Dynamic Branches) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  {t('الادوار والصلاحيات', 'Roles & Permissions')}
                </h2>
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-blue-700 cursor-pointer">
                  <input type="checkbox" checked={uForm.allowLogin} onChange={(e) => setUForm({ ...uForm, allowLogin: e.target.checked })} className="w-4 h-4 accent-blue-600" />
                  {t('السماح بتسجيل الدخول', 'Allow Login')}
                </label>
              </div>

              {uForm.allowLogin && (
                <div className="grid sm:grid-cols-3 gap-3 bg-blue-50/40 p-4 rounded-xl border border-blue-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('إسم المستخدم للدخول (عربي أو إنجليزي):*', 'Username (Arabic or English):*')}
                    </label>
                    <input
                      required
                      value={uForm.username}
                      onChange={(e) => setUForm({ ...uForm, username: e.target.value })}
                      placeholder={t('مثال: أحمد محمد أو cashier1', 'e.g. أحمد or cashier1')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                    />
                  </div>
                  {(!editingUserId || canChangePassword) && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {editingUserId ? t('كلمة سر جديدة (اختياري):', 'New Password (Optional):') : t('كلمة السر:*', 'Password:*')}
                        </label>
                        <input
                          type="password"
                          required={!editingUserId}
                          value={uForm.password}
                          onChange={(e) => setUForm({ ...uForm, password: e.target.value })}
                          placeholder={editingUserId ? t('اتركه فارغاً للإبقاء على الحالية', 'Leave blank to keep current') : '••••••'}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {editingUserId ? t('تأكيد كلمة السر الجديدة:', 'Confirm New Password:') : t('تأكيد كلمة السر:*', 'Confirm Password:*')}
                        </label>
                        <input
                          type="password"
                          required={!editingUserId}
                          value={uForm.confirmPassword}
                          onChange={(e) => setUForm({ ...uForm, confirmPassword: e.target.value })}
                          placeholder={editingUserId ? t('اتركه فارغاً للإبقاء على الحالية', 'Leave blank to keep current') : '••••••'}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('الصلاحية:*', 'Role:*')}</label>
                  <select value={uForm.roleId} onChange={(e) => setUForm({ ...uForm, roleId: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">
                    {(roles || []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('عرض الفروع:', 'Access Locations:')}</label>
                  <div className="space-y-1.5 text-xs font-bold">
                    <label className="flex items-center gap-2 cursor-pointer text-emerald-700">
                      <input type="checkbox" checked={uForm.accessAllBranches} onChange={(e) => setUForm({ ...uForm, accessAllBranches: e.target.checked })} className="w-4 h-4 accent-emerald-600" />
                      {t('كل الفروع', 'All Locations')}
                    </label>
                    {!uForm.accessAllBranches &&
                      branchesList.map((b) => (
                        <label key={b} className="flex items-center gap-2 ps-4 cursor-pointer text-slate-700">
                          <input
                            type="checkbox"
                            checked={uForm.allowedBranches.includes(b)}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...uForm.allowedBranches, b]
                                : uForm.allowedBranches.filter((x) => x !== b);
                              setUForm({ ...uForm, allowedBranches: next });
                            }}
                            className="w-4 h-4 accent-blue-600"
                          />
                          {b}
                        </label>
                      ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Collapsible Card 3: المبيعات */}
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <button type="button" onClick={() => setShowSalesDetails((p) => !p)} className="w-full px-5 py-3 bg-slate-50 font-black text-xs text-slate-800 flex items-center justify-between cursor-pointer">
                <span>{t('المبيعات (العمولة والخصم الأقصى)', 'Sales (Commission & Max Discount)')}</span>
                <ChevronDown className={`w-4 h-4 transition ${showSalesDetails ? 'rotate-180' : ''}`} />
              </button>
              {showSalesDetails && (
                <div className="p-5 grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('نسبة عمولة المبيعات (%):', 'Sales Commission (%):')}</label>
                    <input type="number" step="0.5" value={uForm.commissionPercent} onChange={(e) => setUForm({ ...uForm, commissionPercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('نسبة الخصم القصوى للمبيعات (%):', 'Max Sales Discount (%):')}</label>
                    <input type="number" step="0.5" value={uForm.maxSalesDiscount} onChange={(e) => setUForm({ ...uForm, maxSalesDiscount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={uForm.selectedContactsOnly} onChange={(e) => setUForm({ ...uForm, selectedContactsOnly: e.target.checked })} className="w-4 h-4 accent-blue-600" />
                      {t('السماح بعملاء وموردين محددين', 'Allow selected contacts only')}
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Collapsible Card 4: مزيد من المعلومات + تفاصيل البنك */}
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <button type="button" onClick={() => setShowMoreInfo((p) => !p)} className="w-full px-5 py-3 gradient-brand-rtl text-white font-black text-xs flex items-center justify-between cursor-pointer">
                <span>{t('مزيد من المعلومات وتفاصيل البنك', 'More Information & Bank Details')}</span>
                <span className="px-2 py-0.5 rounded bg-white/20 text-[10px]">{showMoreInfo ? t('إخفاء', 'Hide') : t('إظهار', 'Show')}</span>
              </button>
              {showMoreInfo && (
                <div className="p-5 space-y-4">
                  <div className="grid sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">{t('تاريخ الولادة:', 'DOB:')}</label>
                      <input type="date" value={uForm.dob} onChange={(e) => setUForm({ ...uForm, dob: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">{t('الجنس:', 'Gender:')}</label>
                      <select value={uForm.gender} onChange={(e) => setUForm({ ...uForm, gender: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                        <option value="">{t('يرجى الاختيار', 'Select')}</option>
                        <option value="ذكر">ذكر</option>
                        <option value="أنثى">أنثى</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">{t('الحالة الاجتماعية:', 'Marital Status:')}</label>
                      <select value={uForm.maritalStatus} onChange={(e) => setUForm({ ...uForm, maritalStatus: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                        <option value="">{t('يرجى الاختيار', 'Select')}</option>
                        <option value="أعزب">أعزب</option>
                        <option value="متزوج">متزوج</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">{t('رقم الهاتف المحمول:', 'Mobile:')}</label>
                      <input value={uForm.mobile} onChange={(e) => setUForm({ ...uForm, mobile: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">{t('رقم الهوية:', 'ID Number:')}</label>
                      <input value={uForm.idProofNumber} onChange={(e) => setUForm({ ...uForm, idProofNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-bold text-slate-600 mb-1">{t('العنوان الحالي:', 'Current Address:')}</label>
                      <input value={uForm.currentAddress} onChange={(e) => setUForm({ ...uForm, currentAddress: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100">
                    <div className="font-black text-xs text-blue-700 mb-2">{t('تفاصيل البنك', 'Bank Details')}</div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input placeholder={t('اسم صاحب الحساب', 'Account Holder')} value={uForm.bankAccountHolder} onChange={(e) => setUForm({ ...uForm, bankAccountHolder: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                      <input placeholder={t('رقم حساب البنك', 'Account Number')} value={uForm.bankAccountNumber} onChange={(e) => setUForm({ ...uForm, bankAccountNumber: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                      <input placeholder={t('اسم البنك', 'Bank Name')} value={uForm.bankName} onChange={(e) => setUForm({ ...uForm, bankName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setUserView('list')} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" disabled={userSaving} className="px-7 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer disabled:opacity-50">
                {userSaving ? t('جاري الحفظ...', 'Saving...') : t('حفظ الموظف', 'Save Employee')}
              </button>
            </div>
          </form>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {renderQuickNav()}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              {t('الموظفين وإدارة المستخدمين', 'Employees & Users')}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
              <span className="text-slate-500">
                {t('المستخدمون الحاليون (شامل المالك):', 'Current Users:')}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-black ${
                  quotaReached
                    ? 'bg-rose-100 text-rose-700'
                    : isUnlimitedUsers
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                {usedUsers} / {isUnlimitedUsers ? t('غير محدود', 'Unlimited') : `${maxUsers} مستخدم في باقة ${activePlanObj?.nameAr || settings.subscription?.planName || 'الحالية'}`}
              </span>
              {!isUnlimitedUsers && (
                <>
                  <div className="w-24 h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${quotaReached ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${quotaPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500">
                    {quotaReached ? t('(اكتمل الحد الأقصى للباقة)', '(Limit Reached)') : t(`(متبقي ${maxUsers - usedUsers} متاح)`, `(${maxUsers - usedUsers} left)`)}
                  </span>
                </>
              )}
              {currentWorkspaceCode && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(currentWorkspaceCode).catch(() => {});
                    showToast?.(t(`تم نسخ كود المنشأة: ${currentWorkspaceCode}`, `Copied code: ${currentWorkspaceCode}`));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-black text-[11px] hover:bg-indigo-100 cursor-pointer"
                  title={t('كود ربط تسجيل الدخول للموظفين على أي جهاز جديد', 'Business code for staff login on any device')}
                >
                  <span>{t('كود المنشأة:', 'Code:')}</span>
                  <span className="font-mono" dir="ltr">{currentWorkspaceCode}</span>
                  <Copy className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="الموظفين"
              sheetName="الموظفين"
              headers={['اسم المستخدم', 'الإسم', 'الصلاحية', 'الايميل']}
              rows={staffMembers.map((u) => [u.username, u.name, u.roleName || u.role, u.email])}
            />
            {canCreateUser && (
              <button
                onClick={() => {
                  if (quotaReached) {
                    setUserLimitModal(true);
                    return;
                  }
                  setEditingUserId(null);
                  setUserErr('');
                  setUForm(EMPTY_USER);
                  setUserView('form');
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer ${
                  quotaReached ? 'bg-amber-600 hover:bg-amber-700' : 'gradient-brand-rtl'
                }`}
              >
                <Plus className="w-4 h-4" />
                {quotaReached ? t('الحد مكتمل — ترقية', 'Limit Reached') : t('إضافة', 'Add')}
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          {!canViewUsers ? (
            <div className="p-8 text-center text-rose-700 font-black text-xs">
              {t('غير مسموح: ليس لديك صلاحية للاطلاع على قائمة الموظفين. تواصل مع مدير المنشأة.', 'Access denied: you do not have permission to view employees.')}
            </div>
          ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-start">{t('إسم المستخدم للدخول (عربي / إنجليزي)', 'Username')}</th>
                <th className="px-4 py-3 text-start">{t('الإسم', 'Name')}</th>
                <th className="px-4 py-3 text-center">{t('الصلاحية', 'Role')}</th>
                <th className="px-4 py-3 text-center">{t('الفروع', 'Branches')}</th>
                <th className="px-4 py-3 text-start">{t('الايميل', 'Email')}</th>
                <th className="px-4 py-3 text-center no-print">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-emerald-50/40">
                <td className="px-4 py-3 font-mono font-bold text-emerald-700">owner</td>
                <td className="px-4 py-3 font-extrabold text-slate-900">{settings.ownerName || settings.businessName}</td>
                <td className="px-4 py-3 text-center"><span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-black">{t('مالك المنشأة', 'Admin')}</span></td>
                <td className="px-4 py-3 text-center text-emerald-700 font-bold">{t('كل الفروع', 'All Branches')}</td>
                <td className="px-4 py-3 text-slate-600">{settings.email || '—'}</td>
                <td className="px-4 py-3 text-center text-slate-400">—</td>
              </tr>
              {staffMembers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-blue-600">{u.username || '—'}</td>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-center"><span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">{u.roleName || u.role}</span></td>
                  <td className="px-4 py-3 text-center">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                      {u.accessAllBranches !== false
                        ? t('كل الفروع', 'All')
                        : (u.allowedBranches || []).join('، ') || u.branch || t('محدد', 'Assigned')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{u.email || t('اختياري', 'Optional')}</td>
                  <td className="px-4 py-3 text-center no-print">
                    <div className="inline-flex items-center gap-1">
                      <button onClick={() => setViewUserObj(u)} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"><Eye className="w-3 h-3" />{t('فحص', 'View')}</button>
                      {canEditUser && (
                        <button
                          onClick={() => {
                            const parts = String(u.name || '').trim().split(/\s+/);
                            const resolvedBranches =
                              Array.isArray(u.allowedBranches) && u.allowedBranches.length > 0
                                ? u.allowedBranches
                                : u.branch && u.accessAllBranches === false
                                ? [u.branch]
                                : [];
                            setEditingUserId(u.id);
                            setUserErr('');
                            setUForm({
                              ...EMPTY_USER,
                              surname: u.surname || '',
                              firstName: u.firstName || parts[0] || u.name || '',
                              lastName: u.lastName != null ? u.lastName : parts.slice(1).join(' '),
                              email: u.email || '',
                              username: u.username || '',
                              password: '',
                              confirmPassword: '',
                              roleId: u.roleId || roles?.[1]?.id || 'role-cashier',
                              isActive: u.active !== false,
                              enableServicePin: Boolean(u.enableServicePin),
                              allowLogin: u.allowLogin !== false,
                              accessAllBranches: u.accessAllBranches !== false,
                              allowedBranches: resolvedBranches,
                              commissionPercent: String(u.commissionPercent || ''),
                              maxSalesDiscount: String(u.maxSalesDiscount || ''),
                              selectedContactsOnly: Boolean(u.selectedContactsOnly),
                              dob: u.dob || '',
                              gender: u.gender || '',
                              maritalStatus: u.maritalStatus || '',
                              idProofNumber: u.idProofNumber || '',
                              currentAddress: u.currentAddress || '',
                              bankAccountHolder: u.bankAccountHolder || '',
                              mobile: u.mobile || '',
                              bankName: u.bankName || '',
                              bankAccountNumber: u.bankAccountNumber || '',
                            });
                            setUserView('form');
                          }}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                          title={t('تعديل', 'Edit')}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDeleteUser && (
                        <button onClick={() => removeStaffAccount(u.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>

        {userLimitModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-slate-900">
                {t('تم الوصول إلى الحد الأقصى لعدد المستخدمين', 'Max Users Limit Reached')}
              </h3>
              <p className="text-xs text-slate-600">
                {t(
                  `باقتك الحالية تسمح بعدد (${maxUsers}) مستخدمين كحد أقصى. يرجى ترقية الباقة أو التواصل مع المدير العام لزيادة عدد المستخدمين.`,
                  `Your current plan allows up to ${maxUsers} users. Please upgrade to add more.`
                )}
              </p>
              <div className="flex justify-center gap-2">
                <button onClick={() => setUserLimitModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                <button onClick={() => { setUserLimitModal(false); onSelectTab?.('subscription'); }} className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('ترقية الباقة', 'Upgrade Plan')}</button>
              </div>
            </div>
          </div>
        )}

        {viewUserObj && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{viewUserObj.name}</h3>
                <button onClick={() => setViewUserObj(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="text-xs space-y-2 bg-slate-50 p-4 rounded-2xl">
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('اسم المستخدم:', 'Username:')}</span><span className="font-mono font-bold">{viewUserObj.username}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('البريد:', 'Email:')}</span><span>{viewUserObj.email}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('الصلاحية:', 'Role:')}</span><span className="font-bold text-blue-700">{viewUserObj.roleName || viewUserObj.role}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('العمولة %:', 'Commission:')}</span><span className="font-black text-emerald-700">{viewUserObj.commissionPercent || 0}%</span></div>
              </div>
              <button onClick={() => setViewUserObj(null)} className="w-full py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. /sales-commission-agents — مندوبي المبيعات (Firebase-persisted)
  // =========================================================================
  if (mode === 'sales-commission-agents') {
    const agents = addonData.commission_agents || [];

    const handleSaveAgent = async (e) => {
      e.preventDefault();
      if (!agentForm.firstName.trim()) return;
      const fullName = `${agentForm.surname ? `${agentForm.surname} ` : ''}${agentForm.firstName}${agentForm.lastName ? ` ${agentForm.lastName}` : ''}`.trim();
      await saveAddonRecord('commission_agents', {
        id: editingAgentId || `ag-${Date.now()}`,
        ...agentForm,
        name: fullName,
        commissionPercent: Number(agentForm.commissionPercent || 0),
      });
      setAgentModal(false);
      setEditingAgentId(null);
      showToast(t('تم حفظ مندوب المبيعات بنجاح', 'Sales agent saved'));
    };

    return (
      <div className="space-y-4">
        {renderQuickNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Percent className="w-5 h-5 text-emerald-600" />
            {t('مندوبي المبيعات', 'Sales Commission Agents')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="مندوبي-المبيعات"
              sheetName="مندوبي المبيعات"
              headers={['الإسم', 'الايميل', 'رقم الاتصال', 'العنوان', 'نسبة عمولة المبيعات (%)']}
              rows={agents.map((a) => [a.name, a.email || '', a.phone || '', a.address || '', a.commissionPercent || 0])}
            />
            {canCreateUser && (
              <button
                onClick={() => {
                  setEditingAgentId(null);
                  setAgentForm({ surname: '', firstName: '', lastName: '', email: '', phone: '', address: '', commissionPercent: '2' });
                  setAgentModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('إضافة', 'Add')}
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          {!canViewUsers ? (
            <div className="p-8 text-center text-rose-700 font-black text-xs">
              {t('غير مسموح: ليس لديك صلاحية للاطلاع على قائمة الموظفين. تواصل مع مدير المنشأة.', 'Access denied: you do not have permission to view employees.')}
            </div>
          ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-start">{t('الإسم', 'Name')}</th>
                <th className="px-4 py-3 text-start">{t('الايميل', 'Email')}</th>
                <th className="px-4 py-3 text-start">{t('رقم الاتصال', 'Contact #')}</th>
                <th className="px-4 py-3 text-start">{t('العنوان', 'Address')}</th>
                <th className="px-4 py-3 text-center">{t('نسبة عمولة المبيعات (%)', 'Sales Commission (%)')}</th>
                <th className="px-4 py-3 text-center no-print">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agents.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا يوجد مندوبو مبيعات مضافون حتى الآن', 'No sales agents added yet')}</td></tr>
              ) : (
                agents.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-extrabold text-slate-900">{a.name}</td>
                    <td className="px-4 py-3 text-slate-500">{a.email || '—'}</td>
                    <td className="px-4 py-3 font-mono">{a.phone || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{a.address || '—'}</td>
                    <td className="px-4 py-3 text-center font-black text-emerald-700">{a.commissionPercent || 0}%</td>
                    <td className="px-4 py-3 text-center no-print">
                      <div className="inline-flex items-center gap-1">
                        {canEditUser && (
                          <button onClick={() => { setEditingAgentId(a.id); setAgentForm({ surname: a.surname || '', firstName: a.firstName || a.name, lastName: a.lastName || '', email: a.email || '', phone: a.phone || '', address: a.address || '', commissionPercent: String(a.commissionPercent || 0) }); setAgentModal(true); }} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                        )}
                        {canDeleteUser && (
                          <button onClick={() => removeAddonRecord('commission_agents', a.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          )}
        </div>

        {agentModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base text-slate-900">{editingAgentId ? t('تعديل مندوب مبيعات', 'Edit Sales Agent') : t('إضافة مندوب مبيعات', 'Add Sales Agent')}</h3>
                <button onClick={() => setAgentModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveAgent} className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('اللقب:', 'Prefix:')}</label>
                    <input value={agentForm.surname} onChange={(e) => setAgentForm({ ...agentForm, surname: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('الاسم:*', 'First Name:*')}</label>
                    <input required value={agentForm.firstName} onChange={(e) => setAgentForm({ ...agentForm, firstName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم العائلة:', 'Last Name:')}</label>
                    <input value={agentForm.lastName} onChange={(e) => setAgentForm({ ...agentForm, lastName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('الايميل:', 'Email:')}</label>
                    <input type="email" value={agentForm.email} onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('رقم الاتصال:', 'Phone:')}</label>
                    <input value={agentForm.phone} onChange={(e) => setAgentForm({ ...agentForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('العنوان:', 'Address:')}</label>
                  <input value={agentForm.address} onChange={(e) => setAgentForm({ ...agentForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('نسبة عمولة المبيعات (%):', 'Sales Commission (%):')}</label>
                  <input type="number" step="0.5" value={agentForm.commissionPercent} onChange={(e) => setAgentForm({ ...agentForm, commissionPercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setAgentModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ', 'Save')}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. /reports/sales-representative-report — تقرير مندوبي المبيعات (3 Tabs)
  // =========================================================================
  const allRepUsers = useMemo(() => {
    const set = new Set([settings.ownerName || 'المدير العام', user?.name || 'admin']);
    staffMembers.forEach((s) => s.name && set.add(s.name));
    (addonData.commission_agents || []).forEach((a) => a.name && set.add(a.name));
    invoices.forEach((i) => i.cashier && set.add(i.cashier));
    return Array.from(set);
  }, [settings.ownerName, user?.name, staffMembers, addonData.commission_agents, invoices]);

  const fSales = invoices.filter(
    (i) =>
      (repUser === 'all' || (i.cashier || i.createdBy || '') === repUser) &&
      (repBranch === 'all' || (i.branch || settings.branchName) === repBranch) &&
      (!repFrom || (i.date || '') >= repFrom) &&
      (!repTo || (i.date || '') <= repTo)
  );
  const fExp = expenses.filter(
    (e) =>
      (repUser === 'all' || (e.createdBy || '') === repUser) &&
      (repBranch === 'all' || (e.branch || settings.branchName) === repBranch) &&
      (!repFrom || (e.date || '') >= repFrom) &&
      (!repTo || (e.date || '') <= repTo)
  );

  const sumSales = fSales.reduce((s, i) => s + Number(i.total || 0), 0);
  const sumPaid = fSales.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const sumDue = Math.max(0, sumSales - sumPaid);
  const sumExp = fExp.reduce((s, e) => s + Number(e.amount || 0), 0);

  return (
    <div className="space-y-4">
      {renderQuickNav()}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-blue-600" />
          {t('تقرير مندوبي المبيعات', 'Sales Representative Report')}
        </h1>
        <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print">
          <Printer className="w-3.5 h-3.5" />
          {t('طباعة', 'Print')}
        </button>
      </div>

      {/* Collapsible Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 no-print">
        <button onClick={() => setRepFilterOpen((p) => !p)} className="text-xs font-black text-blue-700 flex items-center gap-1.5 cursor-pointer">
          <Filter className="w-4 h-4" />
          {t('التصفية', 'Filters')}
        </button>
        {repFilterOpen && (
          <div className="grid sm:grid-cols-4 gap-3">
            <select value={repUser} onChange={(e) => setRepUser(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('المستخدم: الكل', 'User: All')}</option>
              {allRepUsers.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <select value={repBranch} onChange={(e) => setRepBranch(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('كل الفروع', 'All Branches')}</option>
              {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <input type="date" value={repFrom} onChange={(e) => setRepFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
            <input type="date" value={repTo} onChange={(e) => setRepTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          </div>
        )}
      </div>

      {/* Summary KPI Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 grid sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
          <div className="text-xs font-bold text-emerald-700">{t('اجمالي المبيعات - اجمالى مرجع المبيعات:', 'Total Sales - Sales Return:')}</div>
          <div className="text-xl font-black text-emerald-800 mt-1">{formatMoney(sumSales)}</div>
        </div>
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
          <div className="text-xs font-bold text-rose-700">{t('مجموع المصاريف:', 'Total Expenses:')}</div>
          <div className="text-xl font-black text-rose-800 mt-1">{formatMoney(sumExp)}</div>
        </div>
      </div>

      {/* 3 Tabs */}
      <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 no-print">
        {[
          { id: 'sales', label: 'المبيعات المضافة' },
          { id: 'commission', label: 'المبيعات إلى العمولة' },
          { id: 'expenses', label: 'المصاريف' },
        ].map((tb) => (
          <button
            key={tb.id}
            onClick={() => setRepTab(tb.id)}
            className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
              repTab === tb.id ? 'gradient-brand-rtl text-white' : 'text-slate-600'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        {repTab !== 'expenses' ? (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة رقم.', 'Invoice #')}</th>
                <th className="px-3 py-3 text-start">{t('اسم العميل', 'Customer')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-center">{t('حالة الدفع', 'Payment Status')}</th>
                <th className="px-3 py-3 text-end">{t('المبلغ', 'Total')}</th>
                <th className="px-3 py-3 text-end">{t('مدفوعات المبيعات', 'Paid')}</th>
                <th className="px-3 py-3 text-end">{t('المتبقى', 'Due')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fSales.map((inv) => {
                const due = Math.max(0, Number(inv.total || 0) - Number(inv.paidAmount || 0));
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-mono">{inv.date}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                    <td className="px-3 py-2.5 font-extrabold">{inv.customerName || 'عميل نقدي'}</td>
                    <td className="px-3 py-2.5">{inv.branch || settings.branchName}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${due <= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                        {due <= 0 ? t('مدفوع', 'Paid') : t('مستحق', 'Due')}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-end font-black">{formatMoney(inv.total)}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-emerald-700">{formatMoney(inv.paidAmount)}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-rose-600">{formatMoney(due)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-100 font-black">
              <tr>
                <td colSpan={5} className="px-3 py-3">{t('المجموع:', 'Total:')}</td>
                <td className="px-3 py-3 text-end text-slate-900">{formatMoney(sumSales)}</td>
                <td className="px-3 py-3 text-end text-emerald-700">{formatMoney(sumPaid)}</td>
                <td className="px-3 py-3 text-end text-rose-700">{formatMoney(sumDue)}</td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                <th className="px-3 py-3 text-start">{t('فئة المصروف', 'Category')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-end">{t('المبلغ', 'Amount')}</th>
                <th className="px-3 py-3 text-start">{t('صرف بواسطة', 'By')}</th>
                <th className="px-3 py-3 text-start">{t('سبب الصرف', 'Reason')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fExp.map((e) => (
                <tr key={e.id}>
                  <td className="px-3 py-2.5 font-mono">{e.date}</td>
                  <td className="px-3 py-2.5 font-mono text-blue-600">{e.refNo || e.id.slice(-5)}</td>
                  <td className="px-3 py-2.5 font-bold">{e.category}</td>
                  <td className="px-3 py-2.5">{e.branch || settings.branchName}</td>
                  <td className="px-3 py-2.5 text-end font-black text-rose-700">{formatMoney(e.amount)}</td>
                  <td className="px-3 py-2.5">{e.createdBy || 'الإدارة'}</td>
                  <td className="px-3 py-2.5 text-slate-600">{e.title || e.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
