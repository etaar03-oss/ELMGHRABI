import React, { useState, useMemo } from 'react';
import {
  Store,
  Search,
  CheckCircle2,
  ShoppingCart,
  PlayCircle,
  Sparkles,
  FileText,
  ExternalLink,
  Gift,
  ShieldCheck,
  Zap,
  Puzzle,
  Trash2,
  Copy,
  Check,
  UploadCloud,
  MessageCircle,
  X,
  Clock,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { MARKETPLACE_MODULES, CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';

const OWNER_PAYMENT_NUMBER = '01124158545';
const ITEMS_PER_PAGE = 9;

const MODULE_META = {
  ecommerce: {
    en: 'Cloud E-Commerce',
    gradient: 'from-blue-50 via-cyan-50 to-emerald-50',
    accent: 'text-blue-700 bg-blue-100',
    bullets: [
      'متجر إلكتروني متزامن لحظياً مع المخزون والأسعار داخل المغربي كلاود',
      'رابط متجر خاص باسم نشاطك مع تتبع حالة الطلب للعميل لحظياً',
      'رسائل تواصل مباشرة مع العملاء وإدارة كاملة للطلبات من لوحة التحكم',
    ],
  },
  'multi-currency': {
    en: 'Multi-Currency',
    gradient: 'from-emerald-50 via-teal-50 to-blue-50',
    accent: 'text-emerald-700 bg-emerald-100',
    bullets: [
      'البيع والشراء والتحويل بأكثر من 11 عملة عربية وعالمية',
      'متابعة أسعار الصرف وتحويل الفواتير تلقائياً',
      'تقارير مالية موحدة بالعملة الأساسية للمنشأة',
    ],
  },
  installments: {
    en: 'Installment Management',
    gradient: 'from-indigo-50 via-blue-50 to-emerald-50',
    accent: 'text-indigo-700 bg-indigo-100',
    bullets: [
      'جدولة الأقساط الشهرية والأسبوعية مع حساب المقدم والمتبقي تلقائياً',
      'تنبيهات مواعيد الاستحقاق والمتأخرات وسجل التحصيل الكامل',
      'ربط مباشر بفواتير البيع وطباعة كشف حساب العميل بالباركود',
    ],
  },
  emenu: {
    en: 'Electronic Menu (QR)',
    gradient: 'from-amber-50 via-orange-50 to-rose-50',
    accent: 'text-amber-800 bg-amber-100',
    bullets: [
      'منيو إلكتروني تفاعلي للمطاعم والكافيهات يعمل بمسح كود QR',
      'تحديث الأصناف والأسعار والعروض فوراً من قائمة المنتجات',
      'استقبال طلبات الطاولات والتوصيل وإرسالها مباشرة للكاشير',
    ],
  },
  hr: {
    en: 'HR & Payroll',
    gradient: 'from-sky-50 via-blue-50 to-indigo-50',
    accent: 'text-sky-700 bg-sky-100',
    bullets: [
      'إدارة ملفات الموظفين، الرواتب، السلف، الحوافز والخصومات',
      'تسجيل الحضور والانصراف والغياب والإجازات الشهرية',
      'تقرير شامل للرواتب والقبض مربوط مباشرة بحركة الخزينة',
    ],
  },
  bookings: {
    en: 'Bookings & Calendar',
    gradient: 'from-teal-50 via-emerald-50 to-cyan-50',
    accent: 'text-teal-700 bg-teal-100',
    bullets: [
      'إدارة كاملة للحجوزات والمواعيد مع تقويم تفاعلي',
      'متابعة حالة الحجز (مؤكد / قيد الانتظار / مكتمل) وتحويله لفاتورة بضغطة واحدة',
      'لوحة مؤشرات الحجوزات اليومية والشهرية',
    ],
  },
  crm: {
    en: 'CRM Management',
    gradient: 'from-violet-50 via-purple-50 to-blue-50',
    accent: 'text-violet-700 bg-violet-100',
    bullets: [
      'متابعة العملاء المحتملين ومراحل البيع والتسويق',
      'تنظيم سجل المكالمات والمتابعات والمهام التسويقية',
      'ربط مباشر مع قاعدة العملاء والتقارير البيعية',
    ],
  },
  assets: {
    en: 'Asset Management',
    gradient: 'from-slate-50 via-blue-50 to-emerald-50',
    accent: 'text-slate-700 bg-slate-200',
    bullets: [
      'حصر جميع الأصول الثابتة والمعدات الخاصة بالمنشأة',
      'حساب الإهلاك الدوري وتاريخ الصيانة وتكلفة كل أصل',
      'ربط قيد الأصول بالتقارير المالية والميزانية',
    ],
  },
  manufacturing: {
    en: 'Manufacturing (BOM)',
    gradient: 'from-cyan-50 via-sky-50 to-indigo-50',
    accent: 'text-cyan-800 bg-cyan-100',
    bullets: [
      'إنشاء وصفات التصنيع (Bill of Materials) من المواد الخام',
      'حساب تكلفة الإنتاج للوحدة وخصم الخامات تلقائياً من المخزون',
      'متابعة أوامر الإنتاج والهالك والمخزون التام',
    ],
  },
  zatca: {
    en: 'ZATCA E-Invoicing',
    gradient: 'from-emerald-50 via-green-50 to-teal-50',
    accent: 'text-emerald-800 bg-emerald-100',
    bullets: [
      'توليد رمز QR مشفر ومتوافق مع الفاتورة الإلكترونية',
      'دعم الفواتير الضريبية القياسية والمبسطة وضريبة القيمة المضافة',
      'جاهز للطباعة الحرارية وطباعة A4',
    ],
  },
  maintenance: {
    en: 'Repair & Maintenance',
    gradient: 'from-orange-50 via-amber-50 to-yellow-50',
    accent: 'text-orange-800 bg-orange-100',
    bullets: [
      'إدارة تذاكر الصيانة، رقم السيريال، الأعطال المستلمة وحالة الإصلاح',
      'ربط قطع الغيار وتكلفة الصيانة بفواتير العملاء وكشف الحساب',
      'إظهار بيان الصيانة وتفاصيل الجهاز في الفاتورة المطبوعة',
    ],
  },
  hotels: {
    en: 'Hotels & Tourism (HMS)',
    gradient: 'from-blue-50 via-indigo-50 to-purple-50',
    accent: 'text-blue-800 bg-blue-100',
    bullets: [
      'إدارة الغرف والأجنحة والأسعار والمواسم',
      'التقويم الفندقي والباقات السياحية والحجوزات',
      'القسائم والإضافات وتقارير الإشغال',
    ],
  },
  gym: {
    en: 'Gym & Memberships',
    gradient: 'from-emerald-50 via-teal-50 to-cyan-50',
    accent: 'text-emerald-800 bg-emerald-100',
    bullets: [
      'إدارة الأعضاء وبطاقة العضوية والأنظمة الغذائية',
      'سجل القياسات الصحية وحساب مؤشر كتلة الجسم BMI',
      'الاشتراكات والباقات والفصول وتسجيل الحضور اليومي',
    ],
  },
  tasks: {
    en: 'Tasks & Reminders',
    gradient: 'from-lime-50 via-emerald-50 to-green-50',
    accent: 'text-emerald-800 bg-emerald-100',
    bullets: [
      'إسناد المهام اليومية للموظفين مع الأولويات ومواعيد التسليم',
      'متابعة نسبة الإنجاز، الملاحظات، والأرشيف والتذكيرات',
      'رؤية شاملة لأداء الفريق من مكان واحد',
    ],
  },
  projects: {
    en: 'Projects Management (PM)',
    gradient: 'from-fuchsia-50 via-pink-50 to-rose-50',
    accent: 'text-fuchsia-800 bg-fuchsia-100',
    bullets: [
      'إدارة المشاريع عبر القوائم ولوحة التقدم (Kanban)',
      'تتبع مصاريف وإيرادات كل مشروع ومقارنة الربحية',
      'توزيع المهام بين فرق العمل ومتابعة التسليم',
    ],
  },
  api: {
    en: 'REST API Integration',
    gradient: 'from-slate-100 via-zinc-50 to-blue-50',
    accent: 'text-slate-800 bg-slate-200',
    bullets: [
      'مفاتيح API وWebhooks لربط المتاجر وتطبيقات الجوال والأنظمة الخارجية',
      'مزامنة لحظية للمنتجات والمبيعات والمخزون',
      'توثيق تقني كامل وسجل طلبات الربط',
    ],
  },
  multi_branches: {
    en: 'Multi-Branch & Stores',
    gradient: 'from-blue-50 via-sky-50 to-cyan-50',
    accent: 'text-blue-700 bg-blue-100',
    bullets: [
      'إضافة عدة فروع ومخازن بإعدادات وفواتير مستقلة لكل فرع',
      'نقل المخزون بين الفروع ومراقبة مبيعات وأرصدة كل فرع',
      'تخصيص الموظفين والصلاحيات على مستوى كل فرع',
    ],
  },
  multi_printers: {
    en: 'Multi-Printer & Kitchen',
    gradient: 'from-emerald-50 via-teal-50 to-cyan-50',
    accent: 'text-teal-700 bg-teal-100',
    bullets: [
      'ربط أكثر من طابعة (كاشير، مطبخ، باركود، شبكة LAN/USB)',
      'توجيه تلقائي لطباعة الطلبات والأقسام على الطابعة المخصصة',
      'دعم الطباعة الحرارية السريعة 80mm و 58mm',
    ],
  },
  realestate: {
    en: 'Real Estate & Property Investment',
    gradient: 'from-amber-50 via-orange-50 to-emerald-50',
    accent: 'text-amber-800 bg-amber-100',
    bullets: [
      'إدارة المشاريع والأبراج والوحدات (شقق، فيلات، محلات، أراضي) وحالات الإشغال',
      'عقود البيع والتمليك والأقساط وعقود الإيجار وتحصيل الدفعات والعربون والوسطاء',
      'ربط تلقائي بالخزينة وتصفية الموظفين والمصاريف وتقارير الربح والخسارة وتخصيص الصفحات',
    ],
  },
  solar: {
    en: 'Solar Energy Systems Pro',
    gradient: 'from-yellow-50 via-amber-50 to-orange-50',
    accent: 'text-amber-900 bg-amber-100',
    bullets: [
      'حاسبة الأحمال الشمسية الهندسية لتحديد الألواح والإنفرتر والبطاريات والوفر وفترة الاسترداد',
      'المعاينات الفنية، عقود التوريد والتركيب وسحب المخزون، الضمانات والسيريال، ومراقبة الإنتاج (kWh)',
      'ربط كامل مع الأقساط والخزينة والمصاريف والمشاريع وتقارير الربح والخسارة مع تشغيل/غلق أي صفحة',
    ],
  },
  salons: {
    en: 'Salon, Barber & Beauty Supplies Pro',
    gradient: 'from-pink-50 via-rose-50 to-fuchsia-50',
    accent: 'text-rose-800 bg-rose-100',
    bullets: [
      'حجوزات المواعيد والكراسي وأجنحة العرائس + كاشير سريع للخدمات وبيع مستلزمات الكوافير والتجميل',
      'إدارة مخزون الصبغات والبروتين والأدوات مع خصم الخامات المستهلكة بالجلسات وحساب عمولات المتخصصين',
      'باقات العرائس، مصروفات الكوافير، ربط كامل بالخزينة والربح والخسارة مع إمكانية تشغيل القسم لوحده',
    ],
  },
};

function resolveModuleTab(modId) {
  if (modId === 'installments') return 'installments';
  if (modId === 'emenu') return 'emenu';
  if (modId === 'bookings') return 'bookings';
  if (modId === 'hr') return 'hr-payroll';
  if (modId === 'multi_branches') return 'branches';
  if (modId === 'multi_printers') return 'printers';
  if (modId === 'realestate') return 'realestate-dashboard';
  if (modId === 'solar') return 'solar-dashboard';
  if (modId === 'salons') return 'salon-dashboard';
  return `addon-${modId}`;
}

export function MarketplacePage({ onSelectTab }) {
  const {
    settings,
    plans,
    isSuperAdmin,
    toggleModule,
    startModuleTrial,
    checkoutMarketplaceCart,
    trialLabels,
    showToast,
    lang,
    t,
  } = useApp();

  const [view, setView] = useState('market'); // 'market' | 'active' | 'invoices' | 'cart'
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [cartIds, setCartIds] = useState([]);
  const [explainMod, setExplainMod] = useState(null);

  // Cart checkout state
  const [payMethod, setPayMethod] = useState('فودافون كاش / المحافظ (01124158545)');
  const [copied, setCopied] = useState(false);
  const [receiptName, setReceiptName] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState('');
  const [cartNotes, setCartNotes] = useState('');
  const [submittingCart, setSubmittingCart] = useState(false);
  const [cartSuccessInv, setCartSuccessInv] = useState(null);

  const sub = settings.subscription || {};
  const enabled = sub.enabledModules || [];
  const moduleTrials = sub.moduleTrials || {};
  const moduleInvoices = sub.moduleInvoices || [];
  const currentPlan = plans.find((p) => p.id === sub.planId) || plans[0];
  const allowedByPlan = sub.allowedModules ?? currentPlan?.allowedModules ?? [];
  const activeCurrency = CURRENCIES.find((c) => c.code === (settings.currency || 'EGP')) || CURRENCIES[0];

  const getTrialInfo = (modId) => {
    const info = moduleTrials[modId];
    if (!info?.expiresAt) return null;
    const msLeft = new Date(info.expiresAt).getTime() - Date.now();
    if (msLeft <= 0) return { expired: true, daysLeft: 0 };
    return { expired: false, daysLeft: Math.max(1, Math.ceil(msLeft / 86400000)), endDate: info.endDate };
  };

  const isModActiveForPlan = (modId) => {
    const trialInfo = getTrialInfo(modId);
    const hasTrial = Boolean(trialInfo && !trialInfo.expired);
    return isSuperAdmin || allowedByPlan.includes(modId) || hasTrial;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MARKETPLACE_MODULES.filter((m) => {
      const matchView = view === 'active' ? isModActiveForPlan(m.id) : true;
      const meta = MODULE_META[m.id];
      const matchQ =
        !q ||
        m.nameAr.toLowerCase().includes(q) ||
        m.desc.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (meta?.en || '').toLowerCase().includes(q);
      return matchView && matchQ;
    });
  }, [search, view, enabled, allowedByPlan, moduleTrials, isSuperAdmin]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedModules =
    view === 'market' && !search.trim()
      ? filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE)
      : filtered;

  const cartModules = MARKETPLACE_MODULES.filter((m) => cartIds.includes(m.id));
  const cartTotalUsd = cartModules.reduce((s, m) => s + Number(m.priceUsd || 0), 0);

  const toggleCartItem = (mod) => {
    setCartSuccessInv(null);
    if (cartIds.includes(mod.id)) {
      setCartIds((prev) => prev.filter((id) => id !== mod.id));
      showToast(t(`تمت إزالة "${mod.nameAr}" من السلة`, `Removed from cart`));
    } else {
      setCartIds((prev) => [...prev, mod.id]);
      showToast(t(`تمت إضافة "${mod.nameAr}" للسلة بنجاح!`, `Added "${mod.nameAr}" to cart!`));
    }
  };

  const handleStartFreeTrial = async (mod) => {
    await startModuleTrial?.(mod);
  };

  const handleOpenModule = (modId) => {
    if (onSelectTab) {
      onSelectTab(resolveModuleTab(modId));
    }
  };

  const handleCopyPayNumber = () => {
    navigator.clipboard?.writeText(OWNER_PAYMENT_NUMBER);
    setCopied(true);
    showToast(t(`تم نسخ الرقم ${OWNER_PAYMENT_NUMBER}`, `Copied ${OWNER_PAYMENT_NUMBER}`));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReceiptUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptName(file.name);
    if (file.type.startsWith('image/') && file.size < 1800000) {
      const reader = new FileReader();
      reader.onload = () => setReceiptDataUrl(String(reader.result || ''));
      reader.readAsDataURL(file);
    } else {
      setReceiptDataUrl('');
    }
  };

  const handleCartCheckout = async (e) => {
    e.preventDefault();
    if (!cartModules.length) return;
    setSubmittingCart(true);
    try {
      const inv = await checkoutMarketplaceCart?.(cartModules, {
        paymentMethod: payMethod,
        receiptName: receiptName || 'طلب تفعيل إضافات السوق',
        receiptDataUrl,
        note: cartNotes,
      });
      setCartSuccessInv(inv);
      setCartIds([]);
      setReceiptName('');
      setReceiptDataUrl('');
      setCartNotes('');
    } finally {
      setSubmittingCart(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Cash Cloud Style Hero Banner (Green-to-Blue RTL Gradient) */}
      <div className="rounded-3xl gradient-brand-rtl p-6 sm:p-8 text-white shadow-lg flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-black tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            ELMGHRABI APPS
          </span>
          <h1 className="text-2xl sm:text-3xl font-black">
            {t('سوق المغربي كلاود Marketplace', 'ELMGHRABI Marketplace')}
          </h1>
          <p className="text-xs sm:text-sm text-blue-50/95">
            {t(
              'اكتشف إضافات وموديولات المغربي كلاود، وجرّبها مجاناً أو فعّل ما يناسبك خلال ثوانٍ.',
              'Discover ELMGHRABI modules, try them for free, and activate what fits your business in seconds.'
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-extrabold">
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 border border-white/20">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              {t('تفعيل فوري', 'Instant Activation')}
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 border border-white/20">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              {t('آمن وموثوق', 'Safe & Reliable')}
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 border border-white/20">
              <Puzzle className="w-3.5 h-3.5 text-cyan-200" />
              {t('موديولات جاهزة للتجربة', 'Trial-Ready Modules')}
            </span>
          </div>
        </div>

        {/* Left Decorative Frosted Card Mockup */}
        <div className="hidden md:flex w-60 h-32 rounded-3xl bg-white/15 border border-white/25 backdrop-blur p-4 items-center justify-center relative shadow-inner">
          <div className="w-14 h-14 rounded-2xl bg-white/25 flex items-center justify-center shadow">
            <Store className="w-7 h-7 text-white" />
          </div>
          <span className="absolute top-3 end-4 w-7 h-7 rounded-full bg-white/25 flex items-center justify-center text-xs font-black">
            ✓
          </span>
          <span className="absolute bottom-3 start-4 w-7 h-7 rounded-full bg-white/25 flex items-center justify-center text-xs font-black">
            ★
          </span>
        </div>
      </div>

      {/* 2. 4-Tab Bar (السوق | الموديولات المفعّلة | فواتير | السلة) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-2.5 flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="أقسام سوق الإضافات" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setView('market');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              view === 'market'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Store className="w-4 h-4" />
            {t('السوق', 'Marketplace')}
          </button>

          <button
            type="button"
            onClick={() => setView('active')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              view === 'active'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {t('الموديولات المفعّلة', 'Enabled Modules')}
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                view === 'active' ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {MARKETPLACE_MODULES.filter((m) => isModActiveForPlan(m.id)).length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setView('invoices')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              view === 'invoices'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-4 h-4" />
            {t('فواتير', 'Invoices')}
            {moduleInvoices.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  view === 'invoices' ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {moduleInvoices.length}
              </span>
            )}
          </button>
        </nav>

        {/* Left Cart Pill */}
        <button
          type="button"
          onClick={() => setView('cart')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            view === 'cart'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
          }`}
        >
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center ${
              view === 'cart' ? 'bg-white/20 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
          </span>
          <span>{t('السلة', 'Cart')}</span>
          {cartIds.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
              {cartIds.length}
            </span>
          )}
        </button>
      </div>

      {/* 3. Full-Width Search Box (shown in market & active tabs) */}
      {(view === 'market' || view === 'active') && (
        <div className="relative bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-4" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t('ابحث عن تطبيق...', 'Search for an app or module...')}
            className="w-full ps-11 pe-10 py-3 rounded-2xl text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute top-1/2 -translate-y-1/2 end-3 w-6 h-6 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* 4. INVOICES VIEW (فواتير) */}
      {view === 'invoices' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-black text-slate-900">
                {t('فواتير سوق الإضافات والتجارب المجانية', 'Marketplace Invoices & Trials')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  'سجل كامل بجميع الموديولات التي قمت بتجربتها مجاناً أو طلب تفعيلها من السلة.',
                  'History of all free trials and purchased add-on modules.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setView('market')}
              className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-extrabold cursor-pointer"
            >
              {t('العودة للسوق', 'Back to Marketplace')}
            </button>
          </div>

          {moduleInvoices.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-8 text-center space-y-2">
              <FileText className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-black text-slate-700">
                {t('لا توجد فواتير موديولات حتى الآن', 'No module invoices yet')}
              </div>
              <p className="text-xs text-slate-500">
                {t(
                  'يمكنك تجربة أي موديول مجاناً لمدة 7 أيام أو إضافته للسلة لطلب التفعيل الدائم.',
                  'Try any module free for 7 days or add modules to cart to activate.'
                )}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-black">
                    <th className="py-3 px-3">{t('رقم الفاتورة', 'Invoice #')}</th>
                    <th className="py-3 px-3">{t('النوع', 'Type')}</th>
                    <th className="py-3 px-3">{t('الموديولات', 'Modules')}</th>
                    <th className="py-3 px-3">{t('الإجمالي', 'Total')}</th>
                    <th className="py-3 px-3">{t('التاريخ', 'Date')}</th>
                    <th className="py-3 px-3">{t('الحالة', 'Status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {moduleInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-mono font-bold text-slate-800">{inv.id}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                            inv.type === 'trial'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {inv.type === 'trial' ? t(trialLabels.moduleTrialBadgeAr, trialLabels.moduleTrialBadgeEn) : t('طلب شراء', 'Purchase')}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        {(inv.items || []).map((i) => i.nameAr).join('، ')}
                      </td>
                      <td className="py-3 px-3 font-mono font-black text-blue-600">
                        ${Number(inv.totalUsd || 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500">{inv.date}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                            inv.status === 'active' || inv.status === 'approved'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-300 text-slate-900'
                          }`}
                        >
                          {inv.status === 'active'
                            ? t('تجربة نشطة', 'Active Trial')
                            : inv.status === 'approved'
                            ? t('مفعّل ومدفوع', 'Paid & Active')
                            : t('بانتظار التأكيد', 'Pending Review')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 5. CART & CHECKOUT VIEW (السلة) */}
      {view === 'cart' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-emerald-600" />
                {t('سلة إضافات سوق المغربي كلاود', 'Marketplace Cart')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('راجع الموديولات المختارة وأرسل طلب التفعيل أو التحويل المباشر.', 'Review selected modules and submit activation request.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setView('market')}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t('إضافة مزيد من الموديولات', 'Browse More Apps')}
            </button>
          </div>

          {cartSuccessInv ? (
            <div className="max-w-lg mx-auto text-center space-y-4 py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-xl font-black text-slate-900">
                {t('تم إرسال طلب تفعيل الإضافات بنجاح!', 'Add-ons Request Submitted!')}
              </h3>
              <p className="text-xs text-slate-500">
                {t(
                  `تم تسجيل فاتورة رقم ${cartSuccessInv.id} بقيمة $${cartSuccessInv.totalUsd} وإرسالها للإدارة للتفعيل الفوري.`,
                  `Invoice ${cartSuccessInv.id} ($${cartSuccessInv.totalUsd}) sent to Super Admin.`
                )}
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <a
                  href={`https://wa.me/201124158545?text=${encodeURIComponent(
                    `السلام عليكم، أرسلت طلب تفعيل إضافات السوق (${(cartSuccessInv.items || [])
                      .map((i) => i.nameAr)
                      .join('، ')}) بقيمة $${cartSuccessInv.totalUsd} لمنشأة: ${settings.businessName}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black"
                >
                  <MessageCircle className="w-4 h-4" />
                  {t(`تأكيد سريع عبر واتساب (${OWNER_PAYMENT_NUMBER})`, 'Confirm via WhatsApp')}
                </a>
                <button
                  type="button"
                  onClick={() => setView('invoices')}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-extrabold text-slate-700 cursor-pointer"
                >
                  {t('عرض الفواتير', 'View Invoices')}
                </button>
              </div>
            </div>
          ) : cartModules.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-8 text-center space-y-3">
              <ShoppingCart className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-black text-slate-700">{t('السلة فارغة حالياً', 'Your cart is empty')}</div>
              <p className="text-xs text-slate-500">
                {t(
                  'اضغط على «أضف للسلة» في أي موديول أو «جرب مجانًا» للبدء فوراً بتجربة 7 أيام مجانية.',
                  'Click Add to Cart on any module or Try Free for 7 days.'
                )}
              </p>
              <button
                type="button"
                onClick={() => setView('market')}
                className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer"
              >
                {t('استعراض السوق الآن', 'Explore Marketplace')}
              </button>
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Items List */}
              <div className="lg:col-span-7 space-y-3">
                {cartModules.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/60"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-2xl shrink-0">
                        {m.icon}
                      </span>
                      <div>
                        <div className="text-sm font-black text-slate-900">{m.nameAr}</div>
                        <div className="text-xs text-slate-500">{m.category}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-blue-600 text-sm">
                        ${Number(m.priceUsd).toFixed(2)} / شهري
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCartItem(m)}
                        className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                        title={t('إزالة', 'Remove')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Payment Summary Box */}
              <form
                onSubmit={handleCartCheckout}
                className="lg:col-span-5 rounded-2xl bg-emerald-50/50 border border-emerald-200 p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-emerald-200/70 pb-3">
                  <span className="text-xs font-extrabold text-slate-700">{t('الإجمالي الشهري:', 'Monthly Total:')}</span>
                  <div className="text-end">
                    <div className="text-xl font-black text-emerald-700">${cartTotalUsd.toFixed(2)} / شهري</div>
                    <div className="text-[11px] text-slate-500 font-bold">
                      ≈ {Math.round(cartTotalUsd * activeCurrency.rateFromUsd).toLocaleString('ar-EG')} {activeCurrency.symbol}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-emerald-200 p-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-slate-500 font-bold">{t('رقم التحويل (فودافون/اتصالات/إنستاباي)', 'Transfer Account')}</div>
                    <div dir="ltr" className="font-mono font-black text-slate-900 text-sm mt-0.5">
                      {OWNER_PAYMENT_NUMBER}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyPayNumber}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-black text-xs cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? t('تم النسخ', 'Copied') : t('نسخ', 'Copy')}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('وسيلة الدفع', 'Payment Method')}
                  </label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none"
                  >
                    <option>فودافون كاش / المحافظ (01124158545)</option>
                    <option>اتصالات كاش e& money (01124158545)</option>
                    <option>إنستاباي InstaPay (01124158545)</option>
                  </select>
                </div>

                <label className="block rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-white p-3.5 text-center cursor-pointer">
                  <UploadCloud className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
                  <div className="text-xs font-bold text-slate-700">
                    {receiptName ? receiptName : t('رفع صورة إشعار الدفع (اختياري)', 'Upload Receipt (Optional)')}
                  </div>
                  <input type="file" accept="image/*,.pdf" onChange={handleReceiptUpload} className="hidden" />
                </label>

                <textarea
                  rows={2}
                  value={cartNotes}
                  onChange={(e) => setCartNotes(e.target.value)}
                  placeholder={t('ملاحظات أو رقم المحوّل منه...', 'Sender phone or notes...')}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs outline-none"
                />

                <button
                  type="submit"
                  disabled={submittingCart}
                  className="w-full py-3 rounded-xl gradient-brand-rtl text-white text-xs sm:text-sm font-black shadow-md cursor-pointer disabled:opacity-50"
                >
                  {submittingCart ? t('جاري الإرسال...', 'Submitting...') : t('✓ تأكيد وإرسال طلب التفعيل', '✓ Confirm & Submit Request')}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* 6. 3-Column Module Cards Grid (السوق أو الموديولات المفعّلة) */}
      {(view === 'market' || view === 'active') && (
        <>
          {paginatedModules.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2">
              <Store className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-black text-slate-800">
                {view === 'active'
                  ? t('لا توجد موديولات مفعّلة حتى الآن', 'No enabled modules yet')
                  : t('لم يتم العثور على موديولات مطابقة للبحث', 'No matching modules found')}
              </div>
              {view === 'active' && (
                <button
                  type="button"
                  onClick={() => setView('market')}
                  className="mt-2 px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer"
                >
                  {t('استعراض السوق والتجربة المجانية', 'Browse & Try Modules Free')}
                </button>
              )}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {paginatedModules.map((mod) => {
                const trial = getTrialInfo(mod.id);
                const hasActiveTrial = Boolean(trial && !trial.expired);
                const isInPlan = isSuperAdmin || allowedByPlan.includes(mod.id);
                const isActive = isInPlan || hasActiveTrial;
                const isInCart = cartIds.includes(mod.id);
                const meta = MODULE_META[mod.id] || {
                  en: 'Add-on Module',
                  gradient: 'from-slate-50 via-blue-50 to-emerald-50',
                  accent: 'text-blue-700 bg-blue-100',
                  bullets: [mod.desc],
                };

                return (
                  <article
                    key={mod.id}
                    className={`bg-white rounded-3xl border shadow-xs flex flex-col justify-between overflow-hidden transition hover:shadow-md ${
                      isActive ? 'border-emerald-400 ring-1 ring-emerald-400/20' : 'border-slate-200/80'
                    }`}
                  >
                    <div>
                      {/* Rich Cash-Cloud Style Card Top Illustration Header */}
                      <div className={`bg-gradient-to-br ${meta.gradient} p-4 border-b border-slate-100 relative`}>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 border border-slate-200/60 text-[10px] font-black text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            المغربي كلاود
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${meta.accent}`}>
                            {mod.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-slate-200/60 flex items-center justify-center text-3xl shrink-0">
                            {mod.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-black text-slate-900 truncate">{mod.nameAr}</div>
                            <div className="text-[11px] font-bold text-slate-500 font-mono truncate">{meta.en}</div>
                            {trial && !trial.expired && isActive ? (
                              <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                                <Clock className="w-2.5 h-2.5" />
                                تجربة مجانية: متبقي {trial.daysLeft} يوم
                              </span>
                            ) : isActive ? (
                              <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                                ✓ مفعّل بالنظام
                              </span>
                            ) : isInPlan ? (
                              <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black">
                                مشمول بباقتك
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-5 pb-3 space-y-2.5">
                        <h3 className="font-black text-base text-slate-900">{mod.nameAr}</h3>
                        <p className="text-xs text-slate-500 leading-relaxed min-h-[38px]">{mod.desc}</p>
                        <div className="pt-1 flex items-baseline gap-1">
                          <span className="text-lg font-black text-slate-900 font-mono">
                            ${Number(mod.priceUsd).toFixed(2)}
                          </span>
                          <span className="text-xs font-bold text-slate-500">/ {t('شهري', 'Monthly')}</span>
                        </div>
                      </div>
                    </div>

                    {/* 3-Button Footer Matching Cash Cloud (/apps) */}
                    <div className="p-4 pt-2 flex flex-wrap items-center gap-2">
                      {isActive ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenModule(mod.id)}
                            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            {t('فتح الموديول', 'Open Module')}
                          </button>

                          {!isInPlan ? (
                            <button
                              type="button"
                              onClick={() => toggleCartItem(mod)}
                              className={`py-2.5 px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                                isInCart
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-blue-600 hover:bg-blue-700 text-white'
                              }`}
                            >
                              {isInCart ? t('في السلة ✓', 'In Cart') : t('جدد الآن', 'Buy / Renew')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleModule(mod.id)}
                              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 text-xs font-extrabold cursor-pointer"
                            >
                              {t('تعطيل', 'Disable')}
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleCartItem(mod)}
                            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                              isInCart
                                ? 'bg-slate-900 text-white'
                                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                            }`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            {isInCart ? t('في السلة ✓', 'In Cart ✓') : t('أضف للسلة', 'Add to Cart')}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              isInPlan ? toggleModule(mod.id) : handleStartFreeTrial(mod)
                            }
                            className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                          >
                            <Gift className="w-3.5 h-3.5 text-emerald-600" />
                            {isInPlan
                              ? t('تفعيل فوري', 'Activate Free')
                              : t(`جرب مجانًا (${trialLabels.modDaysTextAr})`, `Try Free (${trialLabels.moduleDays}d)`)}
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => setExplainMod(mod)}
                        className="py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <PlayCircle className="w-3.5 h-3.5 text-blue-600" />
                        {t('شرح', 'Guide')}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination « 1 2 » matching Cash Cloud */}
          {view === 'market' && !search.trim() && totalPages > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-600 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setPage(num);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`w-9 h-9 rounded-xl text-xs font-black cursor-pointer ${
                    safePage === num
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-600 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Module Explanation Modal (شرح) */}
      {explainMod && (() => {
        const meta = MODULE_META[explainMod.id] || { en: 'Module', bullets: [explainMod.desc] };
        const isActive = enabled.includes(explainMod.id);
        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setExplainMod(null)}
          >
            <div
              className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-2xl">
                    {explainMod.icon}
                  </span>
                  <div>
                    <h3 className="text-base font-black text-slate-900">{explainMod.nameAr}</h3>
                    <div className="text-xs text-slate-500 font-mono">
                      {meta.en} • ${Number(explainMod.priceUsd).toFixed(2)} / شهري
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setExplainMod(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{explainMod.desc}</p>

              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 space-y-2">
                <div className="text-xs font-black text-slate-900">{t('أبرز مميزات الموديول داخل المغربي كلاود:', 'Key Highlights:')}</div>
                <ul className="space-y-2 text-xs text-slate-700">
                  {meta.bullets.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                {isActive ? (
                  <button
                    type="button"
                    onClick={() => {
                      const id = explainMod.id;
                      setExplainMod(null);
                      handleOpenModule(id);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {t('فتح الموديول الآن', 'Open Module Now')}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        const mod = explainMod;
                        setExplainMod(null);
                        await handleStartFreeTrial(mod);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Gift className="w-4 h-4" />
                      {t(trialLabels.moduleTrialBtnAr, trialLabels.moduleTrialBtnEn)}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleCartItem(explainMod);
                        setExplainMod(null);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {t('أضف للسلة', 'Add to Cart')}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
