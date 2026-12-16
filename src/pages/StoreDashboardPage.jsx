import React, { useState, useEffect, useMemo } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import {
  ShoppingBag,
  Bell,
  Copy,
  ExternalLink,
  Plus,
  ShoppingCart,
  Settings,
  Truck,
  MessageCircle,
  CalendarCheck2,
  Palette,
  FileText,
  Star,
  Mail,
  Users,
  QrCode,
  Printer,
  Trash2,
  Edit3,
  CheckCircle2,
  X,
  ArrowRightLeft,
} from 'lucide-react';
import { CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';
import { db } from '../firebase';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { QrCodeSvg } from '../components/QrCodeSvg';

const STORE_TABS = [
  { id: 'orders', label: 'الطلبات', icon: ShoppingCart },
  { id: 'order_settings', label: 'إعدادات الطلبات', icon: Settings },
  { id: 'delivery', label: 'إعدادات الديليفري', icon: Truck },
  { id: 'whatsapp', label: 'واتساب', icon: MessageCircle },
  { id: 'bookings', label: 'الحجوزات', icon: CalendarCheck2 },
  { id: 'components', label: 'مكونات المتجر', icon: Palette },
  { id: 'pages', label: 'الصفحات', icon: FileText },
  { id: 'reviews', label: 'التقييمات', icon: Star },
  { id: 'messages', label: 'رسائل التواصل', icon: Mail },
  { id: 'customers', label: 'العملاء', icon: Users },
  { id: 'qr', label: 'QR المتجر', icon: QrCode },
];

export function StoreDashboardPage({ onSelectTab }) {
  const {
    products,
    invoices,
    saveInvoice,
    contacts,
    saveContact,
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    settings,
    user,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const todayIso = new Date().toISOString().slice(0, 10);
  const [tab, setTab] = useState('orders');

  // Store ID & Live Public Store URL
  const storeId = (user?.businessId || user?.uid || 'elmghrabi-main').replace(/[^a-zA-Z0-9_-]/g, '');
  const liveStoreUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?store=${encodeURIComponent(storeId)}`
      : `https://etaar03-oss.github.io/ELMGHRABI/?store=${encodeURIComponent(storeId)}`;

  const branchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    return Array.from(s);
  }, [settings.branchName, addonData.branches]);

  // Persistent store config from Firebase
  const savedCfg = (addonData.store_config || [])[0] || {
    id: 'store-config-main',
    storeName: settings.businessName || 'متجر المغربي',
    acceptOrders: true,
    allowGuestCheckout: true,
    minOrder: 0,
    defaultDeliveryFee: 45,
    defaultBranch: branchesList[0] || 'الفرع الرئيسي',
    enablePickup: true,
    enableDelivery: true,
    successMessage: 'شكراً لك {customer_name}! تم استلام طلبك رقم {order_no} في {business_name}.',
    defaultOrderStatus: 'تم الطلب',
    whatsappEnabled: true,
    whatsappNumber: settings.phone || '01124158545',
    whatsappTemplate:
      'مرحباً {business_name}، طلب جديد #{order_no} من {customer_name} ({customer_phone}) بقيمة {order_total}',
    primaryColor: '#1868db',
    accentColor: '#05b874',
    heroTitle: `أهلاً بكم في ${settings.businessName || 'متجرنا'}`,
    heroSubtitle: 'تسوق أحدث المنتجات والعروض أونلاين بسهولة وسرعة',
    announcementBar: 'توصيل سريع لجميع المحافظات • اطلب الآن عبر المتجر أو واتساب',
    footerText: `جميع الحقوق محفوظة © ${settings.businessName || 'المغــــــربي كلاود'}`,
    showOutOfStock: true,
    hiddenIds: [],
    qrColor: '#0f172a',
    qrTitle: settings.businessName || 'امسح الكود للتسوق',
    qrSubtitle: 'افتح المتجر الإلكتروني مباشرة من جوالك',
    qrShowLogo: true,
  };
  const [cfg, setCfg] = useState(savedCfg);

  useEffect(() => {
    if ((addonData.store_config || [])[0]) {
      setCfg((addonData.store_config || [])[0]);
    }
  }, [addonData.store_config]);

  const orders = addonData.store_orders || [];
  const deliveryDrivers = addonData.store_delivery || [];
  const storePages = addonData.store_pages || [];
  const storeReviews = addonData.store_reviews || [];
  const contactMsgs = addonData.store_messages || [];
  const bookings = addonData.hms_bookings || addonData.bookings || [];
  const customers = contacts.filter((c) => c.type === 'customer' || c.type === 'both');

  // Tab 1: Orders states
  const [ordersSubTab, setOrdersSubTab] = useState('orders'); // 'orders' | 'invoices'
  const [fBranch, setFBranch] = useState('all');
  const [fStatus, setFStatus] = useState('all');
  const [fDriver, setFDriver] = useState('all');
  const [fPayMethod, setFPayMethod] = useState('all');
  const [fPickupType, setFPickupType] = useState('all');
  const [orderModal, setOrderModal] = useState(false);
  const [oForm, setOForm] = useState({
    customerName: '',
    phone: '',
    paymentMethod: 'الدفع عند الاستلام',
    pickupType: 'توصيل',
    driver: '',
    deliveryCost: '45',
    branch: branchesList[0] || 'الفرع الرئيسي',
    status: 'تم الطلب',
    itemSummary: '',
    total: '',
  });

  // Tab 3: Delivery modal
  const [drvModal, setDrvModal] = useState(false);
  const [drvForm, setDrvForm] = useState({ name: '', phone: '', fee: '45', active: true });

  // Tab 6: Store Components builder (7 sub-tabs)
  const [compSubTab, setCompSubTab] = useState('identity');

  // Tab 7: Static CMS Pages modal
  const [pageModal, setPageModal] = useState(false);
  const [pForm, setPForm] = useState({ title: '', pageType: 'عن المتجر', slug: 'about', active: true, showFooter: true, showHeader: true, sortOrder: 1, content: '' });

  // Tab 8: Reviews filter
  const [revFilter, setRevFilter] = useState('all');

  // Tab 10: Quick Add Customer
  const [cForm, setCForm] = useState({ name: '', phone: '', email: '', address: '' });

  // Sync Storefront to Public Firestore Doc (`publicCustomerPortals/store_${storeId}`)
  const syncPublicStore = async (overrideCfg = cfg) => {
    const hidden = new Set(overrideCfg.hiddenIds || []);
    const currObj = CURRENCIES.find((c) => c.code === settings.currency) || CURRENCIES[0];
    const payload = {
      storeId,
      storeName: overrideCfg.storeName || settings.businessName || 'متجر المغربي',
      address: settings.address || '',
      whatsapp: overrideCfg.whatsappNumber || settings.phone || '01124158545',
      deliveryFee: Number(overrideCfg.defaultDeliveryFee ?? 45),
      currency: settings.currency || 'EGP',
      currencySymbol: currObj?.symbol || 'ج.م',
      theme: {
        primaryColor: overrideCfg.primaryColor || '#1868db',
        accentColor: overrideCfg.accentColor || '#05b874',
        heroTitle: overrideCfg.heroTitle || '',
        heroSubtitle: overrideCfg.heroSubtitle || '',
        announcementBar: overrideCfg.announcementBar || '',
        footerText: overrideCfg.footerText || '',
      },
      pages: storePages.filter((p) => p.active !== false),
      reviews: storeReviews.filter((r) => r.status === 'معتمد'),
      updatedAt: new Date().toISOString(),
      products: (products || [])
        .filter((p) => p.active !== false && !p.notForSelling && !hidden.has(p.id))
        .filter((p) => (overrideCfg.showOutOfStock === false ? Number(p.stock || 0) > 0 : true))
        .map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku || '',
          category: p.category || 'عام',
          salePrice: Number(p.salePrice || 0),
          stock: Number(p.stock || 0),
          description: p.description || '',
        })),
    };
    try {
      localStorage.setItem(`elmghrabi_public_store_${storeId}`, JSON.stringify(payload));
      if (db) {
        await setDoc(doc(db, 'publicCustomerPortals', `store_${storeId}`), JSON.parse(JSON.stringify(payload)));
      }
    } catch {
      // ignore offline sync error
    }
  };

  const saveConfigAndSync = async (nextCfg) => {
    setCfg(nextCfg);
    await saveAddonRecord('store_config', { ...nextCfg, id: 'store-config-main' });
    await syncPublicStore(nextCfg);
    showToast(t('تم حفظ إعدادات المتجر ومزامنة المتجر العام بنجاح', 'Store settings saved & synced'));
  };

  useEffect(() => {
    syncPublicStore(cfg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.length]);

  const newOrdersCount = orders.filter((o) => o.status === 'تم الطلب').length;

  const filteredOrders = orders.filter(
    (o) =>
      (fBranch === 'all' || o.branch === fBranch) &&
      (fStatus === 'all' || o.status === fStatus) &&
      (fDriver === 'all' || o.driver === fDriver) &&
      (fPayMethod === 'all' || o.paymentMethod === fPayMethod) &&
      (fPickupType === 'all' || o.pickupType === fPickupType)
  );

  const handleConvertOrderToInvoice = async (ord) => {
    await saveInvoice({
      invoiceNumber: `STR-${String(Date.now()).slice(-5)}`,
      date: todayIso,
      customerName: ord.customerName,
      customerPhone: ord.phone || '',
      branch: ord.branch || settings.branchName || 'الفرع الرئيسي',
      shipping: Number(ord.deliveryCost || 0),
      total: Number(ord.total || 0),
      paidAmount: Number(ord.total || 0),
      paymentMethod: ord.paymentMethod || 'الدفع عند الاستلام',
      status: 'paid',
      notes: `طلب متجر إلكتروني ${ord.orderNo} — ${ord.itemSummary || ''}`,
      cashier: user?.name || 'admin',
      items: [{ name: ord.itemSummary || `طلب متجر ${ord.orderNo}`, qty: 1, price: Number(ord.total || 0) }],
    });
    await saveAddonRecord('store_orders', { ...ord, status: 'منجز', invoiced: true });
    showToast(t('تم تحويل طلب المتجر إلى فاتورة مبيعات فعلية بنجاح', 'Order converted to sales invoice'));
  };

  return (
    <div className="space-y-4">
      {/* 1. EXACT CASH CLOUD HERO BANNER */}
      <div className="rounded-2xl gradient-brand-rtl p-5 text-white flex flex-wrap items-center justify-between gap-3 shadow-md no-print">
        <div>
          <h1 className="text-xl sm:text-2xl font-black flex items-center gap-2">
            <ShoppingBag className="w-6 h-6" />
            {t('لوحة تحكم المتجر', 'Store Dashboard')}
          </h1>
          <p className="text-xs text-white/85 mt-0.5">
            {t(`مرحباً بك في لوحة تحكم متجر ${cfg.storeName}`, `Welcome to ${cfg.storeName} Store Dashboard`)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setTab('orders')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span>{t('طلبات جديدة', 'New Orders')}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-black">
              {newOrdersCount}
            </span>
          </button>
          <a
            href={liveStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => syncPublicStore(cfg)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold"
          >
            <ExternalLink className="w-4 h-4" />
            {t('فتح المتجر العام', 'Open Store')}
          </a>
          <button
            onClick={async () => {
              await syncPublicStore(cfg);
              navigator.clipboard?.writeText(liveStoreUrl);
              showToast(t('تم نسخ رابط المتجر العام', 'Public store link copied'));
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-blue-700 text-xs font-black shadow-xs cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            {t('نسخ رابط المتجر', 'Copy URL')}
          </button>
        </div>
      </div>

      {/* 2. EXACT 11 HORIZONTAL SCROLLABLE TABS */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 shadow-xs no-print overflow-x-auto">
        {STORE_TABS.map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
              tab === tb.id ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <tb.icon className="w-3.5 h-3.5" />
            {tb.label}
          </button>
        ))}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: الطلبات (2 Sub-tabs + 6 Filters + 12-Column DataTable)         */}
      {/* ===================================================================== */}
      {tab === 'orders' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200">
              <button onClick={() => setOrdersSubTab('orders')} className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${ordersSubTab === 'orders' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}>
                {t('الطلبات', 'Orders')} ({orders.length})
              </button>
              <button onClick={() => setOrdersSubTab('invoices')} className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${ordersSubTab === 'invoices' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}>
                {t('فواتير المبيعات', 'Sales Invoices')}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <ExcelToolbar
                fileName="طلبات-المتجر-الالكتروني"
                sheetName="طلبات المتجر"
                headers={['رقم الطلب', 'اسم العميل', 'رقم الجوال', 'طريقة الدفع', 'نوع الاستلام', 'المندوب', 'تكلفة التوصيل', 'الفرع', 'الحالة', 'التاريخ', 'المجموع']}
                rows={filteredOrders.map((o) => [o.orderNo, o.customerName, o.phone, o.paymentMethod, o.pickupType, o.driver || '—', o.deliveryCost || 0, o.branch, o.status, o.date, o.total])}
              />
              <button onClick={() => setOrderModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Plus className="w-4 h-4" />{t('+ إضافة طلبية', '+ Add Order')}
              </button>
            </div>
          </div>

          {ordersSubTab === 'orders' ? (
            <>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-3 grid sm:grid-cols-5 gap-2.5 text-xs no-print">
                <select value={fBranch} onChange={(e) => setFBranch(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">الفرع: الكل</option>
                  {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">الحالة: الكل</option>
                  <option value="تم الطلب">تم الطلب</option>
                  <option value="جزئي">جزئي</option>
                  <option value="منجز">منجز</option>
                </select>
                <select value={fDriver} onChange={(e) => setFDriver(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">مندوب التوصيل: الكل</option>
                  {deliveryDrivers.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
                <select value={fPayMethod} onChange={(e) => setFPayMethod(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">طريقة الدفع: الكل</option>
                  <option value="الدفع عند الاستلام">الدفع عند الاستلام</option>
                  <option value="دفع نقدي">دفع نقدي</option>
                  <option value="تحويل بنكي">تحويل بنكي</option>
                </select>
                <select value={fPickupType} onChange={(e) => setFPickupType(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">نوع الاستلام: الكل</option>
                  <option value="توصيل">توصيل</option>
                  <option value="استلام من الفرع">استلام من الفرع</option>
                </select>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-3 text-center no-print">خيار</th>
                      <th className="px-3 py-3 text-start">رقم الطلب</th>
                      <th className="px-3 py-3 text-start">اسم العميل</th>
                      <th className="px-3 py-3 text-start">رقم الجوال</th>
                      <th className="px-3 py-3 text-center">طريقة الدفع</th>
                      <th className="px-3 py-3 text-center">نوع الاستلام</th>
                      <th className="px-3 py-3 text-start">شركة / مندوب التوصيل</th>
                      <th className="px-3 py-3 text-end">تكلفة التوصيل</th>
                      <th className="px-3 py-3 text-start">الفرع</th>
                      <th className="px-3 py-3 text-center">الحالة</th>
                      <th className="px-3 py-3 text-start">تاريخ</th>
                      <th className="px-3 py-3 text-end">المجموع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.length === 0 ? (
                      <tr><td colSpan={12} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد طلبات مسجلة في المتجر حتى الآن</td></tr>
                    ) : (
                      filteredOrders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 text-center no-print">
                            <div className="inline-flex gap-1">
                              {!ord.invoiced && (
                                <button onClick={() => handleConvertOrderToInvoice(ord)} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                                  <ArrowRightLeft className="w-3 h-3" />فاتورة
                                </button>
                              )}
                              <button onClick={() => removeAddonRecord('store_orders', ord.id)} className="p-1 rounded bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{ord.orderNo}</td>
                          <td className="px-3 py-2.5 font-extrabold">{ord.customerName}</td>
                          <td className="px-3 py-2.5 font-mono">{ord.phone}</td>
                          <td className="px-3 py-2.5 text-center">{ord.paymentMethod}</td>
                          <td className="px-3 py-2.5 text-center">{ord.pickupType}</td>
                          <td className="px-3 py-2.5">{ord.driver || '—'}</td>
                          <td className="px-3 py-2.5 text-end">{formatMoney(ord.deliveryCost || 0)}</td>
                          <td className="px-3 py-2.5">{ord.branch}</td>
                          <td className="px-3 py-2.5 text-center">
                            <select value={ord.status} onChange={async (e) => { await saveAddonRecord('store_orders', { ...ord, status: e.target.value }); showToast('تم تحديث حالة الطلب'); }} className="px-2 py-0.5 rounded-lg border border-slate-200 text-[11px] font-bold bg-blue-50 text-blue-800">
                              <option value="تم الطلب">تم الطلب</option>
                              <option value="جزئي">جزئي</option>
                              <option value="منجز">منجز</option>
                            </select>
                          </td>
                          <td className="px-3 py-2.5 font-mono">{ord.date}</td>
                          <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(ord.total)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-start">الفاتورة رقم</th>
                    <th className="px-4 py-3 text-start">التاريخ</th>
                    <th className="px-4 py-3 text-start">العميل</th>
                    <th className="px-4 py-3 text-end">المجموع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.filter((i) => String(i.invoiceNumber || '').startsWith('STR-') || i.paymentMethod === 'متجر إلكتروني').map((i) => (
                    <tr key={i.id}>
                      <td className="px-4 py-2.5 font-mono font-bold text-blue-700">{i.invoiceNumber}</td>
                      <td className="px-4 py-2.5 font-mono">{i.date}</td>
                      <td className="px-4 py-2.5 font-extrabold">{i.customerName}</td>
                      <td className="px-4 py-2.5 text-end font-black text-emerald-700">{formatMoney(i.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: إعدادات الطلبات (6 Accordion Cards)                            */}
      {/* ===================================================================== */}
      {tab === 'order_settings' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 max-w-3xl text-xs">
          <h2 className="font-black text-base text-slate-900 border-b border-slate-100 pb-2">إعدادات الطلبات والشراء عبر المتجر</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 font-bold cursor-pointer">
              <input type="checkbox" checked={cfg.acceptOrders} onChange={(e) => setCfg({ ...cfg, acceptOrders: e.target.checked })} className="accent-emerald-600" />
              تفعيل استقبال الطلبات أونلاين
            </label>
            <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 font-bold cursor-pointer">
              <input type="checkbox" checked={cfg.allowGuestCheckout} onChange={(e) => setCfg({ ...cfg, allowGuestCheckout: e.target.checked })} className="accent-blue-600" />
              السماح بالطلب كزائر (بدون تسجيل دخول)
            </label>
            <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 font-bold cursor-pointer">
              <input type="checkbox" checked={cfg.enablePickup} onChange={(e) => setCfg({ ...cfg, enablePickup: e.target.checked })} className="accent-blue-600" />
              تفعيل الاستلام من الفرع
            </label>
            <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 font-bold cursor-pointer">
              <input type="checkbox" checked={cfg.enableDelivery} onChange={(e) => setCfg({ ...cfg, enableDelivery: e.target.checked })} className="accent-blue-600" />
              تفعيل التوصيل للمنازل
            </label>
            <div>
              <label className="block font-bold text-slate-600 mb-1">الحد الأدنى للطلب:</label>
              <input type="number" value={cfg.minOrder} onChange={(e) => setCfg({ ...cfg, minOrder: Number(e.target.value || 0) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">تكلفة التوصيل الافتراضية:</label>
              <input type="number" value={cfg.defaultDeliveryFee} onChange={(e) => setCfg({ ...cfg, defaultDeliveryFee: Number(e.target.value || 0) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">الفرع الافتراضي للمتجر:</label>
              <select value={cfg.defaultBranch} onChange={(e) => setCfg({ ...cfg, defaultBranch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">حالة الطلب الافتراضية:</label>
              <select value={cfg.defaultOrderStatus} onChange={(e) => setCfg({ ...cfg, defaultOrderStatus: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="تم الطلب">تم الطلب</option>
                <option value="جزئي">جزئي</option>
                <option value="منجز">منجز</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-600 mb-1">رسالة تأكيد الطلب ({'{order_no}'}, {'{customer_name}'}, {'{business_name}'}):</label>
              <textarea rows={2} value={cfg.successMessage} onChange={(e) => setCfg({ ...cfg, successMessage: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
          </div>
          <button onClick={() => saveConfigAndSync(cfg)} className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ إعدادات الطلبات</button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: إعدادات الديليفري                                              */}
      {/* ===================================================================== */}
      {tab === 'delivery' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button onClick={() => setDrvModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Plus className="w-4 h-4" />إضافة خيار توصيل / مندوب
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-start">شركة / مندوب التوصيل</th>
                  <th className="px-4 py-3 text-start">رقم الجوال</th>
                  <th className="px-4 py-3 text-end">تكلفة التوصيل</th>
                  <th className="px-4 py-3 text-center">الحالة</th>
                  <th className="px-4 py-3 text-center">خيار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deliveryDrivers.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد شركات أو مناديب توصيل مضافين</td></tr>
                ) : (
                  deliveryDrivers.map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-extrabold">{d.name}</td>
                      <td className="px-4 py-3 font-mono">{d.phone}</td>
                      <td className="px-4 py-3 text-end font-black text-emerald-700">{formatMoney(d.fee)}</td>
                      <td className="px-4 py-3 text-center"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">نشط</span></td>
                      <td className="px-4 py-3 text-center"><button onClick={() => removeAddonRecord('store_delivery', d.id)} className="text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: واتساب (بدون API عبر wa.me)                                    */}
      {/* ===================================================================== */}
      {tab === 'whatsapp' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 max-w-3xl text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="font-black text-base text-slate-900">ربط واتساب المتجر (wa.me مباشرة — بدون الحاجة لـ API)</h2>
            <a href="https://web.whatsapp.com" target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-extrabold">فتح WhatsApp Web</a>
          </div>
          <label className="flex items-center gap-2 font-bold cursor-pointer">
            <input type="checkbox" checked={cfg.whatsappEnabled} onChange={(e) => setCfg({ ...cfg, whatsappEnabled: e.target.checked })} className="accent-emerald-600" />
            تفعيل إرسال طلبات المتجر تلقائياً عبر رابط WhatsApp
          </label>
          <div>
            <label className="block font-bold text-slate-600 mb-1">رقم واتساب استقبال الطلبات:</label>
            <input value={cfg.whatsappNumber} onChange={(e) => setCfg({ ...cfg, whatsappNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">قالب رسالة الطلب الافتراضي:</label>
            <textarea rows={3} value={cfg.whatsappTemplate} onChange={(e) => setCfg({ ...cfg, whatsappTemplate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {['{customer_name}', '{order_no}', '{order_total}', '{order_status}', '{business_name}', '{location_name}', '{customer_phone}', '{delivery_address}'].map((v) => (
                <button key={v} type="button" onClick={() => setCfg({ ...cfg, whatsappTemplate: `${cfg.whatsappTemplate} ${v}` })} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono text-[10px] font-bold cursor-pointer">{v}</button>
              ))}
            </div>
          </div>
          <button onClick={() => saveConfigAndSync(cfg)} className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ إعدادات الواتساب</button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: الحجوزات                                                       */}
      {/* ===================================================================== */}
      {tab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-black text-sm text-slate-900">حجوزات اليوم والمتجر</h2>
            <button onClick={() => onSelectTab?.('bookings')} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">فتح إدارة الحجوزات والتقويم</button>
          </div>
          <div className="text-xs text-slate-500">عدد الحجوزات المسجلة حالياً: <b>{bookings.length}</b> حجز.</div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 6: مكونات المتجر (7 Sub-tabs + Live Preview!)                     */}
      {/* ===================================================================== */}
      {tab === 'components' && (
        <div className="grid lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-4 space-y-4 text-xs">
            <div className="flex flex-wrap gap-1 border-b border-slate-100 pb-3">
              {[
                { id: 'identity', label: 'الهوية العامة' },
                { id: 'header', label: 'الهيدر' },
                { id: 'categories', label: 'التصنيفات والمجموعات' },
                { id: 'banners', label: 'البنرات والدعايات' },
                { id: 'home_blocks', label: 'مربعات الصفحة الرئيسية' },
                { id: 'footer', label: 'الفوتر' },
                { id: 'reviews_cfg', label: 'التقييمات' },
              ].map((s) => (
                <button key={s.id} onClick={() => setCompSubTab(s.id)} className={`px-3 py-1.5 rounded-xl font-extrabold cursor-pointer ${compSubTab === s.id ? 'gradient-brand-rtl text-white' : 'bg-slate-100 text-slate-600'}`}>{s.label}</button>
              ))}
            </div>

            {compSubTab === 'identity' && (
              <div className="space-y-3">
                <div><label className="block font-bold text-slate-600 mb-1">اسم المتجر الظاهر للعملاء:</label><input value={cfg.storeName} onChange={(e) => setCfg({ ...cfg, storeName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="block font-bold text-slate-600 mb-1">اللون الأساسي:</label><input type="color" value={cfg.primaryColor} onChange={(e) => setCfg({ ...cfg, primaryColor: e.target.value })} className="w-full h-10 rounded-xl border border-slate-200 cursor-pointer" /></div>
                  <div><label className="block font-bold text-slate-600 mb-1">اللون الثانوي:</label><input type="color" value={cfg.accentColor} onChange={(e) => setCfg({ ...cfg, accentColor: e.target.value })} className="w-full h-10 rounded-xl border border-slate-200 cursor-pointer" /></div>
                </div>
              </div>
            )}
            {compSubTab === 'header' && (
              <div><label className="block font-bold text-slate-600 mb-1">شريط الإعلان العلوي (Announcement Bar):</label><input value={cfg.announcementBar} onChange={(e) => setCfg({ ...cfg, announcementBar: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
            )}
            {(compSubTab === 'banners' || compSubTab === 'home_blocks') && (
              <div className="space-y-3">
                <div><label className="block font-bold text-slate-600 mb-1">عنوان البانر الترحيبي الرئيسي:</label><input value={cfg.heroTitle} onChange={(e) => setCfg({ ...cfg, heroTitle: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
                <div><label className="block font-bold text-slate-600 mb-1">النص الفرعي للبانر:</label><input value={cfg.heroSubtitle} onChange={(e) => setCfg({ ...cfg, heroSubtitle: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
              </div>
            )}
            {compSubTab === 'footer' && (
              <div><label className="block font-bold text-slate-600 mb-1">نص حقوق الفوتر:</label><input value={cfg.footerText} onChange={(e) => setCfg({ ...cfg, footerText: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
            )}
            {compSubTab === 'categories' && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                <div className="font-bold text-slate-600">التحكم في إظهار/إخفاء المنتجات بالمتجر:</div>
                {products.map((p) => {
                  const hidden = (cfg.hiddenIds || []).includes(p.id);
                  return (
                    <label key={p.id} className="flex items-center justify-between p-2 rounded-xl border border-slate-200 cursor-pointer">
                      <span className="font-bold">{p.name} — {formatMoney(p.salePrice)}</span>
                      <input type="checkbox" checked={!hidden} onChange={() => {
                        const next = hidden ? (cfg.hiddenIds || []).filter((x) => x !== p.id) : [...(cfg.hiddenIds || []), p.id];
                        setCfg({ ...cfg, hiddenIds: next });
                      }} className="accent-emerald-600" />
                    </label>
                  );
                })}
              </div>
            )}
            {compSubTab === 'reviews_cfg' && (
              <div className="text-slate-600">تتم إدارة تقييمات العملاء المعتمدة من تبويب «التقييمات» وتظهر تلقائياً بالمتجر.</div>
            )}

            <button onClick={() => saveConfigAndSync(cfg)} className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ وتطبيق على المتجر العام</button>
          </div>

          {/* Live Preview Panel (معاينة مباشرة) */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
            <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 text-[11px] font-black text-slate-600 flex justify-between">
              <span>معاينة مباشرة (Live Preview)</span>
              <span>📱 / 💻</span>
            </div>
            <div className="text-center py-1.5 text-[10px] font-bold text-white" style={{ backgroundColor: cfg.accentColor }}>{cfg.announcementBar}</div>
            <div className="p-4 text-white" style={{ background: `linear-gradient(135deg, ${cfg.accentColor}, ${cfg.primaryColor})` }}>
              <div className="font-black text-sm">{cfg.storeName}</div>
              <div className="font-black text-base mt-2">{cfg.heroTitle}</div>
              <div className="text-[11px] opacity-90">{cfg.heroSubtitle}</div>
            </div>
            <div className="p-3 grid grid-cols-2 gap-2 bg-slate-50">
              {products.filter((p) => !(cfg.hiddenIds || []).includes(p.id)).slice(0, 4).map((p) => (
                <div key={p.id} className="bg-white rounded-xl p-2 border border-slate-200 text-[11px]">
                  <div className="font-bold truncate">{p.name}</div>
                  <div className="font-black mt-1" style={{ color: cfg.primaryColor }}>{formatMoney(p.salePrice)}</div>
                </div>
              ))}
            </div>
            <div className="p-2.5 text-center text-[10px] text-slate-500 border-t border-slate-200">{cfg.footerText}</div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 7: الصفحات                                                        */}
      {/* ===================================================================== */}
      {tab === 'pages' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button onClick={() => setPageModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Plus className="w-4 h-4" />إضافة صفحة جديدة
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">العنوان</th>
                  <th className="px-3 py-3 text-start">نوع الصفحة</th>
                  <th className="px-3 py-3 text-start">رابط</th>
                  <th className="px-3 py-3 text-center">الحالة</th>
                  <th className="px-3 py-3 text-center">الفوتر</th>
                  <th className="px-3 py-3 text-center">الهيدر</th>
                  <th className="px-3 py-3 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {storePages.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد صفحات مخصصة مضافة بعد</td></tr>
                ) : (
                  storePages.map((pg) => (
                    <tr key={pg.id}>
                      <td className="px-3 py-2.5 font-extrabold">{pg.title}</td>
                      <td className="px-3 py-2.5">{pg.pageType}</td>
                      <td className="px-3 py-2.5 font-mono text-blue-600">/{pg.slug}</td>
                      <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">نشط</span></td>
                      <td className="px-3 py-2.5 text-center">{pg.showFooter ? '✓' : '—'}</td>
                      <td className="px-3 py-2.5 text-center">{pg.showHeader ? '✓' : '—'}</td>
                      <td className="px-3 py-2.5 text-center"><button onClick={() => removeAddonRecord('store_pages', pg.id)} className="text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 8: التقييمات (4 KPIs + Moderation)                                */}
      {/* ===================================================================== */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-amber-200"><div className="text-xs font-bold text-amber-700">قيد المراجعة</div><div className="text-2xl font-black mt-1">{storeReviews.filter((r) => r.status === 'قيد المراجعة').length}</div></div>
            <div className="bg-white rounded-2xl p-4 border border-emerald-200"><div className="text-xs font-bold text-emerald-700">معتمد</div><div className="text-2xl font-black mt-1">{storeReviews.filter((r) => r.status === 'معتمد').length}</div></div>
            <div className="bg-white rounded-2xl p-4 border border-blue-200"><div className="text-xs font-bold text-blue-700">متوسط المتجر</div><div className="text-2xl font-black mt-1">5.0 ★</div></div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200"><div className="text-xs font-bold text-slate-500">هذا الشهر</div><div className="text-2xl font-black mt-1">{storeReviews.length}</div></div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">اسم الصنف او الخدمة</th>
                  <th className="px-3 py-3 text-start">اسم العميل</th>
                  <th className="px-3 py-3 text-center">عدد النجوم</th>
                  <th className="px-3 py-3 text-start">التعليق</th>
                  <th className="px-3 py-3 text-center">الحالة</th>
                  <th className="px-3 py-3 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {storeReviews.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد تقييمات عملاء حتى الآن</td></tr>
                ) : (
                  storeReviews.map((rv) => (
                    <tr key={rv.id}>
                      <td className="px-3 py-2.5 font-bold">{rv.productName}</td>
                      <td className="px-3 py-2.5">{rv.customerName}</td>
                      <td className="px-3 py-2.5 text-center text-amber-500 font-black">{'★'.repeat(rv.stars || 5)}</td>
                      <td className="px-3 py-2.5">{rv.comment}</td>
                      <td className="px-3 py-2.5 text-center font-bold">{rv.status}</td>
                      <td className="px-3 py-2.5 text-center">
                        <button onClick={() => saveAddonRecord('store_reviews', { ...rv, status: rv.status === 'معتمد' ? 'قيد المراجعة' : 'معتمد' })} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold cursor-pointer">
                          {rv.status === 'معتمد' ? 'إلغاء الاعتماد' : 'اعتماد'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 9: رسائل التواصل                                                  */}
      {/* ===================================================================== */}
      {tab === 'messages' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-start">الاسم</th>
                <th className="px-4 py-3 text-start">رقم الجوال</th>
                <th className="px-4 py-3 text-start">الموضوع</th>
                <th className="px-4 py-3 text-start">تاريخ الإنشاء</th>
                <th className="px-4 py-3 text-center">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contactMsgs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد رسائل تواصل واردة من المتجر حتى الآن</td></tr>
              ) : (
                contactMsgs.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 font-bold">{m.name}</td>
                    <td className="px-4 py-3 font-mono">{m.phone}</td>
                    <td className="px-4 py-3">{m.subject}</td>
                    <td className="px-4 py-3 font-mono">{m.date}</td>
                    <td className="px-4 py-3 text-center">{m.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 10: العملاء                                                       */}
      {/* ===================================================================== */}
      {tab === 'customers' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!cForm.name.trim()) return;
              await saveContact({ ...cForm, type: 'customer' });
              setCForm({ name: '', phone: '', email: '', address: '' });
              showToast('تمت إضافة عميل المتجر بنجاح');
            }}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-5 gap-2 text-xs"
          >
            <input required placeholder="الإسم *" value={cForm.name} onChange={(e) => setCForm({ ...cForm, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
            <input required placeholder="الموبايل *" value={cForm.phone} onChange={(e) => setCForm({ ...cForm, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            <input placeholder="الايميل" value={cForm.email} onChange={(e) => setCForm({ ...cForm, email: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
            <input placeholder="العنوان" value={cForm.address} onChange={(e) => setCForm({ ...cForm, address: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
            <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">+ إضافة عميل</button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-start">اسم العميل</th>
                  <th className="px-4 py-3 text-start">الموبايل</th>
                  <th className="px-4 py-3 text-start">البريد الإلكتروني</th>
                  <th className="px-4 py-3 text-start">العنوان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-extrabold">{c.name}</td>
                    <td className="px-4 py-2.5 font-mono">{c.phone}</td>
                    <td className="px-4 py-2.5">{c.email || '—'}</td>
                    <td className="px-4 py-2.5">{c.address || c.city || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 11: QR المتجر                                                     */}
      {/* ===================================================================== */}
      {tab === 'qr' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 text-xs">
            <h2 className="font-black text-base text-slate-900 border-b border-slate-100 pb-2">إعدادات QR المتجر والرابط العام</h2>
            <div><label className="block font-bold text-slate-600 mb-1">الفرع:</label><select value={cfg.defaultBranch} onChange={(e) => setCfg({ ...cfg, defaultBranch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">{branchesList.map((b) => <option key={b} value={b}>{b}</option>)}</select></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block font-bold text-slate-600 mb-1">لون رمز QR:</label><input type="color" value={cfg.qrColor} onChange={(e) => setCfg({ ...cfg, qrColor: e.target.value })} className="w-full h-10 rounded-xl border border-slate-200" /></div>
              <label className="flex items-center gap-2 font-bold pt-4 cursor-pointer"><input type="checkbox" checked={cfg.showOutOfStock} onChange={(e) => setCfg({ ...cfg, showOutOfStock: e.target.checked })} className="accent-blue-600" />إظهار الأصناف المنتهية</label>
            </div>
            <div><label className="block font-bold text-slate-600 mb-1">العنوان على البوستر:</label><input value={cfg.qrTitle} onChange={(e) => setCfg({ ...cfg, qrTitle: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
            <div><label className="block font-bold text-slate-600 mb-1">العنوان الفرعي:</label><input value={cfg.qrSubtitle} onChange={(e) => setCfg({ ...cfg, qrSubtitle: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
            <button onClick={() => saveConfigAndSync(cfg)} className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">إنشاء وتحديث رمز الاستجابة السريعة والرابط</button>
          </div>

          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-3 shadow-sm">
            <div className="font-black text-lg text-slate-900">{cfg.qrTitle}</div>
            <div className="text-xs text-slate-500">{cfg.qrSubtitle}</div>
            <div className="inline-block p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <QrCodeSvg value={liveStoreUrl} size={180} />
            </div>
            <div className="text-[11px] font-mono text-blue-700 break-all bg-blue-50 p-2 rounded-xl">{liveStoreUrl}</div>
            <div className="flex justify-center gap-2 no-print">
              <button onClick={() => { navigator.clipboard?.writeText(liveStoreUrl); showToast('تم نسخ الرابط'); }} className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-extrabold cursor-pointer"><Copy className="w-3.5 h-3.5 inline me-1" />نسخ الرابط</button>
              <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"><Printer className="w-3.5 h-3.5 inline me-1" />طباعة بوستر QR</button>
            </div>
          </div>
        </div>
      )}

      {/* MODALS: Add Order, Add Driver, Add Static Page */}
      {orderModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2"><h3 className="font-black text-base">إضافة طلبية متجر جديدة</h3><button onClick={() => setOrderModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button></div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveAddonRecord('store_orders', {
                  id: `ord-${Date.now()}`,
                  orderNo: `ORD-${String(Date.now()).slice(-5)}`,
                  date: todayIso,
                  ...oForm,
                  deliveryCost: Number(oForm.deliveryCost || 0),
                  total: Number(oForm.total || 0),
                });
                setOrderModal(false);
                showToast('تمت إضافة طلبية المتجر بنجاح');
              }}
              className="space-y-2.5"
            >
              <input required placeholder="اسم العميل *" value={oForm.customerName} onChange={(e) => setOForm({ ...oForm, customerName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <input required placeholder="رقم الجوال *" value={oForm.phone} onChange={(e) => setOForm({ ...oForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              <input required placeholder="تفاصيل الأصناف المطلوبة *" value={oForm.itemSummary} onChange={(e) => setOForm({ ...oForm, itemSummary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <div className="grid grid-cols-2 gap-2">
                <select value={oForm.paymentMethod} onChange={(e) => setOForm({ ...oForm, paymentMethod: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="الدفع عند الاستلام">الدفع عند الاستلام</option><option value="دفع نقدي">دفع نقدي</option><option value="تحويل بنكي">تحويل بنكي</option></select>
                <select value={oForm.pickupType} onChange={(e) => setOForm({ ...oForm, pickupType: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="توصيل">توصيل</option><option value="استلام من الفرع">استلام من الفرع</option></select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="تكلفة التوصيل" value={oForm.deliveryCost} onChange={(e) => setOForm({ ...oForm, deliveryCost: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                <input type="number" required placeholder="الإجمالي الكلي *" value={oForm.total} onChange={(e) => setOForm({ ...oForm, total: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ الطلبية</button>
            </form>
          </div>
        </div>
      )}

      {drvModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2"><h3 className="font-black text-base">إضافة خيار توصيل / مندوب</h3><button onClick={() => setDrvModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button></div>
            <input required placeholder="اسم الشركة / المندوب *" value={drvForm.name} onChange={(e) => setDrvForm({ ...drvForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <input required placeholder="رقم الجوال *" value={drvForm.phone} onChange={(e) => setDrvForm({ ...drvForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            <input type="number" placeholder="تكلفة التوصيل" value={drvForm.fee} onChange={(e) => setDrvForm({ ...drvForm, fee: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            <button onClick={async () => { if (!drvForm.name.trim()) return; await saveAddonRecord('store_delivery', { id: `drv-${Date.now()}`, ...drvForm, fee: Number(drvForm.fee || 0) }); setDrvModal(false); showToast('تم الحفظ'); }} className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
          </div>
        </div>
      )}

      {pageModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2"><h3 className="font-black text-base">إضافة صفحة ثابتة بالمتجر</h3><button onClick={() => setPageModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button></div>
            <input required placeholder="عنوان الصفحة *" value={pForm.title} onChange={(e) => setPForm({ ...pForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="النوع (سياسة الاسترجاع)" value={pForm.pageType} onChange={(e) => setPForm({ ...pForm, pageType: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
              <input placeholder="الرابط (return-policy)" value={pForm.slug} onChange={(e) => setPForm({ ...pForm, slug: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            </div>
            <textarea rows={3} placeholder="محتوى الصفحة..." value={pForm.content} onChange={(e) => setPForm({ ...pForm, content: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <button onClick={async () => { if (!pForm.title.trim()) return; await saveAddonRecord('store_pages', { id: `spg-${Date.now()}`, ...pForm, createdAt: todayIso }); setPageModal(false); showToast('تم حفظ الصفحة'); }} className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ الصفحة</button>
          </div>
        </div>
      )}
    </div>
  );
}
