import React, { useState, useMemo } from 'react';
import {
  FilePlus2,
  Search,
  Trash2,
  Printer,
  Save,
  CalendarClock,
  Truck,
  CreditCard,
  MapPin,
  User,
  UserPlus,
  Plus,
  Minus,
  Paperclip,
  Info,
  Repeat,
  ChevronDown,
  ChevronUp,
  Percent,
  Receipt,
  CheckCircle2,
  X,
  ShoppingCart,
  FileText,
  ScanBarcode,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal } from '../components/InvoiceReceiptModal';

export function CreateInvoicePage({ onSelectTab }) {
  const {
    products,
    contacts,
    staffMembers,
    settings,
    createInvoice,
    saveContact,
    saveProduct,
    saveInstallmentPlan,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const customers = useMemo(() => contacts.filter((c) => c.type === 'customer'), [contacts]);
  const branches = useMemo(() => {
    if (Array.isArray(settings?.branches) && settings.branches.length > 0) {
      return settings.branches.map((b) => (typeof b === 'string' ? b : b.name || 'الفرع الرئيسي (BL0001)'));
    }
    return [settings?.branchName || 'الفرع الرئيسي (BL0001)'];
  }, [settings]);

  const nowLocal = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };

  // --- Card 1: Header & Customer Metadata (Exact Cash Cloud /sells/create) ---
  const [branchName, setBranchName] = useState(branches[0] || 'الفرع الرئيسي (BL0001)');
  const [customerId, setCustomerId] = useState('walk-in');
  const [payTermNumber, setPayTermNumber] = useState('');
  const [payTermType, setPayTermType] = useState('days'); // 'days' | 'months'
  const [saleDateTime, setSaleDateTime] = useState(nowLocal);
  const [status, setStatus] = useState('final'); // 'final' | 'draft' | 'quotation' | 'proforma'
  const [invoiceScheme, setInvoiceScheme] = useState('default');
  const [invoiceNoManual, setInvoiceNoManual] = useState('');
  const [priceGroup, setPriceGroup] = useState('default');
  const [commissionAgent, setCommissionAgent] = useState('');
  const [invoiceLayout, setInvoiceLayout] = useState('Slim Thermal 80mm');
  const [attachDocName, setAttachDocName] = useState('');

  // Recurring / Subscription Invoice
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurInterval, setRecurInterval] = useState(1);
  const [recurIntervalType, setRecurIntervalType] = useState('months');
  const [recurRepetitions, setRecurRepetitions] = useState('');

  // --- Card 2: Product Search & Line Items ---
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);

  // --- Card 3: Order Discount, Order Tax, Sell & Staff Notes ---
  const [discountType, setDiscountType] = useState('percentage'); // 'percentage' | 'fixed'
  const [discountVal, setDiscountVal] = useState(0);
  const [orderTaxRate, setOrderTaxRate] = useState(Number(settings?.vatRate || 0));
  const [sellNote, setSellNote] = useState('');
  const [staffNote, setStaffNote] = useState('');

  // --- Card 4: Shipping Details & Additional Expenses ---
  const [shippingDetails, setShippingDetails] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCharges, setShippingCharges] = useState(0);
  const [shippingStatus, setShippingStatus] = useState('');
  const [deliveredTo, setDeliveredTo] = useState('');
  const [shippingDocName, setShippingDocName] = useState('');
  const [showAdditionalExpenses, setShowAdditionalExpenses] = useState(false);
  const [additionalExpenses, setAdditionalExpenses] = useState([
    { name: '', amount: 0 },
    { name: '', amount: 0 },
    { name: '', amount: 0 },
    { name: '', amount: 0 },
  ]);

  // --- Card 5: Add Payment & Installments ---
  const [paidAmount, setPaidAmount] = useState('');
  const [paidOn, setPaidOn] = useState(nowLocal);
  const [paymentMethod, setPaymentMethod] = useState('نقدي');
  const [paymentAccount, setPaymentAccount] = useState('الخزينة الرئيسية (الكاش)');
  const [paymentNote, setPaymentNote] = useState('');
  // Conditional payment fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardType, setCardType] = useState('Visa');
  const [chequeNumber, setChequeNumber] = useState('');
  const [bankRefNumber, setBankRefNumber] = useState('');
  // Optional Installment Conversion
  const [enableInstallment, setEnableInstallment] = useState(false);
  const [installmentMonths, setInstallmentMonths] = useState(6);
  const [installmentInterest, setInstallmentInterest] = useState(10);

  // --- Quick Add Modals (Customer & Product) ---
  const [showQuickCustomer, setShowQuickCustomer] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcAddress, setQcAddress] = useState('');
  const [qcTaxNo, setQcTaxNo] = useState('');

  const [showQuickProduct, setShowQuickProduct] = useState(false);
  const [qpName, setQpName] = useState('');
  const [qpSku, setQpSku] = useState('');
  const [qpPrice, setQpPrice] = useState('');
  const [qpCost, setQpCost] = useState('');
  const [qpStock, setQpStock] = useState('10');

  const [receiptInvoice, setReceiptInvoice] = useState(null);
  const [saving, setSaving] = useState(false);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId) || null,
    [customers, customerId]
  );

  // Price group multiplier helper
  const getPriceForGroup = (basePrice) => {
    const p = Number(basePrice || 0);
    if (priceGroup === 'wholesale') return Math.round(p * 0.9 * 100) / 100;
    if (priceGroup === 'vip') return Math.round(p * 0.95 * 100) / 100;
    if (priceGroup === 'distributor') return Math.round(p * 0.85 * 100) / 100;
    return p;
  };

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    const q = search.trim().toLowerCase();
    return products
      .filter(
        (p) =>
          (p.name || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.barcode || '').toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [search, products]);

  const addProductRow = (prod) => {
    const unitPrice = getPriceForGroup(prod.salePrice);
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === prod.id);
      if (idx !== -1) {
        return prev.map((item, i) => (i === idx ? { ...item, qty: Number(item.qty) + 1 } : item));
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          sku: prod.sku || '',
          unit: prod.unit || 'قطعة',
          warehouse: prod.warehouse || 'المخزن الرئيسي',
          availableStock: Number(prod.stock ?? 0),
          qty: 1,
          price: unitPrice,
          lineDiscount: 0,
          lineDiscountType: 'fixed', // 'fixed' | 'percentage'
          lineTaxRate: 0,
          lineNote: '',
        },
      ];
    });
    setSearch('');
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && search.trim()) {
      e.preventDefault();
      const exact = products.find(
        (p) =>
          (p.sku || '').toLowerCase() === search.trim().toLowerCase() ||
          (p.barcode || '').toLowerCase() === search.trim().toLowerCase()
      );
      if (exact) {
        addProductRow(exact);
      } else if (searchResults.length > 0) {
        addProductRow(searchResults[0]);
      }
    }
  };

  const updateRow = (idx, patch) => {
    setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const calcRow = (row) => {
    const qty = Math.max(0, Number(row.qty || 0));
    const unitPrice = Math.max(0, Number(row.price || 0));
    const rawLine = qty * unitPrice;
    const disc =
      row.lineDiscountType === 'percentage'
        ? (rawLine * Math.min(100, Math.max(0, Number(row.lineDiscount || 0)))) / 100
        : Math.min(rawLine, Math.max(0, Number(row.lineDiscount || 0)));
    const netBeforeTax = Math.max(0, rawLine - disc);
    const taxAmt = (netBeforeTax * Math.max(0, Number(row.lineTaxRate || 0))) / 100;
    const incTaxUnit = qty > 0 ? (netBeforeTax + taxAmt) / qty : unitPrice;
    const subtotal = Math.round((netBeforeTax + taxAmt) * 100) / 100;
    return { disc, taxAmt, incTaxUnit: Math.round(incTaxUnit * 100) / 100, subtotal };
  };

  // Totals Calculations
  const totalQty = items.reduce((s, r) => s + Number(r.qty || 0), 0);
  const itemsSubtotal = Math.round(items.reduce((s, r) => s + calcRow(r).subtotal, 0) * 100) / 100;

  const orderDiscountAmount =
    discountType === 'percentage'
      ? Math.round(((itemsSubtotal * Math.min(100, Math.max(0, Number(discountVal || 0)))) / 100) * 100) / 100
      : Math.min(itemsSubtotal, Math.max(0, Number(discountVal || 0)));

  const taxableAmount = Math.max(0, itemsSubtotal - orderDiscountAmount);
  const orderTaxAmount = Math.round(((taxableAmount * Math.max(0, Number(orderTaxRate || 0))) / 100) * 100) / 100;
  const additionalExpensesTotal = additionalExpenses.reduce(
    (s, ex) => s + Math.max(0, Number(ex.amount || 0)),
    0
  );
  const shippingNum = Math.max(0, Number(shippingCharges || 0));

  const totalPayable =
    Math.round((taxableAmount + orderTaxAmount + shippingNum + additionalExpensesTotal) * 100) / 100;

  const isCreditOnly = paymentMethod === 'آجل' || status === 'draft' || status === 'quotation' || status === 'proforma';
  const effectivePaid = isCreditOnly
    ? 0
    : paidAmount === ''
    ? enableInstallment
      ? Math.round(totalPayable * 0.2)
      : totalPayable
    : Math.max(0, Number(paidAmount || 0));

  const changeReturn = Math.max(0, Math.round((effectivePaid - totalPayable) * 100) / 100);
  const balanceDue = Math.max(0, Math.round((totalPayable - effectivePaid) * 100) / 100);

  // Quick Add Customer Handler
  const handleQuickAddCustomer = async (e) => {
    e.preventDefault();
    if (!qcName.trim()) {
      showToast(t('يرجى إدخال اسم العميل', 'Please enter customer name'), 'info');
      return;
    }
    const created = await saveContact({
      type: 'customer',
      name: qcName.trim(),
      phone: qcPhone.trim(),
      address: qcAddress.trim(),
      taxNumber: qcTaxNo.trim(),
      balance: 0,
    });
    if (created?.id) setCustomerId(created.id);
    if (qcAddress.trim()) setShippingAddress(qcAddress.trim());
    setQcName('');
    setQcPhone('');
    setQcAddress('');
    setQcTaxNo('');
    setShowQuickCustomer(false);
  };

  // Quick Add Product Handler
  const handleQuickAddProduct = async (e) => {
    e.preventDefault();
    if (!qpName.trim() || !qpPrice) {
      showToast(t('يرجى إدخال اسم المنتج وسعر البيع', 'Please enter product name and price'), 'info');
      return;
    }
    const created = await saveProduct({
      name: qpName.trim(),
      sku: qpSku.trim() || `SKU-${Date.now().toString().slice(-5)}`,
      salePrice: Number(qpPrice || 0),
      costPrice: Number(qpCost || 0),
      stock: Number(qpStock || 10),
      category: 'عام',
      unit: 'قطعة',
      warehouse: 'المخزن الرئيسي',
    });
    if (created) {
      addProductRow(created);
    }
    setQpName('');
    setQpSku('');
    setQpPrice('');
    setQpCost('');
    setQpStock('10');
    setShowQuickProduct(false);
  };

  // Submit Invoice
  const handleSubmit = async (mode = 'save') => {
    // mode: 'save' | 'save_print' | 'draft'
    if (items.length === 0) {
      showToast(t('يرجى إضافة منتج واحد على الأقل إلى جدول الفاتورة', 'Please add at least one product'), 'info');
      return;
    }
    setSaving(true);
    try {
      const finalStatusChoice = mode === 'draft' ? 'draft' : status;
      const customerName = selectedCustomer ? selectedCustomer.name : t('عميل نقدي', 'Walk-In Customer');
      const paidFinal =
        finalStatusChoice === 'draft' || finalStatusChoice === 'quotation' || finalStatusChoice === 'proforma'
          ? 0
          : Math.min(totalPayable, effectivePaid);

      const invStatus =
        finalStatusChoice === 'quotation'
          ? 'quotation'
          : finalStatusChoice === 'draft'
          ? 'draft'
          : finalStatusChoice === 'proforma'
          ? 'proforma'
          : totalPayable - paidFinal <= 0.01
          ? 'paid'
          : paidFinal > 0
          ? 'partial'
          : 'unpaid';

      const created = await createInvoice({
        invoiceNumber: invoiceNoManual.trim() || undefined,
        date: saleDateTime.slice(0, 10),
        saleDateTime,
        customerId,
        customerName,
        customerPhone: selectedCustomer?.phone || '',
        branchName,
        invoiceScheme,
        invoiceLayout,
        priceGroup,
        commissionAgent,
        payTerm: payTermNumber ? `${payTermNumber} ${payTermType === 'months' ? 'أشهر' : 'أيام'}` : '',
        attachDocName,
        isRecurring,
        recurInterval: isRecurring ? `${recurInterval} ${recurIntervalType}` : '',
        recurRepetitions: isRecurring ? recurRepetitions : '',
        items: items.map((r) => ({
          productId: r.productId,
          name: r.name,
          sku: r.sku,
          warehouse: r.warehouse,
          qty: Number(r.qty),
          price: Number(r.price),
          lineDiscount: Number(r.lineDiscount || 0),
          lineTaxRate: Number(r.lineTaxRate || 0),
          lineNote: r.lineNote || '',
        })),
        subtotal: itemsSubtotal,
        discount: orderDiscountAmount,
        discountType,
        vatRate: Number(orderTaxRate || 0),
        vatAmount: orderTaxAmount,
        shipping: shippingNum,
        shippingDetails,
        shippingAddress: shippingAddress || selectedCustomer?.address || '',
        shippingStatus,
        deliveredTo,
        shippingDocName,
        additionalExpenses: additionalExpenses.filter((ex) => ex.name.trim() || Number(ex.amount) > 0),
        extraService: additionalExpensesTotal,
        total: totalPayable,
        paidAmount: paidFinal,
        changeReturn,
        paymentMethod: enableInstallment ? 'بالتقسيط' : paymentMethod,
        paymentAccount,
        paidOn,
        paymentDetails:
          paymentMethod === 'بطاقة ائتمان / شبكة'
            ? { cardNumber, cardHolder, cardType }
            : paymentMethod === 'شيك'
            ? { chequeNumber }
            : paymentMethod === 'تحويل بنكي' || paymentMethod.includes('محفظة')
            ? { bankRefNumber }
            : {},
        paymentNote,
        sellNote,
        staffNote,
        status: invStatus,
      });

      // Optional auto-installment plan creation
      if (enableInstallment && balanceDue > 0 && finalStatusChoice === 'final') {
        const financed = Math.round(balanceDue * (1 + Number(installmentInterest || 0) / 100));
        const months = Math.max(1, Number(installmentMonths) || 6);
        const monthlyAmount = Math.round((financed / months) * 100) / 100;
        const schedule = Array.from({ length: months }).map((_, idx) => {
          const d = new Date(saleDateTime.slice(0, 10));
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
          customerPhone: selectedCustomer?.phone || '01124158545',
          invoiceNumber: created.invoiceNumber,
          description: `تقسيط فاتورة ${created.invoiceNumber}`,
          totalAmount: totalPayable,
          downPayment: paidFinal,
          interestPct: Number(installmentInterest || 0),
          financedAmount: financed,
          months,
          monthlyAmount,
          startDate: saleDateTime.slice(0, 10),
          schedule,
        });
      }

      // Reset form
      setItems([]);
      setInvoiceNoManual('');
      setDiscountVal(0);
      setShippingCharges(0);
      setShippingDetails('');
      setDeliveredTo('');
      setAdditionalExpenses([
        { name: '', amount: 0 },
        { name: '', amount: 0 },
        { name: '', amount: 0 },
        { name: '', amount: 0 },
      ]);
      setPaidAmount('');
      setPaymentNote('');
      setSellNote('');
      setStaffNote('');
      setEnableInstallment(false);

      if (mode === 'save_print') {
        setReceiptInvoice(created);
      } else {
        onSelectTab('sales');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Top Page Header (Exact Cash Cloud /sells/create Header with Branch Selector) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FilePlus2 className="w-5 h-5" />
            </span>
            {t('إضافة مبيعات', 'Add Sale')}
          </h1>

          {/* Branch Selector right next to title like Cash Cloud */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
            <select
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              className="bg-transparent text-xs font-extrabold text-slate-700 outline-none cursor-pointer"
            >
              {branches.map((b, i) => (
                <option key={i} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectTab('pos')}
            className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {t('نقطة البيع (POS)', 'POS Screen')}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('sales')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600 flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            {t('قائمة المبيعات', 'All Sales')}
          </button>
        </div>
      </div>

      {/* =====================================================================
          CARD 1: Customer, Pay Term, Sale Date, Status, Invoice Scheme, Attach
         ===================================================================== */}
      <div className="bg-white rounded-2xl p-5 border-t-3 border-t-emerald-500 border border-slate-200/80 shadow-xs space-y-4 text-xs">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Customer with + Quick Add */}
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('العميل:*', 'Customer:*')}
            </label>
            <div className="flex">
              <span className="px-2.5 flex items-center justify-center bg-slate-100 border border-e-0 border-slate-200 rounded-s-xl text-slate-500">
                <User className="w-4 h-4" />
              </span>
              <select
                value={customerId}
                onChange={(e) => {
                  const id = e.target.value;
                  setCustomerId(id);
                  const found = customers.find((c) => c.id === id);
                  if (found?.address) setShippingAddress(found.address);
                }}
                className="w-full px-2.5 py-2 border border-slate-200 font-bold text-slate-800 outline-none focus:border-emerald-500"
              >
                <option value="walk-in">{t('عميل نقدي (Walk-In Customer)', 'Walk-In Customer')}</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowQuickCustomer(true)}
                title={t('إضافة عميل جديد سريع', 'Quick Add Customer')}
                className="px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-e-xl flex items-center justify-center cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </div>
            {/* Customer Billing/Shipping Address Preview like Cash Cloud */}
            <div className="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 space-y-0.5">
              <div>
                <span className="font-extrabold text-slate-700">{t('عنوان الفوترة: ', 'Billing Address: ')}</span>
                <span>{selectedCustomer?.address || t('عميل نقدي افتراضي', 'Walk-In Customer')}</span>
              </div>
              {selectedCustomer?.phone && (
                <div>
                  <span className="font-extrabold text-slate-700">{t('الهاتف: ', 'Phone: ')}</span>
                  <span className="font-mono">{selectedCustomer.phone}</span>
                </div>
              )}
              {selectedCustomer && Number(selectedCustomer.balance || 0) !== 0 && (
                <div className="text-emerald-700 font-extrabold">
                  {t('الرصيد الحالي: ', 'Balance: ')} {formatMoney(selectedCustomer.balance)}
                </div>
              )}
            </div>
          </div>

          {/* Pay Term (Number + Days/Months) */}
          <div>
            <label className="flex items-center gap-1 font-extrabold text-slate-700 mb-1.5">
              <span>{t('مدة الدفع:', 'Pay term:')}</span>
              <Info className="w-3.5 h-3.5 text-sky-500" title={t('فترة السماح للدفع الآجل', 'Credit payment term')} />
            </label>
            <div className="flex">
              <input
                type="number"
                min="0"
                value={payTermNumber}
                onChange={(e) => setPayTermNumber(e.target.value)}
                placeholder={t('مدة الدفع', 'Pay term')}
                className="w-1/2 px-2.5 py-2 border border-slate-200 rounded-s-xl outline-none focus:border-emerald-500 font-bold"
              />
              <select
                value={payTermType}
                onChange={(e) => setPayTermType(e.target.value)}
                className="w-1/2 px-2 py-2 border border-s-0 border-slate-200 rounded-e-xl bg-slate-50 font-bold text-slate-700 outline-none"
              >
                <option value="days">{t('أيام', 'Days')}</option>
                <option value="months">{t('أشهر', 'Months')}</option>
              </select>
            </div>
          </div>

          {/* Sale Date & Time */}
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('تاريخ البيع:*', 'Sale Date:*')}
            </label>
            <input
              type="datetime-local"
              value={saleDateTime}
              onChange={(e) => setSaleDateTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs font-bold outline-none focus:border-emerald-500"
            />
          </div>

          {/* Status */}
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('الحالة:*', 'Status:*')}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-800 outline-none focus:border-emerald-500"
            >
              <option value="final">{t('نهائي (فاتورة مبيعات)', 'Final')}</option>
              <option value="draft">{t('مسودة', 'Draft')}</option>
              <option value="quotation">{t('عرض سعر', 'Quotation')}</option>
              <option value="proforma">{t('فاتورة مبدئية (Proforma)', 'Proforma')}</option>
            </select>
          </div>
        </div>

        {/* Row 2: Invoice Scheme, Invoice No, Price Group, Attach Document */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('نظام ترقيم الفاتورة:', 'Invoice Scheme:')}
            </label>
            <select
              value={invoiceScheme}
              onChange={(e) => setInvoiceScheme(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="default">{t('افتراضي (INV-XXXX)', 'Default (INV-XXXX)')}</option>
              <option value="tax">{t('فاتورة ضريبية (TAX-XXXX)', 'Tax Invoice (TAX-XXXX)')}</option>
              <option value="wholesale">{t('مبيعات جملة (WH-XXXX)', 'Wholesale (WH-XXXX)')}</option>
            </select>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('رقم الفاتورة:', 'Invoice No.:')}
            </label>
            <input
              type="text"
              value={invoiceNoManual}
              onChange={(e) => setInvoiceNoManual(e.target.value)}
              placeholder={t('اتركه فارغاً للتوليد التلقائي', 'Keep blank to auto generate')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('مجموعة أسعار البيع:', 'Selling Price Group:')}
            </label>
            <select
              value={priceGroup}
              onChange={(e) => setPriceGroup(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="default">{t('سعر البيع الافتراضي', 'Default Selling Price')}</option>
              <option value="wholesale">{t('سعر الجملة (-10%)', 'Wholesale (-10%)')}</option>
              <option value="vip">{t('عملاء VIP (-5%)', 'VIP (-5%)')}</option>
              <option value="distributor">{t('الموزعين (-15%)', 'Distributor (-15%)')}</option>
            </select>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('إرفاق وثيقة:', 'Attach Document:')}
            </label>
            <label className="w-full px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 flex items-center justify-between gap-2 cursor-pointer">
              <span className="truncate text-slate-600 font-bold">
                {attachDocName || t('اختر ملف (PDF / صورة)...', 'Choose file (PDF / Image)...')}
              </span>
              <Paperclip className="w-4 h-4 text-emerald-600 shrink-0" />
              <input
                type="file"
                className="hidden"
                onChange={(e) => setAttachDocName(e.target.files?.[0]?.name || '')}
              />
            </label>
            <p className="text-[10px] text-slate-400 mt-1">{t('أقصى حجم للملف: 5MB', 'Max File size: 5MB')}</p>
          </div>
        </div>

        {/* Row 3: Commission Agent, Invoice Layout, Recurring Subscription Checkbox */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100 items-end">
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('مندوب المبيعات / وكيل العمولة:', 'Sales Commission Agent:')}
            </label>
            <select
              value={commissionAgent}
              onChange={(e) => setCommissionAgent(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="">{t('— بدون مندوب —', '— None —')}</option>
              {(staffMembers || []).map((st) => (
                <option key={st.id} value={st.name || st.email}>
                  {st.name || st.email}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('تصميم / تخطيط الفاتورة:', 'Invoice Layout:')}
            </label>
            <select
              value={invoiceLayout}
              onChange={(e) => setInvoiceLayout(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="Slim Thermal 80mm">{t('حراري 80mm (افتراضي)', 'Thermal 80mm (Default)')}</option>
              <option value="Slim Thermal 58mm">{t('حراري 58mm', 'Thermal 58mm')}</option>
              <option value="Classic A4 Tax Invoice">{t('فاتورة ضريبية A4', 'Classic A4 Tax Invoice')}</option>
              <option value="ZATCA Phase 2 QR">{t('فاتورة إلكترونية QR', 'ZATCA / E-Invoice QR')}</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pb-1">
            <label className="flex items-center gap-2 font-extrabold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-4 h-4 rounded accent-emerald-600"
              />
              <Repeat className="w-4 h-4 text-emerald-600" />
              <span>{t('اشتراك متكرر (فاتورة دورية)؟', 'Subscribe? (Recurring Invoice)')}</span>
            </label>

            {isRecurring && (
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-bold">{t('كل:', 'Every:')}</span>
                <input
                  type="number"
                  min="1"
                  value={recurInterval}
                  onChange={(e) => setRecurInterval(e.target.value)}
                  className="w-16 px-2 py-1.5 rounded-lg border border-emerald-300 font-bold text-center"
                />
                <select
                  value={recurIntervalType}
                  onChange={(e) => setRecurIntervalType(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-emerald-300 font-bold"
                >
                  <option value="days">{t('أيام', 'Days')}</option>
                  <option value="months">{t('أشهر', 'Months')}</option>
                  <option value="years">{t('سنوات', 'Years')}</option>
                </select>
                <input
                  type="number"
                  min="1"
                  value={recurRepetitions}
                  onChange={(e) => setRecurRepetitions(e.target.value)}
                  placeholder={t('عدد التكرارات', 'Repetitions')}
                  className="w-24 px-2 py-1.5 rounded-lg border border-emerald-300 font-bold"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          CARD 2: Product Search Bar (+ Quick Add) & 10-Column Line-Items Table
         ===================================================================== */}
      <div className="bg-white rounded-2xl p-5 border-t-3 border-t-blue-500 border border-slate-200/80 shadow-xs space-y-4">
        {/* Centered Search Bar with Barcode Icon & + Quick Add Product */}
        <div className="max-w-2xl mx-auto">
          <div className="relative flex">
            <span className="px-3.5 flex items-center justify-center bg-slate-100 border border-e-0 border-slate-300 rounded-s-xl text-slate-600">
              <ScanBarcode className="w-4 h-4 text-blue-600" />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder={t(
                'أدخل اسم المنتج / SKU / مسح الباركود ثم اضغط Enter...',
                'Enter Product name / SKU / Scan bar code...'
              )}
              className="w-full px-3.5 py-2.5 border border-slate-300 bg-white focus:border-blue-500 text-xs font-bold outline-none"
            />
            <button
              type="button"
              onClick={() => setShowQuickProduct(true)}
              title={t('إضافة منتج جديد سريع', 'Quick Add Product')}
              className="px-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-e-xl flex items-center gap-1 text-xs font-extrabold cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t('منتج جديد', 'New')}</span>
            </button>

            {searchResults.length > 0 && (
              <div className="absolute top-11 inset-x-0 bg-white rounded-2xl border border-slate-200 shadow-2xl z-30 divide-y divide-slate-100 overflow-hidden">
                {searchResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addProductRow(p)}
                    className="w-full px-4 py-2.5 text-start hover:bg-blue-50 flex items-center justify-between text-xs cursor-pointer"
                  >
                    <div>
                      <span className="font-extrabold text-slate-800">{p.name}</span>
                      <span className="text-slate-400 font-mono ms-2">({p.sku || 'SKU'})</span>
                      <span className="ms-2 px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                        {t('المتاح:', 'Stock:')} {p.stock ?? 0}
                      </span>
                    </div>
                    <span className="font-black text-blue-600">{formatMoney(getPriceForGroup(p.salePrice))}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick-add pills for existing products */}
          {products.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5 mt-2.5">
              {products.slice(0, 7).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addProductRow(p)}
                  className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-[11px] font-bold text-slate-700 cursor-pointer transition"
                >
                  + {p.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Exact Cash Cloud 10-Column Sales Line-Items Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="px-2.5 py-3 text-center w-9">#</th>
                <th className="px-2.5 py-3 text-start min-w-[200px]">{t('المنتج', 'Product')}</th>
                <th className="px-2.5 py-3 text-start min-w-[110px]">{t('المخزن', 'Warehouse')}</th>
                <th className="px-2.5 py-3 text-center min-w-[120px]">{t('الكمية', 'Quantity')}</th>
                <th className="px-2.5 py-3 text-center min-w-[100px]">{t('سعر الوحدة', 'Unit Price')}</th>
                <th className="px-2.5 py-3 text-center min-w-[115px]">{t('الخصم', 'Discount')}</th>
                <th className="px-2.5 py-3 text-center min-w-[95px]">{t('الضريبة', 'Tax')}</th>
                <th className="px-2.5 py-3 text-end min-w-[110px]">{t('السعر شامل الضريبة', 'Price inc. tax')}</th>
                <th className="px-2.5 py-3 text-end min-w-[110px]">{t('المجموع', 'Subtotal')}</th>
                <th className="px-2.5 py-3 text-center w-10">
                  <Trash2 className="w-3.5 h-3.5 mx-auto text-slate-400" />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-10 text-center text-slate-400 font-bold">
                    {t(
                      'لا توجد أصناف بعد — ابحث بالاسم أو الباركود أعلاه أو اضغط (+ منتج جديد) لإضافة صنف للفاتورة',
                      'No items yet — search by name or barcode above or click (+ New) to add a product'
                    )}
                  </td>
                </tr>
              ) : (
                items.map((row, idx) => {
                  const computed = calcRow(row);
                  return (
                    <tr key={`${row.productId}-${idx}`} className="hover:bg-slate-50/70 align-top">
                      <td className="px-2.5 py-3 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-2.5 py-2.5 space-y-1">
                        <div className="font-extrabold text-slate-900">
                          {row.name}{' '}
                          {row.sku && <span className="text-[10px] text-slate-400 font-mono">({row.sku})</span>}
                        </div>
                        <input
                          type="text"
                          value={row.lineNote}
                          onChange={(e) => updateRow(idx, { lineNote: e.target.value })}
                          placeholder={t('إضافة وصف / سيريال / IMEI...', 'Add description / IMEI / Serial...')}
                          className="w-full px-2 py-1 rounded-lg border border-slate-200 text-[11px] text-slate-600 bg-slate-50 focus:bg-white outline-none"
                        />
                      </td>
                      <td className="px-2.5 py-3 text-slate-600 font-bold">{row.warehouse}</td>
                      <td className="px-2.5 py-2.5">
                        <div className="flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => updateRow(idx, { qty: Math.max(1, Number(row.qty) - 1) })}
                            className="p-1.5 border border-slate-200 rounded-s-lg bg-slate-50 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            min="1"
                            step="any"
                            value={row.qty}
                            onChange={(e) => updateRow(idx, { qty: Math.max(0.1, Number(e.target.value)) })}
                            className="w-14 py-1 border-y border-slate-200 text-center font-extrabold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => updateRow(idx, { qty: Number(row.qty) + 1 })}
                            className="p-1.5 border border-slate-200 rounded-e-lg bg-slate-50 hover:bg-emerald-50 hover:text-emerald-600 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="text-[10px] text-center text-slate-400 mt-1">
                          {row.unit} • {t('متاح:', 'Avail:')} {row.availableStock}
                        </div>
                      </td>
                      <td className="px-2.5 py-2.5 text-center">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={row.price}
                          onChange={(e) => updateRow(idx, { price: Number(e.target.value) })}
                          className="w-24 px-2 py-1.5 rounded-lg border border-slate-200 text-center font-extrabold outline-none focus:border-blue-500"
                        />
                      </td>
                      <td className="px-2.5 py-2.5 text-center">
                        <div className="flex items-center justify-center">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={row.lineDiscount}
                            onChange={(e) => updateRow(idx, { lineDiscount: Number(e.target.value) })}
                            className="w-16 px-1.5 py-1.5 rounded-s-lg border border-slate-200 text-center font-bold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateRow(idx, {
                                lineDiscountType: row.lineDiscountType === 'fixed' ? 'percentage' : 'fixed',
                              })
                            }
                            className="px-2 py-1.5 rounded-e-lg border border-s-0 border-slate-200 bg-slate-100 hover:bg-slate-200 font-black text-[11px] cursor-pointer"
                          >
                            {row.lineDiscountType === 'percentage' ? '%' : t('قيمة', '$')}
                          </button>
                        </div>
                      </td>
                      <td className="px-2.5 py-2.5 text-center">
                        <select
                          value={row.lineTaxRate}
                          onChange={(e) => updateRow(idx, { lineTaxRate: Number(e.target.value) })}
                          className="w-22 px-1.5 py-1.5 rounded-lg border border-slate-200 font-bold text-[11px] outline-none"
                        >
                          <option value={0}>{t('بدون (0%)', 'None (0%)')}</option>
                          <option value={5}>5%</option>
                          <option value={14}>VAT 14%</option>
                          <option value={15}>VAT 15%</option>
                        </select>
                      </td>
                      <td className="px-2.5 py-3 text-end font-bold text-slate-700">
                        {formatMoney(computed.incTaxUnit)}
                      </td>
                      <td className="px-2.5 py-3 text-end font-black text-blue-700">
                        {formatMoney(computed.subtotal)}
                      </td>
                      <td className="px-2.5 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => setItems((p) => p.filter((_, i) => i !== idx))}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer Bar (Exact Cash Cloud: Items Count + Net Total Amount) */}
        <div className="flex flex-wrap items-center justify-end gap-6 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">{t('الأصناف:', 'Items:')}</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-black text-slate-900">
              {items.length} ({t('الكمية:', 'Qty:')} {totalQty})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">{t('المجموع:', 'Total:')}</span>
            <span className="text-base font-black text-blue-700">{formatMoney(itemsSubtotal)}</span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          CARD 3: Discount, Order Tax & Sell Note (Exact Cash Cloud Box 3)
         ===================================================================== */}
      <div className="bg-white rounded-2xl p-5 border-t-3 border-t-amber-500 border border-slate-200/80 shadow-xs space-y-4 text-xs">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('نوع الخصم:*', 'Discount Type:*')}
            </label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-800 outline-none focus:border-amber-500"
            >
              <option value="percentage">{t('نسبة مئوية (%)', 'Percentage (%)')}</option>
              <option value="fixed">{t('مبلغ ثابت', 'Fixed')}</option>
            </select>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('مقدار الخصم:*', 'Discount Amount:*')}
            </label>
            <div className="flex">
              <span className="px-2.5 flex items-center justify-center bg-slate-100 border border-e-0 border-slate-200 rounded-s-xl text-slate-500">
                <Percent className="w-3.5 h-3.5" />
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={discountVal}
                onChange={(e) => setDiscountVal(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-e-xl font-extrabold outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-100 flex items-center justify-between">
            <span className="font-bold text-rose-700">{t('الخصم (-):', 'Discount (-):')}</span>
            <span className="font-black text-rose-700 text-sm">-{formatMoney(orderDiscountAmount)}</span>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('ضريبة الطلب:*', 'Order Tax:*')}
            </label>
            <div className="flex items-center gap-2">
              <select
                value={orderTaxRate}
                onChange={(e) => setOrderTaxRate(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-800 outline-none focus:border-amber-500"
              >
                <option value={0}>{t('لا يوجد (0%)', 'None (0%)')}</option>
                <option value={5}>{t('ضريبة 5%', 'VAT 5%')}</option>
                <option value={14}>{t('ضريبة القيمة المضافة 14%', 'VAT 14%')}</option>
                <option value={15}>{t('ضريبة القيمة المضافة 15%', 'VAT 15%')}</option>
              </select>
              <span className="px-2.5 py-2 rounded-xl bg-slate-100 font-black text-slate-700 whitespace-nowrap">
                +{formatMoney(orderTaxAmount)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('ملاحظة البيع (تظهر في الفاتورة للعميل):', 'Sell Note:')}
            </label>
            <textarea
              rows={2}
              value={sellNote}
              onChange={(e) => setSellNote(e.target.value)}
              placeholder={t('أضف أي ملاحظات للعميل أو شروط الضمان والاسترجاع...', 'Add customer note or terms...')}
              className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('ملاحظة الموظفين (داخلية لا تظهر للعميل):', 'Staff Note (Internal):')}
            </label>
            <textarea
              rows={2}
              value={staffNote}
              onChange={(e) => setStaffNote(e.target.value)}
              placeholder={t('ملاحظات داخلية للمحاسب أو المخزن...', 'Internal staff note...')}
              className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      {/* =====================================================================
          CARD 4: Shipping Details & Collapsible Additional Expenses + Total Payable
         ===================================================================== */}
      <div className="bg-white rounded-2xl p-5 border-t-3 border-t-indigo-500 border border-slate-200/80 shadow-xs space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
            <Truck className="w-4 h-4 text-indigo-600" />
            {t('تفاصيل الشحن والتوصيل والمصاريف الإضافية', 'Shipping Details & Additional Expenses')}
          </h3>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('تفاصيل الشحن:', 'Shipping Details:')}
            </label>
            <textarea
              rows={2}
              value={shippingDetails}
              onChange={(e) => setShippingDetails(e.target.value)}
              placeholder={t('شركة الشحن / رقم البوليصة...', 'Shipping details...')}
              className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('عنوان الشحن:', 'Shipping Address:')}
            </label>
            <textarea
              rows={2}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder={t('العنوان التفصيلي للتوصيل...', 'Shipping address...')}
              className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('مصاريف الشحن (+):', 'Shipping Charges (+):')}
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={shippingCharges}
              onChange={(e) => setShippingCharges(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-extrabold outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('حالة الشحن:', 'Shipping Status:')}
            </label>
            <select
              value={shippingStatus}
              onChange={(e) => setShippingStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 outline-none focus:border-indigo-500"
            >
              <option value="">{t('— يرجى الاختيار —', '— Please Select —')}</option>
              <option value="ordered">{t('تم الطلب (Ordered)', 'Ordered')}</option>
              <option value="packed">{t('مغلفة (Packed)', 'Packed')}</option>
              <option value="shipped">{t('تم الشحن (Shipped)', 'Shipped')}</option>
              <option value="delivered">{t('تم التوصيل (Delivered)', 'Delivered')}</option>
              <option value="cancelled">{t('ملغاة (Cancelled)', 'Cancelled')}</option>
            </select>
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('تم التوصيل إلى:', 'Delivered To:')}
            </label>
            <input
              type="text"
              value={deliveredTo}
              onChange={(e) => setDeliveredTo(e.target.value)}
              placeholder={t('اسم المستلم...', 'Recipient name...')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('مستندات الشحن:', 'Shipping Documents:')}
            </label>
            <label className="w-full px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 flex items-center justify-between gap-2 cursor-pointer">
              <span className="truncate text-slate-600 font-bold">
                {shippingDocName || t('إرفاق بوليصة الشحن...', 'Attach shipping doc...')}
              </span>
              <Paperclip className="w-4 h-4 text-indigo-600 shrink-0" />
              <input
                type="file"
                className="hidden"
                onChange={(e) => setShippingDocName(e.target.files?.[0]?.name || '')}
              />
            </label>
          </div>
        </div>

        {/* Collapsible "+ إضافة مصاريف إضافية" (Exact Cash Cloud 4-row Additional Expenses) */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowAdditionalExpenses((v) => !v)}
            className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('إضافة مصاريف إضافية', 'Add additional expenses')}</span>
            {showAdditionalExpenses ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {/* Total Payable Badge */}
          <div className="px-5 py-2.5 rounded-2xl bg-slate-900 text-white flex items-center gap-3 shadow-sm">
            <span className="text-slate-300 font-bold">{t('إجمالي المبلغ المستحق للدفع:', 'Total Payable:')}</span>
            <span className="text-lg font-black text-emerald-400">{formatMoney(totalPayable)}</span>
          </div>
        </div>

        {showAdditionalExpenses && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="grid grid-cols-12 gap-3 font-extrabold text-slate-600">
              <div className="col-span-7">{t('اسم المصروف الإضافي', 'Additional expense name')}</div>
              <div className="col-span-5">{t('القيمة', 'Amount')}</div>
            </div>
            {additionalExpenses.map((ex, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-3">
                <input
                  type="text"
                  value={ex.name}
                  onChange={(e) =>
                    setAdditionalExpenses((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                    )
                  }
                  placeholder={t(`مصروف إضافي ${idx + 1} (مثلاً: تركيب / تغليف)...`, `Additional expense ${idx + 1}...`)}
                  className="col-span-7 px-3 py-1.5 rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={ex.amount}
                  onChange={(e) =>
                    setAdditionalExpenses((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, amount: Number(e.target.value) } : row))
                    )
                  }
                  className="col-span-5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-extrabold outline-none focus:border-indigo-500"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =====================================================================
          CARD 5: Add Payment (إضافة قسط / دفعة) — Exact Cash Cloud Box 5
         ===================================================================== */}
      {status === 'final' && (
        <div className="bg-white rounded-2xl p-5 border-t-3 border-t-emerald-600 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              {t('إضافة قسط / دفعة', 'Add Payment')}
            </h3>
            <div className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-extrabold">
              {t('الرصيد المقدم (سلفة): ', 'Advance Balance: ')} {formatMoney(0)}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-extrabold text-slate-700">{t('المبلغ:*', 'Amount:*')}</label>
                <button
                  type="button"
                  onClick={() => setPaidAmount(String(totalPayable))}
                  className="text-[11px] font-extrabold text-emerald-600 hover:underline cursor-pointer"
                >
                  {t('دفع الكامل', 'Full Amount')}
                </button>
              </div>
              <input
                type="number"
                min="0"
                step="any"
                disabled={paymentMethod === 'آجل'}
                value={paymentMethod === 'آجل' ? '0' : paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder={String(totalPayable)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-emerald-700 outline-none focus:border-emerald-500 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 mb-1.5">
                {t('تاريخ الدفع:*', 'Paid on:*')}
              </label>
              <input
                type="datetime-local"
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 mb-1.5">
                {t('طريقة الدفع:*', 'Payment Method:*')}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-800 outline-none focus:border-emerald-500"
              >
                <option value="نقدي">{t('نقدي (Cash)', 'Cash')}</option>
                <option value="بطاقة ائتمان / شبكة">{t('بطاقة ائتمان / شبكة (Card)', 'Card')}</option>
                <option value="شيك">{t('شيك (Cheque)', 'Cheque')}</option>
                <option value="تحويل بنكي">{t('تحويل بنكي (Bank Transfer)', 'Bank Transfer')}</option>
                <option value="محفظة إلكترونية (01124158545)">
                  {t('محفظة إلكترونية / إنستاباي (01124158545)', 'Wallet / InstaPay (01124158545)')}
                </option>
                <option value="آجل">{t('آجل (بدون دفعة حالياً)', 'Credit (Unpaid)')}</option>
              </select>
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 mb-1.5">
                {t('حساب الدفع:', 'Payment Account:')}
              </label>
              <select
                value={paymentAccount}
                onChange={(e) => setPaymentAccount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-800 outline-none focus:border-emerald-500"
              >
                <option value="الخزينة الرئيسية (الكاش)">{t('الخزينة الرئيسية (الكاش)', 'Main Cash Drawer')}</option>
                <option value="الحساب البنكي الرئيسي">{t('الحساب البنكي الرئيسي', 'Main Bank Account')}</option>
                <option value="محفظة فودافون كاش / إنستاباي">{t('محفظة فودافون كاش / إنستاباي', 'Mobile Wallet / InstaPay')}</option>
              </select>
            </div>
          </div>

          {/* Dynamic Payment Method Sub-Fields (Card / Cheque / Bank) */}
          {paymentMethod === 'بطاقة ائتمان / شبكة' && (
            <div className="grid sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <input
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder={t('رقم البطاقة (آخر 4 أرقام)', 'Card Number')}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono"
              />
              <input
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                placeholder={t('اسم حامل البطاقة', 'Card Holder Name')}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
              />
              <select
                value={cardType}
                onChange={(e) => setCardType(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-bold"
              >
                <option value="Visa">Visa</option>
                <option value="Mastercard">Mastercard</option>
                <option value="Meeza / Mada">Meeza / Mada</option>
              </select>
            </div>
          )}

          {paymentMethod === 'شيك' && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <input
                value={chequeNumber}
                onChange={(e) => setChequeNumber(e.target.value)}
                placeholder={t('رقم الشيك...', 'Cheque No....')}
                className="w-full sm:w-72 px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono"
              />
            </div>
          )}

          {(paymentMethod === 'تحويل بنكي' || paymentMethod.includes('محفظة')) && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <input
                value={bankRefNumber}
                onChange={(e) => setBankRefNumber(e.target.value)}
                placeholder={t('رقم المرجع / رقم التحويل البنكي أو المحفظة...', 'Transaction / Reference No....')}
                className="w-full sm:w-96 px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono"
              />
            </div>
          )}

          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">
              {t('ملاحظة الدفع:', 'Payment Note:')}
            </label>
            <textarea
              rows={2}
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              placeholder={t('ملاحظة إضافية على الدفعة...', 'Payment note...')}
              className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-emerald-500"
            />
          </div>

          {/* Optional Auto-Installments Conversion */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
            <label className="flex items-center gap-2 font-black text-indigo-900 cursor-pointer">
              <input
                type="checkbox"
                checked={enableInstallment}
                onChange={(e) => setEnableInstallment(e.target.checked)}
                className="w-4 h-4 rounded accent-indigo-600"
              />
              <CalendarClock className="w-4 h-4 text-indigo-600" />
              <span>
                {t(
                  'جدولة المبلغ المتبقي كخطة تقسيط شهرية تلقائياً في قسم الأقساط',
                  'Auto-create monthly Installment Plan for remaining balance'
                )}
              </span>
            </label>
            {enableInstallment && (
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    {t('عدد الأقساط (شهور)', 'Number of Months')}
                  </label>
                  <select
                    value={installmentMonths}
                    onChange={(e) => setInstallmentMonths(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white font-bold"
                  >
                    {[3, 6, 9, 12, 18, 24].map((m) => (
                      <option key={m} value={m}>
                        {m} {t('شهور', 'Months')}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    {t('نسبة الفائدة / المرابحة (%)', 'Interest / Markup %')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={installmentInterest}
                    onChange={(e) => setInstallmentInterest(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white font-bold"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Change Return & Balance Due Summary Bar (Exact Cash Cloud Bottom Strip) */}
          <div className="flex flex-wrap items-center justify-end gap-6 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-500">{t('الباقي للعميل:', 'Change Return:')}</span>
              <span className="font-black text-emerald-700 text-sm">{formatMoney(changeReturn)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-500">{t('المبلغ المتبقي (الآجل):', 'Balance Due:')}</span>
              <span className={`font-black text-base ${balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {formatMoney(balanceDue)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          BOTTOM ACTION BUTTONS (Exact Cash Cloud: Save | Save & Print | Draft)
         ===================================================================== */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-center sm:justify-end gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSubmit('draft')}
          className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Receipt className="w-4 h-4" />
          {t('حفظ كمسودة', 'Save as Draft')}
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => handleSubmit('save')}
          className="px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? t('جاري الحفظ...', 'Saving...') : t('حفظ', 'Save')}
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => handleSubmit('save_print')}
          className="px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Printer className="w-4 h-4" />
          {t('حفظ وطباعة', 'Save and Print')}
        </button>
      </div>

      {/* =====================================================================
          QUICK ADD CUSTOMER MODAL
         ===================================================================== */}
      {showQuickCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleQuickAddCustomer}
            className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-600" />
                {t('إضافة عميل جديد سريع', 'Quick Add Customer')}
              </h3>
              <button type="button" onClick={() => setShowQuickCustomer(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('اسم العميل *', 'Customer Name *')}</label>
                <input required value={qcName} onChange={(e) => setQcName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('رقم الهاتف / واتساب', 'Phone / WhatsApp')}</label>
                <input value={qcPhone} onChange={(e) => setQcPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('العنوان', 'Address')}</label>
                <input value={qcAddress} onChange={(e) => setQcAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الرقم الضريبي (اختياري)', 'Tax Number (Optional)')}</label>
                <input value={qcTaxNo} onChange={(e) => setQcTaxNo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowQuickCustomer(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600 cursor-pointer">
                {t('إلغاء', 'Cancel')}
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center gap-1.5 cursor-pointer">
                <CheckCircle2 className="w-4 h-4" />
                {t('حفظ واختيار العميل', 'Save & Select')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =====================================================================
          QUICK ADD PRODUCT MODAL
         ===================================================================== */}
      {showQuickProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleQuickAddProduct}
            className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" />
                {t('إضافة منتج جديد سريع', 'Quick Add Product')}
              </h3>
              <button type="button" onClick={() => setShowQuickProduct(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('اسم المنتج *', 'Product Name *')}</label>
                <input required value={qpName} onChange={(e) => setQpName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('الباركود / SKU', 'Barcode / SKU')}</label>
                  <input value={qpSku} onChange={(e) => setQpSku(e.target.value)} placeholder={t('تلقائي', 'Auto')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('الكمية الافتتاحية', 'Opening Stock')}</label>
                  <input type="number" min="0" value={qpStock} onChange={(e) => setQpStock(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('سعر البيع *', 'Sale Price *')}</label>
                  <input required type="number" min="0" step="any" value={qpPrice} onChange={(e) => setQpPrice(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-blue-700" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('سعر التكلفة', 'Cost Price')}</label>
                  <input type="number" min="0" step="any" value={qpCost} onChange={(e) => setQpCost(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowQuickProduct(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600 cursor-pointer">
                {t('إلغاء', 'Cancel')}
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-extrabold flex items-center gap-1.5 cursor-pointer">
                <CheckCircle2 className="w-4 h-4" />
                {t('حفظ وإضافة للفاتورة', 'Save & Add to Invoice')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Thermal / A4 Receipt Print Modal */}
      <InvoiceReceiptModal invoice={receiptInvoice} onClose={() => setReceiptInvoice(null)} />
    </div>
  );
}
