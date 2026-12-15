import React, { useState } from 'react';
import { CheckCircle2, CreditCard, ShieldCheck, Calendar, Send, X } from 'lucide-react';
import { CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';

export function SubscriptionPage() {
  const { settings, plans, requestSubscriptionUpgrade, lang, t } = useApp();
  const [billingAnnual, setBillingAnnual] = useState(true);
  const [currencyCode, setCurrencyCode] = useState(settings.currency || 'EGP');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [paymentNote, setPaymentNote] = useState('');

  const sub = settings.subscription || {};
  const activeCurrency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

  const formatPlanPrice = (usd) => {
    const val = Math.round(Number(usd || 0) * activeCurrency.rateFromUsd);
    return `${val.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')} ${activeCurrency.symbol}`;
  };

  const handleConfirmRequest = async (e) => {
    e.preventDefault();
    if (!selectedPlan) return;
    await requestSubscriptionUpgrade(
      selectedPlan,
      billingAnnual ? 'annual' : 'monthly',
      paymentNote
    );
    setSelectedPlan(null);
    setPaymentNote('');
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl gradient-brand-rtl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2">
            <CreditCard className="w-6 h-6" />
            {t('اشتراكك والباقات — ELMGHRABI', 'Your Subscription & Plans')}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            {t('اختر الباقة المناسبة لحجم منشأتك وقم بالترقية أو التجديد في أي وقت.', 'Choose the right plan and upgrade anytime.')}
          </p>
        </div>

        {/* Active Subscription Pill */}
        <div className="bg-white/15 backdrop-blur rounded-2xl px-4 py-3 text-xs space-y-1 min-w-[230px] border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="text-blue-100">{t('الباقة الحالية:', 'Current Plan:')}</span>
            <span className="font-black">{sub.planName || 'Basic'}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-blue-100">{t('الحالة:', 'Status:')}</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-900 font-black text-[10px]">
              {sub.status === 'active'
                ? t('نشط', 'Active')
                : sub.status === 'trial'
                ? t('تجريبي', 'Trial')
                : t('منتهي', 'Expired')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-blue-100 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> {t('ينتهي في:', 'Expires:')}
            </span>
            <span className="font-mono font-bold">{sub.endDate || '2027-12-01'}</span>
          </div>
        </div>
      </div>

      {/* Billing & 11-Currency Switcher (exact Cash Cloud /subscription) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
        <div className="inline-flex bg-slate-100 p-1 rounded-full">
          <button
            onClick={() => setBillingAnnual(false)}
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold cursor-pointer ${
              !billingAnnual ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            {t('اشتراك شهري', 'Monthly')}
          </button>
          <button
            onClick={() => setBillingAnnual(true)}
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold cursor-pointer ${
              billingAnnual ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            {t('اشتراك سنوي (وفّر 30%)', 'Annual (Save 30%)')}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">{t('عرض الأسعار بعملة:', 'Currency:')}</span>
          <select
            value={currencyCode}
            onChange={(e) => setCurrencyCode(e.target.value)}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-700 outline-none"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.nameAr} ({c.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 3 Plan Cards */}
      <div className="grid md:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const isCurrent = sub.planId === plan.id && sub.status === 'active';
          return (
            <div
              key={plan.id}
              className={`bg-white rounded-3xl p-6 border flex flex-col justify-between transition ${
                plan.popular
                  ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-lg'
                  : 'border-slate-200 shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-lg font-black text-slate-900">
                    {lang === 'ar' ? plan.nameAr : plan.nameEn}
                  </h3>
                  {plan.popular && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                      {t('الأكثر طلباً', 'Popular')}
                    </span>
                  )}
                </div>

                <div className="my-4">
                  <span className="text-3xl font-black text-blue-600">
                    {formatPlanPrice(billingAnnual ? plan.annualUsd : plan.monthlyUsd)}
                  </span>
                  <span className="text-xs text-slate-500 font-bold ms-1">
                    / {billingAnnual ? t('سنة', 'year') : t('شهر', 'month')}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[11px] mb-4">
                  <div className="p-2 rounded-xl bg-slate-50 font-bold text-slate-700">
                    {plan.maxBranches} {t('فروع', 'Branches')}
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 font-bold text-slate-700">
                    {plan.maxUsers} {t('مستخدمين', 'Users')}
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 font-bold text-slate-700">
                    {plan.maxPos} {t('كاشير', 'POS')}
                  </div>
                </div>

                <ul className="space-y-2 text-xs sm:text-sm text-slate-600">
                  {(plan.featuresAr || []).map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => setSelectedPlan(plan)}
                className={`mt-6 w-full py-3 rounded-xl font-extrabold text-sm transition cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                    : plan.popular
                    ? 'gradient-brand-rtl text-white shadow-md'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isCurrent
                  ? t('تجديد الباقة الحالية', 'Renew Current Plan')
                  : t('طلب الاشتراك / الترقية', 'Subscribe / Upgrade')}
              </button>
            </div>
          );
        })}
      </div>

      {/* Upgrade Request Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                {t('تأكيد طلب الاشتراك', 'Confirm Subscription Request')}
              </h3>
              <button onClick={() => setSelectedPlan(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 text-xs space-y-1">
              <div className="font-black text-slate-800">{selectedPlan.nameAr}</div>
              <div className="text-blue-700 font-extrabold">
                {formatPlanPrice(billingAnnual ? selectedPlan.annualUsd : selectedPlan.monthlyUsd)} /{' '}
                {billingAnnual ? t('سنوي', 'Annual') : t('شهري', 'Monthly')}
              </div>
            </div>
            <form onSubmit={handleConfirmRequest} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('بيانات التحويل / ملاحظات الدفع', 'Payment Reference / Note')}
                </label>
                <textarea
                  rows={3}
                  required
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder={t('مثال: تحويل إنستاباي / فودافون كاش / تحويل بنكي رقم ...', 'e.g. Bank transfer ref #...')}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl gradient-brand-rtl text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {t('إرسال الطلب للمدير العام للتفعيل', 'Submit to Super Admin')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
