import React, { useState, useEffect, useMemo } from 'react';
import { doc, getDoc } from 'firebase/firestore';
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
} from 'lucide-react';
import { db } from '../firebase';

export function PublicStorefrontPage({ storeId }) {
  const [storeData, setStoreData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('الكل');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [deliveryType, setDeliveryType] = useState('delivery'); // 'delivery' | 'pickup'
  const [payMethod, setPayMethod] = useState('الدفع عند الاستلام');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custNote, setCustNote] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    let active = true;
    const loadStore = async () => {
      setLoading(true);
      setError('');
      try {
        if (db) {
          const snap = await getDoc(doc(db, 'publicCustomerPortals', `store_${storeId}`));
          if (active && snap.exists()) {
            setStoreData(snap.data());
            document.title = `${snap.data().storeName || 'المتجر الإلكتروني'} - المغــــــربي كلاود`;
            setLoading(false);
            return;
          }
        }
        // Fallback to localStorage cache (same browser testing)
        const cached = localStorage.getItem(`elmghrabi_public_store_${storeId}`);
        if (active && cached) {
          const parsed = JSON.parse(cached);
          setStoreData(parsed);
          document.title = `${parsed.storeName || 'المتجر الإلكتروني'} - المغــــــربي كلاود`;
          setLoading(false);
          return;
        }
        if (active) setError('عذراً، رابط المتجر غير موجود أو لم يتم تفعيل المتجر بعد.');
      } catch {
        if (active) setError('تعذر تحميل بيانات المتجر الإلكتروني حالياً.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStore();
    return () => {
      active = false;
    };
  }, [storeId]);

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

  const subtotal = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const deliveryFee = deliveryType === 'delivery' ? Number(storeData?.deliveryFee || 0) : 0;
  const grandTotal = subtotal + deliveryFee;
  const totalQty = cart.reduce((s, x) => s + x.qty, 0);

  const handleCheckout = (e) => {
    e.preventDefault();
    if (!custName.trim() || !custPhone.trim() || cart.length === 0) return;
    const orderNo = `ORD-${String(Date.now()).slice(-5)}`;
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
        `${custNote ? `ملاحظة: ${custNote}` : ''}`
    );
    const waDigits = String(storeData?.whatsapp || '201124158545').replace(/[^0-9]/g, '');
    const waPhone = waDigits.startsWith('0') ? `2${waDigits}` : waDigits;
    const waUrl = `https://wa.me/${waPhone}?text=${msg}`;

    const orderObj = {
      id: `ord-${Date.now()}`,
      orderNo,
      date: new Date().toISOString().slice(0, 10),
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
      const qKey = `elmghrabi_incoming_orders_${storeId}`;
      const existingQ = JSON.parse(localStorage.getItem(qKey) || '[]');
      localStorage.setItem(qKey, JSON.stringify([orderObj, ...existingQ]));
    } catch {
      // ignore storage errors
    }

    setPlacedOrder({ orderNo, total: grandTotal, waUrl });
    setCart([]);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6" dir="rtl">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl gradient-brand-rtl mx-auto animate-pulse" />
          <div className="text-sm font-black text-slate-700">جاري تحميل المتجر الإلكتروني...</div>
        </div>
      </div>
    );
  }

  if (error || !storeData) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6" dir="rtl">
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

  return (
    <div className="min-h-screen bg-[#f4f7fa] text-slate-900 pb-24" dir="rtl">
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
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">
        {storeData.theme?.heroTitle && (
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
                onClick={() => setActiveCat(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                  activeCat === cat ? 'gradient-brand-rtl text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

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
              return (
                <div
                  key={prod.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="h-32 rounded-xl bg-gradient-to-br from-blue-50 to-emerald-50 flex items-center justify-center relative">
                      <ShoppingBag className="w-10 h-10 text-blue-300" />
                      <span className="absolute top-2 start-2 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-slate-600">
                        {prod.category || 'عام'}
                      </span>
                      <span
                        className={`absolute top-2 end-2 px-2 py-0.5 rounded-full text-[10px] font-black ${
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
    </div>
  );
}
