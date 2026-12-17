import React, { useState, useMemo } from 'react';
import {
  QrCode,
  UtensilsCrossed,
  Palette,
  Smartphone,
  Copy,
  Check,
  Printer,
  Share2,
  Plus,
  Search,
  Star,
  Eye,
  EyeOff,
  ShoppingBag,
  MessageCircle,
  ExternalLink,
  X,
  Flame,
  Clock,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const THEME_COLORS = [
  { id: 'emerald', name: 'أخضر كلاود', hex: '#05b874' },
  { id: 'amber', name: 'كهرماني مطاعم', hex: '#d97706' },
  { id: 'rose', name: 'أحمر شيف', hex: '#e11d48' },
  { id: 'indigo', name: 'أزرق ملكي', hex: '#4f46e5' },
  { id: 'teal', name: 'فيروزي كافيه', hex: '#0d9488' },
  { id: 'slate', name: 'أسود فاخر', hex: '#0f172a' },
];

const DEFAULT_MENU_CONFIG = {
  published: true,
  title: '',
  subtitle: 'أشهى المأكولات والمشروبات الطازجة يومياً — اطلب مباشرة من طاولتك',
  whatsapp: '201124158545',
  brandColor: '#05b874',
  layout: 'grid', // 'grid' | 'list'
  showPrices: true,
  showOutOfStock: false,
  enableWhatsappOrder: true,
  currencyNote: 'الأسعار شاملة الضريبة',
  itemOverrides: {}, // { [productId]: { hidden, unavailable, featured, desc, calories, prepMins, emoji } }
};

export function DigitalMenuPage() {
  const {
    products,
    settings,
    addonData,
    saveAddonRecord,
    saveProduct,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const savedRecord = (addonData?.emenu || []).find((r) => r.id === 'emenu-config');
  const [config, setConfig] = useState(() => ({
    ...DEFAULT_MENU_CONFIG,
    title: settings?.businessName || 'ELMGHRABI Cafe & Restaurant',
    whatsapp: (settings?.phone || '201124158545').replace(/[^0-9]/g, '') || '201124158545',
    ...(savedRecord?.config || {}),
  }));

  const [activeTab, setActiveTab] = useState('qr'); // qr | items | theme | preview
  const [tableNo, setTableNo] = useState('');
  const [copied, setCopied] = useState(false);

  // Items manager filters
  const [itemSearch, setItemSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');

  // Quick Add Menu Dish modal
  const [showAddDish, setShowAddDish] = useState(false);
  const [dishName, setDishName] = useState('');
  const [dishCat, setDishCat] = useState('المشروبات الساخنة');
  const [dishPrice, setDishPrice] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishEmoji, setDishEmoji] = useState('🍽️');

  // Interactive Mobile Preview state
  const [previewCat, setPreviewCat] = useState('all');
  const [previewSearch, setPreviewSearch] = useState('');
  const [previewCart, setPreviewCart] = useState([]);
  const [fullScreenPreview, setFullScreenPreview] = useState(false);

  const persistConfig = async (nextConfig, notify = true) => {
    setConfig(nextConfig);
    await saveAddonRecord('emenu', {
      id: 'emenu-config',
      config: nextConfig,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    if (notify) showToast(t('تم حفظ إعدادات المنيو الإلكتروني بنجاح', 'Digital Menu settings saved'));
  };

  const slug = useMemo(() => {
    const base = (settings?.businessName || 'elmghrabi')
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return encodeURIComponent(base || 'elmghrabi');
  }, [settings?.businessName]);

  const publicMenuUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://etaar03-oss.github.io/ELMGHRABI/';
    const cleanBase = origin.endsWith('/') ? origin : `${origin}/`;
    return `${cleanBase}?menu=${slug}${tableNo ? `&table=${encodeURIComponent(tableNo)}` : ''}`;
  }, [slug, tableNo]);

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=${encodeURIComponent(publicMenuUrl)}`;

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category || 'عام'));
    return ['all', ...Array.from(set)];
  }, [products]);

  const enrichedItems = useMemo(() => {
    return products.map((p) => {
      const ov = config.itemOverrides?.[p.id] || {};
      return {
        ...p,
        menuHidden: Boolean(ov.hidden),
        menuUnavailable: Boolean(ov.unavailable) || Number(p.stock ?? 1) <= 0,
        menuFeatured: Boolean(ov.featured),
        menuDesc: ov.desc || p.description || '',
        menuCalories: ov.calories || '',
        menuPrep: ov.prepMins || '',
        menuEmoji: ov.emoji || '🍽️',
      };
    });
  }, [products, config.itemOverrides]);

  const updateItemOverride = async (productId, patch) => {
    const current = config.itemOverrides?.[productId] || {};
    const nextConfig = {
      ...config,
      itemOverrides: {
        ...(config.itemOverrides || {}),
        [productId]: { ...current, ...patch },
      },
    };
    await persistConfig(nextConfig, false);
  };

  const handleAddDish = async (e) => {
    e.preventDefault();
    if (!dishName.trim() || !dishPrice) return;
    const saved = await saveProduct({
      name: dishName.trim(),
      sku: `MENU-${Date.now().toString().slice(-4)}`,
      category: dishCat.trim() || 'الأطباق الرئيسية',
      salePrice: Number(dishPrice),
      costPrice: Math.round(Number(dishPrice) * 0.45),
      stock: 999,
      unit: 'وجبة',
      warehouse: 'المطبخ الرئيسي',
      description: dishDesc.trim(),
    });
    if (saved?.id) {
      await updateItemOverride(saved.id, { desc: dishDesc.trim(), emoji: dishEmoji });
    }
    setDishName('');
    setDishPrice('');
    setDishDesc('');
    setShowAddDish(false);
    showToast(t('تمت إضافة الصنف للمنيو الإلكتروني بنجاح', 'Dish added to Digital Menu'));
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(publicMenuUrl);
    setCopied(true);
    showToast(t('تم نسخ رابط المنيو الإلكتروني', 'Menu link copied'));
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrintQrCard = () => {
    const win = window.open('', '_blank', 'width=520,height=700');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>QR Menu - ${config.title}</title>
      <style>
        body { font-family: Tahoma, Arial, sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; background:#f8fafc; }
        .card { width: 340px; background:#fff; border: 3px solid ${config.brandColor}; border-radius:24px; padding:28px; text-align:center; box-shadow:0 12px 30px rgba(0,0,0,0.08); }
        .badge { display:inline-block; background:${config.brandColor}; color:#fff; padding:6px 18px; border-radius:999px; font-weight:bold; font-size:13px; margin-bottom:14px; }
        h1 { margin:0 0 6px; font-size:22px; color:#0f172a; }
        p { margin:0 0 18px; font-size:12px; color:#64748b; }
        .qr { padding:12px; border:2px dashed ${config.brandColor}; border-radius:18px; display:inline-block; background:#fff; }
        .qr img { width:220px; height:220px; display:block; }
        .table { margin-top:14px; font-size:16px; font-weight:900; color:${config.brandColor}; }
        .footer { margin-top:16px; font-size:11px; color:#94a3b8; }
      </style></head><body>
      <div class="card">
        <div class="badge">امسح الكود لعرض المنيو الإلكتروني</div>
        <h1>${config.title || 'ELMGHRABI'}</h1>
        <p>${config.subtitle || ''}</p>
        <div class="qr"><img src="${qrImageUrl}" alt="QR Code" /></div>
        ${tableNo ? `<div class="table">طاولة رقم: ${tableNo}</div>` : ''}
        <div class="footer">Powered by ELMGHRABI Cloud</div>
      </div>
      <script>window.onload = () => setTimeout(() => window.print(), 400);</script>
      </body></html>
    `);
    win.document.close();
  };

  // Preview visible items
  const previewItems = useMemo(() => {
    return enrichedItems.filter((item) => {
      if (item.menuHidden) return false;
      if (!config.showOutOfStock && item.menuUnavailable) return false;
      if (previewCat !== 'all' && (item.category || 'عام') !== previewCat) return false;
      if (previewSearch.trim()) {
        const q = previewSearch.trim().toLowerCase();
        if (!(item.name || '').toLowerCase().includes(q) && !(item.menuDesc || '').toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [enrichedItems, config.showOutOfStock, previewCat, previewSearch]);

  const addToPreviewCart = (item) => {
    setPreviewCart((prev) => {
      const exists = prev.find((c) => c.id === item.id);
      if (exists) return prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { id: item.id, name: item.name, price: Number(item.salePrice || 0), qty: 1 }];
    });
  };

  const previewCartTotal = previewCart.reduce((s, c) => s + c.price * c.qty, 0);

  const sendWhatsappOrder = () => {
    const lines = previewCart.map((c) => `• ${c.name} × ${c.qty} = ${formatMoney(c.price * c.qty)}`).join('\n');
    const msg = encodeURIComponent(
      `طلب جديد من المنيو الإلكتروني (${config.title})${tableNo ? `\nطاولة رقم: ${tableNo}` : ''}\n\n${lines}\n\nالإجمالي: ${formatMoney(previewCartTotal)}`
    );
    window.open(`https://wa.me/${config.whatsapp || '201124158545'}?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  // Reusable Mobile Phone Preview Component
  const renderMobilePreview = () => (
    <div className="mx-auto w-full max-w-[340px] bg-slate-900 rounded-[36px] p-3 shadow-2xl border-4 border-slate-800">
      <div className="bg-slate-50 rounded-[26px] overflow-hidden flex flex-col h-[600px]">
        {/* Mobile Header */}
        <div style={{ backgroundColor: config.brandColor }} className="p-4 text-white space-y-2 shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-black text-base leading-tight">{config.title || settings?.businessName || 'ELMGHRABI'}</div>
              <div className="text-[10px] opacity-90">{config.subtitle}</div>
            </div>
            {tableNo && (
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black">
                {t('طاولة', 'Table')} #{tableNo}
              </span>
            )}
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
            <input
              value={previewSearch}
              onChange={(e) => setPreviewSearch(e.target.value)}
              placeholder={t('ابحث في المنيو...', 'Search menu...')}
              className="w-full ps-8 pe-3 py-1.5 rounded-xl bg-white text-slate-800 text-[11px] font-bold outline-none"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-1.5 overflow-x-auto px-3 py-2 bg-white border-b border-slate-100 shrink-0">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setPreviewCat(cat)}
              style={previewCat === cat ? { backgroundColor: config.brandColor, color: '#fff' } : {}}
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold whitespace-nowrap cursor-pointer ${
                previewCat === cat ? '' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {cat === 'all' ? t('الكل', 'All') : cat}
            </button>
          ))}
        </div>

        {/* Menu Items Scrollable List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {!config.published ? (
            <div className="h-full flex items-center justify-center text-center text-xs text-slate-400 font-bold p-4">
              {t('المنيو متوقف مؤقتاً — فعّل النشر من الأعلى ليظهر للعملاء', 'Menu is paused — enable Publish above')}
            </div>
          ) : previewItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 font-bold p-4 gap-2">
              <UtensilsCrossed className="w-8 h-8 opacity-40" />
              <span>{t('لا توجد أصناف معروضة بعد — أضف أصنافاً من تبويب (الأقسام والأصناف)', 'No items yet — add dishes in Items tab')}</span>
            </div>
          ) : (
            <div className={config.layout === 'grid' ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
              {previewItems.map((item) => (
                <div
                  key={item.id}
                  className={`bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs flex ${
                    config.layout === 'grid' ? 'flex-col justify-between gap-2' : 'items-center justify-between gap-2.5'
                  }`}
                >
                  <div className={config.layout === 'grid' ? 'space-y-1' : 'flex items-center gap-2.5 min-w-0'}>
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0 overflow-hidden">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        item.menuEmoji
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-extrabold text-slate-900 text-xs truncate">{item.name}</span>
                        {item.menuFeatured && <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />}
                      </div>
                      {item.menuDesc && <p className="text-[10px] text-slate-400 line-clamp-2">{item.menuDesc}</p>}
                      <div className="flex items-center gap-2 text-[9px] text-slate-400 font-bold mt-0.5">
                        {item.menuCalories && <span className="flex items-center gap-0.5"><Flame className="w-2.5 h-2.5 text-orange-500" />{item.menuCalories}</span>}
                        {item.menuPrep && <span className="flex items-center gap-0.5"><Clock className="w-2.5 h-2.5" />{item.menuPrep}د</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 pt-1">
                    {config.showPrices && (
                      <span style={{ color: config.brandColor }} className="font-black text-xs">
                        {formatMoney(item.salePrice)}
                      </span>
                    )}
                    {config.enableWhatsappOrder && !item.menuUnavailable && (
                      <button
                        type="button"
                        onClick={() => addToPreviewCart(item)}
                        style={{ backgroundColor: config.brandColor }}
                        className="w-6 h-6 rounded-lg text-white flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sticky WhatsApp Order Cart inside Mobile Preview */}
        {config.enableWhatsappOrder && previewCart.length > 0 && (
          <div className="p-2.5 bg-white border-t border-slate-200 shrink-0">
            <button
              type="button"
              onClick={sendWhatsappOrder}
              style={{ backgroundColor: config.brandColor }}
              className="w-full py-2.5 px-3 rounded-xl text-white font-extrabold text-xs flex items-center justify-between cursor-pointer shadow-sm"
            >
              <span className="flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5" />
                {t('اطلب عبر واتساب', 'Order via WhatsApp')} ({previewCart.reduce((s, c) => s + c.qty, 0)})
              </span>
              <span>{formatMoney(previewCartTotal)}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-4 pb-8">
      {/* Top Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span style={{ backgroundColor: config.brandColor }} className="w-10 h-10 rounded-xl text-white flex items-center justify-center shadow-xs">
              <QrCode className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900">
                {t('المنيو الإلكتروني (Digital Menu)', 'Digital Menu (QR)')}
              </h1>
              <p className="text-[11px] text-slate-500 font-bold">
                {t('عرض المنيو إلكترونياً عبر رابط أو QR ومربوط تلقائياً بأصناف النظام', 'Share your menu via link or QR synced live with your inventory')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => persistConfig({ ...config, published: !config.published })}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border cursor-pointer ${
                config.published
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {config.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {config.published ? t('منشور للعملاء', 'Published') : t('متوقف مؤقتاً', 'Paused')}
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {t('نسخ الرابط', 'Copy Link')}
            </button>
            <button
              type="button"
              onClick={() => setFullScreenPreview(true)}
              style={{ backgroundColor: config.brandColor }}
              className="px-4 py-2 rounded-xl text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              {t('معاينة الجوال', 'Mobile Preview')}
            </button>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {[
            { id: 'qr', label: t('الرابط ورمز QR', 'Link & QR Code'), icon: QrCode },
            { id: 'items', label: t('الأقسام والأصناف', 'Categories & Items'), icon: UtensilsCrossed },
            { id: 'theme', label: t('التصميم والهوية', 'Theme & Branding'), icon: Palette },
            { id: 'preview', label: t('معاينة الجوال الحية', 'Live Preview'), icon: Smartphone },
          ].map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setActiveTab(tb.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === tb.id ? 'bg-slate-900 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tb.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Left Content + Right Live Mobile Preview (on desktop) */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className={activeTab === 'preview' ? 'lg:col-span-12' : 'lg:col-span-8 space-y-4'}>
          {/* TAB 1: Link & Printable QR Poster */}
          {activeTab === 'qr' && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-5 text-xs">
              <div className="grid sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-5 flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 space-y-3">
                  <img
                    src={qrImageUrl}
                    alt="Digital Menu QR Code"
                    className="w-48 h-48 rounded-xl bg-white p-2 shadow-sm border border-slate-200"
                  />
                  {tableNo && (
                    <span className="px-3 py-1 rounded-full bg-slate-900 text-white font-black text-xs">
                      {t('طاولة رقم:', 'Table #')} {tableNo}
                    </span>
                  )}
                </div>

                <div className="sm:col-span-7 space-y-4">
                  <div>
                    <h2 className="font-black text-base text-slate-900 mb-1">
                      {t('رابط المنيو الإلكتروني المباشر', 'Direct Digital Menu Link')}
                    </h2>
                    <p className="text-slate-500">
                      {t('اطبع كود QR على الطاولات أو شارك الرابط على واتساب وإنستجرام ليتصفح العملاء المنيو بالأسعار والصور.', 'Print QR on tables or share on WhatsApp/Instagram.')}
                    </p>
                  </div>

                  <div className="flex">
                    <input
                      readOnly
                      value={publicMenuUrl}
                      className="w-full px-3 py-2.5 rounded-s-xl border border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-4 bg-slate-900 text-white rounded-e-xl font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {t('نسخ', 'Copy')}
                    </button>
                  </div>

                  <div>
                    <label className="block font-extrabold text-slate-700 mb-1">
                      {t('تخصيص QR لطاولة معينة (اختياري):', 'Generate QR for Specific Table (Optional):')}
                    </label>
                    <select
                      value={tableNo}
                      onChange={(e) => setTableNo(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                    >
                      <option value="">{t('عام (كل الطاولات / منيو رئيسي)', 'General (Main Menu)')}</option>
                      {Array.from({ length: 20 }).map((_, i) => (
                        <option key={i + 1} value={String(i + 1)}>
                          {t(`طاولة رقم ${i + 1}`, `Table #${i + 1}`)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handlePrintQrCard}
                      style={{ backgroundColor: config.brandColor }}
                      className="px-5 py-2.5 rounded-xl text-white font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      {t('طباعة ستاند طاولة QR', 'Print Table QR Stand')}
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`تصفح المنيو الإلكتروني الخاص بنا:\n${publicMenuUrl}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-extrabold flex items-center gap-1.5"
                    >
                      <Share2 className="w-4 h-4" />
                      {t('مشاركة عبر واتساب', 'Share on WhatsApp')}
                    </a>
                  </div>
                </div>
              </div>

              {/* Cash Cloud 8 Documented Digital Menu Features Badges */}
              <div className="pt-4 border-t border-slate-100 grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {[
                  'عرض المنيو إلكترونياً عبر رابط أو QR',
                  'ترتيب الأصناف حسب الأقسام',
                  'عرض الأسعار والصور بطريقة واضحة',
                  'مناسب للمطاعم والكافيهات',
                  'تحديث المنيو بسهولة من داخل النظام',
                  'تقليل الحاجة لطباعة المنيو الورقي',
                  'واجهة سهلة للعميل على الجوال',
                  'منيو احترافي مرتبط بـ ELMGHRABI',
                ].map((feat, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2 font-bold text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: Categories & Items Manager */}
          {activeTab === 'items' && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-black text-base text-slate-900">
                  {t('إدارة أصناف وأقسام المنيو', 'Menu Categories & Dishes')} ({enrichedItems.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddDish(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {t('إضافة صنف للمنيو', 'Add Dish')}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    placeholder={t('ابحث باسم الصنف...', 'Search dishes...')}
                    className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c === 'all' ? t('كل الأقسام', 'All Categories') : c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {enrichedItems
                  .filter((it) => {
                    if (selectedCat !== 'all' && (it.category || 'عام') !== selectedCat) return false;
                    if (itemSearch.trim() && !(it.name || '').toLowerCase().includes(itemSearch.trim().toLowerCase())) return false;
                    return true;
                  })
                  .map((it) => (
                    <div key={it.id} className="p-3.5 hover:bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <select
                          value={it.menuEmoji}
                          onChange={(e) => updateItemOverride(it.id, { emoji: e.target.value })}
                          className="w-11 h-11 rounded-xl bg-slate-100 text-xl text-center cursor-pointer"
                        >
                          {['🍽️', '☕', '🍔', '🍕', '🥗', '🍰', '🥤', '🍗', '🥩', '🥪', '🍨', '🫖'].map((em) => (
                            <option key={em} value={em}>{em}</option>
                          ))}
                        </select>
                        <div>
                          <div className="font-black text-slate-900">{it.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {it.category || 'عام'} • <b className="text-emerald-700">{formatMoney(it.salePrice)}</b>
                          </div>
                          <input
                            value={it.menuDesc}
                            onChange={(e) => updateItemOverride(it.id, { desc: e.target.value })}
                            placeholder={t('أضف وصفاً مختصراً للوجبة يظهر للعميل...', 'Short dish description...')}
                            className="mt-1 w-56 sm:w-72 px-2 py-1 rounded-lg border border-slate-200 text-[11px] bg-white"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateItemOverride(it.id, { featured: !it.menuFeatured })}
                          className={`px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1 cursor-pointer ${
                            it.menuFeatured ? 'bg-amber-50 text-amber-700 border-amber-300' : 'bg-white text-slate-500 border-slate-200'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${it.menuFeatured ? 'fill-amber-500 text-amber-500' : ''}`} />
                          {t('مميز', 'Featured')}
                        </button>

                        <button
                          type="button"
                          onClick={() => updateItemOverride(it.id, { unavailable: !it.menuUnavailable })}
                          className={`px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                            it.menuUnavailable ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {it.menuUnavailable ? t('نفذت الكمية', 'Out of Stock') : t('متوفر', 'Available')}
                        </button>

                        <button
                          type="button"
                          onClick={() => updateItemOverride(it.id, { hidden: !it.menuHidden })}
                          className={`px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1 cursor-pointer ${
                            it.menuHidden ? 'bg-slate-200 text-slate-600 border-slate-300' : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {it.menuHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          {it.menuHidden ? t('مخفي', 'Hidden') : t('ظاهر', 'Visible')}
                        </button>
                      </div>
                    </div>
                  ))}

                {enrichedItems.length === 0 && (
                  <div className="p-8 text-center text-slate-400 font-bold">
                    {t('لا توجد أصناف بعد — اضغط (+ إضافة صنف للمنيو) لإضافة أول طبق أو مشروب', 'No items yet — click (+ Add Dish) above')}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Theme & Branding */}
          {activeTab === 'theme' && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
              <h2 className="font-black text-base text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Sliders className="w-4 h-4 text-emerald-600" />
                {t('تخصيص هوية وتصميم المنيو الإلكتروني', 'Customize Digital Menu Branding')}
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-extrabold text-slate-700 mb-1">{t('اسم المطعم / الكافيه في المنيو:', 'Restaurant / Cafe Name:')}</label>
                  <input value={config.title} onChange={(e) => setConfig((p) => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
                </div>
                <div>
                  <label className="block font-extrabold text-slate-700 mb-1">{t('رقم واتساب استقبال الطلبات:', 'WhatsApp Orders Number:')}</label>
                  <input value={config.whatsapp} onChange={(e) => setConfig((p) => ({ ...p, whatsapp: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
                </div>
              </div>

              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('وصف ترحيبي للعملاء:', 'Welcome Tagline:')}</label>
                <input value={config.subtitle} onChange={(e) => setConfig((p) => ({ ...p, subtitle: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>

              <div>
                <label className="block font-extrabold text-slate-700 mb-2">{t('اللون الرئيسي للمنيو:', 'Primary Brand Color:')}</label>
                <div className="flex flex-wrap gap-2">
                  {THEME_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, brandColor: c.hex }))}
                      className={`px-3 py-2 rounded-xl border flex items-center gap-2 font-bold cursor-pointer ${
                        config.brandColor === c.hex ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/10' : 'border-slate-200'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full" style={{ backgroundColor: c.hex }} />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-extrabold text-slate-700 mb-1">{t('نمط العرض:', 'Layout Style:')}</label>
                  <select value={config.layout} onChange={(e) => setConfig((p) => ({ ...p, layout: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="grid">{t('بطاقات شبكية (Grid)', 'Grid Cards')}</option>
                    <option value="list">{t('قائمة كلاسيكية (List)', 'Classic List')}</option>
                  </select>
                </div>
                <div className="space-y-2 pt-2">
                  <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={config.showPrices} onChange={(e) => setConfig((p) => ({ ...p, showPrices: e.target.checked }))} className="accent-emerald-600" />
                    <span>{t('إظهار الأسعار في المنيو', 'Show prices in menu')}</span>
                  </label>
                  <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={config.enableWhatsappOrder} onChange={(e) => setConfig((p) => ({ ...p, enableWhatsappOrder: e.target.checked }))} className="accent-emerald-600" />
                    <span>{t('تفعيل سلة الطلب المباشر عبر واتساب', 'Enable direct WhatsApp ordering cart')}</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => persistConfig(config)}
                  style={{ backgroundColor: config.brandColor }}
                  className="px-6 py-2.5 rounded-xl text-white font-extrabold shadow-sm cursor-pointer"
                >
                  {t('حفظ التصميم والإعدادات', 'Save Theme & Settings')}
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: Full Live Preview Tab */}
          {activeTab === 'preview' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col items-center gap-3">
              <div className="text-xs font-extrabold text-slate-500">
                {t('معاينة حية وتفاعلية للمنيو كما يظهر على جوال العميل عند مسح QR', 'Interactive live customer mobile view')}
              </div>
              {renderMobilePreview()}
            </div>
          )}
        </div>

        {/* Side-by-side Live Mobile Preview on Desktop */}
        {activeTab !== 'preview' && (
          <div className="lg:col-span-4 space-y-2">
            <div className="text-center text-xs font-extrabold text-slate-500">
              {t('معاينة جوال العميل (مباشر)', 'Live Customer Phone Preview')}
            </div>
            {renderMobilePreview()}
          </div>
        )}
      </div>

      {/* Quick Add Dish Modal */}
      {showAddDish && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAddDish} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3.5 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-slate-900">{t('إضافة صنف جديد للمنيو الإلكتروني', 'Add New Menu Dish')}</h3>
              <button type="button" onClick={() => setShowAddDish(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('أيقونة', 'Icon')}</label>
                <select value={dishEmoji} onChange={(e) => setDishEmoji(e.target.value)} className="w-full py-2 rounded-xl border border-slate-200 text-lg text-center">
                  {['🍽️', '☕', '🍔', '🍕', '🥗', '🍰', '🥤', '🍗', '🥩', '🥪', '🍨', '🫖'].map((em) => <option key={em} value={em}>{em}</option>)}
                </select>
              </div>
              <div className="col-span-3">
                <label className="block font-bold text-slate-600 mb-1">{t('اسم الصنف / الوجبة *', 'Dish Name *')}</label>
                <input required value={dishName} onChange={(e) => setDishName(e.target.value)} placeholder={t('مثلاً: لاتيه مثلج / برجر كلاسيك...', 'e.g. Iced Latte / Classic Burger...')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('القسم / التصنيف', 'Category')}</label>
                <input value={dishCat} onChange={(e) => setDishCat(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('السعر *', 'Price *')}</label>
                <input required type="number" min="0" step="any" value={dishPrice} onChange={(e) => setDishPrice(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-emerald-700" />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('الوصف (اختياري)', 'Description (Optional)')}</label>
              <textarea rows={2} value={dishDesc} onChange={(e) => setDishDesc(e.target.value)} placeholder={t('المكونات أو تفاصيل الطبق...', 'Ingredients or details...')} className="w-full p-2.5 rounded-xl border border-slate-200" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddDish(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">{t('حفظ وإضافة للمنيو', 'Save Dish')}</button>
            </div>
          </form>
        </div>
      )}

      {/* Full-Screen Customer Preview Modal */}
      {fullScreenPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative">
            <button
              type="button"
              onClick={() => setFullScreenPreview(false)}
              className="absolute -top-11 end-0 px-3 py-1.5 rounded-xl bg-white text-slate-900 font-extrabold text-xs flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" /> {t('إغلاق المعاينة', 'Close Preview')}
            </button>
            {renderMobilePreview()}
          </div>
        </div>
      )}
    </div>
  );
}
