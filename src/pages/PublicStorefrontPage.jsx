import React, { useState, useEffect, useMemo, useRef } from 'react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import {
  ShoppingBag,
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  X,
  MessageCircle,
  CheckCircle2,
  Truck,
  Store,
  Phone,
  MapPin,
  Package,
  Clock,
  Ban,
  RefreshCw,
  Mail,
  Send,
  Bell,
  FileText,
  Copy,
  Check,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { db } from '../firebase';
import { playSaveSound, playNotifySound } from '../utils/soundEffects';
import { buildCleanStoreUrl } from '../utils/cleanRoutes';
import { resolveProductImage } from '../utils/productImageResolver';
import { SmartAiAssistant } from '../components/SmartAiAssistant';

export function PublicStorefrontPage({
  storeId,
  initialTrack = '',
  initialContact = false,
  initialPageSlug = '',
}) {
  const [storeData, setStoreData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('الكل');
  const [activePageSlug, setActivePageSlug] = useState(initialPageSlug || '');
  const [copiedPageUrl, setCopiedPageUrl] = useState(false);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [deliveryType, setDeliveryType] = useState('delivery'); // 'delivery' | 'pickup'
  const [payMethod, setPayMethod] = useState('الدفع عند الاستلام');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custNote, setCustNote] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  // Live Customer Order Tracking states
  const myOrdersKey = `elmghrabi_my_orders_${storeId}`;
  const [myOrders, setMyOrders] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`elmghrabi_my_orders_${storeId}`) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const initialTrackParam =
    initialTrack ||
    (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('track') || '' : '');
  const [trackOpen, setTrackOpen] = useState(Boolean(initialTrackParam));
  const [trackQuery, setTrackQuery] = useState(initialTrackParam);

  // Store Customer Contact Messages states
  const myMsgsKey = `elmghrabi_my_messages_${storeId}`;
  const customerProfileKey = `elmghrabi_customer_profile_${storeId}`;
  const [myMsgs, setMyMsgs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`elmghrabi_my_messages_${storeId}`) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const initialCustomerProfile = (() => {
    try {
      const p = JSON.parse(localStorage.getItem(`elmghrabi_customer_profile_${storeId}`) || 'null');
      if (p && p.name && p.phone) return p;
      const msgs = JSON.parse(localStorage.getItem(`elmghrabi_my_messages_${storeId}`) || '[]');
      if (Array.isArray(msgs) && msgs[0]?.name && msgs[0]?.phone) {
        return { name: msgs[0].name, phone: msgs[0].phone, email: msgs[0].email || '' };
      }
      const ords = JSON.parse(localStorage.getItem(`elmghrabi_my_orders_${storeId}`) || '[]');
      if (Array.isArray(ords) && ords[0]?.customerName && ords[0]?.phone) {
        return { name: ords[0].customerName, phone: ords[0].phone, email: '' };
      }
    } catch {
      // ignore
    }
    return { name: '', phone: '', email: '' };
  })();
  const [contactOpen, setContactOpen] = useState(
    Boolean(initialContact) ||
      (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('contact') === '1')
  );
  const [contactTab, setContactTab] = useState('send'); // 'send' | 'history'
  const [contactForm, setContactForm] = useState({
    name: initialCustomerProfile.name || '',
    phone: initialCustomerProfile.phone || '',
    email: initialCustomerProfile.email || '',
    subject: '',
    message: '',
  });
  const [editingSenderInfo, setEditingSenderInfo] = useState(
    !(initialCustomerProfile.name && initialCustomerProfile.phone)
  );
  const [sentMsgCard, setSentMsgCard] = useState(null);
  const [bellOpen, setBellOpen] = useState(false);
  const prevStoreBellRef = useRef(null);
  const seenStoreBellStorageKey = `elmghrabi_storefront_seen_bell_${storeId}`;
  const [seenStoreBellKeys, setSeenStoreBellKeys] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`elmghrabi_storefront_seen_bell_${storeId}`) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;
    let unsub = null;

    const applyStorePayload = (data) => {
      if (!active || !data) return;
      setStoreData(data);
      document.title = `${data.storeName || 'المتجر الإلكتروني'} - المغــــــربي كلاود`;
      setLoading(false);
      setError('');
    };

    const loadFromLocalFallback = () => {
      try {
        const cached =
          localStorage.getItem(`elmghrabi_public_store_slug_${storeId}`) ||
          localStorage.getItem(`elmghrabi_public_store_${storeId}`);
        if (cached) {
          applyStorePayload(JSON.parse(cached));
          return true;
        }
      } catch {
        // ignore parse error
      }
      return false;
    };

    const startSync = async () => {
      setLoading(true);
      setError('');
      if (db) {
        const slugRef = doc(db, 'publicCustomerPortals', `slug_${storeId}`);
        const uidRef = doc(db, 'publicCustomerPortals', `store_${storeId}`);
        let activeRef = slugRef;
        try {
          let snap = await getDoc(slugRef);
          if (!snap.exists()) {
            const uidSnap = await getDoc(uidRef);
            if (uidSnap.exists()) {
              snap = uidSnap;
              activeRef = uidRef;
            }
          }
          if (active && snap.exists()) {
            applyStorePayload(snap.data());
          } else if (active && !loadFromLocalFallback()) {
            setError('عذراً، رابط المتجر غير موجود أو لم يتم تفعيل المتجر بعد.');
            setLoading(false);
          }
        } catch {
          if (active && !loadFromLocalFallback()) {
            setError('تعذر تحميل بيانات المتجر الإلكتروني حالياً.');
            setLoading(false);
          }
        }
        // Subscribe to live Firestore updates so order status updates appear in real time
        unsub = onSnapshot(
          activeRef,
          (snap) => {
            if (active && snap.exists()) {
              applyStorePayload(snap.data());
            }
          },
          () => {
            // ignore real-time listener fallback errors
          }
        );
      } else {
        if (!loadFromLocalFallback() && active) {
          setError('عذراً، رابط المتجر غير موجود أو لم يتم تفعيل المتجر بعد.');
        }
        if (active) setLoading(false);
      }
    };

    const handleStorage = (e) => {
      if (
        (e.key === `elmghrabi_public_store_${storeId}` ||
          e.key === `elmghrabi_public_store_slug_${storeId}`) &&
        e.newValue
      ) {
        try {
          applyStorePayload(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    startSync();
    return () => {
      active = false;
      if (typeof unsub === 'function') unsub();
      window.removeEventListener('storage', handleStorage);
    };
  }, [storeId]);

  // Live merged order & message bell count computed unconditionally before early returns
  const serverTracked = useMemo(() => (Array.isArray(storeData?.trackedOrders) ? storeData.trackedOrders : []), [storeData?.trackedOrders]);
  const mergedTrackedMap = useMemo(() => {
    const map = new Map();
    myOrders.forEach((o) => {
      if (o?.orderNo) map.set(String(o.orderNo).toUpperCase(), o);
    });
    serverTracked.forEach((o) => {
      if (o?.orderNo) map.set(String(o.orderNo).toUpperCase(), o);
    });
    return map;
  }, [myOrders, serverTracked]);

  const customerMergedMsgs = useMemo(() => {
    const serverMsgs = Array.isArray(storeData?.trackedMessages) ? storeData.trackedMessages : [];
    const msgMap = new Map();
    myMsgs.forEach((m) => msgMap.set(m.id, m));
    serverMsgs.forEach((m) => {
      if (msgMap.has(m.id)) msgMap.set(m.id, m);
    });
    return Array.from(msgMap.values());
  }, [myMsgs, storeData?.trackedMessages]);

  const customerMsgUpdates = useMemo(
    () => customerMergedMsgs.filter((m) => m.replyNote || m.status === 'تم الرد' || m.status === 'قيد المتابعة'),
    [customerMergedMsgs]
  );
  const customerOrderUpdates = useMemo(
    () => myOrders.map((o) => mergedTrackedMap.get(String(o.orderNo || '').toUpperCase()) || o),
    [myOrders, mergedTrackedMap]
  );
  const activeStoreBellKeys = useMemo(
    () => [
      ...customerMsgUpdates.map((m) => `msg:${m.id}:${m.status || ''}:${m.replyNote || ''}`),
      ...customerOrderUpdates.map((o) => `ord:${o.orderNo}:${o.status || ''}:${o.driver || ''}`),
      ...(storeData?.theme?.announcementBar ? [`ann:${storeData.theme.announcementBar}`] : []),
    ],
    [customerMsgUpdates, customerOrderUpdates, storeData?.theme?.announcementBar]
  );
  const storefrontBellCount = activeStoreBellKeys.filter((k) => !seenStoreBellKeys.includes(k)).length;

  useEffect(() => {
    if (!storeData) return;
    if (prevStoreBellRef.current === null) {
      prevStoreBellRef.current = storefrontBellCount;
      return;
    }
    if (storefrontBellCount > prevStoreBellRef.current) {
      playNotifySound();
    }
    prevStoreBellRef.current = storefrontBellCount;
  }, [storeData, storefrontBellCount]);

  const products = useMemo(() => storeData?.products || [], [storeData]);
  const categories = useMemo(() => {
    const s = new Set(['الكل']);
    products.forEach((p) => p.category && s.add(p.category));
    return Array.from(s);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeCat !== 'الكل' && (p.category || 'عام') !== activeCat) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q) ||
          String(p.sku || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, activeCat, search]);

  const currSym = storeData?.currencySymbol || 'ج.م';
  const fmt = (val) => `${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currSym}`;

  const publishedPages = useMemo(
    () => (Array.isArray(storeData?.pages) ? storeData.pages.filter((p) => p.active !== false) : []),
    [storeData?.pages]
  );
  const headerPages = useMemo(() => publishedPages.filter((p) => p.showHeader), [publishedPages]);
  const categoryBarPages = useMemo(() => publishedPages.filter((p) => p.showCategoriesBar), [publishedPages]);
  const homeBannerPages = useMemo(() => publishedPages.filter((p) => p.showHomeBanner), [publishedPages]);
  const footerPages = useMemo(() => publishedPages.filter((p) => p.showFooter), [publishedPages]);
  const activePageObj = useMemo(
    () => publishedPages.find((p) => p.slug === activePageSlug || encodeURIComponent(p.slug || '') === activePageSlug) || null,
    [publishedPages, activePageSlug]
  );

  const openStorePage = (pg) => {
    if (!pg?.slug) return;
    setActivePageSlug(pg.slug);
    const activeSlug = storeData?.storeSlug || storeId;
    try {
      const nextUrl = buildCleanStoreUrl(activeSlug, `/page/${encodeURIComponent(pg.slug)}`);
      const u = new URL(nextUrl);
      window.history.replaceState(null, '', u.pathname);
    } catch {
      // ignore history errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeStorePage = () => {
    setActivePageSlug('');
    const activeSlug = storeData?.storeSlug || storeId;
    try {
      const nextUrl = buildCleanStoreUrl(activeSlug);
      const u = new URL(nextUrl);
      window.history.replaceState(null, '', u.pathname);
    } catch {
      // ignore history errors
    }
  };

  const addToCart = (prod) => {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.id === prod.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { id: prod.id, name: prod.name, price: Number(prod.salePrice || 0), qty: 1 }];
    });
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((x) => (x.id === id ? { ...x, qty: x.qty + delta } : x))
        .filter((x) => x.qty > 0)
    );
  };

  const findBlockForSender = (phoneVal = '', emailVal = '') => {
    const blocked = Array.isArray(storeData?.blockedContacts) ? storeData.blockedContacts : [];
    if (blocked.length === 0) return null;
    const checkPhones = new Set();
    const checkEmails = new Set();
    const addCandidate = (p, em) => {
      const digits = String(p || '').replace(/[^0-9]/g, '');
      if (digits.length >= 6) {
        checkPhones.add(digits);
        if (digits.length >= 9) checkPhones.add(digits.slice(-9));
      }
      const cleanEm = String(em || '').trim().toLowerCase();
      if (cleanEm) checkEmails.add(cleanEm);
    };
    addCandidate(phoneVal, emailVal);
    myMsgs.forEach((m) => addCandidate(m.phone, m.email));

    return (
      blocked.find((b) => {
        const bDigits = String(b.phoneDigits || b.phone || '').replace(/[^0-9]/g, '');
        const bLast9 = bDigits.length >= 9 ? bDigits.slice(-9) : '';
        const bEm = String(b.email || '').trim().toLowerCase();
        const phoneHit =
          (bDigits && checkPhones.has(bDigits)) || (bLast9 && checkPhones.has(bLast9));
        const emailHit = Boolean(bEm && checkEmails.has(bEm));
        return phoneHit || emailHit;
      }) || null
    );
  };

  const handleSendContactMsg = (e) => {
    e.preventDefault();
    if (findBlockForSender(contactForm.phone, contactForm.email)) return;
    if (!contactForm.name.trim() || !contactForm.phone.trim() || !contactForm.subject.trim()) return;
    const msgObj = {
      id: `msg-${Date.now()}`,
      name: contactForm.name.trim(),
      phone: contactForm.phone.trim(),
      email: contactForm.email.trim(),
      subject: contactForm.subject.trim(),
      message: contactForm.message.trim(),
      date: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
      status: 'جديد',
      replyNote: '',
    };
    try {
      const targetBizId = storeData?.storeId || storeId;
      const qKey = `elmghrabi_incoming_messages_${targetBizId}`;
      const existingQ = JSON.parse(localStorage.getItem(qKey) || '[]');
      localStorage.setItem(qKey, JSON.stringify([msgObj, ...existingQ]));

      const updatedMine = [msgObj, ...myMsgs.filter((x) => x.id !== msgObj.id)].slice(0, 20);
      setMyMsgs(updatedMine);
      localStorage.setItem(myMsgsKey, JSON.stringify(updatedMine));
      localStorage.setItem(
        customerProfileKey,
        JSON.stringify({ name: msgObj.name, phone: msgObj.phone, email: msgObj.email })
      );
    } catch {
      // ignore storage errors
    }
    setEditingSenderInfo(false);
    const waDigits = String(storeData?.whatsapp || '201124158545').replace(/[^0-9]/g, '');
    const waPhone = waDigits.startsWith('0') ? `2${waDigits}` : waDigits;
    const waText = encodeURIComponent(
      `📩 *رسالة تواصل من المتجر الإلكتروني*\n` +
        `المتجر: ${storeData?.storeName || 'المتجر'}\n` +
        `الاسم: ${msgObj.name}\n` +
        `الجوال: ${msgObj.phone}\n` +
        `الموضوع: ${msgObj.subject}\n` +
        `${msgObj.message ? `الرسالة: ${msgObj.message}` : ''}`
    );
    const waUrl = waPhone ? `https://wa.me/${waPhone}?text=${waText}` : `https://wa.me/?text=${waText}`;
    setSentMsgCard({ ...msgObj, waUrl });
    playSaveSound();
    // Keep customer's name/phone/email prefilled so sending another message is instant
    setContactForm((prev) => ({ ...prev, subject: '', message: '' }));
  };

  const subtotal = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const deliveryFee = deliveryType === 'delivery' ? Number(storeData?.deliveryFee || 0) : 0;
  const grandTotal = subtotal + deliveryFee;
  const totalQty = cart.reduce((s, x) => s + x.qty, 0);

  const handleCheckout = (e) => {
    e.preventDefault();
    if (!custName.trim() || !custPhone.trim() || cart.length === 0) return;
    const orderNo = `ORD-${String(Date.now()).slice(-5)}`;
    const trackUrl = buildCleanStoreUrl(
      storeData?.storeSlug || storeId,
      `/track/${encodeURIComponent(orderNo)}`
    );
    const lines = cart.map((c) => `• ${c.name} × ${c.qty} = ${fmt(c.price * c.qty)}`).join('\n');
    const msg = encodeURIComponent(
      `🛍️ *طلب جديد من المتجر الإلكتروني*\n` +
        `المتجر: ${storeData?.storeName || 'المتجر'}\n` +
        `رقم الطلب: ${orderNo}\n` +
        `━━━━━━━━━━━━━━\n` +
        `العميل: ${custName.trim()}\n` +
        `الموبايل: ${custPhone.trim()}\n` +
        `نوع الاستلام: ${deliveryType === 'delivery' ? 'توصيل' : 'استلام من الفرع'}\n` +
        `${deliveryType === 'delivery' && custAddress ? `العنوان: ${custAddress}\n` : ''}` +
        `طريقة الدفع: ${payMethod}\n` +
        `━━━━━━━━━━━━━━\n` +
        `${lines}\n` +
        `━━━━━━━━━━━━━━\n` +
        `${deliveryFee > 0 ? `التوصيل: ${fmt(deliveryFee)}\n` : ''}` +
        `*الإجمالي النهائي: ${fmt(grandTotal)}*\n` +
        `${custNote ? `ملاحظة: ${custNote}\n` : ''}` +
        `${trackUrl ? `📍 تتبع حالة طلبك: ${trackUrl}` : ''}`
    );
    const waDigits = String(storeData?.whatsapp || '201124158545').replace(/[^0-9]/g, '');
    const waPhone = waDigits.startsWith('0') ? `2${waDigits}` : waDigits;
    const waUrl = `https://wa.me/${waPhone}?text=${msg}`;

    const orderObj = {
      id: `ord-${Date.now()}`,
      orderNo,
      date: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
      customerName: custName.trim(),
      phone: custPhone.trim(),
      address: deliveryType === 'delivery' ? custAddress.trim() : 'استلام من الفرع',
      paymentMethod: payMethod,
      pickupType: deliveryType === 'delivery' ? 'توصيل' : 'استلام من الفرع',
      driver: '',
      deliveryCost: deliveryFee,
      branch: 'الفرع الرئيسي',
      status: 'تم الطلب',
      items: cart.map((c) => ({ productId: c.id, name: c.name, qty: c.qty, price: c.price })),
      itemSummary: cart.map((c) => `${c.name} × ${c.qty}`).join('، '),
      subtotal,
      total: grandTotal,
      notes: custNote.trim(),
    };
    try {
      const targetBizId = storeData?.storeId || storeId;
      const qKey = `elmghrabi_incoming_orders_${targetBizId}`;
      const existingQ = JSON.parse(localStorage.getItem(qKey) || '[]');
      localStorage.setItem(qKey, JSON.stringify([orderObj, ...existingQ]));

      const updatedMine = [orderObj, ...myOrders.filter((x) => x.orderNo !== orderNo)].slice(0, 15);
      setMyOrders(updatedMine);
      localStorage.setItem(myOrdersKey, JSON.stringify(updatedMine));
      localStorage.setItem(
        customerProfileKey,
        JSON.stringify({ name: orderObj.customerName, phone: orderObj.phone, email: contactForm.email || '' })
      );
      setContactForm((prev) => ({
        ...prev,
        name: prev.name || orderObj.customerName,
        phone: prev.phone || orderObj.phone,
      }));
      setEditingSenderInfo(false);
    } catch {
      // ignore storage errors
    }

    setPlacedOrder({ orderNo, total: grandTotal, waUrl });
    playSaveSound();
    setTrackQuery(orderNo);
    setCart([]);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-slate-50 flex items-center justify-center p-6" dir="rtl">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl gradient-brand-rtl mx-auto animate-pulse" />
          <div className="text-sm font-black text-slate-700">جاري تحميل المتجر الإلكتروني...</div>
        </div>
      </div>
    );
  }

  if (error || !storeData) {
    return (
      <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-slate-50 flex items-center justify-center p-6" dir="rtl">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 max-w-md w-full text-center space-y-3 shadow-sm">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
          <h1 className="font-black text-lg text-slate-900">المتجر غير متاح حالياً</h1>
          <p className="text-xs text-slate-500">{error}</p>
        </div>
      </div>
    );
  }

  // Top Store Header + Announcement Bar
  const primaryCol = storeData.theme?.primaryColor || '#1868db';
  const accentCol = storeData.theme?.accentColor || '#05b874';

  // Live search/filter for tracking modal (derived from mergedTrackedMap above)
  const normQ = trackQuery.trim().toLowerCase().replace(/\s+/g, '');
  const normQDigits = trackQuery.replace(/[^0-9]/g, '');
  const matchedOrders = normQ
    ? Array.from(mergedTrackedMap.values()).filter((o) => {
        const noMatch = String(o.orderNo || '').toLowerCase().includes(normQ);
        const phoneDigits = String(o.phone || '').replace(/[^0-9]/g, '');
        const phoneMatch = normQDigits.length >= 4 && phoneDigits.includes(normQDigits);
        return noMatch || phoneMatch;
      })
    : myOrders.map((o) => mergedTrackedMap.get(String(o.orderNo || '').toUpperCase()) || o);

  const TRACK_STEPS = [
    { key: 'تم الطلب', label: 'تم استلام الطلب', desc: 'وصل طلبك للمتجر وبانتظار المراجعة' },
    { key: 'جاري التجهيز', label: 'جاري التجهيز', desc: 'يتم الآن تجهيز وتغليف طلبك' },
    { key: 'خرج للتوصيل', label: 'خرج للتوصيل', desc: 'الطلب في طريقه إليك' },
    { key: 'منجز', label: 'تم التسليم / منجز', desc: 'اكتمل تسليم طلبك بنجاح' },
  ];
  const getStepIndex = (status) => {
    if (status === 'منجز') return 3;
    if (status === 'خرج للتوصيل') return 2;
    if (status === 'جاري التجهيز') return 1;
    if (status === 'جزئي') return 2;
    return 0;
  };

  const openAndClearStoreBell = () => {
    const merged = Array.from(new Set([...seenStoreBellKeys, ...activeStoreBellKeys])).slice(-150);
    setSeenStoreBellKeys(merged);
    try {
      localStorage.setItem(seenStoreBellStorageKey, JSON.stringify(merged));
    } catch {
      // ignore
    }
    setBellOpen(true);
  };

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#f4f7fa] text-slate-900 pb-24" dir="rtl">
      {storeData.theme?.announcementBar && (
        <div className="text-center py-1.5 px-3 text-xs font-extrabold text-white" style={{ backgroundColor: accentCol }}>
          {storeData.theme.announcementBar}
        </div>
      )}
      {/* Top Store Header */}
      <header className="sticky top-0 z-30 text-white shadow-md" style={{ background: `linear-gradient(135deg, ${accentCol}, ${primaryCol})` }}>
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-black text-base sm:text-lg truncate">{storeData.storeName}</h1>
              <div className="text-[11px] text-white/85 truncate flex items-center gap-2">
                {storeData.address && <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" />{storeData.address}</span>}
                {storeData.whatsapp && <span className="inline-flex items-center gap-0.5 font-mono"><Phone className="w-3 h-3" />{storeData.whatsapp}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={openAndClearStoreBell}
              className="relative p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white backdrop-blur-xs cursor-pointer"
              title="الإشعارات وردود المتجر"
            >
              <Bell className="w-4 h-4" />
              {storefrontBellCount > 0 && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center absolute -top-1 -end-1">
                  {storefrontBellCount > 9 ? '9+' : storefrontBellCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setContactOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black backdrop-blur-xs cursor-pointer"
            >
              <Mail className="w-4 h-4" />
              <span className="hidden sm:inline">تواصل معنا</span>
            </button>
            <button
              onClick={() => setTrackOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black backdrop-blur-xs cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              <span>تتبع طلبي</span>
              {myOrders.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-black">
                  {myOrders.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-blue-700 text-xs font-black shadow-sm hover:bg-blue-50 cursor-pointer shrink-0"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>السلة</span>
              {totalQty > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">{totalQty}</span>
              )}
            </button>
          </div>
        </div>

        {/* Store Header Published Pages Nav Strip */}
        {headerPages.length > 0 && (
          <nav className="border-t border-white/15 bg-black/10">
            <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs font-extrabold">
              <button
                type="button"
                onClick={closeStorePage}
                className={`px-3 py-1 rounded-full shrink-0 cursor-pointer transition ${
                  !activePageObj ? 'bg-white text-blue-700 shadow-2xs' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                الرئيسية
              </button>
              {headerPages.map((pg) => {
                const isCurr = activePageObj?.id === pg.id || activePageObj?.slug === pg.slug;
                return (
                  <button
                    key={pg.id || pg.slug}
                    type="button"
                    onClick={() => openStorePage(pg)}
                    className={`px-3 py-1 rounded-full shrink-0 cursor-pointer transition ${
                      isCurr ? 'bg-white text-blue-700 shadow-2xs' : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {pg.title}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">
        {activePageObj && (
          <article className="bg-white rounded-3xl border border-blue-200/80 shadow-md p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={closeStorePage}
                    className="inline-flex items-center gap-1 text-xs font-black text-blue-600 hover:underline cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    العودة لمنتجات المتجر
                  </button>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-black">
                    {activePageObj.pageType || 'صفحة المتجر'}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">{activePageObj.title}</h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const url = buildCleanStoreUrl(storeData.storeSlug || storeId, `/page/${activePageObj.slug}`);
                    navigator.clipboard?.writeText(url);
                    setCopiedPageUrl(true);
                    setTimeout(() => setCopiedPageUrl(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer"
                >
                  {copiedPageUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedPageUrl ? 'تم نسخ الرابط ✓' : 'مشاركة رابط الصفحة'}
                </button>
                <button
                  type="button"
                  onClick={closeStorePage}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                  title="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/70 rounded-2xl p-5 border border-slate-100">
              {activePageObj.content || `مرحباً بكم في صفحة ${activePageObj.title} الخاصة بمتجر ${storeData.storeName}.`}
            </div>

            {Array.isArray(activePageObj.targetCategories) && activePageObj.targetCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-extrabold text-slate-500 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-emerald-600" />
                  الأقسام المرتبطة بهذه الصفحة:
                </span>
                {activePageObj.targetCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setActiveCat(cat);
                      closeStorePage();
                    }}
                    className="px-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-extrabold cursor-pointer"
                  >
                    تصفح قسم: {cat}
                  </button>
                ))}
              </div>
            )}
          </article>
        )}

        {!activePageObj && storeData.theme?.heroTitle && (
          <div className="rounded-3xl p-6 text-white shadow-sm" style={{ background: `linear-gradient(135deg, ${accentCol}, ${primaryCol})` }}>
            <h2 className="text-xl sm:text-2xl font-black">{storeData.theme.heroTitle}</h2>
            {storeData.theme?.heroSubtitle && <p className="text-xs sm:text-sm text-white/90 mt-1">{storeData.theme.heroSubtitle}</p>}
          </div>
        )}
        {/* Search & Category Pills */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن منتج..."
              className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setActiveCat(cat);
                  if (activePageObj) closeStorePage();
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                  activeCat === cat ? 'gradient-brand-rtl text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Pages Published inside Categories Strip */}
          {categoryBarPages.length > 0 && (
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-black text-slate-500 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                صفحات الأقسام:
              </span>
              {categoryBarPages.map((pg) => (
                <button
                  key={pg.id || pg.slug}
                  type="button"
                  onClick={() => openStorePage(pg)}
                  className="px-3 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold cursor-pointer transition"
                >
                  {pg.title}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Pages Targeted to Active Category or Home Showcase */}
        {(() => {
          const matchingCatPages = publishedPages.filter((p) => {
            const cats = Array.isArray(p.targetCategories) && p.targetCategories.length > 0 ? p.targetCategories : ['الكل'];
            if (activeCat === 'الكل') return p.showHomeBanner;
            return cats.includes(activeCat) || (cats.includes('الكل') && p.showHomeBanner);
          });
          const showcase = matchingCatPages.length > 0 ? matchingCatPages : activeCat === 'الكل' ? homeBannerPages : [];
          if (showcase.length === 0 || activePageObj) return null;
          return (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {showcase.map((pg) => (
                <button
                  key={pg.id || pg.slug}
                  type="button"
                  onClick={() => openStorePage(pg)}
                  className="bg-white rounded-2xl border border-blue-200/70 hover:border-blue-400 p-4 text-start shadow-xs hover:shadow-sm transition flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-black">
                      {pg.pageType || 'صفحة القسم'} {activeCat !== 'الكل' ? `• ${activeCat}` : ''}
                    </span>
                    <div className="font-black text-sm text-slate-900 truncate">{pg.title}</div>
                    {pg.content && <p className="text-[11px] text-slate-500 line-clamp-2">{pg.content}</p>}
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 text-[11px] font-black shrink-0">
                    فتح ←
                  </span>
                </button>
              ))}
            </div>
          );
        })()}

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm font-bold text-slate-400">
            لا توجد منتجات مطابقة للبحث حالياً
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((prod) => {
              const inCart = cart.find((x) => x.id === prod.id);
              const outOfStock = Number(prod.stock || 0) <= 0;
              const imgRes = resolveProductImage(prod);
              return (
                <div
                  key={prod.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-2">
                    <div className="h-40 rounded-xl bg-gradient-to-br from-blue-50 to-emerald-50 flex items-center justify-center relative overflow-hidden border border-slate-100">
                      <img
                        src={imgRes.src}
                        alt={prod.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      <span className="absolute top-2 start-2 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-slate-700 shadow-2xs">
                        {prod.category || 'عام'}
                      </span>
                      <span
                        className={`absolute top-2 end-2 px-2 py-0.5 rounded-full text-[10px] font-black shadow-2xs ${
                          outOfStock ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {outOfStock ? 'نفذت الكمية' : 'متاح'}
                      </span>
                    </div>
                    <h3 className="font-black text-sm text-slate-900 line-clamp-2">{prod.name}</h3>
                    {prod.description && <p className="text-[11px] text-slate-500 line-clamp-2">{prod.description}</p>}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="font-black text-base text-blue-700">{fmt(prod.salePrice)}</div>
                    {inCart ? (
                      <div className="inline-flex items-center gap-1.5 bg-slate-100 rounded-xl p-1">
                        <button onClick={() => updateCartQty(prod.id, -1)} className="w-6 h-6 rounded-lg bg-white text-rose-600 flex items-center justify-center cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="w-5 text-center text-xs font-black">{inCart.qty}</span>
                        <button onClick={() => updateCartQty(prod.id, 1)} className="w-6 h-6 rounded-lg bg-white text-emerald-600 flex items-center justify-center cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                    ) : (
                      <button
                        disabled={outOfStock}
                        onClick={() => addToCart(prod)}
                        className="px-3 py-1.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                      >
                        + أضف للسلة
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {/* Store Footer Contact Banner */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div>
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600" />
              هل لديك استفسار أو طلب خاص؟
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              أرسل رسالة تواصل لإدارة {storeData.storeName} وسنرد عليك مباشرة داخل المتجر أو عبر الواتساب.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => { setContactTab('send'); setContactOpen(true); }}
              className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              إرسال رسالة تواصل
            </button>
            {myMsgs.length > 0 && (
              <button
                onClick={() => { setContactTab('history'); setContactOpen(true); }}
                className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                رسائلي السابقة ({myMsgs.length})
              </button>
            )}
          </div>
        </div>

        {/* Store Footer Pages Links */}
        {footerPages.length > 0 && (
          <footer className="bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
            <div className="font-black text-slate-800">{storeData.storeName}</div>
            <div className="flex flex-wrap items-center gap-2">
              {footerPages.map((pg) => (
                <button
                  key={pg.id || pg.slug}
                  type="button"
                  onClick={() => openStorePage(pg)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold border border-slate-200/70 cursor-pointer transition"
                >
                  {pg.title}
                </button>
              ))}
            </div>
          </footer>
        )}
      </main>

      {/* Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-black text-base flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-blue-600" />
                سلة المشتريات ({totalQty})
              </h2>
              <button onClick={() => setCartOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {placedOrder ? (
                <div className="text-center py-8 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <h3 className="font-black text-lg text-slate-900">تم إرسال طلبك بنجاح!</h3>
                  <div className="text-xs font-mono font-bold text-blue-700 bg-blue-50 py-2 px-4 rounded-xl inline-block">
                    رقم الطلب: {placedOrder.orderNo}
                  </div>
                  <div className="text-sm font-black text-slate-800">الإجمالي: {fmt(placedOrder.total)}</div>
                  <a
                    href={placedOrder.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 rounded-xl bg-emerald-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    متابعة الطلب عبر واتساب
                  </a>
                  <button
                    onClick={() => {
                      setTrackQuery(placedOrder.orderNo);
                      setCartOpen(false);
                      setTrackOpen(true);
                    }}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Truck className="w-4 h-4" />
                    تتبع حالة الطلب الآن
                  </button>
                  <button onClick={() => { setPlacedOrder(null); setCartOpen(false); }} className="w-full py-2.5 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer">
                    العودة للمتجر
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-12 text-xs font-bold text-slate-400">السلة فارغة — أضف منتجات للبدء</div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    {cart.map((it) => (
                      <div key={it.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-extrabold text-slate-900 truncate">{it.name}</div>
                          <div className="text-blue-700 font-black mt-0.5">{fmt(it.price * it.qty)}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button onClick={() => updateCartQty(it.id, -1)} className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center cursor-pointer"><Minus className="w-3 h-3" /></button>
                          <span className="font-black w-5 text-center">{it.qty}</span>
                          <button onClick={() => updateCartQty(it.id, 1)} className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
                          <button onClick={() => setCart((p) => p.filter((x) => x.id !== it.id))} className="text-rose-500 ms-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form id="store-checkout-form" onSubmit={handleCheckout} className="space-y-3 pt-3 border-t border-slate-200 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => setDeliveryType('delivery')} className={`py-2 rounded-xl border font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${deliveryType === 'delivery' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'}`}>
                        <Truck className="w-3.5 h-3.5" />توصيل ({fmt(storeData.deliveryFee || 0)})
                      </button>
                      <button type="button" onClick={() => setDeliveryType('pickup')} className={`py-2 rounded-xl border font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${deliveryType === 'pickup' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600'}`}>
                        <Store className="w-3.5 h-3.5" />استلام من الفرع
                      </button>
                    </div>

                    <input required placeholder="الاسم بالكامل *" value={custName} onChange={(e) => setCustName(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
                    <input required placeholder="رقم الموبايل / واتساب *" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono" />
                    {deliveryType === 'delivery' && (
                      <input required placeholder="عنوان التوصيل بالتفصيل *" value={custAddress} onChange={(e) => setCustAddress(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
                    )}
                    <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold">
                      <option value="الدفع عند الاستلام">الدفع عند الاستلام</option>
                      <option value="تحويل بنكي / محفظة">تحويل بنكي / محفظة</option>
                      <option value="نقدي بالفرع">نقدي بالفرع</option>
                    </select>
                    <input placeholder="ملاحظة إضافية (اختياري)" value={custNote} onChange={(e) => setCustNote(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
                  </form>
                </>
              )}
            </div>

            {!placedOrder && cart.length > 0 && (
              <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2.5 text-xs">
                <div className="flex justify-between font-bold text-slate-600"><span>المجموع الفرعي:</span><span>{fmt(subtotal)}</span></div>
                {deliveryFee > 0 && <div className="flex justify-between font-bold text-slate-600"><span>رسوم التوصيل:</span><span>{fmt(deliveryFee)}</span></div>}
                <div className="flex justify-between text-base font-black text-slate-900 pt-1 border-t border-slate-200"><span>الإجمالي النهائي:</span><span className="text-emerald-700">{fmt(grandTotal)}</span></div>
                <button
                  type="submit"
                  form="store-checkout-form"
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  تأكيد الطلب وإرسال عبر واتساب
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Live Customer Order Tracking Modal */}
      {trackOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-xs">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between text-white" style={{ background: `linear-gradient(135deg, ${accentCol}, ${primaryCol})` }}>
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5" />
                <div>
                  <h2 className="font-black text-base">تتبع حالة الطلب مباشرة</h2>
                  <p className="text-[11px] text-white/85 flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" />
                    يتم تحديث الحالة فورياً من إدارة المتجر
                  </p>
                </div>
              </div>
              <button onClick={() => setTrackOpen(false)} className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-slate-50 space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="ادخل رقم الطلب (مثال: ORD-12345) أو رقم الجوال..."
                  className="w-full ps-9 pe-8 py-2.5 rounded-xl border border-slate-200 bg-white font-bold outline-none focus:border-blue-500"
                />
                {trackQuery && (
                  <button
                    type="button"
                    onClick={() => setTrackQuery('')}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {myOrders.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500">طلباتك الأخيرة:</span>
                  {myOrders.slice(0, 5).map((mo) => (
                    <button
                      key={mo.orderNo}
                      type="button"
                      onClick={() => setTrackQuery(mo.orderNo)}
                      className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold cursor-pointer border transition ${
                        trackQuery.trim().toUpperCase() === String(mo.orderNo).toUpperCase()
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                      }`}
                    >
                      {mo.orderNo}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {!normQ && matchedOrders.length === 0 ? (
                <div className="text-center py-10 space-y-2 text-slate-400">
                  <Package className="w-10 h-10 mx-auto text-slate-300" />
                  <div className="font-black text-slate-600">ابحث عن طلبك</div>
                  <p className="text-[11px]">أدخل رقم الطلب أو رقم الجوال المسجل بالطلب لمتابعة حالته لحظة بلحظة.</p>
                </div>
              ) : matchedOrders.length === 0 ? (
                <div className="text-center py-10 space-y-2 text-slate-400">
                  <Search className="w-9 h-9 mx-auto text-slate-300" />
                  <div className="font-black text-slate-700">لم يتم العثور على طلب مطابق</div>
                  <p className="text-[11px]">تأكد من كتابة رقم الطلب بشكل صحيح (مثال: ORD-12345) أو رقم الجوال.</p>
                </div>
              ) : (
                matchedOrders.map((ord) => {
                  const isCancelled = ord.status === 'ملغى';
                  const isPartial = ord.status === 'جزئي';
                  const stepIdx = getStepIndex(ord.status);
                  return (
                    <div key={ord.id || ord.orderNo} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                          <div className="font-mono font-black text-sm text-blue-700">{ord.orderNo}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                            <span>{ord.date}</span>
                            {ord.invoiced && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-black">
                                فاتورة #{ord.invoiceNumber || 'معتمدة'}
                              </span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-black inline-flex items-center gap-1 ${
                            ord.status === 'منجز'
                              ? 'bg-emerald-100 text-emerald-800'
                              : isCancelled
                              ? 'bg-rose-100 text-rose-700'
                              : isPartial
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {isCancelled ? <Ban className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          {ord.status || 'تم الطلب'}
                        </span>
                      </div>

                      {isCancelled ? (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold flex items-center gap-2">
                          <Ban className="w-4 h-4 shrink-0" />
                          تم إلغاء هذا الطلب من إدارة المتجر. للمساعدة تواصل عبر واتساب المتجر.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {isPartial && (
                            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                              حالة الطلب: تسليم / تجهيز جزئي
                            </div>
                          )}
                          <div className="space-y-2">
                            {TRACK_STEPS.map((st, idx) => {
                              const done = idx <= stepIdx;
                              const current = idx === stepIdx;
                              return (
                                <div key={st.key} className="flex items-start gap-2.5">
                                  <div
                                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[11px] font-black mt-0.5 ${
                                      done ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'
                                    } ${current ? 'ring-4 ring-emerald-100' : ''}`}
                                  >
                                    {done ? '✓' : idx + 1}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className={`font-black ${done ? 'text-slate-900' : 'text-slate-400'}`}>
                                      {st.label}
                                      {current && (
                                        <span className="ms-2 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px]">
                                          الحالة الحالية
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500">{st.desc}</div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5 text-[11px]">
                        <div className="flex justify-between"><span className="text-slate-500">العميل:</span><span className="font-bold">{ord.customerName}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">نوع الاستلام:</span><span className="font-bold">{ord.pickupType || 'توصيل'}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">الفرع:</span><span className="font-bold">{ord.branch || 'الفرع الرئيسي'}</span></div>
                        {ord.driver && (
                          <div className="flex justify-between"><span className="text-slate-500">شركة / مندوب التوصيل:</span><span className="font-black text-blue-700">{ord.driver}</span></div>
                        )}
                        {ord.itemSummary && (
                          <div className="pt-1 border-t border-slate-200 text-slate-600">
                            <b>الأصناف:</b> {ord.itemSummary}
                          </div>
                        )}
                        <div className="flex justify-between pt-1 border-t border-slate-200 text-xs font-black text-emerald-700">
                          <span>الإجمالي:</span>
                          <span>{fmt(ord.total)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
      {/* Customer Contact Us & Messages Modal */}
      {contactOpen && (() => {
        const serverMsgs = Array.isArray(storeData.trackedMessages) ? storeData.trackedMessages : [];
        const mergedMsgMap = new Map();
        myMsgs.forEach((m) => mergedMsgMap.set(m.id, m));
        serverMsgs.forEach((m) => {
          if (mergedMsgMap.has(m.id)) mergedMsgMap.set(m.id, m);
        });
        const myMergedMsgs = Array.from(mergedMsgMap.values());
        const activeSenderBlock = findBlockForSender(contactForm.phone, contactForm.email);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-xs">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between text-white" style={{ background: `linear-gradient(135deg, ${accentCol}, ${primaryCol})` }}>
                <div className="flex items-center gap-2">
                  <Mail className="w-5 h-5" />
                  <div>
                    <h2 className="font-black text-base">تواصل مع {storeData.storeName}</h2>
                    <p className="text-[11px] text-white/85">تصل رسالتك مباشرة إلى لوحة تحكم المتجر</p>
                  </div>
                </div>
                <button onClick={() => setContactOpen(false)} className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-4 pt-3 pb-2 bg-slate-50 border-b border-slate-100 flex gap-2">
                <button
                  onClick={() => { setContactTab('send'); setSentMsgCard(null); }}
                  className={`px-3.5 py-1.5 rounded-xl font-black cursor-pointer ${
                    contactTab === 'send' ? 'gradient-brand-rtl text-white' : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  إرسال رسالة جديدة
                </button>
                <button
                  onClick={() => setContactTab('history')}
                  className={`px-3.5 py-1.5 rounded-xl font-black cursor-pointer ${
                    contactTab === 'history' ? 'gradient-brand-rtl text-white' : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  رسائلي والردود ({myMergedMsgs.length})
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {contactTab === 'send' ? (
                  activeSenderBlock ? (
                    <div className="text-center py-8 space-y-3 bg-rose-50/70 rounded-2xl border border-rose-200 p-5">
                      <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 mx-auto flex items-center justify-center">
                        <Ban className="w-8 h-8" />
                      </div>
                      <h3 className="font-black text-base text-rose-800">تم إغلاق إرسال الرسائل عن هذا الحساب</h3>
                      <p className="text-rose-700 font-bold leading-relaxed">
                        {activeSenderBlock.reason || 'تم تقييد إرسال الرسائل لمخالفة معايير الاستخدام أو إرسال محتوى غير لائق.'}
                      </p>
                      {myMergedMsgs.length > 0 && (
                        <button
                          onClick={() => setContactTab('history')}
                          className="px-4 py-2 rounded-xl bg-white border border-rose-200 text-rose-700 font-extrabold cursor-pointer"
                        >
                          عرض سجل رسائلي السابقة
                        </button>
                      )}
                    </div>
                  ) : sentMsgCard ? (
                    <div className="text-center py-6 space-y-3">
                      <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <h3 className="font-black text-base text-slate-900">تم إرسال رسالتك للمتجر بنجاح!</h3>
                      <p className="text-slate-500">يمكنك إرسال رسالة أخرى أو متابعة رد الإدارة من تبويب «رسائلي والردود» في أي وقت.</p>
                      <div className="flex flex-wrap justify-center gap-2 pt-2">
                        <button
                          onClick={() => setSentMsgCard(null)}
                          className="px-4 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          إرسال رسالة أخرى
                        </button>
                        <a
                          href={sentMsgCard.waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-4 h-4" />
                          واتساب المتجر
                        </a>
                        <button
                          onClick={() => { setSentMsgCard(null); setContactTab('history'); }}
                          className="px-4 py-2.5 rounded-xl bg-blue-50 text-blue-700 font-extrabold cursor-pointer"
                        >
                          عرض رسائلي
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSendContactMsg} className="space-y-3">
                      {!editingSenderInfo && contactForm.name.trim() && contactForm.phone.trim() ? (
                        <div className="p-2.5 rounded-2xl bg-blue-50/80 border border-blue-200 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-black text-blue-900 truncate">
                              مرحباً {contactForm.name} — <span className="font-mono">{contactForm.phone}</span>
                            </div>
                            <div className="text-[10px] font-bold text-blue-700">
                              بياناتك محفوظة تلقائياً لسرعة الإرسال
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditingSenderInfo(true)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-blue-700 text-[10px] font-extrabold shrink-0 cursor-pointer"
                          >
                            تعديل بياناتي
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="grid sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block font-bold text-slate-600 mb-1">الاسم *</label>
                              <input required placeholder="اسمك الكريم" value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                            </div>
                            <div>
                              <label className="block font-bold text-slate-600 mb-1">رقم الجوال *</label>
                              <input required placeholder="01xxxxxxxxx" value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                            </div>
                          </div>
                          <div>
                            <label className="block font-bold text-slate-600 mb-1">البريد الإلكتروني (اختياري)</label>
                            <input type="email" placeholder="name@example.com" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                          </div>
                        </>
                      )}
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">الموضوع *</label>
                        <input required placeholder="استفسار عن منتج / متابعة طلب / عرض سعر" value={contactForm.subject} onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {['استفسار عن منتج', 'متابعة طلب', 'طلب عرض سعر', 'شكوى أو اقتراح'].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setContactForm({ ...contactForm, subject: preset })}
                              className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-700 text-[10px] font-bold cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">تفاصيل الرسالة *</label>
                        <textarea required rows={3} placeholder="اكتب رسالتك هنا بالتفصيل..." value={contactForm.message} onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                      </div>
                      <button type="submit" className="w-full py-3 rounded-xl gradient-brand-rtl text-white font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm">
                        <Send className="w-4 h-4" />
                        إرسال الرسالة لإدارة المتجر
                      </button>
                    </form>
                  )
                ) : myMergedMsgs.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 font-bold">لم تقم بإرسال رسائل تواصل لهذا المتجر بعد</div>
                ) : (
                  <div className="space-y-3">
                    {!activeSenderBlock ? (
                      <div className="flex items-center justify-between gap-2 bg-blue-50/70 border border-blue-200 rounded-2xl p-3">
                        <span className="font-bold text-blue-900">هل لديك استفسار إضافي؟ يمكنك إرسال رسالة أخرى بسهولة.</span>
                        <button
                          onClick={() => { setSentMsgCard(null); setContactTab('send'); }}
                          className="px-3 py-1.5 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          رسالة جديدة
                        </button>
                      </div>
                    ) : (
                      <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 font-bold flex items-center gap-2">
                        <Ban className="w-4 h-4 shrink-0" />
                        <span>تم إغلاق إرسال رسائل جديدة عن حسابك: {activeSenderBlock.reason}</span>
                      </div>
                    )}
                    {myMergedMsgs.map((m) => (
                      <div key={m.id} className="rounded-2xl border border-slate-200 p-3.5 space-y-2 bg-slate-50/60">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-black text-slate-900">{m.subject}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            m.status === 'تم الرد' ? 'bg-emerald-100 text-emerald-700' : m.status === 'مغلق' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {m.status || 'جديد'}
                          </span>
                        </div>
                        {m.message && <p className="text-slate-600">{m.message}</p>}
                        {m.replyNote && (
                          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                            <b>رد المتجر:</b> {m.replyNote}
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span className="font-mono">{m.date}</span>
                          {!activeSenderBlock && (
                            <button
                              onClick={() => {
                                setSentMsgCard(null);
                                setContactForm((prev) => ({
                                  ...prev,
                                  name: prev.name || m.name || '',
                                  phone: prev.phone || m.phone || '',
                                  email: prev.email || m.email || '',
                                  subject: `متابعة: ${m.subject}`,
                                  message: '',
                                }));
                                setContactTab('send');
                              }}
                              className="text-blue-600 hover:underline font-extrabold cursor-pointer"
                            >
                              إرسال متابعة لهذه الرسالة ←
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
      {/* Customer Bell Notifications Modal inside Storefront */}
      {bellOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden text-xs">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between text-white" style={{ background: `linear-gradient(135deg, ${accentCol}, ${primaryCol})` }}>
              <div className="font-black text-base flex items-center gap-2">
                <Bell className="w-5 h-5" />
                إشعارات وتحديثات المتجر
              </div>
              <button onClick={() => setBellOpen(false)} className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {storeData.theme?.announcementBar && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 font-bold">
                  📢 {storeData.theme.announcementBar}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="font-black text-slate-500 text-[11px] flex items-center justify-between">
                  <span>ردود المتجر على رسائلك ({customerMergedMsgs.length})</span>
                  <button
                    onClick={() => {
                      setBellOpen(false);
                      setContactTab('history');
                      setContactOpen(true);
                    }}
                    className="text-blue-600 hover:underline font-extrabold cursor-pointer"
                  >
                    رسائل التواصل
                  </button>
                </div>
                {customerMergedMsgs.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-50 text-slate-400 text-center">لا توجد رسائل تواصل مرسلة بعد</div>
                ) : (
                  customerMergedMsgs.slice(0, 4).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setBellOpen(false);
                        setContactTab('history');
                        setContactOpen(true);
                      }}
                      className="w-full text-start p-3 rounded-xl border border-slate-200 hover:bg-blue-50/50 space-y-1 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-slate-900">{m.subject}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          m.status === 'تم الرد' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {m.status || 'جديد'}
                        </span>
                      </div>
                      {m.replyNote && <div className="text-emerald-700 font-bold">✓ الرد: {m.replyNote}</div>}
                    </button>
                  ))
                )}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <div className="font-black text-slate-500 text-[11px] flex items-center justify-between">
                  <span>تحديثات طلباتك ({customerOrderUpdates.length})</span>
                  <button
                    onClick={() => {
                      setBellOpen(false);
                      setTrackOpen(true);
                    }}
                    className="text-blue-600 hover:underline font-extrabold cursor-pointer"
                  >
                    تتبع الطلبات
                  </button>
                </div>
                {customerOrderUpdates.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-50 text-slate-400 text-center">لا توجد طلبات مسجلة حالياً</div>
                ) : (
                  customerOrderUpdates.slice(0, 4).map((ord) => (
                    <button
                      key={ord.orderNo}
                      onClick={() => {
                        setBellOpen(false);
                        setTrackQuery(ord.orderNo);
                        setTrackOpen(true);
                      }}
                      className="w-full text-start p-3 rounded-xl border border-slate-200 hover:bg-emerald-50/50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <div className="font-mono font-black text-blue-700">{ord.orderNo}</div>
                        {ord.driver && <div className="text-[10px] text-slate-500">المندوب: {ord.driver}</div>}
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 font-black text-[10px]">
                        {ord.status || 'تم الطلب'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating AI Smart Inquiries & Product Assistant for Storefront */}
      <SmartAiAssistant
        mode="storefront"
        lang="ar"
        storeData={storeData}
        products={products}
        formatPrice={fmt}
        onOpenTrack={() => setTrackOpen(true)}
        onOpenContact={() => {
          setContactTab('send');
          setContactOpen(true);
        }}
        onSelectProduct={(prod) => addToCart(prod)}
        whatsappNumber={storeData?.whatsapp || '201124158545'}
      />
    </div>
  );
}
