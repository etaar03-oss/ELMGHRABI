import React, { useState, useEffect } from 'react';
import {
  Download,
  Monitor,
  Laptop,
  Smartphone,
  Globe,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  ArrowRight,
  QrCode,
  Sparkles,
  Search,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { getAppBasePath, buildCleanPromoUrl, buildCleanDownloadUrl, downloadDesktopLauncher } from '../utils/cleanRoutes';

export function DownloadAppPage({ onBack }) {
  const basePath = getAppBasePath();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://elmghrabi-cloud.web.app';
  const liveWebUrl = `${origin}${basePath}`;
  const promoUrl = buildCleanPromoUrl();
  const downloadHubUrl = buildCleanDownloadUrl();
  const winFileUrl = `${liveWebUrl}downloads/ELMGHRABI-Desktop-Windows.bat`;
  const macFileUrl = `${liveWebUrl}downloads/ELMGHRABI-Desktop-Mac.command`;
  const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=${encodeURIComponent(liveWebUrl)}`;

  const [installPrompt, setInstallPrompt] = useState(() => (typeof window !== 'undefined' ? window.__elmghrabiPwaPrompt || null : null));
  const [installedDone, setInstalledDone] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    document.title = 'تحميل وتثبيت تطبيق المغــــــربي كلاود — Windows / Mac / Android / iOS';
    const onReady = () => setInstallPrompt(window.__elmghrabiPwaPrompt || null);
    window.addEventListener('elmghrabi-pwa-ready', onReady);
    window.addEventListener('appinstalled', () => setInstalledDone(true));
    return () => {
      window.removeEventListener('elmghrabi-pwa-ready', onReady);
    };
  }, []);

  const handleNativeInstall = async () => {
    const promptObj = installPrompt || window.__elmghrabiPwaPrompt;
    if (promptObj) {
      try {
        promptObj.prompt();
        const res = await promptObj.userChoice;
        if (res?.outcome === 'accepted') {
          window.__elmghrabiPwaPrompt = null;
          setInstallPrompt(null);
          setInstalledDone(true);
          return;
        }
      } catch {
        // fallback instructions shown below
      }
    }
    window.open(liveWebUrl, '_self');
  };

  const copyUrl = (key, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-ice-radial text-slate-900" dir="rtl">
      <header className="bg-white/95 backdrop-blur border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <BrandLogo size={36} />
          <div className="flex items-center gap-2">
            <a
              href={promoUrl}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
            >
              الصفحة الترويجية
            </a>
            <button
              type="button"
              onClick={() => (onBack ? onBack() : window.location.assign(liveWebUrl))}
              className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              دخول التطبيق الآن
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Hero */}
        <section className="rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-sm grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black">
              <Sparkles className="w-3.5 h-3.5" />
              روابط التحميل والتثبيت المباشرة — تطبيق المغــــــربي كلاود (ELMGHRABI)
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight">
              حمّل وثبّت تطبيق <span className="text-blue-600">المغربي كلاود</span> على الكمبيوتر والجوال
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              يعمل التطبيق مباشرة عبر الويب وجوجل كروم وEdge كبرنامج سطح مكتب مستقل (Windows وMac) وكتطبيق جوال سريع على Android وiPhone بمزامنة سحابية فورية.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleNativeInstall}
                className="px-5 py-3 rounded-2xl gradient-brand text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 shadow-md cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {installedDone
                  ? 'تم التثبيت بنجاح ✓'
                  : installPrompt
                  ? 'تثبيت التطبيق الفوري على جهازك الآن'
                  : 'فتح وتشغيل التطبيق المباشر'}
              </button>
              <button
                type="button"
                onClick={() => downloadDesktopLauncher('win', liveWebUrl)}
                className="px-5 py-3 rounded-2xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-black text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Monitor className="w-4 h-4" />
                تحميل نسخة سطح المكتب (Windows)
              </button>
              <button
                type="button"
                onClick={() => downloadDesktopLauncher('mac', liveWebUrl)}
                className="px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Laptop className="w-4 h-4" />
                تحميل نسخة Mac
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center space-y-2.5">
            <img src={qrImg} alt="QR Code ELMGHRABI" className="w-40 h-40 mx-auto rounded-2xl bg-white p-2 border border-slate-200 shadow-xs" />
            <div className="font-black text-xs text-slate-900 flex items-center justify-center gap-1">
              <QrCode className="w-3.5 h-3.5 text-blue-600" />
              امسح لفتح وتثبيت التطبيق على الجوال
            </div>
            <div className="text-[11px] font-mono text-blue-700 break-all" dir="ltr">{liveWebUrl}</div>
          </div>
        </section>

        {/* Live Links Table for Desktop, Google/Android, Mac & iOS */}
        <section className="grid md:grid-cols-2 gap-5 text-xs">
          {/* Windows Desktop */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Monitor className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-black text-sm text-slate-900">1. رابط التحميل المباشر للكمبيوتر (Windows Desktop)</h2>
                <p className="text-[11px] text-slate-500">ينشئ اختصاراً على سطح المكتب ويفتح التطبيق بنافذة مستقلة بدون شريط متصفح.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <span className="font-mono text-[11px] text-blue-700 truncate flex-1" dir="ltr">{winFileUrl}</span>
              <button type="button" onClick={() => copyUrl('win', winFileUrl)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold cursor-pointer">
                {copiedKey === 'win' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <button
              type="button"
              onClick={() => downloadDesktopLauncher('win', liveWebUrl)}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              تحميل مباشر (ELMGHRABI-Desktop-Windows.bat)
            </button>
          </div>

          {/* Mac Desktop */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center">
                <Laptop className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-black text-sm text-slate-900">2. رابط التحميل المباشر لأجهزة Mac</h2>
                <p className="text-[11px] text-slate-500">يفتح تطبيق المغربي كلاود كتطبيق سطح مكتب مستقل على macOS أو عبر Safari Dock.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <span className="font-mono text-[11px] text-blue-700 truncate flex-1" dir="ltr">{macFileUrl}</span>
              <button type="button" onClick={() => copyUrl('mac', macFileUrl)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold cursor-pointer">
                {copiedKey === 'mac' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <button
              type="button"
              onClick={() => downloadDesktopLauncher('mac', liveWebUrl)}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              تحميل مباشر (ELMGHRABI-Desktop-Mac.command)
            </button>
          </div>

          {/* Android / Google Chrome */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-black text-sm text-slate-900">3. تثبيت جوال Android وتطبيق جوجل كروم (WebAPK)</h2>
                <p className="text-[11px] text-slate-500">افتح الرابط من متصفح Chrome واضغط «تثبيت التطبيق» ليظهر بأيقونته المستقلة على هاتفك.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <span className="font-mono text-[11px] text-emerald-700 truncate flex-1" dir="ltr">{liveWebUrl}</span>
              <button type="button" onClick={() => copyUrl('android', liveWebUrl)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold cursor-pointer">
                {copiedKey === 'android' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <button
              type="button"
              onClick={handleNativeInstall}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              تثبيت فوري لتطبيق Android / Chrome
            </button>
          </div>

          {/* Google Search & Public Links */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Search className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-black text-sm text-slate-900">4. الروابط الرسمية للتطبيق ومحرك بحث جوجل (Google)</h2>
                <p className="text-[11px] text-slate-500">خريطة الموقع `sitemap.xml` جاهزة لأرشفة جوجل، مع رابط الصفحة الترويجية ومركز التحميل.</p>
              </div>
            </div>
            <div className="space-y-1.5">
              {[
                { k: 'dl', label: 'رابط صفحة التحميل:', url: downloadHubUrl },
                { k: 'pr', label: 'الرابط الترويجي:', url: promoUrl },
                { k: 'sm', label: 'خريطة جوجل (Sitemap):', url: `${liveWebUrl}sitemap.xml` },
              ].map((row) => (
                <div key={row.k} className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                  <span className="font-bold text-slate-600 shrink-0">{row.label}</span>
                  <a href={row.url} target="_blank" rel="noopener noreferrer" className="font-mono text-[11px] text-blue-700 truncate hover:underline" dir="ltr">
                    {row.url}
                  </a>
                  <button type="button" onClick={() => copyUrl(row.k, row.url)} className="px-2 py-0.5 rounded bg-white border border-slate-200 cursor-pointer shrink-0">
                    {copiedKey === row.k ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              ))}
            </div>
            <a
              href={liveWebUrl}
              className="w-full py-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold flex items-center justify-center gap-1.5"
            >
              <Globe className="w-4 h-4" />
              الانتقال إلى الصفحة الرئيسية للتطبيق
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
