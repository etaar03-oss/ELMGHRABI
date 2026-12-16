import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  Sliders,
  Megaphone,
  Search,
  RefreshCw,
  Ban,
  Save,
  Eye,
  X,
  PlayCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MARKETPLACE_MODULES } from '../data/seedData';
import { CORE_APP_SECTIONS } from '../data/sectorPresets';

export function SuperAdminPage() {
  const {
    allTenants,
    subscriptionRequests,
    plans,
    globalAnnouncement,
    tutorialVideos,
    adminUpdateTenantSubscription,
    adminApproveRequest,
    adminRejectRequest,
    adminSavePlans,
    adminSaveAnnouncement,
    adminSaveTutorials,
    t,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState('tenants'); // 'tenants' | 'requests' | 'plans' | 'broadcast'
  const [search, setSearch] = useState('');
  const [editingPlans, setEditingPlans] = useState(() => plans.map((p) => ({ ...p, featuresAr: [...(p.featuresAr || [])] })));
  const [newFeatureInputs, setNewFeatureInputs] = useState({});
  useEffect(() => {
    setEditingPlans(plans.map((p) => ({ ...p, featuresAr: [...(p.featuresAr || [])] })));
  }, [plans]);
  const [announceText, setAnnounceText] = useState(globalAnnouncement || '');
  const [previewReceipt, setPreviewReceipt] = useState(null);
  const [editingTenantMods, setEditingTenantMods] = useState(null);
  const [suspendingTenant, setSuspendingTenant] = useState(null);
  const [suspendReasonInput, setSuspendReasonInput] = useState('');
  const [editingTutorials, setEditingTutorials] = useState(() => (tutorialVideos || []).map((v) => ({ ...v })));

  const activeCount = allTenants.filter((x) => x.subscription?.status === 'active').length;
  const trialCount = allTenants.filter((x) => x.subscription?.status === 'trial').length;
  const pendingReqs = subscriptionRequests.filter((r) => r.status === 'pending');

  const estimatedMrrUsd = allTenants.reduce((sum, tenant) => {
    if (tenant.subscription?.status !== 'active') return sum;
    const plan = plans.find((p) => p.id === tenant.subscription?.planId);
    return sum + Number(plan?.monthlyUsd || 29);
  }, 0);

  const filteredTenants = allTenants.filter((ten) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      (ten.businessName || '').toLowerCase().includes(q) ||
      (ten.ownerName || '').toLowerCase().includes(q) ||
      (ten.email || '').toLowerCase().includes(q)
    );
  });

  const handleExtendDays = (tenant, days) => {
    const currentEnd = tenant.subscription?.endDate
      ? new Date(tenant.subscription.endDate)
      : new Date();
    const base = currentEnd > new Date() ? currentEnd : new Date();
    const nextEnd = new Date(base.getTime() + days * 86400000).toISOString().slice(0, 10);
    adminUpdateTenantSubscription(tenant.id, { status: 'active', endDate: nextEnd });
  };

  const handleChangePlan = (tenant, planId) => {
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return;
    adminUpdateTenantSubscription(tenant.id, {
      planId: plan.id,
      planName: plan.nameAr,
      maxBranches: plan.maxBranches,
      maxUsers: plan.maxUsers,
      maxPos: plan.maxPos,
      status: 'active',
    });
  };

  const handlePlanField = (idx, field, value) => {
    const isNumeric = ['monthlyUsd', 'annualUsd', 'maxBranches', 'maxUsers', 'maxPos'].includes(field);
    setEditingPlans((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: isNumeric ? Number(value) : value } : p))
    );
  };

  const handleAddPlanFeature = (planIdx) => {
    const text = (newFeatureInputs[planIdx] || '').trim();
    if (!text) return;
    setEditingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx ? { ...p, featuresAr: [...(p.featuresAr || []), text] } : p
      )
    );
    setNewFeatureInputs((prev) => ({ ...prev, [planIdx]: '' }));
  };

  const handleEditPlanFeature = (planIdx, featIdx, value) => {
    setEditingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx
          ? {
              ...p,
              featuresAr: (p.featuresAr || []).map((f, fi) => (fi === featIdx ? value : f)),
            }
          : p
      )
    );
  };

  const handleRemovePlanFeature = (planIdx, featIdx) => {
    setEditingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx
          ? { ...p, featuresAr: (p.featuresAr || []).filter((_, fi) => fi !== featIdx) }
          : p
      )
    );
  };

  const togglePlanModule = (planIdx, modId) => {
    setEditingPlans((prev) =>
      prev.map((p, i) => {
        if (i !== planIdx) return p;
        const curr = p.allowedModules || [];
        const next = curr.includes(modId) ? curr.filter((m) => m !== modId) : [...curr, modId];
        return { ...p, allowedModules: next };
      })
    );
  };

  const setAllPlanModules = (planIdx, enableAll) => {
    setEditingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx
          ? { ...p, allowedModules: enableAll ? MARKETPLACE_MODULES.map((m) => m.id) : [] }
          : p
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Super Admin Hero Header */}
      <div className="rounded-2xl bg-gradient-to-l from-slate-900 via-blue-950 to-emerald-950 p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            SUPER ADMIN CONTROL CENTER
          </div>
          <h1 className="text-2xl font-black">
            {t('لوحة تحكم المدير العام — إدارة منصة ELMGHRABI', 'Super Admin Dashboard — ELMGHRABI SaaS')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {t(
              'تحكم كامل بجميع المنشآت المسجلة، الاشتراكات، التفعيل والتجديد، الباقات والأسعار، والإشعارات العامة على Firebase.',
              'Full control over all tenants, subscriptions, activations, plans, pricing, and platform announcements.'
            )}
          </p>
        </div>
      </div>

      {/* SaaS KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">{t('إجمالي المنشآت المسجلة', 'Total Businesses')}</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{allTenants.length}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">{t('اشتراكات نشطة / تجريبية', 'Active / Trial')}</div>
            <div className="text-2xl font-black text-emerald-600 mt-1">
              {activeCount} <span className="text-sm text-amber-500 font-bold">/ {trialCount}</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">{t('طلبات اشتراك معلقة', 'Pending Requests')}</div>
            <div className="text-2xl font-black text-rose-600 mt-1">{pendingReqs.length}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">{t('الإيراد الشهري المتوقع', 'Estimated MRR')}</div>
            <div className="text-2xl font-black text-blue-600 mt-1">${estimatedMrrUsd}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'tenants', icon: Building2, label: t('إدارة المنشآت والاشتراكات', 'Tenants & Subscriptions') },
          {
            id: 'requests',
            icon: Clock,
            label: `${t('طلبات الترقية والتفعيل', 'Upgrade Requests')} (${pendingReqs.length})`,
          },
          { id: 'plans', icon: Sliders, label: t('التحكم في الباقات والأسعار', 'Plans & Pricing') },
          { id: 'tutorials', icon: PlayCircle, label: t('فيديوهات الشرح (كيف أبدأ؟)', 'Tutorial Videos') },
          { id: 'broadcast', icon: Megaphone, label: t('إشعار عام للمنصة', 'Global Announcement') },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeSubTab === tab.id
                ? 'gradient-brand-rtl text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-400'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Tenants Management */}
      {activeSubTab === 'tenants' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-black text-sm text-slate-900">
              {t('قائمة المنشآت المسجلة والتحكم بالاشتراك', 'Registered Businesses & Subscription Control')}
            </h3>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('بحث باسم المنشأة أو المالك أو البريد...', 'Search business, owner, email...')}
                className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('المنشأة والمالك', 'Business & Owner')}</th>
                  <th className="px-4 py-3 text-start">{t('الباقة الحالية', 'Plan')}</th>
                  <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-4 py-3 text-center">{t('تاريخ الانتهاء', 'Expires')}</th>
                  <th className="px-4 py-3 text-center">{t('التحكم السريع', 'Quick Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTenants.map((ten) => {
                  const sub = ten.subscription || {};
                  const isTenantExpired =
                    sub.status !== 'suspended' &&
                    (sub.status === 'expired' ||
                      (sub.endDate && new Date(`${sub.endDate}T23:59:59`).getTime() < Date.now()));
                  return (
                    <tr key={ten.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-black text-slate-900">{ten.businessName || 'منشأة جديدة'}</div>
                        <div className="text-[11px] text-slate-500">
                          {ten.ownerName} • {ten.email}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={sub.planId || 'basic'}
                          onChange={(e) => handleChangePlan(ten, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-xs outline-none focus:border-blue-500"
                        >
                          {plans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nameAr}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                            sub.status === 'suspended'
                              ? 'bg-rose-100 text-rose-700'
                              : isTenantExpired
                              ? 'bg-amber-100 text-amber-800'
                              : sub.status === 'active'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {sub.status === 'suspended'
                            ? t('موقوف', 'Suspended')
                            : isTenantExpired
                            ? t('منتهي الصلاحية', 'Expired')
                            : sub.status === 'active'
                            ? t('نشط', 'Active')
                            : t('تجريبي', 'Trial')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="date"
                          value={sub.endDate || ''}
                          onChange={(e) =>
                            adminUpdateTenantSubscription(ten.id, { endDate: e.target.value })
                          }
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-mono font-bold text-slate-700 text-[11px] outline-none focus:border-blue-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => setEditingTenantMods(ten)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold cursor-pointer"
                          >
                            <Sliders className="w-3 h-3" />
                            {t('الموديولات', 'Modules')}
                          </button>
                          <button
                            onClick={() => handleExtendDays(ten, 30)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            +30 {t('يوم', 'd')}
                          </button>
                          <button
                            onClick={() => handleExtendDays(ten, 365)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold cursor-pointer"
                          >
                            +1 {t('سنة', 'yr')}
                          </button>
                          {sub.status !== 'suspended' ? (
                            <button
                              onClick={() => {
                                setSuspendingTenant(ten);
                                setSuspendReasonInput(
                                  sub.suspendReason ||
                                    'تم إيقاف هذا الحساب مؤقتاً من قِبل إدارة المنصة. يرجى التواصل مع الإدارة على 01124158545 لإعادة التفعيل.'
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold cursor-pointer"
                            >
                              <Ban className="w-3 h-3" />
                              {t('إيقاف', 'Suspend')}
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                adminUpdateTenantSubscription(ten.id, {
                                  status: 'active',
                                  suspendReason: '',
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                            >
                              {t('تفعيل', 'Activate')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Upgrade Requests */}
      {activeSubTab === 'requests' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('المنشأة', 'Business')}</th>
                  <th className="px-4 py-3 text-start">{t('الباقة المطلوبة', 'Requested Plan')}</th>
                  <th className="px-4 py-3 text-start">{t('مرجع الدفع', 'Payment Note')}</th>
                  <th className="px-4 py-3 text-center">{t('المبلغ', 'Amount')}</th>
                  <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-4 py-3 text-center">{t('القرار', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subscriptionRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                      {t('لا توجد طلبات اشتراك حالياً', 'No subscription requests yet')}
                    </td>
                  </tr>
                ) : (
                  subscriptionRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-black text-slate-900">{req.businessName}</div>
                        <div className="text-[11px] text-slate-500">{req.email} • {req.date}</div>
                      </td>
                      <td className="px-4 py-3 font-bold text-blue-700">
                        {req.requestedPlanName} ({req.billingCycle === 'annual' ? t('سنوي', 'Annual') : t('شهري', 'Monthly')})
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div className="font-bold text-slate-800">
                          {req.country ? `${req.country} — ` : ''}{req.paymentMethod || 'تحويل محلي'}
                        </div>
                        <div className="text-[11px] text-slate-500">{req.paymentNote}</div>
                        {req.couponCode && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                            كوبون: {req.couponCode}
                          </span>
                        )}
                        {req.receiptDataUrl && (
                          <button
                            onClick={() => setPreviewReceipt(req)}
                            className="mt-1 ms-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-extrabold cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            {t('عرض الإيصال', 'View Receipt')}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center font-black">${req.amountUsd}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                            req.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : req.status === 'rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {req.status === 'approved'
                            ? t('تمت الموافقة', 'Approved')
                            : req.status === 'rejected'
                            ? t('مرفوض', 'Rejected')
                            : t('معلق', 'Pending')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {req.status === 'pending' && (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => adminApproveRequest(req)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 font-bold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t('موافقة وتفعيل', 'Approve')}
                            </button>
                            <button
                              onClick={() => adminRejectRequest(req)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              {t('رفض', 'Reject')}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Plans & Pricing Control */}
      {activeSubTab === 'plans' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-black text-sm text-slate-900">
                {t('تعديل أسعار ومميزات الباقات (تُطبق فوراً على الويب سايت وصفحة الاشتراكات)', 'Edit Plan Prices & Features (Live on Website & Subscriptions)')}
              </h3>
              <p className="text-[11px] text-slate-500 font-semibold">
                {t('يمكنك إدخال السعر بالجنيه المصري (ج.م) أو بالدولار ($) مباشرةً وسيتحول تلقائياً لجميع العملات.', 'Enter price directly in EGP or USD — auto-converts across all currencies.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => adminSavePlans(editingPlans)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold text-xs shadow-md cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {t('حفظ وتطبيق الآن', 'Save & Apply Now')}
            </button>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {editingPlans.map((plan, idx) => (
              <div key={plan.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <input
                    value={plan.nameAr || ''}
                    onChange={(e) => handlePlanField(idx, 'nameAr', e.target.value)}
                    className="font-black text-base text-slate-900 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 w-full outline-none focus:border-blue-500"
                  />
                  <label className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 whitespace-nowrap cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(plan.popular)}
                      onChange={(e) => handlePlanField(idx, 'popular', e.target.checked)}
                      className="accent-emerald-600"
                    />
                    {t('الأكثر طلباً', 'Popular')}
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">
                      {t('السعر الشهري (ج.م)', 'Monthly (EGP)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={Math.round(Number(plan.monthlyUsd || 0) * 50)}
                      onChange={(e) => handlePlanField(idx, 'monthlyUsd', Number(e.target.value || 0) / 50)}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/40 font-black text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">
                      {t('السعر السنوي (ج.م)', 'Annual (EGP)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={Math.round(Number(plan.annualUsd || 0) * 50)}
                      onChange={(e) => handlePlanField(idx, 'annualUsd', Number(e.target.value || 0) / 50)}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/40 font-black text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('شهري ($)', 'Monthly ($)')}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={Number(Number(plan.monthlyUsd || 0).toFixed(2))}
                      onChange={(e) => handlePlanField(idx, 'monthlyUsd', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('سنوي ($)', 'Annual ($)')}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={Number(Number(plan.annualUsd || 0).toFixed(2))}
                      onChange={(e) => handlePlanField(idx, 'annualUsd', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('عدد الفروع', 'Branches')}</label>
                    <input
                      type="number"
                      min="1"
                      value={plan.maxBranches}
                      onChange={(e) => handlePlanField(idx, 'maxBranches', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('المستخدمين', 'Users')}</label>
                    <input
                      type="number"
                      min="1"
                      value={plan.maxUsers}
                      onChange={(e) => handlePlanField(idx, 'maxUsers', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                    />
                  </div>
                </div>

                {/* Editable Features List + Add New Feature */}
                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-700">
                      {t('مميزات الباقة (تظهر في الويب سايت):', 'Plan Features:')} ({(plan.featuresAr || []).length})
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pe-1">
                    {(plan.featuresAr || []).map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-center gap-1.5">
                        <input
                          value={feat}
                          onChange={(e) => handleEditPlanFeature(idx, fIdx, e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-[11px] font-bold outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePlanFeature(idx, fIdx)}
                          title={t('حذف الميزة', 'Remove feature')}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <input
                      value={newFeatureInputs[idx] || ''}
                      onChange={(e) =>
                        setNewFeatureInputs((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddPlanFeature(idx);
                        }
                      }}
                      placeholder={t('اكتب ميزة جديدة للباقة...', 'Type new feature...')}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/40 focus:bg-white text-[11px] font-bold outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddPlanFeature(idx)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] whitespace-nowrap cursor-pointer"
                    >
                      + {t('إضافة', 'Add')}
                    </button>
                  </div>
                </div>

                {/* Per-Plan Allowed Modules Checklist */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-700">
                      {t('الموديولات المتاحة لهذه الباقة:', 'Allowed Modules:')} ({(plan.allowedModules || []).length}/{MARKETPLACE_MODULES.length})
                    </span>
                    <div className="flex gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setAllPlanModules(idx, true)}
                        className="text-emerald-700 font-extrabold hover:underline cursor-pointer"
                      >
                        {t('الكل', 'All')}
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setAllPlanModules(idx, false)}
                        className="text-rose-600 font-bold hover:underline cursor-pointer"
                      >
                        {t('إغلاق الكل', 'None')}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pe-1">
                    {MARKETPLACE_MODULES.map((mod) => {
                      const allowed = (plan.allowedModules || []).includes(mod.id);
                      return (
                        <label
                          key={mod.id}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                            allowed
                              ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                              : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={allowed}
                            onChange={() => togglePlanModule(idx, mod.id)}
                            className="rounded text-emerald-600"
                          />
                          <span className="truncate">{mod.icon} {mod.nameAr}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => adminSavePlans(editingPlans)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gradient-brand-rtl text-white font-extrabold text-sm shadow-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t('حفظ وتطبيق الباقات الجديدة على كل المنصة', 'Save & Apply Plans Platform-Wide')}
          </button>
        </div>
      )}

      {/* TAB 4: Tutorial Videos Editor (كيف أبدأ؟) */}
      {activeSubTab === 'tutorials' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-black text-base text-slate-900">
                {t('إدارة فيديوهات الشرح («كيف أبدأ؟» في الشريط العلوي)', 'Manage How-To-Start Tutorial Videos')}
              </h3>
              <p className="text-xs text-slate-500">
                {t('ضع رابط فيديو يوتيوب أو معرف الفيديو (Video ID) لكل قطاع للابتوب والجوال وسيتم تحديثه فوراً لكل العملاء.', 'Paste any YouTube URL or Video ID for Laptop & Mobile.')}
              </p>
            </div>
            <button
              onClick={() => adminSaveTutorials(editingTutorials)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {t('حفظ جميع الفيديوهات', 'Save Videos')}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('القطاع', 'Sector')}</th>
                  <th className="px-3 py-2.5 text-start">{t('رابط / ID فيديو اللابتوب', 'Laptop YouTube URL / ID')}</th>
                  <th className="px-3 py-2.5 text-start">{t('رابط / ID فيديو الجوال', 'Mobile YouTube URL / ID')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {editingTutorials.map((vid, idx) => (
                  <tr key={vid.id}>
                    <td className="px-3 py-2 font-extrabold text-slate-800 whitespace-nowrap">
                      {vid.icon} {vid.name}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        dir="ltr"
                        value={vid.laptopUrl || ''}
                        onChange={(e) =>
                          setEditingTutorials((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, laptopUrl: e.target.value } : x))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono text-xs"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        dir="ltr"
                        value={vid.mobileUrl || ''}
                        onChange={(e) =>
                          setEditingTutorials((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, mobileUrl: e.target.value } : x))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono text-xs"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Global Announcement Broadcast */}
      {activeSubTab === 'broadcast' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs max-w-2xl space-y-4">
          <h3 className="font-black text-base text-slate-900">
            {t('نشر شريط إشعارات عام لجميع المشتركين', 'Broadcast Global Banner to All Businesses')}
          </h3>
          <textarea
            rows={3}
            value={announceText}
            onChange={(e) => setAnnounceText(e.target.value)}
            placeholder={t('اكتب إعلاناً أو عرضاً يظهر أعلى لوحة التحكم لكل العملاء (اتركه فارغاً للإخفاء)...', 'Type announcement banner (leave empty to clear)...')}
            className="w-full p-3.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
          />
          <div className="flex gap-2">
            <button
              onClick={() => adminSaveAnnouncement(announceText.trim())}
              className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
            >
              {t('نشر الإشعار الآن', 'Publish Announcement')}
            </button>
            <button
              onClick={() => {
                setAnnounceText('');
                adminSaveAnnouncement('');
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {t('إخفاء الإشعار', 'Clear Banner')}
            </button>
          </div>
        </div>
      )}
      {/* Per-Account Modules Control Modal */}
      {editingTenantMods && (() => {
        const liveTenant = allTenants.find((x) => x.id === editingTenantMods.id) || editingTenantMods;
        const plan = plans.find((p) => p.id === liveTenant.subscription?.planId);
        const currAllowed =
          liveTenant.subscription?.allowedModules ??
          plan?.allowedModules ??
          MARKETPLACE_MODULES.map((m) => m.id);
        const currEnabled = liveTenant.subscription?.enabledModules || [];
        const currRestricted = liveTenant.subscription?.restrictedGroups || [];
        const currMaxUsers = Number(liveTenant.subscription?.maxUsers ?? plan?.maxUsers ?? 3);
        const currMaxBranches = Number(liveTenant.subscription?.maxBranches ?? plan?.maxBranches ?? 1);
        const currMaxPos = Number(liveTenant.subscription?.maxPos ?? plan?.maxPos ?? 1);

        const toggleAccountMod = (modId) => {
          const nextAllowed = currAllowed.includes(modId)
            ? currAllowed.filter((m) => m !== modId)
            : [...currAllowed, modId];
          const nextEnabled = nextAllowed.includes(modId)
            ? Array.from(new Set([...currEnabled, modId]))
            : currEnabled.filter((m) => m !== modId);
          adminUpdateTenantSubscription(liveTenant.id, {
            allowedModules: nextAllowed,
            enabledModules: nextEnabled,
          });
        };

        const toggleSection = (secId) => {
          const nextRestricted = currRestricted.includes(secId)
            ? currRestricted.filter((x) => x !== secId)
            : [...currRestricted, secId];
          adminUpdateTenantSubscription(liveTenant.id, {
            restrictedGroups: nextRestricted,
          });
        };

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-black text-base text-slate-900">
                    {t('التحكم الكامل في صلاحيات وحدود الحساب:', 'Full Account Restrictions & Limits:')} {liveTenant.businessName}
                  </h3>
                  <div className="text-xs text-slate-500">{liveTenant.email}</div>
                </div>
                <button onClick={() => setEditingTenantMods(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1. Custom Per-Account Limits: Max Users, Max Branches, Max POS */}
              <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 space-y-2">
                <div className="text-xs font-black text-slate-800">{t('تقييد الحدود القصوى لهذا الحساب:', 'Per-Account Quota Limits:')}</div>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('الحد الأقصى للمستخدمين', 'Max Users')}</label>
                    <input
                      type="number"
                      min="1"
                      defaultValue={currMaxUsers}
                      onBlur={(e) => adminUpdateTenantSubscription(liveTenant.id, { maxUsers: Math.max(1, Number(e.target.value || 1)) })}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-black text-center"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('الحد الأقصى للفروع', 'Max Branches')}</label>
                    <input
                      type="number"
                      min="1"
                      defaultValue={currMaxBranches}
                      onBlur={(e) => adminUpdateTenantSubscription(liveTenant.id, { maxBranches: Math.max(1, Number(e.target.value || 1)) })}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-black text-center"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('نقاط البيع (POS)', 'Max POS')}</label>
                    <input
                      type="number"
                      min="1"
                      defaultValue={currMaxPos}
                      onBlur={(e) => adminUpdateTenantSubscription(liveTenant.id, { maxPos: Math.max(1, Number(e.target.value || 1)) })}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-black text-center"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Core App Sections Toggle (Restrict / Allow ANY section) */}
              <div className="space-y-2">
                <div className="text-xs font-black text-slate-800">{t('الأقسام الأساسية المفتوحة لهذا الحساب (ألغِ التحديد لتقييد القسم):', 'Allowed Core Sections:')}</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {CORE_APP_SECTIONS.map((sec) => {
                    const open = !currRestricted.includes(sec.id);
                    return (
                      <label
                        key={sec.id}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          open ? 'bg-blue-50/70 border-blue-300 text-slate-900' : 'bg-rose-50/50 border-rose-200 text-slate-400 line-through'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={open}
                          onChange={() => toggleSection(sec.id)}
                          className="rounded text-blue-600"
                        />
                        <span className="truncate">{sec.icon} {sec.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 3. Add-on Modules Toggle */}
              <div className="space-y-2">
                <div className="text-xs font-black text-slate-800">{t('الموديولات والإضافات المتاحة لهذا الحساب:', 'Allowed Modules & Add-ons:')}</div>
                <div className="grid sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pe-1">
                  {MARKETPLACE_MODULES.map((mod) => {
                    const open = currAllowed.includes(mod.id);
                    return (
                      <label
                        key={mod.id}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          open
                            ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={open}
                          onChange={() => toggleAccountMod(mod.id)}
                          className="rounded text-emerald-600"
                        />
                        <span className="truncate">{mod.icon} {mod.nameAr}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      adminUpdateTenantSubscription(liveTenant.id, {
                        allowedModules: MARKETPLACE_MODULES.map((m) => m.id),
                        enabledModules: MARKETPLACE_MODULES.map((m) => m.id),
                        restrictedGroups: [],
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-extrabold cursor-pointer"
                  >
                    {t('فتح الكل لهذا الحساب', 'Unlock All')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      adminUpdateTenantSubscription(liveTenant.id, {
                        allowedModules: [],
                        enabledModules: [],
                        restrictedGroups: CORE_APP_SECTIONS.map((s) => s.id),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 font-bold cursor-pointer"
                  >
                    {t('تقييد الكل', 'Lock All')}
                  </button>
                </div>
                <button
                  onClick={() => setEditingTenantMods(null)}
                  className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
                >
                  {t('تم', 'Done')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Suspend Tenant with Custom Reason Modal */}
      {suspendingTenant && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-sm text-rose-700 flex items-center gap-2">
                <Ban className="w-4 h-4" />
                {t('إيقاف حساب منشأة:', 'Suspend Business:')} {suspendingTenant.businessName}
              </h3>
              <button onClick={() => setSuspendingTenant(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600 font-bold">
              {t(
                'سيتم إغلاق جميع صفحات التطبيق فوراً عن هذا الحساب وجميع موظفيه وستظهر لهم الرسالة التالية عند محاولة التنقل:',
                'All app pages will be immediately locked for this business and its staff with the message below:'
              )}
            </p>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">
                {t('رسالة / سبب الإيقاف (تظهر للعميل):', 'Suspension Reason / Message:')}
              </label>
              <textarea
                rows={3}
                value={suspendReasonInput}
                onChange={(e) => setSuspendReasonInput(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-rose-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSuspendingTenant(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
              >
                {t('إلغاء', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminUpdateTenantSubscription(suspendingTenant.id, {
                    status: 'suspended',
                    suspendReason: suspendReasonInput.trim(),
                  });
                  setSuspendingTenant(null);
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer"
              >
                {t('تأكيد إيقاف الحساب فوراً', 'Confirm Immediate Suspend')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {previewReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-sm text-slate-900">
                {t('إيصال تحويل:', 'Transfer Receipt:')} {previewReceipt.businessName}
              </h3>
              <button onClick={() => setPreviewReceipt(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewReceipt.receiptDataUrl}
              alt="Payment Receipt"
              className="w-full max-h-96 object-contain rounded-xl border border-slate-200 bg-slate-50"
            />
            <div className="text-xs text-slate-600 flex justify-between">
              <span>{previewReceipt.paymentMethod}</span>
              <span className="font-black text-blue-600">${previewReceipt.amountUsd}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
