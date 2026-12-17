import React, { useState } from 'react';
import {
  Printer,
  Plus,
  CheckCircle2,
  ArrowLeftRight,
  AlertTriangle,
  Truck,
  Tag,
  Save,
  RotateCcw,
  FileText,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function OperationsModulesPage({ mode, onSelectTab }) {
  const {
    products,
    invoices,
    saveProduct,
    updateInvoiceStatus,
    formatMoney,
    showToast,
    t,
  } = useApp();

  // Stock transfer state
  const [transferProdId, setTransferProdId] = useState(products[0]?.id || '');
  const [transferTo, setTransferTo] = useState('فرع المعادي');
  const [transferHistory, setTransferHistory] = useState([
    { id: 1, date: '2026-12-14', product: 'درج نقدية معدني 5 خانات', from: 'المخزن الرئيسي', to: 'فرع المعادي', qty: 4 },
  ]);

  // Damaged stock state
  const [damageProdId, setDamageProdId] = useState(products[0]?.id || '');
  const [damageQty, setDamageQty] = useState(1);
  const [damageReason, setDamageReason] = useState('تلف أثناء النقل');
  const [damageLog, setDamageLog] = useState([
    { id: 1, date: '2026-12-12', product: 'رول ورق حراري 80×80', qty: 2, reason: 'رطوبة في التخزين' },
  ]);

  // Barcode labels state
  const [labelCounts, setLabelCounts] = useState(() =>
    Object.fromEntries(products.slice(0, 4).map((p) => [p.id, 2]))
  );

  // Bulk price edits
  const [priceDrafts, setPriceDrafts] = useState({});

  // Shipments state
  const [shipments, setShipments] = useState([
    { id: 'SHP-101', invoice: 'ELM-2026-1001', customer: 'سوبر ماركت النور الحديث', address: 'القاهرة — مدينة نصر', carrier: 'أرامكس', status: 'delivered' },
    { id: 'SHP-102', invoice: 'ELM-2026-1003', customer: 'صيدليات الشفاء المتحدة', address: 'الإسكندرية — سموحة', carrier: 'بوسطة', status: 'shipped' },
  ]);

  // Discounts state
  const [discounts, setDiscounts] = useState([
    { id: 1, name: 'خصم الافتتاح', code: 'ELMGHRABI10', pct: 10, active: true },
    { id: 2, name: 'عرض نهاية العام', code: 'WELCOME20', pct: 20, active: true },
    { id: 3, name: 'عملاء VIP', code: 'VIP30', pct: 30, active: true },
  ]);
  const [newDiscount, setNewDiscount] = useState({ name: '', code: '', pct: 10 });

  // Customer groups & Catalog meta
  const [groups, setGroups] = useState([
    { id: 1, name: 'عملاء القطاعي', discount: 0 },
    { id: 2, name: 'عملاء الجملة', discount: 10 },
    { id: 3, name: 'الموزعون والوكلاء', discount: 15 },
  ]);
  const [newGroup, setNewGroup] = useState({ name: '', discount: 5 });

  // 1. QUOTATIONS (عروض الأسعار)
  if (mode === 'quotations') {
    const quotes = invoices.filter((i) => i.status === 'quotation');
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            {t('عروض الأسعار', 'Quotations')}
          </h1>
          <button
            onClick={() => onSelectTab('pos')}
            className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
          >
            {t('+ إنشاء عرض سعر من الكاشير', '+ Create Quotation in POS')}
          </button>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('الرقم', 'Ref')}</th>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('العميل', 'Customer')}</th>
                <th className="px-4 py-3 text-end">{t('القيمة', 'Amount')}</th>
                <th className="px-4 py-3 text-center">{t('تحويل لفاتورة', 'Convert')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 font-bold">
                    {t('لا توجد عروض أسعار حالياً — يمكنك حفظ أي فاتورة في الكاشير كعرض سعر.', 'No quotations yet — save any POS cart as a Quotation.')}
                  </td>
                </tr>
              ) : (
                quotes.map((q) => (
                  <tr key={q.id}>
                    <td className="px-4 py-3 font-extrabold text-indigo-600">{q.invoiceNumber}</td>
                    <td className="px-4 py-3 text-slate-500">{q.date}</td>
                    <td className="px-4 py-3 font-bold">{q.customerName}</td>
                    <td className="px-4 py-3 text-end font-black">{formatMoney(q.total)}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => updateInvoiceStatus(q, q.total, 'paid')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t('تحويل لفاتورة بيع', 'Convert to Sale')}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 2. SALES RETURNS (مرجع المبيعات)
  if (mode === 'sell-return') {
    const returns = invoices.filter((i) => i.status === 'returned');
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-amber-600" />
            {t('مرجع المبيعات', 'Sales Returns')}
          </h1>
          <button
            onClick={() => onSelectTab('sales')}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
          >
            {t('اختر فاتورة لإرجاعها من كل المبيعات', 'Return from All Sales')}
          </button>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('رقم الفاتورة', 'Invoice #')}</th>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('العميل', 'Customer')}</th>
                <th className="px-4 py-3 text-start">{t('الفاتورة من', 'Sold By')}</th>
                <th className="px-4 py-3 text-start">{t('المرتجع من', 'Returned By')}</th>
                <th className="px-4 py-3 text-end">{t('قيمة المرتجع', 'Return Amount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {returns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                    {t('لا توجد مرتجعات مبيعات مسجلة حالياً.', 'No sales returns recorded.')}
                  </td>
                </tr>
              ) : (
                returns.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-extrabold text-amber-700">{r.invoiceNumber}</td>
                    <td className="px-4 py-3 text-slate-500">{r.date}</td>
                    <td className="px-4 py-3 font-bold">{r.customerName}</td>
                    <td className="px-4 py-3 text-slate-700 font-bold">
                      {r.cashierName || '—'}
                      {r.shiftNo && <span className="block text-[10px] text-slate-400 font-mono">{r.shiftNo}</span>}
                    </td>
                    <td className="px-4 py-3 text-rose-700 font-bold">
                      {r.returnedByName || '—'}
                      {(r.returnedInShiftNo || r.returnReason) && (
                        <span className="block text-[10px] text-slate-500">
                          {[r.returnedInShiftNo, r.returnReason].filter(Boolean).join(' • ')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-end font-black text-rose-600">{formatMoney(r.returnedAmount ?? r.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. SHIPMENTS (الشحن والتوصيل)
  if (mode === 'shipments') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Truck className="w-5 h-5 text-blue-600" />
          {t('إدارة الشحن والتوصيل', 'Shipments & Delivery')}
        </h1>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('رقم الشحنة', 'Shipment #')}</th>
                <th className="px-4 py-3 text-start">{t('الفاتورة', 'Invoice')}</th>
                <th className="px-4 py-3 text-start">{t('العميل والعنوان', 'Customer & Address')}</th>
                <th className="px-4 py-3 text-start">{t('شركة الشحن', 'Carrier')}</th>
                <th className="px-4 py-3 text-center">{t('حالة الشحن', 'Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shipments.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-mono font-bold text-blue-600">{s.id}</td>
                  <td className="px-4 py-3 font-bold">{s.invoice}</td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-800">{s.customer}</div>
                    <div className="text-[11px] text-slate-500">{s.address}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.carrier}</td>
                  <td className="px-4 py-3 text-center">
                    <select
                      value={s.status}
                      onChange={(e) => {
                        setShipments((prev) =>
                          prev.map((x) => (x.id === s.id ? { ...x, status: e.target.value } : x))
                        );
                        showToast(t('تم تحديث حالة الشحنة', 'Shipment status updated'));
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold bg-slate-50"
                    >
                      <option value="packed">{t('قيد التجهيز', 'Packed')}</option>
                      <option value="shipped">{t('تم الشحن', 'Shipped')}</option>
                      <option value="delivered">{t('تم التسليم', 'Delivered')}</option>
                      <option value="cancelled">{t('ملغي', 'Cancelled')}</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 4. DISCOUNTS (خصومات ترويجية)
  if (mode === 'discounts') {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Tag className="w-5 h-5 text-emerald-600" />
          {t('الخصومات الترويجية والكوبونات', 'Promotional Discounts & Coupons')}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newDiscount.name || !newDiscount.code) return;
            setDiscounts((prev) => [
              { id: Date.now(), ...newDiscount, code: newDiscount.code.toUpperCase(), active: true },
              ...prev,
            ]);
            setNewDiscount({ name: '', code: '', pct: 10 });
            showToast(t('تم إضافة الخصم الترويجي', 'Discount created'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-4 gap-3"
        >
          <input
            required
            placeholder={t('اسم العرض *', 'Promo Name *')}
            value={newDiscount.name}
            onChange={(e) => setNewDiscount({ ...newDiscount, name: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <input
            required
            placeholder={t('كود الخصم (مثال: SALE15)', 'Code (e.g. SALE15)')}
            value={newDiscount.code}
            onChange={(e) => setNewDiscount({ ...newDiscount, code: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none"
          />
          <input
            type="number"
            min="1"
            max="90"
            value={newDiscount.pct}
            onChange={(e) => setNewDiscount({ ...newDiscount, pct: Number(e.target.value) })}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 inline me-1" />
            {t('إضافة خصم', 'Add Discount')}
          </button>
        </form>

        <div className="grid sm:grid-cols-3 gap-4">
          {discounts.map((d) => (
            <div key={d.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between">
              <div>
                <div className="font-black text-slate-900 text-sm">{d.name}</div>
                <div className="font-mono text-xs text-emerald-700 font-bold mt-0.5">{d.code}</div>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 font-black text-sm">
                -{d.pct}%
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 5. STOCK TRANSFERS (نقل مخزني)
  if (mode === 'stock-transfers') {
    const handleTransfer = async (e) => {
      e.preventDefault();
      const prod = products.find((p) => p.id === transferProdId);
      if (!prod) return;
      const fromWh = prod.warehouse || 'المخزن الرئيسي';
      await saveProduct({ ...prod, warehouse: transferTo });
      setTransferHistory((prev) => [
        {
          id: Date.now(),
          date: new Date().toISOString().slice(0, 10),
          product: prod.name,
          from: fromWh,
          to: transferTo,
          qty: prod.stock,
        },
        ...prev,
      ]);
      showToast(t('تم تنفيذ النقل المخزني بنجاح', 'Stock transferred'));
    };

    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <ArrowLeftRight className="w-5 h-5 text-emerald-600" />
          {t('النقل المخزني بين الفروع', 'Stock Transfers')}
        </h1>
        <form onSubmit={handleTransfer} className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-3 gap-3">
          <select
            value={transferProdId}
            onChange={(e) => setTransferProdId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.warehouse})
              </option>
            ))}
          </select>
          <input
            value={transferTo}
            onChange={(e) => setTransferTo(e.target.value)}
            placeholder={t('إلى مخزن / فرع...', 'To warehouse...')}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
          />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            {t('تنفيذ النقل المخزني', 'Execute Transfer')}
          </button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('الصنف', 'Product')}</th>
                <th className="px-4 py-3 text-start">{t('من مخزن', 'From')}</th>
                <th className="px-4 py-3 text-start">{t('إلى مخزن', 'To')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transferHistory.map((tr) => (
                <tr key={tr.id}>
                  <td className="px-4 py-3 font-mono text-slate-500">{tr.date}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">{tr.product}</td>
                  <td className="px-4 py-3 text-slate-600">{tr.from}</td>
                  <td className="px-4 py-3 font-bold text-emerald-700">{tr.to}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 6. STOCK ADJUSTMENTS / DAMAGED STOCK (المخزون التالف)
  if (mode === 'stock-adjustments') {
    const handleDamage = async (e) => {
      e.preventDefault();
      const prod = products.find((p) => p.id === damageProdId);
      if (!prod) return;
      const qty = Math.max(1, Number(damageQty) || 1);
      await saveProduct({ ...prod, stock: Math.max(0, Number(prod.stock) - qty) });
      setDamageLog((prev) => [
        { id: Date.now(), date: new Date().toISOString().slice(0, 10), product: prod.name, qty, reason: damageReason },
        ...prev,
      ]);
      showToast(t('تم خصم الكمية التالفة من المخزون', 'Damaged stock adjusted'));
    };

    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-600" />
          {t('المخزون التالف وتسوية الجرد', 'Damaged Stock & Adjustments')}
        </h1>
        <form onSubmit={handleDamage} className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-4 gap-3">
          <select
            value={damageProdId}
            onChange={(e) => setDamageProdId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.stock})
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            value={damageQty}
            onChange={(e) => setDamageQty(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
          />
          <input
            value={damageReason}
            onChange={(e) => setDamageReason(e.target.value)}
            placeholder={t('السبب...', 'Reason...')}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-extrabold cursor-pointer">
            {t('تسجيل تالف وخصم من المخزون', 'Record Adjustment')}
          </button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('الصنف', 'Product')}</th>
                <th className="px-4 py-3 text-center">{t('الكمية المخصومة', 'Qty Deducted')}</th>
                <th className="px-4 py-3 text-start">{t('السبب', 'Reason')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {damageLog.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3 font-mono text-slate-500">{d.date}</td>
                  <td className="px-4 py-3 font-bold">{d.product}</td>
                  <td className="px-4 py-3 text-center font-black text-rose-600">-{d.qty}</td>
                  <td className="px-4 py-3 text-slate-600">{d.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 7. PRINTABLE BARCODE LABELS (طباعة الملصقات)
  if (mode === 'barcode-labels') {
    const stickers = [];
    products.forEach((p) => {
      const cnt = Number(labelCounts[p.id] || 0);
      for (let i = 0; i < cnt; i++) stickers.push(p);
    });

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between no-print">
          <h1 className="text-xl font-black text-slate-900">{t('طباعة ملصقات الباركود', 'Print Barcode Labels')}</h1>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {t(`طباعة (${stickers.length} ملصق)`, `Print (${stickers.length} Labels)`)}
          </button>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print">
          {products.map((p) => (
            <div key={p.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-800 truncate">{p.name}</div>
                <div className="text-[10px] font-mono text-slate-500">{p.sku}</div>
              </div>
              <input
                type="number"
                min="0"
                max="30"
                value={labelCounts[p.id] || 0}
                onChange={(e) => setLabelCounts({ ...labelCounts, [p.id]: Number(e.target.value) })}
                className="w-14 px-2 py-1 rounded-lg border border-slate-300 bg-white text-center text-xs font-black"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {stickers.map((p, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-dashed border-slate-300 p-3 text-center space-y-1">
              <div className="text-[10px] font-black text-emerald-700">ELMGHRABI</div>
              <div className="text-xs font-extrabold text-slate-900 truncate">{p.name}</div>
              {/* Crisp SVG 1D Barcode */}
              <svg viewBox="0 0 120 32" className="w-full h-8 mx-auto">
                {Array.from({ length: 34 }).map((_, bi) => {
                  const w = ((p.sku.charCodeAt(bi % p.sku.length) + bi * 7) % 3) + 1;
                  return bi % 2 === 0 ? (
                    <rect key={bi} x={bi * 3.5} y={2} width={w} height={28} fill="#0f172a" />
                  ) : null;
                })}
              </svg>
              <div className="text-[10px] font-mono text-slate-500">{p.sku}</div>
              <div className="text-xs font-black text-blue-700">{formatMoney(p.salePrice)}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 8. BULK PRICE UPDATE (تحديث الأسعار)
  if (mode === 'price-update') {
    const handleBulkSave = async () => {
      for (const p of products) {
        if (priceDrafts[p.id]) {
          await saveProduct({
            ...p,
            costPrice: Number(priceDrafts[p.id].costPrice ?? p.costPrice),
            salePrice: Number(priceDrafts[p.id].salePrice ?? p.salePrice),
          });
        }
      }
      setPriceDrafts({});
      showToast(t('تم تحديث الأسعار بنجاح', 'Prices updated'));
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900">{t('تحديث أسعار الأصناف الجماعي', 'Bulk Price Update')}</h1>
          <button
            onClick={handleBulkSave}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t('حفظ جميع التعديلات', 'Save All Changes')}
          </button>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الصنف', 'Product')}</th>
                <th className="px-4 py-3 text-center">{t('سعر التكلفة', 'Cost Price')}</th>
                <th className="px-4 py-3 text-center">{t('سعر البيع', 'Sale Price')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-extrabold text-slate-800">{p.name}</td>
                  <td className="px-4 py-2.5 text-center">
                    <input
                      type="number"
                      defaultValue={p.costPrice}
                      onChange={(e) =>
                        setPriceDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...(prev[p.id] || {}), costPrice: e.target.value },
                        }))
                      }
                      className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 text-center font-bold"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <input
                      type="number"
                      defaultValue={p.salePrice}
                      onChange={(e) =>
                        setPriceDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...(prev[p.id] || {}), salePrice: e.target.value },
                        }))
                      }
                      className="w-28 px-2.5 py-1.5 rounded-lg border border-blue-300 text-center font-black text-blue-700"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 9. CUSTOMER GROUPS / CATALOG META (مجموعات العملاء والوحدات والماركات)
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-black text-slate-900">
        {mode === 'customer-groups'
          ? t('مجموعات العملاء ونسب الخصم', 'Customer Groups')
          : t('الوحدات ومجموعات وماركات الأصناف', 'Units, Categories & Brands')}
      </h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newGroup.name) return;
          setGroups((prev) => [...prev, { id: Date.now(), ...newGroup }]);
          setNewGroup({ name: '', discount: 5 });
          showToast(t('تمت الإضافة بنجاح', 'Added successfully'));
        }}
        className="bg-white rounded-2xl p-4 border border-slate-200/80 flex flex-wrap gap-3"
      >
        <input
          required
          value={newGroup.name}
          onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
          placeholder={t('الاسم الجديد...', 'New name...')}
          className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
        />
        <input
          type="number"
          value={newGroup.discount}
          onChange={(e) => setNewGroup({ ...newGroup, discount: Number(e.target.value) })}
          placeholder="%"
          className="w-24 px-3 py-2 rounded-xl border border-slate-200 text-xs text-center font-bold"
        />
        <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
          {t('+ إضافة', '+ Add')}
        </button>
      </form>
      <div className="grid sm:grid-cols-3 gap-4">
        {groups.map((g) => (
          <div key={g.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between">
            <span className="font-extrabold text-sm text-slate-800">{g.name}</span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-black text-xs">
              {g.discount}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
