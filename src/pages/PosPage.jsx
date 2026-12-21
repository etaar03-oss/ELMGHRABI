import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  PauseCircle,
  PlayCircle,
  FileText,
  CreditCard,
  Banknote,
  Truck,
  Barcode,
  RotateCcw,
  Maximize2,
  Minimize2,
  ArrowRight,
  Clock,
  Calculator,
  Printer,
  UserPlus,
  Layers,
  X,
  CheckCircle2,
  History,
  ChevronUp,
  ChevronDown,
  Wrench,
  Monitor,
  CalendarClock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal, printThermalHtml } from '../components/InvoiceReceiptModal';
import { safeEvaluateArithmetic } from '../utils/safeHtml';
import { SHIPPING_STATUSES } from '../utils/shippingStatus';
import {
  useBarcodeScanner,
  matchProductByBarcode,
  playScannerBeep,
} from '../hooks/useBarcodeScanner';

export function PosPage({ onExitPos, subType = 'default' }) {
  const isRepairMode = subType === 'repair';
  const {
    products,
    contacts,
    invoices,
    expenses,
    settings,
    plans,
    addonData,
    saveAddonRecord,
    staffMembers,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    createInvoice,
    returnInvoice,
    getCustomerPortalUrl,
    saveContact,
    saveInstallmentPlan,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const barcodeRef = useRef(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [priceGroup, setPriceGroup] = useState('default'); // 'default' | 'wholesale' | 'vip'
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('walk-in');
  const [serviceStaffName, setServiceStaffName] = useState('');
  const [serviceTableName, setServiceTableName] = useState('');
  const [discountType, setDiscountType] = useState('fixed');
  const [discountVal, setDiscountVal] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [shippingStatus, setShippingStatus] = useState('');

  // Modals & Popovers
  const [heldCarts, setHeldCarts] = useState([]);
  const [showHeldModal, setShowHeldModal] = useState(false);
  const [showRecentModal, setShowRecentModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showMultiPayModal, setShowMultiPayModal] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [creditPaid, setCreditPaid] = useState('0');
  const [showInstallmentModal, setShowInstallmentModal] = useState(false);
  const [instForm, setInstForm] = useState({
    systemId: '',
    downPayment: '0',
    downPaymentMethod: 'نقدي',
    months: '6',
    period: '1',
    unit: 'شهر',
    interestPct: '0',
    benefitType: 'فائدة بسيطة',
    startDate: new Date().toISOString().slice(0, 10),
    note: '',
  });
  const [showQuickCustomer, setShowQuickCustomer] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [calcExpr, setCalcExpr] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bottomExpanded, setBottomExpanded] = useState(false);
  const [scannerEnabled, setScannerEnabled] = useState(true);
  const [lastScannedCode, setLastScannedCode] = useState('');
  const [recentInvSearch, setRecentInvSearch] = useState('');
  const [receiptInvoice, setReceiptInvoice] = useState(null);

  // =========================================================================
  // SHIFT MOVEMENT & CASH INVENTORY ON POS START (حركة الشفت والنقدية بالجرد)
  // =========================================================================
  const isManagerView = Boolean(isSuperAdmin || isCompanyAdmin);
  const canCrossShiftLookup =
    isManagerView || hasPermission('sell.search_any_shift_return') || hasPermission('sell.returns_all');
  const isCreditHidden = Boolean(settings?.toggles?.pos_hide_credit) || (!isCompanyAdmin && hasPermission('pos.hide_credit'));
  const canCreditSale = !isCreditHidden;
  const canInstallmentSale = isCompanyAdmin || hasPermission('installments.access') || hasPermission('module.installments');
  const canSeeShiftCredit = isManagerView || canCreditSale || canInstallmentSale;
  const shifts = addonData?.pos_shifts || [];
  const isOwnShift = (sh) => {
    if (!sh || !user) return false;
    if (sh.cashierUid && user.uid && sh.cashierUid === user.uid) return true;
    const myIds = [user.displayName, user.username, user.email]
      .filter(Boolean)
      .map((v) => String(v).trim().toLowerCase());
    return myIds.includes(String(sh.cashierName || '').trim().toLowerCase());
  };
  const openShift = useMemo(() => {
    if (isManagerView) {
      return shifts.find((s) => s.status === 'open' && isOwnShift(s)) || shifts.find((s) => s.status === 'open') || null;
    }
    return shifts.find((s) => s.status === 'open' && isOwnShift(s)) || null;
  }, [shifts, isManagerView, user]);
  const lastClosedShift = useMemo(
    () => (isManagerView ? shifts.find((s) => s.status === 'closed') || null : null),
    [shifts, isManagerView]
  );
  const [shiftPromptDismissed, setShiftPromptDismissed] = useState(false);
  const [forceOpenShiftModal, setForceOpenShiftModal] = useState(false);

  const branchesForShift = useMemo(() => {
    if (user && !user.isOwner && user.accessAllBranches === false && Array.isArray(user.allowedBranches) && user.allowedBranches.length > 0) {
      return user.allowedBranches;
    }
    const list = [settings.branchName || 'الفرع الرئيسي (BL0001)'];
    (addonData?.branches || []).forEach((b) => {
      if (b?.name && !list.includes(b.name)) list.push(b.name);
    });
    return list;
  }, [user, settings.branchName, addonData?.branches]);

  const [shiftStartForm, setShiftStartForm] = useState({
    shiftType: 'الشيفت الصباحي',
    branch: '',
    openingCash: '0',
    notes: '',
  });
  const [showDenoms, setShowDenoms] = useState(false);
  const [denomCounts, setDenomCounts] = useState({
    200: '',
    100: '',
    50: '',
    20: '',
    10: '',
    5: '',
  });
  const [closingShiftCash, setClosingShiftCash] = useState('');
  const [closingShiftNote, setClosingShiftNote] = useState('');
  const [showCloseShiftBox, setShowCloseShiftBox] = useState(false);

  const updateDenomCount = (valKey, qtyStr) => {
    const next = { ...denomCounts, [valKey]: qtyStr };
    setDenomCounts(next);
    const summed = Object.entries(next).reduce(
      (s, [bill, count]) => s + Number(bill) * Math.max(0, Number(count || 0)),
      0
    );
    setShiftStartForm((p) => ({ ...p, openingCash: String(summed) }));
  };

  const activeShiftMetrics = useMemo(() => {
    if (!openShift) {
      return {
        shiftInvoices: [],
        shiftExpenses: [],
        cashSales: 0,
        cardSales: 0,
        creditSales: 0,
        totalSales: 0,
        totalExpenses: 0,
        expectedCash: 0,
      };
    }
    const startIso = openShift.openedAt || `${openShift.date}T00:00:00.000Z`;
    const endIso = openShift.closedAt || new Date().toISOString();

    const matchesCashier = (rec) => {
      if (openShift.cashierUid && rec.cashierUid) return rec.cashierUid === openShift.cashierUid;
      if (openShift.cashierName && rec.cashierName) {
        return String(rec.cashierName).trim().toLowerCase() === String(openShift.cashierName).trim().toLowerCase();
      }
      return isManagerView;
    };

    const shiftInvoices = invoices.filter((inv) => {
      if (inv.status === 'returned' || inv.status === 'quotation') return false;
      if (inv.shiftId) return inv.shiftId === openShift.id;
      if (inv.createdAt && openShift.openedAt) {
        if (inv.createdAt < startIso || inv.createdAt > endIso) return false;
      } else {
        const d = (inv.date || '').slice(0, 10);
        if (d < startIso.slice(0, 10) || d > endIso.slice(0, 10)) return false;
      }
      return matchesCashier(inv);
    });
    const shiftExpenses = (expenses || []).filter((ex) => {
      if (ex.shiftId) return ex.shiftId === openShift.id;
      if (ex.createdAt && openShift.openedAt) {
        if (ex.createdAt < startIso || ex.createdAt > endIso) return false;
      } else {
        const d = (ex.date || '').slice(0, 10);
        if (d < startIso.slice(0, 10) || d > endIso.slice(0, 10)) return false;
      }
      return matchesCashier(ex);
    });

    const cashSales = shiftInvoices
      .filter((i) => !i.paymentMethod || i.paymentMethod === 'نقدي')
      .reduce((s, i) => s + Number(i.paidAmount || 0), 0);
    const cardSales = shiftInvoices
      .filter((i) => i.paymentMethod && i.paymentMethod !== 'نقدي' && i.paymentMethod !== 'آجل')
      .reduce((s, i) => s + Number(i.paidAmount || 0), 0);
    const creditSales = shiftInvoices.reduce(
      (s, i) => s + Math.max(0, Number(i.total || 0) - Number(i.paidAmount || 0)),
      0
    );
    const totalSales = shiftInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
    const totalExpenses = shiftExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const crossShiftCashRefunds = invoices
      .filter(
        (inv) =>
          inv.status === 'returned' &&
          inv.returnedInShiftId === openShift.id &&
          inv.shiftId !== openShift.id &&
          (!inv.returnedMethod || inv.returnedMethod === 'نقدي')
      )
      .reduce((s, i) => s + Number(i.returnedPaidAmount || 0), 0);
    const expectedCash =
      Math.round((Number(openShift.openingCash || 0) + cashSales - totalExpenses - crossShiftCashRefunds) * 100) / 100;

    return {
      shiftInvoices,
      shiftExpenses,
      cashSales,
      cardSales,
      creditSales,
      totalSales,
      totalExpenses,
      crossShiftCashRefunds,
      expectedCash,
    };
  }, [openShift, invoices, expenses]);

  const handleStartNewPosShift = async (e) => {
    e.preventDefault();
    const now = new Date();
    const nextShift = {
      id: `sh-${Date.now()}`,
      shiftNo: `SH-${String(shifts.length + 101)}`,
      date: now.toISOString().slice(0, 10),
      openedAt: now.toISOString(),
      openedTimeLabel: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      closedAt: '',
      closedTimeLabel: '',
      status: 'open',
      cashierUid: user?.uid || '',
      cashierName: user?.displayName || user?.username || user?.email || 'الكاشير',
      shiftType: shiftStartForm.shiftType,
      branch: shiftStartForm.branch || activePosTerminal?.branch || branchesForShift[0] || settings.branchName || 'الفرع الرئيسي',
      posTerminalId: activePosTerminal?.id || '',
      posTerminalName: activePosTerminal?.name || '',
      openingCash: Number(shiftStartForm.openingCash || 0),
      notes: shiftStartForm.notes,
    };
    await saveAddonRecord('pos_shifts', nextShift);
    setForceOpenShiftModal(false);
    setShiftPromptDismissed(true);
    showToast(
      t(
        `تم بدء ${nextShift.shiftType} (${nextShift.shiftNo}) وتسجيل النقدية الافتتاحية ${formatMoney(nextShift.openingCash)}`,
        `Shift ${nextShift.shiftNo} started`
      )
    );
  };

  const handleClosePosShift = async (e) => {
    e.preventDefault();
    if (!openShift) return;
    const now = new Date();
    const actualCash = Number(closingShiftCash !== '' ? closingShiftCash : activeShiftMetrics.expectedCash);
    const variance = Math.round((actualCash - activeShiftMetrics.expectedCash) * 100) / 100;
    const closedRec = {
      ...openShift,
      status: 'closed',
      closedAt: now.toISOString(),
      closedTimeLabel: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      invoiceCount: activeShiftMetrics.shiftInvoices.length,
      cashSales: activeShiftMetrics.cashSales,
      cardSales: activeShiftMetrics.cardSales,
      creditSales: activeShiftMetrics.creditSales,
      totalSales: activeShiftMetrics.totalSales,
      totalExpenses: activeShiftMetrics.totalExpenses,
      expectedCash: activeShiftMetrics.expectedCash,
      actualCash,
      variance,
      closeNote: closingShiftNote,
    };
    await saveAddonRecord('pos_shifts', closedRec);
    setShowCloseShiftBox(false);
    setShowRegisterModal(false);
    setClosingShiftCash('');
    setClosingShiftNote('');
    setShiftPromptDismissed(false);
    showToast(
      t(
        `تم إغلاق وجرد الشيفت ${closedRec.shiftNo} — الفعلي: ${formatMoney(actualCash)}`,
        `Shift ${closedRec.shiftNo} closed`
      )
    );
  };

  const showNewShiftPrompt = forceOpenShiftModal || (!openShift && !shiftPromptDismissed);

  // Repair POS Mode (/pos/create?sub_type=repair) State
  const todayIso = new Date().toISOString().slice(0, 10);
  const repairJobs = addonData?.repair_jobs || [];
  const [repairDrawerOpen, setRepairDrawerOpen] = useState(true);
  const [repairMeta, setRepairMeta] = useState({
    jobId: '',
    status: 'جاري الصيانة',
    dueDate: todayIso,
    brand: '',
    device: '',
    model: '',
    serialNumber: '',
    technician: user?.name || '',
    securityPin: '',
    defects: '',
  });

  // Multi-pay state (with live Change Return calculator)
  const [cashTendered, setCashTendered] = useState('');
  const [cardAmount, setCardAmount] = useState(0);
  const [walletAmount, setWalletAmount] = useState(0);
  const [payNote, setPayNote] = useState('');

  // Quick customer form
  const [qcForm, setQcForm] = useState({ name: '', phone: '', city: 'القاهرة' });

  // Live clock
  const [nowTime, setNowTime] = useState(() =>
    new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
  );
  useEffect(() => {
    const id = setInterval(
      () => setNowTime(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })),
      30000
    );
    return () => clearInterval(id);
  }, []);

  const activePlanForPos = plans.find((p) => p.id === settings.subscription?.planId);
  const maxPosAllowed = Number(settings.subscription?.maxPos ?? activePlanForPos?.maxPos ?? 1);
  const allowedPosTerminals = useMemo(() => {
    const stored = Array.isArray(addonData?.pos_terminals) ? addonData.pos_terminals : [];
    const baseList =
      stored.length > 0
        ? stored
        : [
            {
              id: 'pos-main-1',
              code: 'POS-01',
              name: t('نقطة البيع السريعة الرئيسية (كاشير 1)', 'Main Express POS (Cashier 1)'),
              branch: settings.branchName || 'الفرع الرئيسي (BL0001)',
              paperWidth: settings.thermalPaperWidth || '80mm',
              priceGroup: 'default',
              active: true,
              isPrimary: true,
            },
          ];
    const activeOnly = baseList.filter((pt) => pt.active !== false);
    const pool = activeOnly.length > 0 ? activeOnly : [baseList[0]];
    if (isSuperAdmin || maxPosAllowed === 0) return pool;
    return pool.slice(0, Math.max(1, maxPosAllowed));
  }, [addonData?.pos_terminals, settings.branchName, settings.thermalPaperWidth, isSuperAdmin, maxPosAllowed, t]);

  const [selectedPosId, setSelectedPosId] = useState(
    () => localStorage.getItem('elmghrabi_active_pos_id') || ''
  );
  const activePosTerminal = useMemo(
    () => allowedPosTerminals.find((p) => p.id === selectedPosId) || allowedPosTerminals[0] || null,
    [allowedPosTerminals, selectedPosId]
  );

  useEffect(() => {
    if (!activePosTerminal) return;
    localStorage.setItem('elmghrabi_active_pos_id', activePosTerminal.id);
    if (activePosTerminal.priceGroup && ['default', 'wholesale', 'vip'].includes(activePosTerminal.priceGroup)) {
      setPriceGroup(activePosTerminal.priceGroup);
    }
  }, [activePosTerminal?.id]);

  const paperWidth =
    activePosTerminal?.paperWidth || settings.thermalPaperWidth || localStorage.getItem('elmghrabi_paper_width') || '80mm';

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [products]);

  const customers = contacts.filter((c) => c.type === 'customer');

  const getPriceForGroup = (basePrice) => {
    const p = Number(basePrice || 0);
    if (priceGroup === 'wholesale') return Math.round(p * 0.9);
    if (priceGroup === 'vip') return Math.round(p * 0.85);
    return p;
  };

  const filteredProducts = products.filter((p) => {
    const matchCat = category === 'all' || p.category === category;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q || p.name.toLowerCase().includes(q) || (p.sku && p.sku.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });

  const addToCart = (product) => {
    const unitPrice = getPriceForGroup(product.salePrice);
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) => (i.productId === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        { productId: product.id, name: product.name, sku: product.sku, price: unitPrice, costPrice: Number(product.costPrice || 0), qty: 1 },
      ];
    });
  };

  const handleBarcodeKeyDown = (e) => {
    if (e.key === 'Enter' && search.trim()) {
      e.preventDefault();
      const q = search.trim().toLowerCase();
      const exact = products.find((p) => (p.sku || '').toLowerCase() === q) || filteredProducts[0];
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
  const activeVatRate = settings?.taxExempt ? 0 : Number(settings?.vatRate || 0);
  const vatAmount = Math.round(((taxable * activeVatRate) / 100) * 100) / 100;
  const safeShipping = Math.max(0, Number(shipping) || 0);
  const total = Math.round((taxable + vatAmount + safeShipping) * 100) / 100;

  const handleHoldSale = () => {
    if (cart.length === 0) {
      showToast(t('أضف صنفاً واحداً على الأقل لتعليق الفاتورة', 'Add at least one product first'), 'info');
      return;
    }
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
    setShippingStatus('');
    showToast(t('تم تعليق الفاتورة بنجاح', 'Sale suspended'));
  };

  const handleCheckout = async (method, customPaid, installmentPlanOpts = null) => {
    if (cart.length === 0) {
      showToast(t('أضف صنفاً واحداً على الأقل لإصدار الفاتورة', 'Add at least one product first'), 'info');
      return;
    }
    const customer = customers.find((c) => c.id === customerId);
    const isInstallmentSale = Boolean(installmentPlanOpts);
    const isCredit = method === 'آجل';
    const isQuote = method === 'عرض سعر';
    const isDraft = method === 'مسودة';
    const paid =
      customPaid != null
        ? customPaid
        : isCredit || isQuote || isDraft
        ? 0
        : total;

    const repairSummaryNote = isRepairMode
      ? `صيانة: ${repairMeta.device || 'جهاز'} ${repairMeta.brand || ''} ${repairMeta.model || ''} | S/N: ${repairMeta.serialNumber || '—'} | الحالة: ${repairMeta.status}${repairMeta.defects ? ` | العطل: ${repairMeta.defects}` : ''}`
      : '';

    const existingJob = repairMeta.jobId ? repairJobs.find((j) => j.id === repairMeta.jobId) : null;
    const assignedJobNumber = isRepairMode
      ? existingJob?.jobNumber || `JOB-${String(Date.now()).slice(-5)}`
      : '';
    const repairInfoObj = isRepairMode
      ? {
          jobNumber: assignedJobNumber,
          serviceType: existingJob?.serviceType || 'صيانة',
          brand: repairMeta.brand || '',
          device: repairMeta.device || '',
          model: repairMeta.model || '',
          serialNumber: repairMeta.serialNumber || '',
          status: repairMeta.status || 'جاري الصيانة',
          dueDate: repairMeta.dueDate || todayIso,
          technician: repairMeta.technician || user?.name || '',
          securityPin: repairMeta.securityPin || '',
          defects: repairMeta.defects || '',
        }
      : null;

    const resolvedPosBranch =
      openShift?.branch || shiftStartForm.branch || activePosTerminal?.branch || branchesForShift[0] || settings.branchName || 'الفرع الرئيسي (BL0001)';
    const created = await createInvoice({
      customerId,
      customerName: customer ? customer.name : t('عميل نقدي (Walk-In)', 'Walk-In Customer'),
      customerPhone: customer?.phone || '',
      branch: resolvedPosBranch,
      branchName: resolvedPosBranch,
      shiftId: openShift?.id || '',
      posTerminalId: activePosTerminal?.id || openShift?.posTerminalId || '',
      posTerminalName: activePosTerminal?.name || openShift?.posTerminalName || '',
      ...(serviceStaffName ? { serviceStaffName } : {}),
      ...(serviceTableName ? { tableName: serviceTableName } : {}),
      cashierUid: user?.uid || '',
      cashierName: openShift?.cashierName || user?.displayName || user?.username || 'الكاشير',
      items: cart,
      subtotal,
      discount: safeDiscount,
      shipping: safeShipping,
      shippingStatus: shippingStatus || (safeShipping > 0 ? 'تم الطلب' : ''),
      vatAmount,
      total,
      paidAmount: Math.min(paid, total),
      paymentMethod: isInstallmentSale ? 'بالتقسيط' : method,
      downPaymentMethod: isInstallmentSale
        ? installmentPlanOpts.downPaymentMethod || 'نقدي'
        : method === 'آجل'
        ? 'نقدي'
        : method,
      paymentNote: [payNote, installmentPlanOpts?.note, repairSummaryNote].filter(Boolean).join(' — '),
      subType: isRepairMode ? 'repair' : 'pos',
      ...(repairInfoObj ? { repairInfo: repairInfoObj } : {}),
      status: isQuote
        ? 'quotation'
        : isDraft
        ? 'draft'
        : paid >= total
        ? 'paid'
        : paid > 0
        ? 'partial'
        : 'unpaid',
    });

    if (isInstallmentSale && !isQuote && !isDraft && saveInstallmentPlan) {
      const dpAmt = Math.min(total, Math.max(0, Number(paid || 0)));
      const principal = Math.max(0, Math.round((total - dpAmt) * 100) / 100);
      const count = Math.max(1, Number(installmentPlanOpts.months || 1));
      const step = Math.max(1, Number(installmentPlanOpts.period || 1));
      const unit = installmentPlanOpts.unit || 'شهر';
      const rate = Math.max(0, Number(installmentPlanOpts.interestPct || 0));
      const benefitType = installmentPlanOpts.benefitType || 'فائدة بسيطة';
      const totalYears = unit === 'يوم' ? (count * step) / 365 : unit === 'أسبوع' ? (count * step * 7) / 365 : unit === 'سنة' ? count * step : (count * step) / 12;
      const totalInterest = Math.round(
        (benefitType === 'فائدة مركبة'
          ? principal * (Math.pow(1 + rate / 100, totalYears || 1) - 1)
          : principal * (rate / 100) * Math.max(totalYears, 1 / 12)) * 100
      ) / 100;
      const financedAmount = Math.round((principal + totalInterest) * 100) / 100;
      const perInst = Math.round((financedAmount / count) * 100) / 100;
      const principalPer = Math.round((principal / count) * 100) / 100;
      const interestPer = Math.round((totalInterest / count) * 100) / 100;
      const startDate = installmentPlanOpts.startDate || todayIso;

      const calcDue = (idx) => {
        const d = new Date(`${startDate}T00:00:00`);
        if (Number.isNaN(d.getTime())) return startDate;
        if (unit === 'يوم') d.setDate(d.getDate() + idx * step);
        else if (unit === 'أسبوع') d.setDate(d.getDate() + idx * step * 7);
        else if (unit === 'سنة') d.setFullYear(d.getFullYear() + idx * step);
        else d.setMonth(d.getMonth() + idx * step);
        return d.toISOString().slice(0, 10);
      };

      const schedule = Array.from({ length: count }).map((_, idx) => ({
        no: idx + 1,
        dueDate: calcDue(idx),
        principal: principalPer,
        interest: interestPer,
        totalAmount: perInst,
        amount: perInst,
        paidAmount: 0,
        status: 'pending',
        paidDate: '',
      }));

      const cashierLabel = openShift?.cashierName || user?.displayName || user?.username || 'الكاشير';
      await saveInstallmentPlan({
        customerId,
        customerName: customer ? customer.name : t('عميل نقدي (Walk-In)', 'Walk-In Customer'),
        customerPhone: customer?.phone || '',
        invoiceNumber: created.invoiceNumber,
        description: `تقسيط فاتورة كاشير ${created.invoiceNumber}`,
        totalAmount: total,
        downPayment: dpAmt,
        downPaymentMethod: dpAmt > 0 ? installmentPlanOpts.downPaymentMethod || 'نقدي' : '',
        downPaymentDate: dpAmt > 0 ? todayIso : '',
        downPaymentCollectorUid: dpAmt > 0 ? (user?.uid || '') : '',
        downPaymentCollectorName: dpAmt > 0 ? cashierLabel : '',
        downPaymentSource: 'pos_sale',
        branch: resolvedPosBranch,
        interestPct: rate,
        benefitType,
        financedAmount,
        months: count,
        period: step,
        periodUnit: unit,
        monthlyAmount: perInst,
        startDate,
        schedule,
      });
    }

    if (isRepairMode && saveAddonRecord) {
      await saveAddonRecord('repair_jobs', {
        ...(existingJob || {}),
        id: existingJob?.id || `rep-${Date.now()}`,
        jobNumber: assignedJobNumber,
        branch: settings.branchName || 'الفرع الرئيسي',
        customerName: customer ? customer.name : t('عميل نقدي (Walk-In)', 'Walk-In Customer'),
        serviceType: existingJob?.serviceType || 'صيانة',
        brand: repairMeta.brand,
        device: repairMeta.device,
        model: repairMeta.model,
        serialNumber: repairMeta.serialNumber || '—',
        status: repairMeta.status || 'مكتمل',
        dueDate: repairMeta.dueDate || todayIso,
        technician: repairMeta.technician,
        estimatedCost: total,
        problemReported: repairMeta.defects,
        invoiceNumber: created.invoiceNumber,
        createdBy: user?.name || 'admin',
        createdAt: existingJob?.createdAt || todayIso,
      });
      setRepairMeta({
        jobId: '',
        status: 'جاري الصيانة',
        dueDate: todayIso,
        brand: '',
        device: '',
        model: '',
        serialNumber: '',
        technician: user?.name || '',
        securityPin: '',
        defects: '',
      });
    }

    setCart([]);
    setDiscountVal(0);
    setShipping(0);
    setShippingStatus('');
    setPayNote('');
    setShowMultiPayModal(false);
    setShowCreditModal(false);
    setShowInstallmentModal(false);
    setReceiptInvoice(created);

    if (settings.autoPrintPos && !isQuote && !isDraft) {
      printThermalHtml({
        invoice: created,
        settings,
        paperWidth,
        formatMoney,
        portalUrl: getCustomerPortalUrl(created),
        printedBy: user?.displayName || user?.username || user?.email || settings?.ownerName || 'الكاشير',
      });
    }
  };

  // Global USB / Bluetooth Hardware Barcode Scanner (works even when search input is not focused!)
  useBarcodeScanner({
    enabled: scannerEnabled && !showQuickCustomer && !showMultiPayModal && !showCreditModal && !showInstallmentModal,
    onScan: (code) => {
      setLastScannedCode(code);
      const found = matchProductByBarcode(products, code);
      if (found) {
        addToCart(found);
        playScannerBeep(true);
        setSearch('');
        showToast(t(`تمت قراءة الصنف بالباركود: ${found.name}`, `Scanned: ${found.name}`));
      } else {
        playScannerBeep(false);
        showToast(t(`لم يتم العثور على صنف بالباركود: ${code}`, `No product found for barcode: ${code}`), 'error');
      }
    },
  });

  // Keyboard shortcuts (exact Cash Cloud POS shortcuts!)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        barcodeRef.current?.focus();
      } else if (e.shiftKey && e.key.toLowerCase() === 'e' && cart.length > 0) {
        e.preventDefault();
        handleCheckout('نقدي');
      } else if (e.shiftKey && e.key.toLowerCase() === 'm' && cart.length > 0) {
        e.preventDefault();
        setCashTendered(String(total));
        setCardAmount(0);
        setWalletAmount(0);
        setShowMultiPayModal(true);
      } else if (e.shiftKey && e.key.toLowerCase() === 's' && cart.length > 0) {
        e.preventDefault();
        handleHoldSale();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const handleCalcPress = (k) => {
    if (k === 'AC') return setCalcExpr('');
    if (k === 'CE') return setCalcExpr((p) => p.slice(0, -1));
    if (k === '=') {
      const r = safeEvaluateArithmetic(calcExpr);
      setCalcExpr(Number.isFinite(r) ? String(Math.round(r * 1000) / 1000) : 'Error');
      return;
    }
    setCalcExpr((p) => (p === 'Error' ? k : p + k));
  };

  const multiTotalPaid =
    Number(cashTendered || 0) + Number(cardAmount || 0) + Number(walletAmount || 0);
  const changeReturn = Math.max(0, Math.round((multiTotalPaid - total) * 100) / 100);
  const balanceDue = Math.max(0, Math.round((total - multiTotalPaid) * 100) / 100);

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#eef2f6] flex flex-col">
      {/* ================================================================ */}
      {/* EXACT CASH CLOUD /pos/create FULL-SCREEN GRADIENT TOP BAR        */}
      {/* ================================================================ */}
      <header className="min-h-14 gradient-brand-rtl text-white px-2 sm:px-5 pt-[env(safe-area-inset-top)] flex items-center justify-between gap-1.5 sm:gap-2 shadow-md sticky top-0 z-30 no-print">
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onExitPos?.('index')}
            className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer shrink-0"
            title={t('رجوع للنظام', 'Back')}
          >
            <ArrowRight className="w-4 h-4" />
            <span className="hidden sm:inline">{t('رجوع للنظام', 'Back')}</span>
          </button>
          <div className="hidden md:flex items-center gap-2 text-xs font-extrabold bg-white/15 px-3 py-1.5 rounded-xl truncate">
            {isRepairMode && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-black">
                <Wrench className="w-3.5 h-3.5" />
                {t('إدارة قسم الصيانة', 'Repair POS')}
              </span>
            )}
            <div className="inline-flex items-center gap-1 bg-white/15 px-2 py-0.5 rounded-lg">
              <Monitor className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <select
                value={activePosTerminal?.id || ''}
                onChange={(e) => {
                  if (e.target.value === '__manage__') {
                    onExitPos?.('pos-terminals');
                    return;
                  }
                  setSelectedPosId(e.target.value);
                  localStorage.setItem('elmghrabi_active_pos_id', e.target.value);
                }}
                aria-label={t('نقطة البيع النشطة', 'Active POS Terminal')}
                className="bg-transparent text-white font-extrabold text-[11px] outline-none cursor-pointer [&>option]:text-slate-900"
              >
                {allowedPosTerminals.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.code ? `${pt.code} - ` : ''}{pt.name}
                  </option>
                ))}
                <option value="__manage__">⚙ {t('إدارة نقاط البيع السريعة...', 'Manage Express POS...')}</option>
              </select>
            </div>
            <span className="opacity-50">|</span>
            <span>{activePosTerminal?.branch || settings.branchName || 'الفرع الرئيسي (BL0001)'}</span>
            <span className="opacity-50">|</span>
            <span className="font-mono">{new Date().toLocaleDateString('en-GB').replace(/\//g, '-')} • {nowTime}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {isRepairMode && (
            <button
              type="button"
              onClick={() => onExitPos?.('addon-maintenance')}
              className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
            >
              <Wrench className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">{t('لوحة الصيانة والطلبات', 'Repair Dashboard')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!openShift) {
                setForceOpenShiftModal(true);
              } else {
                setShowCloseShiftBox(false);
                setShowRegisterModal(true);
              }
            }}
            className="inline-flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
            title={t('حركة الشفت والنقدية بالجرد', 'Shift Movement & Cash Inventory')}
          >
            <Clock className="w-4 h-4" />
            <span className="hidden lg:inline">
              {openShift
                ? `${openShift.shiftNo} • ${formatMoney(activeShiftMetrics.expectedCash)}`
                : t('بدء شفت جديد بالجرد', 'Start Shift & Count')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowHeldModal(true)}
            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 text-xs font-black cursor-pointer"
          >
            <PauseCircle className="w-4 h-4" />
            <span className="hidden sm:inline">{t('معلقة', 'Held')}</span> ({heldCarts.length})
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowCalc((p) => !p)}
              className="p-1.5 sm:p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              title={t('آلة حاسبة', 'Calculator')}
            >
              <Calculator className="w-4 h-4" />
            </button>
            {showCalc && (
              <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:top-11 sm:end-0 sm:w-56 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-3 z-50">
                <div dir="ltr" className="px-2.5 py-2 mb-2 rounded-xl bg-slate-100 text-end font-mono font-bold text-sm truncate">
                  {calcExpr || '0'}
                </div>
                <div className="grid grid-cols-4 gap-1 text-xs font-extrabold" dir="ltr">
                  {['AC', 'CE', '%', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '='].map((k) => (
                    <button key={k} onClick={() => handleCalcPress(k)} className={`py-1.5 rounded-lg cursor-pointer ${k === '=' ? 'col-span-2 gradient-brand-rtl text-white' : 'bg-slate-100 hover:bg-slate-200'}`}>
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
            title={t('ملء الشاشة', 'Fullscreen')}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <span className="hidden md:inline-block px-2.5 py-1.5 rounded-xl bg-white/15 font-mono text-[11px] font-black">
            🖨️ {paperWidth}
          </span>
        </div>
      </header>

      {/* ================================================================ */}
      {/* MAIN 2-COLUMN FULL-SCREEN POS WORKSPACE                          */}
      {/* ================================================================ */}
      <div className="flex-1 p-2.5 sm:p-4 pb-40 sm:pb-28 lg:pb-24 grid lg:grid-cols-12 gap-3 sm:gap-4 items-stretch max-w-[1600px] w-full min-w-0 mx-auto">
        {/* RIGHT PANEL (58%): Customer, Barcode, Live Cart Table & Totals */}
        <div className="lg:col-span-7 min-w-0 bg-white rounded-2xl border border-slate-200 shadow-xs p-3 sm:p-4 flex flex-col justify-between gap-3">
          <div className="space-y-3">
            {/* Row 1: Customer (+ Quick Add) & Barcode Scanner Input */}
            <div className="grid sm:grid-cols-12 gap-2">
              <div className="sm:col-span-5 flex gap-1">
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold outline-none focus:border-blue-500"
                >
                  <option value="walk-in">{t('عميل نقدي (Walk-In)', 'Walk-In Customer')}</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => setShowQuickCustomer(true)}
                  className="px-2.5 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 cursor-pointer"
                  title={t('إضافة عميل سريع', 'Quick Add Customer')}
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              </div>

              <div className="sm:col-span-7 relative">
                <Barcode className="w-4 h-4 text-emerald-600 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  ref={barcodeRef}
                  data-barcode-input="true"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleBarcodeKeyDown}
                  placeholder={t('امسح الباركود أو اكتب اسم الصنف + Enter (F2)...', 'Scan barcode or type product + Enter (F2)...')}
                  className="w-full ps-9 pe-3 py-2 rounded-xl border-2 border-emerald-200 bg-emerald-50/30 focus:bg-white focus:border-emerald-500 outline-none text-xs font-bold"
                />
              </div>
            </div>

            {/* Row 2: Salon / Hospitality Service Staff & Table/Chair Selector */}
            {(settings?.toggles?.pos_enable_service_staff || settings?.toggles?.pos_enable_service_line || settings?.toggles?.mod_tables || (addonData?.booking_resources || []).length > 0) && (
              <div className="grid sm:grid-cols-2 gap-2">
                <select
                  value={serviceStaffName}
                  onChange={(e) => setServiceStaffName(e.target.value)}
                  className="px-2.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50/40 text-xs font-extrabold outline-none"
                >
                  <option value="">{t('اختر طاقم الخدمة / الأخصائية (اختياري)...', 'Select Service Staff (optional)...')}</option>
                  {(staffMembers || []).map((st) => (
                    <option key={st.id || st.name} value={st.name || st.displayName}>{st.name || st.displayName}</option>
                  ))}
                  {(addonData?.booking_staff || []).map((bs) => (
                    <option key={bs.id || bs.name} value={bs.name}>{bs.name}</option>
                  ))}
                </select>
                <select
                  value={serviceTableName}
                  onChange={(e) => setServiceTableName(e.target.value)}
                  className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/40 text-xs font-extrabold outline-none"
                >
                  <option value="">{t('اختر الجناح / الكرسي / الطاولة (اختياري)...', 'Select Suite / Chair / Table (optional)...')}</option>
                  {(addonData?.booking_resources || []).map((rs) => (
                    <option key={rs.id || rs.name} value={rs.name}>{rs.name} ({rs.type || 'جناح'})</option>
                  ))}
                  {(addonData?.hms_rooms || []).map((rm) => (
                    <option key={rm.id} value={rm.typeName || rm.name}>{rm.typeName || rm.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Row 2: Price Group Selector */}
            {isRepairMode && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/50 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setRepairDrawerOpen((p) => !p)}
                  className="w-full px-3.5 py-2 bg-gradient-to-l from-blue-600 to-emerald-600 text-white text-xs font-black flex items-center justify-between cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5" />
                    {t('بيانات الصيانة والإصلاح (تُربط تلقائياً بالفاتورة وطلبات الصيانة)', 'Repair Details (Auto-linked to Invoice & Job Sheets)')}
                  </span>
                  <ChevronDown className={`w-4 h-4 transition ${repairDrawerOpen ? 'rotate-180' : ''}`} />
                </button>
                {repairDrawerOpen && (
                  <div className="p-3 grid sm:grid-cols-4 gap-2 text-xs">
                    <div className="sm:col-span-2">
                      <select
                        value={repairMeta.jobId}
                        onChange={(e) => {
                          const job = repairJobs.find((j) => j.id === e.target.value);
                          if (!job) {
                            setRepairMeta((m) => ({ ...m, jobId: '' }));
                            return;
                          }
                          const matchedCust = customers.find((c) => c.name === job.customerName);
                          if (matchedCust) setCustomerId(matchedCust.id);
                          setRepairMeta({
                            jobId: job.id,
                            status: job.status || 'جاري الصيانة',
                            dueDate: job.dueDate || todayIso,
                            brand: job.brand || '',
                            device: job.device || '',
                            model: job.model || '',
                            serialNumber: job.serialNumber || '',
                            technician: job.technician || user?.name || '',
                            securityPin: job.securityPin || '',
                            defects: job.problemReported || '',
                          });
                          if (Number(job.estimatedCost || 0) > 0 && cart.length === 0) {
                            setCart([
                              {
                                productId: `rep-srv-${job.id}`,
                                name: `خدمة ${job.serviceType || 'صيانة'}: ${job.device || ''} ${job.model || ''}`.trim(),
                                sku: job.jobNumber,
                                price: Number(job.estimatedCost),
                                qty: 1,
                              },
                            ]);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                      >
                        <option value="">{t('ربط بطلب صيانة مفتوح (أو إصلاح فوري جديد)', 'Link existing Job Sheet (or new)')}</option>
                        {repairJobs.map((j) => (
                          <option key={j.id} value={j.id}>
                            {j.jobNumber} — {j.customerName} ({j.device} {j.model})
                          </option>
                        ))}
                      </select>
                    </div>
                    <select
                      value={repairMeta.status}
                      onChange={(e) => setRepairMeta({ ...repairMeta, status: e.target.value })}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                    >
                      <option value="قيد الفحص">قيد الفحص</option>
                      <option value="جاري الصيانة">جاري الصيانة</option>
                      <option value="بانتظار قطع غيار">بانتظار قطع غيار</option>
                      <option value="جاهز للتسليم">جاهز للتسليم</option>
                      <option value="مكتمل">مكتمل</option>
                    </select>
                    <input
                      type="date"
                      value={repairMeta.dueDate}
                      onChange={(e) => setRepairMeta({ ...repairMeta, dueDate: e.target.value })}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white"
                      title={t('تاريخ التسليم المتوقع', 'Due Date')}
                    />
                    <input
                      placeholder={t('الماركة (Samsung / Apple)', 'Brand')}
                      value={repairMeta.brand}
                      onChange={(e) => setRepairMeta({ ...repairMeta, brand: e.target.value })}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white"
                    />
                    <input
                      placeholder={t('الجهاز (موبايل / لابتوب)', 'Device')}
                      value={repairMeta.device}
                      onChange={(e) => setRepairMeta({ ...repairMeta, device: e.target.value })}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white"
                    />
                    <input
                      placeholder={t('الموديل', 'Model')}
                      value={repairMeta.model}
                      onChange={(e) => setRepairMeta({ ...repairMeta, model: e.target.value })}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white"
                    />
                    <input
                      placeholder={t('الرقم التسلسلي S/N *', 'Serial Number *')}
                      value={repairMeta.serialNumber}
                      onChange={(e) => setRepairMeta({ ...repairMeta, serialNumber: e.target.value })}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-mono"
                    />
                    <select
                      value={repairMeta.technician}
                      onChange={(e) => setRepairMeta({ ...repairMeta, technician: e.target.value })}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                    >
                      <option value={user?.name || 'الفني'}>{user?.name || 'الفني'}</option>
                      {(staffMembers || []).map((st) => (
                        <option key={st.id} value={st.name}>{st.name}</option>
                      ))}
                    </select>
                    <input
                      placeholder={t('رمز الأمان / النمط', 'Security PIN')}
                      value={repairMeta.securityPin}
                      onChange={(e) => setRepairMeta({ ...repairMeta, securityPin: e.target.value })}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-mono"
                    />
                    <input
                      placeholder={t('وصف العطل والملاحظات...', 'Problem reported / defects...')}
                      value={repairMeta.defects}
                      onChange={(e) => setRepairMeta({ ...repairMeta, defects: e.target.value })}
                      className="sm:col-span-2 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-bold text-slate-500">{t('مجموعة السعر:', 'Price Group:')}</span>
                {[
                  { id: 'default', label: t('قطاعي (افتراضي)', 'Default') },
                  { id: 'wholesale', label: t('جملة (-10%)', 'Wholesale') },
                  { id: 'vip', label: t('VIP (-15%)', 'VIP') },
                ].map((pg) => (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() => setPriceGroup(pg.id)}
                    className={`px-2.5 py-1 rounded-lg font-extrabold cursor-pointer ${
                      priceGroup === pg.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {pg.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setScannerEnabled((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer transition ${
                    scannerEnabled
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${scannerEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                  {scannerEnabled
                    ? t('قارئ الباركود USB/بلوتوث: جاهز تلقائياً', 'Barcode Scanner: Auto Ready')
                    : t('قارئ الباركود: متوقف', 'Barcode Scanner: Off')}
                  {lastScannedCode && scannerEnabled && (
                    <span className="font-mono text-[10px] text-emerald-800">({lastScannedCode})</span>
                  )}
                </button>
                <span className="text-[11px] font-bold text-slate-400">
                  {t('F2 باركود • Shift+E نقدي • Shift+M متعدد', 'F2 Barcode • Shift+E Cash • Shift+M Multi')}
                </span>
              </div>
            </div>

            {/* Scrollable Cart Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="max-h-[340px] min-h-[240px] overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 text-slate-600 sticky top-0">
                    <tr>
                      <th className="px-3 py-2.5 text-start">{t('الصنف', 'Product')}</th>
                      <th className="px-2 py-2.5 text-center">{t('الكمية', 'Qty')}</th>
                      <th className="px-2 py-2.5 text-center">{t('سعر الوحدة', 'Price')}</th>
                      <th className="px-3 py-2.5 text-end">{t('المجموع', 'Subtotal')}</th>
                      <th className="px-2 py-2.5 text-center">×</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cart.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-16 text-center text-slate-400 font-bold">
                          <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-30" />
                          {t('اضغط على الأصناف يساراً أو امسح الباركود لبدء الفاتورة', 'Click products or scan barcode to start')}
                        </td>
                      </tr>
                    ) : (
                      cart.map((item) => (
                        <tr key={item.productId} className="hover:bg-blue-50/40">
                          <td className="px-3 py-2 font-extrabold text-slate-900">
                            <div>{item.name}</div>
                            <div className="text-[10px] font-mono text-slate-400">{item.sku}</div>
                          </td>
                          <td className="px-2 py-2">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => updateQty(item.productId, -1)} className="w-6 h-6 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center cursor-pointer"><Minus className="w-3 h-3" /></button>
                              <span className="w-7 text-center font-black text-sm">{item.qty}</span>
                              <button onClick={() => updateQty(item.productId, 1)} className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
                            </div>
                          </td>
                          <td className="px-2 py-2 text-center">
                            <input
                              type="number"
                              value={item.price}
                              onChange={(e) => updatePrice(item.productId, e.target.value)}
                              className="w-20 px-1.5 py-1 rounded-lg border border-slate-200 text-center font-bold outline-none focus:border-blue-500"
                            />
                          </td>
                          <td className="px-3 py-2 text-end font-black text-blue-700">
                            {formatMoney(item.price * item.qty)}
                          </td>
                          <td className="px-2 py-2 text-center">
                            <button onClick={() => setCart((p) => p.filter((x) => x.productId !== item.productId))} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer">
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
          </div>

          {/* Compact Cart Count Footer (Full Breakdown lives in the Expandable Bottom Drawer) */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-bold">
            <span>{t('إجمالي الكمية:', 'Total Qty:')} <b className="text-slate-900">{cart.reduce((s, i) => s + i.qty, 0)}</b></span>
            <button
              type="button"
              onClick={() => setBottomExpanded((e) => !e)}
              className="text-blue-600 hover:underline font-extrabold cursor-pointer"
            >
              {bottomExpanded ? t('إخفاء تفاصيل الخصم والشحن ▼', 'Hide Details ▼') : t('تعديل الخصم والضريبة والشحن ▲', 'Edit Discount, VAT & Shipping ▲')}
            </button>
          </div>
        </div>

        {/* LEFT PANEL (42%): Category Pills + Visual Product Grid */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  category === cat ? 'gradient-brand-rtl text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? t('كل التصنيفات', 'All') : cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 overflow-y-auto max-h-[470px] pe-0.5">
            {filteredProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => addToCart(product)}
                className="text-start rounded-2xl border border-slate-200 hover:border-emerald-500 hover:shadow-md bg-slate-50/40 hover:bg-white p-3 flex flex-col justify-between gap-2 transition cursor-pointer"
              >
                <div>
                  {product.image && (
                    <div className="w-full h-20 rounded-xl overflow-hidden mb-2 bg-white border border-slate-200/80">
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-500">
                      {product.sku}
                    </span>
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${product.stock <= (product.minStock || 5) ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                      {product.stock >= 999 ? '∞' : product.stock}
                    </span>
                  </div>
                  <div className="font-extrabold text-xs text-slate-900 line-clamp-2 leading-snug">
                    {product.name}
                  </div>
                </div>
                <div className="pt-1.5 border-t border-slate-200/70 flex items-center justify-between">
                  <span className="font-black text-blue-600 text-xs">
                    {formatMoney(getPriceForGroup(product.salePrice))}
                  </span>
                  <span className="w-5 h-5 rounded-md bg-emerald-500 text-white flex items-center justify-center">
                    <Plus className="w-3 h-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* EXACT CASH CLOUD EXPANDABLE BOTTOM POS DOCK WITH UPWARD ARROW    */}
      {/* ================================================================ */}
      <footer className="fixed bottom-0 inset-x-0 bg-white border-t-2 border-emerald-500/40 shadow-[0_-10px_35px_rgba(15,23,42,0.14)] z-30 no-print pb-[env(safe-area-inset-bottom)]">
        {/* Centered Upward/Downward Toggle Arrow Handle (Exact Cash Cloud POS handle) */}
        <div className="flex justify-center -mt-4">
          <button
            type="button"
            onClick={() => setBottomExpanded((e) => !e)}
            className="inline-flex items-center gap-1.5 px-5 py-1 rounded-full gradient-brand-rtl text-white text-[11px] font-black shadow-md border-2 border-white hover:scale-105 transition cursor-pointer"
            title={bottomExpanded ? t('طي تفاصيل الفاتورة', 'Collapse Summary') : t('توسيع تفاصيل الكمية والخصم والضريبة والشحن', 'Expand Summary')}
          >
            {bottomExpanded ? (
              <>
                <ChevronDown className="w-4 h-4" />
                <span>{t('إخفاء التفاصيل', 'Hide Details')}</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-4 h-4 animate-bounce" />
                <span>{t('الكمية • المجموع • الخصم • الضريبة • الشحن', 'Qty • Subtotal • Discount • Tax • Shipping')}</span>
              </>
            )}
          </button>
        </div>

        {/* Expandable Upward Breakdown Drawer */}
        {bottomExpanded && (
          <div className="max-w-[1600px] mx-auto px-3 sm:px-5 pt-3 pb-2 border-b border-slate-200 bg-slate-50/90">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs items-end">
              <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                <div className="text-[10px] font-bold text-slate-500">{t('الكمية (الأصناف)', 'Items / Qty')}</div>
                <div className="text-base font-black text-slate-900 mt-0.5">
                  {cart.reduce((s, i) => s + i.qty, 0)} <span className="text-[11px] text-slate-400 font-bold">({cart.length} {t('صنف', 'lines')})</span>
                </div>
              </div>

              <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                <div className="text-[10px] font-bold text-slate-500">{t('المجموع الفرعي', 'Subtotal')}</div>
                <div className="text-base font-black text-blue-700 mt-0.5">{formatMoney(subtotal)}</div>
              </div>

              <div className="bg-white rounded-xl p-2 border border-slate-200">
                <label className="block text-[10px] font-bold text-rose-600 mb-1">{t('الخصم (-)', 'Discount (-)')}</label>
                <div className="flex">
                  <input
                    type="number"
                    min="0"
                    value={discountVal}
                    onChange={(e) => setDiscountVal(e.target.value)}
                    className="w-full px-2 py-1 rounded-s-lg border border-slate-200 font-black text-xs outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setDiscountType(discountType === 'fixed' ? 'percent' : 'fixed')}
                    className="px-2.5 rounded-e-lg bg-slate-200 hover:bg-slate-300 font-black cursor-pointer"
                  >
                    {discountType === 'fixed' ? '$' : '%'}
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                <div className="text-[10px] font-bold text-slate-500">{t(`الضريبة (${settings.vatRate || 0}%)`, `VAT (${settings.vatRate || 0}%)`)}</div>
                <div className="text-base font-black text-emerald-700 mt-0.5">{formatMoney(vatAmount)}</div>
              </div>

              <div className="bg-white rounded-xl p-2 border border-slate-200 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 flex items-center gap-1">
                  <Truck className="w-3 h-3 text-blue-600" /> {t('الشحن والتوصيل (+)', 'Shipping (+)')}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min="0"
                    value={shipping}
                    onChange={(e) => setShipping(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1 rounded-lg border border-slate-200 font-black text-xs outline-none focus:border-blue-500"
                  />
                  <select
                    value={shippingStatus}
                    onChange={(e) => setShippingStatus(e.target.value)}
                    className="w-full px-1.5 py-1 rounded-lg border border-slate-200 font-bold text-[10px] bg-slate-50 outline-none focus:border-blue-500"
                    title={t('حالة الشحن والتوصيل', 'Shipping Status')}
                  >
                    <option value="">{t('تجاهل (بدون شحن)', 'Ignore Shipping')}</option>
                    {SHIPPING_STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>{t(s.ar, s.en)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl p-2.5 bg-slate-900 text-white">
                <div className="text-[10px] font-bold text-emerald-300">{t('الإجمالي النهائي', 'Grand Total')}</div>
                <div className="text-base font-black text-emerald-400 mt-0.5">{formatMoney(total)}</div>
              </div>
            </div>
          </div>
        )}

        <div className="max-w-[1600px] mx-auto px-2.5 sm:px-5 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {!(Boolean(settings?.toggles?.pos_hide_draft) || (!isCompanyAdmin && hasPermission('pos.hide_draft'))) && (
              <button
                type="button"
                onClick={() => handleCheckout('مسودة')}
                className="px-3 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold shadow-xs cursor-pointer transition"
              >
                {t('مسودة', 'Draft')}
              </button>
            )}
            {!(Boolean(settings?.toggles?.pos_disable_quotation) || (!isCompanyAdmin && hasPermission('pos.disable_quotation'))) && (
              <button
                type="button"
                onClick={() => handleCheckout('عرض سعر')}
                className="px-3 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-extrabold shadow-xs cursor-pointer transition"
              >
                {t('عرض سعر', 'Quotation')}
              </button>
            )}
            {!(Boolean(settings?.toggles?.pos_hide_suspend) || (!isCompanyAdmin && hasPermission('pos.hide_suspend'))) && (
              <button
                type="button"
                onClick={handleHoldSale}
                className="px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow-xs cursor-pointer transition"
              >
                {t('تعليق', 'Suspend')}
              </button>
            )}
            {canCreditSale && (
              <button
                type="button"
                onClick={() => {
                  if (cart.length === 0) {
                    showToast(t('أضف صنفاً واحداً على الأقل لإصدار فاتورة آجل', 'Add at least one product first'), 'info');
                    return;
                  }
                  setCreditPaid('0');
                  setShowCreditModal(true);
                }}
                className="px-3 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-xs cursor-pointer transition"
              >
                {t('بيع آجل', 'Credit Sale')}
              </button>
            )}
            {canInstallmentSale && (
              <button
                type="button"
                onClick={() => {
                  if (cart.length === 0) {
                    showToast(t('أضف صنفاً واحداً على الأقل لإصدار فاتورة قسط', 'Add at least one product first'), 'info');
                    return;
                  }
                  const savedSystems = Array.isArray(addonData?.installment_systems) ? addonData.installment_systems : [];
                  const firstSys = savedSystems[0];
                  setInstForm({
                    systemId: firstSys?.id || '',
                    downPayment: '0',
                    downPaymentMethod: 'نقدي',
                    months: String(firstSys?.number || 6),
                    period: String(firstSys?.period || 1),
                    unit: firstSys?.type || 'شهر',
                    interestPct: String(firstSys?.benefit ?? 0),
                    benefitType: firstSys?.benefitType || 'فائدة بسيطة',
                    startDate: todayIso,
                    note: '',
                  });
                  setShowInstallmentModal(true);
                }}
                className="px-3 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold shadow-xs inline-flex items-center gap-1 cursor-pointer transition"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                {t('بيع بالتقسيط', 'Installment Sale')}
              </button>
            )}
            {!(Boolean(settings?.toggles?.pos_disable_card) || (!isCompanyAdmin && hasPermission('pos.disable_card'))) && (
              <button
                type="button"
                onClick={() => handleCheckout('بطاقة / شبكة')}
                className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs inline-flex items-center gap-1 cursor-pointer transition"
              >
                <CreditCard className="w-3.5 h-3.5" />
                {t('بطاقة / شبكة', 'Card')}
              </button>
            )}
            {!(Boolean(settings?.toggles?.pos_hide_multi_pay) || (!isCompanyAdmin && hasPermission('pos.hide_multi_pay'))) && (
              <button
                type="button"
                onClick={() => {
                  if (cart.length === 0) {
                    showToast(t('أضف صنفاً واحداً على الأقل لفتح الدفع المتعدد', 'Add at least one product first'), 'info');
                    return;
                  }
                  setCashTendered(String(total));
                  setCardAmount(0);
                  setWalletAmount(0);
                  setShowMultiPayModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold shadow-xs cursor-pointer transition"
              >
                {t('دفع متعدد', 'Multiple Pay')}
              </button>
            )}
            {!(Boolean(settings?.toggles?.pos_hide_cash) || (!isCompanyAdmin && hasPermission('pos.hide_cash'))) && (
              <button
                type="button"
                onClick={() => handleCheckout('نقدي')}
                className="px-5 py-2.5 rounded-xl gradient-brand-rtl hover:opacity-95 text-white text-xs sm:text-sm font-black shadow-md inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Banknote className="w-4 h-4" />
                {t('دفع نقدي سريع', 'Express Cash')}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCart([]);
                setDiscountVal(0);
                setShipping(0);
                setShippingStatus('');
              }}
              className="px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t('إلغاء', 'Cancel')}
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-end">
              <div className="text-[10px] font-bold text-emerald-700">{t('الإجمالي المستحق', 'Total Payable')}</div>
              <div className="text-base font-black text-emerald-800 leading-tight">{formatMoney(total)}</div>
            </div>
            <button
              type="button"
              onClick={() => setShowRecentModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs cursor-pointer transition"
            >
              <History className="w-4 h-4" />
              {t('المعاملات الأخيرة', 'Recent Transactions')}
            </button>
          </div>
        </div>
      </footer>

      {/* MULTIPLE PAY MODAL (Exact Cash Cloud Split Payment + Change Return) */}
      {showMultiPayModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900">{t('الدفع المتعدد وحاسبة الباقي', 'Multiple Payment & Change Return')}</h3>
              <button onClick={() => setShowMultiPayModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('نقداً (كاش)', 'Cash')}</label>
                <input type="number" min="0" value={cashTendered} onChange={(e) => setCashTendered(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-emerald-700" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('بطاقة / شبكة', 'Card')}</label>
                <input type="number" min="0" value={cardAmount} onChange={(e) => setCardAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-blue-700" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('محفظة / إنستاباي', 'Wallet')}</label>
                <input type="number" min="0" value={walletAmount} onChange={(e) => setWalletAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-indigo-700" />
              </div>
            </div>
            <input value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder={t('ملاحظة الدفع (اختياري)...', 'Payment note...')} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <div className="grid grid-cols-3 gap-2 text-center bg-slate-900 text-white rounded-2xl p-3.5 text-xs">
              <div>
                <div className="text-slate-400">{t('المطلوب', 'Payable')}</div>
                <div className="text-base font-black">{formatMoney(total)}</div>
              </div>
              <div>
                <div className="text-emerald-300">{t('الباقي للعميل', 'Change Return')}</div>
                <div className="text-base font-black text-emerald-400">{formatMoney(changeReturn)}</div>
              </div>
              <div>
                <div className="text-rose-300">{t('المتبقي آجل', 'Balance Due')}</div>
                <div className="text-base font-black text-rose-400">{formatMoney(balanceDue)}</div>
              </div>
            </div>
            {canInstallmentSale && balanceDue > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowMultiPayModal(false);
                  setInstForm((p) => ({
                    ...p,
                    downPayment: String(Math.min(total, multiTotalPaid)),
                    downPaymentMethod: Number(cashTendered || 0) >= Number(cardAmount || 0) ? 'نقدي' : 'بطاقة / شبكة',
                    startDate: todayIso,
                    note: payNote,
                  }));
                  setShowInstallmentModal(true);
                }}
                className="w-full py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                {t('جدولة وتوزيع المتبقي كأقساط ←', 'Schedule Remaining Balance as Installments ←')}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleCheckout('دفع متعدد', multiTotalPaid)}
              className="w-full py-3 rounded-xl gradient-brand-rtl text-white font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {t('إتمام الدفع وطباعة الإيصال', 'Finalize Payment & Print')}
            </button>
          </div>
        </div>
      )}

      {/* QUICK ADD CUSTOMER MODAL */}
      {showQuickCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-sm">{t('إضافة عميل سريع', 'Quick Add Customer')}</h3>
              <button onClick={() => setShowQuickCustomer(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const saved = await saveContact({ type: 'customer', ...qcForm, balance: 0 });
                setCustomerId(saved.id);
                setQcForm({ name: '', phone: '', city: 'القاهرة' });
                setShowQuickCustomer(false);
              }}
              className="space-y-2.5"
            >
              <input required placeholder={t('اسم العميل *', 'Name *')} value={qcForm.name} onChange={(e) => setQcForm({ ...qcForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required placeholder={t('رقم الهاتف *', 'Phone *')} value={qcForm.phone} onChange={(e) => setQcForm({ ...qcForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ واختيار العميل', 'Save & Select')}</button>
            </form>
          </div>
        </div>
      )}

      {/* RECENT TRANSACTIONS MODAL */}
      {showRecentModal && (() => {
        const rq = recentInvSearch.trim().toLowerCase();
        const modalList = rq && canCrossShiftLookup
          ? invoices.filter(
              (inv) =>
                (inv.invoiceNumber || '').toLowerCase().includes(rq) ||
                (inv.customerName || '').toLowerCase().includes(rq)
            )
          : isManagerView
          ? invoices.slice(0, 15)
          : (openShift ? activeShiftMetrics.shiftInvoices : []).slice(0, 15);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                <h3 className="font-black text-sm">{t('المعاملات الأخيرة / البحث برقم الفاتورة للمرتجع', 'Recent POS Transactions')}</h3>
                <button onClick={() => setShowRecentModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              {canCrossShiftLookup && (
                <input
                  value={recentInvSearch}
                  onChange={(e) => setRecentInvSearch(e.target.value)}
                  placeholder={t('ابحث برقم الفاتورة من أي شيفت لإرجاعها والتحكم بها...', 'Search invoice # from any shift to return...')}
                  className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/40 text-xs font-bold outline-none focus:border-indigo-500"
                />
              )}
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {modalList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 font-bold">
                    {t('لا توجد فواتير مطابقة', 'No matching transactions')}
                  </div>
                ) : (
                  modalList.map((inv) => (
                    <div key={inv.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                      <div className="min-w-0">
                        <div className="font-black text-blue-700 truncate">
                          {inv.invoiceNumber} — {inv.customerName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {inv.date} • {inv.paymentMethod} • {t('البائع:', 'By:')} {inv.cashierName || '—'}
                          {inv.shiftNo ? ` (${inv.shiftNo})` : ''}
                        </div>
                        {inv.status === 'returned' && inv.returnedByName && (
                          <div className="text-[10px] font-bold text-rose-600">
                            {t('المرتجع بواسطة:', 'Returned by:')} {inv.returnedByName}
                            {inv.returnedInShiftNo ? ` (${inv.returnedInShiftNo})` : ''}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-black">
                          {inv.status === 'returned'
                            ? <span className="text-rose-600">{t('مرتجع / ملغاة', 'Returned')}</span>
                            : formatMoney(inv.total)}
                        </span>
                        {inv.status !== 'returned' && inv.status !== 'quotation' && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (
                                window.confirm(
                                  t(
                                    `هل تريد عمل ارتجاع وإلغاء الفاتورة ${inv.invoiceNumber} وإرجاع الكميات والحسابات لأصلها؟`,
                                    `Return & cancel invoice ${inv.invoiceNumber}?`
                                  )
                                )
                              ) {
                                await returnInvoice(inv);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                            title={t('ارتجاع وإلغاء الفاتورة', 'Return & Cancel')}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setShowRecentModal(false);
                            setReceiptInvoice(inv);
                          }}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* REGISTER SHIFT MOVEMENT & CASH INVENTORY MODAL (حركة الشفت والنقدية بالجرد) */}
      {showRegisterModal && openShift && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-3.5 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  {t('حركة الشفت والنقدية بالجرد', 'Shift Movement & Cash Inventory')}
                </h3>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {openShift.shiftNo} • {openShift.cashierName} • {openShift.branch} ({openShift.openedTimeLabel})
                </div>
              </div>
              <button onClick={() => setShowRegisterModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="space-y-2 bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80">
              <div className="flex justify-between"><span>{t('العهدة الافتتاحية بالدرج:', 'Opening Cash:')}</span><b>{formatMoney(openShift.openingCash)}</b></div>
              <div className="flex justify-between"><span>{t('عدد فواتير الشفت:', 'Shift Invoices:')}</span><b>{activeShiftMetrics.shiftInvoices.length}</b></div>
              <div className="flex justify-between"><span>{t('مبيعات نقدي (كاش):', 'Cash Sales:')}</span><b className="text-emerald-700">+{formatMoney(activeShiftMetrics.cashSales)}</b></div>
              <div className="flex justify-between"><span>{t('مبيعات بطاقة / تحويل:', 'Card / Bank Sales:')}</span><b className="text-blue-700">{formatMoney(activeShiftMetrics.cardSales)}</b></div>
              {canSeeShiftCredit && (
                <div className="flex justify-between"><span>{t('مبيعات آجل:', 'Credit Sales:')}</span><b className="text-amber-700">{formatMoney(activeShiftMetrics.creditSales)}</b></div>
              )}
              <div className="flex justify-between"><span>{t('مصروفات خلال الشفت:', 'Shift Expenses:')}</span><b className="text-rose-600">-{formatMoney(activeShiftMetrics.totalExpenses)}</b></div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-black text-sm">
                <span>{t('النقدية المتوقعة بالدرج (الجرد):', 'Expected Drawer Cash:')}</span>
                <span className="text-emerald-700">{formatMoney(activeShiftMetrics.expectedCash)}</span>
              </div>
            </div>

            {!showCloseShiftBox ? (
              <div className="flex justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  {t('متابعة البيع', 'Continue Selling')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClosingShiftCash(String(activeShiftMetrics.expectedCash));
                    setShowCloseShiftBox(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer"
                >
                  {t('إغلاق وجرد الشفت الآن', 'Close & Reconcile Shift')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleClosePosShift} className="space-y-2.5 border-t border-slate-100 pt-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t('النقدية الفعلية بالدرج بعد الجرد *', 'Actual Counted Cash in Drawer *')}
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="any"
                    value={closingShiftCash}
                    onChange={(e) => setClosingShiftCash(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-emerald-400 bg-white text-sm font-black text-emerald-700 text-center outline-none"
                  />
                </div>
                {closingShiftCash !== '' && (
                  <div className={`p-2 rounded-xl font-black text-center ${
                    Number(closingShiftCash) - activeShiftMetrics.expectedCash === 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : Number(closingShiftCash) - activeShiftMetrics.expectedCash > 0
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}>
                    {t('الفرق (عجز / زيادة):', 'Variance:')}{' '}
                    {formatMoney(Math.round((Number(closingShiftCash) - activeShiftMetrics.expectedCash) * 100) / 100)}
                  </div>
                )}
                <input
                  value={closingShiftNote}
                  onChange={(e) => setClosingShiftNote(e.target.value)}
                  placeholder={t('ملاحظات جرد وإغلاق الشفت...', 'Closing count note...')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowCloseShiftBox(false)} className="px-3.5 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">
                    {t('رجوع', 'Back')}
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-rose-600 text-white font-extrabold cursor-pointer">
                    {t('تأكيد الإغلاق والجرد', 'Confirm Close')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* NEW SHIFT START & CASH INVENTORY PROMPT MODAL (رسالة حركة الشفت والنقدية بالجرد عند بدء شفت جديد) */}
      {showNewShiftPrompt && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form
            onSubmit={handleStartNewPosShift}
            className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border-t-4 border-t-emerald-600 space-y-4 text-xs max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black mb-1">
                  <Banknote className="w-3 h-3" />
                  {t('بداية شفت جديد للكاشير', 'New Cashier Shift Setup')}
                </span>
                <h3 className="font-black text-base text-slate-900">
                  {t('رسالة حركة الشفت والنقدية بالجرد', 'Shift Movement & Cash Opening Inventory')}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isManagerView
                    ? t(
                        'راجع رصيد الصندوق واستلم العهدة الافتتاحية بالجرد قبل بدء عمليات الكاشير.',
                        'Review last shift handover & count opening cash inventory before starting POS sales.'
                      )
                    : t(
                        'سجل العهدة الافتتاحية بالدرج لجرد وبدء الشفت الخاص بك فقط.',
                        'Enter your opening drawer cash inventory to start your personal shift.'
                      )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setForceOpenShiftModal(false);
                  setShiftPromptDismissed(true);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
                title={t('إغلاق', 'Close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Handover Summary from Last Closed Shift (Managers Only) */}
            {isManagerView && lastClosedShift && (
              <div className="rounded-2xl bg-blue-50/70 border border-blue-200/80 p-3.5 space-y-2">
                <div className="flex items-center justify-between font-black text-blue-900">
                  <span>{t('ملخص آخر شفت مغلق (استلام العهدة بالجرد):', 'Last Closed Shift Handover:')}</span>
                  <span className="font-mono text-[11px]">{lastClosedShift.shiftNo} • {lastClosedShift.date}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="bg-white rounded-xl p-2 border border-blue-100">
                    <span className="text-slate-400 block">{t('الكاشير السابق', 'Last Cashier')}</span>
                    <b className="text-slate-800 truncate block">{lastClosedShift.cashierName}</b>
                  </div>
                  <div className="bg-white rounded-xl p-2 border border-blue-100">
                    <span className="text-slate-400 block">{t('مبيعات النقدي', 'Cash Sales')}</span>
                    <b className="text-emerald-700">{formatMoney(lastClosedShift.cashSales || 0)}</b>
                  </div>
                  <div className="bg-white rounded-xl p-2 border border-blue-100">
                    <span className="text-slate-400 block">{t('المتوقع بالجرد', 'Expected')}</span>
                    <b className="text-blue-700">{formatMoney(lastClosedShift.expectedCash || 0)}</b>
                  </div>
                  <div className="bg-white rounded-xl p-2 border border-blue-100">
                    <span className="text-slate-400 block">{t('الفعلي المستلم', 'Actual Counted')}</span>
                    <b className="text-slate-900">{formatMoney(lastClosedShift.actualCash || 0)}</b>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-bold text-slate-600">
                    {t('فرق الجرد السابق:', 'Previous Variance:')}{' '}
                    <b className={(lastClosedShift.variance || 0) < 0 ? 'text-rose-600' : 'text-emerald-700'}>
                      {formatMoney(lastClosedShift.variance || 0)}
                    </b>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setShiftStartForm((p) => ({
                        ...p,
                        openingCash: String(lastClosedShift.actualCash ?? lastClosedShift.expectedCash ?? 0),
                      }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-black cursor-pointer"
                  >
                    {t('استلام نفس الرصيد الفعلي كعهدة افتتاحية', 'Carry Over Actual Cash')}
                  </button>
                </div>
              </div>
            )}

            {/* Cashier Info & Shift Options */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الكاشير / الموظف:', 'Cashier:')}</label>
                <input
                  readOnly
                  value={user?.displayName || user?.username || 'الكاشير'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('فترة الشفت:', 'Shift Type:')}</label>
                <select
                  value={shiftStartForm.shiftType}
                  onChange={(e) => setShiftStartForm((p) => ({ ...p, shiftType: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold bg-white"
                >
                  <option>الشيفت الصباحي</option>
                  <option>الشيفت المسائي</option>
                  <option>الشيفت الليلي</option>
                </select>
              </div>
              {branchesForShift.length > 1 && (
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">{t('الفرع / نقطة البيع:', 'Branch / Register:')}</label>
                  <select
                    value={shiftStartForm.branch || branchesForShift[0]}
                    onChange={(e) => setShiftStartForm((p) => ({ ...p, branch: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold bg-white"
                  >
                    {branchesForShift.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Opening Cash Amount + Optional Cash Denominations Counter */}
            <div className="space-y-2 rounded-2xl bg-emerald-50/60 border border-emerald-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <label className="font-black text-emerald-900">
                  {t('النقدية الافتتاحية بالدرج عند بدء الشفت (بالجرد) *', 'Opening Cash in Drawer (Counted) *')}
                </label>
                <button
                  type="button"
                  onClick={() => setShowDenoms((p) => !p)}
                  className="text-[11px] font-black text-blue-700 hover:underline cursor-pointer"
                >
                  {showDenoms ? t('إخفاء حاسبة الفئات ▲', 'Hide Bills ▲') : t('جرد بالفئات النقدية (200/100/50...) ▼', 'Count by Cash Bills ▼')}
                </button>
              </div>
              <input
                required
                type="number"
                min="0"
                step="any"
                autoFocus
                value={shiftStartForm.openingCash}
                onChange={(e) => setShiftStartForm((p) => ({ ...p, openingCash: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border-2 border-emerald-400 bg-white text-lg font-black text-emerald-700 text-center outline-none"
              />

              {showDenoms && (
                <div className="grid grid-cols-3 gap-2 pt-2">
                  {[200, 100, 50, 20, 10, 5].map((bill) => (
                    <div key={bill} className="bg-white rounded-xl border border-emerald-200 p-2 flex items-center justify-between gap-1.5">
                      <span className="font-black text-slate-700">{bill} ×</span>
                      <input
                        type="number"
                        min="0"
                        value={denomCounts[bill]}
                        onChange={(e) => updateDenomCount(bill, e.target.value)}
                        placeholder="0"
                        className="w-14 px-1.5 py-1 rounded-lg border border-slate-200 text-center font-mono font-bold"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <input
              value={shiftStartForm.notes}
              onChange={(e) => setShiftStartForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder={t('ملاحظات استلام الصندوق والجرد (اختياري)...', 'Opening handover notes (optional)...')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onExitPos?.('index')}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer"
              >
                {t('العودة للنظام', 'Back to System')}
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-black shadow-md cursor-pointer"
              >
                {t('تأكيد الجرد وبدء الشفت الآن', 'Confirm Inventory & Start Shift')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUSPENDED SALES MODAL */}
      {showHeldModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-sm">{t('المبيعات المعلقة (Suspended)', 'Suspended Sales')}</h3>
              <button onClick={() => setShowHeldModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            {heldCarts.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 font-bold">{t('لا توجد فواتير معلقة', 'No suspended sales')}</div>
            ) : (
              heldCarts.map((h) => (
                <div key={h.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-black">{h.items.length} أصناف — {formatMoney(h.total)}</div>
                    <div className="text-[11px] text-slate-400">{h.time}</div>
                  </div>
                  <button
                    onClick={() => {
                      setCart(h.items);
                      setCustomerId(h.customerId);
                      setHeldCarts((p) => p.filter((x) => x.id !== h.id));
                      setShowHeldModal(false);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg gradient-brand-rtl text-white font-bold cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5" /> {t('استرجاع', 'Resume')}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CREDIT SALE MODAL (Partial Down Payment OR Full Credit Balance) */}
      {showCreditModal && (() => {
        const paidNum = Math.max(0, Math.min(total, Number(creditPaid || 0)));
        const remNum = Math.max(0, Math.round((total - paidNum) * 100) / 100);
        const selCust = customers.find((c) => c.id === customerId);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
            <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-t-4 border-t-purple-600 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900">
                  {t('بيع آجل (دفع جزئي أو آجل بالكامل)', 'Credit Sale (Partial or Full Balance)')}
                </h3>
                <button type="button" onClick={() => setShowCreditModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-slate-500">{t('العميل:', 'Customer:')}</div>
                  <div className="font-black text-slate-900">{selCust ? selCust.name : t('عميل نقدي (Walk-In)', 'Walk-In Customer')}</div>
                </div>
                <div className="text-end">
                  <div className="text-[11px] font-bold text-slate-500">{t('إجمالي الفاتورة:', 'Invoice Total:')}</div>
                  <div className="text-lg font-black text-blue-700">{formatMoney(total)}</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-slate-700">
                    {t('المبلغ المدفوع الآن (اتركه 0 للآجل بالكامل):', 'Paid Now (Leave 0 for Full Credit):')}
                  </label>
                </div>
                <input
                  type="number"
                  min="0"
                  max={total}
                  step="any"
                  autoFocus
                  value={creditPaid}
                  onChange={(e) => setCreditPaid(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-purple-200 focus:border-purple-600 text-base font-black text-emerald-700 outline-none text-center"
                />
                <div className="flex flex-wrap gap-1.5 justify-center">
                  <button
                    type="button"
                    onClick={() => setCreditPaid('0')}
                    className="px-3 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-extrabold cursor-pointer"
                  >
                    {t('0 (آجل بالكامل)', '0 (Full Credit)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreditPaid(String(Math.round(total * 0.25)))}
                    className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                  >
                    25%
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreditPaid(String(Math.round(total * 0.5)))}
                    className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreditPaid(String(total))}
                    className="px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold cursor-pointer"
                  >
                    {t('دفع الكامل', 'Full Paid')}
                  </button>
                </div>
              </div>

              {/* Live Auto-Calculated Remaining Balance */}
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between">
                <span className="font-black text-rose-800">{t('المتبقي (الآجل على العميل):', 'Remaining Credit Balance:')}</span>
                <span className="text-xl font-black text-rose-600">{formatMoney(remNum)}</span>
              </div>

              <input
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder={t('ملاحظة الآجل / موعد السداد المتوقع (اختياري)...', 'Credit note / due date (optional)...')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-purple-500"
              />

              {canInstallmentSale && remNum > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCreditModal(false);
                    setInstForm((p) => ({
                      ...p,
                      downPayment: String(paidNum),
                      startDate: todayIso,
                      note: payNote,
                    }));
                    setShowInstallmentModal(true);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-black text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  {t('تحويل المتبقي إلى خطة أقساط وجدولة توزيع الأقساط ←', 'Convert Remaining Balance to Installment Plan ←')}
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleCheckout('آجل', 0)}
                  className="py-2.5 px-3 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-extrabold cursor-pointer"
                >
                  {t('آجل بالكامل (المتبقي الكل)', 'Full Credit (0 Paid)')}
                </button>
                <button
                  type="button"
                  onClick={() => handleCheckout('آجل', paidNum)}
                  className="py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold shadow-md cursor-pointer"
                >
                  {t('تأكيد البيع الآجل', 'Confirm Credit Sale')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <InvoiceReceiptModal invoice={receiptInvoice} onClose={() => setReceiptInvoice(null)} />

      {/* INSTALLMENT SALE & DISTRIBUTION PREVIEW MODAL */}
      {showInstallmentModal && (() => {
        const dpNum = Math.min(total, Math.max(0, Number(instForm.downPayment || 0)));
        const principal = Math.max(0, Math.round((total - dpNum) * 100) / 100);
        const count = Math.max(1, Number(instForm.months || 1));
        const step = Math.max(1, Number(instForm.period || 1));
        const unit = instForm.unit || 'شهر';
        const rate = Math.max(0, Number(instForm.interestPct || 0));
        const benefitType = instForm.benefitType || 'فائدة بسيطة';
        const totalYears = unit === 'يوم' ? (count * step) / 365 : unit === 'أسبوع' ? (count * step * 7) / 365 : unit === 'سنة' ? count * step : (count * step) / 12;
        const totalInterest = Math.round(
          (benefitType === 'فائدة مركبة'
            ? principal * (Math.pow(1 + rate / 100, totalYears || 1) - 1)
            : principal * (rate / 100) * Math.max(totalYears, 1 / 12)) * 100
        ) / 100;
        const financedTotal = Math.round((principal + totalInterest) * 100) / 100;
        const perInstallment = Math.round((financedTotal / count) * 100) / 100;
        const selCust = customers.find((c) => c.id === customerId);
        const savedSystems = Array.isArray(addonData?.installment_systems) ? addonData.installment_systems : [];
        const startDt = instForm.startDate || todayIso;

        const previewRows = Array.from({ length: count }).map((_, idx) => {
          const d = new Date(`${startDt}T00:00:00`);
          if (!Number.isNaN(d.getTime())) {
            if (unit === 'يوم') d.setDate(d.getDate() + idx * step);
            else if (unit === 'أسبوع') d.setDate(d.getDate() + idx * step * 7);
            else if (unit === 'سنة') d.setFullYear(d.getFullYear() + idx * step);
            else d.setMonth(d.getMonth() + idx * step);
          }
          return {
            no: idx + 1,
            dueDate: Number.isNaN(d.getTime()) ? startDt : d.toISOString().slice(0, 10),
            amount: perInstallment,
          };
        });

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 no-print">
            <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border-t-4 border-t-teal-600 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                  <CalendarClock className="w-5 h-5 text-teal-600" />
                  {t('بيع فاتورة بالتقسيط (تظهر تلقائياً في الأقساط وتوزيع الأقساط)', 'POS Installment Sale')}
                </h3>
                <button type="button" onClick={() => setShowInstallmentModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-slate-500">{t('العميل:', 'Customer:')}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <select
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-black text-slate-900"
                    >
                      <option value="walk-in">{t('عميل نقدي (Walk-In)', 'Walk-In Customer')}</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowQuickCustomer(true)}
                      className="p-1.5 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 cursor-pointer"
                      title={t('إضافة عميل جديد', 'New Customer')}
                    >
                      <UserPlus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-[11px] font-bold text-slate-500">{t('إجمالي الفاتورة:', 'Invoice Total:')}</div>
                  <div className="text-lg font-black text-blue-700">{formatMoney(total)}</div>
                </div>
              </div>

              {savedSystems.length > 0 && (
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('استيراد نظام تقسيط جاهز (اختياري):', 'Preset Installment Plan:')}</label>
                  <select
                    value={instForm.systemId}
                    onChange={(e) => {
                      const sys = savedSystems.find((x) => x.id === e.target.value);
                      setInstForm((p) => ({
                        ...p,
                        systemId: e.target.value,
                        months: sys ? String(sys.number || 6) : p.months,
                        period: sys ? String(sys.period || 1) : p.period,
                        unit: sys ? sys.type || 'شهر' : p.unit,
                        interestPct: sys ? String(sys.benefit ?? 0) : p.interestPct,
                        benefitType: sys ? sys.benefitType || 'فائدة بسيطة' : p.benefitType,
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    <option value="">{t('-- إعداد يدوي مخصص --', '-- Custom Setup --')}</option>
                    {savedSystems.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.number} {s.type} • فائدة {s.benefit}%)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t('المقدم المدفوع الآن:', 'Down Payment:')}</label>
                  <input
                    type="number"
                    min="0"
                    max={total}
                    step="any"
                    value={instForm.downPayment}
                    onChange={(e) => setInstForm((p) => ({ ...p, downPayment: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-emerald-700"
                  />
                  <div className="flex gap-1 mt-1">
                    {[0, 0.25, 0.5].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setInstForm((p) => ({ ...p, downPayment: String(Math.round(total * pct)) }))}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold cursor-pointer"
                      >
                        {pct === 0 ? '0' : `${pct * 100}%`}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t('طريقة دفع المقدم:', 'Down Payment Method:')}</label>
                  <select
                    value={instForm.downPaymentMethod}
                    onChange={(e) => setInstForm((p) => ({ ...p, downPaymentMethod: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    <option value="نقدي">نقدي</option>
                    <option value="بطاقة / شبكة">بطاقة / شبكة</option>
                    <option value="تحويل بنكي">تحويل بنكي</option>
                    <option value="إنستاباي">إنستاباي</option>
                    <option value="فودافون كاش">فودافون كاش</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('عدد الأقساط', 'Installments')}</label>
                  <input type="number" min="1" max="120" value={instForm.months} onChange={(e) => setInstForm((p) => ({ ...p, months: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-black text-center" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('كل مدة', 'Every')}</label>
                  <div className="flex gap-1">
                    <input type="number" min="1" value={instForm.period} onChange={(e) => setInstForm((p) => ({ ...p, period: e.target.value }))} className="w-12 px-1.5 py-2 rounded-xl border border-slate-200 font-black text-center" />
                    <select value={instForm.unit} onChange={(e) => setInstForm((p) => ({ ...p, unit: e.target.value }))} className="flex-1 px-1 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold">
                      <option value="شهر">شهر</option>
                      <option value="أسبوع">أسبوع</option>
                      <option value="يوم">يوم</option>
                      <option value="سنة">سنة</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('الفائدة %', 'Interest %')}</label>
                  <input type="number" min="0" step="0.5" value={instForm.interestPct} onChange={(e) => setInstForm((p) => ({ ...p, interestPct: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-black text-center" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('تاريخ أول قسط', 'First Due Date')}</label>
                  <input type="date" value={instForm.startDate} onChange={(e) => setInstForm((p) => ({ ...p, startDate: e.target.value }))} className="w-full px-2 py-2 rounded-xl border border-slate-200 font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-teal-50 border border-teal-200 text-center">
                <div>
                  <div className="text-[10px] font-bold text-teal-700">{t('المتبقي للتقسيط', 'Principal')}</div>
                  <div className="font-black text-slate-900">{formatMoney(principal)}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-teal-700">{t('الإجمالي بعد الفائدة', 'Financed Total')}</div>
                  <div className="font-black text-teal-800">{formatMoney(financedTotal)}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-teal-700">{t('قيمة القسط الواحد', 'Installment Amt')}</div>
                  <div className="font-black text-blue-700">{formatMoney(perInstallment)}</div>
                </div>
              </div>

              {/* Distribution Preview Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 font-black text-[11px] text-slate-700">
                  {t('معاينة توزيع وجدولة الأقساط:', 'Installment Distribution Preview:')} ({previewRows.length} {t('أقساط', 'installments')})
                </div>
                <div className="max-h-36 overflow-y-auto">
                  <table className="w-full text-[11px]">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-3 py-1.5 text-start">#</th>
                        <th className="px-3 py-1.5 text-start">{t('تاريخ الاستحقاق', 'Due Date')}</th>
                        <th className="px-3 py-1.5 text-end">{t('قيمة القسط', 'Amount')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewRows.map((r) => (
                        <tr key={r.no}>
                          <td className="px-3 py-1.5 font-mono font-bold">#{r.no}</td>
                          <td className="px-3 py-1.5 font-mono">{r.dueDate}</td>
                          <td className="px-3 py-1.5 text-end font-black text-teal-700">{formatMoney(r.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowInstallmentModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 font-bold cursor-pointer"
                >
                  {t('إلغاء', 'Cancel')}
                </button>
                <button
                  type="button"
                  disabled={principal <= 0}
                  onClick={() => {
                    if (!selCust) {
                      showToast(t('يفضل اختيار اسم العميل أو إضافته ليظهر في كشف الأقساط باسم واضح', 'Client linked as Walk-In'), 'info');
                    }
                    handleCheckout('بالتقسيط', dpNum, instForm);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-black shadow-md cursor-pointer disabled:opacity-50"
                >
                  {t('اعتماد البيع بالتقسيط وحفظ التوزيع', 'Confirm Installment Sale')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
