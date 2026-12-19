import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Zap,
  BarChart3,
  Store,
  ChevronDown,
  Globe,
  Layers,
  Clock,
  Headphones,
  Share2,
  Copy,
  Check,
  MessageCircle,
  Wrench,
  CalendarCheck2,
  Users,
  Printer,
  Sparkles,
  ArrowLeft,
  Smartphone,
  QrCode,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { SmartAiAssistant } from '../components/SmartAiAssistant';
import { CURRENCIES, SECTORS_DATA, FAQ_ITEMS } from '../data/seedData';
import { useApp } from '../context/AppContext';
import { buildCleanPromoUrl, buildCleanDownloadUrl, getAppBasePath } from '../utils/cleanRoutes';

export function LandingPage({ onNavigate, isLoggedIn = false }) {
  const { lang, setLang, t, plans, showToast, isSuperAdmin, trialLabels } = useApp();
  const [sectorCat, setSectorCat] = useState('all');
  const [billingAnnual, setBillingAnnual] = useState(true);
  const [pricingCurrency, setPricingCurrency] = useState('EGP');
  const [openFaq, setOpenFaq] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPost, setCopiedPost] = useState(false);

  const activeCurrency = CURRENCIES.find((c) => c.code === pricingCurrency) || CURRENCIES[0];
  const promoUrl = buildCleanPromoUrl();
  const heroPhotoSrc = `${getAppBasePath()}login-hero.jpg`;

  const socialAdCopy =
    `✨ ودّع الفوضى الورقية والحسابات المعقدة... وانطلق بمشروعك نحو الاحترافية السحابية مع:\n` +
    `🌟 نظام المغــــــربي كلاود (ELMGHRABI Cloud) 🌟\n` +
    `منصة واحدة متكاملة تعمل بسلاسة من الموبايل والكمبيوتر لإدارة تجارتك وأعمالك في أي وقت ومن أي مكان!\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `📌 أبرز أقسام وأنظمة التطبيق:\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🛒 الكاشير ونقاط البيع السريعة (POS) + الفاتورة الإلكترونية (QR)\n` +
    `🛍️ المتجر الإلكتروني المتزامن لحظياً مع المخزون والأسعار\n` +
    `📦 إدارة المخزون والأصناف والفروع المتعددة والجرد المخزني\n` +
    `📅 إدارة الأقساط وسداد الديون + الشيكات والسندات والحسابات\n` +
    `🏦 الخزينة وتوريدات وتصفية الموظفين + قائمة الربح والخسارة الدقيقة\n` +
    `👥 شؤون الموظفين والرواتب والحضور (HR) + الصلاحيات والأدوار\n` +
    `🏘️ نظام إدارة العقارات والاستثمار العقاري (وحدات، بيع، إيجار، عمولات)\n` +
    `☀️ منظومة الطاقة الشمسية (حاسبة الأحمال، التركيبات، الصيانة، العائد)\n` +
    `🏨 السياحة والفنادق (HMS) + الحجوزات والطاولات والمنيو الإلكتروني\n` +
    `⚙️ التصنيع وخطوط الإنتاج (BOM) + الصيانة والورش + الأصول + المشاريع + الجيم + CRM\n\n` +
    `🎁 ${trialLabels.socialPostLineAr}\n` +
    `🚀 لا تؤجل نجاحك — ابدأ تجربتك المجانية وسجّل منشأتك في دقيقتين من هنا:\n` +
    `👇 ${promoUrl}\n\n` +
    `📞 للاستفسار والتواصل المباشر عبر واتساب: 01124158545\n` +
    `#المغربي_كلاود #ELMGHRABI #برنامج_كاشير #محاسبة_سحابية #إدارة_المبيعات #العقارات #الطاقة_الشمسية #التجارة_الإلكترونية`;

  const filteredSectors =
    sectorCat === 'all' ? SECTORS_DATA : SECTORS_DATA.filter((s) => s.cat === sectorCat);

  const formatPlanPrice = (usd) => {
    const converted = Math.round(Number(usd || 0) * activeCurrency.rateFromUsd);
    return `${converted.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')} ${activeCurrency.symbol}`;
  };

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(promoUrl);
    setCopiedLink(true);
    showToast?.(t('تم نسخ رابط الصفحة الترويجية بنجاح!', 'Promotional link copied!'));
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyAdText = () => {
    navigator.clipboard?.writeText(socialAdCopy);
    setCopiedPost(true);
    showToast?.(t('تم نسخ نص الإعلان الترويجي الجاهز للسوشيال ميديا!', 'Social ad text copied!'));
    setTimeout(() => setCopiedPost(false), 2500);
  };

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-ice-radial text-slate-900" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Launch Promo Top Ribbon */}
      <div className="gradient-brand-rtl text-white text-center py-2 px-3 sm:px-4 text-xs font-extrabold flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          {t(trialLabels.ribbonAr, trialLabels.ribbonEn)}
        </span>
        <button
          onClick={() => onNavigate(isLoggedIn ? 'dashboard' : 'register')}
          className="px-3 py-1 rounded-full bg-white text-blue-700 font-black text-[11px] hover:bg-amber-50 cursor-pointer shadow-xs"
        >
          {isLoggedIn ? t('فتح لوحة التحكم', 'Open Dashboard') : t('ابدأ مجاناً الآن', 'Start Free Now')}
        </button>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80 shadow-2xs pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 min-h-14 sm:min-h-16 py-2 flex items-center justify-between gap-1.5 sm:gap-3">
          <div className="shrink-0 origin-start scale-90 sm:scale-100">
            <BrandLogo size={34} />
          </div>
          <nav className="hidden lg:flex items-center gap-6 text-sm font-bold text-slate-600">
            <a href="#features" className="hover:text-blue-600 transition">{t('المميزات', 'Features')}</a>
            <a href="#modules" className="hover:text-blue-600 transition">{t('الأنظمة والحلول', 'Modules')}</a>
            <a href="#sectors" className="hover:text-blue-600 transition">{t('القطاعات', 'Sectors')}</a>
            <a href="#pricing" className="hover:text-blue-600 transition">{t('الباقات والأسعار', 'Pricing')}</a>
            <a href={buildCleanDownloadUrl()} className="hover:text-blue-600 transition">{t('تحميل التطبيق', 'Download App')}</a>
            {isSuperAdmin && (
              <a href="#share-kit" className="hover:text-emerald-600 transition">{t('نشر ومشاركة', 'Share Kit')}</a>
            )}
          </nav>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full border border-slate-200 bg-white text-[11px] sm:text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              <Globe className="hidden sm:inline w-3.5 h-3.5 text-blue-600" />
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            {isLoggedIn ? (
              <button
                onClick={() => onNavigate('dashboard')}
                className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full gradient-brand text-white text-[11px] sm:text-sm font-bold shadow-sm hover:opacity-95 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('لوحة التحكم', 'Dashboard')}
              </button>
            ) : (
              <>
                <button
                  onClick={() => onNavigate('login')}
                  className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-slate-200 bg-white text-[11px] sm:text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  {t('دخول', 'Sign In')}
                </button>
                <button
                  onClick={() => onNavigate('register')}
                  className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full gradient-brand text-white text-[11px] sm:text-sm font-bold shadow-sm hover:opacity-95 cursor-pointer whitespace-nowrap"
                >
                  <span className="sm:hidden">{t('جرب مجاناً', 'Free Trial')}</span>
                  <span className="hidden sm:inline">{t(trialLabels.headerBtnAr, trialLabels.headerBtnEn)}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Split Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5 text-center lg:text-start">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
              <ShieldCheck className="w-4 h-4" />
              {t('منصة المغــــــربي كلاود السحابية — نظام المحاسبة والكاشير المتكامل', 'ELMGHRABI Cloud ERP, POS & Store Platform')}
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 leading-tight">
              {t('نظام ', '')}
              <span className="bg-gradient-to-l from-blue-600 to-emerald-500 bg-clip-text text-transparent">
                المغــــــربي كلاود
              </span>{' '}
              {t('لإدارة مشروعك من أي مكان', 'to Run Your Entire Business')}
            </h1>
            <p className="text-base sm:text-xl font-extrabold text-blue-600">
              {t('كاشير • مخزون وفروع • متجر إلكتروني • أقساط • صيانة • موظفين — في مكان واحد!', 'POS • Inventory • E-Commerce • Installments • Repair • HR — All in One!')}
            </p>
            <p className="text-slate-600 max-w-2xl mx-auto lg:mx-0 text-sm sm:text-base leading-relaxed">
              {t(trialLabels.heroDescAr, trialLabels.heroDescEn)}
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
              <button
                onClick={() => onNavigate(isLoggedIn ? 'dashboard' : 'register')}
                className="px-7 py-3.5 rounded-2xl gradient-brand text-white font-black text-sm sm:text-base shadow-xl shadow-blue-500/25 hover:opacity-95 transition flex items-center gap-2 cursor-pointer"
              >
                <Zap className="w-5 h-5" />
                {isLoggedIn ? t('الانتقال للوحة التحكم', 'Open Dashboard') : t(trialLabels.heroBtnAr, trialLabels.heroBtnEn)}
              </button>
              <a
                href={`https://wa.me/201124158545?text=${encodeURIComponent('مرحباً، شاهدت الصفحة الترويجية لتطبيق المغربي كلاود وأريد الاستفسار والاشتراك.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm sm:text-base shadow-md transition inline-flex items-center gap-2"
              >
                <MessageCircle className="w-5 h-5" />
                {t('تواصل واتساب (01124158545)', 'WhatsApp Sales')}
              </a>
            </div>

            {/* Social Proof Metrics */}
            <div className="grid grid-cols-3 gap-3 pt-3 max-w-lg mx-auto lg:mx-0">
              <div className="bg-white/90 rounded-2xl p-3 border border-slate-200/80 shadow-xs text-center">
                <div className="text-xl sm:text-2xl font-black text-blue-600">{t(trialLabels.shortBadgeAr, `${trialLabels.days}d`)}</div>
                <div className="text-[11px] font-bold text-slate-500">{t('تجربة مجانية كاملة', 'Free Full Trial')}</div>
              </div>
              <div className="bg-white/90 rounded-2xl p-3 border border-slate-200/80 shadow-xs text-center">
                <div className="text-xl sm:text-2xl font-black text-emerald-600">+20</div>
                <div className="text-[11px] font-bold text-slate-500">{t('قطاع ونشاط تجاري', 'Business Sectors')}</div>
              </div>
              <div className="bg-white/90 rounded-2xl p-3 border border-slate-200/80 shadow-xs text-center">
                <div className="text-xl sm:text-2xl font-black text-indigo-600">100%</div>
                <div className="text-[11px] font-bold text-slate-500">{t('سحابي وآمن بالبيانات', 'Cloud & Isolated')}</div>
              </div>
            </div>
          </div>

          {/* Hero Visual Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-900">
              <img
                src={heroPhotoSrc}
                alt="ELMGHRABI Cloud POS & ERP"
                className="w-full h-72 sm:h-96 object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/30 to-transparent flex flex-col justify-end p-5 text-white space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/90 text-white text-[11px] font-black w-fit">
                  <Smartphone className="w-3.5 h-3.5" />
                  {t('يعمل من الجوال والكمبيوتر والتابلت', 'Works on Mobile, Tablet & PC')}
                </div>
                <div className="font-black text-lg">
                  {t('كل ما يحتاجه نشاطك في لوحة تحكم ذكية واحدة', 'Everything Your Business Needs in One Smart Dashboard')}
                </div>
                <div className="text-xs text-slate-200 flex flex-wrap gap-2">
                  <span>✓ فواتير باركود</span>
                  <span>✓ متجر إلكتروني</span>
                  <span>✓ تقارير ربحية لحظية</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Core Value Props */}
        <div id="features" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-14 text-start">
          {[
            {
              icon: Store,
              title: t('نقطة بيع سريعة (POS)', 'Fast POS & Cashier'),
              desc: t('واجهة كاشير ذكية مع باركود، خصومات، ضريبة، وطباعة حرارية وفواتير QR.', 'Smart cashier with barcode, discounts, VAT & thermal QR receipts.'),
              color: 'text-blue-600 bg-blue-50',
            },
            {
              icon: Layers,
              title: t('مخزون وفروع مترابطة', 'Inventory & Multi-Branch'),
              desc: t('خصم تلقائي عند البيع، نقل مخزني بين الفروع، وجرد وتنبيهات النواقص.', 'Auto stock deduction, branch transfers & low-stock alerts.'),
              color: 'text-emerald-600 bg-emerald-50',
            },
            {
              icon: BarChart3,
              title: t('محاسبة وتقارير لحظية', 'Accounting & Live Reports'),
              desc: t('قائمة الدخل، ميزان المراجعة، المركز المالي، الشيكات، والتصدير لإكسل.', 'P&L, Trial Balance, Balance Sheet, Checks & Excel export.'),
              color: 'text-indigo-600 bg-indigo-50',
            },
            {
              icon: Headphones,
              title: t('عزل كامل ودعم مباشر', 'Isolated Cloud & Support'),
              desc: t('بيانات كل شركة معزولة 100% على Firebase مع دعم فني مباشر عبر واتساب.', '100% tenant data isolation on Firebase with direct WhatsApp support.'),
              color: 'text-teal-600 bg-teal-50',
            },
          ].map((f, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 ${f.color}`}>
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-slate-900 mb-1.5">{f.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Complete Modules Highlight Section (Social Ad Showcase) */}
      <section id="modules" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center max-w-2xl mx-auto">
            <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-black">
              {t('أنظمة متكاملة جاهزة للتشغيل', 'All-in-One Ready Modules')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              {t('لماذا يختار أصحاب الأعمال المغــــــربي كلاود؟', 'Why Businesses Choose ELMGHRABI Cloud')}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              { icon: Store, title: 'متجر إلكتروني مجاني باسمك', desc: 'رابط متجر نظيف باسم مشروعك + استقبال الطلبات ورسائل العملاء وتتبع الحالة لحظياً.' },
              { icon: Wrench, title: 'قسم الصيانة والورش', desc: 'استلام الأجهزة، السيريال نمبر، قطع الغيار، حالة الصيانة، وطباعة بيان الصيانة بالفاتورة.' },
              { icon: CalendarCheck2, title: 'الحجوزات والسياحة والفنادق', desc: 'إدارة المواعيد، القاعات، الغرف والأجنحة، وتقويم الحجوزات والتحويل الفوري لفاتورة.' },
              { icon: Users, title: 'الموارد البشرية والرواتب', desc: 'حضور وانصراف، رواتب، سلف، خصومات، حوافز، وتقارير شاملة للموظفين.' },
              { icon: QrCode, title: 'باركود كشف حساب العميل', desc: 'مشاركة رابط/باركود الفاتورة على واتساب ليتابع العميل مدفوعاته والأقساط المتبقية.' },
              { icon: Printer, title: 'طابعات وفروع متعددة', desc: 'دعم الطابعات الحرارية 80mm و58mm وطابعات المطبخ والشبكة مع تعدد الفروع.' },
              { icon: Layers, title: 'الأقساط والشيكات والشركاء', desc: 'جدولة أقساط شهرية تلقائية، متابعة الشيكات، وتوزيع أرباح وحصص الشركاء.' },
              { icon: Zap, title: 'استيراد وتصدير Excel', desc: 'تصدير واستيراد احترافي للأصناف والعملاء والمبيعات والمخزون بضغطة زر.' },
            ].map((item, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 space-y-2 hover:border-blue-300 transition">
                <div className="w-9 h-9 rounded-xl gradient-brand-rtl text-white flex items-center justify-center">
                  <item.icon className="w-4 h-4" />
                </div>
                <div className="font-black text-sm text-slate-900">{item.title}</div>
                <p className="text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Sectors Section */}
      <section id="sectors" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black text-slate-900">
            {t('حلول محاسبية مصممة لكل القطاعات', 'Tailored Accounting for Every Sector')}
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            {t('اختر قطاعك لتتعرف على الأنشطة المدعومة في ELMGHRABI', 'Filter supported business industries')}
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-5">
            {[
              { id: 'all', label: t('الكل', 'All') },
              { id: 'commercial', label: t('التجارية', 'Commercial') },
              { id: 'hospitality', label: t('السياحية والمطاعم', 'Hospitality') },
              { id: 'services', label: t('الخدمية', 'Services') },
              { id: 'industrial', label: t('الصناعية', 'Industrial') },
              { id: 'projects', label: t('المشاريع والمقاولات', 'Projects') },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSectorCat(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                  sectorCat === tab.id
                    ? 'gradient-brand text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredSectors.map((sec, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center gap-3 hover:border-blue-300 transition"
            >
              <span className="text-2xl">{sec.icon}</span>
              <span className="text-xs sm:text-sm font-bold text-slate-800">{sec.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Section (Synced Live with Super Admin Plans) */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black text-slate-900">
            {t('باقات اشتراك مرنة تناسب حجم عملك', 'Flexible Pricing Plans')}
          </h2>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
            <div className="inline-flex bg-white p-1 rounded-full border border-slate-200 shadow-sm">
              <button
                onClick={() => setBillingAnnual(false)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  !billingAnnual ? 'gradient-brand text-white' : 'text-slate-600'
                }`}
              >
                {t('شهري', 'Monthly')}
              </button>
              <button
                onClick={() => setBillingAnnual(true)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  billingAnnual ? 'gradient-brand text-white' : 'text-slate-600'
                }`}
              >
                {t('سنوي (وفّر 30%)', 'Annual (Save 30%)')}
              </button>
            </div>

            <select
              value={pricingCurrency}
              onChange={(e) => setPricingCurrency(e.target.value)}
              className="px-4 py-2 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.nameAr} ({c.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {(plans || []).map((plan) => (
            <div
              key={plan.id}
              className={`rounded-3xl p-6 bg-white border transition flex flex-col justify-between ${
                plan.popular
                  ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-xl shadow-blue-500/10'
                  : 'border-slate-200 shadow-sm'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xl font-black text-slate-900">
                    {lang === 'ar' ? plan.nameAr : plan.nameEn}
                  </h3>
                  {plan.popular && (
                    <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                      {t('الأكثر طلباً', 'Most Popular')}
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
                  <div className="text-[11px] font-bold text-slate-400 mt-1">
                    {billingAnnual
                      ? `${t('الاشتراك الشهري:', 'Monthly:')} ${formatPlanPrice(plan.monthlyUsd)}`
                      : `${t('الاشتراك السنوي:', 'Annual:')} ${formatPlanPrice(plan.annualUsd)}`}
                  </div>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-600 mt-5">
                  {(plan.featuresAr || []).map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => onNavigate('register')}
                className={`mt-6 w-full py-3 rounded-xl font-extrabold text-sm transition cursor-pointer ${
                  plan.popular
                    ? 'gradient-brand text-white shadow-md'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {t(trialLabels.planBtnAr, trialLabels.planBtnEn)}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Ready-to-Publish Social Media Marketing Kit (Visible to Super Admin Owner Only) */}
      {isSuperAdmin && (
      <section id="share-kit" className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-3xl bg-gradient-to-l from-slate-900 via-blue-950 to-emerald-950 p-6 sm:p-8 text-white shadow-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black mb-2">
                <Share2 className="w-3.5 h-3.5" />
                {t('جاهز للنشر على مواقع التواصل الاجتماعي', 'Ready for Social Media Sharing')}
              </span>
              <h2 className="text-xl sm:text-2xl font-black">
                {t('انشر الصفحة الترويجية لتطبيق المغــــــربي كلاود بضغطة زر', 'Share ELMGHRABI Promotional Page in One Click')}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {t('انسخ الرابط المباشر أو نص البوست الجاهز وانشره على فيسبوك، واتساب، إنستغرام، تيك توك، تيليجرام ومنصة X.', 'Copy the clean promo URL or pre-written ad text and post directly to Facebook, WhatsApp, Instagram, TikTok, Telegram & X.')}
              </p>
            </div>
          </div>

          {/* Clean Promo URL Copy Box */}
          <div className="bg-white/10 backdrop-blur rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 border border-white/15">
            <span className="font-mono text-xs sm:text-sm text-emerald-300 truncate" dir="ltr">
              {promoUrl}
            </span>
            <button
              onClick={handleCopyUrl}
              className="px-4 py-2 rounded-xl bg-white text-blue-700 font-black text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? t('تم النسخ ✓', 'Copied ✓') : t('نسخ الرابط الترويجي', 'Copy Promo Link')}
            </button>
          </div>

          {/* Formatted Social Post Live Preview */}
          <div className="bg-slate-950/55 border border-white/15 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-black text-amber-300">
              <span>{t('معاينة تنسيق البوست قبل النشر على مواقع التواصل:', 'Social Post Format Preview:')}</span>
              <span>{t('مُنسق وجاهز للنسخ', 'Formatted & Ready')}</span>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-100 leading-relaxed max-h-52 overflow-y-auto pe-1">
              {socialAdCopy}
            </pre>
          </div>

          {/* Direct Social Share Buttons */}
          <div className="flex flex-wrap gap-2.5 text-xs">
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(promoUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#1877F2] hover:opacity-95 text-white font-extrabold inline-flex items-center gap-1.5"
            >
              📘 مشاركة على فيسبوك
            </a>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(socialAdCopy)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:opacity-95 text-slate-950 font-black inline-flex items-center gap-1.5"
            >
              💬 نشر عبر واتساب
            </a>
            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(promoUrl)}&text=${encodeURIComponent(trialLabels.telegramTextAr)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#229ED9] hover:opacity-95 text-white font-extrabold inline-flex items-center gap-1.5"
            >
              ✈️ نشر على تيليجرام
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(trialLabels.twitterTextAr)}&url=${encodeURIComponent(promoUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-black hover:bg-slate-800 text-white font-extrabold inline-flex items-center gap-1.5 border border-white/20"
            >
              𝕏 نشر على منصة X
            </a>
            <button
              onClick={handleCopyAdText}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedPost ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedPost ? 'تم نسخ نص الإعلان ✓' : 'نسخ نص بوست السوشيال ميديا جاهز'}
            </button>
          </div>
        </div>
      </section>
      )}

      {/* FAQ Accordion */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-3xl font-black text-center text-slate-900 mb-8">
          {t('لديك بعض الأسئلة؟', 'Frequently Asked Questions')}
        </h2>
        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="w-full px-5 py-4 flex items-center justify-between text-start font-extrabold text-sm text-slate-800 cursor-pointer"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    openFaq === idx ? 'rotate-180 text-blue-600' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo size={38} light />
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {t('جميع الحقوق محفوظة © ELMGHRABI — المغربي كلاود 2026', 'All rights reserved © ELMGHRABI Cloud 2026')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://wa.me/201124158545"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              01124158545
            </a>
            <button
              onClick={() => onNavigate(isLoggedIn ? 'dashboard' : 'login')}
              className="px-4 py-2 rounded-full gradient-brand text-white text-xs font-bold cursor-pointer"
            >
              {isLoggedIn ? t('لوحة التحكم', 'Open Dashboard') : t('دخول النظام', 'Open App')}
            </button>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Direct Sales Button */}
      <a
        href={`https://wa.me/201124158545?text=${encodeURIComponent('مرحباً، أرغب في تجربة والاشتراك في نظام المغربي كلاود!')}`}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 start-5 z-40 px-4 py-3 rounded-full bg-[#25D366] hover:scale-105 text-slate-950 font-black text-xs shadow-2xl inline-flex items-center gap-2 transition"
      >
        <MessageCircle className="w-4 h-4" />
        <span className="hidden sm:inline">{t('تواصل واتساب مباشر', 'WhatsApp Us')}</span>
      </a>

      {/* Floating AI Smart Reply & Inquiries Assistant */}
      <SmartAiAssistant
        mode="website"
        lang={lang}
        plans={plans}
        trialLabels={trialLabels}
        activeCurrency={activeCurrency}
        onNavigate={onNavigate}
      />
    </div>
  );
}
