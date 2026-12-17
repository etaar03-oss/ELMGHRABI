import React from 'react';
import {
  ShieldAlert,
  Clock,
  Lock,
  CreditCard,
  MessageCircle,
  LogOut,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AccountLockScreen({ onOpenSubscription, onLogout }) {
  const { accountLockState, settings, trialLabels, t } = useApp();
  const isSuspended = accountLockState.isSuspended;
  const isTrialExpired = !isSuspended && accountLockState.isTrial;

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-7 sm:p-9 shadow-xl border-t-4 border-t-rose-600 border border-slate-200/80 text-center space-y-5">
        <div
          className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
            isSuspended ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
          }`}
        >
          {isSuspended ? <ShieldAlert className="w-9 h-9" /> : <Clock className="w-9 h-9" />}
        </div>

        <div className="space-y-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black ${
              isSuspended ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            {isSuspended
              ? t('الحساب موقوف من قِبل الإدارة', 'Account Suspended')
              : isTrialExpired
              ? t(trialLabels.endedBadgeAr, trialLabels.endedBadgeEn)
              : t('انتهت فترة اشتراك الباقة', 'Subscription Expired')}
          </span>

          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            {isSuspended
              ? t('تم إيقاف الوصول إلى هذا الحساب مؤقتاً', 'Access to This Account is Suspended')
              : isTrialExpired
              ? t(trialLabels.endedHeadingAr, trialLabels.endedHeadingEn)
              : t('انتهت صلاحية باقتك — يرجى التجديد للمتابعة', 'Your Plan Has Expired — Renew to Continue')}
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 font-semibold leading-relaxed">
            {isSuspended
              ? accountLockState.suspendReason
              : isTrialExpired
              ? t(
                  `انتهت مدة ${trialLabels.periodNounAr} لنشاط (${settings?.businessName || ''}) التي بدأت في ${accountLockState.startDate || '—'} وانتهت بتاريخ ${accountLockState.endDate || '—'}. تم إغلاق الحساب تلقائياً — اختر باقة واشترك الآن لتفعيل حسابك والعودة للعمل دون فقدان أي بيانات.`,
                  `Your ${trialLabels.days}-day free trial for (${settings?.businessName || ''}) ended on ${accountLockState.endDate}. Please subscribe to a plan to activate your account.`
                )
              : t(
                  `انتهت فترة باقة (${accountLockState.planName || 'الحالية'}) الخاصة بنشاط (${settings?.businessName || ''}) بتاريخ ${accountLockState.endDate || '—'}. تم إغلاق جميع صفحات النظام مؤقتاً لحين تجديد الاشتراك.`,
                  `Your subscription (${accountLockState.planName}) expired on ${accountLockState.endDate}. All pages are locked until you renew.`
                )}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 space-y-1">
          <div>
            <span className="font-bold">{t('اسم المنشأة: ', 'Business: ')}</span>
            <b className="text-slate-900">{settings?.businessName || '—'}</b>
          </div>
          {!isSuspended && accountLockState.endDate && (
            <div>
              <span className="font-bold">{t('تاريخ الانتهاء: ', 'Expired On: ')}</span>
              <b className="text-rose-600 font-mono">{accountLockState.endDate}</b>
            </div>
          )}
          <div>
            <span className="font-bold">{t('رقم الإدارة والدعم الفني: ', 'Support / Admin WhatsApp: ')}</span>
            <b className="text-emerald-700 font-mono">01124158545</b>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
          {!isSuspended && (
            <button
              type="button"
              onClick={onOpenSubscription}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              {isTrialExpired ? t('اشترك الآن لتفعيل حسابك', 'Subscribe to Activate') : t('تجديد الاشتراك الآن', 'Renew Subscription Now')}
            </button>
          )}

          <a
            href={`https://wa.me/201124158545?text=${encodeURIComponent(
              isSuspended
                ? `مرحباً، تم إيقاف حساب منشأتي (${settings?.businessName || ''}) وأرغب في الاستفسار وإعادة التفعيل.`
                : `مرحباً، انتهى اشتراك منشأتي (${settings?.businessName || ''}) وأرغب في تجديد الباقة.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            {t('تواصل عبر واتساب (01124158545)', 'Contact WhatsApp')}
          </a>

          <button
            type="button"
            onClick={onLogout}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {t('تسجيل الخروج', 'Logout')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AccountBlockPopupModal({ open, attemptedPageName, onClose, onOpenSubscription, onLogout }) {
  const { accountLockState, settings, trialLabels, t } = useApp();
  if (!open) return null;

  const isSuspended = accountLockState.isSuspended;
  const isTrialExpired = !isSuspended && accountLockState.isTrial;

  return (
    <div className="fixed inset-0 z-[90] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-t-4 border-t-rose-600 space-y-4 text-xs animate-fadeIn">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                isSuspended ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
              }`}
            >
              <AlertTriangle className="w-6 h-6" />
            </span>
            <div>
              <h3 className="font-black text-base text-slate-900">
                {isSuspended
                  ? t('تنبيه: الحساب موقوف', 'Notice: Account Suspended')
                  : isTrialExpired
                  ? t(trialLabels.endedBadgeAr, trialLabels.endedBadgeEn)
                  : t('تنبيه: انتهى الاشتراك', 'Notice: Subscription Expired')}
              </h3>
              {attemptedPageName && (
                <p className="text-[11px] font-bold text-rose-600 mt-0.5">
                  {t(`لا يمكن فتح صفحة (${attemptedPageName}) حالياً`, `Cannot open (${attemptedPageName}) right now`)}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 text-slate-700 font-bold leading-relaxed">
          {isSuspended
            ? accountLockState.suspendReason
            : isTrialExpired
            ? t(
                `انتهت مدة ${trialLabels.periodNounAr} بتاريخ (${accountLockState.endDate || '—'}). تم إغلاق الحساب تلقائياً — يرجى الاشتراك في إحدى الباقات لتفعيل الحساب.`,
                `Your ${trialLabels.days}-day trial expired on (${accountLockState.endDate}). Subscribe to activate your account.`
              )
            : t(
                `انتهت صلاحية اشتراكك بتاريخ (${accountLockState.endDate || '—'}). تم إغلاق التنقل بين صفحات التطبيق لحين تجديد الاشتراك من صفحة الباقات.`,
                `Your subscription expired on (${accountLockState.endDate}). Navigation is locked until you renew.`
              )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
          >
            {t('إغلاق', 'Close')}
          </button>

          {!isSuspended ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSubscription();
              }}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              {isTrialExpired ? t('اشترك الآن للتفعيل', 'Subscribe to Activate') : t('تجديد الاشتراك الآن', 'Renew Now')}
            </button>
          ) : (
            <a
              href={`https://wa.me/201124158545?text=${encodeURIComponent(
                `مرحباً، حساب منشأتي (${settings?.businessName || ''}) موقوف وأرغب في إعادة تفعيله.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              {t('تواصل مع الإدارة', 'Contact Admin')}
            </a>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold cursor-pointer"
          >
            {t('خروج', 'Logout')}
          </button>
        </div>
      </div>
    </div>
  );
}
