import React, { useState } from 'react';
import { Mail, CheckCircle2, ArrowRight, AlertCircle } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDoc, getDocFromServer } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { AuthShell } from '../components/AuthShell';
import { useApp } from '../context/AppContext';
import {
  normalizeLoginIdentifier,
  isValidEmailAddress,
  toStaffAliasDocId,
} from '../utils/staffAuthHelpers';

export function ForgotPasswordPage({ onNavigate }) {
  const { t, lang } = useApp();
  const [identifier, setIdentifier] = useState('');
  const [resolvedEmail, setResolvedEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const raw = identifier.trim();
      if (!raw) {
        setError(t('يرجى إدخال البريد الإلكتروني أو اسم المستخدم', 'Please enter your email or username'));
        return;
      }

      let targetEmail = raw;
      const cleanId = normalizeLoginIdentifier(raw);

      if (cleanId === 'admin' || cleanId === 'admin@elmghrabi.com') {
        setError(
          t(
            'حساب (admin) الافتراضي لا يمتلك صندوق بريد حقيقي لاستلام الرسائل. للاستعادة عبر البريد استخدم بريدك الشخصي المسجل كمدير (مثل Gmail)، أو غيّر كلمة المرور من قائمة حسابك بعد الدخول.',
            'Default admin shortcut has no real mailbox. Use your registered personal email instead.'
          )
        );
        return;
      }

      if (!isValidEmailAddress(targetEmail) && db) {
        const aliasDocId = toStaffAliasDocId(cleanId);
        if (aliasDocId) {
          const aliasRef = doc(db, 'publicCustomerPortals', aliasDocId);
          const snap = await getDocFromServer(aliasRef).catch(() => getDoc(aliasRef));
          if (snap?.exists()) {
            const alias = snap.data();
            targetEmail = String(alias?.email || alias?.authEmail || '').trim();
          }
        }
      }

      if (!isValidEmailAddress(targetEmail)) {
        setError(
          t(
            'يرجى كتابة البريد الإلكتروني الصحيح المسجل به الحساب (أو تأكد من اسم المستخدم).',
            'Please enter a valid registered email address.'
          )
        );
        return;
      }

      if (targetEmail.toLowerCase().endsWith('@staff.elmghrabi.app')) {
        setError(
          t(
            'هذا حساب موظف داخلي بدون بريد إلكتروني حقيقي لاستقبال الرسائل — اطلب من مدير المنشأة إعادة تعيين كلمة المرور من شاشة «الموظفين».',
            'This internal staff account has no real inbox. Ask your manager to reset your password from Staff settings.'
          )
        );
        return;
      }

      if (!auth) {
        setError(t('خدمة المصادقة السحابية غير مهيأة حالياً.', 'Authentication service unavailable.'));
        return;
      }

      auth.languageCode = lang === 'ar' ? 'ar' : 'en';
      const actionSettings =
        typeof window !== 'undefined' && /^https?:/.test(window.location.origin)
          ? { url: `${window.location.origin}/`, handleCodeInApp: false }
          : undefined;

      await sendPasswordResetEmail(auth, targetEmail.toLowerCase(), actionSettings);
      setResolvedEmail(targetEmail);
      setSent(true);
    } catch (err) {
      const code = String(err?.code || '');
      if (code === 'auth/user-not-found') {
        setError(t('لم يتم العثور على حساب مرتبط بهذا البريد الإلكتروني.', 'No account found with this email.'));
      } else if (code === 'auth/invalid-email') {
        setError(t('صيغة البريد الإلكتروني غير صحيحة.', 'Invalid email address format.'));
      } else if (code === 'auth/too-many-requests') {
        setError(t('تم إرسال محاولات كثيرة متتالية، انتظر دقائق قليلة ثم حاول مجدداً.', 'Too many requests. Please wait a few minutes.'));
      } else if (code === 'auth/unauthorized-continue-uri') {
        await sendPasswordResetEmail(auth, identifier.trim().toLowerCase());
        setResolvedEmail(identifier.trim());
        setSent(true);
      } else {
        setError(
          t(
            `تعذر إرسال رابط الاستعادة (${code || 'خطأ غير متوقع'})، تأكد من صحة البريد الإلكتروني واتصالك بالإنترنت.`,
            'Could not send reset link. Check your email and connection.'
          )
        );
      }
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
            'أدخل البريد الإلكتروني المسجل بحسابك وسنرسل لك رابط إعادة تعيين كلمة المرور فوراً',
            'Enter your registered email address and we will send you a password reset link'
          )}
        </p>
      </div>

      {sent ? (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <div className="font-black text-emerald-800 text-sm">
            {t('تم إرسال طلب استعادة كلمة المرور!', 'Password Reset Request Sent!')}
          </div>
          <p className="text-xs text-emerald-800 leading-relaxed">
            {t(
              `إذا كان البريد (${resolvedEmail || identifier}) مسجلاً مسبقاً في النظام، ستصلك رسالة رابط التعيين خلال ثوانٍ.`,
              `If ${resolvedEmail || identifier} is registered, a reset link will arrive shortly.`
            )}
          </p>
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold flex items-start gap-2 text-start">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {t(
                'ملاحظة: افحص أيضاً مجلد الرسائل غير المرغوب فيها (Spam / Junk) أو تبويب الرسائل الترويجية إن لم تجدها في البريد الوارد.',
                'Note: Also check your Spam/Junk folder if you do not see the email in Inbox.'
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setError('');
            }}
            className="text-xs font-black text-blue-600 hover:underline cursor-pointer"
          >
            {t('إعادة الإرسال لبريد آخر', 'Try another email')}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold leading-relaxed">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              {t('البريد الإلكتروني المسجل (أو اسم المستخدم)', 'Registered Email (or Username)')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t('مثال: name@gmail.com', 'e.g. name@gmail.com')}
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
