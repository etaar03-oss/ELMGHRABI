import React, { useMemo, useState } from 'react';
import { Search, Plus, Minus, Trash2, CheckCircle2, ShoppingCart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal } from '../components/InvoiceReceiptModal';

export function PosPage() {
  const { products, contacts, settings, createInvoice, formatMoney, t } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('walk-in');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('نقدي');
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
          price: Number(product.salePrice),
          qty: 1,
        },
      ];
    });
  };

  const updateQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const safeDiscount = Math.min(Number(discount) || 0, subtotal);
  const taxable = Math.max(0, subtotal - safeDiscount);
  const vatAmount = Math.round(((taxable * Number(settings.vatRate || 0)) / 100) * 100) / 100;
  const total = Math.round((taxable + vatAmount) * 100) / 100;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    const customer = customers.find((c) => c.id === customerId);
    const isCredit = paymentMethod === 'آجل';
    const created = await createInvoice({
      customerId,
      customerName: customer ? customer.name : t('عميل نقدي (كاشير)', 'Walk-in Customer'),
      items: cart,
      subtotal,
      discount: safeDiscount,
      vatAmount,
      total,
      paidAmount: isCredit ? 0 : total,
      paymentMethod,
      status: isCredit ? 'unpaid' : 'paid',
    });
    setCart([]);
    setDiscount(0);
    setReceiptInvoice(created);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-5 items-start">
      {/* Products Catalog */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('ابحث باسم الصنف أو الباركود SKU...', 'Search product name or SKU barcode...')}
              className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  category === cat
                    ? 'gradient-brand text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? t('كل التصنيفات', 'All Categories') : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              onClick={() => addToCart(product)}
              className="text-start bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
                    {product.sku}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                      product.stock <= (product.minStock || 5)
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {product.stock >= 999 ? '∞' : `${product.stock} ${t('متاح', 'in stock')}`}
                  </span>
                </div>
                <div className="font-extrabold text-xs sm:text-sm text-slate-900 line-clamp-2">
                  {product.name}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="font-black text-blue-600 text-sm">
                  {formatMoney(product.salePrice)}
                </span>
                <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Cashier Cart Panel */}
      <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sticky top-20 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 font-black text-slate-900">
            <ShoppingCart className="w-5 h-5 text-blue-600" />
            <span>{t('سلة الفاتورة', 'Current Sale')}</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-extrabold">
            {cart.reduce((s, i) => s + i.qty, 0)} {t('صنف', 'items')}
          </span>
        </div>

        {/* Customer selector */}
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            {t('العميل', 'Customer')}
          </label>
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-blue-500"
          >
            <option value="walk-in">{t('عميل نقدي (كاشير)', 'Walk-in Customer')}</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Cart Items */}
        <div className="max-h-64 overflow-y-auto space-y-2.5 pe-1">
          {cart.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400 font-semibold border border-dashed border-slate-200 rounded-2xl">
              {t('اضغط على أي منتج لإضافته إلى الفاتورة', 'Click any product to add it to the cart')}
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.productId}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold text-slate-800 truncate">{item.name}</div>
                  <div className="text-[11px] text-blue-600 font-bold">
                    {formatMoney(item.price)} × {item.qty}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => updateQty(item.productId, -1)}
                    className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-6 text-center text-xs font-black">{item.qty}</span>
                  <button
                    onClick={() => updateQty(item.productId, 1)}
                    className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => setCart((p) => p.filter((x) => x.productId !== item.productId))}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Discount & Payment */}
        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {t('خصم إضافي', 'Discount')}
            </label>
            <input
              type="number"
              min="0"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {t('طريقة الدفع', 'Payment')}
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-blue-500"
            >
              <option value="نقدي">{t('نقدي (كاش)', 'Cash')}</option>
              <option value="بطاقة / شبكة">{t('بطاقة / شبكة', 'Card / Mada')}</option>
              <option value="تحويل بنكي">{t('تحويل بنكي', 'Bank Transfer')}</option>
              <option value="آجل">{t('آجل (على الحساب)', 'Credit')}</option>
            </select>
          </div>
        </div>

        {/* Totals */}
        <div className="bg-slate-50 rounded-2xl p-3.5 space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>{t('المجموع الفرعي', 'Subtotal')}</span>
            <span className="font-bold">{formatMoney(subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>
              {t('الضريبة', 'VAT')} ({settings.vatRate}%)
            </span>
            <span className="font-bold">{formatMoney(vatAmount)}</span>
          </div>
          <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
            <span>{t('الإجمالي المستحق', 'Total Due')}</span>
            <span className="text-blue-600">{formatMoney(total)}</span>
          </div>
        </div>

        <button
          onClick={handleCheckout}
          disabled={cart.length === 0}
          className="w-full py-3.5 rounded-2xl gradient-brand gradient-brand-hover text-white font-extrabold text-sm shadow-lg shadow-blue-500/20 disabled:opacity-40 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="w-5 h-5" />
          {t('إصدار الفاتورة وطباعة الإيصال', 'Complete Sale & Print Receipt')}
        </button>
      </div>

      <InvoiceReceiptModal invoice={receiptInvoice} onClose={() => setReceiptInvoice(null)} />
    </div>
  );
}
