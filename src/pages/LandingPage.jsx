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
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CURRENCIES, SECTORS_DATA, FAQ_ITEMS } from '../data/seedData';
import { useApp } from '../context/AppContext';

export function LandingPage({ onNavigate }) {
  const { lang, setLang, t, plans } = useApp();
  const [sectorCat, setSectorCat] = useState('all');
  const [billingAnnual, setBillingAnnual] = useState(true);
  const [pricingCurrency, setPricingCurrency] = useState('EGP');
  const [openFaq, setOpenFaq] = useState(0);

  const activeCurrency = CURRENCIES.find((c) => c.code === pricingCurrency) || CURRENCIES[0];

  const filteredSectors =
    sectorCat === 'all' ? SECTORS_DATA : SECTORS_DATA.filter((s) => s.cat === sectorCat);

  const formatPlanPrice = (usd) => {
    const converted = Math.round(usd * activeCurrency.rateFromUsd);
    return `${converted.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')} ${activeCurrency.symbol}`;
  };

  return (
    <div className="min-h-screen bg-ice-radial text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <BrandLogo size={38} />
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-slate-600">
            <a href="#features" className="hover:text-blue-600 transition">{t('المميزات', 'Features')}</a>
            <a href="#sectors" className="hover:text-blue-600 transition">{t('القطاعات', 'Sectors')}</a>
            <a href="#pricing" className="hover:text-blue-600 transition">{t('الباقات والأسعار', 'Pricing')}</a>
            <a href="#faq" className="hover:text-blue-600 transition">{t('الأسئلة الشائعة', 'FAQ')}</a>
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            <button
              onClick={() => onNavigate('login')}
              className="px-4 py-2 rounded-full border border-slate-200 bg-white text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t('تسجيل الدخول', 'Sign In')}
            </button>
            <button
              onClick={() => onNavigate('register')}
              className="px-4 py-2 rounded-full gradient-brand text-white text-xs sm:text-sm font-bold shadow-sm hover:opacity-95 cursor-pointer"
            >
              {t('سجل مجاناً', 'Start Free')}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold mb-5">
          <ShieldCheck className="w-4 h-4" />
          {t('منصة ELMGHRABI المحاسبية السحابية — بإصدارك الخاص والمستقل', 'ELMGHRABI Cloud ERP & POS Platform')}
        </div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 leading-tight max-w-4xl mx-auto">
          {t('نظام ', '')}
          <span className="bg-gradient-to-l from-blue-600 to-emerald-500 bg-clip-text text-transparent">
            ELMGHRABI
          </span>{' '}
          {t('المحاسبي والإداري', 'Cloud Accounting & POS')}
        </h1>
        <p className="text-xl sm:text-2xl font-extrabold text-blue-600 mt-3">
          {t('هتفهمه من أول نظرة — تحكم كامل بمشروعك من أي مكان', 'Intuitive from the First Glance')}
        </p>
        <p className="text-slate-600 max-w-2xl mx-auto mt-4 text-sm sm:text-base leading-relaxed">
          {t(
            'أدر نقاط البيع والكاشير، المخزون والفروع، المبيعات والمشتريات، الشيكات والمصروفات، والفاتورة الإلكترونية بضغطة زر — مع قاعدة بيانات Firebase الخاصة بك.',
            'Manage POS, inventory, branches, sales, purchases, checks, expenses, and QR e-invoicing effortlessly with your dedicated Firebase database.'
          )}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('register')}
            className="px-7 py-3.5 rounded-2xl gradient-brand text-white font-extrabold text-sm sm:text-base shadow-xl shadow-blue-500/25 hover:opacity-95 transition flex items-center gap-2 cursor-pointer"
          >
            <Zap className="w-5 h-5" />
            {t('أنشئ حساب منشأتك مجاناً', 'Create Business Account Free')}
          </button>
          <button
            onClick={() => onNavigate('login')}
            className="px-7 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-800 font-extrabold text-sm sm:text-base shadow-sm hover:border-blue-400 transition cursor-pointer"
          >
            {t('تسجيل الدخول لحسابك', 'Sign In to Your Account')}
          </button>
        </div>

        {/* Value Props */}
        <div id="features" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-14 text-start">
          {[
            {
              icon: Store,
              title: t('نقطة بيع سريعة (POS)', 'Fast POS & Cashier'),
              desc: t('واجهة كاشير ذكية مع باركود، خصومات، ضريبة قيمة مضافة، وطباعة فواتير بـ QR.', 'Smart cashier with barcode, discounts, VAT, and QR receipts.'),
              color: 'text-blue-600 bg-blue-50',
            },
            {
              icon: Layers,
              title: t('مخزون وفروع مترابطة', 'Inventory & Warehouses'),
              desc: t('خصم تلقائي عند البيع، زيادة عند الشراء، وتنبيهات فورية للنواقص.', 'Auto stock deduction on sales, increment on purchases, low-stock alerts.'),
              color: 'text-emerald-600 bg-emerald-50',
            },
            {
              icon: BarChart3,
              title: t('تقارير مالية لحظية', 'Live Financial Reports'),
              desc: t('أرباح وخسائر، إقرار ضريبي، تقييم مخزون، وتصدير CSV وطباعة فورية.', 'Profit & Loss, VAT reports, inventory valuation, and CSV export.'),
              color: 'text-indigo-600 bg-indigo-50',
            },
            {
              icon: Headphones,
              title: t('سحابي وآمن 100%', '100% Cloud & Secure'),
              desc: t('مرتبط بقاعدة بيانات Firebase الخاصة بك وحدك مع عزل كامل لبياناتك.', 'Connected to your own isolated Firebase database with full security.'),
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

      {/* Interactive Sectors Section */}
      <section id="sectors" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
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

      {/* Pricing Section (Cash Cloud style with currency + annual toggle) */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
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
                  {plan.featuresAr.map((feat, idx) => (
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
                {t('سجل واشترك الآن', 'Get Started')}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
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
          <button
            onClick={() => onNavigate('login')}
            className="px-4 py-2 rounded-full gradient-brand text-white text-xs font-bold cursor-pointer"
          >
            {t('دخول النظام', 'Open App')}
          </button>
        </div>
      </footer>
    </div>
  );
}
