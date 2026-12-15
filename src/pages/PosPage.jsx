import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  ShoppingCart,
  PauseCircle,
  PlayCircle,
  FileText,
  CreditCard,
  Banknote,
  Truck,
  Barcode,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal, printThermalHtml } from '../components/InvoiceReceiptModal';

export function PosPage() {
  const { products, contacts, settings, createInvoice, formatMoney, showToast, t } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('walk-in');
  const [discountType, setDiscountType] = useState('fixed'); // 'fixed' | 'percent'
  const [discountVal, setDiscountVal] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('نقدي');
  const [heldCarts, setHeldCarts] = useState([]);
  const [showHeldModal, setShowHeldModal] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState(null);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [products]);

  const customers = contacts.filter((c) => c.type === 'customer');

  const filteredProducts = products.filter((p) => {
    const matchCat = category === 'all' || p.category === category;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.sku && p.sku.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          price: Number(product.salePrice),
          qty: 1,
        },
      ];
    });
  };

  // Barcode Enter-to-add support (exact Cash Cloud POS behavior)
  const handleBarcodeKeyDown = (e) => {
    if (e.key === 'Enter' && search.trim()) {
      e.preventDefault();
      const q = search.trim().toLowerCase();
      const exact =
        products.find((p) => (p.sku || '').toLowerCase() === q) || filteredProducts[0];
      if (exact) {
        addToCart(exact);
        setSearch('');
      }
    }
  };

  const updateQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const updatePrice = (productId, nextPrice) => {
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, price: Math.max(0, Number(nextPrice) || 0) } : i
      )
    );
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const rawDiscount =
    discountType === 'percent'
      ? Math.round((subtotal * Math.min(100, Number(discountVal) || 0)) / 100)
      : Number(discountVal) || 0;
  const safeDiscount = Math.min(rawDiscount, subtotal);
  const taxable = Math.max(0, subtotal - safeDiscount);
  const vatAmount = Math.round(((taxable * Number(settings.vatRate || 0)) / 100) * 100) / 100;
  const safeShipping = Math.max(0, Number(shipping) || 0);
  const total = Math.round((taxable + vatAmount + safeShipping) * 100) / 100;

  const handleHoldSale = () => {
    if (cart.length === 0) return;
    setHeldCarts((prev) => [
      {
        id: Date.now(),
        time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        customerId,
        items: cart,
        total,
      },
      ...prev,
    ]);
    setCart([]);
    setDiscountVal(0);
    setShipping(0);
    showToast(t('تم تعليق الفاتورة مؤقتاً بنجاح', 'Sale suspended / held'));
  };

  const handleRestoreHeld = (held) => {
    setCart(held.items);
    setCustomerId(held.customerId);
    setHeldCarts((prev) => prev.filter((h) => h.id !== held.id));
    setShowHeldModal(false);
    showToast(t('تم استرجاع الفاتورة المعلقة', 'Suspended sale restored'));
  };

  const handleCheckout = async (overrideMethod) => {
    if (cart.length === 0) return;
    const method = overrideMethod || paymentMethod;
    const customer = customers.find((c) => c.id === customerId);
    const isCredit = method === 'آجل';
    const isQuote = method === 'عرض سعر';

    const created = await createInvoice({
      customerId,
      customerName: customer ? customer.name : t('عميل نقدي (كاشير)', 'Walk-in Customer'),
      branchName: settings.branchName || 'الفرع الرئيسي',
      items: cart,
      subtotal,
      discount: safeDiscount,
      shipping: safeShipping,
      vatAmount,
      total,
      paidAmount: isCredit || isQuote ? 0 : total,
      paymentMethod: method,
      status: isQuote ? 'quotation' : isCredit ? 'unpaid' : 'paid',
    });
    setCart([]);
    setDiscountVal(0);
    setShipping(0);
    setReceiptInvoice(created);
    if (settings.autoPrintPos) {
      const w = settings.thermalPaperWidth || localStorage.getItem('elmghrabi_paper_width') || '80mm';
      printThermalHtml({ invoice: created, settings, paperWidth: w, formatMoney });
    }
  };

  return (
    <div className="space-y-4">
      {/* POS Top Utility Strip (Branch, Hold List, Reset) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
            {settings.branchName || 'الفرع الرئيسي (BL0001)'}
          </span>
          <span className="text-slate-400 hidden sm:inline">|</span>
          <span className="hidden sm:inline text-slate-500">
            {t('امسح الباركود واضغط Enter للإضافة الفورية', 'Scan barcode & press Enter to add')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHeldModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold cursor-pointer"
          >
            <PauseCircle className="w-3.5 h-3.5" />
            {t('المبيعات المعلقة', 'Suspended')} ({heldCarts.length})
          </button>
          <button
            onClick={() => {
              setCart([]);
              setDiscountVal(0);
              setShipping(0);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('تفريغ', 'Clear')}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* RIGHT (RTL): Cashier Invoice Table & Checkout Controls */}
        <div className="lg:col-span-6 xl:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3.5">
          {/* Customer + Barcode Quick Search */}
          <div className="grid sm:grid-cols-2 gap-2.5">
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold outline-none focus:border-blue-500"
            >
              <option value="walk-in">{t('عميل نقدي (كاشير)', 'Walk-in Customer')}</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="relative">
              <Barcode className="w-4 h-4 text-emerald-600 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleBarcodeKeyDown}
                placeholder={t('باركود SKU أو اسم الصنف + Enter...', 'Barcode / Product + Enter...')}
                className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none text-xs font-bold"
              />
            </div>
          </div>

          {/* Cart Table (Exact Cash Cloud POS table) */}
          <div className="border border-slate-200/80 rounded-xl overflow-hidden">
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 sticky top-0">
                  <tr>
                    <th className="px-2.5 py-2.5 text-start">{t('الصنف', 'Product')}</th>
                    <th className="px-2 py-2.5 text-center">{t('الكمية', 'Qty')}</th>
                    <th className="px-2 py-2.5 text-center">{t('السعر', 'Price')}</th>
                    <th className="px-2.5 py-2.5 text-end">{t('الإجمالي', 'Subtotal')}</th>
                    <th className="px-2 py-2.5 text-center">×</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cart.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400 font-bold">
                        <ShoppingCart className="w-7 h-7 mx-auto mb-1.5 opacity-40" />
                        {t('اختر الأصناف من القائمة لإضافتها للفاتورة', 'Click products to add to invoice')}
                      </td>
                    </tr>
                  ) : (
                    cart.map((item) => (
                      <tr key={item.productId} className="hover:bg-slate-50/70">
                        <td className="px-2.5 py-2 font-extrabold text-slate-800">
                          <div className="truncate max-w-[150px]">{item.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{item.sku}</div>
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => updateQty(item.productId, -1)}
                              className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center font-black">{item.qty}</span>
                            <button
                              onClick={() => updateQty(item.productId, 1)}
                              className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="px-2 py-2 text-center">
                          <input
                            type="number"
                            value={item.price}
                            onChange={(e) => updatePrice(item.productId, e.target.value)}
                            className="w-16 px-1.5 py-1 rounded border border-slate-200 text-center font-bold text-xs outline-none focus:border-blue-500"
                          />
                        </td>
                        <td className="px-2.5 py-2 text-end font-black text-blue-600">
                          {formatMoney(item.price * item.qty)}
                        </td>
                        <td className="px-2 py-2 text-center">
                          <button
                            onClick={() => setCart((p) => p.filter((x) => x.productId !== item.productId))}
                            className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Discount, Shipping, Payment Method Row */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                {t('الخصم', 'Discount')}
              </label>
              <div className="flex">
                <input
                  type="number"
                  min="0"
                  value={discountVal}
                  onChange={(e) => setDiscountVal(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-s-lg border border-slate-200 text-xs font-bold outline-none"
                />
                <button
                  type="button"
                  onClick={() => setDiscountType(discountType === 'fixed' ? 'percent' : 'fixed')}
                  className="px-2 py-1.5 rounded-e-lg bg-slate-200 text-[10px] font-black cursor-pointer"
                >
                  {discountType === 'fixed' ? '$' : '%'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1 flex items-center gap-1">
                <Truck className="w-3 h-3" /> {t('الشحن', 'Shipping')}
              </label>
              <input
                type="number"
                min="0"
                value={shipping}
                onChange={(e) => setShipping(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                {t('طريقة الدفع', 'Method')}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold outline-none"
              >
                <option value="نقدي">{t('نقدي', 'Cash')}</option>
                <option value="بطاقة / شبكة">{t('بطاقة / شبكة', 'Card')}</option>
                <option value="تحويل بنكي">{t('تحويل / محفظة', 'Transfer')}</option>
                <option value="آجل">{t('آجل', 'Credit')}</option>
              </select>
            </div>
          </div>

          {/* Summary Strip */}
          <div className="rounded-xl bg-slate-900 text-white p-3.5 flex items-center justify-between">
            <div className="text-xs space-y-0.5">
              <div className="text-slate-300">
                {t('الأصناف:', 'Items:')} <b>{cart.reduce((s, i) => s + i.qty, 0)}</b> •{' '}
                {t('الضريبة:', 'VAT:')} <b>{formatMoney(vatAmount)}</b>
              </div>
              {safeDiscount > 0 && (
                <div className="text-emerald-300">
                  {t('الخصم:', 'Discount:')} -{formatMoney(safeDiscount)}
                </div>
              )}
            </div>
            <div className="text-end">
              <div className="text-[10px] text-slate-400 font-bold">{t('الإجمالي المستحق', 'Total Payable')}</div>
              <div className="text-xl font-black text-emerald-400">{formatMoney(total)}</div>
            </div>
          </div>

          {/* Cash Cloud Multi-Button POS Action Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              onClick={() => handleCheckout('نقدي')}
              disabled={cart.length === 0}
              className="col-span-2 py-3 rounded-xl gradient-brand-rtl text-white font-extrabold text-xs sm:text-sm shadow-md disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Banknote className="w-4 h-4" />
              {t('دفع نقدي سريع + طباعة', 'Fast Cash + Print')}
            </button>
            <button
              onClick={() => handleCheckout('بطاقة / شبكة')}
              disabled={cart.length === 0}
              className="py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs disabled:opacity-40 flex items-center justify-center gap-1 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              {t('بطاقة / شبكة', 'Card')}
            </button>
            <button
              onClick={() => handleCheckout('آجل')}
              disabled={cart.length === 0}
              className="py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs disabled:opacity-40 flex items-center justify-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {t('بيع آجل', 'Credit')}
            </button>
            <button
              onClick={handleHoldSale}
              disabled={cart.length === 0}
              className="col-span-2 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-extrabold text-xs disabled:opacity-40 flex items-center justify-center gap-1 cursor-pointer"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              {t('تعليق الفاتورة (Hold)', 'Suspend Sale')}
            </button>
            <button
              onClick={() => handleCheckout('عرض سعر')}
              disabled={cart.length === 0}
              className="col-span-2 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 font-extrabold text-xs disabled:opacity-40 flex items-center justify-center gap-1 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              {t('حفظ كعرض سعر', 'Save as Quotation')}
            </button>
          </div>
        </div>

        {/* LEFT (RTL): Visual Product Catalog Grid */}
        <div className="lg:col-span-6 xl:col-span-6 space-y-3">
          <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('فلترة الأصناف...', 'Filter products...')}
                className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
                    category === cat
                      ? 'gradient-brand-rtl text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'all' ? t('كل التصنيفات', 'All') : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {filteredProducts.map((product) => (
              <button
                key={product.id}
                onClick={() => addToCart(product)}
                className="text-start bg-white rounded-2xl p-3.5 border border-slate-200/80 hover:border-emerald-400 hover:shadow-md transition flex flex-col justify-between gap-2.5 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                      {product.sku}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                        product.stock <= (product.minStock || 5)
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {product.stock >= 999 ? '∞' : product.stock}
                    </span>
                  </div>
                  <div className="font-extrabold text-xs text-slate-900 line-clamp-2">
                    {product.name}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
                  <span className="font-black text-blue-600 text-xs">
                    {formatMoney(product.salePrice)}
                  </span>
                  <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Suspended Sales Modal */}
      {showHeldModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-sm text-slate-900">
                {t('المبيعات المعلقة (Suspended Sales)', 'Suspended Sales')}
              </h3>
              <button
                onClick={() => setShowHeldModal(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>
            {heldCarts.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 font-bold">
                {t('لا توجد فواتير معلقة حالياً', 'No suspended sales')}
              </div>
            ) : (
              <div className="space-y-2">
                {heldCarts.map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div className="text-xs">
                      <div className="font-black text-slate-800">
                        {h.items.length} {t('أصناف', 'items')} — {formatMoney(h.total)}
                      </div>
                      <div className="text-[11px] text-slate-500">{h.time}</div>
                    </div>
                    <button
                      onClick={() => handleRestoreHeld(h)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg gradient-brand-rtl text-white text-xs font-bold cursor-pointer"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      {t('استرجاع', 'Resume')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <InvoiceReceiptModal invoice={receiptInvoice} onClose={() => setReceiptInvoice(null)} />
    </div>
  );
}
