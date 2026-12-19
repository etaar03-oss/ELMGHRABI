import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Monitor,
  Laptop,
  GraduationCap,
  Send,
  Headphones,
  ExternalLink,
  X,
  Download,
  Copy,
  Check,
  PlayCircle,
  QrCode,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildCleanDownloadUrl, downloadDesktopLauncher } from '../utils/cleanRoutes';

export const DEFAULT_QUICK_LINKS = {
  appleStoreUrl: '',
  googlePlayUrl: '',
  windowsUrl: '',
  macUrl: '',
  anyDeskUrl: 'https://anydesk.com/en/downloads',
  tutorialsUrl: '',
  subscriptionUrl: '',
  supportWhatsappUrl:
    'https://wa.me/201124158545?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D9%84%D8%AF%D9%8A%20%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%AD%D9%88%D9%84%20%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%20%D8%A7%D9%84%D9%85%D8%BA%D8%B1%D8%A8%D9%8A%20%D9%83%D9%84%D8%A7%D9%88%D8%AF',
};

const BLOCKED_LEGACY_PATTERNS = [
  'cashcl.com',
  'cashcloud',
  'id1667594440',
  'PLXGT2Hbpyb4cs8skpN08_wMbgcJtHgcuy',
  '1xF7Mkx-oUqytgi5e_XC3qQ_HAeFv_G_J',
  '970592110098',
];

export function sanitizeQuickLinks(raw = {}) {
  const next = { ...DEFAULT_QUICK_LINKS, ...(raw || {}) };
  Object.keys(next).forEach((k) => {
    const val = String(next[k] || '');
    if (BLOCKED_LEGACY_PATTERNS.some((pat) => val.includes(pat))) {
      next[k] = DEFAULT_QUICK_LINKS[k] || '';
    }
  });
  return next;
}

function getLiveAppOriginUrl() {
  if (typeof window === 'undefined') return 'https://elmghrabi-cloud.web.app/';
  const base = window.location.pathname.startsWith('/ELMGHRABI') ? '/ELMGHRABI/' : '/';
  return `${window.location.origin}${base}`;
}

export function QuickLinksStrip({ onSelectTab }) {
  const { quickLinksConfig, tutorialVideos, isCompanyAdmin, hasPermission, showToast, t } = useApp();
  const cfg = sanitizeQuickLinks(quickLinksConfig);

  const [deferredPrompt, setDeferredPrompt] = useState(() =>
    typeof window !== 'undefined' ? window.__elmghrabiPwaPrompt || null : null
  );
  const [platformModal, setPlatformModal] = useState(null); // 'apple' | 'android' | 'windows' | 'mac' | null
  const [tutorialsModalOpen, setTutorialsModalOpen] = useState(false);
  const [copiedAppUrl, setCopiedAppUrl] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      window.__elmghrabiPwaPrompt = e;
      setDeferredPrompt(e);
    };
    const onReady = () => setDeferredPrompt(window.__elmghrabiPwaPrompt || null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('elmghrabi-pwa-ready', onReady);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('elmghrabi-pwa-ready', onReady);
    };
  }, []);

  const liveAppUrl = getLiveAppOriginUrl();
  const downloadHubUrl = buildCleanDownloadUrl();
  const winLiveUrl = `${liveAppUrl}downloads/ELMGHRABI-Desktop-Windows.bat`;
  const macLiveUrl = `${liveAppUrl}downloads/ELMGHRABI-Desktop-Mac.command`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&data=${encodeURIComponent(liveAppUrl)}`;

  if (!isCompanyAdmin && !hasPermission('quick_links.view')) {
    return null;
  }

  const triggerPwaOrModal = async (targetPlatform) => {
    const promptObj = deferredPrompt || (typeof window !== 'undefined' ? window.__elmghrabiPwaPrompt : null);
    if (promptObj && (targetPlatform === 'android' || targetPlatform === 'windows' || targetPlatform === 'mac')) {
      try {
        promptObj.prompt();
        const choice = await promptObj.userChoice;
        if (choice?.outcome === 'accepted') {
          window.__elmghrabiPwaPrompt = null;
          setDeferredPrompt(null);
          showToast?.(t('تم بدء تثبيت تطبيق المغربي كلاود على جهازك!', 'ELMGHRABI Cloud install started!'));
          return;
        }
      } catch {
        // fallback to modal
      }
    }
    setPlatformModal(targetPlatform);
  };

  const items = [
    {
      label: 'Apple Store',
      icon: Smartphone,
      color: 'text-slate-700',
      href: cfg.appleStoreUrl?.trim() || undefined,
      action: () => triggerPwaOrModal('apple'),
    },
    {
      label: 'Google Play',
      icon: Smartphone,
      color: 'text-emerald-600',
      href: cfg.googlePlayUrl?.trim() || undefined,
      action: () => triggerPwaOrModal('android'),
    },
    {
      label: 'Windows',
      icon: Monitor,
      color: 'text-blue-600',
      href: cfg.windowsUrl?.trim() || undefined,
      action: () => triggerPwaOrModal('windows'),
    },
    {
      label: 'Mac',
      icon: Laptop,
      color: 'text-sky-600',
      href: cfg.macUrl?.trim() || undefined,
      action: () => triggerPwaOrModal('mac'),
    },
    {
      label: 'Any Desk',
      icon: Monitor,
      color: 'text-rose-600',
      href: cfg.anyDeskUrl?.trim() || 'https://anydesk.com/en/downloads',
    },
    {
      label: t('شروحات', 'Tutorials'),
      icon: GraduationCap,
      color: 'text-emerald-600',
      href: cfg.tutorialsUrl?.trim() || undefined,
      action: () => setTutorialsModalOpen(true),
    },
    {
      label: t('الاشتراك', 'Subscription'),
      icon: Send,
      color: 'text-blue-600',
      href: cfg.subscriptionUrl?.trim() || undefined,
      action: () => onSelectTab?.('subscription'),
    },
    {
      label: t('دعم فني', 'Support'),
      icon: Headphones,
      color: 'text-emerald-600',
      href: cfg.supportWhatsappUrl?.trim() || DEFAULT_QUICK_LINKS.supportWhatsappUrl,
    },
  ];

  const PLATFORM_INFO = {
    apple: {
      title: t('تثبيت تطبيق المغربي كلاود على iPhone / iPad', 'Install ELMGHRABI on iOS'),
      steps: [
        'امسح رمز QR بكاميرا الآيفون أو افتح رابط التطبيق في متصفح Safari.',
        'اضغط على أيقونة المشاركة (Share) أسفل الشاشة.',
        'اختر «إضافة إلى الصفحة الرئيسية / Add to Home Screen» ليعمل كتطبيق مستقل.',
      ],
    },
    android: {
      title: t('تثبيت تطبيق المغربي كلاود على Android', 'Install ELMGHRABI on Android'),
      steps: [
        'افتح رابط التطبيق في متصفح Chrome على هاتف الأندرويد (أو امسح QR).',
        'اضغط على قائمة المتصفح (⋮) ثم اختر «تثبيت التطبيق / Install App».',
        'سيظهر تطبيق المغربي كلاود بأيقونته المستقلة على الشاشة الرئيسية.',
      ],
    },
    windows: {
      title: t('تشغيل تطبيق المغربي كلاود على Windows', 'ELMGHRABI Desktop App (Windows)'),
      steps: [
        'من شريط عنوان المتصفح (Chrome / Edge)، اضغط على أيقونة التثبيت لتشغيل المغربي كلاود كبرنامج مستقل على الويندوز.',
        'أو اضغط الزر أدناه لتحميل اختصار سطح المكتب المباشر لتطبيقك.',
      ],
      downloadType: 'windows',
      downloadLabel: t('تحميل اختصار تشغيل Windows (.url)', 'Download Windows Shortcut (.url)'),
    },
    mac: {
      title: t('تشغيل تطبيق المغربي كلاود على Mac', 'ELMGHRABI Desktop App (Mac)'),
      steps: [
        'في متصفح Safari اضغط File -> Add to Dock لإضافة المغربي كلاود إلى شريط Dock.',
        'أو اضغط الزر أدناه لتحميل اختصار الماك المباشر لفتح تطبيقك بنقرة واحدة.',
      ],
      downloadType: 'mac',
      downloadLabel: t('تحميل اختصار تشغيل Mac (.webloc)', 'Download Mac Shortcut (.webloc)'),
    },
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 no-print">
        <div className="flex items-center gap-3 mb-4">
          <span className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-black text-blue-600">{t('روابط سريعة', 'Quick Links')}</span>
          <span className="h-px flex-1 bg-slate-200" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {items.map((lnk, idx) =>
            lnk.href ? (
              <a
                key={idx}
                href={lnk.href}
                target="_blank"
                rel="noopener noreferrer"
                title={lnk.href}
                className="group rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-blue-300 hover:shadow-xs py-3.5 px-2 flex flex-col items-center justify-center gap-2 transition relative"
              >
                <ExternalLink className="w-2.5 h-2.5 text-slate-300 group-hover:text-blue-500 absolute top-1.5 end-1.5 transition" />
                <lnk.icon className={`w-5 h-5 ${lnk.color} transition-transform group-hover:scale-110`} />
                <span className="text-xs font-extrabold text-slate-700 text-center">{lnk.label}</span>
              </a>
            ) : (
              <button
                key={idx}
                type="button"
                onClick={lnk.action}
                className="group rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-blue-300 hover:shadow-xs py-3.5 px-2 flex flex-col items-center justify-center gap-2 transition cursor-pointer"
              >
                <lnk.icon className={`w-5 h-5 ${lnk.color} transition-transform group-hover:scale-110`} />
                <span className="text-xs font-extrabold text-slate-700 text-center">{lnk.label}</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* ELMGHRABI App Download / Install / QR Modal (100% dedicated to this app) */}
      {platformModal && PLATFORM_INFO[platformModal] && (
        <div className="fixed inset-0 z-[95] bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <h3 className="font-black text-sm text-slate-900">
                  {PLATFORM_INFO[platformModal].title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPlatformModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center bg-slate-50 border border-slate-200 rounded-2xl p-4 gap-2">
              <img src={qrSrc} alt="ELMGHRABI App QR" className="w-36 h-36 rounded-xl bg-white p-1.5 border border-slate-200" />
              <span className="text-[11px] font-bold text-slate-500">
                {t('امسح الرمز لفتح تطبيق المغربي كلاود مباشرة', 'Scan to open ELMGHRABI Cloud immediately')}
              </span>
              <div className="w-full flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5">
                <span className="font-mono text-[11px] text-blue-700 truncate flex-1" dir="ltr">
                  {liveAppUrl}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(liveAppUrl);
                    setCopiedAppUrl(true);
                    showToast?.(t('تم نسخ رابط التطبيق المباشر', 'App URL copied'));
                    setTimeout(() => setCopiedAppUrl(false), 2000);
                  }}
                  className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedAppUrl ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  {copiedAppUrl ? 'نُسخ' : 'نسخ'}
                </button>
              </div>
            </div>

            <ol className="space-y-1.5 text-slate-600 font-semibold list-decimal ps-4 leading-relaxed">
              {PLATFORM_INFO[platformModal].steps.map((st, i) => (
                <li key={i}>{st}</li>
              ))}
            </ol>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
              {PLATFORM_INFO[platformModal].downloadType === 'windows' && (
                <button
                  type="button"
                  onClick={() => {
                    downloadDesktopLauncher('win', liveAppUrl);
                    showToast?.(t('جاري تحميل مشغل تطبيق المغربي كلاود لسطح المكتب (Windows)', 'Downloading Windows launcher'));
                  }}
                  className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('تحميل تطبيق Windows الآن', 'Download Windows App')}
                </button>
              )}
              {PLATFORM_INFO[platformModal].downloadType === 'mac' && (
                <button
                  type="button"
                  onClick={() => {
                    downloadDesktopLauncher('mac', liveAppUrl);
                    showToast?.(t('جاري تحميل مشغل تطبيق المغربي كلاود لأجهزة Mac', 'Downloading Mac launcher'));
                  }}
                  className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('تحميل تطبيق Mac الآن', 'Download Mac App')}
                </button>
              )}
              <a
                href={downloadHubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-extrabold inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {t('صفحة روابط التحميل الكاملة', 'Full Download Page')}
              </a>
              <button
                type="button"
                onClick={() => setPlatformModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer"
              >
                {t('إغلاق', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ELMGHRABI Built-in Tutorials Modal (شروحات تطبيق المغربي كلاود) */}
      {tutorialsModalOpen && (
        <div className="fixed inset-0 z-[95] bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">
                    {t('شروحات استخدام تطبيق المغربي كلاود', 'ELMGHRABI Cloud Video Guides')}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {t('دليلك السريع لإدارة الكاشير، المخزون، الفواتير، والمتجر الإلكتروني', 'Quick guides for POS, Inventory, Invoices & Store')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTutorialsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {(tutorialVideos || []).length === 0 ? (
                <div className="p-6 text-center text-slate-400 font-bold bg-slate-50 rounded-2xl">
                  {t('سيتم إضافة فيديوهات الشرح قريباً', 'Tutorial videos coming soon')}
                </div>
              ) : (
                (tutorialVideos || []).map((vid, idx) => (
                  <div
                    key={vid.id || idx}
                    className="rounded-2xl border border-slate-200 p-3.5 bg-slate-50/60 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 text-xs">{vid.title}</div>
                      {vid.desc && <p className="text-[11px] text-slate-500 mt-0.5">{vid.desc}</p>}
                    </div>
                    {vid.url ? (
                      <a
                        href={vid.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-extrabold inline-flex items-center gap-1 shrink-0"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        {t('مشاهدة', 'Watch')}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setTutorialsModalOpen(false);
                          onSelectTab?.(vid.targetTab || 'pos');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {t('تجربة القسم الآن', 'Open Section')}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setTutorialsModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer"
              >
                {t('إغلاق', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
