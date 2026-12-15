import React, { useState } from 'react';
import { PlayCircle, Laptop, Smartphone, X, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function extractYouTubeId(input = '') {
  const s = String(input || '').trim();
  if (!s) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const patterns = [
    /(?:v=|\/embed\/|\/shorts\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m && m[1]) return m[1];
  }
  return s;
}

export function HowToStartWidget({ onSelectTab }) {
  const { tutorialVideos, isSuperAdmin, t } = useApp();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [selectedSector, setSelectedSector] = useState(null);
  const [deviceMode, setDeviceMode] = useState(null); // null | 'laptop' | 'mobile'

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

  return (
    <div className="relative">
      {/* Top Header Trigger Button (Exact Cash Cloud كيف أبدأ؟) */}
      <button
        type="button"
        onClick={() => setPopoverOpen((p) => !p)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/15 text-xs font-extrabold cursor-pointer transition"
      >
        <PlayCircle className="w-4 h-4" />
        <span className="hidden md:inline">{t('كيف أبدأ؟', 'How to Start?')}</span>
      </button>

      {/* STEP 1: 14-Sector Popover Card */}
      {popoverOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setPopoverOpen(false)} />
          <div className="absolute top-11 start-0 w-[340px] sm:w-[400px] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-4 z-50">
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
                    setSelectedSector(sec);
                    setDeviceMode(null);
                    setPopoverOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-blue-50/70 hover:border-blue-300 text-start transition cursor-pointer"
                >
                  <span className="text-lg shrink-0">{sec.icon || '🎬'}</span>
                  <span className="text-xs font-extrabold text-slate-800 truncate">{sec.name}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* STEP 2 & STEP 3: Centered Modal (Device Choice -> Embedded YouTube Player) */}
      {selectedSector && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`bg-white text-slate-900 rounded-3xl w-full shadow-2xl border border-slate-200 overflow-hidden transition-all ${
              deviceMode === 'laptop'
                ? 'max-w-3xl'
                : deviceMode === 'mobile'
                ? 'max-w-md'
                : 'max-w-md'
            }`}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-xl flex items-center justify-center">
                  {selectedSector.icon || '🎬'}
                </span>
                <div>
                  <h3 className="font-black text-sm sm:text-base text-slate-900">
                    {deviceMode === 'laptop'
                      ? `${selectedSector.name} — ${t('شرح على اللابتوب', 'Laptop Guide')}`
                      : deviceMode === 'mobile'
                      ? `${selectedSector.name} — ${t('شرح على الجوال', 'Mobile Guide')}`
                      : selectedSector.name}
                  </h3>
                  {!deviceMode && (
                    <div className="text-xs text-slate-500 font-semibold">
                      {t('اختر نوع الشرح', 'Choose tutorial format')}
                    </div>
                  )}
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

            {/* Modal Body */}
            <div className="p-5">
              {!deviceMode ? (
                /* Step 2: Laptop vs Mobile Choice Cards */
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
              ) : activeVideoId ? (
                /* Step 3: Embedded Responsive YouTube Player */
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
              ) : (
                /* 100% ELMGHRABI Branded Interactive Guide (when custom YouTube video isn't set yet) */
                <div className="space-y-4">
                  <div className="rounded-2xl gradient-brand-rtl p-4 text-white flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold text-emerald-200 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        {t('دليل البدء التفاعلي — ELMGHRABI | المغربي كلاود', 'ELMGHRABI Interactive Quick Guide')}
                      </div>
                      <div className="font-black text-base mt-0.5">
                        {selectedSector.name} ({deviceMode === 'mobile' ? t('نسخة الجوال', 'Mobile') : t('نسخة اللابتوب', 'Laptop')})
                      </div>
                    </div>
                    <span className="text-3xl">{selectedSector.icon}</span>
                  </div>

                  <div className="space-y-2.5">
                    {(selectedSector.steps || [
                      'أضف أصنافك وأسعارك من قسم الأصناف.',
                      'ابدأ إصدار الفواتير من الكاشير POS أو إضافة مبيعات.',
                      'تابع تقارير الأرباح والمخزون والديون من لوحة المتابعة.',
                    ]).map((step, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-800">
                        <span className="w-6 h-6 rounded-full gradient-brand-rtl text-white font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="pt-0.5 leading-relaxed">{step}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {selectedSector.targetTab && onSelectTab && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTab(selectedSector.targetTab);
                          closeAll();
                        }}
                        className="flex-1 py-2.5 px-4 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {t('ابدأ التطبيق العملي الآن داخل ELMGHRABI', 'Start Now in ELMGHRABI')}
                      </button>
                    )}
                    {isSuperAdmin && onSelectTab && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTab('superadmin');
                          closeAll();
                        }}
                        className="py-2.5 px-3.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold cursor-pointer"
                      >
                        {t('اربط فيديو يوتيوب الخاص بك', 'Attach Your YouTube Video')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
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
                <span className="text-[11px] font-bold text-slate-400">ELMGHRABI Guides</span>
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
