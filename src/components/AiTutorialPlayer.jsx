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
  CheckCircle2,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useApp } from '../context/AppContext';

export function AiTutorialPlayer({ sector, deviceMode, onNavigateToTab }) {
  const { t } = useApp();
  const isMobileFrame = deviceMode === 'mobile';

  // 5 tailored animated video scenes per sector, 100% branded ELMGHRABI
  const scenes = [
    {
      title: `مرحباً بك في ELMGHRABI — دليل قطاع ${sector.name}`,
      badge: 'المقدمة',
      narration: `أهلاً بك في نظام المغربي كلاود، إلمغربي. في هذا الشرح السريع على ${
        isMobileFrame ? 'الجوال' : 'اللابتوب'
      } ستتعرف على كيفية إدارة نشاط ${sector.name} بسهولة واحترافية كاملة.`,
      visual: 'intro',
      highlights: ['واجهة عربية سهلة 100%', 'قاعدة بيانات سحابية آمنة', 'يعمل من اللابتوب والجوال'],
    },
    {
      title: 'الخطوة الأولى: تجهيز الأصناف والمخزون',
      badge: 'المخزون والأصناف',
      narration: `${
        sector.steps?.[0] || 'ابدأ بإضافة أصنافك وأسعار البيع والتكلفة من قسم الأصناف والمخزون.'
      } كما يمكنك طباعة ملصقات الباركود واستيراد الأصناف من ملف إكسل بضغطة زر.`,
      visual: 'inventory',
      highlights: ['إضافة أصناف وباركود SKU', 'تنبيهات نواقص المخزون', 'تحديث الأسعار الجماعي'],
    },
    {
      title: 'الخطوة الثانية: البيع السريع والفواتير الإلكترونية',
      badge: 'الكاشير والفواتير',
      narration: `${
        sector.steps?.[1] || 'استخدم شاشة الكاشير السريعة لإصدار الفواتير خلال ثوانٍ.'
      } يدعم نظام المغربي كلاود الخصومات، الضريبة، تعليق الفاتورة، وطباعة إيصال مع رمز كيو آر إلكتروني.`,
      visual: 'pos',
      highlights: ['بحث فوري بالباركود Enter', 'دفع نقدي / شبكة / آجل / تقسيط', 'طباعة حرارية 80mm + QR'],
    },
    {
      title: 'الخطوة الثالثة: التقارير والأرباح ولوحة المتابعة',
      badge: 'التقارير الذكية',
      narration: `${
        sector.steps?.[2] || 'تابع مبيعاتك ومشترياتك وصافي الربح لحظة بلحظة من لوحة المتابعة.'
      } مع تقارير الربح والخسارة، الضرائب، الشيكات، وديون العملاء والموردين.`,
      visual: 'dashboard',
      highlights: ['8 مؤشرات أداء فورية KPIs', 'تحصيل ديون العملاء بضغطة زر', 'تصدير Excel وطباعة فورية'],
    },
    {
      title: 'ابدأ العمل الآن مع ELMGHRABI | المغربي كلاود',
      badge: 'جاهز للانطلاق',
      narration: `أنت الآن جاهز تماماً للانطلاق في إدارة ${sector.name} عبر نظام المغربي كلاود. للتفعيل أو الدعم الفني المباشر تواصل معنا على واتساب رقم 01124158545.`,
      visual: 'outro',
      highlights: ['دعم فني مباشر: 01124158545', 'تحديثات وموديولات مستمرة', 'تجربة محاسبية أسهل وأسرع'],
    },
  ];

  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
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
        const arVoice =
          voices.find((v) => v.lang?.toLowerCase().startsWith('ar')) || null;
        if (arVoice) utter.voice = arVoice;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore speech synthesis errors
      }
    },
    [muted, stopSpeech]
  );

  // Trigger AI voice whenever scene changes while playing
  useEffect(() => {
    if (playing) {
      speakText(currentScene.narration);
    } else {
      stopSpeech();
    }
    return () => stopSpeech();
  }, [sceneIdx, playing, muted, currentScene.narration, speakText, stopSpeech]);

  // Auto-advance scene progress bar (9 seconds per scene)
  useEffect(() => {
    if (!playing) return;
    setProgress(0);
    const durationMs = 9000;
    const stepMs = 100;
    let elapsed = 0;

    timerRef.current = setInterval(() => {
      elapsed += stepMs;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);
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

  const handleRestart = () => {
    setSceneIdx(0);
    setProgress(0);
    setPlaying(true);
  };

  return (
    <div className="space-y-3">
      {/* Simulated HD Video Screen */}
      <div
        className={`relative rounded-2xl overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-emerald-950 text-white shadow-xl border border-slate-800 mx-auto flex flex-col justify-between ${
          isMobileFrame ? 'max-w-[330px] min-h-[470px] p-4' : 'w-full min-h-[340px] sm:min-h-[380px] p-6'
        }`}
      >
        {/* Top Video Overlay Bar */}
        <div className="flex items-center justify-between gap-2 z-10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur text-[11px] font-extrabold text-emerald-300 border border-white/10">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span>{t('شرح صوتي بالذكاء الاصطناعي — ELMGHRABI', 'ELMGHRABI AI Voice Tutorial')}</span>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-blue-500/30 text-blue-100 text-[11px] font-black font-mono">
            {sceneIdx + 1} / {scenes.length}
          </span>
        </div>

        {/* Animated Center Scene Stage */}
        <div className="my-auto py-4 space-y-4 z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl gradient-brand-rtl flex items-center justify-center text-2xl shadow-lg shrink-0">
              {sector.icon}
            </div>
            <div>
              <span className="inline-block px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-300 text-[10px] font-black mb-1">
                {currentScene.badge}
              </span>
              <h4 className={`font-black leading-snug ${isMobileFrame ? 'text-base' : 'text-xl sm:text-2xl'}`}>
                {currentScene.title}
              </h4>
            </div>
          </div>

          {/* Mini Mockup Preview of ELMGHRABI Screen */}
          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <BrandLogo size={26} light />
              <span className="text-[10px] font-mono text-emerald-300">elmghrabi.cloud</span>
            </div>
            <div className={`grid gap-2 ${isMobileFrame ? 'grid-cols-1' : 'sm:grid-cols-3'}`}>
              {currentScene.highlights.map((hl, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 text-xs font-bold text-white"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{hl}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Synchronized AI Voice Subtitles */}
          <div className="rounded-xl bg-black/55 border border-white/10 px-4 py-2.5 text-center text-xs sm:text-sm font-bold text-slate-100 leading-relaxed">
            « {currentScene.narration} »
          </div>
        </div>

        {/* Bottom Player Controls + Progress Bar */}
        <div className="space-y-2 z-10">
          <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-100"
              style={{
                width: `${((sceneIdx + progress / 100) / scenes.length) * 100}%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="w-9 h-9 rounded-xl gradient-brand-rtl text-white flex items-center justify-center shadow cursor-pointer"
                title={playing ? t('إيقاف مؤقت', 'Pause') : t('تشغيل', 'Play')}
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setSceneIdx((i) => Math.max(0, i - 1))}
                disabled={sceneIdx === 0}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSceneIdx((i) => Math.min(scenes.length - 1, i + 1))}
                disabled={sceneIdx === scenes.length - 1}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                title={t('إعادة التشغيل', 'Replay')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                <span className="hidden sm:inline">{muted ? t('صامت', 'Muted') : t('صوت AI', 'AI Voice')}</span>
              </button>

              {sector.targetTab && onNavigateToTab && (
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onNavigateToTab(sector.targetTab);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black cursor-pointer"
                >
                  {t('جرّب القسم الآن ←', 'Try Now')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
