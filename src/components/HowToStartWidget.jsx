import React, { useState } from 'react';
import { PlayCircle, Laptop, Smartphone, X, ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AiTutorialPlayer } from './AiTutorialPlayer';
import { getSectorEssentials } from '../data/sectorPresets';

export function extractYouTubeId(input = '') {
  const s = String(input || '').trim();
  if (!s) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const patterns = [/(?:v=|\/embed\/|\/shorts\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/];
  for (const re of patterns) {
    const m = s.match(re);
    if (m && m[1]) return m[1];
  }
  return s;
}

export function HowToStartWidget({ onSelectTab }) {
  const { tutorialVideos, settings, updateSettings, logPlatformEvent, isSuperAdmin, showToast, t } = useApp();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [selectedSector, setSelectedSector] = useState(null);
  const [deviceMode, setDeviceMode] = useState(null); // null | 'laptop' | 'mobile'

  const applySectorWorkspace = async (sec) => {
    const preset = getSectorEssentials(sec.name);
    await updateSettings({
      activeSector: {
        id: sec.id,
        name: sec.name,
        icon: sec.icon || '🏪',
        coreGroups: preset.coreGroups,
        essentialModules: preset.essentialModules,
        summaryAr: preset.summaryAr,
        focusMode: true,
      },
    });
    if (!isSuperAdmin) {
      logPlatformEvent?.({
        type: 'sector_selected',
        title: `اختار عميل نشاطه التجاري: ${sec.name}`,
        detail: `${settings.businessName || ''} • ${settings.phone || ''}`,
        targetTab: 'tenants',
      });
    }
    showToast(t(`تم تفعيل واجهة إلزاميات نشاط: ${sec.name}`, `Workspace tailored for: ${sec.name}`));
  };

  const clearSectorFocus = async () => {
    await updateSettings({
      activeSector: settings.activeSector ? { ...settings.activeSector, focusMode: false } : null,
    });
    setPopoverOpen(false);
    showToast(t('تم عرض جميع أقسام النظام', 'Showing all system sections'));
  };

  const closeAll = () => {
    setPopoverOpen(false);
    setSelectedSector(null);
    setDeviceMode(null);
  };

  const activeVideoId = selectedSector
    ? extractYouTubeId(
        deviceMode === 'mobile' ? selectedSector.mobileUrl : selectedSector.laptopUrl
      )
    : '';

  const isSmartAiTourActive = Boolean(selectedSector && deviceMode && !activeVideoId);

  return (
    <div className="relative">
      {/* Top Header Trigger Button (كيف أبدأ؟) */}
      <button
        type="button"
        onClick={() => setPopoverOpen((p) => !p)}
        className="inline-flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg hover:bg-white/15 text-xs font-extrabold cursor-pointer transition"
        title={t('كيف أبدأ؟ — اختر نشاطك التجاري', 'How to Start?')}
      >
        <PlayCircle className="w-4 h-4" />
        <span className="hidden md:inline">{t('كيف أبدأ؟', 'How to Start?')}</span>
      </button>

      {/* STEP 1: 14-Sector Popover */}
      {popoverOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setPopoverOpen(false)} />
          <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:top-11 sm:start-0 sm:w-[400px] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-4 z-50">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
              <div className="font-black text-sm text-slate-900 flex items-center gap-1.5">
                <PlayCircle className="w-4 h-4 text-blue-600" />
                {t('كيف أبدأ؟ — اختر نشاطك التجاري', 'How to Start? — Choose Sector')}
              </div>
              <button
                type="button"
                onClick={() => setPopoverOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pe-0.5">
              {(tutorialVideos || []).map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    applySectorWorkspace(sec);
                    setSelectedSector(sec);
                    setDeviceMode(null);
                    setPopoverOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-start transition cursor-pointer ${
                    settings.activeSector?.id === sec.id && settings.activeSector?.focusMode
                      ? 'border-emerald-400 bg-emerald-50/70'
                      : 'border-slate-200/80 bg-slate-50/50 hover:bg-blue-50/70 hover:border-blue-300'
                  }`}
                >
                  <span className="text-lg shrink-0">{sec.icon || '🎬'}</span>
                  <span className="text-xs font-extrabold text-slate-800 truncate">{sec.name}</span>
                </button>
              ))}
            </div>
            {settings.activeSector?.focusMode && (
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-emerald-700 truncate">
                  {t('الوضع المخصص مفعل:', 'Focused:')} {settings.activeSector.name}
                </span>
                <button
                  type="button"
                  onClick={clearSectorFocus}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-extrabold text-slate-700 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  {t('عرض كل الأقسام', 'Show All')}
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* SMART FLOATING AI GUIDED TOUR (Non-blocking so the user watches the REAL app pages switch live!) */}
      {isSmartAiTourActive && (
        <AiTutorialPlayer
          sector={selectedSector}
          deviceMode={deviceMode}
          onNavigateToTab={(tab) => onSelectTab?.(tab)}
          onBack={() => setDeviceMode(null)}
          onClose={closeAll}
        />
      )}

      {/* STEP 2 (Device Choice) OR Custom YouTube Modal */}
      {selectedSector && !isSmartAiTourActive && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`bg-white text-slate-900 rounded-3xl w-full shadow-2xl border border-slate-200 overflow-hidden transition-all ${
              deviceMode === 'laptop' ? 'max-w-3xl' : 'max-w-md'
            }`}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-xl flex items-center justify-center">
                  {selectedSector.icon || '🎬'}
                </span>
                <div>
                  <h3 className="font-black text-sm sm:text-base text-slate-900">
                    {selectedSector.name}
                  </h3>
                  <div className="text-xs text-slate-500 font-semibold">
                    {t('اختر نوع الشرح الذكي (مع التنقل التلقائي بين الصفحات)', 'Choose guided tour format')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={closeAll}
                className="p-1.5 rounded-xl hover:bg-slate-200/70 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5">
              {!deviceMode ? (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 space-y-1.5">
                    <div className="font-black flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      {t('تم تخصيص القائمة الجانبية لإلزاميات نشاطك فقط!', 'Workspace tailored to your sector essentials!')}
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      {getSectorEssentials(selectedSector.name).summaryAr}
                    </p>
                    <button
                      type="button"
                      onClick={closeAll}
                      className="mt-1 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      {t('ابدأ العمل الآن على إلزاميات نشاطي', 'Start Working Now')}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => setDeviceMode('laptop')}
                    className="group p-6 rounded-2xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 flex flex-col items-center gap-3 transition cursor-pointer"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 group-hover:scale-105 transition flex items-center justify-center">
                      <Laptop className="w-7 h-7" />
                    </div>
                    <span className="font-black text-sm text-slate-800">
                      {t('شرح على اللابتوب', 'Laptop Guide')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeviceMode('mobile')}
                    className="group p-6 rounded-2xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 flex flex-col items-center gap-3 transition cursor-pointer"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 group-hover:scale-105 transition flex items-center justify-center">
                      <Smartphone className="w-7 h-7" />
                    </div>
                    <span className="font-black text-sm text-slate-800">
                      {t('شرح على الجوال', 'Mobile Guide')}
                    </span>
                  </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`w-full rounded-2xl overflow-hidden bg-slate-950 shadow-inner mx-auto ${
                    deviceMode === 'mobile' ? 'max-w-[320px] aspect-[9/16]' : 'aspect-video'
                  }`}
                >
                  <iframe
                    src={`https://www.youtube.com/embed/${activeVideoId}?rel=0&modestbranding=1`}
                    title={selectedSector.name}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              {deviceMode ? (
                <button
                  type="button"
                  onClick={() => setDeviceMode(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  {t('رجوع', 'Back')}
                </button>
              ) : (
                <span className="text-[11px] font-bold text-slate-400">ELMGHRABI Smart Guides</span>
              )}
              <button
                type="button"
                onClick={closeAll}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
              >
                {t('إغلاق', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
