import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Calendar,
  ArrowRight,
  Ticket,
  ChevronDown,
  Copy,
  Check,
  UploadCloud,
  Lock,
  MessageCircle,
  Wallet,
  Building2,
  RefreshCw,
} from 'lucide-react';
import { CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';

const OWNER_PAYMENT_NUMBER = '01124158545';
const OWNER_INTL_NUMBER = '+201124158545';
const OWNER_AGENT_NAME = 'أ. مصطفى المغربي — ELMGHRABI';

const PAYMENT_COUNTRIES = [
  { id: 'egypt', nameAr: 'مصر', flag: '🇪🇬' },
  { id: 'saudi', nameAr: 'السعودية', flag: '🇸🇦' },
  { id: 'uae', nameAr: 'الإمارات', flag: '🇦🇪' },
  { id: 'palestine', nameAr: 'فلسطين', flag: '🇵🇸' },
  { id: 'iraq', nameAr: 'العراق', flag: '🇮🇶' },
  { id: 'oman', nameAr: 'سلطنة عمان', flag: '🇴🇲' },
  { id: 'crypto', nameAr: 'عملات مشفرة', flag: '₿' },
];

const PAYMENT_METHODS_BY_COUNTRY = {
  egypt: [
    { id: 'etisalat', label: 'اتصالات كاش (e& money)', account: OWNER_PAYMENT_NUMBER, type: 'محفظة إلكترونية فورية' },
    { id: 'vodafone', label: 'فودافون كاش / جميع المحافظ', account: OWNER_PAYMENT_NUMBER, type: 'محفظة إلكترونية محلية' },
    { id: 'instapay', label: 'إنستاباي (InstaPay)', account: OWNER_PAYMENT_NUMBER, type: 'تحويل بنكي لحظي' },
  ],
  default: [
    { id: 'whatsapp-transfer', label: 'تحويل مباشر / محفظة إلكترونية', account: OWNER_INTL_NUMBER, type: 'تفعيل فوري عبر وكيل ELMGHRABI' },
    { id: 'instapay-intl', label: 'تحويل بنكي / InstaPay', account: OWNER_INTL_NUMBER, type: 'تحويل دولي أو محلي' },
  ],
};

const VALID_COUPONS = {
  ELMGHRABI10: 10,
  WELCOME20: 20,
  VIP30: 30,
};

export function SubscriptionPage() {
  const { settings, plans, subscriptionRequests, requestSubscriptionUpgrade, refreshPlatformConfig, showToast, lang, t } = useApp();
  const sub = settings.subscription || {};
  const activePlanObj = plans.find((p) => p.id === sub.planId);
  const currentPlanLabel = activePlanObj
    ? lang === 'ar'
      ? activePlanObj.nameAr
      : activePlanObj.nameEn || activePlanObj.nameAr
    : sub.planName || 'Basic';
  const currentCycleLabel =
    sub.billingCycle === 'annual'
      ? t('اشتراك سنوي', 'Annual')
      : sub.billingCycle === 'monthly'
      ? t('اشتراك شهري', 'Monthly')
      : sub.status === 'trial'
      ? t('فترة تجريبية', 'Trial')
      : t('اشتراك شهري', 'Monthly');
  const latestApprovedReq = (subscriptionRequests || []).find((r) => r.status === 'approved');
  const [billingAnnual, setBillingAnnual] = useState(true);

  useEffect(() => {
    refreshPlatformConfig?.();
  }, [refreshPlatformConfig]);
  const [currencyCode, setCurrencyCode] = useState(settings.currency || 'EGP');

  // Checkout view state (mirrors https://cashcl.com/subscription/{id}/pay)
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null); // { code, pct }
  const [couponError, setCouponError] = useState('');

  // 3-step Local Payment Wizard (1: Country, 2: Method, 3: Upload Receipt)
  const [lpStep, setLpStep] = useState(1);
  const [selectedCountry, setSelectedCountry] = useState('egypt');
  const [selectedMethodId, setSelectedMethodId] = useState('etisalat');
  const [copied, setCopied] = useState(false);
  const [receiptName, setReceiptName] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState('');
  const [notesOpen, setNotesOpen] = useState(false);
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState(null);

  const activeCurrency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

  const formatPlanPrice = (usd) => {
    const val = Math.round(Number(usd || 0) * activeCurrency.rateFromUsd);
    return `${val.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')} ${activeCurrency.symbol}`;
  };

  const openCheckout = (plan) => {
    setCheckoutPlan(plan);
    setLpStep(1);
    setSelectedCountry('egypt');
    setSelectedMethodId('etisalat');
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
    setReceiptName('');
    setReceiptDataUrl('');
    setCustomerNotes('');
    setSubmittedRequest(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const countryObj =
    PAYMENT_COUNTRIES.find((c) => c.id === selectedCountry) || PAYMENT_COUNTRIES[0];
  const methodsForCountry =
    PAYMENT_METHODS_BY_COUNTRY[selectedCountry] || PAYMENT_METHODS_BY_COUNTRY.default;
  const activeMethod =
    methodsForCountry.find((m) => m.id === selectedMethodId) || methodsForCountry[0];

  const handleSelectCountry = (cId) => {
    setSelectedCountry(cId);
    const list = PAYMENT_METHODS_BY_COUNTRY[cId] || PAYMENT_METHODS_BY_COUNTRY.default;
    setSelectedMethodId(list[0].id);
    setLpStep(2);
  };

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (VALID_COUPONS[code]) {
      setAppliedCoupon({ code, pct: VALID_COUPONS[code] });
      showToast(t(`تم تطبيق كوبون الخصم ${code} (-${VALID_COUPONS[code]}%)`, `Coupon ${code} applied!`));
    } else {
      setCouponError(t('كوبون غير صالح. جرب ELMGHRABI10 أو WELCOME20', 'Invalid coupon. Try ELMGHRABI10'));
    }
  };

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText(activeMethod.account);
    setCopied(true);
    showToast(t(`تم نسخ الرقم ${activeMethod.account}`, `Copied ${activeMethod.account}`));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptName(file.name);
    if (file.type.startsWith('image/') && file.size < 1200000) {
      const reader = new FileReader();
      reader.onload = () => setReceiptDataUrl(String(reader.result || ''));
      reader.readAsDataURL(file);
    } else {
      setReceiptDataUrl('');
    }
  };

  const baseUsd = checkoutPlan
    ? billingAnnual
      ? checkoutPlan.annualUsd
      : checkoutPlan.monthlyUsd
    : 0;
  const discountUsd = appliedCoupon ? Math.round((baseUsd * appliedCoupon.pct) / 100) : 0;
  const finalUsd = Math.max(0, baseUsd - discountUsd);

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    setSubmitting(true);
    try {
      const req = await requestSubscriptionUpgrade(
        checkoutPlan,
        billingAnnual ? 'annual' : 'monthly',
        {
          finalUsd,
          couponCode: appliedCoupon?.code || '',
          country: countryObj.nameAr,
          paymentMethod: activeMethod.label,
          receiptName: receiptName || 'تحويل مباشر (بدون مرفق)',
          receiptDataUrl,
          note: customerNotes,
        }
      );
      setSubmittedRequest(req);
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // CHECKOUT VIEW (Exact Cash Cloud /subscription/{id}/pay 2-column layout)
  // =========================================================================
  if (checkoutPlan) {
    const waText = encodeURIComponent(
      `السلام عليكم، قمت بتحويل مبلغ اشتراك ${checkoutPlan.nameAr} (${
        billingAnnual ? 'سنوي' : 'شهري'
      }) بقيمة ${formatPlanPrice(finalUsd)} عبر ${activeMethod.label} على رقم ${
        activeMethod.account
      } لمنشأة: ${settings.businessName}`
    );

    return (
      <div className="space-y-6">
        {/* Top Back + Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              onClick={() => setCheckoutPlan(null)}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-600 hover:underline mb-1 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              {t('العودة لجميع الباقات', 'Back to All Plans')}
            </button>
            <h1 className="text-2xl font-black text-slate-900">{t('دفع واشتراك', 'Pay & Subscribe')}</h1>
            <p className="text-xs sm:text-sm text-slate-500 font-semibold">
              {t('مراجعة سريعة ثم الدفع الآمن خلال لحظات', 'Quick review then secure payment in moments')}
            </p>
          </div>
        </div>

        {submittedRequest ? (
          /* Success Confirmation Card */
          <div className="bg-white rounded-3xl border border-emerald-200 shadow-lg p-8 max-w-xl mx-auto text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">
                {t('تم إرسال إشعار الدفع بنجاح!', 'Payment Receipt Submitted!')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5">
                {t(
                  'تم تسجيل طلبك في لوحة تحكم المدير العام وسيتم تفعيل باقتك فور مراجعة التحويل.',
                  'Your request is now in the Super Admin dashboard and will be activated upon verification.'
                )}
              </p>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4 text-xs space-y-1.5 text-start border border-slate-100">
              <div className="flex justify-between">
                <span className="text-slate-500">{t('الباقة:', 'Plan:')}</span>
                <span className="font-black text-slate-900">{checkoutPlan.nameAr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t('وسيلة الدفع:', 'Method:')}</span>
                <span className="font-bold text-slate-800">{countryObj.nameAr} — {activeMethod.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t('رقم الحساب المحول إليه:', 'Transferred To:')}</span>
                <span className="font-mono font-black text-emerald-700">{activeMethod.account}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t('المبلغ النهائي:', 'Final Amount:')}</span>
                <span className="font-black text-blue-600">{formatPlanPrice(finalUsd)}</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <a
                href={`https://wa.me/201124158545?text=${waText}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                {t(`تأكيد فوري عبر واتساب (${OWNER_PAYMENT_NUMBER})`, `Confirm via WhatsApp (${OWNER_PAYMENT_NUMBER})`)}
              </a>
              <button
                onClick={() => setCheckoutPlan(null)}
                className="px-5 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('العودة لصفحة الاشتراك', 'Return to Subscriptions')}
              </button>
            </div>
          </div>
        ) : (
          /* 2-Column Cash Cloud Checkout Grid */
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* RIGHT COLUMN (RTL start): Subscription Summary Card */}
            <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 border-t-4 border-t-emerald-500 shadow-xs p-5 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {t('ملخص الاشتراك', 'Subscription Summary')}
              </span>

              <h2 className="text-lg font-black text-slate-900">
                {checkoutPlan.nameAr} — {billingAnnual ? t('سنوي', 'Annual') : t('شهري', 'Monthly')}
              </h2>

              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-4 flex items-center justify-between gap-2">
                <div>
                  {appliedCoupon && (
                    <div className="text-xs line-through text-slate-400 font-bold">
                      {formatPlanPrice(baseUsd)}
                    </div>
                  )}
                  <div className="text-2xl font-black text-emerald-700">
                    {formatPlanPrice(finalUsd)}
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">
                    / {billingAnnual ? t('12 شهراً', '12 Months') : t('شهر واحد', '1 Month')} (${finalUsd} USD)
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
                  {t('فاتورة واضحة', 'Clear Invoice')}
                </span>
              </div>

              <div className="space-y-2">
                {(checkoutPlan.featuresAr && checkoutPlan.featuresAr.length > 0
                  ? checkoutPlan.featuresAr
                  : [
                      `${checkoutPlan.maxBranches} ${t('فروع (مخازن)', 'Branches / Warehouses')}`,
                      `${checkoutPlan.maxUsers} ${t('مستخدمين', 'Users')}`,
                      `${checkoutPlan.maxPos} ${t('نقاط بيع (POS)', 'POS Terminals')}`,
                    ]
                ).map((feat, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs font-bold text-slate-700"
                  >
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </aside>

            {/* LEFT COLUMN: Coupon Accordion + Payment Options */}
            <div className="lg:col-span-8 space-y-5">
              {/* Coupon Accordion Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCouponOpen(!couponOpen)}
                  className="w-full px-5 py-4 flex items-center justify-between text-start cursor-pointer hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <Ticket className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="font-black text-sm text-slate-900">
                        {t('هل لديك كوبون خصم؟', 'Have a Discount Coupon?')}
                      </div>
                      <div className="text-xs text-slate-500">
                        {appliedCoupon
                          ? t(`تم تطبيق الكوبون ${appliedCoupon.code} بخصم ${appliedCoupon.pct}%`, `Applied ${appliedCoupon.code} (-${appliedCoupon.pct}%)`)
                          : t('اضغط لفتح مربع إدخال الكوبون', 'Click to enter your coupon code')}
                      </div>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${couponOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {couponOpen && (
                  <form
                    onSubmit={handleApplyCoupon}
                    className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-2"
                  >
                    <div className="flex gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder={t('رمز الكوبون (مثال: ELMGHRABI10)', 'Coupon code (e.g. ELMGHRABI10)')}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-blue-500"
                      />
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
                      >
                        {t('تطبيق الخصم', 'Apply')}
                      </button>
                    </div>
                    {couponError && <div className="text-xs font-bold text-rose-600">{couponError}</div>}
                  </form>
                )}
              </div>

              {/* Payment Options Card (ادفع الآن) */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-5">
                <h3 className="font-black text-base text-slate-900">{t('ادفع الآن', 'Pay Now')}</h3>

                {/* 3-Step Local Payment Wizard (الدفع من خلال دفع محلي) */}
                <div className="rounded-2xl bg-emerald-50/40 border border-emerald-200/80 p-4 sm:p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-emerald-200 text-emerald-700 text-xs font-extrabold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      {t('الدفع من خلال دفع محلي (مباشر لحساب المغربي)', 'Local Payment (Direct to ELMGHRABI)')}
                    </span>
                    <span className="text-xs font-mono font-black text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                      {OWNER_PAYMENT_NUMBER}
                    </span>
                  </div>

                  {/* 3-Step Progress Stepper */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { num: 1, title: t('اختيار الدولة', 'Select Country') },
                      { num: 2, title: t('اختيار الوسيلة', 'Select Method') },
                      { num: 3, title: t('رفع الإشعار', 'Upload Receipt') },
                    ].map((st) => {
                      const active = lpStep === st.num;
                      const done = lpStep > st.num;
                      return (
                        <button
                          key={st.num}
                          type="button"
                          onClick={() => st.num <= lpStep && setLpStep(st.num)}
                          className={`flex items-center justify-center gap-2 py-2.5 px-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                            active
                              ? 'gradient-brand-rtl text-white border-transparent shadow-sm'
                              : done
                              ? 'bg-emerald-100/80 text-emerald-800 border-emerald-300'
                              : 'bg-white text-slate-400 border-slate-200'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-black ${
                              active
                                ? 'bg-white/25 text-white'
                                : done
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {done ? '✓' : st.num}
                          </span>
                          <span className="hidden sm:inline">{st.title}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* STEP 1: Country Selection */}
                  {lpStep === 1 && (
                    <div className="space-y-3">
                      <div className="text-xs font-extrabold text-slate-700">
                        {t('اختر دولتك لإظهار وسائل الدفع المتاحة:', 'Select your country:')}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {PAYMENT_COUNTRIES.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleSelectCountry(c.id)}
                            className={`p-3.5 rounded-2xl border bg-white hover:border-emerald-500 hover:shadow-sm flex flex-col items-center gap-1.5 transition cursor-pointer ${
                              selectedCountry === c.id ? 'border-emerald-500 ring-2 ring-emerald-500/15' : 'border-slate-200'
                            }`}
                          >
                            <span className="text-2xl">{c.flag}</span>
                            <span className="text-xs font-extrabold text-slate-800">{c.nameAr}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* STEP 2: Payment Method & Copyable Account Number (01124158545) */}
                  {lpStep === 2 && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-700">
                          {t('اختر وسيلة الدفع المحلية:', 'Choose local payment method:')}
                        </span>
                        <select
                          value={selectedCountry}
                          onChange={(e) => handleSelectCountry(e.target.value)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none"
                        >
                          {PAYMENT_COUNTRIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.flag} {c.nameAr}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-2.5">
                        {methodsForCountry.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedMethodId(m.id)}
                            className={`p-3.5 rounded-2xl border bg-white text-start flex items-center gap-2.5 transition cursor-pointer ${
                              activeMethod.id === m.id
                                ? 'border-emerald-500 ring-2 ring-emerald-500/15'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                activeMethod.id === m.id ? 'border-emerald-600' : 'border-slate-300'
                              }`}
                            >
                              {activeMethod.id === m.id && (
                                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-slate-900 truncate">{m.label}</div>
                              <div className="text-[10px] text-slate-500 truncate">{m.type}</div>
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Payment Details Box with Copyable 01124158545 */}
                      <div className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-3 shadow-xs">
                        <div className="text-xs font-black text-emerald-700 flex items-center gap-1.5">
                          <Wallet className="w-4 h-4" />
                          {t('تفاصيل الدفع — ', 'Payment Details — ')} {activeMethod.label}
                        </div>
                        <div className="flex items-center justify-between text-xs py-2 border-b border-slate-100">
                          <span className="text-slate-500 font-bold">{t('اسم الوكيل / المستلم', 'Account Holder')}</span>
                          <span className="font-extrabold text-slate-900">{OWNER_AGENT_NAME}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs py-1">
                          <span className="text-slate-500 font-bold">{t('رقم الحساب / المحفظة', 'Account Number')}</span>
                          <div className="flex items-center gap-2">
                            <span dir="ltr" className="font-mono text-base font-black text-slate-900">
                              {activeMethod.account}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyAccount}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                            >
                              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              {copied ? t('تم النسخ', 'Copied') : t('نسخ', 'Copy')}
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                          <span className="text-slate-500 font-bold">{t('المبلغ المطلوب تحويله', 'Amount to Transfer')}</span>
                          <span className="font-black text-blue-600 text-sm">{formatPlanPrice(finalUsd)}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => setLpStep(1)}
                          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          {t('الرجوع', 'Back')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setLpStep(3)}
                          className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
                        >
                          {t('ادفع الآن (رفع الإشعار) ←', 'Continue to Receipt Upload')}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: Upload Payment Receipt & Confirm */}
                  {lpStep === 3 && (
                    <form onSubmit={handleConfirmPayment} className="space-y-4">
                      {/* Summary Banner */}
                      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <Building2 className="w-4 h-4" />
                          </span>
                          <div>
                            <div className="text-xs font-black text-slate-900">
                              {countryObj.nameAr} — {activeMethod.label}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {activeMethod.account} • {formatPlanPrice(finalUsd)}
                            </div>
                          </div>
                        </div>
                        <span className="text-2xl">{countryObj.flag}</span>
                      </div>

                      <div>
                        <h4 className="text-xs font-black text-slate-800 mb-2">
                          {t('رفع إشعار الدفع (صورة التحويل / سكرين شوت)', 'Upload Payment Receipt')}
                        </h4>
                        <label className="block rounded-2xl border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-white p-6 text-center cursor-pointer transition">
                          <UploadCloud className="w-9 h-9 text-emerald-600 mx-auto mb-2" />
                          <div className="text-xs font-extrabold text-slate-800">
                            {receiptName
                              ? `${t('تم اختيار الملف:', 'Selected:')} ${receiptName}`
                              : t('اسحب الملف هنا أو اختر من جهازك', 'Drag file here or choose from device')}
                          </div>
                          <div className="mt-2 inline-block px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold">
                            {t('اختيار ملف', 'Choose File')}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1.5">JPG / PNG / PDF</div>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>
                        {receiptDataUrl && (
                          <div className="mt-2 flex justify-center">
                            <img
                              src={receiptDataUrl}
                              alt="Receipt Preview"
                              className="max-h-36 rounded-xl border border-slate-200 shadow-xs"
                            />
                          </div>
                        )}
                      </div>

                      {/* Optional Notes Accordion */}
                      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setNotesOpen(!notesOpen)}
                          className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-slate-600 cursor-pointer"
                        >
                          <span>{t('ملاحظات (اختياري)', 'Notes (Optional)')}</span>
                          <ChevronDown className={`w-4 h-4 transition-transform ${notesOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {notesOpen && (
                          <div className="px-4 pb-3">
                            <textarea
                              rows={2}
                              value={customerNotes}
                              onChange={(e) => setCustomerNotes(e.target.value)}
                              placeholder={t('أضف رقم العملية أو الرقم المحوّل منه أو أي ملاحظات إضافية...', 'Add transaction ID or sender phone number...')}
                              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setLpStep(2)}
                          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          {t('الرجوع للخطوة السابقة', 'Previous Step')}
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-6 py-3 rounded-xl gradient-brand-rtl text-white text-xs sm:text-sm font-extrabold shadow-md hover:opacity-95 disabled:opacity-50 cursor-pointer"
                        >
                          {submitting ? t('جاري الإرسال...', 'Submitting...') : t('✓ تأكيد الدفع', '✓ Confirm Payment')}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Direct WhatsApp Fast Checkout Option */}
                <div className="rounded-2xl bg-gradient-to-l from-slate-900 to-blue-900 p-4 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-emerald-300">
                      {t('تفعيل مباشر وفوري عبر الدعم', 'Direct Instant Activation')}
                    </div>
                    <div className="font-black text-sm mt-0.5">
                      {t(`تواصل مباشرة على واتساب (${OWNER_PAYMENT_NUMBER})`, `Chat on WhatsApp (${OWNER_PAYMENT_NUMBER})`)}
                    </div>
                  </div>
                  <a
                    href={`https://wa.me/201124158545?text=${waText}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {t('تأكيد عبر واتساب ←', 'WhatsApp Now')}
                  </a>
                </div>

                {/* Trust Footer */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-center gap-6 text-xs font-bold text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    {t('دفع مشفّر 256-bit', '256-bit Encrypted')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                    {t('تفعيل فوري بعد التأكيد', 'Instant Activation After Confirmation')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // PLANS LIST VIEW (https://cashcl.com/subscription)
  // =========================================================================
  return (
    <div className="space-y-6">
      <div className="rounded-2xl gradient-brand-rtl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2">
            <CreditCard className="w-6 h-6" />
            {t('اشتراكك والباقات — ELMGHRABI', 'Your Subscription & Plans')}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            {t('اختر الباقة المناسبة واضغط «دفع واشتراك» للتحويل الفوري على رقم 01124158545.', 'Choose a plan and pay via 01124158545.')}
          </p>
        </div>

        <div className="bg-white/15 backdrop-blur rounded-2xl px-4 py-3 text-xs space-y-1.5 min-w-[265px] border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="text-blue-100">{t('الباقة الحالية:', 'Current Plan:')}</span>
            <span className="font-black text-sm">{currentPlanLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-blue-100">{t('نظام الاشتراك:', 'Billing Cycle:')}</span>
            <span className="px-2.5 py-0.5 rounded-full bg-white text-blue-700 font-black text-[10px]">
              {currentCycleLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-blue-100">{t('الحالة:', 'Status:')}</span>
            <span
              className={`px-2 py-0.5 rounded-full font-black text-[10px] ${
                sub.status === 'active'
                  ? 'bg-emerald-400 text-slate-900'
                  : sub.status === 'trial'
                  ? 'bg-amber-300 text-slate-900'
                  : 'bg-rose-400 text-white'
              }`}
            >
              {sub.status === 'active'
                ? t('نشط ومفعّل', 'Active')
                : sub.status === 'trial'
                ? t('تجريبي', 'Trial')
                : sub.status === 'suspended'
                ? t('موقوف', 'Suspended')
                : t('منتهي', 'Expired')}
            </span>
          </div>
          {sub.startDate && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-blue-100">{t('بداية التجربة / الاشتراك:', 'Started:')}</span>
              <span className="font-mono font-bold">{sub.startDate}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-blue-100 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> {t('ينتهي في:', 'Expires:')}
            </span>
            <span className="font-mono font-bold">{sub.endDate || '2027-12-01'}</span>
          </div>
          {sub.status === 'trial' && sub.endDate && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-blue-100">{t('المتبقي من الشهر التجريبي:', 'Trial Remaining:')}</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-300 text-slate-900 font-black text-[10px]">
                {Math.max(0, Math.ceil((new Date(`${sub.endDate}T23:59:59`).getTime() - Date.now()) / 86400000))} {t('يوم', 'days')}
              </span>
            </div>
          )}
          <div className="pt-1 border-t border-white/15 text-[10px] text-blue-100 flex items-center justify-between">
            <span>الفروع: {activePlanObj?.maxBranches ?? sub.maxBranches ?? 1}</span>
            <span>المستخدمين: {activePlanObj?.maxUsers ?? sub.maxUsers ?? 1}</span>
            <span>الكاشير: {activePlanObj?.maxPos ?? sub.maxPos ?? 1}</span>
          </div>
        </div>
      </div>

      {/* Live Upgrade Requests Status Feed for the Customer */}
      {(subscriptionRequests || []).length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              {t('حالة طلبات الاشتراك والترقية الخاصة بك', 'Your Subscription & Upgrade Requests')}
            </h3>
            {latestApprovedReq && sub.status === 'active' && (
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black">
                ✓ باقتك المفعّلة حالياً: {currentPlanLabel}
              </span>
            )}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {(subscriptionRequests || []).slice(0, 6).map((req) => (
              <div
                key={req.id}
                className={`p-3 rounded-xl border space-y-1 ${
                  req.status === 'approved'
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : req.status === 'rejected'
                    ? 'bg-rose-50/70 border-rose-200'
                    : 'bg-amber-50/70 border-amber-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-slate-900">
                    {req.approvedPlanName || req.requestedPlanName}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      req.status === 'approved'
                        ? 'bg-emerald-600 text-white'
                        : req.status === 'rejected'
                        ? 'bg-rose-600 text-white'
                        : 'bg-amber-400 text-slate-900'
                    }`}
                  >
                    {req.status === 'approved'
                      ? 'تمت الموافقة والتفعيل'
                      : req.status === 'rejected'
                      ? 'مرفوض'
                      : 'قيد المراجعة'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 flex justify-between">
                  <span>{req.billingCycle === 'annual' ? 'اشتراك سنوي' : 'اشتراك شهري'} (${req.amountUsd})</span>
                  <span className="font-mono">{req.date}</span>
                </div>
                {req.status === 'approved' && (
                  <div className="text-[11px] font-extrabold text-emerald-700">
                    أنت الآن على باقة: {currentPlanLabel}
                  </div>
                )}
                {req.status === 'rejected' && req.rejectReason && (
                  <div className="text-[11px] font-bold text-rose-700">السبب: {req.rejectReason}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Billing & 11-Currency Switcher */}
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={async () => {
              await refreshPlatformConfig?.();
              showToast(t('تم تحديث قائمة الباقات والأسعار من الخادم', 'Plans & pricing refreshed'));
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-extrabold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t('تحديث الأسعار', 'Refresh Plans')}
          </button>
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
          const isCurrentPlan = sub.planId === plan.id;
          return (
          <div
            key={plan.id}
            className={`bg-white rounded-3xl p-6 border flex flex-col justify-between transition ${
              isCurrentPlan
                ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-lg'
                : plan.popular
                ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-lg'
                : 'border-slate-200 shadow-xs'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-lg font-black text-slate-900">
                  {lang === 'ar' ? plan.nameAr : plan.nameEn}
                </h3>
                <div className="flex items-center gap-1">
                  {isCurrentPlan && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold">
                      {sub.status === 'active'
                        ? t(`باقتك الحالية (${sub.billingCycle === 'annual' ? 'سنوي' : 'شهري'})`, `Active (${sub.billingCycle === 'annual' ? 'Annual' : 'Monthly'})`)
                        : t('باقتك الحالية', 'Current Plan')}
                    </span>
                  )}
                  {!isCurrentPlan && plan.popular && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                      {t('الأكثر طلباً', 'Popular')}
                    </span>
                  )}
                </div>
              </div>

              <div className="my-4">
                <span className="text-3xl font-black text-blue-600">
                  {formatPlanPrice(billingAnnual ? plan.annualUsd : plan.monthlyUsd)}
                </span>
                <span className="text-xs text-slate-500 font-bold ms-1">
                  / {billingAnnual ? t('سنة', 'year') : t('شهر', 'month')}
                </span>
                <div className="text-[11px] font-bold text-slate-400 mt-1">
                  {billingAnnual
                    ? `${t('الاشتراك الشهري:', 'Monthly:')} ${formatPlanPrice(plan.monthlyUsd)}`
                    : `${t('الاشتراك السنوي:', 'Annual:')} ${formatPlanPrice(plan.annualUsd)}`}
                </div>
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
              onClick={() => openCheckout(plan)}
              className={`mt-6 w-full py-3 rounded-xl font-extrabold text-sm transition cursor-pointer ${
                isCurrentPlan
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
                  : plan.popular
                  ? 'gradient-brand-rtl text-white shadow-md'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isCurrentPlan ? t('تجديد / تمديد الباقة الحالية', 'Renew Current Plan') : t('دفع واشتراك / ترقية', 'Pay & Subscribe')}
            </button>
          </div>
          );
        })}
      </div>
    </div>
  );
}
