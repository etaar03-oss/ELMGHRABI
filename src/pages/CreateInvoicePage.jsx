import React, { useState } from 'react';
import {
  FilePlus2,
  Search,
  Trash2,
  Printer,
  Save,
  CalendarClock,
  Truck,
  CreditCard,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal } from '../components/InvoiceReceiptModal';

export function CreateInvoicePage({ onSelectTab }) {
  const {
    products,
    contacts,
    settings,
    createInvoice,
    saveInstallmentPlan,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const customers = contacts.filter((c) => c.type === 'customer');

  const [customerId, setCustomerId] = useState(customers[0]?.id || 'walk-in');
  const [branchName, setBranchName] = useState(settings.branchName || 'الفرع الرئيسي (BL0001)');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState('final'); // 'final' | 'draft' | 'quotation'
  const [payTerm, setPayTerm] = useState('0');
  const [invoiceLayout, setInvoiceLayout] = useState('Slim Thermal 80mm');

  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);

  // Discount, Tax, Shipping, Service
  const [discountType, setDiscountType] = useState('fixed');
  const [discountVal, setDiscountVal] = useState(0);
  const [extraService, setExtraService] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [shippingStatus, setShippingStatus] = useState('ordered');
  const [shippingAddress, setShippingAddress] = useState('');
  const [sellNote, setSellNote] = useState('');
  const [staffNote, setStaffNote] = useState('');

  // Payment & Optional Installment Conversion
  const [paymentMethod, setPaymentMethod] = useState('نقدي');
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [enableInstallment, setEnableInstallment] = useState(false);
  const [installmentMonths, setInstallmentMonths] = useState(6);
  const [installmentInterest, setInstallmentInterest] = useState(10);

  const [receiptInvoice, setReceiptInvoice] = useState(null);

  const searchResults = search.trim()
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(search.trim().toLowerCase()) ||
            (p.sku || '').toLowerCase().includes(search.trim().toLowerCase())
        )
        .slice(0, 6)
    : [];

  const addProductRow = (prod) => {
    setItems((prev) => {
      const exists = prev.find((i) => i.productId === prod.id);
      if (exists) {
        return prev.map((i) => (i.productId === prod.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          sku: prod.sku,
          warehouse: prod.warehouse || 'المخزن الرئيسي',
          qty: 1,
          price: Number(prod.salePrice || 0),
          lineDiscount: 0,
        },
      ];
    });
    setSearch('');
  };

  const updateRow = (idx, patch) =>
    setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));

  const vatRate = Number(settings.vatRate || 0);
  const subtotal = items.reduce(
    (s, r) => s + Math.max(0, Number(r.price) * Number(r.qty) - Number(r.lineDiscount || 0)),
    0
  );
  const orderDiscount =
    discountType === 'percent'
      ? Math.round((subtotal * Math.min(100, Number(discountVal) || 0)) / 100)
      : Math.min(subtotal, Number(discountVal) || 0);
  const taxable = Math.max(0, subtotal - orderDiscount);
  const vatAmount = Math.round(((taxable * vatRate) / 100) * 100) / 100;
  const grandTotal =
    Math.round(
      (taxable + vatAmount + Number(extraService || 0) + Number(shipping || 0)) * 100
    ) / 100;

  const actualPaid =
    paidAmount === '' ? (enableInstallment ? Math.round(grandTotal * 0.2) : grandTotal) : Number(paidAmount || 0);
  const remainingDue = Math.max(0, Math.round((grandTotal - actualPaid) * 100) / 100);

  const handleSubmit = async (andPrint = false) => {
    if (items.length === 0) {
      showToast(t('يرجى إضافة صنف واحد على الأقل للفاتورة', 'Please add at least one product'), 'info');
      return;
    }
    const cust = customers.find((c) => c.id === customerId);
    const customerName = cust ? cust.name : t('عميل نقدي', 'Walk-In Customer');

    const invStatus =
      status === 'quotation'
        ? 'quotation'
        : remainingDue <= 0
        ? 'paid'
        : actualPaid > 0
        ? 'partial'
        : 'unpaid';

    const created = await createInvoice({
      date,
      customerId,
      customerName,
      branchName,
      invoiceLayout,
      items: items.map((r) => ({
        productId: r.productId,
        name: r.name,
        qty: Number(r.qty),
        price: Number(r.price),
      })),
      subtotal,
      discount: orderDiscount,
      extraService: Number(extraService || 0),
      shipping: Number(shipping || 0),
      shippingStatus,
      shippingAddress,
      vatAmount,
      total: grandTotal,
      paidAmount: status === 'quotation' ? 0 : actualPaid,
      paymentMethod: enableInstallment ? 'بالتقسيط' : paymentMethod,
      paymentNote,
      sellNote,
      staffNote,
      status: invStatus,
    });

    // If installment plan enabled, automatically generate monthly schedule in Firebase
    if (enableInstallment && remainingDue > 0) {
      const financed = Math.round(remainingDue * (1 + Number(installmentInterest || 0) / 100));
      const months = Math.max(1, Number(installmentMonths) || 6);
      const monthlyAmount = Math.round((financed / months) * 100) / 100;
      const schedule = Array.from({ length: months }).map((_, idx) => {
        const d = new Date(date);
        d.setMonth(d.getMonth() + idx + 1);
        return {
          no: idx + 1,
          dueDate: d.toISOString().slice(0, 10),
          amount: monthlyAmount,
          status: 'pending',
          paidDate: '',
        };
      });

      await saveInstallmentPlan({
        customerId,
        customerName,
        customerPhone: cust?.phone || '01124158545',
        invoiceNumber: created.invoiceNumber,
        description: `تقسيط فاتورة ${created.invoiceNumber}`,
        totalAmount: grandTotal,
        downPayment: actualPaid,
        interestPct: Number(installmentInterest || 0),
        financedAmount: financed,
        months,
        monthlyAmount,
        startDate: date,
        schedule,
      });
    }

    setItems([]);
    setDiscountVal(0);
    setShipping(0);
    setExtraService(0);
    setPaidAmount('');
    setEnableInstallment(false);

    if (andPrint) {
      setReceiptInvoice(created);
    } else {
      onSelectTab('sales');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <FilePlus2 className="w-5 h-5 text-emerald-600" />
          {t('إضافة مبيعات (إنشاء فاتورة جديدة)', 'Add Sale Invoice')}
        </h1>
        <button
          onClick={() => onSelectTab('sales')}
          className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
        >
          {t('عرض كل المبيعات', 'View All Sales')}
        </button>
      </div>

      {/* 1. Header Metadata Card */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
        <div>
          <label className="block font-extrabold text-slate-600 mb-1">{t('الفرع *', 'Branch *')}</label>
          <select value={branchName} onChange={(e) => setBranchName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
            <option value="الفرع الرئيسي (BL0001)">الفرع الرئيسي (BL0001)</option>
            <option value="فرع المعادي (BL0002)">فرع المعادي (BL0002)</option>
          </select>
        </div>
        <div>
          <label className="block font-extrabold text-slate-600 mb-1">{t('العميل *', 'Customer *')}</label>
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
            <option value="walk-in">{t('عميل نقدي (Walk-In)', 'Walk-In Customer')}</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block font-extrabold text-slate-600 mb-1">{t('تاريخ الفاتورة *', 'Invoice Date *')}</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
        </div>
        <div>
          <label className="block font-extrabold text-slate-600 mb-1">{t('الحالة *', 'Status *')}</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
            <option value="final">{t('فاتورة نهائية', 'Final Invoice')}</option>
            <option value="quotation">{t('عرض سعر', 'Quotation')}</option>
            <option value="draft">{t('مسودة', 'Draft')}</option>
          </select>
        </div>
        <div>
          <label className="block font-extrabold text-slate-600 mb-1">{t('فترة الدفع (أيام)', 'Pay Term (Days)')}</label>
          <input type="number" min="0" value={payTerm} onChange={(e) => setPayTerm(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
        </div>
        <div>
          <label className="block font-extrabold text-slate-600 mb-1">{t('شكل الفاتورة', 'Invoice Layout')}</label>
          <select value={invoiceLayout} onChange={(e) => setInvoiceLayout(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
            <option value="Slim Thermal 80mm">Slim Thermal 80mm (افتراضي)</option>
            <option value="Classic A4 Tax Invoice">Classic A4 Tax Invoice</option>
            <option value="ZATCA Phase 2 QR">ZATCA Phase 2 QR</option>
          </select>
        </div>
      </div>

      {/* 2. Line-Items Table (Exact Cash Cloud 10 Columns) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-emerald-600 absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('ابحث باسم الصنف أو الباركود SKU لإضافته إلى الفاتورة...', 'Search product name or SKU to add...')}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 text-xs font-bold outline-none"
          />
          {searchResults.length > 0 && (
            <div className="absolute top-12 inset-x-0 bg-white rounded-2xl border border-slate-200 shadow-xl z-20 divide-y divide-slate-100 overflow-hidden">
              {searchResults.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addProductRow(p)}
                  className="w-full px-4 py-2.5 text-start hover:bg-emerald-50 flex items-center justify-between text-xs cursor-pointer"
                >
                  <span className="font-extrabold text-slate-800">{p.name} <span className="text-slate-400 font-mono">({p.sku})</span></span>
                  <span className="font-black text-blue-600">{formatMoney(p.salePrice)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick-add product pills */}
        <div className="flex flex-wrap gap-1.5">
          {products.slice(0, 6).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => addProductRow(p)}
              className="px-3 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-[11px] font-bold text-slate-700 cursor-pointer"
            >
              + {p.name}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-2.5 py-3 text-center">#</th>
                <th className="px-2.5 py-3 text-start">{t('صنف', 'Product')}</th>
                <th className="px-2.5 py-3 text-start">{t('المخزن', 'Warehouse')}</th>
                <th className="px-2.5 py-3 text-center">{t('الكمية', 'Qty')}</th>
                <th className="px-2.5 py-3 text-center">{t('سعر الوحدة', 'Unit Price')}</th>
                <th className="px-2.5 py-3 text-center">{t('الخصم', 'Discount')}</th>
                <th className="px-2.5 py-3 text-center">{t('الضريبة', 'VAT')}</th>
                <th className="px-2.5 py-3 text-end">{t('السعر شامل الضريبة', 'Inc. Tax')}</th>
                <th className="px-2.5 py-3 text-end">{t('المجموع', 'Subtotal')}</th>
                <th className="px-2.5 py-3 text-center">×</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-400 font-bold">
                    {t('ابحث أو اضغط على أي صنف أعلاه لإضافته إلى جدول الفاتورة', 'Add products above to build this invoice')}
                  </td>
                </tr>
              ) : (
                items.map((row, idx) => {
                  const lineNet = Math.max(0, Number(row.price) * Number(row.qty) - Number(row.lineDiscount || 0));
                  const lineTax = Math.round(((lineNet * vatRate) / 100) * 100) / 100;
                  return (
                    <tr key={idx}>
                      <td className="px-2.5 py-2 text-center font-mono text-slate-400">{idx + 1}</td>
                      <td className="px-2.5 py-2 font-extrabold text-slate-800">{row.name}</td>
                      <td className="px-2.5 py-2 text-slate-500">{row.warehouse}</td>
                      <td className="px-2.5 py-2 text-center">
                        <input type="number" min="1" value={row.qty} onChange={(e) => updateRow(idx, { qty: Math.max(1, Number(e.target.value)) })} className="w-16 px-2 py-1 rounded border border-slate-200 text-center font-bold" />
                      </td>
                      <td className="px-2.5 py-2 text-center">
                        <input type="number" value={row.price} onChange={(e) => updateRow(idx, { price: Number(e.target.value) })} className="w-20 px-2 py-1 rounded border border-slate-200 text-center font-bold" />
                      </td>
                      <td className="px-2.5 py-2 text-center">
                        <input type="number" min="0" value={row.lineDiscount} onChange={(e) => updateRow(idx, { lineDiscount: Number(e.target.value) })} className="w-16 px-2 py-1 rounded border border-slate-200 text-center" />
                      </td>
                      <td className="px-2.5 py-2 text-center text-slate-500">{vatRate}%</td>
                      <td className="px-2.5 py-2 text-end text-slate-600">{formatMoney(lineNet + lineTax)}</td>
                      <td className="px-2.5 py-2 text-end font-black text-blue-600">{formatMoney(lineNet + lineTax)}</td>
                      <td className="px-2.5 py-2 text-center">
                        <button type="button" onClick={() => setItems((p) => p.filter((_, i) => i !== idx))} className="text-rose-500 p-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Discount, Shipping, Payment & Installment + 9-Row Totals Breakdown */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Shipping, Payment & Installment Options */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3 text-xs">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-blue-600" />
              {t('الخصم والشحن والخدمات والملاحظات', 'Discount, Shipping & Notes')}
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('الخصم العام', 'Order Discount')}</label>
                <div className="flex">
                  <input type="number" min="0" value={discountVal} onChange={(e) => setDiscountVal(e.target.value)} className="w-full px-2.5 py-2 rounded-s-xl border border-slate-200 font-bold" />
                  <button type="button" onClick={() => setDiscountType(discountType === 'fixed' ? 'percent' : 'fixed')} className="px-3 rounded-e-xl bg-slate-200 font-black cursor-pointer">{discountType === 'fixed' ? '$' : '%'}</button>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('خدمة مضافة (+)', 'Extra Service (+)')}</label>
                <input type="number" min="0" value={extraService} onChange={(e) => setExtraService(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('شحن وتوصيل (+)', 'Shipping (+)')}</label>
                <input type="number" min="0" value={shipping} onChange={(e) => setShipping(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} placeholder={t('عنوان الشحن والتوصيل...', 'Shipping address...')} className="px-3 py-2 rounded-xl border border-slate-200" />
              <select value={shippingStatus} onChange={(e) => setShippingStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="ordered">حالة الشحن: تم الطلب</option>
                <option value="packed">مغلفة</option>
                <option value="shipped">شحنت</option>
                <option value="delivered">تم التوصيل</option>
              </select>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <textarea rows={2} value={sellNote} onChange={(e) => setSellNote(e.target.value)} placeholder={t('ملاحظة البيع (تظهر للعميل)...', 'Sale note...')} className="p-2.5 rounded-xl border border-slate-200" />
              <textarea rows={2} value={staffNote} onChange={(e) => setStaffNote(e.target.value)} placeholder={t('ملاحظة الموظفين (داخلية)...', 'Staff note...')} className="p-2.5 rounded-xl border border-slate-200" />
            </div>
          </div>

          {/* Payment & Optional Installment Card */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3 text-xs">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              {t('إضافة دفعة / تحويل إلى تقسيط', 'Payment / Convert to Installments')}
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('المبلغ المدفوع / المقدم', 'Paid / Down Payment')}</label>
                <input type="number" min="0" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} placeholder={String(grandTotal)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-emerald-700" />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('طريقة الدفع', 'Method')}</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="نقدي">نقداً</option>
                  <option value="بطاقة / شبكة">بطاقة / شبكة</option>
                  <option value="تحويل بنكي">تحويل بنكي</option>
                  <option value="محفظة إلكترونية (01124158545)">محفظة / إنستاباي (01124158545)</option>
                  <option value="آجل">آجل</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('ملاحظة الدفع', 'Payment Note')}</label>
                <input value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)} placeholder={t('رقم المرجع...', 'Ref #...')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>

            {/* Installment Toggle */}
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
              <label className="flex items-center gap-2 font-black text-indigo-900 cursor-pointer">
                <input type="checkbox" checked={enableInstallment} onChange={(e) => setEnableInstallment(e.target.checked)} className="rounded text-indigo-600" />
                <CalendarClock className="w-4 h-4 text-indigo-600" />
                <span>{t('جدولة المبلغ المتبقي كخطة تقسيط شهرية تلقائياً في قسم الأقساط', 'Auto-create monthly Installment Plan for remaining balance')}</span>
              </label>
              {enableInstallment && (
                <div className="grid sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">{t('عدد الأقساط (شهور)', 'Number of Months')}</label>
                    <select value={installmentMonths} onChange={(e) => setInstallmentMonths(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white font-bold">
                      {[3, 6, 9, 12, 18, 24].map((m) => <option key={m} value={m}>{m} شهور</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">{t('نسبة الفائدة / المرابحة (%)', 'Interest / Markup %')}</label>
                    <input type="number" min="0" value={installmentInterest} onChange={(e) => setInstallmentInterest(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white font-bold" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Exact 9-Row Cash Cloud Totals Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-2.5 text-xs">
          <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-2">{t('ملخص الفاتورة', 'Invoice Summary')}</h3>
          <div className="flex justify-between"><span>{t('المجموع:', 'Subtotal:')}</span><b>{formatMoney(subtotal)}</b></div>
          <div className="flex justify-between text-rose-600"><span>{t('الخصم (-):', 'Discount (-):')}</span><b>-{formatMoney(orderDiscount)}</b></div>
          <div className="flex justify-between"><span>{t('خدمة مضافة (+):', 'Extra Service (+):')}</span><b>{formatMoney(extraService)}</b></div>
          <div className="flex justify-between"><span>{t(`ضريبة (+ ${vatRate}%):`, `VAT (+ ${vatRate}%):`)}</span><b>{formatMoney(vatAmount)}</b></div>
          <div className="flex justify-between"><span>{t('شحن وتوصيل (+):', 'Shipping (+):')}</span><b>{formatMoney(shipping)}</b></div>
          <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-black text-slate-900">
            <span>{t('الإجمالي النهائي:', 'Grand Total:')}</span>
            <span className="text-blue-600">{formatMoney(grandTotal)}</span>
          </div>
          <div className="flex justify-between text-emerald-700 font-bold"><span>{t('مدفوعات المبيعات:', 'Total Paid:')}</span><span>{formatMoney(actualPaid)}</span></div>
          <div className="flex justify-between text-rose-600 font-black"><span>{t('المتبقي:', 'Remaining Due:')}</span><span>{formatMoney(remainingDue)}</span></div>

          <div className="grid grid-cols-2 gap-2.5 pt-4">
            <button type="button" onClick={() => handleSubmit(false)} className="py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
              <Save className="w-4 h-4" />
              {t('حفظ الفاتورة', 'Save Invoice')}
            </button>
            <button type="button" onClick={() => handleSubmit(true)} className="py-3 rounded-xl gradient-brand-rtl text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 cursor-pointer">
              <Printer className="w-4 h-4" />
              {t('حفظ وطباعة', 'Save & Print')}
            </button>
          </div>
        </div>
      </div>

      <InvoiceReceiptModal invoice={receiptInvoice} onClose={() => setReceiptInvoice(null)} />
    </div>
  );
}
