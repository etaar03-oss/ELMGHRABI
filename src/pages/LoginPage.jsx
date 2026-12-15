import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Globe,
  ArrowLeft,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useApp } from '../context/AppContext';

export function LoginPage({ onNavigate }) {
  const { lang, setLang, t, loginWithEmail, enterDemoMode, isFirebaseConfigured } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginWithEmail(email.trim(), password);
      onNavigate('dashboard');
    } catch (err) {
      setError(
        err?.message?.includes('invalid-credential') || err?.message?.includes('wrong-password')
          ? t('بيانات الدخول غير صحيحة، يرجى التحقق والمحاولة مرة أخرى.', 'Invalid credentials. Please try again.')
          : err?.message || t('حدث خطأ أثناء تسجيل الدخول', 'Login failed')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    onNavigate('dashboard');
  };

  return (
    <div className="min-h-screen bg-ice-radial flex flex-col">
      {/* Top Navbar (Cash Cloud style) */}
      <header className="w-full bg-white/85 backdrop-blur border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button onClick={() => onNavigate('landing')} className="cursor-pointer">
            <BrandLogo size={38} />
          </button>

          <div className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <button onClick={() => onNavigate('landing')} className="hover:text-blue-600 transition cursor-pointer">
              {t('تعرّف أكثر', 'Learn More')}
            </button>
            <button
              onClick={() => onNavigate('landing', 'pricing')}
              className="hover:text-blue-600 transition cursor-pointer"
            >
              {t('باقات الاشتراك', 'Pricing')}
            </button>
            <button
              onClick={() => onNavigate('landing', 'sectors')}
              className="hover:text-blue-600 transition cursor-pointer"
            >
              {t('القطاعات', 'Sectors')}
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              {lang === 'ar' ? 'English' : 'العربية'}
            </button>
            <button
              onClick={() => onNavigate('register')}
              className="px-4 py-2 rounded-full gradient-brand text-white text-xs sm:text-sm font-bold shadow-sm hover:opacity-95 transition cursor-pointer"
            >
              {t('جرب مجاناً', 'Try Free')}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 lg:py-12 grid lg:grid-cols-12 gap-8 items-center">
        {/* Login Card */}
        <div className="lg:col-span-5 w-full max-w-md mx-auto">
          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-6 sm:p-8">
            <div className="text-center mb-6">
              <div className="inline-flex mb-3">
                <BrandLogo size={54} showText={false} />
              </div>
              <h1 className="text-2xl font-black text-slate-900">
                {t('أهلاً بك دوماً في ELMGHRABI', 'Welcome Back to ELMGHRABI')}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {t('سجل الدخول إلى حساب منشأتك السحابي بأمان', 'Sign in securely to your cloud business account')}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('البريد الإلكتروني / اسم المستخدم', 'Email / Username')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('admin أو البريد الإلكتروني', 'admin or email')}
                    className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('كلمة السر', 'Password')}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full ps-10 pe-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute top-1/2 -translate-y-1/2 end-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{t('تذكرني', 'Remember me')}</span>
                </label>
                <span className="text-blue-600 font-semibold">
                  {isFirebaseConfigured
                    ? t('متصل بـ Firebase', 'Firebase Ready')
                    : t('وضع محلي / سحابي مرن', 'Local / Cloud Ready')}
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl gradient-brand gradient-brand-hover text-white font-extrabold text-sm shadow-lg shadow-blue-500/25 transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? t('جاري تسجيل الدخول...', 'Signing in...') : t('تسجيل الدخول', 'Sign In')}
              </button>
            </form>

            {/* Instant Demo CTA */}
            <div className="mt-4">
              <button
                type="button"
                onClick={handleDemo}
                className="w-full py-2.5 px-4 rounded-xl border-2 border-emerald-500/30 bg-emerald-50/70 hover:bg-emerald-50 text-emerald-700 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                {t('دخول تجريبي فوري ببيانات جاهزة', 'Instant Live Demo')}
              </button>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-slate-600">
              {t('لم تسجل منشأتك بعد؟', "Don't have an account?")}{' '}
              <button
                onClick={() => onNavigate('register')}
                className="text-blue-600 font-extrabold hover:underline cursor-pointer"
              >
                {t('سجل مجاناً الآن', 'Register Free')}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Right Marketing Panel (Cash Cloud style) */}
        <div className="lg:col-span-7 hidden lg:flex flex-col justify-between rounded-3xl gradient-brand p-10 text-white shadow-2xl shadow-blue-900/15 min-h-[540px] relative overflow-hidden">
          <div className="absolute -top-24 -end-24 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-24 -start-24 w-72 h-72 rounded-full bg-emerald-300/20 blur-2xl" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur text-xs font-bold mb-6">
              <ShieldCheck className="w-4 h-4 text-emerald-200" />
              {t('متوافق مع الفاتورة الإلكترونية ورموز QR', 'E-Invoicing & QR Code Compliant')}
            </div>

            <h2 className="text-4xl font-black leading-snug mb-4">
              {t('تابع حساباتك ومبيعاتك من أي مكان وفي أي وقت', 'Manage Your Finances & POS Anytime, Anywhere')}
            </h2>
            <p className="text-blue-50/90 text-base leading-relaxed max-w-xl">
              {t(
                'منصة ELMGHRABI السحابية تمنحك إدارة متكاملة لنقاط البيع، المخزون، المبيعات، المشتريات، الشيكات، والتقارير المالية الفورية على قاعدة بيانات Firebase المستقلة الخاصة بك.',
                'ELMGHRABI Cloud gives you complete control over POS, inventory, sales, purchases, checks, and real-time financial reports powered by your own dedicated Firebase database.'
              )}
            </p>

            <div className="grid grid-cols-2 gap-4 mt-8">
              {[
                { title: t('نقطة بيع سريعة (POS)', 'Fast POS Cashier'), desc: t('طباعة فواتير وباركود و QR', 'Instant receipts & QR') },
                { title: t('إدارة المخزون والفروع', 'Multi-Warehouse Stock'), desc: t('تنبيهات النواقص والجرد', 'Low-stock alerts') },
                { title: t('تقارير أرباح وضرائب', 'Profit & VAT Reports'), desc: t('تحليل لحظي للأداء المالي', 'Live financial analytics') },
                { title: t('قاعدة بيانات Firebase مستقلة', 'Dedicated Firebase DB'), desc: t('مزامنة فورية وأمان تام', 'Real-time cloud sync') },
              ].map((item, idx) => (
                <div key={idx} className="bg-white/12 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
                  <div className="font-extrabold text-sm flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
                    {item.title}
                  </div>
                  <div className="text-xs text-blue-100 mt-1">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-8 pt-6 border-t border-white/20 flex items-center justify-between text-xs font-bold text-blue-50">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-200" />
              {t('محدث باستمرار', 'Always Updated')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-200" />
              {t('يدعم نمو أعمالك', 'Scales With You')}
            </span>
            <button
              onClick={() => onNavigate('landing')}
              className="inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full transition cursor-pointer"
            >
              {t('استكشف المميزات', 'Explore Features')}
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
