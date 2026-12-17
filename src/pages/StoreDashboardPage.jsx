import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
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
  Eye,
  MoreVertical,
  MapPin,
  Phone,
  Ban,
  Send,
  Search,
  RefreshCw,
  Layers,
  Globe,
} from 'lucide-react';
import { CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';
import { db } from '../firebase';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { InvoiceReceiptModal } from '../components/InvoiceReceiptModal';
import { buildCleanStoreUrl, resolveStoreSlug, slugifyTitle } from '../utils/cleanRoutes';
import { resolveProductImage } from '../utils/productImageResolver';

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
    saveProduct,
    invoices,
    saveInvoice,
    contacts,
    saveContact,
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    settings,
    user,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const canEditOrder = hasPermission('sell.update') || hasPermission('pos.create');
  const canDeleteOrder = hasPermission('sell.delete');

  const todayIso = new Date().toISOString().slice(0, 10);
  const [tab, setTab] = useState(() => {
    try {
      const target = localStorage.getItem('elmghrabi_store_initial_tab');
      if (target) {
        localStorage.removeItem('elmghrabi_store_initial_tab');
        return target;
      }
    } catch {
      // ignore
    }
    return 'orders';
  });

  useEffect(() => {
    const onSwitchStoreTab = (e) => {
      if (e?.detail) {
        try {
          localStorage.removeItem('elmghrabi_store_initial_tab');
        } catch {
          // ignore
        }
        setTab(e.detail);
      }
    };
    window.addEventListener('elmghrabi-store-tab', onSwitchStoreTab);
    return () => window.removeEventListener('elmghrabi-store-tab', onSwitchStoreTab);
  }, []);

  // Store ID, Human-Readable Slug & Clean Live Store URL (no raw UID in URL!)
  const storeId = (user?.businessId || user?.uid || 'elmghrabi-main').replace(/[^a-zA-Z0-9_-]/g, '');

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
  const storeSlug = resolveStoreSlug(cfg, settings, storeId);
  const liveStoreUrl = buildCleanStoreUrl(storeSlug);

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
  const [orderSearch, setOrderSearch] = useState('');
  const [openActionId, setOpenActionId] = useState(null);
  const actionTriggerRef = useRef(null);
  const actionMenuRef = useRef(null);
  const [actionMenuPos, setActionMenuPos] = useState({ left: 16, top: 80, openUp: false, maxHeight: 320 });

  const updateActionMenuPos = useCallback(() => {
    const btn = actionTriggerRef.current;
    if (!btn || !btn.isConnected) {
      setOpenActionId(null);
      return;
    }
    const rect = btn.getBoundingClientRect();
    // Close if button scrolled outside visible viewport
    if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) {
      setOpenActionId(null);
      return;
    }
    const menuWidth = 224;
    const estHeight = 290;
    const pad = 8;
    const spaceBelow = window.innerHeight - rect.bottom - pad;
    const spaceAbove = rect.top - pad;
    const openUp = spaceBelow < Math.min(estHeight, 240) && spaceAbove > spaceBelow;
    const isRtl = document.documentElement.dir !== 'ltr';
    // In RTL, anchor right edge of menu to right edge of trigger button; in LTR, anchor left edge
    let left = isRtl ? rect.right - menuWidth : rect.left;
    left = Math.max(pad, Math.min(left, window.innerWidth - menuWidth - pad));
    const maxHeight = Math.max(160, Math.min(360, openUp ? spaceAbove - 6 : spaceBelow - 6));
    const top = openUp
      ? Math.max(pad, rect.top - 6)
      : Math.min(window.innerHeight - pad, rect.bottom + 6);
    setActionMenuPos({ left, top, openUp, maxHeight });
  }, []);

  useLayoutEffect(() => {
    if (!openActionId) return undefined;
    updateActionMenuPos();
    const handleScrollOrResize = () => updateActionMenuPos();
    const handlePointerDown = (e) => {
      if (actionMenuRef.current?.contains(e.target) || actionTriggerRef.current?.contains(e.target)) return;
      setOpenActionId(null);
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpenActionId(null);
    };
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openActionId, updateActionMenuPos]);
  const [inspectOrder, setInspectOrder] = useState(null);
  const [receiptModalInv, setReceiptModalInv] = useState(null);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [orderModal, setOrderModal] = useState(false);
  const [oForm, setOForm] = useState({
    customerName: '',
    phone: '',
    address: '',
    paymentMethod: 'الدفع عند الاستلام',
    pickupType: 'توصيل',
    driver: '',
    deliveryCost: '45',
    branch: branchesList[0] || 'الفرع الرئيسي',
    status: 'تم الطلب',
    itemSummary: '',
    selectedProductId: '',
    selectedQty: '1',
    items: [],
    total: '',
    notes: '',
  });

  // Tab 3: Delivery modal
  const [drvModal, setDrvModal] = useState(false);
  const [drvForm, setDrvForm] = useState({ name: '', phone: '', fee: '45', active: true });

  // Tab 6: Store Components builder (7 sub-tabs)
  const [compSubTab, setCompSubTab] = useState('identity');

  // Tab 7: Static CMS Pages modal (auto-slug + multi-position & multi-category publishing)
  const defaultPageForm = {
    title: '',
    pageType: 'عن المتجر',
    slug: '',
    active: true,
    showHeader: true,
    showCategoriesBar: true,
    showHomeBanner: false,
    showFooter: true,
    targetCategories: ['الكل'],
    sortOrder: 1,
    content: '',
  };
  const [pageModal, setPageModal] = useState(false);
  const [editingPageId, setEditingPageId] = useState(null);
  const [slugManual, setSlugManual] = useState(false);
  const [pForm, setPForm] = useState(defaultPageForm);

  const storeProductCategories = useMemo(
    () => Array.from(new Set(['الكل', ...(products || []).map((p) => p.category || 'عام')])),
    [products]
  );

  const openNewPageModal = () => {
    setEditingPageId(null);
    setSlugManual(false);
    setPForm({ ...defaultPageForm, sortOrder: storePages.length + 1 });
    setPageModal(true);
  };

  const openEditPageModal = (pg) => {
    setEditingPageId(pg.id);
    setSlugManual(true);
    setPForm({
      ...defaultPageForm,
      ...pg,
      targetCategories: Array.isArray(pg.targetCategories) && pg.targetCategories.length > 0 ? pg.targetCategories : ['الكل'],
    });
    setPageModal(true);
  };

  const toggleTargetCategory = (cat) => {
    setPForm((prev) => {
      const curr = Array.isArray(prev.targetCategories) ? prev.targetCategories : [];
      if (cat === 'الكل') {
        return { ...prev, targetCategories: ['الكل'] };
      }
      const withoutAll = curr.filter((c) => c !== 'الكل');
      const next = withoutAll.includes(cat)
        ? withoutAll.filter((c) => c !== cat)
        : [...withoutAll, cat];
      return { ...prev, targetCategories: next.length > 0 ? next : ['الكل'] };
    });
  };

  // Tab 8: Reviews filter
  const [revFilter, setRevFilter] = useState('all');

  // Tab 9: Contact Messages states
  const [msgSearch, setMsgSearch] = useState('');
  const [msgFilter, setMsgFilter] = useState('all');
  const [replyMsgModal, setReplyMsgModal] = useState(null);
  const [replyNoteInput, setReplyNoteInput] = useState('');
  const [newMsgModal, setNewMsgModal] = useState(false);
  const [newMsgForm, setNewMsgForm] = useState({ name: '', phone: '', email: '', subject: '', message: '' });
  const [blockMsgModal, setBlockMsgModal] = useState(null);
  const [blockReasonInput, setBlockReasonInput] = useState(
    'تم إغلاق إرسال الرسائل عن هذا الحساب لمخالفة معايير الاستخدام أو إرسال محتوى غير لائق.'
  );

  // Tab 10: Quick Add Customer
  const [cForm, setCForm] = useState({ name: '', phone: '', email: '', address: '' });

  // Sync Storefront, Live Order Tracking & Customer Contact Replies to Public Firestore Doc (`publicCustomerPortals/store_${storeId}`)
  const syncPublicStore = async (overrideCfg = cfg, overrideOrders = orders, overrideMsgs = contactMsgs, overridePages = storePages) => {
    const hidden = new Set(overrideCfg.hiddenIds || []);
    const currObj = CURRENCIES.find((c) => c.code === settings.currency) || CURRENCIES[0];
    const trackedOrders = (overrideOrders || []).slice(0, 250).map((o) => ({
      id: o.id,
      orderNo: o.orderNo || '',
      customerName: o.customerName || '',
      phone: o.phone || '',
      status: o.status || 'تم الطلب',
      pickupType: o.pickupType || 'توصيل',
      driver: o.driver || '',
      deliveryCost: Number(o.deliveryCost || 0),
      branch: o.branch || 'الفرع الرئيسي',
      date: o.date || '',
      updatedAt: o.updatedAt || o.date || new Date().toISOString(),
      itemSummary: o.itemSummary || '',
      items: Array.isArray(o.items) ? o.items : [],
      total: Number(o.total || 0),
      paymentMethod: o.paymentMethod || '',
      invoiced: !!o.invoiced,
      invoiceNumber: o.invoiceNumber || '',
    }));
    const trackedMessages = (overrideMsgs || []).slice(0, 150).map((m) => ({
      id: m.id,
      subject: m.subject || '',
      message: m.message || '',
      date: m.date || '',
      status: m.status || 'جديد',
      replyNote: m.replyNote || '',
      updatedAt: m.updatedAt || m.date || '',
    }));
    const activeSlug = resolveStoreSlug(overrideCfg, settings, storeId);
    const payload = {
      storeId,
      storeSlug: activeSlug,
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
      pages: (overridePages || []).filter((p) => p.active !== false),
      reviews: storeReviews.filter((r) => r.status === 'معتمد'),
      trackedOrders,
      trackedMessages,
      blockedContacts: Array.isArray(overrideCfg.blockedMsgContacts) ? overrideCfg.blockedMsgContacts : [],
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
          image: p.image || p.imageUrl || '',
        })),
    };
    try {
      const serialized = JSON.stringify(payload);
      localStorage.setItem(`elmghrabi_public_store_${storeId}`, serialized);
      localStorage.setItem(`elmghrabi_public_store_slug_${activeSlug}`, serialized);
      if (db) {
        const cleanDoc = JSON.parse(serialized);
        await Promise.all([
          setDoc(doc(db, 'publicCustomerPortals', `store_${storeId}`), cleanDoc),
          setDoc(doc(db, 'publicCustomerPortals', `slug_${activeSlug}`), cleanDoc),
        ]);
      }
    } catch {
      // ignore offline sync error
    }
  };

  const saveConfigAndSync = async (nextCfg) => {
    setCfg(nextCfg);
    await saveAddonRecord('store_config', { ...nextCfg, id: 'store-config-main' });
    await syncPublicStore(nextCfg, orders, contactMsgs);
    showToast(t('تم حفظ إعدادات المتجر ومزامنة المتجر العام بنجاح', 'Store settings saved & synced'));
  };

  const ordersTrackingSig = useMemo(
    () => orders.map((o) => `${o.id}:${o.status}:${o.driver || ''}:${o.invoiced ? 1 : 0}:${o.total}:${o.updatedAt || ''}`).join('|'),
    [orders]
  );
  const msgsTrackingSig = useMemo(
    () =>
      contactMsgs.map((m) => `${m.id}:${m.status}:${m.replyNote || ''}:${m.updatedAt || ''}`).join('|') +
      '::' +
      (cfg.blockedMsgContacts || []).map((b) => b.id).join(','),
    [contactMsgs, cfg.blockedMsgContacts]
  );

  const pagesSig = useMemo(
    () =>
      storePages
        .map(
          (p) =>
            `${p.id}:${p.slug}:${p.active ? 1 : 0}:${p.showHeader ? 1 : 0}:${p.showFooter ? 1 : 0}:${p.showCategoriesBar ? 1 : 0}:${p.showHomeBanner ? 1 : 0}:${(p.targetCategories || []).join(',')}:${p.title}`
        )
        .join('|'),
    [storePages]
  );

  useEffect(() => {
    syncPublicStore(cfg, orders, contactMsgs, storePages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.length, ordersTrackingSig, msgsTrackingSig, pagesSig]);

  // Absorb incoming orders & contact messages queued from PublicStorefrontPage
  useEffect(() => {
    const qOrdersKey = `elmghrabi_incoming_orders_${storeId}`;
    const qMsgsKey = `elmghrabi_incoming_messages_${storeId}`;

    const flushIncomingQueues = async () => {
      try {
        const queuedOrders = JSON.parse(localStorage.getItem(qOrdersKey) || '[]');
        if (Array.isArray(queuedOrders) && queuedOrders.length > 0) {
          localStorage.removeItem(qOrdersKey);
          for (const ord of queuedOrders) {
            await saveAddonRecord('store_orders', ord);
          }
          showToast(t(`تم استقبال ${queuedOrders.length} طلب وارد جديد من المتجر الإلكتروني!`, `${queuedOrders.length} new store orders received!`));
        }
        const queuedMsgs = JSON.parse(localStorage.getItem(qMsgsKey) || '[]');
        if (Array.isArray(queuedMsgs) && queuedMsgs.length > 0) {
          localStorage.removeItem(qMsgsKey);
          for (const m of queuedMsgs) {
            await saveAddonRecord('store_messages', m);
          }
          showToast(t(`تم استقبال ${queuedMsgs.length} رسالة تواصل جديدة من المتجر الإلكتروني!`, `${queuedMsgs.length} new store messages received!`));
        }
      } catch {
        // ignore parse errors
      }
    };

    flushIncomingQueues();
    const onStorage = (e) => {
      if (e.key === qOrdersKey || e.key === qMsgsKey) {
        flushIncomingQueues();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  const newOrdersCount = orders.filter((o) => o.status === 'تم الطلب').length;
  const unreadMsgsCount = contactMsgs.filter((m) => (m.status || 'جديد') === 'جديد').length;

  const filteredOrders = orders.filter((o) => {
    if (fBranch !== 'all' && o.branch !== fBranch) return false;
    if (fStatus !== 'all' && o.status !== fStatus) return false;
    if (fDriver !== 'all' && o.driver !== fDriver) return false;
    if (fPayMethod !== 'all' && o.paymentMethod !== fPayMethod) return false;
    if (fPickupType !== 'all' && o.pickupType !== fPickupType) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.trim().toLowerCase();
      return (
        String(o.orderNo || '').toLowerCase().includes(q) ||
        String(o.customerName || '').toLowerCase().includes(q) ||
        String(o.phone || '').toLowerCase().includes(q) ||
        String(o.itemSummary || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const buildOrderInvoiceObj = (ord) => {
    const lineItems =
      Array.isArray(ord.items) && ord.items.length > 0
        ? ord.items.map((it) => ({
            productId: it.productId || 'store',
            name: it.name,
            qty: Number(it.qty || 1),
            price: Number(it.price || 0),
          }))
        : [{ productId: 'store', name: ord.itemSummary || `طلب متجر ${ord.orderNo}`, qty: 1, price: Math.max(0, Number(ord.total || 0) - Number(ord.deliveryCost || 0)) }];

    const sub = lineItems.reduce((s, it) => s + it.qty * it.price, 0);
    return {
      invoiceNumber: ord.invoiceNumber || `STR-${String(ord.orderNo || Date.now()).replace(/[^0-9]/g, '') || String(Date.now()).slice(-5)}`,
      date: ord.date || todayIso,
      customerName: ord.customerName,
      customerPhone: ord.phone || '',
      branch: ord.branch || settings.branchName || 'الفرع الرئيسي',
      items: lineItems,
      subtotal: sub,
      discount: 0,
      vatAmount: 0,
      shipping: Number(ord.deliveryCost || 0),
      total: Number(ord.total || sub + Number(ord.deliveryCost || 0)),
      paidAmount: Number(ord.total || sub + Number(ord.deliveryCost || 0)),
      paymentMethod: ord.paymentMethod || 'الدفع عند الاستلام',
      status: 'paid',
      notes: `طلب متجر إلكتروني ${ord.orderNo}${ord.driver ? ` — المندوب: ${ord.driver}` : ''}${ord.address ? ` — العنوان: ${ord.address}` : ''}`,
      cashier: user?.name || 'admin',
    };
  };

  const handleConvertOrderToInvoice = async (ord) => {
    const invPayload = buildOrderInvoiceObj(ord);
    const createdInv = await saveInvoice(invPayload);
    // Deduct stock for matched products
    if (Array.isArray(ord.items)) {
      for (const it of ord.items) {
        const prod = products.find((p) => p.id === it.productId || p.name === it.name);
        if (prod && Number(prod.stock || 0) < 9000) {
          await saveProduct({ ...prod, stock: Math.max(0, Number(prod.stock || 0) - Number(it.qty || 1)) });
        }
      }
    }
    await saveAddonRecord('store_orders', {
      ...ord,
      status: 'منجز',
      invoiced: true,
      invoiceNumber: createdInv?.invoiceNumber || invPayload.invoiceNumber,
      updatedAt: new Date().toISOString(),
    });
    setReceiptModalInv(createdInv || invPayload);
    showToast(t('تم تحويل طلب المتجر إلى فاتورة مبيعات فعلية وخصم المخزون بنجاح', 'Order converted to invoice & stock deducted'));
  };

  const getOrderTrackUrl = (ord) => buildCleanStoreUrl(storeSlug, `/track/${encodeURIComponent(ord?.orderNo || '')}`);

  const handleSendOrderWhatsApp = (ord) => {
    const trackUrl = getOrderTrackUrl(ord);
    const tpl =
      cfg.whatsappTemplate ||
      'مرحباً {customer_name}، طلبك رقم {order_no} من {business_name} بقيمة {order_total} حالته الآن: {order_status}';
    let filled = tpl
      .replace(/\{customer_name\}/g, ord.customerName || 'عميلنا العزيز')
      .replace(/\{order_no\}/g, ord.orderNo || '')
      .replace(/\{order_total\}/g, formatMoney(ord.total || 0))
      .replace(/\{order_status\}/g, ord.status || 'تم الطلب')
      .replace(/\{business_name\}/g, cfg.storeName || settings.businessName || 'المتجر')
      .replace(/\{location_name\}/g, ord.branch || 'الفرع الرئيسي')
      .replace(/\{customer_phone\}/g, ord.phone || '')
      .replace(/\{delivery_address\}/g, ord.address || 'استلام من الفرع')
      .replace(/\{tracking_link\}/g, trackUrl);
    if (!tpl.includes('{tracking_link}')) {
      filled += `\n📍 تتبع حالة طلبك مباشرة: ${trackUrl}`;
    }
    const cleanPhone = String(ord.phone || '').replace(/[^0-9]/g, '');
    const waPhone = cleanPhone.startsWith('0') ? `2${cleanPhone}` : cleanPhone;
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(filled)}`
      : `https://wa.me/?text=${encodeURIComponent(filled)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const openAddOrEditOrderModal = (existing = null) => {
    setOpenActionId(null);
    if (existing) {
      setEditingOrderId(existing.id);
      setOForm({
        customerName: existing.customerName || '',
        phone: existing.phone || '',
        address: existing.address || '',
        paymentMethod: existing.paymentMethod || 'الدفع عند الاستلام',
        pickupType: existing.pickupType || 'توصيل',
        driver: existing.driver || '',
        deliveryCost: String(existing.deliveryCost ?? cfg.defaultDeliveryFee ?? 45),
        branch: existing.branch || branchesList[0] || 'الفرع الرئيسي',
        status: existing.status || 'تم الطلب',
        itemSummary: existing.itemSummary || '',
        selectedProductId: '',
        selectedQty: '1',
        items: existing.items || [],
        total: String(existing.total || ''),
        notes: existing.notes || '',
      });
    } else {
      setEditingOrderId(null);
      setOForm({
        customerName: '',
        phone: '',
        address: '',
        paymentMethod: 'الدفع عند الاستلام',
        pickupType: 'توصيل',
        driver: deliveryDrivers[0]?.name || '',
        deliveryCost: String(cfg.defaultDeliveryFee ?? 45),
        branch: branchesList[0] || 'الفرع الرئيسي',
        status: 'تم الطلب',
        itemSummary: '',
        selectedProductId: '',
        selectedQty: '1',
        items: [],
        total: '',
        notes: '',
      });
    }
    setOrderModal(true);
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
            {tb.id === 'messages' && unreadMsgsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-900 text-[10px] font-black">
                {unreadMsgsCount}
              </span>
            )}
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
              <button onClick={() => openAddOrEditOrderModal(null)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Plus className="w-4 h-4" />{t('+ إضافة طلبية', '+ Add Order')}
              </button>
            </div>
          </div>

          {ordersSubTab === 'orders' ? (
            <>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-3 grid sm:grid-cols-6 gap-2.5 text-xs no-print">
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder={t('بحث برقم الطلب / العميل / الجوال...', 'Search order...')}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500"
                />
                <select value={fBranch} onChange={(e) => setFBranch(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">الفرع: الكل</option>
                  {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">الحالة: الكل</option>
                  <option value="تم الطلب">تم الطلب</option>
                  <option value="جاري التجهيز">جاري التجهيز</option>
                  <option value="خرج للتوصيل">خرج للتوصيل</option>
                  <option value="جزئي">جزئي</option>
                  <option value="منجز">منجز</option>
                  <option value="ملغى">ملغى</option>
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

              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-visible shadow-xs">
                <div className="overflow-x-auto">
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
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={(e) => {
                                  if (openActionId === ord.id) {
                                    setOpenActionId(null);
                                    actionTriggerRef.current = null;
                                  } else {
                                    actionTriggerRef.current = e.currentTarget;
                                    setOpenActionId(ord.id);
                                  }
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition ${
                                  openActionId === ord.id
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                }`}
                              >
                                <MoreVertical className="w-3 h-3" />
                                {t('إجراءات', 'Actions')}
                              </button>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-mono font-bold text-blue-700">{ord.orderNo}</div>
                            {ord.invoiced && <span className="text-[10px] font-black text-emerald-700">✓ {ord.invoiceNumber || 'مفوتر'}</span>}
                          </td>
                          <td className="px-3 py-2.5 font-extrabold">{ord.customerName}</td>
                          <td className="px-3 py-2.5 font-mono">{ord.phone}</td>
                          <td className="px-3 py-2.5 text-center">{ord.paymentMethod}</td>
                          <td className="px-3 py-2.5 text-center">{ord.pickupType}</td>
                          <td className="px-3 py-2.5 font-bold text-slate-700">{ord.driver || '—'}</td>
                          <td className="px-3 py-2.5 text-end">{formatMoney(ord.deliveryCost || 0)}</td>
                          <td className="px-3 py-2.5">{ord.branch}</td>
                          <td className="px-3 py-2.5 text-center">
                            <select
                              value={ord.status}
                              disabled={!canEditOrder}
                              onChange={async (e) => {
                                await saveAddonRecord('store_orders', { ...ord, status: e.target.value, updatedAt: new Date().toISOString() });
                                showToast('تم تحديث حالة الطلب ومزامنتها لتتبع العميل');
                              }}
                              className={`px-2 py-0.5 rounded-lg border border-slate-200 text-[11px] font-bold ${
                                ord.status === 'منجز'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : ord.status === 'ملغى'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-blue-50 text-blue-800'
                              }`}
                            >
                              <option value="تم الطلب">تم الطلب</option>
                              <option value="جاري التجهيز">جاري التجهيز</option>
                              <option value="خرج للتوصيل">خرج للتوصيل</option>
                              <option value="جزئي">جزئي</option>
                              <option value="منجز">منجز</option>
                              <option value="ملغى">ملغى</option>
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
                <div>
                  <label className="block font-bold text-slate-600 mb-1">الاسم المختصر في الرابط (Clean Link Slug):</label>
                  <input
                    value={cfg.storeSlug ?? ''}
                    placeholder={storeSlug}
                    onChange={(e) => setCfg({ ...cfg, storeSlug: slugifyTitle(e.target.value, '') })}
                    className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/40 font-mono text-blue-700 font-bold"
                  />
                  <div className="text-[10px] text-slate-500 mt-1 font-mono truncate" dir="ltr">{liveStoreUrl}</div>
                </div>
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
              {products.filter((p) => !(cfg.hiddenIds || []).includes(p.id)).slice(0, 4).map((p) => {
                const imgRes = resolveProductImage(p);
                return (
                  <div key={p.id} className="bg-white rounded-xl p-2 border border-slate-200 text-[11px]">
                    <div className="w-full h-16 rounded-lg overflow-hidden mb-1.5 bg-slate-100">
                      <img src={imgRes.src} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="font-bold truncate">{p.name}</div>
                    <div className="font-black mt-1" style={{ color: cfg.primaryColor }}>{formatMoney(p.salePrice)}</div>
                  </div>
                );
              })}
            </div>
            <div className="p-2.5 text-center text-[10px] text-slate-500 border-t border-slate-200">{cfg.footerText}</div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 7: الصفحات (توليد رابط تلقائي + نشر على صفحات وأقسام متعددة)     */}
      {/* ===================================================================== */}
      {tab === 'pages' && (
        <div className="space-y-4">
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-black text-blue-900 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-blue-600" />
                إدارة صفحات المتجر التلقائية والنشر متعدد الأقسام
              </div>
              <p className="text-[11px] text-blue-700">
                عند إضافة أي صفحة يتم توليد رابطها النظيف تلقائياً، ويمكنك نشرها في الهيدر، شريط الأقسام، الرئيسية، الفوتر، وربطها بعدة أقسام منتجات معاً.
              </p>
            </div>
            <button
              onClick={openNewPageModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              إضافة صفحة جديدة
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">العنوان والنوع</th>
                  <th className="px-3 py-3 text-start">الرابط التلقائي المباشر</th>
                  <th className="px-3 py-3 text-start">مواضع النشر والأقسام</th>
                  <th className="px-3 py-3 text-center">الحالة</th>
                  <th className="px-3 py-3 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {storePages.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-bold">
                      لا توجد صفحات مخصصة مضافة بعد — اضغط «إضافة صفحة جديدة» ليتم توليد الرابط تلقائياً ونشرها
                    </td>
                  </tr>
                ) : (
                  storePages.map((pg) => {
                    const cleanSlug = pg.slug || slugifyTitle(pg.title, pg.id);
                    const fullUrl = buildCleanStoreUrl(storeSlug, `/page/${cleanSlug}`);
                    const placements = [
                      pg.showHeader && 'الهيدر',
                      pg.showCategoriesBar && 'شريط الأقسام',
                      pg.showHomeBanner && 'الرئيسية والعروض',
                      pg.showFooter && 'الفوتر',
                    ].filter(Boolean);
                    const cats = Array.isArray(pg.targetCategories) && pg.targetCategories.length > 0
                      ? pg.targetCategories
                      : ['الكل'];

                    return (
                      <tr key={pg.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-3">
                          <div className="font-black text-slate-900">{pg.title}</div>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                            {pg.pageType || 'صفحة'}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span dir="ltr" className="font-mono text-[11px] text-blue-700 bg-blue-50 px-2 py-1 rounded-lg border border-blue-100">
                              /page/{cleanSlug}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(fullUrl);
                                showToast(`تم نسخ رابط الصفحة: ${fullUrl}`);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-black cursor-pointer"
                              title="نسخ الرابط الكامل"
                            >
                              <Copy className="w-3 h-3" />
                              نسخ الرابط
                            </button>
                            <a
                              href={fullUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-black"
                              title="فتح الصفحة بالمتجر"
                            >
                              <ExternalLink className="w-3 h-3" />
                              فتح
                            </a>
                          </div>
                        </td>
                        <td className="px-3 py-3 space-y-1">
                          <div className="flex flex-wrap gap-1">
                            {placements.length > 0 ? (
                              placements.map((pl) => (
                                <span key={pl} className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-extrabold">
                                  {pl}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-slate-400">رابط مباشر فقط</span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {cats.map((c) => (
                              <span key={c} className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                قسم: {c}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextActive = pg.active === false;
                              await saveAddonRecord('store_pages', { ...pg, active: nextActive });
                              showToast(nextActive ? 'تم تفعيل ونشر الصفحة' : 'تم إخفاء الصفحة مؤقتاً');
                            }}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black cursor-pointer ${
                              pg.active !== false
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {pg.active !== false ? 'نشط ومنشور' : 'مخفي'}
                          </button>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditPageModal(pg)}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                              title="تعديل الصفحة ومواضع النشر"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeAddonRecord('store_pages', pg.id)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title="حذف الصفحة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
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
      {tab === 'messages' && (() => {
        const filteredMsgs = contactMsgs.filter((m) => {
          if (msgFilter !== 'all' && (m.status || 'جديد') !== msgFilter) return false;
          if (msgSearch.trim()) {
            const q = msgSearch.trim().toLowerCase();
            return (
              String(m.name || '').toLowerCase().includes(q) ||
              String(m.phone || '').toLowerCase().includes(q) ||
              String(m.subject || '').toLowerCase().includes(q) ||
              String(m.message || '').toLowerCase().includes(q)
            );
          }
          return true;
        });
        const blockedList = Array.isArray(cfg.blockedMsgContacts) ? cfg.blockedMsgContacts : [];
        const findBlockedEntry = (m) => {
          const digits = String(m.phone || '').replace(/[^0-9]/g, '');
          const last9 = digits.length >= 9 ? digits.slice(-9) : '';
          const em = String(m.email || '').trim().toLowerCase();
          return blockedList.find(
            (b) =>
              (digits && (b.phoneDigits === digits || (last9 && b.phoneDigits?.endsWith(last9)))) ||
              (em && b.email && b.email.toLowerCase() === em)
          );
        };
        const unblockCustomer = async (blockId) => {
          const nextBlocked = blockedList.filter((b) => b.id !== blockId);
          await saveConfigAndSync({ ...cfg, blockedMsgContacts: nextBlocked });
          showToast('تم فك الحظر وإعادة فتح الرسائل للعميل');
        };
        const sendMsgWhatsApp = (m) => {
          const cleanPhone = String(m.phone || '').replace(/[^0-9]/g, '');
          const waPhone = cleanPhone.startsWith('0') ? `2${cleanPhone}` : cleanPhone;
          const text = encodeURIComponent(
            `مرحباً ${m.name || 'عميلنا العزيز'}، بخصوص رسالتك في متجر ${cfg.storeName} (${m.subject}):\n` +
              `${m.replyNote ? m.replyNote : 'تم استلام رسالتك ويسعدنا خدمتك!'}`
          );
          window.open(waPhone ? `https://wa.me/${waPhone}?text=${text}` : `https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
        };
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white rounded-2xl p-4 border border-slate-200"><div className="text-xs font-bold text-slate-500">إجمالي رسائل التواصل</div><div className="text-2xl font-black mt-1">{contactMsgs.length}</div></div>
              <div className="bg-white rounded-2xl p-4 border border-amber-200"><div className="text-xs font-bold text-amber-700">رسائل جديدة (بانتظار الرد)</div><div className="text-2xl font-black mt-1 text-amber-700">{unreadMsgsCount}</div></div>
              <div className="bg-white rounded-2xl p-4 border border-rose-200"><div className="text-xs font-bold text-rose-700">عملاء مغلق عنهم الرسائل</div><div className="text-2xl font-black mt-1 text-rose-700">{blockedList.length}</div></div>
            </div>

            {blockedList.length > 0 && (
              <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-black text-rose-800 flex items-center gap-1">
                  <Ban className="w-3.5 h-3.5" />
                  عملاء محظورون من إرسال الرسائل:
                </span>
                {blockedList.map((b) => (
                  <span key={b.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-rose-200 text-rose-800 font-bold">
                    <span>{b.name || b.phone} ({b.phone})</span>
                    <button
                      onClick={() => unblockCustomer(b.id)}
                      className="text-emerald-700 hover:underline font-black cursor-pointer"
                    >
                      فك الحظر
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs text-xs">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative min-w-[200px] flex-1 max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                  <input value={msgSearch} onChange={(e) => setMsgSearch(e.target.value)} placeholder="بحث بالاسم أو الجوال أو الموضوع..." className="w-full ps-8 pe-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500" />
                </div>
                <select value={msgFilter} onChange={(e) => setMsgFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">الحالة: الكل</option>
                  <option value="جديد">جديد</option>
                  <option value="قيد المتابعة">قيد المتابعة</option>
                  <option value="تم الرد">تم الرد</option>
                  <option value="مغلق">مغلق</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(buildCleanStoreUrl(storeSlug, '/contact'));
                    showToast('تم نسخ رابط صفحة تواصل العملاء في المتجر');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  نسخ رابط «تواصل معنا»
                </button>
                <button
                  onClick={() => setNewMsgModal(true)}
                  className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  تسجيل رسالة عميل
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-start">العميل</th>
                    <th className="px-4 py-3 text-start">رقم الجوال</th>
                    <th className="px-4 py-3 text-start">الموضوع والرسالة</th>
                    <th className="px-4 py-3 text-start">تاريخ الإنشاء</th>
                    <th className="px-4 py-3 text-center">الحالة</th>
                    <th className="px-4 py-3 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMsgs.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد رسائل تواصل واردة من المتجر حتى الآن — يمكن للعملاء إرسال الرسائل من زر «تواصل معنا» في رابط المتجر العام</td></tr>
                  ) : (
                    filteredMsgs.map((m) => {
                      const blockedEntry = findBlockedEntry(m);
                      return (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-black text-slate-900 flex items-center gap-1.5">
                            <span>{m.name}</span>
                            {blockedEntry && (
                              <span className="px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-700 text-[9px] font-black">
                                محظور من الرسائل
                              </span>
                            )}
                          </div>
                          {m.email && <div className="text-[11px] text-slate-400">{m.email}</div>}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold">{m.phone}</td>
                        <td className="px-4 py-3 max-w-xs">
                          <div className="font-extrabold text-blue-700">{m.subject}</div>
                          {m.message && <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{m.message}</div>}
                          {m.replyNote && (
                            <div className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg mt-1 font-bold">
                              ✓ الرد: {m.replyNote}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono">{m.date}</td>
                        <td className="px-4 py-3 text-center">
                          <select
                            value={m.status || 'جديد'}
                            onChange={async (e) => {
                              await saveAddonRecord('store_messages', { ...m, status: e.target.value, updatedAt: new Date().toISOString() });
                              showToast('تم تحديث حالة الرسالة');
                            }}
                            className={`px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-bold ${
                              m.status === 'تم الرد' ? 'bg-emerald-50 text-emerald-800' : m.status === 'مغلق' ? 'bg-slate-100 text-slate-700' : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            <option value="جديد">جديد</option>
                            <option value="قيد المتابعة">قيد المتابعة</option>
                            <option value="تم الرد">تم الرد</option>
                            <option value="مغلق">مغلق</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => { setReplyMsgModal(m); setReplyNoteInput(m.replyNote || ''); }}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              رد وحفظ
                            </button>
                            <button
                              onClick={() => sendMsgWhatsApp(m)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <MessageCircle className="w-3 h-3" />
                              واتساب
                            </button>
                            {blockedEntry ? (
                              <button
                                onClick={() => unblockCustomer(blockedEntry.id)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="السماح للعميل بإرسال الرسائل مرة أخرى"
                              >
                                فك الحظر
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  setBlockReasonInput(
                                    'تم إغلاق إرسال الرسائل عن هذا الحساب لمخالفة معايير الاستخدام أو إرسال محتوى غير لائق.'
                                  );
                                  setBlockMsgModal(m);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="إغلاق الرسائل عن هذا العميل"
                              >
                                <Ban className="w-3 h-3" />
                                إغلاق الرسائل
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (window.confirm(`حذف رسالة ${m.name}؟`)) {
                                  removeAddonRecord('store_messages', m.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="حذف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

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

      {/* MODALS: Add/Edit Order, Inspect Order, Receipt Modal, Add Driver, Add Static Page */}
      {orderModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-3 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">
                {editingOrderId ? t('تعديل طلب المتجر وتعيين المندوب', 'Edit Store Order') : t('إضافة طلبية متجر جديدة', 'Add Store Order')}
              </h3>
              <button onClick={() => setOrderModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const existing = editingOrderId ? orders.find((x) => x.id === editingOrderId) : null;
                const itemsTotal = (oForm.items || []).reduce((s, it) => s + Number(it.qty || 1) * Number(it.price || 0), 0);
                const computedTotal = oForm.total !== '' ? Number(oForm.total) : itemsTotal + Number(oForm.deliveryCost || 0);
                await saveAddonRecord('store_orders', {
                  ...(existing || {}),
                  id: editingOrderId || `ord-${Date.now()}`,
                  orderNo: existing?.orderNo || `ORD-${String(Date.now()).slice(-5)}`,
                  date: existing?.date || todayIso,
                  updatedAt: new Date().toISOString(),
                  customerName: oForm.customerName.trim(),
                  phone: oForm.phone.trim(),
                  address: oForm.address.trim(),
                  paymentMethod: oForm.paymentMethod,
                  pickupType: oForm.pickupType,
                  driver: oForm.driver,
                  deliveryCost: Number(oForm.deliveryCost || 0),
                  branch: oForm.branch,
                  status: oForm.status,
                  items: oForm.items || [],
                  itemSummary: oForm.itemSummary.trim() || (oForm.items || []).map((it) => `${it.name} × ${it.qty}`).join('، '),
                  total: computedTotal,
                  notes: oForm.notes.trim(),
                });
                setOrderModal(false);
                setEditingOrderId(null);
                showToast(editingOrderId ? 'تم تحديث الطلب بنجاح' : 'تمت إضافة طلبية المتجر بنجاح');
              }}
              className="space-y-2.5"
            >
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="اسم العميل *" value={oForm.customerName} onChange={(e) => setOForm({ ...oForm, customerName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                <input required placeholder="رقم الجوال *" value={oForm.phone} onChange={(e) => setOForm({ ...oForm, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <input placeholder="عنوان التوصيل" value={oForm.address} onChange={(e) => setOForm({ ...oForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />

              {/* Quick pick product from inventory */}
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="font-bold text-slate-600">إضافة أصناف من المخزون (اختياري):</div>
                <div className="flex gap-1.5">
                  <select value={oForm.selectedProductId} onChange={(e) => setOForm({ ...oForm, selectedProductId: e.target.value })} className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">
                    <option value="">اختر صنفاً لإضافته للطلب...</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatMoney(p.salePrice)})</option>)}
                  </select>
                  <input type="number" min="1" value={oForm.selectedQty} onChange={(e) => setOForm({ ...oForm, selectedQty: e.target.value })} className="w-14 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-center font-bold" />
                  <button
                    type="button"
                    onClick={() => {
                      const p = products.find((x) => x.id === oForm.selectedProductId);
                      if (!p) return;
                      const q = Math.max(1, Number(oForm.selectedQty || 1));
                      const nextItems = [...(oForm.items || []), { productId: p.id, name: p.name, qty: q, price: Number(p.salePrice || 0) }];
                      const nextSum = nextItems.reduce((s, it) => s + it.qty * it.price, 0) + Number(oForm.deliveryCost || 0);
                      setOForm({
                        ...oForm,
                        selectedProductId: '',
                        selectedQty: '1',
                        items: nextItems,
                        itemSummary: nextItems.map((it) => `${it.name} × ${it.qty}`).join('، '),
                        total: String(nextSum),
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-extrabold cursor-pointer"
                  >
                    + أضف
                  </button>
                </div>
              </div>

              <input required placeholder="ملخص الأصناف المطلوبة *" value={oForm.itemSummary} onChange={(e) => setOForm({ ...oForm, itemSummary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />

              <div className="grid grid-cols-2 gap-2">
                <select value={oForm.paymentMethod} onChange={(e) => setOForm({ ...oForm, paymentMethod: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="الدفع عند الاستلام">الدفع عند الاستلام</option><option value="دفع نقدي">دفع نقدي</option><option value="تحويل بنكي">تحويل بنكي</option></select>
                <select value={oForm.pickupType} onChange={(e) => setOForm({ ...oForm, pickupType: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="توصيل">توصيل</option><option value="استلام من الفرع">استلام من الفرع</option></select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={oForm.driver} onChange={(e) => {
                  const d = deliveryDrivers.find((x) => x.name === e.target.value);
                  setOForm({ ...oForm, driver: e.target.value, deliveryCost: d ? String(d.fee) : oForm.deliveryCost });
                }} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="">بدون مندوب محدد</option>
                  {deliveryDrivers.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
                <select value={oForm.status} onChange={(e) => setOForm({ ...oForm, status: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="تم الطلب">تم الطلب</option>
                  <option value="جاري التجهيز">جاري التجهيز</option>
                  <option value="خرج للتوصيل">خرج للتوصيل</option>
                  <option value="جزئي">جزئي</option>
                  <option value="منجز">منجز</option>
                  <option value="ملغى">ملغى</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="تكلفة التوصيل" value={oForm.deliveryCost} onChange={(e) => setOForm({ ...oForm, deliveryCost: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                <input type="number" required placeholder="الإجمالي الكلي *" value={oForm.total} onChange={(e) => setOForm({ ...oForm, total: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
              </div>
              <input placeholder="ملاحظات..." value={oForm.notes} onChange={(e) => setOForm({ ...oForm, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                {editingOrderId ? 'حفظ التعديلات' : 'حفظ الطلبية'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Order Details Modal (فحص) */}
      {inspectOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">تفاصيل طلب المتجر: {inspectOrder.orderNo}</h3>
                <div className="text-[11px] text-slate-500">{inspectOrder.date} • {inspectOrder.branch}</div>
              </div>
              <button onClick={() => setInspectOrder(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4 space-y-2 border border-slate-200/80">
              <div className="flex justify-between"><span className="text-slate-500 font-bold">العميل:</span><span className="font-black">{inspectOrder.customerName}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold inline-flex items-center gap-1"><Phone className="w-3 h-3" />الجوال:</span><span className="font-mono font-bold">{inspectOrder.phone}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold inline-flex items-center gap-1"><MapPin className="w-3 h-3" />العنوان:</span><span>{inspectOrder.address || inspectOrder.pickupType}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold">مندوب التوصيل:</span><span className="font-bold text-blue-700">{inspectOrder.driver || 'غير معين'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold">طريقة الدفع:</span><span className="font-bold">{inspectOrder.paymentMethod}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold">الحالة:</span><span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-black">{inspectOrder.status}</span></div>
            </div>
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <div className="bg-slate-50 px-3 py-2 font-black text-slate-700 border-b border-slate-200">الأصناف المطلوبة</div>
              <div className="p-3 space-y-1.5">
                {Array.isArray(inspectOrder.items) && inspectOrder.items.length > 0 ? (
                  inspectOrder.items.map((it, i) => (
                    <div key={i} className="flex justify-between font-bold">
                      <span>{it.name} × {it.qty}</span>
                      <span className="text-blue-700">{formatMoney(it.qty * it.price)}</span>
                    </div>
                  ))
                ) : (
                  <div className="font-bold">{inspectOrder.itemSummary}</div>
                )}
                <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between font-bold text-slate-600">
                  <span>تكلفة التوصيل:</span><span>{formatMoney(inspectOrder.deliveryCost || 0)}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-emerald-700">
                  <span>الإجمالي الكلي:</span><span>{formatMoney(inspectOrder.total)}</span>
                </div>
              </div>
            </div>
            {inspectOrder.notes && <div className="text-slate-600 bg-amber-50 p-2.5 rounded-xl border border-amber-200"><b>ملاحظات:</b> {inspectOrder.notes}</div>}
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(getOrderTrackUrl(inspectOrder));
                  showToast(t('تم نسخ رابط تتبع الطلب للعميل', 'Tracking link copied'));
                }}
                className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />رابط التتبع
              </button>
              <button onClick={() => handleSendOrderWhatsApp(inspectOrder)} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"><MessageCircle className="w-3.5 h-3.5" />واتساب</button>
              <button onClick={() => { setReceiptModalInv(buildOrderInvoiceObj(inspectOrder)); setInspectOrder(null); }} className="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"><Printer className="w-3.5 h-3.5" />طباعة</button>
              {!inspectOrder.invoiced && canEditOrder && (
                <button onClick={() => { handleConvertOrderToInvoice(inspectOrder); setInspectOrder(null); }} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"><ArrowRightLeft className="w-3.5 h-3.5" />تحويل لفاتورة</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice / Order Receipt Modal */}
      {receiptModalInv && (
        <InvoiceReceiptModal invoice={receiptModalInv} onClose={() => setReceiptModalInv(null)} />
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

      {pageModal && (() => {
        const effectiveSlug = slugifyTitle(pForm.slug || pForm.title || 'page', `page-${Date.now().toString().slice(-4)}`);
        const previewPageUrl = buildCleanStoreUrl(storeSlug, `/page/${effectiveSlug}`);
        return (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 text-xs max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900">
                {editingPageId ? 'تعديل صفحة المتجر وإعدادات النشر' : 'إضافة صفحة جديدة وتوليد الرابط تلقائياً'}
              </h3>
              <button onClick={() => setPageModal(false)} className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">عنوان الصفحة *</label>
                <input
                  required
                  placeholder="مثال: عروض الصيف أو سياسة الاسترجاع"
                  value={pForm.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setPForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: slugManual ? prev.slug : slugifyTitle(nextTitle, 'page'),
                    }));
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 outline-none font-bold"
                />
              </div>

              <div>
                <label className="block font-extrabold text-slate-700 mb-1">تصنيف / نوع الصفحة</label>
                <select
                  value={pForm.pageType}
                  onChange={(e) => setPForm({ ...pForm, pageType: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold outline-none"
                >
                  <option value="عن المتجر">عن المتجر</option>
                  <option value="عروض وتخفيضات">عروض وتخفيضات</option>
                  <option value="سياسة الاسترجاع">سياسة الاسترجاع</option>
                  <option value="الشحن والتوصيل">الشحن والتوصيل</option>
                  <option value="صفحة قسم مخصص">صفحة قسم مخصص</option>
                  <option value="الضمان والصيانة">الضمان والصيانة</option>
                  <option value="الشروط والأحكام">الشروط والأحكام</option>
                </select>
              </div>
            </div>

            {/* Auto-Generated Slug + Full Clean Link Preview */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="font-extrabold text-slate-700">الرابط المختصر (Slug) — يتولد تلقائياً</label>
                <button
                  type="button"
                  onClick={() => {
                    setSlugManual(false);
                    setPForm((prev) => ({ ...prev, slug: slugifyTitle(prev.title, 'page') }));
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-black text-blue-600 hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  توليد تلقائي من العنوان
                </button>
              </div>
              <input
                dir="ltr"
                placeholder="auto-generated-link"
                value={pForm.slug}
                onChange={(e) => {
                  setSlugManual(true);
                  setPForm({ ...pForm, slug: slugifyTitle(e.target.value, '') });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs outline-none focus:border-blue-500"
              />
              <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-blue-100 px-3 py-2">
                <span dir="ltr" className="font-mono text-[11px] text-blue-700 truncate">
                  {previewPageUrl}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(previewPageUrl);
                    showToast('تم نسخ رابط الصفحة التلقائي');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-black shrink-0 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  نسخ الرابط
                </button>
              </div>
            </div>

            {/* Multi-Position Publishing Across Different Store Areas */}
            <div className="rounded-2xl bg-blue-50/50 border border-blue-200/70 p-3.5 space-y-2.5">
              <div className="font-black text-slate-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-600" />
                أماكن النشر داخل المتجر (اختر صفحة أو أكثر):
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'showHeader', label: 'الهيدر العلوي (أعلى المتجر)' },
                  { key: 'showCategoriesBar', label: 'شريط الأقسام والتنقل' },
                  { key: 'showHomeBanner', label: 'الصفحة الرئيسية والعروض' },
                  { key: 'showFooter', label: 'الفوتر السفلي (أسفل المتجر)' },
                ].map((pos) => (
                  <label
                    key={pos.key}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer transition font-bold ${
                      pForm[pos.key]
                        ? 'bg-white border-blue-400 text-blue-800 shadow-2xs'
                        : 'bg-white/60 border-slate-200 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={!!pForm[pos.key]}
                      onChange={(e) => setPForm({ ...pForm, [pos.key]: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span>{pos.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Multi-Category Target Publishing */}
            <div className="rounded-2xl bg-emerald-50/50 border border-emerald-200/70 p-3.5 space-y-2">
              <div className="font-black text-slate-900">
                نشر الصفحة داخل أقسام متعددة بالمتجر (اختيار متعدد):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {storeProductCategories.map((cat) => {
                  const selected = (pForm.targetCategories || ['الكل']).includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleTargetCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
                        selected
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 mb-1">محتوى وتفاصيل الصفحة</label>
              <textarea
                rows={4}
                placeholder="اكتب محتوى الصفحة، تفاصيل العرض، أو التعليمات للعملاء..."
                value={pForm.content}
                onChange={(e) => setPForm({ ...pForm, content: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pForm.active !== false}
                  onChange={(e) => setPForm({ ...pForm, active: e.target.checked })}
                />
                <span>نشر الصفحة مباشرة بالمتجر</span>
              </label>
              <button
                type="button"
                onClick={async () => {
                  if (!pForm.title.trim()) {
                    showToast('يرجى إدخال عنوان الصفحة أولاً');
                    return;
                  }
                  const finalSlug = slugifyTitle(
                    pForm.slug || pForm.title,
                    `page-${Date.now().toString().slice(-4)}`
                  );
                  const record = {
                    ...pForm,
                    id: editingPageId || `spg-${Date.now()}`,
                    slug: finalSlug,
                    createdAt: pForm.createdAt || todayIso,
                    updatedAt: new Date().toISOString(),
                  };
                  await saveAddonRecord('store_pages', record);
                  const nextPages = editingPageId
                    ? storePages.map((p) => (p.id === record.id ? record : p))
                    : [record, ...storePages];
                  await syncPublicStore(cfg, orders, contactMsgs, nextPages);
                  setPageModal(false);
                  showToast('تم حفظ الصفحة وتوليد الرابط ونشرها في الأقسام المختارة!');
                }}
                className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-black cursor-pointer shadow-sm"
              >
                {editingPageId ? 'حفظ التعديلات ومزامنة' : 'حفظ ونشر الصفحة'}
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Reply & Add Contact Message Modals */}
      {replyMsgModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">الرد على رسالة — {replyMsgModal.name}</h3>
              <button onClick={() => setReplyMsgModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
              <div className="font-extrabold text-blue-700">{replyMsgModal.subject}</div>
              {replyMsgModal.message && <p className="text-slate-600">{replyMsgModal.message}</p>}
              <div className="text-[11px] font-mono text-slate-400">{replyMsgModal.phone} • {replyMsgModal.date}</div>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">نص الرد (يظهر مباشرة للعميل في تبويب «رسائلي والردود» بالمتجر)</label>
              <textarea rows={3} placeholder="اكتب رد المتجر للعميل هنا..." value={replyNoteInput} onChange={(e) => setReplyNoteInput(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500" />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setReplyMsgModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إلغاء</button>
              <button
                onClick={async () => {
                  await saveAddonRecord('store_messages', {
                    ...replyMsgModal,
                    replyNote: replyNoteInput.trim(),
                    status: 'تم الرد',
                    updatedAt: new Date().toISOString(),
                  });
                  setReplyMsgModal(null);
                  showToast('تم حفظ الرد ومزامنته للعميل في المتجر');
                }}
                className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer"
              >
                حفظ الرد وتحديث الحالة
              </button>
            </div>
          </div>
        </div>
      )}

      {newMsgModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">تسجيل رسالة تواصل مع عميل</h3>
              <button onClick={() => setNewMsgModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newMsgForm.name.trim() || !newMsgForm.subject.trim()) return;
                await saveAddonRecord('store_messages', {
                  id: `msg-${Date.now()}`,
                  name: newMsgForm.name.trim(),
                  phone: newMsgForm.phone.trim(),
                  email: newMsgForm.email.trim(),
                  subject: newMsgForm.subject.trim(),
                  message: newMsgForm.message.trim(),
                  date: todayIso,
                  updatedAt: new Date().toISOString(),
                  status: 'جديد',
                  replyNote: '',
                });
                setNewMsgForm({ name: '', phone: '', email: '', subject: '', message: '' });
                setNewMsgModal(false);
                showToast('تم حفظ رسالة التواصل');
              }}
              className="space-y-2.5"
            >
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="اسم العميل *" value={newMsgForm.name} onChange={(e) => setNewMsgForm({ ...newMsgForm, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                <input required placeholder="رقم الجوال *" value={newMsgForm.phone} onChange={(e) => setNewMsgForm({ ...newMsgForm, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <input placeholder="البريد الإلكتروني (اختياري)" value={newMsgForm.email} onChange={(e) => setNewMsgForm({ ...newMsgForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <input required placeholder="موضوع الرسالة *" value={newMsgForm.subject} onChange={(e) => setNewMsgForm({ ...newMsgForm, subject: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <textarea required rows={3} placeholder="نص الرسالة أو الملاحظة *" value={newMsgForm.message} onChange={(e) => setNewMsgForm({ ...newMsgForm, message: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ الرسالة</button>
            </form>
          </div>
        </div>
      )}

      {blockMsgModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base text-rose-700 flex items-center gap-1.5">
                <Ban className="w-4 h-4" />
                إغلاق الرسائل عن العميل — {blockMsgModal.name}
              </h3>
              <button onClick={() => setBlockMsgModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-slate-600 font-bold">
              سيتم منع العميل صاحب الجوال (<span className="font-mono text-slate-900">{blockMsgModal.phone}</span>) من إرسال أي رسائل جديدة داخل المتجر وتظهر له رسالة الإغلاق التالية:
            </p>
            <textarea
              rows={3}
              value={blockReasonInput}
              onChange={(e) => setBlockReasonInput(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-rose-500"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setBlockMsgModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إلغاء</button>
              <button
                onClick={async () => {
                  const existingBlocked = Array.isArray(cfg.blockedMsgContacts) ? cfg.blockedMsgContacts : [];
                  const phoneDigits = String(blockMsgModal.phone || '').replace(/[^0-9]/g, '');
                  const entry = {
                    id: `blk-${Date.now()}`,
                    name: blockMsgModal.name || '',
                    phone: blockMsgModal.phone || '',
                    phoneDigits,
                    email: String(blockMsgModal.email || '').trim().toLowerCase(),
                    reason: blockReasonInput.trim() || 'تم إغلاق إرسال الرسائل لمخالفة معايير الاستخدام.',
                    blockedAt: new Date().toISOString(),
                  };
                  await saveConfigAndSync({ ...cfg, blockedMsgContacts: [entry, ...existingBlocked] });
                  await saveAddonRecord('store_messages', {
                    ...blockMsgModal,
                    status: 'مغلق',
                    updatedAt: new Date().toISOString(),
                  });
                  setBlockMsgModal(null);
                  showToast('تم إغلاق الرسائل عن العميل وحظر الإرسال من المتجر');
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer"
              >
                تأكيد إغلاق الرسائل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Floating Actions Portal Menu (follows screen & scroll without container clipping) */}
      {openActionId && typeof document !== 'undefined' && (() => {
        const ord = orders.find((o) => o.id === openActionId);
        if (!ord) return null;
        return createPortal(
          <div
            ref={actionMenuRef}
            dir={document.documentElement.dir || 'rtl'}
            style={{
              position: 'fixed',
              left: `${actionMenuPos.left}px`,
              top: `${actionMenuPos.top}px`,
              transform: actionMenuPos.openUp ? 'translateY(-100%)' : 'none',
              maxHeight: `${actionMenuPos.maxHeight}px`,
            }}
            className="z-[9999] w-56 bg-white rounded-2xl shadow-2xl border border-slate-200/90 py-1.5 text-start text-xs font-bold overflow-y-auto no-print"
          >
            <div className="px-3 py-1.5 text-[10px] font-black text-slate-400 border-b border-slate-100 flex items-center justify-between">
              <span>{ord.orderNo}</span>
              <span className="truncate max-w-[110px] text-slate-600">{ord.customerName}</span>
            </div>
            <button
              onClick={() => { setOpenActionId(null); setInspectOrder(ord); }}
              className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-blue-600" />
              {t('فحص تفاصيل الطلب', 'View Order Details')}
            </button>
            {canEditOrder && (
              <button
                onClick={() => openAddOrEditOrderModal(ord)}
                className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                {t('تعديل وتعيين مندوب', 'Edit & Assign Driver')}
              </button>
            )}
            {!ord.invoiced && canEditOrder && (
              <button
                onClick={() => { setOpenActionId(null); handleConvertOrderToInvoice(ord); }}
                className="w-full px-3 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                {t('تحويل لفاتورة وخصم المخزون', 'Convert to Invoice')}
              </button>
            )}
            <button
              onClick={() => { setOpenActionId(null); setReceiptModalInv(buildOrderInvoiceObj(ord)); }}
              className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-700" />
              {t('طباعة الإيصال / الفاتورة', 'Print Receipt')}
            </button>
            <button
              onClick={() => {
                setOpenActionId(null);
                navigator.clipboard?.writeText(getOrderTrackUrl(ord));
                showToast(t('تم نسخ رابط تتبع الطلب للعميل', 'Tracking link copied'));
              }}
              className="w-full px-3 py-2 hover:bg-blue-50 flex items-center gap-2 text-blue-700 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {t('نسخ رابط تتبع الطلب', 'Copy Tracking Link')}
            </button>
            <button
              onClick={() => { setOpenActionId(null); handleSendOrderWhatsApp(ord); }}
              className="w-full px-3 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {t('إرسال إشعار واتساب للعميل', 'Send WhatsApp')}
            </button>
            {canEditOrder && ord.status !== 'منجز' && (
              <button
                onClick={async () => {
                  setOpenActionId(null);
                  await saveAddonRecord('store_orders', { ...ord, status: 'منجز', updatedAt: new Date().toISOString() });
                  showToast(t('تم اعتماد الطلب كمنجز ومزامنته للعميل', 'Order marked completed'));
                }}
                className="w-full px-3 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t('تعيين كمنجز', 'Mark Completed')}
              </button>
            )}
            {canEditOrder && ord.status !== 'ملغى' && (
              <button
                onClick={async () => {
                  setOpenActionId(null);
                  await saveAddonRecord('store_orders', { ...ord, status: 'ملغى', updatedAt: new Date().toISOString() });
                  showToast(t('تم إلغاء الطلب ومزامنته للعميل', 'Order cancelled'));
                }}
                className="w-full px-3 py-2 hover:bg-amber-50 flex items-center gap-2 text-amber-700 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                {t('إلغاء الطلب', 'Cancel Order')}
              </button>
            )}
            {canDeleteOrder && (
              <button
                onClick={() => {
                  setOpenActionId(null);
                  if (window.confirm(t(`حذف الطلب ${ord.orderNo} نهائياً؟`, `Delete order ${ord.orderNo}?`))) {
                    removeAddonRecord('store_orders', ord.id);
                  }
                }}
                className="w-full px-3 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600 border-t border-slate-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('حذف الطلب', 'Delete Order')}
              </button>
            )}
          </div>,
          document.body
        );
      })()}
    </div>
  );
}
