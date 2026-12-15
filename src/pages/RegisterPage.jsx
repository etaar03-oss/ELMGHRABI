import React, { useState } from 'react';
import { Building2, User, Mail, Phone, Lock, Globe, ArrowRight } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';

export function RegisterPage({ onNavigate }) {
  const { t, registerBusiness } = useApp();
  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    country: 'مصر',
    currency: 'EGP',
    phone: '',
    password: '',
    confirmPassword: '',
    captchaAnswer: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError(t('كلمة السر يجب أن تكون 6 أحرف على الأقل', 'Password must be at least 6 characters'));
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError(t('كلمتا السر غير متطابقتين', 'Passwords do not match'));
      return;
    }
    if (form.captchaAnswer.trim() !== '11') {
      setError(t('يرجى حل التحقق الحسابي بشكل صحيح (4 + 7 = 11)', 'Please solve 4 + 7 = 11'));
      return;
    }

    setLoading(true);
    try {
      await registerBusiness(form);
      onNavigate('dashboard');
    } catch (err) {
      setError(err?.message || t('حدث خطأ أثناء إنشاء الحساب', 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ice-radial flex flex-col">
      <header className="bg-white/85 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button onClick={() => onNavigate('landing')} className="cursor-pointer">
            <BrandLogo size={36} />
          </button>
          <button
            onClick={() => onNavigate('login')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-blue-600 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            {t('العودة لتسجيل الدخول', 'Back to Login')}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8">
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-6 sm:p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-black text-slate-900">
              {t('أنشئ حساب منشأتك في ELMGHRABI مجاناً', 'Create Your ELMGHRABI Business Account')}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {t('ابدأ إدارة مبيعاتك ومخزونك وفواتيرك خلال ثوانٍ', 'Start managing sales, inventory, and invoices in seconds')}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('اسم المشروع / المنشأة *', 'Business Name *')}
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  required
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  placeholder={t('مثال: مؤسسة المغربي للتجارة', 'e.g. ELMGHRABI Trading')}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('اسم المالك *', 'Owner Name *')}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  required
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  placeholder={t('مصطفى المغربي', 'Mostafa Elmghrabi')}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('البريد الإلكتروني *', 'Email *')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="owner@elmghrabi.com"
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('رقم الموبايل / واتساب *', 'Mobile / WhatsApp *')}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+2010XXXXXXXX"
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('الدولة *', 'Country *')}
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <select
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 outline-none text-sm"
                >
                  <option value="مصر">مصر</option>
                  <option value="السعودية">السعودية</option>
                  <option value="الإمارات">الإمارات</option>
                  <option value="الكويت">الكويت</option>
                  <option value="قطر">قطر</option>
                  <option value="الأردن">الأردن</option>
                  <option value="فلسطين">فلسطين</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('العملة الرئيسية *', 'Main Currency *')}
              </label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 outline-none text-sm"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.nameAr} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('كلمة السر *', 'Password *')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('تأكيد كلمة السر *', 'Confirm Password *')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="password"
                  required
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 outline-none text-sm"
                />
              </div>
            </div>

            <div className="sm:col-span-2 bg-blue-50/70 border border-blue-100 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-700">
                {t('تحقق أمني سريع: ما ناتج 4 + 7 ؟', 'Quick check: What is 4 + 7 ?')}
              </span>
              <input
                required
                value={form.captchaAnswer}
                onChange={(e) => setForm({ ...form, captchaAnswer: e.target.value })}
                placeholder="11"
                className="w-28 px-3 py-1.5 rounded-xl border border-blue-200 bg-white text-center font-bold text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl gradient-brand gradient-brand-hover text-white font-extrabold text-sm shadow-lg shadow-blue-500/25 transition cursor-pointer"
              >
                {loading
                  ? t('جاري إنشاء المنشأة...', 'Creating Business...')
                  : t('إنشاء الحساب والبدء فوراً', 'Create Account & Start Now')}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
