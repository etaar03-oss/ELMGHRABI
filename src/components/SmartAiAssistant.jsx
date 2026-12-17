import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Sparkles,
  Send,
  X,
  MessageCircle,
  RotateCcw,
  Zap,
  Truck,
  ArrowLeft,
} from 'lucide-react';

const normText = (val) =>
  String(val || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();

export function SmartAiAssistant({
  mode = 'website', // 'website' | 'storefront'
  lang = 'ar',
  plans = [],
  trialLabels = {},
  activeCurrency = { symbol: 'ج.م', rateFromUsd: 50 },
  onNavigate = null,
  // storefront props
  storeData = null,
  products = [],
  formatPrice = null,
  onOpenTrack = null,
  onOpenContact = null,
  onSelectProduct = null,
  whatsappNumber = '201124158545',
}) {
  const isAr = lang !== 'en';
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const chatEndRef = useRef(null);

  const storeTitle = storeData?.storeName || (isAr ? 'المغــــــربي كلاود' : 'ELMGHRABI Cloud');

  const initialGreeting =
    mode === 'storefront'
      ? {
          id: 'ai-welcome',
          sender: 'ai',
          text: isAr
            ? `أهلاً بك في ${storeTitle} ✨\nأنا المساعد الذكي للمتجر (AI). اسألني عن أي منتج أو السعر أو التوصيل أو حالة طلبك وسأرد عليك فوراً!`
            : `Welcome to ${storeTitle} ✨ Ask me about any product, price, delivery, or order tracking!`,
          time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        }
      : {
          id: 'ai-welcome',
          sender: 'ai',
          text: isAr
            ? 'مرحباً بك في نظام المغــــــربي كلاود ✨\nأنا المساعد الذكي للاستفسارات (AI). اسألني عن الباقات والأسعار، الفترة التجريبية، الكاشير، الفروع، المتجر الإلكتروني، أو أي قسم داخل النظام!'
            : 'Welcome to ELMGHRABI Cloud ✨ Ask me about plans, free trial, POS, branches, online store, or any module!',
          time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        };

  const [messages, setMessages] = useState([initialGreeting]);

  useEffect(() => {
    if (open) {
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [messages, thinking, open]);

  const quickChips =
    mode === 'storefront'
      ? [
          'ما هي المنتجات المتاحة وأسعارها؟',
          'كيف أتتبع حالة طلبي؟',
          'ما هي طرق الدفع والتوصيل؟',
          'أرغب في التواصل مع إدارة المتجر',
        ]
      : [
          'ما هي الباقات والأسعار المتاحة؟',
          'كم مدة التجربة المجانية وكيف أبدأ؟',
          'ما مميزات الكاشير والفروع والخزينة؟',
          'هل يوجد متجر إلكتروني وتقسيط وموظفين؟',
        ];

  const fmtPlan = (usd) => {
    const rate = Number(activeCurrency?.rateFromUsd || 1);
    const val = Math.round(Number(usd || 0) * rate);
    return `${val.toLocaleString(isAr ? 'ar-EG' : 'en-US')} ${activeCurrency?.symbol || 'ج.م'}`;
  };

  const buildWebsiteReply = (rawQ) => {
    const q = normText(rawQ);

    // 1. Trial / Free start
    if (/(تجرب|مجان|بدا|تسجيل|trial|free|start|register)/.test(q) && !/(سعر|باقات|اسعار)/.test(q)) {
      const days = trialLabels?.days || 30;
      return {
        text: isAr
          ? `🎁 **الفترة التجريبية المجانية (${days} يوماً):**\nيمكنك تجربة النظام بالكامل مجاناً لمدة ${days} يوماً بدون بطاقة بنكية، وتشمل إعداد نشاطك التجاري تلقائياً (سوبر ماركت، مطعم، صيانة، فنادق، ملابس، مقاولات وغيرها) ويمكنك الترقية في أي وقت.`
          : `You get a full ${days}-day free trial with instant sector setup and no credit card required.`,
        actions: onNavigate
          ? [
              { label: isAr ? 'ابدأ التجربة المجانية الآن' : 'Start Free Trial', onClick: () => { setOpen(false); onNavigate('register'); }, primary: true },
            ]
          : [],
      };
    }

    // 2. Plans & Pricing
    if (/(سعر|اسعار|باقه|باقات|خطه|توسع|نمو|اساسيه|اشتراك|تكلف|كم|price|plan|cost|expansion)/.test(q)) {
      const lines = (plans || []).map((p) => {
        const branchTxt = p.maxBranches === 0 ? 'غير محدود' : `${p.maxBranches || 1} فروع`;
        const usersTxt = p.maxUsers === 0 ? 'غير محدود' : `${p.maxUsers || 1} مستخدمين`;
        return `• **${p.nameAr}**: ${fmtPlan(p.monthlyUsd)} / شهرياً أو ${fmtPlan(p.annualUsd)} / سنوياً (${branchTxt}، ${usersTxt})`;
      });
      const extraNote =
        '\n\n💡 *ملاحظة:* أعلى باقة (**خطة التوسع**) تشمل جميع الموديولات بالإضافة إلى نظام **الخزينة وتوريدات وتصفية الموظفين** المتكامل.';
      return {
        text:
          lines.length > 0
            ? `💳 **الباقات والأسعار الحالية:**\n${lines.join('\n')}${extraNote}`
            : 'تتوفر 3 باقات مرنة (الأساسية، خطة النمو، وخطة التوسع) مع خصم على الاشتراك السنوي وتجربة مجانية.',
        actions: [
          {
            label: isAr ? 'اذهب لجدول الباقات' : 'View Pricing',
            onClick: () => {
              setOpen(false);
              document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
            },
            primary: true,
          },
          ...(onNavigate
            ? [{ label: isAr ? 'سجل الآن' : 'Register', onClick: () => { setOpen(false); onNavigate('register'); } }]
            : []),
        ],
      };
    }

    // 3. POS / Printer / Barcode / Shift
    if (/(كاشير|نقطه بيع|pos|باركود|طابعه|حراري|فاتوره|شفت|وردي|مرتجع)/.test(q)) {
      return {
        text:
          '🖥️ **نظام الكاشير والفواتير الذكي (POS):**\n' +
          '• شاشة كاشير سريعة تدعم قارئ الباركود (USB/بلوتوث) والميزان الإلكتروني.\n' +
          '• دعم الطابعات الحرارية المتعددة (80mm / 58mm / A4) مع اسم القائم بالبيع والقائم بالطباعة على الإيصال.\n' +
          '• إدارة الشيفتات والجرد النقدي وعزل كل موظف بشيفته.\n' +
          '• مرتجعات ذكية تعيد المخزون والحسابات لأصلها مع البحث برقم الفاتورة عبر الشيفتات.\n' +
          '• باركود على كل فاتورة لمتابعة العميل لكشف حسابه أونلاين.',
      };
    }

    // 4. Treasury, Staff, Installments, Store, Branches
    if (/(خزينه|توريد|تصفي|فرع|فروع|متجر|اقساط|قسط|موظفين|رواتب|حسابات|صيانه|فندق|حجز)/.test(q)) {
      return {
        text:
          '🏢 **أقسام وموديولات المغربي كلاود المتكاملة:**\n' +
          '• **المتجر الإلكتروني:** رابط مستقل باسم متجرك مع طلبات أونلاين ورسائل عملاء وتتبع لحظي.\n' +
          '• **الخزينة وتصفية الموظفين:** ربط التوريدات وتقرير المبالغ المستحق توريدها من كل موظف حسب الفرع (مع خطة التوسع).\n' +
          '• **إدارة الأقساط:** جدولة عقود التقسيط، تحصيل الأقساط، وطباعة إيصالات فورية.\n' +
          '• **الفروع والمخازن المتعددة:** نقل مخزني، جرد، ومراقبة فورية لكل فرع.\n' +
          '• **الموارد البشرية (HR):** رواتب، حضور وانصراف، سلف، وحوافز، بالإضافة لقسم الصيانة والحجوزات والفنادق.',
      };
    }

    // 5. Download / Mobile / Desktop / Security
    if (/(تحميل|تطبيق|اندرويد|ايفون|موبايل|ديسكتوب|كمبيوتر|انترنت|امان|download|app)/.test(q)) {
      return {
        text:
          '📱 **العمل من الجوال والكمبيوتر السحابي:**\n' +
          'النظام سحابي 100% يعمل من أي متصفح مع مزامنة لحظية آمنة على Firebase وعزل كامل لبيانات كل شركة، كما يمكنك تثبيته كتطبيق على الويندوز والهاتف (PWA / Desktop App) عبر صفحة التحميل.',
      };
    }

    // 6. Contact / WhatsApp / Support
    if (/(تواصل|دعم|واتس|رقم|هاتف|استفسار|مساعد|whatsapp|support|contact)/.test(q)) {
      return {
        text:
          '📞 **التواصل والدعم المباشر:**\nيسعدنا خدمتك في أي وقت! فريق المبيعات والدعم الفني متاح يومياً على واتساب رقم: `01124158545`.',
        actions: [
          {
            label: isAr ? 'فتح محادثة واتساب مباشرة' : 'Chat on WhatsApp',
            href: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`مرحباً، لدي استفسار عن نظام المغربي كلاود: ${rawQ}`)}`,
            primary: true,
          },
        ],
      };
    }

    // Smart Fallback matching FAQ_ITEMS-style general help
    return {
      text:
        `شكراً لاستفسارك! ✨\nيمكنني مساعدتك فوراً في معرفة:\n` +
        `1️⃣ **الباقات والأسعار** (الأساسية، النمو، التوسع)\n` +
        `2️⃣ **التجربة المجانية** وخطوات البدء\n` +
        `3️⃣ **مميزات الكاشير، الفروع، المتجر الإلكتروني، الأقساط، والخزينة**\n\n` +
        `اختر أحد الأسئلة السريعة بالأسفل أو تواصل مباشرة مع فريق الدعم عبر واتساب.`,
      actions: [
        {
          label: isAr ? 'اسأل فريق الدعم على واتساب' : 'Ask via WhatsApp',
          href: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`مرحباً، لدي هذا الاستفسار: ${rawQ}`)}`,
        },
      ],
    };
  };

  const buildStorefrontReply = (rawQ) => {
    const q = normText(rawQ);
    const fmt = formatPrice || ((n) => `${Number(n || 0)} ج.م`);

    // 1. Order tracking
    if (/(تتبع|طلب|اوردر|شحن|فين|وصل|حاله|track|order|status)/.test(q)) {
      return {
        text: '📦 يمكنك متابعة حالة طلبك لحظة بلحظة باستخدام رقم الطلب (مثال: ORD-12345) من زر **تتبع الطلب**.',
        actions: onOpenTrack
          ? [{ label: 'فتح تتبع الطلب الآن', onClick: () => { setOpen(false); onOpenTrack(); }, primary: true }]
          : [],
      };
    }

    // 2. Contact / Messages / WhatsApp
    if (/(تواصل|واتس|رقم|رساله|اداره|خدمه عملاء|عنوان|ساعات|contact)/.test(q)) {
      return {
        text: `📞 يسعدنا تواصلك مع **${storeTitle}**!\nيمكنك مراسلتنا مباشرة داخل صفحة المتجر عبر رسائل التواصل أو من خلال واتساب المتجر.`,
        actions: [
          ...(onOpenContact ? [{ label: 'فتح رسائل التواصل بالمتجر', onClick: () => { setOpen(false); onOpenContact(); }, primary: true }] : []),
          {
            label: 'تواصل واتساب المتجر',
            href: `https://wa.me/${String(storeData?.whatsapp || whatsappNumber).replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`مرحباً، لدي استفسار في متجر ${storeTitle}: ${rawQ}`)}`,
          },
        ],
      };
    }

    // 3. Payment & Delivery
    if (/(دفع|توصيل|شحن|استلام|كاش|delivery|pay)/.test(q)) {
      return {
        text: '🚚 أضف المنتجات للسلة وأكد الطلب ليصلك رقم تتبع فوري، ويمكنك اختيار التوصيل للعنوان أو الاستلام والمتابعة عبر رسائل المتجر أو واتساب.',
      };
    }

    // 4. General product list request
    if (/(منتج|منتجات|اصناف|اسعار|سعر|متاح|عروض|كتالوج|ايه عندكم|products)/.test(q) && q.split(/\s+/).length <= 5) {
      const top = (products || []).slice(0, 6);
      if (top.length === 0) {
        return { text: 'يتم تحديث منتجات المتجر حالياً — يمكنك إرسال استفسارك لإدارة المتجر مباشرة.' };
      }
      return {
        text:
          `🛍️ **أبرز المنتجات المتوفرة في ${storeTitle}:**\n` +
          top.map((p) => `• **${p.name}** — ${fmt(p.salePrice)} ${Number(p.stock || 0) > 0 ? '✅ متوفر' : '⚠️ غير متوفر حالياً'}`).join('\n') +
          `\n\n💡 اكتب اسم أي منتج تريد السؤال عنه وسأعرض لك سعره وتوافره فوراً!`,
      };
    }

    // 5. Smart product search inside store catalog
    const tokens = q.split(/\s+/).filter((tkn) => tkn.length >= 2);
    const matchedProducts = (products || []).filter((p) => {
      const hay = normText(`${p.name} ${p.category} ${p.description} ${p.sku}`);
      return hay.includes(q) || tokens.some((tkn) => hay.includes(tkn));
    });

    if (matchedProducts.length > 0) {
      const topMatches = matchedProducts.slice(0, 4);
      return {
        text:
          `🔍 **وجدت (${matchedProducts.length}) منتج مطابق لاستفسارك:**\n` +
          topMatches
            .map(
              (p) =>
                `• **${p.name}** (${p.category || 'عام'})\n  السعر: **${fmt(p.salePrice)}** • الحالة: ${Number(p.stock || 0) > 0 ? 'متوفر للطلب ✅' : 'نفذت الكمية ❌'}`
            )
            .join('\n'),
        actions: topMatches.map((p) => ({
          label: `إضافة: ${p.name}`,
          onClick: () => {
            onSelectProduct?.(p);
          },
        })),
      };
    }

    // Fallback
    return {
      text: `شكراً لتواصلك مع **${storeTitle}** ✨\nاكتب اسم المنتج الذي تبحث عنه لمعرفة سعره وتوافره، أو استخدم أزرار تتبع الطلب والتواصل السريع مع الإدارة.`,
      actions: [
        ...(onOpenContact ? [{ label: 'إرسال رسالة لإدارة المتجر', onClick: () => { setOpen(false); onOpenContact(); }, primary: true }] : []),
      ],
    };
  };

  const sendQuery = (text) => {
    const clean = String(text || '').trim();
    if (!clean || thinking) return;
    const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'user', text: clean, time: nowTime }]);
    setInput('');
    setThinking(true);

    setTimeout(() => {
      const reply = mode === 'storefront' ? buildStorefrontReply(clean) : buildWebsiteReply(clean);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: reply.text,
          actions: reply.actions || [],
          time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setThinking(false);
    }, 320);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuery(input);
  };

  return (
    <>
      {/* Floating AI Assistant Trigger Icon Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={isAr ? 'الرد الذكي والاستفسارات (AI)' : 'AI Smart Assistant'}
        className="fixed bottom-5 end-5 z-50 group flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-l from-indigo-600 via-blue-600 to-emerald-500 text-white shadow-2xl shadow-indigo-600/35 hover:scale-105 transition cursor-pointer"
      >
        <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-white/20 backdrop-blur-xs">
          <Bot className="w-4 h-4 text-white" />
          <Sparkles className="w-3 h-3 text-amber-300 absolute -top-1 -end-1 animate-pulse" />
        </span>
        <span className="text-xs font-black tracking-tight hidden sm:inline">
          {isAr ? 'الرد الذكي AI' : 'AI Assistant'}
        </span>
      </button>

      {/* Interactive AI Inquiry Chat Drawer */}
      {open && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="fixed bottom-20 end-4 sm:end-5 z-50 w-[calc(100vw-2rem)] sm:w-[390px] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[78vh] animate-fadeIn"
        >
          {/* AI Header */}
          <div className="px-4 py-3.5 bg-gradient-to-l from-indigo-700 via-blue-700 to-emerald-600 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-white" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-300 border-2 border-indigo-700 absolute -bottom-0.5 -end-0.5 animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="font-black text-sm flex items-center gap-1.5 truncate">
                  {isAr ? 'المساعد الذكي للاستفسارات' : 'AI Smart Assistant'}
                  <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[9px] font-black uppercase">AI</span>
                </div>
                <div className="text-[10px] text-blue-100 font-bold truncate">
                  {isAr ? 'رد فوري ذكي • متصل بالبيانات الحية' : 'Instant Smart Reply • Live Data'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMessages([initialGreeting])}
                title={isAr ? 'محادثة جديدة' : 'Reset Chat'}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title={isAr ? 'إغلاق' : 'Close'}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line shadow-2xs ${
                    m.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-be-sm font-bold'
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-bs-sm'
                  }`}
                >
                  {m.sender === 'ai' && (
                    <div className="flex items-center gap-1 text-[10px] font-black text-indigo-600 mb-1">
                      <Sparkles className="w-3 h-3" />
                      <span>{isAr ? 'رد الذكاء الاصطناعي' : 'AI Reply'}</span>
                    </div>
                  )}
                  <div>{m.text}</div>

                  {Array.isArray(m.actions) && m.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2 border-t border-slate-100">
                      {m.actions.map((act, idx) =>
                        act.href ? (
                          <a
                            key={idx}
                            href={act.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 ${
                              act.primary
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            <MessageCircle className="w-3 h-3" />
                            {act.label}
                          </a>
                        ) : (
                          <button
                            key={idx}
                            type="button"
                            onClick={act.onClick}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                              act.primary
                                ? 'gradient-brand-rtl text-white'
                                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                            }`}
                          >
                            {act.label}
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-slate-400 mt-0.5 px-1 font-mono">{m.time}</span>
              </div>
            ))}

            {thinking && (
              <div className="flex items-start">
                <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 text-[11px] font-bold text-indigo-600 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  <span>{isAr ? 'جاري تجهيز الرد الذكي...' : 'Thinking...'}</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Inquiry Suggestion Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendQuery(chip)}
                className="shrink-0 px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-[10px] font-extrabold cursor-pointer transition"
              >
                ✨ {chip}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-1.5 shrink-0">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isAr ? 'اكتب استفسارك هنا وسيرد عليك المساعد الذكي...' : 'Type your question here...'}
              className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              className="p-2.5 rounded-xl bg-gradient-to-l from-indigo-600 to-blue-600 text-white hover:opacity-95 disabled:opacity-40 cursor-pointer shrink-0"
              title={isAr ? 'إرسال' : 'Send'}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
