import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FilePlus2,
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
  SlidersHorizontal,
  StickyNote,
  DollarSign,
  RotateCcw,
  MessageCircle,
  FileCheck2,
  ChevronsUpDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal } from '../components/InvoiceReceiptModal';
import {
  useBarcodeScanner,
  matchProductByBarcode,
  playScannerBeep,
} from '../hooks/useBarcodeScanner';
import { SHIPPING_STATUSES, normalizeShippingStatus } from '../utils/shippingStatus';

export function CreateInvoicePage({ onSelectTab }) {
  const {
    products,
    contacts,
    staffMembers,
    settings,
    isCompanyAdmin,
    hasPermission,
    createInvoice,
    saveContact,
    saveProduct,
    saveInstallmentPlan,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const canCreditSale = !(Boolean(settings?.toggles?.pos_hide_credit) || (!isCompanyAdmin && hasPermission('pos.hide_credit')));
  const canInstallmentSale = isCompanyAdmin || hasPermission('installments.access') || hasPermission('module.installments');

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

  // --- Dynamic Collapsible Sections State (Open only when needed!) ---
  const [openSections, setOpenSections] = useState({
    extraHeader: false,
    discountTax: false,
    shipping: false,
    additionalExpenses: false,
    notesAttach: false,
    payment: true, // Payment open by default for fast checkout, toggleable anytime
    installment: false,
    recurring: false,
  });

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allExpanded = Object.values(openSections).every(Boolean);
  const toggleAllSections = () => {
    const next = !allExpanded;
    setOpenSections({
      extraHeader: next,
      discountTax: next,
      shipping: next,
      additionalExpenses: next,
      notesAttach: next,
      payment: next,
      installment: next,
      recurring: next,
    });
  };

  // --- Header & Customer Metadata ---
  const [branchName, setBranchName] = useState(branches[0] || 'الفرع الرئيسي (BL0001)');
  const [customerId, setCustomerId] = useState('walk-in');
  const [payTermNumber, setPayTermNumber] = useState('');
  const [payTermType, setPayTermType] = useState('days');
  const [saleDateTime, setSaleDateTime] = useState(nowLocal);
  const [status, setStatus] = useState('final');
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

  // --- Product Search & Line Items ---
  const [search, setSearch] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const productSearchBoxRef = useRef(null);
  const [items, setItems] = useState([]);

  // --- Discount, Order Tax, Notes ---
  const [discountType, setDiscountType] = useState('percentage');
  const [discountVal, setDiscountVal] = useState(0);
  const [orderTaxRate, setOrderTaxRate] = useState(settings?.taxExempt ? 0 : Number(settings?.vatRate || 0));
  const [sellNote, setSellNote] = useState('');
  const [staffNote, setStaffNote] = useState('');

  // --- Shipping Details & Additional Expenses ---
  const [shippingDetails, setShippingDetails] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCharges, setShippingCharges] = useState(0);
  const [shippingStatus, setShippingStatus] = useState('');
  const [deliveredTo, setDeliveredTo] = useState('');
  const [shippingDocName, setShippingDocName] = useState('');
  const [additionalExpenses, setAdditionalExpenses] = useState([
    { name: '', amount: 0 },
    { name: '', amount: 0 },
    { name: '', amount: 0 },
    { name: '', amount: 0 },
  ]);

  // --- Payment & Installments ---
  const [paidAmount, setPaidAmount] = useState('');
  const [paidOn, setPaidOn] = useState(nowLocal);
  const [paymentMethod, setPaymentMethod] = useState('نقدي');
  const [paymentAccount, setPaymentAccount] = useState('الخزينة الرئيسية (الكاش)');
  const [paymentNote, setPaymentNote] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardType, setCardType] = useState('Visa');
  const [chequeNumber, setChequeNumber] = useState('');
  const [bankRefNumber, setBankRefNumber] = useState('');
  const [enableInstallment, setEnableInstallment] = useState(false);
  const [installmentMonths, setInstallmentMonths] = useState(6);
  const [installmentInterest, setInstallmentInterest] = useState(10);

  // --- Quick Add Modals ---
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
  const [scannerEnabled, setScannerEnabled] = useState(true);
  const [lastScannedCode, setLastScannedCode] = useState('');

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId) || null,
    [customers, customerId]
  );

  const getPriceForGroup = (basePrice) => {
    const p = Number(basePrice || 0);
    if (priceGroup === 'wholesale') return Math.round(p * 0.9 * 100) / 100;
    if (priceGroup === 'vip') return Math.round(p * 0.95 * 100) / 100;
    if (priceGroup === 'distributor') return Math.round(p * 0.85 * 100) / 100;
    return p;
  };

  const normalizeSearchText = (val) =>
    String(val || '')
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim();

  useEffect(() => {
    const handleOutsideClick = (ev) => {
      if (productSearchBoxRef.current && !productSearchBoxRef.current.contains(ev.target)) {
        setShowProductDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = normalizeSearchText(search);
    if (!q) return products;
    return products.filter(
      (p) =>
        normalizeSearchText(p.name).includes(q) ||
        normalizeSearchText(p.sku).includes(q) ||
        normalizeSearchText(p.barcode).includes(q) ||
        normalizeSearchText(p.category).includes(q)
    );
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
          costPrice: Number(prod.costPrice || 0),
          lineDiscount: 0,
          lineDiscountType: 'fixed',
          lineTaxRate: 0,
          lineNote: '',
          showNote: false,
        },
      ];
    });
    setSearch('');
    setShowProductDropdown(false);
    setHighlightedIdx(0);
  };

  // Global USB / Bluetooth Hardware Barcode Scanner for Add Sales
  useBarcodeScanner({
    enabled: scannerEnabled && !showQuickCustomer && !showQuickProduct,
    onScan: (code) => {
      setLastScannedCode(code);
      const found = matchProductByBarcode(products, code);
      if (found) {
        addProductRow(found);
        playScannerBeep(true);
        showToast(t(`تمت إضافة الصنف بالباركود: ${found.name}`, `Scanned: ${found.name}`));
      } else {
        playScannerBeep(false);
        showToast(t(`لم يتم العثور على صنف بالباركود: ${code}`, `No product found for barcode: ${code}`), 'error');
      }
    },
  });

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Escape') {
      setShowProductDropdown(false);
      return;
    }
    if (e.key === 'ArrowDown' && showProductDropdown && searchResults.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % searchResults.length);
      return;
    }
    if (e.key === 'ArrowUp' && showProductDropdown && searchResults.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + searchResults.length) % searchResults.length);
      return;
    }
    if (e.key === 'Enter' && (search.trim() || showProductDropdown)) {
      e.preventDefault();
      const q = search.trim().toLowerCase();
      const exact = q
        ? products.find(
            (p) =>
              (p.sku || '').toLowerCase() === q ||
              (p.barcode || '').toLowerCase() === q
          )
        : null;
      if (exact) addProductRow(exact);
      else if (searchResults.length > 0) addProductRow(searchResults[highlightedIdx] || searchResults[0]);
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

  // Totals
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

  const isNonFinalDoc =
    status === 'draft' || status === 'quotation' || status === 'proforma';
  const effectivePaid = isNonFinalDoc
    ? 0
    : paidAmount === ''
    ? paymentMethod === 'آجل'
      ? 0
      : enableInstallment
      ? Math.round(totalPayable * 0.2)
      : totalPayable
    : Math.max(0, Number(paidAmount || 0));

  const changeReturn = Math.max(0, Math.round((effectivePaid - totalPayable) * 100) / 100);
  const balanceDue = Math.max(0, Math.round((totalPayable - effectivePaid) * 100) / 100);

  const resetForm = () => {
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
    setIsRecurring(false);
    showToast(t('تم تفريغ الفاتورة للبدء من جديد', 'Form cleared'), 'info');
  };

  // Quick Add Customer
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

  // Quick Add Product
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
    if (created) addProductRow(created);
    setQpName('');
    setQpSku('');
    setQpPrice('');
    setQpCost('');
    setQpStock('10');
    setShowQuickProduct(false);
  };

  // Submit Handler (save | save_print | draft | quotation | whatsapp)
  const handleSubmit = async (mode = 'save') => {
    if (items.length === 0) {
      showToast(t('يرجى إضافة منتج واحد على الأقل إلى الفاتورة', 'Please add at least one product'), 'info');
      return;
    }
    setSaving(true);
    try {
      const finalStatusChoice =
        mode === 'draft' ? 'draft' : mode === 'quotation' ? 'quotation' : status;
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
          costPrice: Number(r.costPrice || products.find((p) => p.id === r.productId)?.costPrice || 0),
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
        shippingAddress:
          shippingAddress ||
          (shippingNum > 0 || Boolean(shippingStatus) || Boolean(shippingDetails.trim()) || Boolean(deliveredTo.trim())
            ? selectedCustomer?.address || ''
            : ''),
        shippingStatus:
          normalizeShippingStatus(shippingStatus) ||
          (shippingNum > 0 ||
          Boolean(shippingDetails.trim()) ||
          Boolean(shippingAddress.trim()) ||
          Boolean(deliveredTo.trim()) ||
          Boolean(shippingDocName.trim())
            ? 'تم الطلب'
            : ''),
        deliveredTo,
        shippingDocName,
        additionalExpenses: additionalExpenses.filter((ex) => ex.name.trim() || Number(ex.amount) > 0),
        extraService: additionalExpensesTotal,
        total: totalPayable,
        paidAmount: paidFinal,
        downPaymentMethod: paymentMethod,
        payments:
          paidFinal > 0
            ? [
                {
                  id: `pay-init-${Date.now()}`,
                  date: saleDateTime.slice(0, 10),
                  refNo: invoiceNoManual.trim() || `INIT-${String(Date.now()).slice(-5)}`,
                  amount: paidFinal,
                  method: paymentMethod === 'آجل' ? 'نقدي' : paymentMethod,
                  collectorUid: user?.uid || '',
                  collectorName: user?.displayName || user?.username || settings?.ownerName || 'الكاشير',
                  branch: branchName,
                },
              ]
            : [],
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

      if (enableInstallment && balanceDue > 0 && finalStatusChoice === 'final') {
        const financed = Math.round(balanceDue * (1 + Number(installmentInterest || 0) / 100) * 100) / 100;
        const totalInt = Math.max(0, Math.round((financed - balanceDue) * 100) / 100);
        const months = Math.max(1, Number(installmentMonths) || 6);
        const monthlyAmount = Math.round((financed / months) * 100) / 100;
        const principalPer = Math.round((balanceDue / months) * 100) / 100;
        const interestPer = Math.round((totalInt / months) * 100) / 100;
        const schedule = Array.from({ length: months }).map((_, idx) => {
          const d = new Date(saleDateTime.slice(0, 10));
          d.setMonth(d.getMonth() + idx + 1);
          return {
            no: idx + 1,
            dueDate: d.toISOString().slice(0, 10),
            principal: principalPer,
            interest: interestPer,
            totalAmount: monthlyAmount,
            amount: monthlyAmount,
            paidAmount: 0,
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
          downPaymentMethod: paidFinal > 0 ? paymentMethod : '',
          downPaymentDate: paidFinal > 0 ? saleDateTime.slice(0, 10) : '',
          downPaymentSource: 'invoice_sale',
          branch: branchName,
          interestPct: Number(installmentInterest || 0),
          financedAmount: financed,
          months,
          monthlyAmount,
          startDate: saleDateTime.slice(0, 10),
          schedule,
        });
      }

      if (mode === 'whatsapp') {
        const phoneClean = (selectedCustomer?.phone || '201124158545').replace(/[^0-9]/g, '');
        const msg = encodeURIComponent(
          `فاتورة مبيعات رقم ${created.invoiceNumber}\nالنشاط: ${settings?.businessName || 'ELMGHRABI'}\nالعميل: ${customerName}\nالإجمالي: ${formatMoney(totalPayable)}\nالمدفوع: ${formatMoney(paidFinal)}\nالمتبقي: ${formatMoney(balanceDue)}`
        );
        window.open(`https://wa.me/${phoneClean}?text=${msg}`, '_blank', 'noopener,noreferrer');
      }

      setItems([]);
      setInvoiceNoManual('');
      setDiscountVal(0);
      setShippingCharges(0);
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
      } else if (mode !== 'whatsapp') {
        onSelectTab('sales');
      }
    } finally {
      setSaving(false);
    }
  };

  // Dynamic Section Toggle Pills Config
  const sectionButtons = [
    {
      key: 'discountTax',
      label: t('الخصم والضريبة', 'Discount & Tax'),
      icon: Percent,
      active: orderDiscountAmount > 0 || orderTaxAmount > 0,
      badge:
        orderDiscountAmount > 0 || orderTaxAmount > 0
          ? `${orderDiscountAmount > 0 ? `-${formatMoney(orderDiscountAmount)}` : ''} ${orderTaxAmount > 0 ? `+${formatMoney(orderTaxAmount)}` : ''}`.trim()
          : null,
      color: 'amber',
    },
    {
      key: 'shipping',
      label: t('الشحن والتوصيل', 'Shipping'),
      icon: Truck,
      active: shippingNum > 0 || Boolean(shippingStatus) || Boolean(shippingDetails),
      badge: shippingNum > 0 ? `+${formatMoney(shippingNum)}` : null,
      color: 'indigo',
    },
    {
      key: 'additionalExpenses',
      label: t('مصاريف إضافية', 'Extra Expenses'),
      icon: DollarSign,
      active: additionalExpensesTotal > 0,
      badge: additionalExpensesTotal > 0 ? `+${formatMoney(additionalExpensesTotal)}` : null,
      color: 'purple',
    },
    {
      key: 'notesAttach',
      label: t('الملاحظات والمرفقات', 'Notes & Files'),
      icon: StickyNote,
      active: Boolean(sellNote || staffNote || attachDocName),
      badge: attachDocName ? '📎' : null,
      color: 'slate',
    },
    {
      key: 'payment',
      label: t('إضافة دفعة / التحصيل', 'Add Payment'),
      icon: CreditCard,
      active: effectivePaid > 0,
      badge: formatMoney(effectivePaid),
      color: 'emerald',
    },
    ...(canInstallmentSale
      ? [
          {
            key: 'installment',
            label: t('تقسيط الفاتورة', 'Installments'),
            icon: CalendarClock,
            active: enableInstallment,
            badge: enableInstallment ? `${installmentMonths} ${t('شهور', 'mo')}` : null,
            color: 'blue',
          },
        ]
      : []),
    {
      key: 'recurring',
      label: t('اشتراك متكرر', 'Recurring'),
      icon: Repeat,
      active: isRecurring,
      badge: isRecurring ? `${recurInterval}` : null,
      color: 'teal',
    },
  ];

  return (
    <div className="space-y-4 pb-10">
      {/* =====================================================================
          TOP HEADER BAR (Exact Cash Cloud Title + Location + Quick Nav)
         ===================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FilePlus2 className="w-5 h-5" />
            </span>
            {t('إضافة مبيعات', 'Add Sale')}
          </h1>

          {/* Location Selector */}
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleAllSections}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronsUpDown className="w-3.5 h-3.5" />
            {allExpanded ? t('طي كل الأقسام', 'Collapse All') : t('فتح كل الأقسام', 'Expand All')}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('pos')}
            className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {t('نقطة البيع (POS)', 'POS')}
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
          1. COMPACT INVOICE HEADER (Primary Fields Always Visible + Dynamic Extra Options)
         ===================================================================== */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border-t-3 border-t-emerald-500 border border-slate-200/80 shadow-xs space-y-3 text-xs">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Customer + Quick Add */}
          <div>
            <label className="block font-extrabold text-slate-700 mb-1">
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
                <option value="walk-in">{t('عميل نقدي (Walk-In)', 'Walk-In Customer')}</option>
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
            {selectedCustomer && (
              <div className="mt-1 text-[11px] text-slate-500 flex flex-wrap gap-2">
                {selectedCustomer.phone && <span className="font-mono">📞 {selectedCustomer.phone}</span>}
                {selectedCustomer.address && <span>📍 {selectedCustomer.address}</span>}
              </div>
            )}
          </div>

          {/* Sale Date & Time */}
          <div>
            <label className="block font-extrabold text-slate-700 mb-1">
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
            <label className="block font-extrabold text-slate-700 mb-1">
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

          {/* Pay Term + Toggle Extra Header Button */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="flex items-center gap-1 font-extrabold text-slate-700">
                <span>{t('مدة الدفع:', 'Pay term:')}</span>
                <Info className="w-3 h-3 text-sky-500" />
              </label>
              <button
                type="button"
                onClick={() => toggleSection('extraHeader')}
                className="text-[11px] font-extrabold text-emerald-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" />
                {openSections.extraHeader ? t('إخفاء الخيارات', 'Hide options') : t('خيارات إضافية', 'More options')}
              </button>
            </div>
            <div className="flex">
              <input
                type="number"
                min="0"
                value={payTermNumber}
                onChange={(e) => setPayTermNumber(e.target.value)}
                placeholder={t('المدة', 'Term')}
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
        </div>

        {/* Dynamic Collapsible Extra Header Fields */}
        {openSections.extraHeader && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100 animate-fadeIn">
            <div>
              <label className="block font-extrabold text-slate-600 mb-1">{t('نظام الترقيم:', 'Scheme:')}</label>
              <select
                value={invoiceScheme}
                onChange={(e) => setInvoiceScheme(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold"
              >
                <option value="default">{t('افتراضي (INV)', 'Default')}</option>
                <option value="tax">{t('ضريبية (TAX)', 'Tax')}</option>
                <option value="wholesale">{t('جملة (WH)', 'Wholesale')}</option>
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-600 mb-1">{t('رقم الفاتورة:', 'Invoice No.:')}</label>
              <input
                value={invoiceNoManual}
                onChange={(e) => setInvoiceNoManual(e.target.value)}
                placeholder={t('تلقائي إذا ترك فارغاً', 'Auto if blank')}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="block font-extrabold text-slate-600 mb-1">{t('مجموعة الأسعار:', 'Price Group:')}</label>
              <select
                value={priceGroup}
                onChange={(e) => setPriceGroup(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold"
              >
                <option value="default">{t('سعر البيع الافتراضي', 'Default Price')}</option>
                <option value="wholesale">{t('سعر الجملة (-10%)', 'Wholesale (-10%)')}</option>
                <option value="vip">{t('عملاء VIP (-5%)', 'VIP (-5%)')}</option>
                <option value="distributor">{t('الموزعين (-15%)', 'Distributor (-15%)')}</option>
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-600 mb-1">{t('مندوب المبيعات:', 'Commission Agent:')}</label>
              <select
                value={commissionAgent}
                onChange={(e) => setCommissionAgent(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold"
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
              <label className="block font-extrabold text-slate-600 mb-1">{t('تخطيط الفاتورة:', 'Layout:')}</label>
              <select
                value={invoiceLayout}
                onChange={(e) => setInvoiceLayout(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold"
              >
                <option value="Slim Thermal 80mm">{t('حراري 80mm', 'Thermal 80mm')}</option>
                <option value="Slim Thermal 58mm">{t('حراري 58mm', 'Thermal 58mm')}</option>
                <option value="Classic A4 Tax Invoice">{t('كلاسيك A4 ضريبي', 'Classic A4')}</option>
                <option value="ZATCA Phase 2 QR">{t('إلكترونية QR', 'E-Invoice QR')}</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          2. PRODUCT SEARCH & 10-COLUMN LINE ITEMS TABLE (Main Center Focus)
         ===================================================================== */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border-t-3 border-t-blue-500 border border-slate-200/80 shadow-xs space-y-3.5">
        <div className="max-w-2xl mx-auto">
          <div ref={productSearchBoxRef} className="relative flex">
            <span className="px-3.5 flex items-center justify-center bg-slate-100 border border-e-0 border-slate-300 rounded-s-xl text-slate-600">
              <ScanBarcode className="w-4 h-4 text-blue-600" />
            </span>
            <div className="relative flex-1 flex items-center">
              <input
                data-barcode-input="true"
                value={search}
                onFocus={() => {
                  setShowProductDropdown(true);
                  setHighlightedIdx(0);
                }}
                onClick={() => setShowProductDropdown(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setShowProductDropdown(true);
                  setHighlightedIdx(0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={t(
                  'اضغط لعرض كل المنتجات أو اكتب حروفاً للبحث بالاسم / SKU / الباركود...',
                  'Click to browse products or type to search by name / SKU / barcode...'
                )}
                className="w-full ps-3.5 pe-9 py-2.5 border border-slate-300 bg-white focus:border-blue-500 text-xs font-bold outline-none"
              />
              <button
                type="button"
                onClick={() => setShowProductDropdown((prev) => !prev)}
                title={t('فتح / إغلاق قائمة المنتجات', 'Toggle Products List')}
                className="absolute end-1.5 p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer transition"
              >
                {showProductDropdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                if (search.trim()) setQpName(search.trim());
                setShowQuickProduct(true);
              }}
              title={t('إضافة منتج جديد سريع', 'Quick Add Product')}
              className="px-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-e-xl flex items-center gap-1 text-xs font-extrabold cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t('منتج جديد', 'New')}</span>
            </button>

            {showProductDropdown && (
              <div className="absolute top-11 inset-x-0 bg-white rounded-2xl border border-slate-200 shadow-2xl z-40 overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-extrabold text-slate-600">
                  <span>
                    {search.trim()
                      ? t(`نتائج البحث (${searchResults.length})`, `Search Results (${searchResults.length})`)
                      : t(`قائمة المنتجات (${searchResults.length}) — اختر أو اكتب للبحث`, `All Products (${searchResults.length}) — Click or type to filter`)}
                  </span>
                  <div className="flex items-center gap-2">
                    {search.trim() && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="text-blue-600 hover:underline cursor-pointer"
                      >
                        {t('مسح البحث', 'Clear')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowProductDropdown(false)}
                      className="p-0.5 rounded hover:bg-slate-200 text-slate-500 cursor-pointer"
                      title={t('إغلاق القائمة', 'Close')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {searchResults.length === 0 ? (
                    <div className="p-5 text-center space-y-2 text-xs">
                      <div className="text-slate-400 font-bold">
                        {products.length === 0
                          ? t('لا توجد منتجات مضافة حتى الآن', 'No products added yet')
                          : t(`لا يوجد منتج مطابق لـ "${search}"`, `No products matching "${search}"`)}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setQpName(search.trim());
                          setShowProductDropdown(false);
                          setShowQuickProduct(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white font-extrabold hover:bg-blue-700 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {t('إضافة كمنتج جديد', 'Add as New Product')}
                      </button>
                    </div>
                  ) : (
                    searchResults.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onMouseEnter={() => setHighlightedIdx(idx)}
                        onClick={() => addProductRow(p)}
                        className={`w-full px-4 py-2.5 text-start flex items-center justify-between text-xs cursor-pointer transition ${
                          idx === highlightedIdx ? 'bg-blue-50/90' : 'hover:bg-blue-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1 pe-2">
                          <div className="flex items-center flex-wrap gap-1.5">
                            <span className="font-extrabold text-slate-900">{p.name}</span>
                            {p.sku && <span className="text-slate-400 font-mono text-[11px]">({p.sku})</span>}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                Number(p.stock ?? 0) > 0
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {t('متاح:', 'Stock:')} {p.stock ?? 0} {p.unit || ''}
                            </span>
                          </div>
                        </div>
                        <span className="font-black text-blue-600 shrink-0">{formatMoney(getPriceForGroup(p.salePrice))}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center mt-2">
            <button
              type="button"
              onClick={() => setScannerEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer transition ${
                scannerEnabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${scannerEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              {scannerEnabled
                ? t('قارئ الباركود (USB / بلوتوث): متصل ويقرأ الأصناف تلقائياً', 'Barcode Scanner (USB / Bluetooth): Auto-Read Active')
                : t('قارئ الباركود التلقائي: متوقف', 'Auto Barcode Scanner: Off')}
              {lastScannedCode && scannerEnabled && (
                <span className="font-mono text-[10px] text-emerald-800">({lastScannedCode})</span>
              )}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="px-2 py-2.5 text-center w-8">#</th>
                <th className="px-2.5 py-2.5 text-start min-w-[190px]">{t('المنتج', 'Product')}</th>
                <th className="px-2 py-2.5 text-start min-w-[100px]">{t('المخزن', 'Warehouse')}</th>
                <th className="px-2 py-2.5 text-center min-w-[115px]">{t('الكمية', 'Qty')}</th>
                <th className="px-2 py-2.5 text-center min-w-[95px]">{t('سعر الوحدة', 'Unit Price')}</th>
                <th className="px-2 py-2.5 text-center min-w-[110px]">{t('الخصم', 'Discount')}</th>
                <th className="px-2 py-2.5 text-center min-w-[90px]">{t('الضريبة', 'Tax')}</th>
                <th className="px-2 py-2.5 text-end min-w-[100px]">{t('شامل الضريبة', 'Inc. Tax')}</th>
                <th className="px-2.5 py-2.5 text-end min-w-[100px]">{t('المجموع', 'Subtotal')}</th>
                <th className="px-2 py-2.5 text-center w-9">
                  <Trash2 className="w-3.5 h-3.5 mx-auto text-slate-400" />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-400 font-bold">
                    {t(
                      'ابحث عن منتج بالاسم أو الباركود أعلاه أو اضغط (+ منتج جديد) لإضافته إلى الفاتورة',
                      'Search product by name/barcode above or click (+ New) to add to invoice'
                    )}
                  </td>
                </tr>
              ) : (
                items.map((row, idx) => {
                  const computed = calcRow(row);
                  return (
                    <tr key={`${row.productId}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="px-2 py-2.5 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-2.5 py-2 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-slate-900">
                            {row.name}{' '}
                            {row.sku && <span className="text-[10px] text-slate-400 font-mono">({row.sku})</span>}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateRow(idx, { showNote: !row.showNote })}
                            title={t('إضافة وصف / سيريال', 'Add note / serial')}
                            className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer shrink-0"
                          >
                            {row.showNote ? t('إخفاء', 'Hide') : t('+ وصف', '+ Note')}
                          </button>
                        </div>
                        {row.showNote && (
                          <input
                            type="text"
                            value={row.lineNote}
                            onChange={(e) => updateRow(idx, { lineNote: e.target.value })}
                            placeholder={t('وصف / سيريال / IMEI...', 'Description / IMEI / Serial...')}
                            className="w-full px-2 py-1 rounded-lg border border-slate-200 text-[11px] bg-slate-50 focus:bg-white outline-none"
                          />
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-slate-600 font-bold">{row.warehouse}</td>
                      <td className="px-2 py-2">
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
                            className="w-12 py-1 border-y border-slate-200 text-center font-extrabold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => updateRow(idx, { qty: Number(row.qty) + 1 })}
                            className="p-1.5 border border-slate-200 rounded-e-lg bg-slate-50 hover:bg-emerald-50 hover:text-emerald-600 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={row.price}
                          onChange={(e) => updateRow(idx, { price: Number(e.target.value) })}
                          className="w-22 px-2 py-1.5 rounded-lg border border-slate-200 text-center font-extrabold outline-none focus:border-blue-500"
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <div className="flex items-center justify-center">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={row.lineDiscount}
                            onChange={(e) => updateRow(idx, { lineDiscount: Number(e.target.value) })}
                            className="w-14 px-1.5 py-1.5 rounded-s-lg border border-slate-200 text-center font-bold outline-none"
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
                            {row.lineDiscountType === 'percentage' ? '%' : '$'}
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <select
                          value={row.lineTaxRate}
                          onChange={(e) => updateRow(idx, { lineTaxRate: Number(e.target.value) })}
                          className="w-20 px-1 py-1.5 rounded-lg border border-slate-200 font-bold text-[11px] outline-none"
                        >
                          <option value={0}>0%</option>
                          <option value={5}>5%</option>
                          <option value={14}>14%</option>
                          <option value={15}>15%</option>
                        </select>
                      </td>
                      <td className="px-2 py-2.5 text-end font-bold text-slate-700">
                        {formatMoney(computed.incTaxUnit)}
                      </td>
                      <td className="px-2.5 py-2.5 text-end font-black text-blue-700">
                        {formatMoney(computed.subtotal)}
                      </td>
                      <td className="px-2 py-2.5 text-center">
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

        {/* Compact Table Footer Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-lg bg-slate-100 font-extrabold text-slate-700">
              {t('الأصناف:', 'Items:')} {items.length} | {t('الكمية:', 'Qty:')} {totalQty}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">{t('مجموع الأصناف:', 'Items Subtotal:')}</span>
            <span className="text-base font-black text-blue-700">{formatMoney(itemsSubtotal)}</span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          3. DYNAMIC SECTION TOGGLE BUTTONS BAR (Open Only What You Need!)
         ===================================================================== */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs space-y-2">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-500 px-1">
          <span>{t('الأقسام الإضافية (اضغط لفتح أو إغلاق أي قسم ديناميكياً حسب الحاجة):', 'Dynamic Sections (Click to open/close any section on demand):')}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {sectionButtons.map((sec) => {
            const Icon = sec.icon;
            const isOpen = openSections[sec.key];
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => toggleSection(sec.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 border transition cursor-pointer ${
                  isOpen
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : sec.active
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{sec.label}</span>
                {sec.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                      isOpen ? 'bg-white/20 text-white' : 'bg-white text-emerald-700'
                    }`}
                  >
                    {sec.badge}
                  </span>
                )}
                {isOpen ? <ChevronUp className="w-3.5 h-3.5 opacity-80" /> : <ChevronDown className="w-3.5 h-3.5 opacity-60" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          DYNAMIC SECTION: Discount & Order Tax
         ===================================================================== */}
      {openSections.discountTax && (
        <div className="bg-white rounded-2xl p-5 border-t-3 border-t-amber-500 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <Percent className="w-4 h-4 text-amber-600" />
              {t('الخصم العام وضريبة الطلب', 'Order Discount & Tax')}
            </h3>
            <button type="button" onClick={() => toggleSection('discountTax')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('نوع الخصم:', 'Discount Type:')}</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              >
                <option value="percentage">{t('نسبة مئوية (%)', 'Percentage (%)')}</option>
                <option value="fixed">{t('مبلغ ثابت', 'Fixed')}</option>
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('مقدار الخصم:', 'Discount Amount:')}</label>
              <input
                type="number"
                min="0"
                step="any"
                value={discountVal}
                onChange={(e) => setDiscountVal(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-extrabold"
              />
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-between">
              <span className="font-bold text-rose-700">{t('قيمة الخصم:', 'Discount:')}</span>
              <span className="font-black text-rose-700">-{formatMoney(orderDiscountAmount)}</span>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('ضريبة الطلب:', 'Order Tax:')}</label>
              <div className="flex items-center gap-2">
                <select
                  value={orderTaxRate}
                  onChange={(e) => setOrderTaxRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  <option value={0}>{t('بدون (0%)', 'None (0%)')}</option>
                  <option value={5}>5%</option>
                  <option value={14}>VAT 14%</option>
                  <option value={15}>VAT 15%</option>
                </select>
                <span className="px-2.5 py-2 rounded-xl bg-slate-100 font-black whitespace-nowrap">
                  +{formatMoney(orderTaxAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          DYNAMIC SECTION: Shipping Details
         ===================================================================== */}
      {openSections.shipping && (
        <div className="bg-white rounded-2xl p-5 border-t-3 border-t-indigo-500 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <Truck className="w-4 h-4 text-indigo-600" />
              {t('تفاصيل الشحن والتوصيل', 'Shipping Details')}
            </h3>
            <button type="button" onClick={() => toggleSection('shipping')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('تفاصيل الشحن:', 'Shipping Details:')}</label>
              <textarea rows={2} value={shippingDetails} onChange={(e) => setShippingDetails(e.target.value)} placeholder={t('شركة الشحن / رقم البوليصة...', 'Carrier / Tracking #...')} className="w-full p-2.5 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('عنوان الشحن:', 'Shipping Address:')}</label>
              <textarea rows={2} value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} placeholder={t('العنوان التفصيلي...', 'Delivery address...')} className="w-full p-2.5 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('مصاريف الشحن (+):', 'Shipping Charges (+):')}</label>
              <input type="number" min="0" step="any" value={shippingCharges} onChange={(e) => setShippingCharges(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-extrabold" />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('حالة الشحن:', 'Shipping Status:')}</label>
              <select value={shippingStatus} onChange={(e) => setShippingStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="">{t('— تجاهل الشحن والتوصيل (بدون شحن) —', '— Ignore Shipping (No Shipment) —')}</option>
                {SHIPPING_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>{t(s.ar, s.en)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('تم التوصيل إلى:', 'Delivered To:')}</label>
              <input value={deliveredTo} onChange={(e) => setDeliveredTo(e.target.value)} placeholder={t('اسم المستلم...', 'Recipient...')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('مستندات الشحن:', 'Shipping Doc:')}</label>
              <label className="w-full px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-between cursor-pointer">
                <span className="truncate font-bold text-slate-600">{shippingDocName || t('إرفاق بوليصة...', 'Attach file...')}</span>
                <Paperclip className="w-4 h-4 text-indigo-600 shrink-0" />
                <input type="file" className="hidden" onChange={(e) => setShippingDocName(e.target.files?.[0]?.name || '')} />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          DYNAMIC SECTION: Additional Expenses (4 Rows)
         ===================================================================== */}
      {openSections.additionalExpenses && (
        <div className="bg-white rounded-2xl p-5 border-t-3 border-t-purple-500 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-purple-600" />
              {t('مصاريف إضافية على الفاتورة', 'Additional Expenses')}
            </h3>
            <button type="button" onClick={() => toggleSection('additionalExpenses')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {additionalExpenses.map((ex, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  value={ex.name}
                  onChange={(e) =>
                    setAdditionalExpenses((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                    )
                  }
                  placeholder={t(`مصروف إضافي ${idx + 1} (تركيب / تغليف)...`, `Extra expense ${idx + 1}...`)}
                  className="col-span-8 px-3 py-2 rounded-xl border border-slate-200"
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
                  className="col-span-4 px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-center"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          DYNAMIC SECTION: Notes & Attachments
         ===================================================================== */}
      {openSections.notesAttach && (
        <div className="bg-white rounded-2xl p-5 border-t-3 border-t-slate-500 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-slate-600" />
              {t('الملاحظات وإرفاق الوثائق', 'Notes & Document Attachment')}
            </h3>
            <button type="button" onClick={() => toggleSection('notesAttach')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('ملاحظة البيع (للعميل):', 'Sell Note:')}</label>
              <textarea rows={2} value={sellNote} onChange={(e) => setSellNote(e.target.value)} placeholder={t('شروط الضمان أو ملاحظة للعميل...', 'Customer note...')} className="w-full p-2.5 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('ملاحظة الموظفين (داخلية):', 'Staff Note:')}</label>
              <textarea rows={2} value={staffNote} onChange={(e) => setStaffNote(e.target.value)} placeholder={t('ملاحظة داخلية...', 'Internal note...')} className="w-full p-2.5 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('إرفاق وثيقة (PDF / صورة):', 'Attach Document:')}</label>
              <label className="w-full h-[66px] px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 flex items-center justify-between cursor-pointer">
                <span className="truncate font-bold text-slate-600">{attachDocName || t('اختر ملف (حد أقصى 5MB)...', 'Choose file (max 5MB)...')}</span>
                <Paperclip className="w-4 h-4 text-emerald-600 shrink-0" />
                <input type="file" className="hidden" onChange={(e) => setAttachDocName(e.target.files?.[0]?.name || '')} />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          DYNAMIC SECTION: Recurring Subscription
         ===================================================================== */}
      {openSections.recurring && (
        <div className="bg-white rounded-2xl p-5 border-t-3 border-t-teal-500 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 font-black text-sm text-teal-900 cursor-pointer">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-4 h-4 accent-teal-600"
              />
              <Repeat className="w-4 h-4 text-teal-600" />
              {t('تفعيل الفاتورة كاشتراك دوري متكرر', 'Enable Recurring / Subscription Invoice')}
            </label>
            <button type="button" onClick={() => toggleSection('recurring')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('فترة التكرار:', 'Interval:')}</label>
              <input type="number" min="1" value={recurInterval} onChange={(e) => { setRecurInterval(e.target.value); setIsRecurring(true); }} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('الوحدة:', 'Unit:')}</label>
              <select value={recurIntervalType} onChange={(e) => { setRecurIntervalType(e.target.value); setIsRecurring(true); }} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="days">{t('أيام', 'Days')}</option>
                <option value="months">{t('أشهر', 'Months')}</option>
                <option value="years">{t('سنوات', 'Years')}</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('عدد التكرارات (اتركه فارغاً لمستمر):', 'Repetitions:')}</label>
              <input type="number" min="1" value={recurRepetitions} onChange={(e) => { setRecurRepetitions(e.target.value); setIsRecurring(true); }} placeholder={t('غير محدود', 'Unlimited')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          DYNAMIC SECTION: Installment Plan Converter
         ===================================================================== */}
      {openSections.installment && (
        <div className="bg-indigo-50/70 rounded-2xl p-5 border border-indigo-200 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 font-black text-sm text-indigo-900 cursor-pointer">
              <input
                type="checkbox"
                checked={enableInstallment}
                onChange={(e) => setEnableInstallment(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <CalendarClock className="w-4 h-4 text-indigo-600" />
              {t('جدولة المتبقي كخطة تقسيط شهرية تلقائياً في قسم الأقساط', 'Auto-schedule remaining balance as monthly Installment Plan')}
            </label>
            <button type="button" onClick={() => toggleSection('installment')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('عدد الأقساط (شهور):', 'Months:')}</label>
              <select
                value={installmentMonths}
                onChange={(e) => { setInstallmentMonths(Number(e.target.value)); setEnableInstallment(true); }}
                className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white font-bold"
              >
                {[3, 6, 9, 12, 18, 24].map((m) => (
                  <option key={m} value={m}>{m} {t('شهور', 'Months')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('نسبة الفائدة / المرابحة (%):', 'Interest %:')}</label>
              <input
                type="number"
                min="0"
                value={installmentInterest}
                onChange={(e) => { setInstallmentInterest(e.target.value); setEnableInstallment(true); }}
                className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white font-bold"
              />
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          DYNAMIC SECTION: Add Payment (إضافة دفعة / التحصيل)
         ===================================================================== */}
      {openSections.payment && status === 'final' && (
        <div className="bg-white rounded-2xl p-5 border-t-3 border-t-emerald-600 border border-slate-200/80 shadow-xs space-y-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              {t('إضافة قسط / دفعة', 'Add Payment')}
            </h3>
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-extrabold">
                {t('سلفة العميل:', 'Advance:')} {formatMoney(0)}
              </span>
              <button type="button" onClick={() => toggleSection('payment')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <label className="font-extrabold text-slate-700">{t('المبلغ المدفوع:*', 'Paid Amount:*')}</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPaidAmount('0')}
                    className="text-[11px] font-extrabold text-purple-600 hover:underline cursor-pointer"
                  >
                    {t('0 (آجل بالكامل)', '0 (Full Credit)')}
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setPaidAmount(String(totalPayable))}
                    className="text-[11px] font-extrabold text-emerald-600 hover:underline cursor-pointer"
                  >
                    {t('دفع الكامل', 'Full')}
                  </button>
                </div>
              </div>
              <input
                type="number"
                min="0"
                step="any"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder={paymentMethod === 'آجل' ? '0' : String(totalPayable)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-emerald-700 outline-none focus:border-emerald-500"
              />
              {paymentMethod === 'آجل' && (
                <div className="mt-1 flex items-center justify-between text-[11px] font-black text-rose-600">
                  <span>{t('المتبقي (آجل):', 'Remaining Due:')}</span>
                  <span>{formatMoney(balanceDue)}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('تاريخ الدفع:*', 'Paid on:*')}</label>
              <input
                type="datetime-local"
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('طريقة الدفع:*', 'Method:*')}</label>
              <select
                value={paymentMethod}
                onChange={(e) => {
                  const val = e.target.value;
                  setPaymentMethod(val);
                  if (val === 'آجل') setPaidAmount('0');
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              >
                <option value="نقدي">{t('نقدي (Cash)', 'Cash')}</option>
                <option value="بطاقة ائتمان / شبكة">{t('بطاقة / شبكة (Card)', 'Card')}</option>
                <option value="شيك">{t('شيك (Cheque)', 'Cheque')}</option>
                <option value="تحويل بنكي">{t('تحويل بنكي', 'Bank Transfer')}</option>
                <option value="محفظة إلكترونية (01124158545)">{t('محفظة / إنستاباي (01124158545)', 'Wallet / InstaPay')}</option>
                {canCreditSale && (
                  <option value="آجل">{t('آجل (جزئي أو بالكامل)', 'Credit (Partial or Full)')}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('حساب الدفع:', 'Account:')}</label>
              <select
                value={paymentAccount}
                onChange={(e) => setPaymentAccount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              >
                <option value="الخزينة الرئيسية (الكاش)">{t('الخزينة الرئيسية (الكاش)', 'Main Cash')}</option>
                <option value="الحساب البنكي الرئيسي">{t('الحساب البنكي الرئيسي', 'Bank Account')}</option>
                <option value="محفظة فودافون كاش / إنستاباي">{t('محفظة فودافون كاش / إنستاباي', 'Mobile Wallet')}</option>
              </select>
            </div>
          </div>

          {paymentMethod === 'بطاقة ائتمان / شبكة' && (
            <div className="grid sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <input value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder={t('آخر 4 أرقام للبطاقة', 'Card Number')} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-mono" />
              <input value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} placeholder={t('اسم حامل البطاقة', 'Card Holder')} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white" />
              <select value={cardType} onChange={(e) => setCardType(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">
                <option value="Visa">Visa</option>
                <option value="Mastercard">Mastercard</option>
                <option value="Meeza / Mada">Meeza / Mada</option>
              </select>
            </div>
          )}

          {paymentMethod === 'شيك' && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <input value={chequeNumber} onChange={(e) => setChequeNumber(e.target.value)} placeholder={t('رقم الشيك...', 'Cheque No....')} className="w-full sm:w-72 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-mono" />
            </div>
          )}

          {(paymentMethod === 'تحويل بنكي' || paymentMethod.includes('محفظة')) && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <input value={bankRefNumber} onChange={(e) => setBankRefNumber(e.target.value)} placeholder={t('رقم المرجع / التحويل...', 'Reference No....')} className="w-full sm:w-96 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-mono" />
            </div>
          )}

          <input
            value={paymentNote}
            onChange={(e) => setPaymentNote(e.target.value)}
            placeholder={t('ملاحظة الدفع (اختياري)...', 'Payment note (optional)...')}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
      )}

      {/* =====================================================================
          4. STICKY TOTALS & FULL CASH CLOUD ACTION BUTTONS BAR
         ===================================================================== */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
        {/* Live Breakdown Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
            <span>{t('المجموع:', 'Subtotal:')} <b className="text-white">{formatMoney(itemsSubtotal)}</b></span>
            {orderDiscountAmount > 0 && (
              <span className="text-rose-300">{t('الخصم:', 'Discount:')} <b>-{formatMoney(orderDiscountAmount)}</b></span>
            )}
            {orderTaxAmount > 0 && (
              <span className="text-amber-300">{t('الضريبة:', 'Tax:')} <b>+{formatMoney(orderTaxAmount)}</b></span>
            )}
            {shippingNum > 0 && (
              <span className="text-indigo-300">{t('الشحن:', 'Shipping:')} <b>+{formatMoney(shippingNum)}</b></span>
            )}
            {additionalExpensesTotal > 0 && (
              <span className="text-purple-300">{t('مصاريف إضافية:', 'Extra:')} <b>+{formatMoney(additionalExpensesTotal)}</b></span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div className="text-end">
              <div className="text-[10px] text-slate-400">{t('الإجمالي المستحق', 'Total Payable')}</div>
              <div className="text-xl font-black text-emerald-400">{formatMoney(totalPayable)}</div>
            </div>
            <div className="text-end">
              <div className="text-[10px] text-slate-400">{t('المدفوع', 'Paid')}</div>
              <div className="text-sm font-black text-sky-300">{formatMoney(effectivePaid)}</div>
            </div>
            <div className="text-end">
              <div className="text-[10px] text-slate-400">
                {changeReturn > 0 ? t('الباقي للعميل', 'Change') : t('المتبقي (آجل)', 'Balance Due')}
              </div>
              <div className={`text-sm font-black ${changeReturn > 0 ? 'text-emerald-300' : balanceDue > 0 ? 'text-rose-400' : 'text-emerald-300'}`}>
                {changeReturn > 0 ? formatMoney(changeReturn) : formatMoney(balanceDue)}
              </div>
            </div>
          </div>
        </div>

        {/* Full Action Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={resetForm}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('تفريغ الفاتورة', 'Clear')}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit('draft')}
              className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Receipt className="w-4 h-4" />
              {t('مسودة', 'Draft')}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit('quotation')}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FileCheck2 className="w-4 h-4" />
              {t('عرض سعر', 'Quotation')}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit('whatsapp')}
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <MessageCircle className="w-4 h-4" />
              {t('حفظ وواتساب', 'Save & WhatsApp')}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit('save')}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? t('جاري الحفظ...', 'Saving...') : t('حفظ', 'Save')}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit('save_print')}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              {t('حفظ وطباعة', 'Save & Print')}
            </button>
          </div>
        </div>
      </div>

      {/* QUICK ADD CUSTOMER MODAL */}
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

      {/* QUICK ADD PRODUCT MODAL */}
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
