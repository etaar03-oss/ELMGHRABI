import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User, Zap } from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { useApp } from '../context/AppContext';

export function LoginPage({ onNavigate }) {
  const { t, loginWithEmail, enterDemoMode } = useApp();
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
    <AuthShell mode="login" onNavigate={onNavigate}>
      <div className="text-center mb-6">
        <h1 className="text-2xl font-black text-slate-900">
          {t('أهلاً بك دوماً في ELMGHRABI', 'Welcome Back to ELMGHRABI')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1.5 font-semibold">
          {t('سجل الدخول إلى حساب منشأتك السحابي بأمان', 'Sign in securely to your cloud business account')}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
            {t('اسم المستخدم / البريد الإلكتروني', 'Username / Email')}
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('أدخل اسم المستخدم أو البريد الإلكتروني', 'Enter username or email')}
              className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-semibold transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
            {t('كلمة السر', 'Password')}
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full ps-10 pe-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none text-sm transition"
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
          <label className="inline-flex items-center gap-2 text-slate-600 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded border-slate-300 accent-emerald-600"
            />
            <span>{t('تذكرني', 'Remember me')}</span>
          </label>

          <button
            type="button"
            onClick={() => onNavigate('forgot')}
            className="text-blue-600 hover:text-blue-700 font-extrabold hover:underline cursor-pointer"
          >
            {t('نسيت كلمة السر؟', 'Forgot Password?')}
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl gradient-brand gradient-brand-hover text-white font-extrabold text-sm shadow-lg shadow-emerald-500/20 transition disabled:opacity-60 cursor-pointer"
        >
          {loading ? t('جاري تسجيل الدخول...', 'Signing in...') : t('تسجيل الدخول', 'Sign In')}
        </button>
      </form>

      {/* Instant Live Demo CTA */}
      <div className="mt-3.5">
        <button
          type="button"
          onClick={handleDemo}
          className="w-full py-2.5 px-4 rounded-xl border border-emerald-500/35 bg-emerald-50/70 hover:bg-emerald-50 text-emerald-700 font-extrabold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Zap className="w-4 h-4" />
          {t('دخول تجريبي فوري لاستعراض النظام', 'Instant Live Demo')}
        </button>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 text-center text-xs sm:text-sm text-slate-600 font-semibold">
        {t('ليس لديك حساب بعد؟', "Don't have an account?")}{' '}
        <button
          type="button"
          onClick={() => onNavigate('register')}
          className="text-blue-600 font-black hover:underline cursor-pointer"
        >
          {t('سجل مجاناً الآن', 'Register Free')}
        </button>
      </div>
    </AuthShell>
  );
}
