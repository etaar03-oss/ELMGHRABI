import React, { useState, useMemo } from 'react';
import {
  Dumbbell,
  Users,
  CreditCard,
  Clock,
  Package,
  Calendar,
  Settings as SettingsIcon,
  HeartPulse,
  Utensils,
  IdCard,
  Plus,
  Search,
  Edit3,
  Trash2,
  Printer,
  X,
  LogIn,
  LogOut,
  CheckCircle2,
  ArrowRightLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

const GYM_TABS = [
  { id: 'dashboard', labelAr: 'لوحة المتابعة', labelEn: 'Dashboard', icon: Dumbbell },
  { id: 'members', labelAr: 'الأعضاء', labelEn: 'Members', icon: Users },
  { id: 'subscriptions', labelAr: 'الاشتراكات', labelEn: 'Subscriptions', icon: CreditCard },
  { id: 'attendance', labelAr: 'الحضور', labelEn: 'Attendance', icon: Clock },
  { id: 'packages', labelAr: 'الباقات', labelEn: 'Packages', icon: Package },
  { id: 'classes', labelAr: 'الفصول', labelEn: 'Classes', icon: Calendar },
  { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: SettingsIcon },
];

const DURATION_DAYS = {
  شهري: 30,
  'ربع سنوي': 90,
  'نصف سنوي': 180,
  سنوي: 365,
  'مدى الحياة': 36500,
};

export function GymPage() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    createInvoice,
    settings,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const todayIso = new Date().toISOString().slice(0, 10);
  const monthPrefix = todayIso.slice(0, 7);

  // Exact 10 Cash Cloud Gym Permissions
  const GYM_PERM_KEYS = [
    'gym.members', 'gym.subscriptions', 'gym.attendance', 'gym.packages',
    'gym.health', 'gym.settings', 'gym.classes',
    'gym.payment_add', 'gym.payment_edit', 'gym.payment_delete',
  ];
  const hasAnyGranularGym = typeof hasPermission === 'function' && GYM_PERM_KEYS.some((k) => hasPermission(k));
  const canGym = (perm) =>
    isSuperAdmin ||
    isCompanyAdmin ||
    hasPermission?.(perm) ||
    (!hasAnyGranularGym && hasPermission?.('module.gym'));

  const [tab, setTab] = useState('dashboard');

  const members = useMemo(() => (Array.isArray(addonData?.gym_members) ? addonData.gym_members : []), [addonData?.gym_members]);
  const packages = useMemo(() => (Array.isArray(addonData?.gym_packages) ? addonData.gym_packages : []), [addonData?.gym_packages]);
  const subscriptions = useMemo(() => (Array.isArray(addonData?.gym_subscriptions) ? addonData.gym_subscriptions : []), [addonData?.gym_subscriptions]);
  const attendance = useMemo(() => (Array.isArray(addonData?.gym_attendance) ? addonData.gym_attendance : []), [addonData?.gym_attendance]);
  const healthLogs = useMemo(() => (Array.isArray(addonData?.gym_health) ? addonData.gym_health : []), [addonData?.gym_health]);
  const dietPlans = useMemo(() => (Array.isArray(addonData?.gym_diets) ? addonData.gym_diets : []), [addonData?.gym_diets]);
  const classes = useMemo(() => (Array.isArray(addonData?.gym_classes) ? addonData.gym_classes : []), [addonData?.gym_classes]);
  const savedGymSettings = useMemo(() => (addonData?.gym_settings || [])[0] || {}, [addonData?.gym_settings]);

  // Dashboard stats
  const activeSubs = subscriptions.filter((s) => !s.endDate || s.endDate >= todayIso);
  const activeMemberIds = new Set(activeSubs.map((s) => s.memberId));
  const newMembersThisMonth = members.filter((m) => (m.createdAt || '').startsWith(monthPrefix)).length;
  const todayAttendance = attendance.filter((a) => a.date === todayIso);
  const insideGymCount = todayAttendance.filter((a) => a.inTime && !a.outTime).length;
  const expiringSoon = activeSubs.filter((s) => {
    if (!s.endDate) return false;
    const diff = Math.round((new Date(s.endDate) - new Date(todayIso)) / 86400000);
    return diff >= 0 && diff <= 7;
  });

  // Modals & State
  const [memberSearch, setMemberSearch] = useState('');
  const [memberModal, setMemberModal] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    mobile: '',
    altMobile: '',
    email: '',
    dob: '',
    gender: 'ذكر',
    address: '',
    district: '',
    city: 'القاهرة',
  });

  // Sub-modals for Member row actions
  const [profileMember, setProfileMember] = useState(null);
  const [healthMember, setHealthMember] = useState(null);
  const [healthForm, setHealthForm] = useState({
    date: todayIso,
    neck: '',
    leftArm: '',
    rightArm: '',
    chest: '',
    upperWaist: '',
    lowerWaist: '',
    hips: '',
    leftThigh: '',
    rightThigh: '',
    calf: '',
    heightCm: '',
    weightKg: '',
    shoulders: '',
    bodyFatPct: '',
    visceralFat: '',
    subcutaneousFat: '',
    muscleMassPct: '',
    notes: '',
  });

  const [dietMember, setDietMember] = useState(null);
  const [dietForm, setDietForm] = useState({
    morning: '',
    breakfast: '',
    beforeLunch: '',
    lunch: '',
    afternoon: '',
    evening: '',
    dinner: '',
    beforeBed: '',
    preWorkout: '',
    postWorkout: '',
    notes: '',
  });

  const [subModal, setSubModal] = useState(false);
  const [editingSubId, setEditingSubId] = useState(null);
  const [subForm, setSubForm] = useState({
    memberId: '',
    packageId: '',
    startDate: todayIso,
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    discountPct: 0,
    paidAmount: 0,
    paymentMethod: 'نقدي',
  });

  const [subFilterMember, setSubFilterMember] = useState('all');
  const [subFilterPkg, setSubFilterPkg] = useState('all');
  const [subFilterPay, setSubFilterPay] = useState('all');

  const [pkgModal, setPkgModal] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState(null);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    amount: '',
    duration: 'شهري',
    classesText: '',
    notes: '',
    active: true,
  });

  const [classModal, setClassModal] = useState(false);
  const [editingClassId, setEditingClassId] = useState(null);
  const [classForm, setClassForm] = useState({
    name: '',
    startTime: '17:00',
    endTime: '18:00',
    description: '',
  });

  const [gymSettingsForm, setGymSettingsForm] = useState({
    phone: savedGymSettings.phone ?? settings.phone ?? '',
    email: savedGymSettings.email ?? settings.email ?? '',
    website: savedGymSettings.website ?? '',
    address: savedGymSettings.address ?? settings.address ?? '',
  });

  // Auto-calculate BMI for health form
  const calcBmi = (weightKg, heightCm) => {
    const w = Number(weightKg || 0);
    const h = Number(heightCm || 0) / 100;
    if (w <= 0 || h <= 0) return '—';
    return (w / (h * h)).toFixed(1);
  };

  // Handlers
  const handleSaveMember = async (e) => {
    e.preventDefault();
    if (!memberForm.name.trim() || !memberForm.mobile.trim()) return;
    const existing = editingMemberId ? members.find((m) => m.id === editingMemberId) : null;
    await saveAddonRecord('gym_members', {
      id: editingMemberId || `gymm-${Date.now()}`,
      memberCode: existing?.memberCode || `GYM-${String(members.length + 1001)}`,
      ...memberForm,
      createdAt: existing?.createdAt || todayIso,
    });
    setMemberModal(false);
    setEditingMemberId(null);
    showToast(t('تم حفظ بيانات عضو الجيم بنجاح', 'Gym member saved'));
  };

  const openSubscribeModal = (memberId = '', subToEdit = null) => {
    if (subToEdit) {
      setEditingSubId(subToEdit.id);
      setSubForm({
        memberId: subToEdit.memberId,
        packageId: subToEdit.packageId,
        startDate: subToEdit.startDate || todayIso,
        endDate: subToEdit.endDate || todayIso,
        discountPct: Number(subToEdit.discountPct || 0),
        paidAmount: Number(subToEdit.paidAmount || 0),
        paymentMethod: subToEdit.paymentMethod || 'نقدي',
      });
    } else {
      const defPkg = packages.find((p) => p.active !== false) || packages[0];
      const days = DURATION_DAYS[defPkg?.duration || 'شهري'] || 30;
      setEditingSubId(null);
      setSubForm({
        memberId: memberId || members[0]?.id || '',
        packageId: defPkg?.id || '',
        startDate: todayIso,
        endDate: new Date(Date.now() + days * 86400000).toISOString().slice(0, 10),
        discountPct: 0,
        paidAmount: Number(defPkg?.amount || 0),
        paymentMethod: 'نقدي',
      });
    }
    setSubModal(true);
  };

  const handleSaveSubscription = async (e) => {
    e.preventDefault();
    const mem = members.find((m) => m.id === subForm.memberId);
    const pkg = packages.find((p) => p.id === subForm.packageId);
    if (!mem || !pkg) {
      showToast(t('يرجى إضافة عضو وباقة أولاً', 'Select member and package'), 'info');
      return;
    }
    const baseAmt = Number(pkg.amount || 0);
    const discPct = Number(subForm.discountPct || 0);
    const netTotal = Math.max(0, Math.round(baseAmt * (1 - discPct / 100) * 100) / 100);
    const paid = Number(subForm.paidAmount || 0);
    const due = Math.max(0, netTotal - paid);

    await saveAddonRecord('gym_subscriptions', {
      id: editingSubId || `gyms-${Date.now()}`,
      memberId: mem.id,
      memberName: mem.name,
      memberPhone: mem.mobile,
      packageId: pkg.id,
      packageName: pkg.name,
      packagePrice: baseAmt,
      discountPct: discPct,
      total: netTotal,
      paidAmount: paid,
      dueAmount: due,
      paymentStatus: due <= 0 && netTotal > 0 ? 'مدفوع' : paid > 0 ? 'جزئي' : 'مستحق',
      paymentMethod: subForm.paymentMethod || 'نقدي',
      startDate: subForm.startDate,
      endDate: subForm.endDate,
      createdAt: todayIso,
      createdBy: user?.name || 'admin',
    });

    // Also stamp latest package onto member record
    await saveAddonRecord('gym_members', { ...mem, activePackageName: pkg.name, activeEndDate: subForm.endDate });
    setSubModal(false);
    setEditingSubId(null);
    showToast(t('تم تسجيل اشتراك العضو والدفعة بنجاح', 'Subscription saved'));
  };

  const handleCheckInOut = async (mem, type) => {
    const existing = todayAttendance.find((a) => a.memberId === mem.id);
    const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    if (type === 'in') {
      await saveAddonRecord('gym_attendance', {
        id: existing?.id || `gyma-${Date.now()}`,
        memberId: mem.id,
        memberName: mem.name,
        email: mem.email || '',
        mobile: mem.mobile || '',
        date: todayIso,
        inTime: existing?.inTime || nowTime,
        outTime: '',
      });
      showToast(t(`تم تسجيل دخول ${mem.name} للجيم (${nowTime})`, 'Checked in'));
    } else if (existing) {
      await saveAddonRecord('gym_attendance', {
        ...existing,
        outTime: nowTime,
      });
      showToast(t(`تم تسجيل خروج ${mem.name} (${nowTime})`, 'Checked out'));
    }
  };

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return members.filter(
      (m) =>
        !q ||
        String(m.name || '').toLowerCase().includes(q) ||
        String(m.mobile || '').includes(q) ||
        String(m.memberCode || '').toLowerCase().includes(q)
    );
  }, [members, memberSearch]);

  const filteredSubscriptions = useMemo(() => {
    return subscriptions.filter((s) => {
      if (subFilterMember !== 'all' && s.memberId !== subFilterMember) return false;
      if (subFilterPkg !== 'all' && s.packageId !== subFilterPkg) return false;
      if (subFilterPay !== 'all' && s.paymentStatus !== subFilterPay) return false;
      return true;
    });
  }, [subscriptions, subFilterMember, subFilterPkg, subFilterPay]);

  return (
    <div className="space-y-4">
      {/* Top Cash Cloud /gym/* Horizontal Nav */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-2.5 shadow-xs no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-emerald-600" />
            {t('إدارة الجيم والاشتراكات (Gym)', 'Gym & Memberships Management')}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            {canGym('gym.members') && (
              <button
                type="button"
                onClick={() => {
                  setEditingMemberId(null);
                  setMemberForm({ name: '', mobile: '', altMobile: '', email: '', dob: '', gender: 'ذكر', address: '', district: '', city: 'القاهرة' });
                  setMemberModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('إضافة عضو', 'Add Member')}
              </button>
            )}
            {canGym('gym.subscriptions') && (
              <button
                type="button"
                onClick={() => openSubscribeModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5" />
                {t('إضافة اشتراك', 'Add Subscription')}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2">
          {GYM_TABS.filter((tb) => {
            if (tb.id === 'members' && !canGym('gym.members')) return false;
            if (tb.id === 'subscriptions' && !canGym('gym.subscriptions')) return false;
            if (tb.id === 'attendance' && !canGym('gym.attendance')) return false;
            if (tb.id === 'packages' && !canGym('gym.packages')) return false;
            if (tb.id === 'classes' && !canGym('gym.classes')) return false;
            if (tb.id === 'settings' && !canGym('gym.settings')) return false;
            return true;
          }).map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTab(tb.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  tab === tb.id ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t(tb.labelAr, tb.labelEn)}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. DASHBOARD (/gym/dashboard) */}
      {tab === 'dashboard' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500">{t('إجمالي الأعضاء', 'Total Members')}</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{members.length}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500">{t('الأعضاء النشطون', 'Active Members')}</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">{activeMemberIds.size}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500">{t('أعضاء جدد هذا الشهر', 'New This Month')}</div>
              <div className="text-2xl font-black text-blue-700 mt-1">{newMembersThisMonth}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500">{t('داخل الجيم الآن (الحضور اليوم)', 'Inside Gym Today')}</div>
              <div className="text-2xl font-black text-indigo-700 mt-1">{insideGymCount}</div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
              <h2 className="font-black text-sm text-slate-900">{t('ملخص الحضور اليوم', 'Today Attendance Summary')} ({todayAttendance.length})</h2>
              {todayAttendance.length === 0 ? (
                <div className="text-xs text-slate-400 font-bold py-6 text-center">{t('لا توجد تسجيلات حضور اليوم بعد', 'No check-ins today')}</div>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {todayAttendance.slice(0, 8).map((a) => (
                    <div key={a.id} className="py-2 flex items-center justify-between">
                      <span className="font-extrabold text-slate-800">{a.memberName}</span>
                      <span className="font-mono text-emerald-700 font-bold">دخول: {a.inTime} {a.outTime ? `• خروج: ${a.outTime}` : '• داخل الجيم'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
              <h2 className="font-black text-sm text-slate-900">{t('ملخص الاشتراك (سينتهي قريباً خلال 7 أيام)', 'Expiring Subscriptions (<= 7 days)')} ({expiringSoon.length})</h2>
              {expiringSoon.length === 0 ? (
                <div className="text-xs text-slate-400 font-bold py-6 text-center">{t('لا توجد اشتراكات تنتهي خلال 7 أيام', 'No subscriptions expiring soon')}</div>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {expiringSoon.map((s) => (
                    <div key={s.id} className="py-2 flex items-center justify-between">
                      <div>
                        <b className="text-slate-900">{s.memberName}</b>
                        <div className="text-[11px] text-slate-500">{s.packageName}</div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono font-bold">{s.endDate}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. MEMBERS (/gym/members) */}
      {tab === 'members' && canGym('gym.members') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder={t('بحث بالاسم أو الموبايل أو الكود...', 'Search member...')}
                className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
              />
            </div>
            <ExcelToolbar
              compact
              filename={`ELMGHRABI-GymMembers-${todayIso}.xlsx`}
              headers={['الكود', 'الإسم', 'الموبايل', 'الايميل', 'الباقة', 'تاريخ الإنشاء']}
              rows={filteredMembers.map((m) => [m.memberCode, m.name, m.mobile, m.email || '', m.activePackageName || 'بدون باقة', m.createdAt])}
            />
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 font-extrabold">
                <tr>
                  <th className="px-3 py-3 text-start">{t('الإسم', 'Name')}</th>
                  <th className="px-3 py-3 text-center">{t('الكود / الجنس', 'Code / Gender')}</th>
                  <th className="px-3 py-3 text-start">{t('الايميل', 'Email')}</th>
                  <th className="px-3 py-3 text-start">{t('الموبايل', 'Mobile')}</th>
                  <th className="px-3 py-3 text-start">{t('الباقة', 'Package')}</th>
                  <th className="px-3 py-3 text-center">{t('تاريخ الإنشاء', 'Created')}</th>
                  <th className="px-3 py-3 text-center">{t('خيار', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 font-bold">{t('لا يوجد أعضاء مسجلين بعد — اضغط "إضافة عضو"', 'No members yet')}</td>
                  </tr>
                ) : (
                  filteredMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-extrabold text-slate-900">{m.name}</td>
                      <td className="px-3 py-3 text-center font-mono text-slate-600">{m.memberCode} • {m.gender || 'ذكر'}</td>
                      <td className="px-3 py-3 text-slate-500">{m.email || '—'}</td>
                      <td className="px-3 py-3 font-mono font-bold text-blue-700">{m.mobile}</td>
                      <td className="px-3 py-3">
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                          {m.activePackageName || t('غير مشترك', 'None')}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-slate-500">{m.createdAt}</td>
                      <td className="px-3 py-3 text-center">
                        <div className="inline-flex flex-wrap justify-center gap-1">
                          {canGym('gym.health') && (
                            <button
                              type="button"
                              onClick={() => {
                                setHealthMember(m);
                                setHealthForm((f) => ({ ...f, date: todayIso }));
                              }}
                              title="الصحة والقياسات"
                              className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <HeartPulse className="w-3 h-3" /> الصحة
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setProfileMember(m)}
                            title="الملف الشخصي وبطاقة العضوية"
                            className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <IdCard className="w-3 h-3" /> بطاقة
                          </button>
                          {canGym('gym.subscriptions') && (
                            <button
                              type="button"
                              onClick={() => openSubscribeModal(m.id)}
                              className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CreditCard className="w-3 h-3" /> الاشتراك
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const existingDiet = dietPlans.find((d) => d.memberId === m.id);
                              setDietMember(m);
                              setDietForm({
                                morning: existingDiet?.morning || '',
                                breakfast: existingDiet?.breakfast || '',
                                beforeLunch: existingDiet?.beforeLunch || '',
                                lunch: existingDiet?.lunch || '',
                                afternoon: existingDiet?.afternoon || '',
                                evening: existingDiet?.evening || '',
                                dinner: existingDiet?.dinner || '',
                                beforeBed: existingDiet?.beforeBed || '',
                                preWorkout: existingDiet?.preWorkout || '',
                                postWorkout: existingDiet?.postWorkout || '',
                                notes: existingDiet?.notes || '',
                              });
                            }}
                            className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Utensils className="w-3 h-3" /> النظام الغذائي
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMemberId(m.id);
                              setMemberForm({
                                name: m.name || '',
                                mobile: m.mobile || '',
                                altMobile: m.altMobile || '',
                                email: m.email || '',
                                dob: m.dob || '',
                                gender: m.gender || 'ذكر',
                                address: m.address || '',
                                district: m.district || '',
                                city: m.city || '',
                              });
                              setMemberModal(true);
                            }}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeAddonRecord('gym_members', m.id)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. SUBSCRIPTIONS (/gym/subscriptions) */}
      {tab === 'subscriptions' && canGym('gym.subscriptions') && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-3 gap-3 text-xs">
            <select value={subFilterMember} onChange={(e) => setSubFilterMember(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
              <option value="all">العضو: الكل</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <select value={subFilterPkg} onChange={(e) => setSubFilterPkg(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
              <option value="all">الباقات: الكل</option>
              {packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={subFilterPay} onChange={(e) => setSubFilterPay(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
              <option value="all">حالة الدفع: الكل</option>
              <option value="مدفوع">مدفوع</option>
              <option value="جزئي">جزئي</option>
              <option value="مستحق">مستحق</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 font-extrabold">
                <tr>
                  <th className="px-3 py-3 text-start">{t('العميل / العضو', 'Member')}</th>
                  <th className="px-3 py-3 text-start">{t('الباقة', 'Package')}</th>
                  <th className="px-3 py-3 text-center">{t('الصلاحية', 'Period')}</th>
                  <th className="px-3 py-3 text-center">{t('حالة الدفع', 'Payment Status')}</th>
                  <th className="px-3 py-3 text-center">{t('طريقة الدفع', 'Method')}</th>
                  <th className="px-3 py-3 text-end">{t('المبلغ الإجمالي', 'Total')}</th>
                  <th className="px-3 py-3 text-end">{t('إجمالي المدفوع', 'Paid')}</th>
                  <th className="px-3 py-3 text-end">{t('المتبقي', 'Due')}</th>
                  <th className="px-3 py-3 text-center">{t('خيار', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubscriptions.length === 0 ? (
                  <tr><td colSpan={9} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد اشتراكات مسجلة بعد', 'No subscriptions found')}</td></tr>
                ) : (
                  filteredSubscriptions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-extrabold text-slate-900">{s.memberName}</td>
                      <td className="px-3 py-3 font-bold text-indigo-700">{s.packageName}</td>
                      <td className="px-3 py-3 text-center font-mono">{s.startDate} → {s.endDate}</td>
                      <td className="px-3 py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-bold ${s.paymentStatus === 'مدفوع' ? 'bg-emerald-100 text-emerald-700' : s.paymentStatus === 'جزئي' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}`}>
                          {s.paymentStatus}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center font-bold">{s.paymentMethod}</td>
                      <td className="px-3 py-3 text-end font-mono font-black">{formatMoney(s.total)}</td>
                      <td className="px-3 py-3 text-end font-mono font-bold text-emerald-700">{formatMoney(s.paidAmount)}</td>
                      <td className="px-3 py-3 text-end font-mono font-bold text-rose-600">{formatMoney(s.dueAmount)}</td>
                      <td className="px-3 py-3 text-center">
                        <div className="inline-flex gap-1">
                          {canGym('gym.payment_edit') && (
                            <button type="button" onClick={() => openSubscribeModal(s.memberId, s)} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer" title="تعديل / تحديث الدفعة">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {!s.invoiced && canGym('gym.payment_add') && (
                            <button
                              type="button"
                              onClick={async () => {
                                await createInvoice({
                                  invoiceNumber: `GYM-INV-${String(Date.now()).slice(-5)}`,
                                  date: todayIso,
                                  customerName: s.memberName,
                                  branch: settings.branchName || 'الفرع الرئيسي',
                                  total: Number(s.total || 0),
                                  paidAmount: Number(s.paidAmount || 0),
                                  paymentMethod: s.paymentMethod || 'نقدي',
                                  status: Number(s.paidAmount || 0) >= Number(s.total || 0) ? 'paid' : 'partial',
                                  notes: `اشتراك جيم: ${s.packageName} (${s.startDate} → ${s.endDate})`,
                                  items: [{ name: `اشتراك جيم: ${s.packageName}`, qty: 1, price: Number(s.total || 0) }],
                                });
                                await saveAddonRecord('gym_subscriptions', { ...s, invoiced: true });
                                showToast(t('تم ترحيل الاشتراك لفاتورة مبيعات بنجاح', 'Converted to invoice'));
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ArrowRightLeft className="w-3 h-3" /> فاتورة
                            </button>
                          )}
                          {canGym('gym.payment_delete') && (
                            <button type="button" onClick={() => removeAddonRecord('gym_subscriptions', s.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ATTENDANCE (/gym/attendance) */}
      {tab === 'attendance' && canGym('gym.attendance') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-black text-base text-slate-900">{t('حضور اليوم', 'Today Attendance')} ({todayIso})</h2>
            <span className="text-xs font-bold text-slate-500">{t('اضغط دخول/خروج لتسجيل حضور الأعضاء', 'Click Check-in / Check-out')}</span>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 font-extrabold">
                <tr>
                  <th className="px-3 py-3 text-start">{t('الإسم', 'Name')}</th>
                  <th className="px-3 py-3 text-start">{t('الايميل', 'Email')}</th>
                  <th className="px-3 py-3 text-start">{t('الموبايل', 'Mobile')}</th>
                  <th className="px-3 py-3 text-center">{t('وقت الدخول', 'In Time')}</th>
                  <th className="px-3 py-3 text-center">{t('وقت الخروج', 'Out Time')}</th>
                  <th className="px-3 py-3 text-center">{t('تسجيل', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.length === 0 ? (
                  <tr><td colSpan={6} className="p-8 text-center text-slate-400 font-bold">{t('أضف أعضاء أولاً لتسجيل الحضور', 'Add members first')}</td></tr>
                ) : (
                  members.map((m) => {
                    const log = todayAttendance.find((a) => a.memberId === m.id);
                    return (
                      <tr key={m.id}>
                        <td className="px-3 py-3 font-extrabold text-slate-900">{m.name}</td>
                        <td className="px-3 py-3 text-slate-500">{m.email || '—'}</td>
                        <td className="px-3 py-3 font-mono font-bold">{m.mobile}</td>
                        <td className="px-3 py-3 text-center font-mono text-emerald-700 font-bold">{log?.inTime || '—'}</td>
                        <td className="px-3 py-3 text-center font-mono text-rose-600 font-bold">{log?.outTime || '—'}</td>
                        <td className="px-3 py-3 text-center">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCheckInOut(m, 'in')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <LogIn className="w-3 h-3" /> وقت الدخول
                            </button>
                            {log?.inTime && !log?.outTime && (
                              <button
                                type="button"
                                onClick={() => handleCheckInOut(m, 'out')}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <LogOut className="w-3 h-3" /> وقت الخروج
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. PACKAGES (/gym/gym-packages) */}
      {tab === 'packages' && canGym('gym.packages') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <div className="flex justify-between items-center">
            <h2 className="font-black text-base text-slate-900">{t('الباقات والاشتراكات', 'Gym Packages')}</h2>
            <button
              type="button"
              onClick={() => {
                setEditingPkgId(null);
                setPkgForm({ name: '', amount: '', duration: 'شهري', classesText: '', notes: '', active: true });
                setPkgModal(true);
              }}
              className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> إضافة باقة
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 font-extrabold">
                <tr>
                  <th className="px-3 py-3 text-start">الاسم</th>
                  <th className="px-3 py-3 text-end">المبلغ</th>
                  <th className="px-3 py-3 text-center">المدة</th>
                  <th className="px-3 py-3 text-start">الفصول</th>
                  <th className="px-3 py-3 text-center">تاريخ الإنشاء</th>
                  <th className="px-3 py-3 text-center">خيار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {packages.length === 0 ? (
                  <tr><td colSpan={6} className="p-8 text-center text-slate-400 font-bold">لا توجد باقات مضافة بعد — اضغط "إضافة باقة"</td></tr>
                ) : (
                  packages.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-3 font-extrabold text-slate-900">{p.name}</td>
                      <td className="px-3 py-3 text-end font-mono font-black text-emerald-700">{formatMoney(p.amount)}</td>
                      <td className="px-3 py-3 text-center font-bold">{p.duration}</td>
                      <td className="px-3 py-3 text-slate-500">{p.classesText || 'الكل'}</td>
                      <td className="px-3 py-3 text-center font-mono text-slate-500">{p.createdAt}</td>
                      <td className="px-3 py-3 text-center">
                        <div className="inline-flex gap-1">
                          <button type="button" onClick={() => { setEditingPkgId(p.id); setPkgForm({ ...p }); setPkgModal(true); }} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => removeAddonRecord('gym_packages', p.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. CLASSES (/gym/classes) */}
      {tab === 'classes' && canGym('gym.classes') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <div className="flex justify-between items-center">
            <h2 className="font-black text-base text-slate-900">{t('الفصول والحصص التدريبية', 'Gym Classes')}</h2>
            <button
              type="button"
              onClick={() => {
                setEditingClassId(null);
                setClassForm({ name: '', startTime: '17:00', endTime: '18:00', description: '' });
                setClassModal(true);
              }}
              className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> إضافة فصل
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 font-extrabold">
                <tr>
                  <th className="px-3 py-3 text-start">الاسم</th>
                  <th className="px-3 py-3 text-center">وقت البدء</th>
                  <th className="px-3 py-3 text-center">وقت الانتهاء</th>
                  <th className="px-3 py-3 text-start">الوصف</th>
                  <th className="px-3 py-3 text-center">خيار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classes.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-400 font-bold">لا توجد فصول مضافة بعد</td></tr>
                ) : (
                  classes.map((c) => (
                    <tr key={c.id}>
                      <td className="px-3 py-3 font-extrabold text-slate-900">{c.name}</td>
                      <td className="px-3 py-3 text-center font-mono">{c.startTime}</td>
                      <td className="px-3 py-3 text-center font-mono">{c.endTime}</td>
                      <td className="px-3 py-3 text-slate-500">{c.description || '—'}</td>
                      <td className="px-3 py-3 text-center">
                        <div className="inline-flex gap-1">
                          <button type="button" onClick={() => { setEditingClassId(c.id); setClassForm({ ...c }); setClassModal(true); }} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => removeAddonRecord('gym_classes', c.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. SETTINGS (/gym/settings) */}
      {tab === 'settings' && canGym('gym.settings') && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await saveAddonRecord('gym_settings', { id: savedGymSettings.id || 'gym-settings-default', ...gymSettingsForm });
            showToast(t('تم حفظ إعدادات الجيم بنجاح', 'Gym settings saved'));
          }}
          className="bg-white rounded-2xl border border-slate-200/80 p-6 max-w-xl space-y-3 text-xs shadow-xs"
        >
          <h2 className="font-black text-base text-slate-900 border-b border-slate-100 pb-2">{t('إعدادات إدارة الجيم', 'Gym Settings')}</h2>
          <div><label className="block font-bold mb-1">رقم الهاتف / الاتصال:</label><input value={gymSettingsForm.phone} onChange={(e) => setGymSettingsForm({ ...gymSettingsForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
          <div><label className="block font-bold mb-1">البريد الإلكتروني:</label><input value={gymSettingsForm.email} onChange={(e) => setGymSettingsForm({ ...gymSettingsForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
          <div><label className="block font-bold mb-1">الموقع الإلكتروني:</label><input value={gymSettingsForm.website} onChange={(e) => setGymSettingsForm({ ...gymSettingsForm, website: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
          <div><label className="block font-bold mb-1">العنوان:</label><input value={gymSettingsForm.address} onChange={(e) => setGymSettingsForm({ ...gymSettingsForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
          <button type="submit" className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ الإعدادات</button>
        </form>
      )}

      {/* MODAL: ADD / EDIT MEMBER */}
      {memberModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveMember} className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingMemberId ? 'تعديل بيانات العضو' : 'إضافة عضو جديد'}</h3>
              <button type="button" onClick={() => setMemberModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input required placeholder="الاسم *" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input required placeholder="الموبايل *" value={memberForm.mobile} onChange={(e) => setMemberForm({ ...memberForm, mobile: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
              <input placeholder="البريد الإلكتروني" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
              <select value={memberForm.gender} onChange={(e) => setMemberForm({ ...memberForm, gender: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="ذكر">ذكر</option>
                <option value="أنثى">أنثى</option>
              </select>
              <input type="date" title="تاريخ الميلاد" value={memberForm.dob} onChange={(e) => setMemberForm({ ...memberForm, dob: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
              <input placeholder="المدينة" value={memberForm.city} onChange={(e) => setMemberForm({ ...memberForm, city: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
              <input placeholder="العنوان التفصيلي" value={memberForm.address} onChange={(e) => setMemberForm({ ...memberForm, address: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setMemberModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: HEALTH MEASUREMENTS */}
      {healthMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">الصحة والقياسات — {healthMember.name}</h3>
              <button type="button" onClick={() => setHealthMember(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const bmi = calcBmi(healthForm.weightKg, healthForm.heightCm);
                await saveAddonRecord('gym_health', {
                  id: `gymh-${Date.now()}`,
                  memberId: healthMember.id,
                  ...healthForm,
                  bmi,
                });
                showToast('تم حفظ القياس الصحي بنجاح');
              }}
              className="grid sm:grid-cols-4 gap-2.5 bg-slate-50 p-4 rounded-2xl border border-slate-200/70"
            >
              <div><label className="block font-bold mb-1">التاريخ:</label><input type="date" value={healthForm.date} onChange={(e) => setHealthForm({ ...healthForm, date: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white" /></div>
              <div><label className="block font-bold mb-1">الطول (سم)*:</label><input required type="number" value={healthForm.heightCm} onChange={(e) => setHealthForm({ ...healthForm, heightCm: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white font-mono" /></div>
              <div><label className="block font-bold mb-1">الوزن (كجم)*:</label><input required type="number" value={healthForm.weightKg} onChange={(e) => setHealthForm({ ...healthForm, weightKg: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white font-mono" /></div>
              <div><label className="block font-bold mb-1">مؤشر كتلة الجسم BMI:</label><div className="px-2 py-1.5 rounded-lg border bg-emerald-50 font-mono font-black text-emerald-700">{calcBmi(healthForm.weightKg, healthForm.heightCm)}</div></div>
              <div><label className="block font-bold mb-1">نسبة الدهون (%):</label><input type="number" step="0.1" value={healthForm.bodyFatPct} onChange={(e) => setHealthForm({ ...healthForm, bodyFatPct: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white font-mono" /></div>
              <div><label className="block font-bold mb-1">نسبة العضلات (%):</label><input type="number" step="0.1" value={healthForm.muscleMassPct} onChange={(e) => setHealthForm({ ...healthForm, muscleMassPct: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white font-mono" /></div>
              <div><label className="block font-bold mb-1">دهون الأحشاء:</label><input type="number" step="0.1" value={healthForm.visceralFat} onChange={(e) => setHealthForm({ ...healthForm, visceralFat: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white font-mono" /></div>
              <div><label className="block font-bold mb-1">الصدر / الكتفين:</label><input value={healthForm.chest} onChange={(e) => setHealthForm({ ...healthForm, chest: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white font-mono" /></div>
              <div><label className="block font-bold mb-1">الذراع الأيسر/الأيمن:</label><input value={healthForm.leftArm} onChange={(e) => setHealthForm({ ...healthForm, leftArm: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white font-mono" /></div>
              <div><label className="block font-bold mb-1">الخصر العلوي:</label><input value={healthForm.upperWaist} onChange={(e) => setHealthForm({ ...healthForm, upperWaist: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white font-mono" /></div>
              <div><label className="block font-bold mb-1">العنق / الفخذ:</label><input value={healthForm.neck} onChange={(e) => setHealthForm({ ...healthForm, neck: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border bg-white font-mono" /></div>
              <div className="flex items-end"><button type="submit" className="w-full py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ القياس</button></div>
            </form>
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold">
                  <tr>
                    <th className="px-3 py-2 text-start">التاريخ</th>
                    <th className="px-3 py-2 text-center">الوزن (كجم)</th>
                    <th className="px-3 py-2 text-center">الطول (سم)</th>
                    <th className="px-3 py-2 text-center">BMI</th>
                    <th className="px-3 py-2 text-center">الدهون %</th>
                    <th className="px-3 py-2 text-center">العضلات %</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {healthLogs.filter((h) => h.memberId === healthMember.id).map((h) => (
                    <tr key={h.id}>
                      <td className="px-3 py-2 font-mono">{h.date}</td>
                      <td className="px-3 py-2 text-center font-bold">{h.weightKg}</td>
                      <td className="px-3 py-2 text-center font-bold">{h.heightCm}</td>
                      <td className="px-3 py-2 text-center font-mono text-emerald-700 font-black">{h.bmi}</td>
                      <td className="px-3 py-2 text-center">{h.bodyFatPct || '—'}</td>
                      <td className="px-3 py-2 text-center">{h.muscleMassPct || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DIET PLAN */}
      {dietMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveAddonRecord('gym_diets', { id: `gymd-${dietMember.id}`, memberId: dietMember.id, ...dietForm });
              setDietMember(null);
              showToast('تم حفظ النظام الغذائي بنجاح');
            }}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">الأنظمة الغذائية — {dietMember.name}</h3>
              <button type="button" onClick={() => setDietMember(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {[
                ['morning', 'الصباح'], ['breakfast', 'الإفطار'], ['beforeLunch', 'قبل الغداء'], ['lunch', 'الغداء'],
                ['afternoon', 'بعد الظهر'], ['evening', 'المساء'], ['dinner', 'العشاء'], ['beforeBed', 'قبل النوم'],
                ['preWorkout', 'قبل التمرين'], ['postWorkout', 'بعد التمرين'],
              ].map(([k, lbl]) => (
                <div key={k}>
                  <label className="block font-bold text-slate-600 mb-1">{lbl}:</label>
                  <input value={dietForm[k]} onChange={(e) => setDietForm({ ...dietForm, [k]: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              ))}
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">ملاحظات:</label>
                <textarea rows={2} value={dietForm.notes} onChange={(e) => setDietForm({ ...dietForm, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDietMember(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ النظام الغذائي</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: MEMBERSHIP CARD PROFILE */}
      {profileMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-xs text-center">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-base">بطاقة العضوية</h3>
              <button type="button" onClick={() => setProfileMember(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="rounded-2xl gradient-brand-rtl text-white p-5 space-y-2 shadow-lg">
              <div className="text-[11px] opacity-80 font-bold">{settings.businessName || 'ELMGHRABI GYM'}</div>
              <div className="text-lg font-black">{profileMember.name}</div>
              <div className="font-mono text-xs bg-white/20 inline-block px-3 py-1 rounded-full">{profileMember.memberCode}</div>
              <div className="pt-2 border-t border-white/20 text-[11px] flex justify-between">
                <span>الباقة: <b>{profileMember.activePackageName || 'بدون'}</b></span>
                <span>الموبايل: <b className="font-mono">{profileMember.mobile}</b></span>
              </div>
            </div>
            <button type="button" onClick={() => window.print()} className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Printer className="w-4 h-4" /> طباعة بطاقة العضوية
            </button>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT SUBSCRIPTION */}
      {subModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveSubscription} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingSubId ? 'تعديل اشتراك ودفعة' : 'إضافة اشتراك باقة جيم'}</h3>
              <button type="button" onClick={() => setSubModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-bold mb-1">العضو / العميل:*</label>
              <select required value={subForm.memberId} onChange={(e) => setSubForm({ ...subForm, memberId: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                <option value="">اختر العضو...</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.mobile})</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">الباقة:*</label>
              <select
                required
                value={subForm.packageId}
                onChange={(e) => {
                  const p = packages.find((x) => x.id === e.target.value);
                  const days = DURATION_DAYS[p?.duration || 'شهري'] || 30;
                  setSubForm({
                    ...subForm,
                    packageId: e.target.value,
                    paidAmount: Number(p?.amount || 0),
                    endDate: new Date(new Date(subForm.startDate).getTime() + days * 86400000).toISOString().slice(0, 10),
                  });
                }}
                className="w-full px-3 py-2 rounded-xl border font-bold"
              >
                <option value="">اختر الباقة...</option>
                {packages.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatMoney(p.amount)} ({p.duration})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block font-bold mb-1">تاريخ البدء:</label><input type="date" value={subForm.startDate} onChange={(e) => setSubForm({ ...subForm, startDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
              <div><label className="block font-bold mb-1">تاريخ الانتهاء:</label><input type="date" value={subForm.endDate} onChange={(e) => setSubForm({ ...subForm, endDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border" /></div>
              <div><label className="block font-bold mb-1">الخصم %:</label><input type="number" min="0" max="100" value={subForm.discountPct} onChange={(e) => setSubForm({ ...subForm, discountPct: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono" /></div>
              <div><label className="block font-bold mb-1">المبلغ المدفوع:</label><input type="number" min="0" value={subForm.paidAmount} onChange={(e) => setSubForm({ ...subForm, paidAmount: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono font-bold text-emerald-700" /></div>
            </div>
            <div>
              <label className="block font-bold mb-1">طريقة الدفع:</label>
              <select value={subForm.paymentMethod} onChange={(e) => setSubForm({ ...subForm, paymentMethod: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                <option value="نقدي">نقدي</option>
                <option value="بطاقة / شبكة">بطاقة / شبكة</option>
                <option value="تحويل / فودافون كاش">تحويل / محفظة</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSubModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ الاشتراك</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD / EDIT PACKAGE */}
      {pkgModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveAddonRecord('gym_packages', {
                id: editingPkgId || `gymp-${Date.now()}`,
                ...pkgForm,
                amount: Number(pkgForm.amount || 0),
                createdAt: todayIso,
              });
              setPkgModal(false);
              showToast('تم حفظ الباقة بنجاح');
            }}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingPkgId ? 'تعديل باقة' : 'إضافة باقة جيم جديدة'}</h3>
              <button type="button" onClick={() => setPkgModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="اسم الباقة *" value={pkgForm.name} onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            <input required type="number" placeholder="المبلغ *" value={pkgForm.amount} onChange={(e) => setPkgForm({ ...pkgForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono font-bold" />
            <select value={pkgForm.duration} onChange={(e) => setPkgForm({ ...pkgForm, duration: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
              {Object.keys(DURATION_DAYS).map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input placeholder="الفصول المشمولة (اختياري)" value={pkgForm.classesText} onChange={(e) => setPkgForm({ ...pkgForm, classesText: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            <label className="flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" checked={pkgForm.active !== false} onChange={(e) => setPkgForm({ ...pkgForm, active: e.target.checked })} className="accent-emerald-600" /> تفعيل الباقة</label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPkgModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD / EDIT CLASS */}
      {classModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveAddonRecord('gym_classes', { id: editingClassId || `gymc-${Date.now()}`, ...classForm, createdAt: todayIso });
              setClassModal(false);
              showToast('تم حفظ الفصل بنجاح');
            }}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingClassId ? 'تعديل فصل' : 'إضافة فصل تدريبي'}</h3>
              <button type="button" onClick={() => setClassModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="اسم الفصل *" value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block font-bold mb-1">وقت البدء:</label><input type="time" value={classForm.startTime} onChange={(e) => setClassForm({ ...classForm, startTime: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono" /></div>
              <div><label className="block font-bold mb-1">وقت الانتهاء:</label><input type="time" value={classForm.endTime} onChange={(e) => setClassForm({ ...classForm, endTime: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono" /></div>
            </div>
            <textarea rows={2} placeholder="الوصف..." value={classForm.description} onChange={(e) => setClassForm({ ...classForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setClassModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
