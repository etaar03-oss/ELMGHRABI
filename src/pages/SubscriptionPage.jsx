import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Calendar,
  ArrowRight,
  Ticket,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  UploadCloud,
  Lock,
  MessageCircle,
  Wallet,
  Building2,
  RefreshCw,
  Sparkles,
  PlayCircle,
  Layers,
  History,
  Store,
  X,
  FileImage,
  Eye,
} from 'lucide-react';
import { CURRENCIES, MARKETPLACE_MODULES } from '../data/seedData';
import { useApp } from '../context/AppContext';

const OWNER_PAYMENT_NUMBER = '01124158545';
const OWNER_INTL_NUMBER = '+201124158545';
const OWNER_AGENT_NAME = 'أ. مصطفى المغربي — المغربي كلاود';

const PAYMENT_COUNTRIES = [
  { id: 'palestine', nameAr: 'فلسطين', flag: '🇵🇸' },
  { id: 'saudi', nameAr: 'السعودية', flag: '🇸🇦' },
  { id: 'egypt', nameAr: 'مصر', flag: '🇪🇬' },
  { id: 'iraq', nameAr: 'العراق', flag: '🇮🇶' },
  { id: 'uae', nameAr: 'الإمارات', flag: '🇦🇪' },
  { id: 'oman', nameAr: 'سلطنة عمان', flag: '🇴🇲' },
  { id: 'crypto', nameAr: 'عملات مشفرة', flag: '₿' },
];

const PAYMENT_METHODS_BY_COUNTRY = {
  egypt: [
    { id: 'vodafone', label: 'فودافون كاش', account: OWNER_PAYMENT_NUMBER, type: 'تحويل محفظة إلكترونية محلية' },
    { id: 'etisalat', label: 'اتصالات كاش (e& money)', account: OWNER_PAYMENT_NUMBER, type: 'محفظة إلكترونية فورية' },
    { id: 'instapay', label: 'إنستاباي (InstaPay)', account: OWNER_PAYMENT_NUMBER, type: 'تحويل بنكي لحظي' },
  ],
  default: [
    { id: 'whatsapp-transfer', label: 'تحويل مباشر / محفظة إلكترونية', account: OWNER_INTL_NUMBER, type: 'تفعيل فوري عبر وكيل المغربي كلاود' },
    { id: 'instapay-intl', label: 'تحويل بنكي / InstaPay', account: OWNER_INTL_NUMBER, type: 'تحويل دولي أو محلي' },
  ],
};

const VALID_COUPONS = {
  ELMGHRABI10: 10,
  WELCOME20: 20,
  VIP30: 30,
};

const PLAN_SUBTITLES_AR = {
  basic: 'للأنشطة الصغيرة والبداية المنظمة',
  growth: 'للمنشآت التي لديها أكثر من فرع',
  expansion: 'للشركات الكبيرة ذات العمليات المتقدمة',
};

export function SubscriptionPage({ onSelectTab }) {
  const {
    settings,
    plans,
    subscriptionRequests,
    trialLabels,
    accountLockState,
    requestSubscriptionUpgrade,
    refreshPlatformConfig,
    showToast,
    lang,
    t,
  } = useApp();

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

  // Anchor navigation & accordions
  const [activeAnchor, setActiveAnchor] = useState('packages-section');
  const [billingAnnual, setBillingAnnual] = useState(true);
  const [currencyCode, setCurrencyCode] = useState(settings.currency || 'EGP');
  const [expandedPlans, setExpandedPlans] = useState({});
  const [modulesOpen, setModulesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(() => (subscriptionRequests || []).length > 0);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [receiptPreviewModal, setReceiptPreviewModal] = useState(null);

  // Checkout view state (mirrors https://cashcl.com/subscription/{id}/pay)
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null); // { code, pct }
  const [couponError, setCouponError] = useState('');

  // 3-step Local Payment Wizard (1: Country, 2: Method, 3: Upload Receipt)
  const [lpStep, setLpStep] = useState(1);
  const [selectedCountry, setSelectedCountry] = useState('egypt');
  const [selectedMethodId, setSelectedMethodId] = useState('vodafone');
  const [copied, setCopied] = useState(false);
  const [receiptName, setReceiptName] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState(null);
  const carouselRef = useRef(null);

  useEffect(() => {
    refreshPlatformConfig?.();
  }, [refreshPlatformConfig]);

  useEffect(() => {
    if ((subscriptionRequests || []).length > 0) {
      setHistoryOpen(true);
    }
  }, [subscriptionRequests]);

  const activeCurrency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

  const formatPlanPrice = (usd) => {
    const val = Number(usd || 0) * activeCurrency.rateFromUsd;
    const formatted = val.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${formatted} ${activeCurrency.symbol}`;
  };

  const scrollToSection = (sectionId) => {
    setActiveAnchor(sectionId);
    if (sectionId === 'pp-modules') setModulesOpen(true);
    if (sectionId === 'pp-history') setHistoryOpen(true);
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const openCheckout = (plan) => {
    setCheckoutPlan(plan);
    setLpStep(1);
    setSelectedCountry('egypt');
    setSelectedMethodId('vodafone');
    setAppliedCoupon(null);
    setCouponOpen(false);
    setCouponInput('');
    setCouponError('');
    setReceiptName('');
    setReceiptDataUrl('');
    setNotesOpen(false);
    setCustomerNotes('');
    setSubmittedRequest(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const countryObj =
    PAYMENT_COUNTRIES.find((c) => c.id === selectedCountry) || PAYMENT_COUNTRIES[2];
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

  const processReceiptFile = (file) => {
    if (!file) return;
    setReceiptName(file.name);
    if (file.type.startsWith('image/') && file.size < 1800000) {
      const reader = new FileReader();
      reader.onload = () => setReceiptDataUrl(String(reader.result || ''));
      reader.readAsDataURL(file);
    } else {
      setReceiptDataUrl('');
    }
  };

  const handleFileChange = (e) => {
    processReceiptFile(e.target.files?.[0]);
  };

  const handleDropFile = (e) => {
    e.preventDefault();
    setIsDraggingFile(false);
    processReceiptFile(e.dataTransfer?.files?.[0]);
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

  // Enabled modules resolved from plan + tenant add-ons
  const enabledModuleIds = Array.from(
    new Set([
      ...(activePlanObj?.allowedModules || []),
      ...(sub.enabledModules || []),
    ])
  );
  const enabledModuleDetails = enabledModuleIds.map((id) => {
    const found = MARKETPLACE_MODULES.find((m) => m.id === id);
    return (
      found || {
        id,
        nameAr: id,
        icon: '🧩',
        category: 'نظام',
        desc: 'موديول مفعّل ضمن باقتك الحالية.',
      }
    );
  });

  const effectiveSubEnd =
    sub.status === 'trial' && accountLockState?.endDate ? accountLockState.endDate : sub.endDate;
  const trialDaysLeft =
    effectiveSubEnd
      ? Math.max(0, Math.ceil((new Date(`${effectiveSubEnd}T23:59:59`).getTime() - Date.now()) / 86400000))
      : 0;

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

    const cardWaText = encodeURIComponent(
      `السلام عليكم، أرغب في استلام رابط دفع بالبطاقة (Visa / Mastercard) أو إنستاباي لتفعيل باقة ${checkoutPlan.nameAr} (${
        billingAnnual ? 'سنوي' : 'شهري'
      }) بقيمة ${formatPlanPrice(finalUsd)} لمنشأة: ${settings.businessName}`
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
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('دفع واشتراك', 'Pay & Subscribe')}</h1>
            <p className="text-xs sm:text-sm text-slate-500 font-semibold mt-0.5">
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
                <span className="font-bold text-slate-800">
                  {countryObj.nameAr} — {activeMethod.label}
                </span>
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
                onClick={() => {
                  setCheckoutPlan(null);
                  setHistoryOpen(true);
                }}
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
            <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 border-t-4 border-t-emerald-500 shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex justify-center lg:justify-start">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold border border-emerald-200/60">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {t('ملخص الاشتراك', 'Subscription Summary')}
                </span>
              </div>

              <h2 className="text-lg font-black text-slate-900">
                {checkoutPlan.nameAr} — {billingAnnual ? t('Yearly', 'Annual') : t('Monthly', 'Monthly')}
              </h2>

              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-4 flex items-center justify-between gap-2">
                <div>
                  {appliedCoupon && (
                    <div className="text-xs line-through text-slate-400 font-bold">
                      {formatPlanPrice(baseUsd)}
                    </div>
                  )}
                  <div className="text-2xl sm:text-3xl font-black text-emerald-800 flex items-baseline gap-1.5">
                    <span>{formatPlanPrice(finalUsd)}</span>
                    <span className="text-xs font-bold text-slate-500">
                      / {billingAnnual ? t('12 شهراً', '12 Months') : t('1 Months', '1 Month')}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-500 mt-0.5">(${finalUsd} USD)</div>
                </div>
                <span className="px-3 py-1 rounded-full bg-white text-emerald-700 border border-emerald-200 text-[11px] font-extrabold shadow-2xs">
                  {t('فاتورة واضحة', 'Clear Invoice')}
                </span>
              </div>

              <div className="space-y-2.5">
                {(checkoutPlan.featuresAr && checkoutPlan.featuresAr.length > 0
                  ? checkoutPlan.featuresAr
                  : [
                      `${checkoutPlan.maxBranches} ${t('فروع (مخازن)', 'Branches / Warehouses')}`,
                      Number(checkoutPlan.maxUsers) === 0
                        ? t('عدد غير محدود مستخدمين', 'Unlimited Users')
                        : `${checkoutPlan.maxUsers} ${t('مستخدمين', 'Users')}`,
                      `${checkoutPlan.maxPos} ${t('نقاط بيع (POS)', 'POS Terminals')}`,
                      t('عدد غير محدود اصناف', 'Unlimited Products'),
                      t('عدد غير محدود الفواتير', 'Unlimited Invoices'),
                    ]
                ).map((feat, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/60 text-xs font-bold text-slate-700"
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
            <div className="lg:col-span-7 space-y-5">
              {/* Coupon Accordion Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCouponOpen(!couponOpen)}
                  className="w-full px-5 py-4 flex items-center justify-between text-start cursor-pointer hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                      <Ticket className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="font-black text-sm text-slate-900">
                        {t('هل لديك كوبون خصم؟', 'Have a Discount Coupon?')}
                      </div>
                      <div className="text-xs text-slate-500">
                        {appliedCoupon
                          ? t(
                              `تم تطبيق الكوبون ${appliedCoupon.code} بخصم ${appliedCoupon.pct}%`,
                              `Applied ${appliedCoupon.code} (-${appliedCoupon.pct}%)`
                            )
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
                    <div className="text-xs font-extrabold text-slate-700 mb-1">
                      {t('رمز الكوبون', 'Coupon Code')}
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder={t('رمز الكوبون (مثال: ELMGHRABI10)', 'Coupon code')}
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
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
                <h3 className="font-black text-base text-slate-900">{t('ادفع الآن', 'Pay Now')}</h3>

                {/* Option A: Visa / Mastercard / Instant Payment Banner */}
                <div className="rounded-2xl bg-gradient-to-l from-blue-950 via-blue-800 to-indigo-700 p-4 sm:p-5 text-white flex flex-wrap items-center justify-between gap-4 shadow-md">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 font-black text-xs shadow-xs flex items-center gap-1">
                      <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-amber-400 inline-block -ms-1.5 opacity-90" />
                    </span>
                    <span className="px-3 py-1 rounded-lg bg-white text-blue-800 font-black text-xs tracking-wider shadow-xs">
                      VISA
                    </span>
                  </div>

                  <div className="flex-1 min-w-[200px]">
                    <div className="text-[11px] font-bold text-blue-200 flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5" />
                      {t('بطاقة ائتمان / خصم أو إنستاباي', 'Credit / Debit Card or InstaPay')}
                    </div>
                    <div className="font-black text-base mt-0.5">
                      {t('الدفع باستخدام Visa أو InstaPay', 'Pay via Visa / InstaPay')}
                    </div>
                    <div className="text-[11px] text-blue-100/90 mt-0.5">
                      {t(
                        'تحويل فوري على إنستاباي 01124158545 أو طلب رابط دفع بالفيزا',
                        'Instant InstaPay transfer or request Visa link via 01124158545'
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCountry('egypt');
                        setSelectedMethodId('instapay');
                        setLpStep(2);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black cursor-pointer transition"
                    >
                      {t('ادفع الآن ←', 'Pay Now')}
                    </button>
                    <a
                      href={`https://wa.me/201124158545?text=${cardWaText}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {t('رابط فيزا', 'Visa Link')}
                    </a>
                  </div>
                </div>

                {/* Option B: 3-Step Local Payment Wizard (الدفع من خلال دفع محلي) */}
                <div className="rounded-2xl bg-emerald-50/45 border border-emerald-200/80 p-4 sm:p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-emerald-200 text-emerald-700 text-xs font-extrabold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      {t('الدفع من خلال دفع محلي', 'Local Payment Method')}
                    </span>
                    <span className="text-xs font-mono font-black text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                      {OWNER_PAYMENT_NUMBER}
                    </span>
                  </div>

                  {/* 3-Step Horizontal Stepper with dotted connectors */}
                  <div className="flex items-center justify-between gap-2 max-w-md mx-auto">
                    {[
                      { num: 1, title: t('اختيار الدولة', 'Select Country') },
                      { num: 2, title: t('اختيار الوسيلة', 'Select Method') },
                      { num: 3, title: t('رفع الإشعار', 'Upload Receipt') },
                    ].map((st, idx) => {
                      const active = lpStep === st.num;
                      const done = lpStep > st.num;
                      return (
                        <React.Fragment key={st.num}>
                          <button
                            type="button"
                            onClick={() => st.num <= lpStep && setLpStep(st.num)}
                            className="flex flex-col items-center gap-1.5 cursor-pointer group"
                          >
                            <span
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition ${
                                active || done
                                  ? 'bg-emerald-700 text-white shadow-sm'
                                  : 'bg-slate-200 text-slate-500'
                              }`}
                            >
                              {st.num}
                            </span>
                            <span
                              className={`text-[11px] font-extrabold ${
                                active || done ? 'text-emerald-800' : 'text-slate-400'
                              }`}
                            >
                              {st.title}
                            </span>
                          </button>
                          {idx < 2 && (
                            <div
                              className={`flex-1 border-t-2 border-dashed -mt-5 ${
                                lpStep > st.num ? 'border-emerald-600' : 'border-slate-300'
                              }`}
                            />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* STEP 1: Country Selection Carousel */}
                  {lpStep === 1 && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 bg-white rounded-2xl border border-slate-200 p-2.5">
                        <button
                          type="button"
                          onClick={() => carouselRef.current?.scrollBy({ left: 160, behavior: 'smooth' })}
                          className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 shrink-0 cursor-pointer"
                          title="السابق"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <div
                          ref={carouselRef}
                          className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1 px-1 flex-1"
                        >
                          {PAYMENT_COUNTRIES.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => handleSelectCountry(c.id)}
                              className={`min-w-[84px] p-2.5 rounded-xl border bg-white hover:border-emerald-500 hover:bg-emerald-50/40 flex flex-col items-center gap-1.5 transition cursor-pointer shrink-0 ${
                                selectedCountry === c.id
                                  ? 'border-emerald-500 ring-2 ring-emerald-500/15'
                                  : 'border-slate-200'
                              }`}
                            >
                              <span className="w-9 h-9 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-xl">
                                {c.flag}
                              </span>
                              <span className="text-[11px] font-extrabold text-slate-800 whitespace-nowrap">
                                {c.nameAr}
                              </span>
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => carouselRef.current?.scrollBy({ left: -160, behavior: 'smooth' })}
                          className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 shrink-0 cursor-pointer"
                          title="التالي"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: Payment Method & Copyable Account Number (01124158545) */}
                  {lpStep === 2 && (
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <div className="text-xs font-black text-slate-900">{t('ادفع الآن', 'Pay Now')}</div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-600">
                            {t('الدولة المختارة:', 'Selected Country:')}
                          </span>
                          <select
                            value={selectedCountry}
                            onChange={(e) => handleSelectCountry(e.target.value)}
                            className="flex-1 max-w-xs px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold outline-none"
                          >
                            {PAYMENT_COUNTRIES.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.flag} {c.nameAr}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-extrabold text-slate-700 mb-2">
                          {t('اختر وسيلة الدفع المحلية', 'Choose Local Payment Method')}
                        </div>
                        <div className="grid sm:grid-cols-3 gap-2.5">
                          {methodsForCountry.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setSelectedMethodId(m.id)}
                              className={`p-3.5 rounded-2xl border bg-white text-start flex items-center gap-2.5 transition cursor-pointer ${
                                activeMethod.id === m.id
                                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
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
                      </div>

                      {/* Payment Details Box with Copyable 01124158545 */}
                      <div className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-3 shadow-xs">
                        <div className="text-xs font-black text-emerald-700 flex items-center gap-1.5">
                          <Wallet className="w-4 h-4" />
                          {t('تفاصيل الدفع — ', 'Payment Details — ')} {activeMethod.label}
                        </div>
                        <div className="flex items-center justify-between text-xs py-2 border-b border-slate-100">
                          <span className="text-slate-500 font-bold">{t('اسم الوكيل', 'Agent Name')}</span>
                          <span className="font-extrabold text-slate-900">{OWNER_AGENT_NAME}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs py-1">
                          <span className="text-slate-500 font-bold">{t('رقم الحساب', 'Account Number')}</span>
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
                          <span className="text-slate-500 font-bold">{t('المبلغ المطلوب تحويله', 'Amount Due')}</span>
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
                          {t('ادفع الآن', 'Pay Now →')}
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
                              {activeMethod.type} • {activeMethod.account}
                            </div>
                          </div>
                        </div>
                        <span className="text-2xl">{countryObj.flag}</span>
                      </div>

                      <div>
                        <h4 className="text-xs font-black text-slate-800 mb-2">
                          {t('رفع إشعار الدفع', 'Upload Payment Receipt')}
                        </h4>
                        <label
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDraggingFile(true);
                          }}
                          onDragLeave={() => setIsDraggingFile(false)}
                          onDrop={handleDropFile}
                          className={`block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition bg-white ${
                            isDraggingFile
                              ? 'border-emerald-500 bg-emerald-50/40'
                              : 'border-slate-300 hover:border-emerald-500'
                          }`}
                        >
                          <UploadCloud className="w-9 h-9 text-slate-400 mx-auto mb-2" />
                          <div className="text-xs font-extrabold text-slate-800">
                            {receiptName
                              ? `${t('تم اختيار الملف:', 'Selected:')} ${receiptName}`
                              : t('اسحب الملف هنا أو اختر من جهازك', 'Drag file here or choose from device')}
                          </div>
                          <div className="mt-2 inline-block px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">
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
                          className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer"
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
                              placeholder={t('أضف أي ملاحظات إضافية حول التحويل...', 'Add notes about transfer...')}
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
                          className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold shadow-md disabled:opacity-50 cursor-pointer"
                        >
                          {submitting ? t('جاري الإرسال...', 'Submitting...') : t('✓ تأكيد الدفع', '✓ Confirm Payment')}
                        </button>
                      </div>
                    </form>
                  )}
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
  // MAIN PLANS VIEW (Exact Cash Cloud /subscription layout)
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* 1. Cash Cloud Top Hero Banner with 4 Anchor Pills */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-black mb-2">
              {t('إدارة الاشتراك', 'Subscription Management')}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              {t('اشتراكك والباقات', 'Your Subscription & Plans')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
              {t(
                'تابع خطتك الحالية، رقِّ الباقة، واستعرض السجل والخدمات المرتبطة.',
                'Track your current plan, upgrade packages, and review linked modules & history.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              await refreshPlatformConfig?.();
              showToast(t('تم تحديث قائمة الباقات والأسعار', 'Plans & pricing refreshed'));
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t('تحديث الأسعار', 'Refresh Prices')}
          </button>
        </div>

        {/* 4 Anchor Pill Navigation */}
        <nav aria-label="أقسام الصفحة" className="flex flex-wrap items-center gap-2 pt-1">
          {[
            { id: 'packages-section', label: t('اختيار / ترقية الباقة', 'Choose / Upgrade Plan') },
            { id: 'pp-status', label: t('الاشتراك النشط', 'Active Subscription') },
            { id: 'pp-modules', label: t('الموديولات | الخدمات المضافة', 'Modules & Add-ons') },
            { id: 'pp-history', label: t('جميع الاشتراكات', 'All Subscriptions') },
          ].map((pill) => {
            const isActive = activeAnchor === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => scrollToSection(pill.id)}
                className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-l from-blue-700 to-blue-600 text-white shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* 2. Main Pricing Section (#packages-section) */}
      <section
        id="packages-section"
        className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-8 space-y-6"
      >
        {/* Centered Title + Controls */}
        <div className="text-center space-y-3">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-blue-50 text-blue-600 text-[11px] font-black">
            {t('الخطط والأسعار', 'Plans & Pricing')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            {t('اختر الخطة المناسبة لمنشأتك', 'Choose the Right Plan for Your Business')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            {t('خطط مرنة تناسب المشاريع بمختلف أحجامها', 'Flexible plans tailored for businesses of all sizes')}
          </p>

          {/* Cash Cloud Style Dark-Blue Billing Switch + Mint Trial Badge */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <div className="inline-flex items-center gap-2.5 bg-gradient-to-l from-blue-800 to-indigo-700 text-white px-4 py-2 rounded-full shadow-md">
              <button
                type="button"
                onClick={() => setBillingAnnual(false)}
                className={`text-xs font-extrabold cursor-pointer transition ${
                  !billingAnnual ? 'text-white' : 'text-blue-200'
                }`}
              >
                {t('شهرياً', 'Monthly')}
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={billingAnnual}
                aria-label="دورة الفوترة"
                onClick={() => setBillingAnnual((prev) => !prev)}
                className={`w-11 h-6 rounded-full bg-white/25 p-0.5 flex items-center cursor-pointer transition ${
                  billingAnnual ? 'justify-end' : 'justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-emerald-400 shadow transition-all" />
              </button>
              <span className="px-2 py-0.5 rounded-full bg-white text-blue-800 text-[10px] font-black">
                {t('وفّر 30%', 'Save 30%')}
              </span>
              <button
                type="button"
                onClick={() => setBillingAnnual(true)}
                className={`text-xs font-extrabold cursor-pointer transition ${
                  billingAnnual ? 'text-white' : 'text-blue-200'
                }`}
              >
                {t('سنوياً', 'Annually')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('pp-status')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-black cursor-pointer transition"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {sub.status === 'trial'
                ? t(`تجربتك المجانية نشطة (${trialDaysLeft} من ${trialLabels.shortBadgeAr})`, `Free Trial Active (${trialDaysLeft}/${trialLabels.days} days left)`)
                : t(`ابدأ تجربتك (${trialLabels.shortBadgeAr}) مجانًا`, `Start ${trialLabels.days}-Day Free Trial`)}
            </button>
          </div>

          {/* Centered Currency Selector Pill */}
          <div className="flex justify-center pt-1">
            <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-full px-4 py-1.5 shadow-2xs">
              <span className="text-xs font-bold text-slate-500">{t('عرض الأسعار بـ', 'Currency:')}</span>
              <select
                aria-label="عرض الأسعار بـ"
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
                className="bg-white border border-slate-200 rounded-full px-3 py-1 text-xs font-extrabold text-slate-800 outline-none cursor-pointer"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.nameAr} ({c.code})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3 Plan Cards */}
        <div className="grid md:grid-cols-3 gap-5 pt-2">
          {plans.map((plan) => {
            const isCurrentPlan = sub.planId === plan.id && sub.status === 'active';
            const isExpanded = !!expandedPlans[plan.id];
            const featuresList = plan.featuresAr || [];
            const visibleFeatures = isExpanded ? featuresList : featuresList.slice(0, 4);
            const subtitle =
              plan.descriptionAr ||
              PLAN_SUBTITLES_AR[plan.id] ||
              t('حلول سحابية متكاملة لإدارة أعمالك', 'Complete cloud solution for your business');

            return (
              <div
                key={plan.id}
                className={`bg-white rounded-3xl p-6 border flex flex-col justify-between transition ${
                  isCurrentPlan
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-lg'
                    : plan.popular
                    ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-lg'
                    : 'border-slate-200 shadow-xs hover:shadow-md'
                }`}
              >
                <div>
                  {/* Card Badges */}
                  <div className="flex items-center justify-center gap-1.5 min-h-[24px] mb-2">
                    {isCurrentPlan && (
                      <span className="px-3 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold">
                        {t(
                          `باقتك الحالية (${sub.billingCycle === 'annual' ? 'سنوي' : 'شهري'})`,
                          `Active (${sub.billingCycle === 'annual' ? 'Annual' : 'Monthly'})`
                        )}
                      </span>
                    )}
                    {!isCurrentPlan && plan.popular && (
                      <span className="px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                        {t('الأكثر طلباً', 'Most Popular')}
                      </span>
                    )}
                  </div>

                  {/* Plan Title & Price */}
                  <div className="text-center space-y-1.5 pb-4 border-b border-slate-100">
                    <h3 className="text-base sm:text-lg font-black text-slate-900">
                      {lang === 'ar' ? plan.nameAr : plan.nameEn}{' '}
                      <span className="text-xs font-bold text-slate-400">
                        {billingAnnual ? 'Annual' : 'Monthly'}
                      </span>
                    </h3>
                    <div className="pt-1 flex items-baseline justify-center gap-1.5">
                      <span className="text-2xl sm:text-3xl font-black text-blue-600">
                        {formatPlanPrice(billingAnnual ? plan.annualUsd : plan.monthlyUsd)}
                      </span>
                      <span className="text-xs text-slate-500 font-bold">
                        / {billingAnnual ? t('سنة', 'year') : t('شهر', 'month')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">{subtitle}</p>
                    <div className="text-[11px] font-bold text-slate-400">
                      {billingAnnual
                        ? `${t('الاشتراك الشهري:', 'Monthly:')} ${formatPlanPrice(plan.monthlyUsd)}`
                        : `${t('الاشتراك السنوي:', 'Annual:')} ${formatPlanPrice(plan.annualUsd)}`}
                    </div>
                  </div>

                  {/* Core Limits + Features List */}
                  <ul className="space-y-2.5 pt-4 text-xs sm:text-sm text-slate-700 font-medium">
                    <li className="flex items-center gap-2.5 pb-1 border-b border-slate-50">
                      <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                      <span>
                        {plan.maxBranches} {t('فروع (مخازن)', 'Branches / Warehouses')}
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5 pb-1 border-b border-slate-50">
                      <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                      <span>
                        {Number(plan.maxUsers) === 0
                          ? t('عدد غير محدود مستخدمين', 'Unlimited Users')
                          : `${plan.maxUsers} ${t('مستخدمين', 'Users')}`}
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5 pb-1 border-b border-slate-50">
                      <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                      <span>
                        {plan.maxPos} {t('نقطة بيع POS', 'POS Terminals')}
                      </span>
                    </li>
                    {visibleFeatures.map((f, i) => (
                      <li key={i} className="flex items-center gap-2.5 pb-1 border-b border-slate-50">
                        <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {featuresList.length > 4 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedPlans((prev) => ({ ...prev, [plan.id]: !prev[plan.id] }))
                      }
                      className="mt-3 w-full text-center text-xs font-extrabold text-blue-600 hover:underline cursor-pointer"
                    >
                      {isExpanded
                        ? t('عرض أقل ▲', 'Show Less ▲')
                        : t(`عرض المزيد (${featuresList.length - 4}) ▼`, `Show More (${featuresList.length - 4}) ▼`)}
                    </button>
                  )}
                </div>

                <button
                  onClick={() => openCheckout(plan)}
                  className={`mt-6 w-full py-3 rounded-2xl font-extrabold text-sm transition cursor-pointer ${
                    isCurrentPlan
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
                      : plan.popular
                      ? 'gradient-brand-rtl text-white shadow-md hover:opacity-95'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isCurrentPlan
                    ? t('تجديد / تمديد الباقة الحالية', 'Renew Current Plan')
                    : t('دفع واشتراك', 'Pay & Subscribe')}
                </button>
              </div>
            );
          })}
        </div>

        {/* Custom Plan WhatsApp Banner */}
        <div className="rounded-2xl bg-gradient-to-l from-emerald-50 via-white to-blue-50 border border-emerald-200/80 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              {t('نعم، تحتاج خطة مخصصة؟', 'Need a Custom Plan?')}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              {t(
                'تحدث مع فريق المبيعات للخطط متعددة الفروع والاحتياجات الخاصة.',
                'Talk to our sales team for multi-branch and tailored enterprise solutions.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-black">
              {t('رد سريع عبر واتساب', 'Fast WhatsApp Reply')}
            </span>
            <a
              href={`https://wa.me/201124158545?text=${encodeURIComponent(
                `السلام عليكم، أحتاج خطة مخصصة لمنشأتي (${settings.businessName})`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              {t('تواصل معنا واختر الخطة المناسبة لأعمالك', 'Contact Us for Custom Plan')}
            </a>
          </div>
        </div>

        <p className="text-center text-xs font-bold text-slate-500">
          {t(
            'جميع الخطط تشمل كافة ملحقات المزامنة سواء الموبايل أو الديسكتوب مجاناً',
            'All plans include all mobile & desktop sync extensions for free'
          )}
        </p>
      </section>

      {/* 3. Active Subscription Status Section (#pp-status) */}
      <section
        id="pp-status"
        className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900">{t('الاشتراك النشط', 'Active Subscription')}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('ملخص سريع لحالة الاشتراك والإجراءات المتاحة.', 'Quick summary of subscription status & available actions.')}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-black ${
              sub.status === 'active'
                ? 'bg-emerald-100 text-emerald-700'
                : sub.status === 'trial'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-rose-100 text-rose-700'
            }`}
          >
            {sub.status === 'active'
              ? t('نشط ومفعّل', 'Active')
              : sub.status === 'trial'
              ? t('فترة تجريبية', 'Free Trial')
              : sub.status === 'suspended'
              ? t('موقوف', 'Suspended')
              : t('منتهي الصلاحية', 'Expired')}
          </span>
        </div>

        {sub.status === 'expired' || sub.status === 'suspended' ? (
          <div className="rounded-2xl bg-rose-50/70 border border-rose-200 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-black text-rose-900">
                {sub.status === 'suspended'
                  ? t('تم إيقاف الاشتراك مؤقتاً من الإدارة', 'Subscription Temporarily Suspended')
                  : t('لم يتم العثور على اشتراك نشط', 'No Active Subscription Found')}
              </h3>
              <p className="text-xs text-rose-700">
                {t(
                  'اختر باقة من الأعلى لتفعيل اشتراكك والاستمرار في استخدام كافة مميزات النظام.',
                  'Choose a plan above to activate your subscription and get started.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => scrollToSection('packages-section')}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shrink-0"
            >
              {t('اشترك الآن', 'Subscribe Now')}
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
              <div className="text-slate-500 font-bold">{t('الباقة الحالية', 'Current Plan')}</div>
              <div className="text-sm font-black text-slate-900 mt-1">{currentPlanLabel}</div>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
              <div className="text-slate-500 font-bold">{t('نظام الاشتراك', 'Billing Cycle')}</div>
              <div className="text-sm font-black text-blue-700 mt-1">{currentCycleLabel}</div>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
              <div className="text-slate-500 font-bold flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                {t('بداية / نهاية الاشتراك', 'Start / End Date')}
              </div>
              <div className="text-xs font-mono font-black text-slate-900 mt-1">
                {sub.startDate || '—'} ← {effectiveSubEnd || '—'}
              </div>
              {sub.status === 'trial' && (
                <div className="text-[11px] font-black text-amber-700 mt-0.5">
                  {t(`متبقي ${trialDaysLeft} يوم من ${trialLabels.periodNounAr}`, `${trialDaysLeft} trial days remaining (${trialLabels.days}d total)`)}
                </div>
              )}
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
              <div className="text-slate-500 font-bold">{t('حدود الباقة', 'Plan Quotas')}</div>
              <div className="text-xs font-black text-slate-800 mt-1 flex flex-wrap gap-2">
                <span>{activePlanObj?.maxBranches ?? sub.maxBranches ?? 1} فروع</span>
                <span>• {Number(activePlanObj?.maxUsers ?? sub.maxUsers ?? 1) === 0 ? 'غير محدود مستخدم' : `${activePlanObj?.maxUsers ?? sub.maxUsers ?? 1} مستخدم`}</span>
                <span>• {activePlanObj?.maxPos ?? sub.maxPos ?? 1} كاشير</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 4. Collapsible Modules | Added Services Accordion (#pp-modules) */}
      <section
        id="pp-modules"
        className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setModulesOpen((prev) => !prev)}
          className="w-full p-6 flex items-center justify-between gap-4 text-start hover:bg-slate-50/70 transition cursor-pointer"
        >
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  {t('الموديولات | الخدمات المضافة', 'Modules | Added Services')}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-black">
                  {enabledModuleDetails.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  'تشمل الموديولات المفعّلة ضمن خطتك الحالية، والإضافات المدفوعة من السوق (مستخدم إضافي، فرع إضافي، موديول...).',
                  'Includes modules active in your plan plus paid marketplace add-ons.'
                )}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${modulesOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {modulesOpen && (
          <div className="px-6 pb-6 pt-2 border-t border-slate-100 space-y-4">
            {enabledModuleDetails.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-4">
                {t('لا توجد موديولات إضافية مفعّلة حالياً.', 'No add-on modules activated yet.')}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {enabledModuleDetails.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-3.5 flex items-start justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="text-xl shrink-0">{m.icon}</span>
                      <div>
                        <div className="text-xs font-black text-slate-900">{m.nameAr}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{m.desc}</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black shrink-0">
                      {t('مفعّل', 'Active')}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {onSelectTab && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onSelectTab('apps')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-black cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  {t('استعراض كافة الإضافات في السوق', 'Browse Marketplace Add-ons')}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5. Collapsible All Subscriptions History Accordion (#pp-history) */}
      <section
        id="pp-history"
        className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setHistoryOpen((prev) => !prev)}
          className="w-full p-6 flex items-center justify-between gap-4 text-start hover:bg-slate-50/70 transition cursor-pointer"
        >
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  {t('جميع الاشتراكات', 'All Subscriptions')}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-black">
                  {(subscriptionRequests || []).length}
                </span>
                {latestApprovedReq && sub.status === 'active' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black">
                    ✓ {currentPlanLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  'سجل كامل لكل عمليات الاشتراك والدفع المرتبطة بحسابك.',
                  'Complete history of all subscription & payment transactions.'
                )}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${historyOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {historyOpen && (
          <div className="px-6 pb-6 pt-2 border-t border-slate-100">
            {(subscriptionRequests || []).length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-center text-xs font-bold text-slate-500">
                {t(
                  'لا توجد عمليات دفع أو طلبات ترقية مسجلة حتى الآن. يمكنك اختيار باقة من الأعلى لبدء الاشتراك.',
                  'No subscription payments recorded yet. Pick a plan above to start.'
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-black">
                      <th className="py-2.5 px-3">{t('الباقة', 'Plan')}</th>
                      <th className="py-2.5 px-3">{t('الدورة', 'Cycle')}</th>
                      <th className="py-2.5 px-3">{t('المبلغ', 'Amount')}</th>
                      <th className="py-2.5 px-3">{t('الوسيلة', 'Method')}</th>
                      <th className="py-2.5 px-3">{t('التاريخ', 'Date')}</th>
                      <th className="py-2.5 px-3">{t('الحالة', 'Status')}</th>
                      <th className="py-2.5 px-3">{t('الإيصال / ملاحظات', 'Receipt & Notes')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(subscriptionRequests || []).map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 font-black text-slate-900">
                          {req.approvedPlanName || req.requestedPlanName}
                          {req.status === 'approved' && (
                            <div className="text-[10px] font-bold text-emerald-700">
                              أنت الآن على باقة: {currentPlanLabel}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 font-bold text-slate-700">
                          {req.billingCycle === 'annual' ? t('اشتراك سنوي', 'Annual') : t('اشتراك شهري', 'Monthly')}
                        </td>
                        <td className="py-3 px-3 font-mono font-black text-blue-600">
                          ${req.amountUsd}
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {req.country ? `${req.country} — ` : ''}
                          {req.paymentMethod}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500">{req.date}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                              req.status === 'approved'
                                ? 'bg-emerald-600 text-white'
                                : req.status === 'rejected'
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-300 text-slate-900'
                            }`}
                          >
                            {req.status === 'approved'
                              ? t('تمت الموافقة والتفعيل', 'Approved & Active')
                              : req.status === 'rejected'
                              ? t('مرفوض', 'Rejected')
                              : t('قيد المراجعة', 'Pending Review')}
                          </span>
                          {req.status === 'rejected' && req.rejectReason && (
                            <div className="text-[10px] font-bold text-rose-600 mt-1">{req.rejectReason}</div>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            {req.receiptDataUrl && (
                              <button
                                type="button"
                                onClick={() => setReceiptPreviewModal(req.receiptDataUrl)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-black cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                {t('عرض الإيصال', 'View')}
                              </button>
                            )}
                            {req.receiptName && !req.receiptDataUrl && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                                <FileImage className="w-3 h-3" /> {req.receiptName}
                              </span>
                            )}
                            {req.paymentNote && (
                              <span className="text-[10px] text-slate-500 truncate max-w-[140px]">
                                {req.paymentNote}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 6. Video & Value Proposition Showcase ("لماذا تختار المنشآت العربية المغربي كلاود؟") */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-black">
            {t('شاهد كيف يساعدك المغربي كلاود', 'See How ELMGHRABI Helps You')}
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            {t('لماذا تختار المنشآت العربية المغربي كلاود؟', 'Why Arab Businesses Choose ELMGHRABI Cloud?')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {t(
              'اكتشف كيف يساعد المغربي كلاود المنشآت في إدارة أعمالها بسهولة وكفاءة وتحقيق نمو مستدام.',
              'Discover how ELMGHRABI empowers businesses with seamless management and sustainable growth.'
            )}
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-4 items-center">
          {/* Right 3 benefit cards */}
          <div className="lg:col-span-4 space-y-3">
            {[
              { title: 'إدارة أسهل', desc: 'متابعة أعمالك من مكان واحد' },
              { title: 'أمان وموثوقية', desc: 'بياناتك في أيدٍ أمينة' },
              { title: 'سرعة في الأداء', desc: 'إنجاز المهام بخطوات بسيطة' },
            ].map((item, i) => (
              <div
                key={i}
                className="rounded-2xl bg-slate-50/90 border border-slate-200/70 p-4 flex items-start gap-3"
              >
                <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-xs shrink-0">
                  ✓
                </span>
                <div>
                  <div className="text-xs font-black text-slate-900">{item.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Center Showcase Video Card */}
          <div className="lg:col-span-4">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-emerald-900 p-6 text-white text-center space-y-4 shadow-lg">
              <div className="w-16 h-16 rounded-full bg-white/15 border border-white/25 flex items-center justify-center mx-auto">
                <PlayCircle className="w-9 h-9 text-emerald-400" />
              </div>
              <div>
                <div className="text-sm font-black">{t('جولة تفاعلية في المغربي كلاود', 'ELMGHRABI Interactive Tour')}</div>
                <div className="text-[11px] text-blue-100 mt-1">
                  {t('نقطة البيع + المخزون + الحسابات + المتجر الإلكتروني', 'POS + Inventory + Accounting + Online Store')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVideoModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer shadow"
              >
                <PlayCircle className="w-4 h-4" />
                {t('تشغيل الفيديو التعريفي', 'Play Overview Video')}
              </button>
            </div>
          </div>

          {/* Left 3 benefit cards */}
          <div className="lg:col-span-4 space-y-3">
            {[
              { title: 'مناسب لكافة القطاعات', desc: 'حلول مرنة تنمو مع عملك' },
              { title: 'تحكم مالي كامل', desc: 'تقارير دقيقة ورؤية شاملة' },
              { title: 'دعم دائم', desc: 'فريقنا معك في كل خطوة' },
            ].map((item, i) => (
              <div
                key={i}
                className="rounded-2xl bg-slate-50/90 border border-slate-200/70 p-4 flex items-start gap-3"
              >
                <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-black text-xs shrink-0">
                  ★
                </span>
                <div>
                  <div className="text-xs font-black text-slate-900">{item.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom 3 Trust Pills */}
        <ul className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs font-black text-slate-600">
          <li className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            {t('آلاف المنشآت تثق بنا', 'Trusted by thousands of businesses')}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            {t('نمو مستدام لأعمالهم', 'Sustainable business growth')}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            {t('حلول عملية تناسب احتياجاتك', 'Practical solutions for your workflow')}
          </li>
        </ul>
      </section>

      {/* Overview Guided Tour Modal */}
      {videoModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setVideoModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                {t('كيف يضاعف المغربي كلاود كفاءة منشأتك؟', 'How ELMGHRABI Scales Your Business')}
              </h3>
              <button
                type="button"
                onClick={() => setVideoModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-slate-950 text-white p-5 space-y-3 text-xs leading-relaxed">
              <p className="text-emerald-300 font-black">خطوات البدء الفوري خلال 60 ثانية:</p>
              <ol className="space-y-2 list-decimal list-inside text-slate-200">
                <li>اختر باقتك المناسبة (شهري أو سنوي بخصم 30%) واضغط «دفع واشتراك».</li>
                <li>اختر دولتك ووسيلة الدفع المحلية وحوّل على رقم {OWNER_PAYMENT_NUMBER}.</li>
                <li>ارفع صورة الإشعار واضغط «✓ تأكيد الدفع» ليتم تفعيل حسابك فوراً عبر الإدارة.</li>
                <li>استمتع بالكاشير السريع، المتجر الإلكتروني، إدارة الفروع، وتقارير الأرباح الحية.</li>
              </ol>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setVideoModalOpen(false);
                  scrollToSection('packages-section');
                }}
                className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer"
              >
                {t('اختيار الباقة الآن', 'Choose Plan Now')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Image Preview Modal */}
      {receiptPreviewModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          onClick={() => setReceiptPreviewModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900">{t('معاينة إشعار الدفع', 'Payment Receipt')}</span>
              <button
                type="button"
                onClick={() => setReceiptPreviewModal(null)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={receiptPreviewModal}
              alt="Payment Receipt"
              className="w-full max-h-[70vh] object-contain rounded-2xl border border-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
