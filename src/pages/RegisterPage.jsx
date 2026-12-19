import React, { useState } from 'react';
import {
  Building2,
  User,
  Mail,
  Phone,
  Lock,
  Globe,
  MapPin,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';

const COUNTRY_CODES = [
  { name: 'مصر', code: '+20', currency: 'EGP' },
  { name: 'السعودية', code: '+966', currency: 'SAR' },
  { name: 'الإمارات', code: '+971', currency: 'AED' },
  { name: 'الكويت', code: '+965', currency: 'KWD' },
  { name: 'قطر', code: '+974', currency: 'QAR' },
  { name: 'الأردن', code: '+962', currency: 'JOD' },
  { name: 'فلسطين', code: '+970', currency: 'USD' },
];

export function RegisterPage({ onNavigate }) {
  const { t, registerBusiness, trialLabels } = useApp();
  const [mathA, setMathA] = useState(() => Math.floor(Math.random() * 7) + 2);
  const [mathB, setMathB] = useState(() => Math.floor(Math.random() * 7) + 2);

  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    country: 'مصر',
    address: '',
    dialCode: '+20',
    currency: 'EGP',
    phone: '',
    username: '',
    password: '',
    confirmPassword: '',
    captchaAnswer: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshMath = () => {
    setMathA(Math.floor(Math.random() * 7) + 2);
    setMathB(Math.floor(Math.random() * 7) + 2);
    setForm((p) => ({ ...p, captchaAnswer: '' }));
  };

  const handleCountryChange = (countryName) => {
    const found = COUNTRY_CODES.find((c) => c.name === countryName) || COUNTRY_CODES[0];
    setForm((p) => ({
      ...p,
      country: found.name,
      dialCode: found.code,
      currency: CURRENCIES.some((cur) => cur.code === found.currency) ? found.currency : p.currency,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.address.trim()) {
      setError(t('يرجى كتابة العنوان بالتفصيل', 'Please enter your business address'));
      return;
    }
    if (form.password.length < 6) {
      setError(t('كلمة السر يجب أن تكون 6 أحرف على الأقل', 'Password must be at least 6 characters'));
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError(t('كلمتا السر غير متطابقتين', 'Passwords do not match'));
      return;
    }
    if (Number(form.captchaAnswer.trim()) !== mathA + mathB) {
      setError(t(`يرجى حل التحقق الحسابي بشكل صحيح (${mathA} + ${mathB} = ${mathA + mathB})`, 'Invalid math answer'));
      return;
    }

    setLoading(true);
    try {
      await registerBusiness({
        ...form,
        phone: `${form.dialCode}${form.phone.replace(/^0+/, '')}`,
      });
      onNavigate('dashboard');
    } catch (err) {
      setError(err?.message || t('حدث خطأ أثناء إنشاء الحساب', 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="register" onNavigate={onNavigate} wideCard>
      <div className="text-center mb-5">
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">
          {t('ابدأ رحلتك مع ELMGHRABI', 'Start Your Journey with ELMGHRABI')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 font-semibold">
          {t(trialLabels.registerSubAr, trialLabels.registerSubEn)}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Exact Cash Cloud 3-Column Registration Grid */}
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {/* Row 1 */}
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('اسم المشروع *', 'Business Name *')}</label>
            <div className="relative">
              <Building2 className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder={t('اسم المشروع', 'Business Name')}
                className="w-full ps-8 pe-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('مالك المشروع *', 'Owner Name *')}</label>
            <div className="relative">
              <User className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                required
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                placeholder={t('مالك المشروع', 'Owner Name')}
                className="w-full ps-8 pe-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('الايميل *', 'Email *')}</label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder={t('الايميل', 'Email')}
                className="w-full ps-8 pe-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Row 2: Country, Address (beside Country), Currency, Mobile */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('الدولة *', 'Country *')}</label>
            <div className="relative">
              <Globe className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <select
                value={form.country}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="w-full ps-8 pe-2 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none font-bold"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('العنوان بالتفصيل *', 'Address *')}</label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder={t('المحافظة / المدينة / الشارع', 'City / Street / Area')}
                className="w-full ps-8 pe-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('العملة الرئيسية *', 'Main Currency *')}</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none font-bold"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.nameAr} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('الموبايل *', 'Mobile *')}</label>
            <div className="flex" dir="ltr">
              <span className="px-2 flex items-center bg-slate-100 border border-e-0 border-slate-200 rounded-s-xl font-mono font-bold text-slate-600">
                {form.dialCode}
              </span>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="1XXXXXXXXX"
                className="w-full px-2.5 py-2 border border-slate-200 rounded-e-xl bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none font-mono"
              />
            </div>
          </div>
        </div>

        {/* Row 3 */}
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('إسم المستخدم *', 'Username *')}</label>
            <div className="relative">
              <User className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder={t('إسم المستخدم', 'Username')}
                className="w-full ps-8 pe-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('كلمة السر *', 'Password *')}</label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={t('كلمة السر', 'Password')}
                className="w-full ps-8 pe-8 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 text-slate-400 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1">{t('تأكيد كلمة السر *', 'Confirm Password *')}</label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type={showConfirm ? 'text' : 'password'}
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder={t('تأكيد كلمة السر', 'Confirm')}
                className="w-full ps-8 pe-8 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 text-slate-400 cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Exact Cash Cloud Math Verification Box */}
        <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-black text-slate-800">{t('تحقق سريع لحمايتك', 'Quick Security Check')}</div>
              <div className="text-[11px] text-slate-500">
                {t('من فضلك أجب على السؤال التالي للتأكد أنك لست روبوتاً:', 'Solve to confirm you are human:')}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 font-black text-sm text-blue-700 font-mono">
              {mathA} + {mathB} = ?
            </span>
            <input
              required
              value={form.captchaAnswer}
              onChange={(e) => setForm({ ...form, captchaAnswer: e.target.value })}
              placeholder={t('النتيجة', 'Result')}
              className="w-20 px-2.5 py-1.5 rounded-xl border border-sky-300 bg-white text-center font-black outline-none focus:border-blue-600"
            />
            <button type="button" onClick={refreshMath} className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-blue-600 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl gradient-brand gradient-brand-hover text-white font-extrabold text-sm shadow-lg shadow-emerald-500/20 transition disabled:opacity-60 cursor-pointer"
        >
          {loading ? t('جاري إنشاء المنشأة...', 'Creating Account...') : t('إنشاء الحساب', 'Create Account')}
        </button>
      </form>

      <div className="mt-5 pt-4 border-t border-slate-100 text-center text-xs sm:text-sm text-slate-600 font-semibold">
        {t('مسجل بالفعل؟', 'Already registered?')}{' '}
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="text-blue-600 font-black hover:underline cursor-pointer"
        >
          {t('تسجيل الدخول', 'Sign In')}
        </button>
      </div>
    </AuthShell>
  );
}
