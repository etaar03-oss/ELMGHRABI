import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  SkipForward,
  SkipBack,
  Sparkles,
  Navigation,
  X,
  ArrowRight,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AiTutorialPlayer({ sector, deviceMode, onNavigateToTab, onBack, onClose }) {
  const { t } = useApp();
  const isMobileFrame = deviceMode === 'mobile';

  // 5 live synchronized scenes — each scene automatically navigates to a REAL ELMGHRABI page!
  const scenes = [
    {
      title: `المقدمة — بوابة ELMGHRABI (${sector.name})`,
      pageLabel: 'الرئيسية (بوابة الوصول السريع)',
      targetTab: 'index',
      narration: `أهلاً بك في نظام المغربي كلاود، إلمغربي. الآن أمامك الصفحة الرئيسية للوصول السريع لكل ما تحتاجه لإدارة نشاط ${sector.name} بسهولة تامة.`,
    },
    {
      title: 'تجهيز الأصناف والمخزون والباركود',
      pageLabel: 'الأصناف والمخزون',
      targetTab: 'products',
      narration: `انتقلنا الآن تلقائياً إلى صفحة الأصناف والمخزون. ${
        sector.steps?.[0] || 'يمكنك إضافة أصنافك وأسعار البيع والتكلفة وطباعة الباركود بضغطة زر.'
      }`,
    },
    {
      title: `شاشة العمل الأساسية لقطاع ${sector.name}`,
      pageLabel: sector.targetTab === 'pos' ? 'الكاشير (POS)' : 'القسم التخصصي والكاشير',
      targetTab: sector.targetTab || 'pos',
      narration: `الآن نعرض لك شاشة التشغيل الأساسية لقطاع ${sector.name}. ${
        sector.steps?.[1] || 'استخدم شاشة الكاشير لإصدار الفواتير السريعة مع الخصم والضريبة ورمز كيو آر.'
      }`,
    },
    {
      title: 'لوحة المتابعة والمؤشرات المالية الفورية',
      pageLabel: 'لوحة المتابعة والتحليلات',
      targetTab: 'dashboard',
      narration: `وهنا لوحة المتابعة الذكية؛ تتابع منها المبيعات، المشتريات، صافي الدخل، الرسوم البيانية، ديون العملاء، ومنبه نواقص المخزون لحظة بلحظة.`,
    },
    {
      title: 'الفواتير والتقارير والدعم الفني المباشر',
      pageLabel: 'التقارير المالية والأرباح',
      targetTab: 'reports',
      narration: `وأخيراً من التقارير المالية يمكنك طباعة وتصدير تقارير الأرباح والخسائر والضرائب. للدعم الفني وتفعيل الباقات تواصل معنا على واتساب 01124158545.`,
    },
  ];

  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [autoNav, setAutoNav] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef(null);

  const currentScene = scenes[sceneIdx];

  const stopSpeech = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }, []);

  const speakText = useCallback(
    (text) => {
      stopSpeech();
      if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'ar-EG';
        utter.rate = 0.98;
        utter.pitch = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const arVoice = voices.find((v) => v.lang?.toLowerCase().startsWith('ar')) || null;
        if (arVoice) utter.voice = arVoice;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore
      }
    },
    [muted, stopSpeech]
  );

  // SMART AUTO-NAVIGATION: switch the real app page whenever scene changes!
  useEffect(() => {
    if (autoNav && currentScene?.targetTab && onNavigateToTab) {
      onNavigateToTab(currentScene.targetTab);
    }
  }, [sceneIdx, autoNav, currentScene?.targetTab, onNavigateToTab]);

  // Speak AI narration on scene change
  useEffect(() => {
    if (playing) {
      speakText(currentScene.narration);
    } else {
      stopSpeech();
    }
    return () => stopSpeech();
  }, [sceneIdx, playing, muted, currentScene.narration, speakText, stopSpeech]);

  // Auto-advance scenes (8.5s per scene)
  useEffect(() => {
    if (!playing) return;
    setProgress(0);
    const durationMs = 8500;
    const stepMs = 100;
    let elapsed = 0;

    timerRef.current = setInterval(() => {
      elapsed += stepMs;
      setProgress(Math.min(100, Math.round((elapsed / durationMs) * 100)));
      if (elapsed >= durationMs) {
        clearInterval(timerRef.current);
        if (sceneIdx < scenes.length - 1) {
          setSceneIdx((prev) => prev + 1);
        } else {
          setPlaying(false);
        }
      }
    }, stepMs);

    return () => clearInterval(timerRef.current);
  }, [sceneIdx, playing, scenes.length]);

  const handleClose = () => {
    stopSpeech();
    onClose?.();
  };

  const handleBack = () => {
    stopSpeech();
    onBack?.();
  };

  return (
    /* Floating Smart Picture-in-Picture Dock — lets the user SEE the live pages navigating behind it! */
    <div
      className={`fixed bottom-20 lg:bottom-5 end-4 z-50 transition-all duration-300 ${
        minimized ? 'w-72' : isMobileFrame ? 'w-[330px]' : 'w-[370px] sm:w-[440px]'
      } max-w-[calc(100vw-2rem)]`}
    >
      <div className="rounded-3xl bg-slate-950/95 backdrop-blur-md text-white shadow-2xl border border-emerald-500/40 overflow-hidden ring-4 ring-emerald-500/15">
        {/* Top Floating Bar */}
        <div className="px-4 py-2.5 gradient-brand-rtl flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-200 animate-pulse shrink-0" />
            <span className="text-xs font-black truncate">
              {sector.icon} {sector.name} — {t('جولة ذكية بالصوت', 'Smart AI Tour')}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMinimized((m) => !m)}
              className="p-1 rounded-lg hover:bg-white/20 cursor-pointer"
              title={minimized ? t('توسيع', 'Expand') : t('تصغير', 'Minimize')}
            >
              {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="p-1 rounded-lg hover:bg-white/20 cursor-pointer"
              title={t('إغلاق', 'Close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!minimized && (
          <div className="p-4 space-y-3">
            {/* Live Page Sync Indicator */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-extrabold border border-emerald-400/30">
                <Navigation className="w-3 h-3 animate-bounce" />
                {t('يتم عرض:', 'Viewing:')} {currentScene.pageLabel}
              </span>
              <button
                type="button"
                onClick={() => setAutoNav((a) => !a)}
                className={`px-2.5 py-1 rounded-full font-bold cursor-pointer border ${
                  autoNav
                    ? 'bg-blue-500/20 text-blue-200 border-blue-400/30'
                    : 'bg-white/10 text-slate-400 border-white/10'
                }`}
              >
                {autoNav ? t('تنقل تلقائي: مفعّل ✓', 'Auto-Nav: ON ✓') : t('تنقل تلقائي: متوقف', 'Auto-Nav: OFF')}
              </button>
            </div>

            {/* Scene Title & Live Voice Subtitle */}
            <div>
              <div className="font-black text-sm text-white">{currentScene.title}</div>
              <div className="mt-1.5 rounded-xl bg-white/10 border border-white/10 px-3 py-2 text-xs font-semibold text-slate-100 leading-relaxed">
                « {currentScene.narration} »
              </div>
            </div>

            {/* Step Dots (Clickable to jump to any page/scene immediately) */}
            <div className="grid grid-cols-5 gap-1.5">
              {scenes.map((sc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSceneIdx(idx);
                    setProgress(0);
                  }}
                  className={`py-1 rounded-lg text-[10px] font-black transition cursor-pointer ${
                    idx === sceneIdx
                      ? 'bg-emerald-500 text-slate-950'
                      : idx < sceneIdx
                      ? 'bg-emerald-500/30 text-emerald-200'
                      : 'bg-white/10 text-slate-400 hover:bg-white/20'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Progress & Controls Footer */}
        <div className="px-4 pb-3.5 pt-1 space-y-2">
          <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-100"
              style={{ width: `${((sceneIdx + progress / 100) / scenes.length) * 100}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="w-8 h-8 rounded-xl gradient-brand-rtl text-white flex items-center justify-center cursor-pointer shadow"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setSceneIdx((i) => Math.max(0, i - 1))}
                disabled={sceneIdx === 0}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSceneIdx((i) => Math.min(scenes.length - 1, i + 1))}
                disabled={sceneIdx === scenes.length - 1}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSceneIdx(0);
                  setProgress(0);
                  setPlaying(true);
                }}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                <span>{muted ? t('صامت', 'Muted') : t('صوت AI', 'AI')}</span>
              </button>
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer"
              >
                <ArrowRight className="w-3 h-3" />
                {t('تغيير', 'Switch')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
