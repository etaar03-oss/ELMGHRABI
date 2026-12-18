import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  SkipForward,
  SkipBack,
  PlayCircle,
  X,
  FolderKanban,
  ListTodo,
  Clock,
  Receipt,
  TrendingUp,
  Settings,
  CheckCircle2,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

const PM_VIDEO_SCENES = [
  {
    id: 'projects',
    title: '1. إنشاء وإدارة المشاريع في المغربي كلاود',
    badge: 'المشاريع (PM)',
    icon: FolderKanban,
    narration:
      'أهلاً بكم في منصة المغربي كلاود لإدارة المشاريع. من تبويب مشاريع اضغط مشروع جديد لتحديد اسم المشروع، العميل، المشرف، الأعضاء المشاركين، والفئة مع متابعة جميع الحالات من شريط واحد.',
    highlights: [
      'اضغط "+ مشروع جديد" لإدخال البيانات والأعضاء والفئات',
      'بدّل بين "عرض المشاريع" و"عرض التقدم (كانبان)" بالسحب والإفلات',
      'من قائمة "خيار" افتح الفحص أو التبويبات الـ 9 مباشرة',
    ],
    previewCards: [
      { title: 'مشروع برمجة متجر إلكتروني', badge: 'في تقدم', tone: 'bg-blue-50 text-blue-700' },
      { title: 'تصميم هندسي — برج النيل', badge: 'في الانتظار', tone: 'bg-amber-50 text-amber-700' },
      { title: 'تطبيق جوال — المغربي كلاود', badge: 'منجز', tone: 'bg-emerald-50 text-emerald-700' },
    ],
  },
  {
    id: 'tasks',
    title: '2. إدارة مهامي ولوحة التقدم والفحص',
    badge: 'مهامي & كانبان',
    icon: ListTodo,
    narration:
      'في نظام المغربي كلاود يمكنك توزيع المهام على الفريق مع تحديد الأولوية وتاريخ الاستحقاق والحقول المخصصة، والانتقال بين الجدول ولوحة التقدم أو إضافة التعليقات والمرفقات داخل فحص المهمة.',
    highlights: [
      'فلاتر متقدمة حسب المشروع، الموظف، الحالة، الأولوية، وتاريخ الاستحقاق',
      'نافذة فحص المهمة: تعديل الوصف الفوري + التعليقات + إرفاق ملفات',
      'تغيير الوضع المباشر وإشعارات الأنشطة التلقائية',
    ],
    previewCards: [
      { title: '#1 تحليل متطلبات العميل', badge: 'مرتفع', tone: 'bg-rose-50 text-rose-700' },
      { title: '#2 إعداد الواجهة والربط البرمجي', badge: 'متوسط', tone: 'bg-blue-50 text-blue-700' },
      { title: '#3 مراجعة الجودة والتسليم', badge: 'عاجل', tone: 'bg-amber-50 text-amber-700' },
    ],
  },
  {
    id: 'timelog',
    title: '3. سجلات الوقت وتقارير الموظفين والمشاريع',
    badge: 'سجلات الوقت والتقارير',
    icon: Clock,
    narration:
      'يوفر المغربي كلاود تتبعاً دقيقاً لساعات العمل على كل مهمة أو مشروع، مع تقرير سجل الوقت بواسطة الموظف وتقرير سجل الوقت حسب المشروع وتصدير إكسل الفوري.',
    highlights: [
      'تسجيل وقت البدء والانتهاء واحتساب ساعات العمل بالصيغة الدقيقة',
      'تقارير إضافية: تقرير الموظفين وتقرير المشاريع مع نطاق التاريخ',
      'تصدير مباشر إلى ملف Excel وطباعة معتمدة',
    ],
    previewCards: [
      { title: 'سجل وقت: الواجهة الأمامية', badge: '04:30 ساعة', tone: 'bg-indigo-50 text-indigo-700' },
      { title: 'سجل وقت: اختبارات النظام', badge: '02:15 ساعة', tone: 'bg-emerald-50 text-emerald-700' },
      { title: 'إجمالي ساعات المشروع', badge: '06:45 ساعة', tone: 'bg-blue-50 text-blue-700' },
    ],
  },
  {
    id: 'finance',
    title: '4. الفواتير، المصاريف، والإيرادات مقابل المصاريف',
    badge: 'الربحية والفواتير',
    icon: Receipt,
    narration:
      'أصدر فواتير المشروع متعددة البنود من داخل تبويب الفواتير، وسجل مصاريف المشروع تلقائياً تحت فئة مخصصة، لتظهر لك مقارنة الإيرادات مقابل المصاريف وصافي الربح في المغربي كلاود لحظياً.',
    highlights: [
      'نموذج إنشاء فاتورة مشروع ببنود متعددة والضرائب والطباعة',
      'تسجيل مصاريف المشروع بفئة تلقائية مرتبطة بالخزينة والمصاريف',
      'تبويب الإيرادات مقابل المصاريف مع هامش الربح ودفتر الحركات',
    ],
    previewCards: [
      { title: 'إجمالي الإيرادات المفوترة', badge: '75,000', tone: 'bg-emerald-50 text-emerald-700' },
      { title: 'إجمالي مصاريف المشروع', badge: '18,500', tone: 'bg-rose-50 text-rose-700' },
      { title: 'صافي الربح المحقق', badge: '56,500 (75.3%)', tone: 'bg-blue-50 text-blue-700' },
    ],
  },
  {
    id: 'settings',
    title: '5. الفئات، الحقول المخصصة، وإعدادات الأعضاء',
    badge: 'الإعدادات والأذونات',
    icon: Settings,
    narration:
      'أخيراً يمكنك من إعدادات إدارة المشاريع في المغربي كلاود تخصيص مسميات الحقول الأربعة للمهام، وتحديد أذونات الأعضاء وتفعيل أو تعطيل سجل الوقت والمستندات والفواتير لكل مشروع على حدة.',
    highlights: [
      'إدارة فئات المشاريع والتصفية السريعة حسب النشاط',
      'تخصيص مسمى مخصص 1 إلى 4 من إعدادات الموديول',
      'إعدادات مستقلة لكل مشروع: تفعيل السجل والملاحظات وأذونات الفريق',
    ],
    previewCards: [
      { title: 'تمكين سجل الوقت والفاتورة', badge: 'مفعّل ✓', tone: 'bg-emerald-50 text-emerald-700' },
      { title: 'مسمى مخصص 1..4', badge: 'مضبوط ✓', tone: 'bg-blue-50 text-blue-700' },
      { title: 'أذونات الأعضاء والمشرفين', badge: 'آمن ✓', tone: 'bg-indigo-50 text-indigo-700' },
    ],
  },
];

export function ProjectTutorialPlayerModal({ onClose }) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef(null);

  const currentScene = PM_VIDEO_SCENES[sceneIdx];
  const SceneIcon = currentScene.icon;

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

  useEffect(() => {
    if (playing) {
      speakText(currentScene.narration);
    } else {
      stopSpeech();
    }
    return () => stopSpeech();
  }, [sceneIdx, playing, muted, currentScene.narration, speakText, stopSpeech]);

  useEffect(() => {
    if (!playing) return;
    setProgress(0);
    const durationMs = 9000;
    const stepMs = 100;
    let elapsed = 0;

    timerRef.current = setInterval(() => {
      elapsed += stepMs;
      setProgress(Math.min(100, Math.round((elapsed / durationMs) * 100)));
      if (elapsed >= durationMs) {
        clearInterval(timerRef.current);
        if (sceneIdx < PM_VIDEO_SCENES.length - 1) {
          setSceneIdx((p) => p + 1);
        } else {
          setPlaying(false);
        }
      }
    }, stepMs);

    return () => clearInterval(timerRef.current);
  }, [sceneIdx, playing]);

  const handleClose = () => {
    stopSpeech();
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-4 sm:p-5 shadow-2xl space-y-3 text-xs max-h-[94dvh] overflow-y-auto">
        {/* Clean ELMGHRABI Video Header Title */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h3 className="font-black text-sm sm:text-base text-slate-900 flex items-center gap-2">
            <PlayCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>المغربي كلاود (ELMGHRABI) — فيديو شرح قسم إدارة المشاريع (PM)</span>
          </h3>
          <button type="button" onClick={handleClose} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Branded ELMGHRABI Video Canvas */}
        <div className="rounded-2xl overflow-hidden bg-slate-950 text-white border border-slate-800 shadow-lg">
          {/* Top Video Brand Strip */}
          <div className="gradient-brand-rtl px-4 py-2.5 flex items-center justify-between gap-2">
            <BrandLogo size={28} light titleText="المغربي كلاود — ELMGHRABI" subtitleText="شرح إدارة المشاريع (PM)" />
            <span className="px-2.5 py-1 rounded-full bg-white/20 text-[10px] font-black">
              المشهد {sceneIdx + 1} / {PM_VIDEO_SCENES.length}
            </span>
          </div>

          {/* Interactive Scene Body */}
          <div className="p-4 sm:p-5 space-y-4 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                  <SceneIcon className="w-5 h-5" />
                </div>
                <div>
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/25 text-blue-200 text-[10px] font-extrabold">
                    {currentScene.badge}
                  </span>
                  <h4 className="font-black text-sm sm:text-base text-white mt-0.5">{currentScene.title}</h4>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 text-[10px] font-black text-emerald-300">
                <TrendingUp className="w-3.5 h-3.5" />
                ELMGHRABI Cloud PM
              </div>
            </div>

            {/* Simulated Screen Cards inside the Video Frame */}
            <div className="grid sm:grid-cols-3 gap-2">
              {currentScene.previewCards.map((card, i) => (
                <div key={i} className="bg-white rounded-xl p-3 text-slate-900 shadow-sm space-y-1.5">
                  <div className="font-extrabold text-[11px] truncate">{card.title}</div>
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black ${card.tone}`}>
                    {card.badge}
                  </span>
                </div>
              ))}
            </div>

            {/* Key Action Steps */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-1.5">
              {currentScene.highlights.map((hl, idx) => (
                <div key={idx} className="flex items-center gap-2 text-[11px] font-bold text-slate-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{hl}</span>
                </div>
              ))}
            </div>

            {/* Live Subtitle Caption Box */}
            <div className="bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-[11.5px] font-bold text-amber-200 leading-relaxed text-center">
              {currentScene.narration}
            </div>
          </div>

          {/* Progress Bar & Controls */}
          <div className="bg-slate-900 px-4 py-3 border-t border-slate-800 space-y-2.5">
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full gradient-brand transition-all duration-100" style={{ width: `${progress}%` }} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="px-3.5 py-1.5 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{playing ? 'إيقاف مؤقت' : 'تشغيل'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSceneIdx((i) => Math.max(0, i - 1))}
                  disabled={sceneIdx === 0}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                  title="السابق"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSceneIdx((i) => Math.min(PM_VIDEO_SCENES.length - 1, i + 1))}
                  disabled={sceneIdx === PM_VIDEO_SCENES.length - 1}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                  title="التالي"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => { setSceneIdx(0); setPlaying(true); }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
                  title="إعادة الشرح"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                  <span>{muted ? 'صامت' : 'الصوت مفعّل'}</span>
                </button>
                <span className="text-[10px] font-black text-slate-400">المغربي كلاود • ELMGHRABI</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
