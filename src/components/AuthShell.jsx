import React, { useState } from 'react';
import {
  Globe,
  HelpCircle,
  PlayCircle,
  MessageCircle,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
  Layers,
  X,
  Search,
  BookOpen,
  ArrowLeft,
  PhoneCall,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useApp } from '../context/AppContext';
import { getAppBasePath } from '../utils/cleanRoutes';

export function AuthShell({ mode = 'login', onNavigate, wideCard = false, children }) {
  const { lang, setLang, t, trialLabels } = useApp();
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [helpQuery, setHelpQuery] = useState('');

  const heroSrc = `${getAppBasePath()}login-hero.jpg`;

  const faqs = [
    {
      q: t('كيف أبدأ استخدام نظام ELMGHRABI لنشاطي؟', 'How do I start using ELMGHRABI?'),
      a: t(
        'اضغط على (جرب مجاناً) وأنشئ حساب منشأتك خلال دقيقة واحدة. يفتح الحساب فارغاً وجاهزاً لإضافة أصنافك وفواتيرك وموظفيك بشكل معزول تماماً.',
        'Click Try Free and create your business account in 1 minute. Your workspace opens clean and isolated.'
      ),
    },
    {
      q: t('هل يدعم النظام طابعات الكاشير الحرارية 80mm و 58mm؟', 'Does it support 80mm/58mm thermal printers?'),
      a: t(
        'نعم، يدعم الطباعة الحرارية المباشرة 80mm و 58mm بالإضافة لفواتير A4 الضريبية مع رمز QR والطباعة التلقائية بعد الدفع.',
        'Yes, supports 80mm & 58mm thermal receipts, A4 tax invoices with QR, and auto-print on POS.'
      ),
    },
    {
      q: t('كيف أشترك أو أرقّي الباقة؟', 'How do I subscribe or upgrade my plan?'),
      a: t(
        'من داخل النظام افتح (الاشتراك) واختر الباقة وطريقة الدفع المناسبة (فودافون كاش / إنستاباي / تحويل بنكي على رقم 01124158545) وارفع إيصال التحويل ليتم التفعيل فوراً.',
        'Open Subscription inside the app, pick your plan, pay via Wallet/InstaPay/Bank (01124158545) and upload receipt.'
      ),
    },
    {
      q: t('هل بيانات شركتي معزولة عن باقي الشركات؟', 'Is my company data isolated from other businesses?'),
      a: t(
        'نعم 100%، كل منشأة لها معرّف مستقل وقواعد حماية صارمة على Firebase Firestore بحيث لا يرى موظفو كل نشاط إلا بيانات نشاطهم فقط.',
        'Yes 100%, each business has strict database-level isolation on Firebase Firestore.'
      ),
    },
  ].filter(
    (f) =>
      !helpQuery.trim() ||
      f.q.toLowerCase().includes(helpQuery.trim().toLowerCase()) ||
      f.a.toLowerCase().includes(helpQuery.trim().toLowerCase())
  );

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip flex flex-col bg-[#eef3f9]">
      {/* Exact Cash Cloud Top Auth Header (height 68px) */}
      <header className="w-full min-h-[64px] sm:h-[68px] bg-white border-b border-slate-200/90 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-3">
          {/* RTL Start: Language Switcher + Divider + Nav Links */}
          <div className="flex items-center gap-2 sm:gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] sm:text-xs font-extrabold text-slate-700 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              <span className="sm:hidden">{lang === 'ar' ? 'EN' : 'عربي'}</span>
              <span className="hidden sm:inline">{lang === 'ar' ? 'العربية - Arabic' : 'English'}</span>
            </button>

            <span className="hidden lg:inline-block h-5 w-px bg-slate-200" />

            <nav className="hidden lg:flex items-center gap-5 text-xs font-extrabold text-slate-600">
              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="hover:text-emerald-600 transition flex items-center gap-1 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                {t('مركز المساعدة', 'Help Center')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('landing')}
                className="hover:text-emerald-600 transition cursor-pointer"
              >
                {t('تَعرَّفْ أَكثَرْ', 'Learn More')}
              </button>
              <button
                type="button"
                onClick={() => setShowStartModal(true)}
                className="hover:text-emerald-600 transition flex items-center gap-1 cursor-pointer"
              >
                <PlayCircle className="w-3.5 h-3.5 text-blue-500" />
                {t('كيف أبدأ؟', 'How to Start?')}
              </button>
              <a
                href="https://wa.me/201124158545"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-emerald-600 transition flex items-center gap-1"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                {t('الدعم الفني', 'Support')}
              </a>
            </nav>
          </div>

          {/* RTL End: Outline Blue CTA + Solid Emerald Pricing Button */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {mode === 'register' ? (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl border-2 border-blue-600 text-blue-600 hover:bg-blue-50 text-[11px] sm:text-xs font-extrabold transition cursor-pointer whitespace-nowrap"
              >
                {t('تسجيل الدخول', 'Sign In')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl border-2 border-blue-600 text-blue-600 hover:bg-blue-50 text-[11px] sm:text-xs font-extrabold transition cursor-pointer whitespace-nowrap"
              >
                {t(`جرب مجاناً (${trialLabels.shortBadgeAr})`, `Try ${trialLabels.days}d Free`)}
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('landing', 'pricing')}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#05b874] hover:bg-[#049c62] text-white text-[11px] sm:text-xs font-extrabold shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              {t('باقات الاشتراك', 'Pricing')}
            </button>
          </div>
        </div>
      </header>

      {/* Exact Cash Cloud 2-Column RTL Split Shell (42% Form Card | 58% Hero Photo Panel) */}
      <div className="flex-1 grid lg:grid-cols-12 min-h-[calc(100dvh-68px)]">
        {/* Form Side (42% / 5 cols on desktop; wider when register) */}
        <main
          className={`${
            wideCard ? 'lg:col-span-6' : 'lg:col-span-5'
          } flex flex-col items-center justify-center px-4 sm:px-6 py-10 bg-[#eef3f9]`}
        >
          <div className={`w-full ${wideCard ? 'max-w-xl' : 'max-w-[440px]'} relative mt-6`}>
            {/* Overlapping Circular Top Brand Logo (72x72) — Exact Cash Cloud Signature */}
            <div className="w-[74px] h-[74px] rounded-full bg-white shadow-lg border-4 border-[#eef3f9] flex items-center justify-center absolute -top-9 left-1/2 -translate-x-1/2 z-10">
              <BrandLogo size={46} showText={false} />
            </div>

            {/* White Rounded Auth Card */}
            <div className="bg-white rounded-3xl shadow-xl shadow-slate-300/40 border border-slate-100 pt-12 pb-7 px-6 sm:px-8">
              {children}
            </div>

            {/* Mobile Quick Links */}
            <div className="mt-5 flex flex-wrap lg:hidden items-center justify-center gap-4 text-[11px] font-bold text-slate-500">
              <button type="button" onClick={() => setShowHelpModal(true)} className="hover:text-emerald-600 cursor-pointer">
                {t('مركز المساعدة', 'Help')}
              </button>
              <button type="button" onClick={() => setShowStartModal(true)} className="hover:text-emerald-600 cursor-pointer">
                {t('كيف أبدأ؟', 'How to Start?')}
              </button>
              <a href="https://wa.me/201124158545" target="_blank" rel="noopener noreferrer" className="hover:text-emerald-600">
                {t('الدعم الفني (01124158545)', 'Support')}
              </a>
            </div>
          </div>
        </main>

        {/* Right/End Marketing Hero Panel with Bespoke Photograph (58% / 7 cols on desktop) */}
        <aside
          className={`${
            wideCard ? 'lg:col-span-6' : 'lg:col-span-7'
          } hidden lg:flex relative overflow-hidden flex-col justify-between p-8 xl:p-12 select-none`}
        >
          {/* Real Bespoke Commercial Hero Photograph */}
          <img
            src={heroSrc}
            alt="ELMGHRABI Cloud Accounting"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          {/* Clean Soft Bright Overlay for Crisp Typography Contrast */}
          <div className="absolute inset-0 bg-gradient-to-l from-white/90 via-sky-50/75 to-sky-900/15" />

          {/* Top Brand + Headlines + 2 Exact Feature Badges */}
          <div className="relative z-10 max-w-lg space-y-5 pt-2">
            <div className="inline-flex items-center gap-2.5 bg-white/90 backdrop-blur px-4 py-2 rounded-2xl shadow-sm border border-white">
              <BrandLogo size={34} />
            </div>

            <div className="space-y-2">
              <h2 className="text-3xl xl:text-4xl font-black text-slate-900 leading-snug">
                {t('تابع حساباتك من أي مكان وفي أي وقت', 'Manage Your Finances Anytime, Anywhere')}
              </h2>
              <p className="text-sm xl:text-base font-extrabold text-blue-700 tracking-wide">
                Manage Your Finances Anytime, Anywhere
              </p>
            </div>

            {/* 2 Exact Cash Cloud Feature Badges */}
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="bg-white/92 backdrop-blur rounded-2xl px-4 py-3 shadow-md border border-white flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </span>
                <div>
                  <div className="font-black text-xs text-slate-900">{t('إدارة متكاملة', 'Integrated Management')}</div>
                  <div className="text-[10px] font-bold text-slate-500">Complete & Integrated ERP</div>
                </div>
              </div>

              <div className="bg-white/92 backdrop-blur rounded-2xl px-4 py-3 shadow-md border border-white flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div>
                  <div className="font-black text-xs text-slate-900">{t('متوافق مع الفاتورة الإلكترونية', 'E-Invoice & QR Ready')}</div>
                  <div className="text-[10px] font-bold text-slate-500">Compliant with ZATCA & Tax</div>
                </div>
              </div>
            </div>
          </div>

          {/* Exact Cash Cloud Floating White 3-Item Footer Card (cc-auth-hero-footer) */}
          <div className="relative z-10 bg-white/95 backdrop-blur-md rounded-2xl p-4 xl:p-5 shadow-xl border border-white grid grid-cols-3 gap-4 mt-8">
            <div className="flex items-start gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <div className="font-black text-xs text-slate-900">{t('محدث باستمرار', 'Always Updated')}</div>
                <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
                  {t('تحديثات وميزات جديدة', 'Continuous new features')}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </span>
              <div>
                <div className="font-black text-xs text-slate-900">{t('يدعم نمو أعمالك', 'Scales With You')}</div>
                <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
                  {t('حلول تتناسب مع احتياجاتك', 'Tailored for your growth')}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <div>
                <div className="font-black text-xs text-slate-900">{t('سهل الاستخدام', 'Easy to Use')}</div>
                <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
                  {t('واجهة بسيطة ومرنة', 'Simple & flexible UI')}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* REAL HELP CENTER MODAL (مركز المساعدة) */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl text-xs max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-600" />
                {t('مركز المساعدة — ELMGHRABI', 'ELMGHRABI Help Center')}
              </h3>
              <button type="button" onClick={() => setShowHelpModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={helpQuery}
                onChange={(e) => setHelpQuery(e.target.value)}
                placeholder={t('ابحث في الأسئلة الشائعة...', 'Search FAQs...')}
                className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:border-emerald-500"
              />
            </div>
            <div className="space-y-2.5">
              {faqs.map((f, i) => (
                <div key={i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <div className="font-black text-slate-900">{f.q}</div>
                  <p className="text-slate-600 leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-slate-500 font-bold">{t('تحتاج مساعدة فورية؟', 'Need live support?')}</span>
              <a
                href="https://wa.me/201124158545"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center gap-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                واتساب: 01124158545
              </a>
            </div>
          </div>
        </div>
      )}

      {/* REAL HOW TO START MODAL (كيف أبدأ؟) */}
      {showStartModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-blue-600" />
                {t('كيف تبدأ مع ELMGHRABI في 4 خطوات؟', 'How to Start in 4 Steps')}
              </h3>
              <button type="button" onClick={() => setShowStartModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5">
              {[
                { step: '1', title: t('أنشئ حساب منشأتك مجاناً', 'Create Your Free Business Account'), desc: t('سجل اسم المشروع والعملة ليفتح لك نظام فارغ ومعزول تماماً.', 'Register your business name & currency for a clean isolated workspace.') },
                { step: '2', title: t('أضف أصنافك ومخازنك', 'Add Products & Warehouses'), desc: t('أدخل الأصناف أو استوردها من Excel مع الباركود وأسعار البيع والشراء.', 'Add products or import from Excel with barcodes and prices.') },
                { step: '3', title: t('ابدأ البيع من الكاشير والفواتير', 'Start Selling via POS & Invoices'), desc: t('أصدر فواتير حرارية 80mm / 58mm أو A4 مع متابعة الأرباح والمخزون لحظياً.', 'Print 80mm/58mm thermal or A4 receipts with live inventory sync.') },
                { step: '4', title: t('أضف موظفيك بصلاحيات محددة', 'Invite Staff with Roles'), desc: t('أنشئ حسابات لموظفيك من قسم الإدارة ليطّلع كل موظف على صلاحياته فقط.', 'Create staff accounts scoped strictly to your business.') },
              ].map((s) => (
                <div key={s.step} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full gradient-brand text-white font-black flex items-center justify-center shrink-0">
                    {s.step}
                  </span>
                  <div>
                    <div className="font-black text-slate-900">{s.title}</div>
                    <div className="text-slate-500 mt-0.5">{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowStartModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">
                {t('إغلاق', 'Close')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowStartModal(false);
                  onNavigate('register');
                }}
                className="px-5 py-2 rounded-xl gradient-brand text-white font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                {t('ابدأ الآن مجاناً', 'Start Free Now')}
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
