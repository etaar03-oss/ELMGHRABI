import React, { useState } from 'react';
import { Mail, CheckCircle2, ArrowRight } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';
import { AuthShell } from '../components/AuthShell';
import { useApp } from '../context/AppContext';

export function ForgotPasswordPage({ onNavigate }) {
  const { t } = useApp();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (auth) {
        await sendPasswordResetEmail(auth, email.trim());
      }
      setSent(true);
    } catch (err) {
      setError(
        err?.code === 'auth/user-not-found'
          ? t('لم يتم العثور على حساب مرتبط بهذا البريد الإلكتروني.', 'No account found with this email.')
          : t('تعذر إرسال رابط الاستعادة، تأكد من صحة البريد الإلكتروني.', 'Could not send reset link. Check your email.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="reset" onNavigate={onNavigate}>
      <div className="text-center mb-6">
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">
          {t('إرسال رابط تعيين كلمة السر', 'Reset Your Password')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1.5 font-semibold">
          {t(
            'أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة تعيين كلمة المرور',
            'Enter your email address and we will send you a password reset link'
          )}
        </p>
      </div>

      {sent ? (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2.5">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <div className="font-black text-emerald-800 text-sm">
            {t('تم إرسال رابط إعادة التعيين بنجاح!', 'Reset Link Sent Successfully!')}
          </div>
          <p className="text-xs text-emerald-700">
            {t(
              `تحقق من صندوق الوارد في ${email} واتبع التعليمات لتعيين كلمة مرور جديدة.`,
              `Check your inbox at ${email} to set a new password.`
            )}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              {t('البريد الإلكتروني', 'Email Address')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('البريد الإلكتروني', 'Email Address')}
                className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-semibold"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl gradient-brand gradient-brand-hover text-white font-extrabold text-sm shadow-lg shadow-emerald-500/20 transition disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? t('جاري الإرسال...', 'Sending...')
              : t('إرسال رابط تعيين كلمة السر', 'Send Password Reset Link')}
          </button>
        </form>
      )}

      <div className="mt-6 pt-4 border-t border-slate-100 text-center">
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-blue-600 hover:underline cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          {t('تسجيل الدخول', 'Back to Sign In')}
        </button>
      </div>
    </AuthShell>
  );
}
