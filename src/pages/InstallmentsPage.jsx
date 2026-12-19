import React, { useState, useMemo, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarClock,
  CheckCircle2,
  Plus,
  MessageCircle,
  Printer,
  Trash2,
  X,
  Filter,
  Edit3,
  Layers,
  Users,
  FileSpreadsheet,
  Receipt,
  User,
  Clock,
  Banknote,
  Eye,
  Package,
  Truck,
  Copy,
  RotateCcw,
  ExternalLink,
  Bell,
  ChevronDown,
  Save,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { InvoiceReceiptModal, printThermalHtml } from '../components/InvoiceReceiptModal';
import { DebtSettlementView } from '../components/DebtSettlementView';
import { getPlanAccessContext } from '../utils/planAccess';
import { escapeHtml } from '../utils/safeHtml';

const DEFAULT_INSTALLMENT_SYSTEMS = [
  {
    id: 'ins-sys-6m',
    name: 'خطة 6 أشهر (بسيطة)',
    number: 6,
    period: 1,
    type: 'شهر',
    benefit: 10,
    benefitType: 'فائدة بسيطة',
    latfines: 2,
    latfinesType: 'شهر',
    description: 'تقسيط شهري ميسر على 6 دفعات',
  },
  {
    id: 'ins-sys-12m',
    name: 'خطة 12 شهر (سنوية)',
    number: 12,
    period: 1,
    type: 'شهر',
    benefit: 15,
    benefitType: 'فائدة بسيطة',
    latfines: 3,
    latfinesType: 'شهر',
    description: 'تقسيط سنوي على 12 قسط شهري',
  },
];

function addPeriodToDate(dateStr, count, unit = 'شهر') {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  if (unit === 'يوم') {
    d.setDate(d.getDate() + count);
  } else if (unit === 'سنة') {
    d.setFullYear(d.getFullYear() + count);
  } else {
    d.setMonth(d.getMonth() + count);
  }
  return d.toISOString().slice(0, 10);
}

function calcInstallmentMath({ principal, count, period, unit, benefitPct, benefitType }) {
  const p = Math.max(0, Number(principal || 0));
  const n = Math.max(1, Number(count || 1));
  const step = Math.max(1, Number(period || 1));
  const rate = Math.max(0, Number(benefitPct || 0));
  const totalYears =
    unit === 'يوم' ? (n * step) / 365 : unit === 'سنة' ? n * step : (n * step) / 12;

  let totalInterest = 0;
  if (benefitType === 'فائدة مركبة') {
    totalInterest = p * (Math.pow(1 + rate / 100, totalYears || 1) - 1);
  } else {
    totalInterest = p * (rate / 100) * Math.max(totalYears, 1 / 12);
  }
  totalInterest = Math.round(totalInterest * 100) / 100;
  const totalPay = Math.round((p + totalInterest) * 100) / 100;
  const perInstallment = Math.round((totalPay / n) * 100) / 100;
  const principalPer = Math.round((p / n) * 100) / 100;
  const interestPer = Math.round((totalInterest / n) * 100) / 100;
  return { totalInterest, totalPay, perInstallment, principalPer, interestPer };
}

export function InstallmentsPage({ initialView = 'sheet', onSelectTab }) {
  const {
    installments,
    invoices,
    contacts,
    addonData,
    updateAddonData,
    saveAddonRecord,
    saveInstallmentPlan,
    collectInstallmentRow,
    removeInstallmentPlan,
    createInvoice,
    updateInvoice,
    updateInvoiceStatus,
    removeInvoice,
    hasPermission,
    isSuperAdmin,
    isCompanyAdmin,
    plans,
    getCustomerPortalUrl,
    syncPublicCustomerPortal,
    settings,
    user,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const [view, setView] = useState(initialView || 'sheet'); // 'plans' | 'sells' | 'customers' | 'sheet' | 'report' | 'debts'
  useEffect(() => {
    if (initialView) setView(initialView);
  }, [initialView]);

  const planAccess = useMemo(
    () => getPlanAccessContext({ settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission }),
    [settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission]
  );
  const canDirectTreasury =
    planAccess.isModuleAllowed('treasury') &&
    (isSuperAdmin || isCompanyAdmin || hasPermission('treasury.settle') || hasPermission('treasury.access') || hasPermission('module.treasury'));
  const treasuryVaults = useMemo(() => {
    const saved = Array.isArray(addonData?.treasuries) ? addonData.treasuries : [];
    const hasMain = saved.some((v) => v.id === 'vault-main');
    return hasMain
      ? saved
      : [{ id: 'vault-main', name: 'الخزينة الرئيسية', branch: settings?.branchName || 'الفرع الرئيسي' }, ...saved];
  }, [addonData?.treasuries, settings?.branchName]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const customers = contacts.filter((c) => c.type === 'customer' || c.type === 'both');

  const hasSavedSystems = Object.prototype.hasOwnProperty.call(addonData || {}, 'installment_systems');
  const installmentSystems = useMemo(() => {
    if (hasSavedSystems && Array.isArray(addonData.installment_systems)) {
      return addonData.installment_systems;
    }
    return DEFAULT_INSTALLMENT_SYSTEMS;
  }, [hasSavedSystems, addonData.installment_systems]);

  const handleDeleteInstallmentSystem = async (sys) => {
    if (!hasPermission('sell.delete') && !hasPermission('installments.delete') && !hasPermission('settings.access')) {
      return showToast(t('ليس لديك صلاحية حذف خطط الأقساط', 'No permission to delete plans'), 'error');
    }
    const nextList = installmentSystems.filter((item) => item.id !== sys.id);
    await updateAddonData('installment_systems', nextList);
    showToast(t(`تم حذف خطة الأقساط "${sys.name}" بنجاح`, 'Installment plan deleted'));
  };

  const branchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    invoices.forEach((inv) => inv.branch && s.add(inv.branch));
    return Array.from(s);
  }, [settings.branchName, addonData.branches, invoices]);

  // =========================================================================
  // FLATTENED INSTALLMENT ROWS (13-column كشف الأقساط source)
  // =========================================================================
  const allRows = useMemo(() => {
    let serial = 0;
    return installments.flatMap((plan) => {
      const schedule = plan.schedule || [];
      return schedule.map((row) => {
        serial += 1;
        const basePrincipal = Number(
          row.principal ??
            (Number(plan.financedAmount || plan.totalAmount || 0) / Math.max(1, schedule.length))
        );
        const rowInterest = Number(row.interest ?? 0);
        const rowTotal = Number(row.totalAmount ?? row.amount ?? basePrincipal + rowInterest);
        const rowPaid = Number(row.paidAmount ?? (row.status === 'paid' ? rowTotal : 0));
        const rowRemaining = Math.max(0, Math.round((rowTotal - rowPaid) * 100) / 100);
        const msDiff = new Date(`${todayIso}T00:00:00`).getTime() - new Date(`${row.dueDate}T00:00:00`).getTime();
        const overdueDays =
          rowRemaining > 0.01 && row.dueDate && msDiff > 0 ? Math.floor(msDiff / 86400000) : 0;

        let statusLabel = 'مستحق الدفع';
        if (rowRemaining <= 0.01 || row.status === 'paid') statusLabel = 'مكتمل';
        else if (rowPaid > 0 || row.status === 'partial') statusLabel = 'جزئي';
        else if (overdueDays > 0) statusLabel = 'متأخر';

        return {
          ...row,
          serial,
          planId: plan.id,
          planMonths: schedule.length,
          customerId: plan.customerId || '',
          customerName: plan.customerName || 'عميل تقسيط',
          customerPhone: plan.customerPhone || '',
          invoiceNumber: plan.invoiceNumber || '—',
          principalAmount: Math.round(basePrincipal * 100) / 100,
          interestAmount: Math.round(rowInterest * 100) / 100,
          totalAmount: Math.round(rowTotal * 100) / 100,
          paidAmount: Math.round(rowPaid * 100) / 100,
          remainingAmount: rowRemaining,
          overdueDays,
          statusLabel,
          receiptNo: row.receiptNo || `INS-${plan.invoiceNumber || '01'}-${row.no}`,
        };
      });
    });
  }, [installments, todayIso]);

  // =========================================================================
  // STATES FOR ALL 5 VIEWS + MODALS + RECEIPT PRINT
  // =========================================================================
  // Page 1: خطط الأقساط
  const [sysModal, setSysModal] = useState(null);

  // Page 2: كل المبيعات + تقسيط الفاتورة
  const [sellFilterOpen, setSellFilterOpen] = useState(false);
  const [sellBranch, setSellBranch] = useState('all');
  const [sellCustomer, setSellCustomer] = useState('all');
  const [sellPayStatus, setSellPayStatus] = useState('all');
  const [sellSearch, setSellSearch] = useState('');
  const [openSellMenuId, setOpenSellMenuId] = useState(null);
  const sellTriggerRef = useRef(null);
  const sellMenuRef = useRef(null);
  const [sellMenuPos, setSellMenuPos] = useState({ left: 16, top: 80, openUp: false, maxHeight: 380 });
  const [addInstModal, setAddInstModal] = useState(null);
  const [inspectSaleInv, setInspectSaleInv] = useState(null);
  const [editingSaleInv, setEditingSaleInv] = useState(null);
  const [shippingModalInv, setShippingModalInv] = useState(null);
  const [paymentsModalInv, setPaymentsModalInv] = useState(null);
  const [addVoucherOpen, setAddVoucherOpen] = useState(false);
  const [voucherForm, setVoucherForm] = useState({
    amount: '',
    paymentMethod: 'نقدا',
    paidOn: todayIso,
    account: 'الخزينة الرئيسية',
    notes: '',
  });

  const repositionSellMenu = useCallback(() => {
    const trigger = sellTriggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 224;
    const margin = 10;
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUp = spaceBelow < 310 && spaceAbove > spaceBelow;
    const avail = Math.max(180, (openUp ? spaceAbove : spaceBelow) - 8);
    const left = Math.max(margin, Math.min(rect.left, window.innerWidth - menuWidth - margin));
    const top = openUp ? Math.max(margin, rect.top - avail - 4) : rect.bottom + 4;
    setSellMenuPos({ left, top, openUp, maxHeight: Math.min(430, avail) });
  }, []);

  useLayoutEffect(() => {
    if (!openSellMenuId) return;
    repositionSellMenu();
  }, [openSellMenuId, repositionSellMenu]);

  useEffect(() => {
    if (!openSellMenuId) return;
    const handleOutside = (e) => {
      if (sellMenuRef.current?.contains(e.target) || sellTriggerRef.current?.contains(e.target)) return;
      setOpenSellMenuId(null);
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpenSellMenuId(null);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleEscape);
    window.addEventListener('resize', repositionSellMenu);
    window.addEventListener('scroll', repositionSellMenu, true);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleEscape);
      window.removeEventListener('resize', repositionSellMenu);
      window.removeEventListener('scroll', repositionSellMenu, true);
    };
  }, [openSellMenuId, repositionSellMenu]);

  const printPackingSlip = (inv) => {
    const w = window.open('', '_blank', 'width=820,height=720');
    if (!w) return;
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>ورقة التغليف ${inv.invoiceNumber}</title>
    <style>
      body { font-family: Tahoma, Arial, sans-serif; padding: 24px; color: #111; font-size: 13px; }
      .hdr { display:flex; justify-content:space-between; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 16px; }
      table { width:100%; border-collapse:collapse; margin-top: 12px; }
      th, td { border: 1px solid #cbd5e1; padding: 8px; text-align:right; }
      th { background:#f8fafc; }
    </style></head><body>
      <div class="hdr">
        <div><h2 style="margin:0">${settings.businessName || 'المغربي كلاود'} — قسيمة التغليف والشحن</h2><div>${inv.branch || settings.branchName || ''}</div></div>
        <div><b>رقم الفاتورة: ${inv.invoiceNumber}</b><div>التاريخ: ${inv.date}</div></div>
      </div>
      <div><b>اسم العميل:</b> ${inv.customerName || 'عميل نقدي'} &nbsp;|&nbsp; <b>رقم الاتصال:</b> ${inv.customerPhone || '—'} &nbsp;|&nbsp; <b>القائم بالطباعة:</b> ${user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير'}</div>
      <div style="margin-top:6px"><b>عنوان التسليم:</b> ${inv.shippingAddress || '—'} &nbsp;|&nbsp; <b>حالة الشحن:</b> ${inv.shippingStatus || 'تم الطلب'}</div>
      <table>
        <thead><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>ملاحظة التغليف</th></tr></thead>
        <tbody>
          ${(inv.items || []).map((it, idx) => `<tr><td>${idx + 1}</td><td>${it.name}</td><td><b>${it.qty || 1}</b></td><td>تم الفحص والتغليف ☐</td></tr>`).join('')}
        </tbody>
      </table>
      <script>setTimeout(()=>window.print(),250)</script>
    </body></html>`);
    w.document.close();
  };

  const shareInvoiceWhatsApp = async (inv, modeType = 'new_sale') => {
    await syncPublicCustomerPortal(inv);
    const portalUrl = getCustomerPortalUrl(inv);
    const matchedCust = (contacts || []).find((c) => c.id === inv.customerId || c.name === inv.customerName);
    const phoneClean = (matchedCust?.phone || inv.customerPhone || '').replace(/[^0-9]/g, '');
    const due = Math.max(0, Number(inv.total || 0) - Number(inv.paidAmount ?? inv.total ?? 0));
    const header =
      modeType === 'payment_received'
        ? `✅ إشعار استلام دفعة للفاتورة (${inv.invoiceNumber})`
        : modeType === 'payment_reminder'
        ? `⏰ تذكير بدفع المستحق على الفاتورة (${inv.invoiceNumber})`
        : `🧾 فاتورة مبيعات جديدة رقم (${inv.invoiceNumber})`;
    const msg = encodeURIComponent(
      `${header}\n` +
        `العميل: ${inv.customerName || 'عميلنا العزيز'}\n` +
        `إجمالي الفاتورة: ${formatMoney(inv.total)}\n` +
        `المدفوع: ${formatMoney(inv.paidAmount ?? inv.total)}\n` +
        `المتبقي: ${formatMoney(due)}\n` +
        `رابط الفاتورة وكشف الحساب:\n${portalUrl}`
    );
    window.open(phoneClean ? `https://wa.me/${phoneClean}?text=${msg}` : `https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  // Page 3: عملاء التقسيط
  const [custFilterName, setCustFilterName] = useState('all');

  // Page 4: كشف الأقساط
  const [sheetFilterOpen, setSheetFilterOpen] = useState(true);
  const [sheetCustomer, setSheetCustomer] = useState('all');
  const [sheetStatus, setSheetStatus] = useState('all');
  const [sheetFrom, setSheetFrom] = useState('');
  const [sheetTo, setSheetTo] = useState('');
  const [sheetSearch, setSheetSearch] = useState('');

  // Page 5: تقرير اجمالي
  const [repCustomer, setRepCustomer] = useState('all');
  const [repStatus, setRepStatus] = useState('all');
  const [repFrom, setRepFrom] = useState('');
  const [repTo, setRepTo] = useState('');

  // Collection Dialog & Receipt Print Modal
  const [collectTarget, setCollectTarget] = useState(null);
  const [collectForm, setCollectForm] = useState({
    amount: '',
    paymentMethod: 'نقدا',
    paidDate: todayIso,
    notes: '',
    autoPrintReceipt: true,
  });
  const [receiptData, setReceiptData] = useState(null);

  // =========================================================================
  // PRINT INSTALLMENT RECEIPT (80mm Thermal & A4)
  // =========================================================================
  const triggerPrintReceiptWindow = (rec, mode = 'thermal') => {
    if (!rec) return;
    const w = window.open('', '_blank', 'width=820,height=740');
    if (!w) return;
    const isThermal = mode === 'thermal';
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>إيصال تحصيل قسط ${escapeHtml(rec.receiptNo)}</title>
    <style>
      @page { size: ${isThermal ? '80mm auto' : 'A4'}; margin: ${isThermal ? '4mm' : '14mm'}; }
      body { font-family: Tahoma, Arial, sans-serif; color: #111; margin: 0 auto; max-width: ${isThermal ? '72mm' : '180mm'}; padding: ${isThermal ? '4mm' : '12px'}; font-size: ${isThermal ? '11px' : '13px'}; }
      .center { text-align: center; }
      .bold { font-weight: 900; }
      .hdr { border-bottom: 2px dashed #334155; padding-bottom: 8px; margin-bottom: 8px; }
      .row { display: flex; justify-content: space-between; gap: 8px; margin: 4px 0; }
      .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; margin: 8px 0; background: #f8fafc; }
      .total-box { border: 2px solid #059669; background: #ecfdf5; padding: 8px; border-radius: 8px; margin: 8px 0; }
      .sign { margin-top: 18px; border-top: 1px dashed #94a3b8; padding-top: 8px; display: flex; justify-content: space-between; font-size: 10px; color: #475569; }
    </style></head><body>
      <div class="hdr center">
        <div class="bold" style="font-size:${isThermal ? '15px' : '20px'}">${escapeHtml(settings.businessName || 'المغــــــربي كلاود')}</div>
        ${settings.phone ? `<div>هاتف: ${escapeHtml(settings.phone)}</div>` : ''}
        <div class="bold" style="margin-top:4px;font-size:${isThermal ? '13px' : '16px'};color:#059669">إيصال تحصيل قسط عميل</div>
      </div>
      <div class="row"><span>رقم الإيصال:</span><span class="bold">${escapeHtml(rec.receiptNo)}</span></div>
      <div class="row"><span>تاريخ التحصيل:</span><span class="bold">${escapeHtml(rec.paidDate)}</span></div>
      <div class="row"><span>رقم الفاتورة / العقد:</span><span class="bold">${escapeHtml(rec.invoiceNumber)}</span></div>
      <div class="row"><span>اسم العميل:</span><span class="bold">${escapeHtml(rec.customerName)}</span></div>
      <div class="row"><span>رقم القسط:</span><span class="bold">قسط رقم #${escapeHtml(rec.installmentNo)} من ${escapeHtml(rec.totalInstallments)}</span></div>
      <div class="row"><span>تاريخ الاستحقاق:</span><span>${escapeHtml(rec.dueDate)}</span></div>
      <div class="row"><span>طريقة الدفع:</span><span class="bold">${escapeHtml(rec.paymentMethod)}</span></div>
      <div class="box">
        <div class="row"><span>قيمة القسط الإجمالية:</span><span class="bold">${formatMoney(rec.installmentTotal)}</span></div>
        <div class="row"><span>إجمالي المدفوع للقسط:</span><span class="bold">${formatMoney(rec.totalPaidOnRow)}</span></div>
        <div class="row"><span>المديونية المتبقية من هذا القسط:</span><span class="bold">${formatMoney(rec.remainingOnRow)}</span></div>
      </div>
      <div class="total-box">
        <div class="row bold" style="font-size:${isThermal ? '13px' : '15px'};color:#065f46">
          <span>المبلغ المحصّل الآن:</span>
          <span>${formatMoney(rec.collectedNow)}</span>
        </div>
        <div class="row" style="font-size:${isThermal ? '11px' : '13px'};color:#b45309;margin-top:4px">
          <span>المديونية المتبقية:</span>
          <span class="bold">${rec.contractRemainingAfter <= 0.01 ? 'خالص بالكامل (0)' : formatMoney(rec.contractRemainingAfter)}</span>
        </div>
      </div>
      ${rec.notes ? `<div class="row"><span>ملاحظات:</span><span>${escapeHtml(rec.notes)}</span></div>` : ''}
      <div class="sign">
        <span>المحصل: ${escapeHtml(rec.collectorName || 'الإدارة')}</span>
        <span>القائم بالطباعة: ${escapeHtml(user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير')}</span>
        <span>توقيع المستلم: ................</span>
      </div>
      <div class="center" style="margin-top:10px;font-size:10px;color:#64748b">شكراً لتعاملكم معنا — المغــــــربي كلاود</div>
      <script>setTimeout(()=>window.print(),250)</script>
    </body></html>`);
    w.document.close();
  };

  const openCollectModalForRow = (row) => {
    setCollectTarget(row);
    setCollectForm({
      amount: String(row.remainingAmount > 0 ? row.remainingAmount : row.totalAmount),
      paymentMethod: 'نقدا',
      paidDate: todayIso,
      notes: '',
      treasuryMode: 'collector_due',
      treasuryVaultId: 'vault-main',
      autoPrintReceipt: true,
    });
  };

  const openReceiptPreviewForRow = (row, overrideCollected = null) => {
    const plan = installments.find((p) => p.id === row.planId);
    const planRows = (plan?.schedule || []).map((r) => {
      const tot = Number(r.totalAmount ?? r.amount ?? 0);
      const pd = Number(r.paidAmount ?? (r.status === 'paid' ? tot : 0));
      return { ...r, tot, pd };
    });
    const contractRemaining = Math.max(
      0,
      Math.round(planRows.reduce((s, r) => s + Math.max(0, r.tot - r.pd), 0) * 100) / 100
    );
    const rec = {
      receiptNo: row.receiptNo || `INS-REC-${String(Date.now()).slice(-6)}`,
      paidDate: row.paidDate || todayIso,
      invoiceNumber: row.invoiceNumber,
      customerName: row.customerName,
      customerPhone: row.customerPhone || '',
      installmentNo: row.no,
      totalInstallments: row.planMonths || planRows.length || 1,
      dueDate: row.dueDate,
      paymentMethod: row.paymentMethod || 'نقدا',
      installmentTotal: row.totalAmount,
      collectedNow: overrideCollected ?? row.collectedAmountNow ?? row.paidAmount,
      totalPaidOnRow: row.paidAmount,
      remainingOnRow: row.remainingAmount,
      contractRemainingAfter: contractRemaining,
      notes: row.notes || '',
      collectorName: row.collectorName || user?.displayName || user?.name || 'Admin',
    };
    setReceiptData(rec);
    return rec;
  };

  const handleConfirmCollection = async (e) => {
    e.preventDefault();
    if (!collectTarget) return;
    const payAmt = Number(collectForm.amount || 0);
    if (payAmt <= 0) {
      return showToast(t('أدخل مبلغ تحصيل أكبر من صفر', 'Enter payment amount > 0'), 'error');
    }
    const receiptNo = `INS-REC-${String(Date.now()).slice(-6)}`;
    const updated = await collectInstallmentRow(collectTarget.planId, collectTarget.no, {
      amount: payAmt,
      paymentMethod: collectForm.paymentMethod,
      paidDate: collectForm.paidDate || todayIso,
      notes: collectForm.notes,
      treasuryMode: canDirectTreasury ? (collectForm.treasuryMode || 'collector_due') : 'collector_due',
      treasuryVaultId: collectForm.treasuryVaultId || 'vault-main',
      receiptNo,
    });

    const plan = installments.find((p) => p.id === collectTarget.planId);
    const updatedTotalPaid = Number(updated?.paidAmount ?? Math.min(collectTarget.totalAmount, collectTarget.paidAmount + payAmt));
    const updatedRowRem = Math.max(0, Math.round((collectTarget.totalAmount - updatedTotalPaid) * 100) / 100);
    const contractRemBefore = (plan?.schedule || []).reduce((s, r) => {
      const tot = Number(r.totalAmount ?? r.amount ?? 0);
      const pd = Number(r.paidAmount ?? (r.status === 'paid' ? tot : 0));
      return s + Math.max(0, tot - pd);
    }, 0);
    const contractRemainingAfter = Math.max(0, Math.round((contractRemBefore - payAmt) * 100) / 100);

    const rec = {
      receiptNo,
      paidDate: collectForm.paidDate || todayIso,
      invoiceNumber: collectTarget.invoiceNumber,
      customerName: collectTarget.customerName,
      customerPhone: collectTarget.customerPhone || '',
      installmentNo: collectTarget.no,
      totalInstallments: collectTarget.planMonths || (plan?.schedule || []).length || 1,
      dueDate: collectTarget.dueDate,
      paymentMethod: collectForm.paymentMethod,
      installmentTotal: collectTarget.totalAmount,
      collectedNow: payAmt,
      totalPaidOnRow: updatedTotalPaid,
      remainingOnRow: updatedRowRem,
      contractRemainingAfter,
      notes: collectForm.notes,
      collectorName: user?.displayName || user?.name || 'Admin',
    };
    setCollectTarget(null);
    setReceiptData(rec);
    if (collectForm.autoPrintReceipt) {
      setTimeout(() => triggerPrintReceiptWindow(rec, 'thermal'), 180);
    }
  };

  // =========================================================================
  // OPEN ADD INSTALLMENT FROM SALE MODAL (/installment/createinstallment2)
  // =========================================================================
  const openAddInstallmentForSale = (inv) => {
    const sys = installmentSystems[0] || DEFAULT_INSTALLMENT_SYSTEMS[0];
    const totalFat = Number(inv.total || 0);
    const totalPaid = Number(inv.paidAmount || 0);
    const req = Math.max(0, totalFat - totalPaid);
    setAddInstModal({
      customerId: inv.customerId || '',
      customerName: inv.customerName || 'عميل نقدي',
      customerPhone: inv.customerPhone || '',
      invoiceNumber: inv.invoiceNumber || inv.id,
      totalFat,
      totalPaid,
      totalReq: req,
      systemId: sys.id,
      advanced: '0',
      advancedMethod: 'نقدا',
      installmentValue: String(req > 0 ? req : totalFat),
      number: Number(sys.number || 6),
      period: Number(sys.period || 1),
      type: sys.type || 'شهر',
      benefit: Number(sys.benefit || 0),
      benefitType: sys.benefitType || 'فائدة بسيطة',
      latfines: Number(sys.latfines || 0),
      latfinesType: sys.latfinesType || 'شهر',
      startDate: todayIso,
    });
  };

  const handleSaveInstallmentFromSale = async (e) => {
    e.preventDefault();
    if (!addInstModal) return;
    const advAmt = Math.max(0, Number(addInstModal.advanced || 0));
    const principal = Math.max(
      0,
      Number(addInstModal.installmentValue || 0) - advAmt
    );
    const n = Math.max(1, Number(addInstModal.number || 1));
    const math = calcInstallmentMath({
      principal,
      count: n,
      period: Number(addInstModal.period || 1),
      unit: addInstModal.type || 'شهر',
      benefitPct: Number(addInstModal.benefit || 0),
      benefitType: addInstModal.benefitType || 'فائدة بسيطة',
    });

    const schedule = Array.from({ length: n }).map((_, idx) => ({
      no: idx + 1,
      dueDate: addPeriodToDate(addInstModal.startDate, idx * Number(addInstModal.period || 1), addInstModal.type),
      principal: math.principalPer,
      interest: math.interestPer,
      totalAmount: math.perInstallment,
      amount: math.perInstallment,
      paidAmount: 0,
      status: 'pending',
      paidDate: '',
    }));

    const matchedCust = customers.find((c) => c.name === addInstModal.customerName);
    const collectorName = user?.displayName || user?.name || user?.username || settings?.ownerName || 'المدير';
    const currentBranch = settings?.branchName || 'الفرع الرئيسي';
    const advMethod = addInstModal.advancedMethod || 'نقدا';

    await saveInstallmentPlan({
      customerId: addInstModal.customerId || matchedCust?.id || '',
      customerName: addInstModal.customerName,
      customerPhone: addInstModal.customerPhone || matchedCust?.phone || '',
      invoiceNumber: addInstModal.invoiceNumber,
      description: `تقسيط فاتورة ${addInstModal.invoiceNumber}`,
      totalAmount: Number(addInstModal.totalFat || principal),
      downPayment: advAmt,
      downPaymentMethod: advAmt > 0 ? advMethod : '',
      downPaymentDate: advAmt > 0 ? (addInstModal.startDate || todayIso) : '',
      downPaymentCollectorUid: advAmt > 0 ? (user?.uid || '') : '',
      downPaymentCollectorName: advAmt > 0 ? collectorName : '',
      downPaymentSource: advAmt > 0 ? 'installment_setup' : '',
      branch: currentBranch,
      interestPct: Number(addInstModal.benefit || 0),
      benefitType: addInstModal.benefitType,
      latfines: Number(addInstModal.latfines || 0),
      latfinesType: addInstModal.latfinesType,
      financedAmount: math.totalPay,
      months: n,
      period: Number(addInstModal.period || 1),
      periodUnit: addInstModal.type,
      monthlyAmount: math.perInstallment,
      startDate: addInstModal.startDate,
      schedule,
    });

    if (advAmt > 0) {
      const linkedInv = invoices.find(
        (i) => i.status !== 'returned' && i.invoiceNumber === addInstModal.invoiceNumber
      );
      if (linkedInv) {
        const invTot = Number(linkedInv.total || 0);
        const nextPaid = Math.min(invTot, Math.round((Number(linkedInv.paidAmount || 0) + advAmt) * 100) / 100);
        const nextInstCol = Math.round((Number(linkedInv.installmentCollectedTotal || 0) + advAmt) * 100) / 100;
        await updateInvoice({
          ...linkedInv,
          paidAmount: nextPaid,
          installmentCollectedTotal: nextInstCol,
          downPaymentMethod: advMethod,
          status: nextPaid >= invTot - 0.01 ? 'paid' : 'partial',
        });
      }
    }
    setAddInstModal(null);
    setView('sheet');
  };

  // Filtered Sheet Rows (كشف الأقساط)
  const filteredSheetRows = useMemo(() => {
    return allRows.filter((r) => {
      if (sheetCustomer !== 'all' && r.customerName !== sheetCustomer) return false;
      if (sheetStatus !== 'all' && r.statusLabel !== sheetStatus) return false;
      if (sheetFrom && r.dueDate < sheetFrom) return false;
      if (sheetTo && r.dueDate > sheetTo) return false;
      if (sheetSearch.trim()) {
        const q = sheetSearch.trim().toLowerCase();
        return (
          String(r.customerName).toLowerCase().includes(q) ||
          String(r.invoiceNumber).toLowerCase().includes(q) ||
          String(r.serial).includes(q)
        );
      }
      return true;
    });
  }, [allRows, sheetCustomer, sheetStatus, sheetFrom, sheetTo, sheetSearch]);

  // 4 Exact Cash Cloud KPI Summaries
  const customerTotalDebt = filteredSheetRows.reduce((s, r) => s + r.remainingAmount, 0);
  const totalInstallmentsDueSum = filteredSheetRows.reduce((s, r) => s + r.totalAmount, 0);
  const totalInstallmentsCollectedSum = filteredSheetRows.reduce((s, r) => s + r.paidAmount, 0);
  const totalInstallmentsRemainingSum = filteredSheetRows.reduce((s, r) => s + r.remainingAmount, 0);

  const uniqueInstallmentCustomers = useMemo(() => {
    const s = new Set();
    installments.forEach((p) => p.customerName && s.add(p.customerName));
    return Array.from(s);
  }, [installments]);

  return (
    <div className="space-y-4">
      {/* Top Header + Exact 5 Cash Cloud Installments Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-blue-600" />
            {t('إدارة الأقساط', 'Installments Management')}
          </h1>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setSysModal({
                  name: '',
                  number: 6,
                  period: 1,
                  type: 'شهر',
                  benefit: 10,
                  benefitType: 'فائدة بسيطة',
                  latfines: 0,
                  latfinesType: 'شهر',
                  description: '',
                })
              }
              className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('إضافة خطة تقسيط', 'Add Plan')}
            </button>
            <button
              type="button"
              onClick={() => setView('sells')}
              className="px-3.5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('تقسيط فاتورة مبيعات', 'Installment on Sale')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 text-xs">
          {[
            { id: 'plans', label: t('خطط الأقساط', 'Installment Plans'), icon: Layers },
            { id: 'sells', label: t('كل المبيعات', 'All Sales'), icon: Receipt },
            { id: 'customers', label: t('عملاء التقسيط', 'Installment Customers'), icon: Users },
            { id: 'sheet', label: t('كشف الأقساط', 'Installments Sheet'), icon: CalendarClock },
            { id: 'debts', label: t('سداد الديون', 'Debt Settlement'), icon: Banknote },
            { id: 'report', label: t('تقرير اجمالي', 'Summary Report'), icon: FileSpreadsheet },
          ].map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setView(tb.id)}
              className={`px-3.5 py-2 rounded-xl font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                view === tb.id
                  ? 'gradient-brand-rtl text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <tb.icon className="w-3.5 h-3.5" />
              <span>{tb.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* =================================================================== */}
      {/* PAGE 1: خطط الأقساط (/installment/system — 8 Exact Columns)        */}
      {/* =================================================================== */}
      {view === 'plans' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 no-print">
            <h2 className="text-base font-black text-slate-900">{t('خطط الأقساط', 'Installment Systems')}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <ExcelToolbar
                compact
                fileName="خطط-الأقساط"
                sheetName="خطط الأقساط"
                headers={['خطط الأقساط', 'عدد الأقساط', 'فترة الدفع', 'النوع', 'معدل الفائدة', 'نوع الفائدة', 'الوصف']}
                rows={installmentSystems.map((s) => [s.name, s.number, s.period, s.type, s.benefit, s.benefitType, s.description || ''])}
              />
              <button
                type="button"
                onClick={() =>
                  setSysModal({
                    name: '',
                    number: 6,
                    period: 1,
                    type: 'شهر',
                    benefit: 10,
                    benefitType: 'فائدة بسيطة',
                    latfines: 0,
                    latfinesType: 'شهر',
                    description: '',
                  })
                }
                className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('إضافة', 'Add')}
              </button>
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('خطط الأقساط', 'Plan Name')}</th>
                  <th className="px-3 py-3 text-center">{t('عدد الأقساط', 'Count')}</th>
                  <th className="px-3 py-3 text-center">{t('فترة الدفع', 'Period')}</th>
                  <th className="px-3 py-3 text-center">{t('النوع', 'Unit')}</th>
                  <th className="px-3 py-3 text-center">{t('معدل الفائدة', 'Interest %')}</th>
                  <th className="px-3 py-3 text-start">{t('نوع الفائدة', 'Interest Type')}</th>
                  <th className="px-3 py-3 text-start">{t('الوصف:', 'Description')}</th>
                  <th className="px-3 py-3 text-center no-print">{t('الإجراء', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {installmentSystems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400 font-bold">
                      {t('لا توجد خطط أقساط مضافة حالياً — اضغط «+ إضافة» لإنشاء خطة جديدة', 'No installment plans yet — click Add')}
                    </td>
                  </tr>
                ) : (
                  installmentSystems.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-extrabold text-slate-900">{s.name}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-black text-blue-700">{s.number}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-bold">{s.period}</td>
                    <td className="px-3 py-2.5 text-center font-bold">{s.type}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-black text-emerald-700">{s.benefit}%</td>
                    <td className="px-3 py-2.5">{s.benefitType}</td>
                    <td className="px-3 py-2.5 text-slate-500">{s.description || '—'}</td>
                    <td className="px-3 py-2.5 text-center no-print">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => setSysModal({ ...s })}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />{t('تعديل', 'Edit')}
                        </button>
                        <button
                          type="button"
                          title={t('حذف خطة الأقساط', 'Delete Plan')}
                          onClick={() => handleDeleteInstallmentSystem(s)}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />{t('حذف', 'Delete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PAGE 2: كل المبيعات (/installment/sells — 12 Exact Columns)         */}
      {/* =================================================================== */}
      {view === 'sells' && (() => {
        const filteredSells = invoices.filter((inv) => {
          if (sellBranch !== 'all' && (inv.branch || settings.branchName) !== sellBranch) return false;
          if (sellCustomer !== 'all' && (inv.customerName || 'عميل نقدي') !== sellCustomer) return false;
          const total = Number(inv.total || 0);
          const paid = Number(inv.paidAmount ?? total);
          const st = paid >= total ? 'paid' : paid > 0 ? 'partial' : 'due';
          if (sellPayStatus !== 'all' && st !== sellPayStatus) return false;
          if (sellSearch.trim()) {
            const q = sellSearch.trim().toLowerCase();
            return (
              String(inv.invoiceNumber || '').toLowerCase().includes(q) ||
              String(inv.customerName || '').toLowerCase().includes(q)
            );
          }
          return true;
        });

        return (
          <div className="space-y-4 text-xs">
            {/* Collapsible Filter */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden no-print">
              <button
                type="button"
                onClick={() => setSellFilterOpen((p) => !p)}
                className="w-full px-4 py-3 flex items-center justify-between font-black text-blue-700 cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><Filter className="w-4 h-4" />{t('التصفية', 'Filters')}</span>
                <span className="text-[11px] text-slate-400">{sellFilterOpen ? '▲' : '▼'}</span>
              </button>
              {sellFilterOpen && (
                <div className="px-4 pb-4 grid sm:grid-cols-4 gap-3 border-t border-slate-100 pt-3">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">الفرع:</label>
                    <select value={sellBranch} onChange={(e) => setSellBranch(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                      <option value="all">الكل</option>
                      {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">زبون:</label>
                    <select value={sellCustomer} onChange={(e) => setSellCustomer(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                      <option value="all">الكل</option>
                      {customers.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">حالة الدفع:</label>
                    <select value={sellPayStatus} onChange={(e) => setSellPayStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                      <option value="all">الكل</option>
                      <option value="paid">مدفوع</option>
                      <option value="partial">جزئي</option>
                      <option value="due">مستحق</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">بحث برقم الفاتورة / العميل:</label>
                    <input value={sellSearch} onChange={(e) => setSellSearch(e.target.value)} placeholder="بحث..." className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                </div>
              )}
            </div>

            {/* 12-Column Installment Sales Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between no-print">
                <h2 className="font-black text-sm text-slate-900">{t('كل المبيعات (إنشاء تقسيط على الفواتير)', 'All Sales — Add Installment')}</h2>
                <ExcelToolbar
                  compact
                  fileName="مبيعات-التقسيط"
                  sheetName="كل المبيعات"
                  headers={['تاريخ', 'الفاتورة رقم.', 'اسم العميل', 'رقم الاتصال', 'الفرع', 'حالة الدفع', 'طريقة الدفع', 'المبلغ', 'المدفوع', 'بيع مستحق']}
                  rows={filteredSells.map((inv) => {
                    const tot = Number(inv.total || 0);
                    const pd = Number(inv.paidAmount ?? tot);
                    return [inv.date, inv.invoiceNumber, inv.customerName || 'عميل نقدي', inv.customerPhone || '', inv.branch || '', pd >= tot ? 'مدفوع' : pd > 0 ? 'جزئي' : 'مستحق', inv.paymentMethod || 'نقدا', tot, pd, Math.max(0, tot - pd)];
                  })}
                />
              </div>

              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-3 text-center no-print">خيار</th>
                    <th className="px-3 py-3 text-start">تاريخ</th>
                    <th className="px-3 py-3 text-start">الفاتورة رقم.</th>
                    <th className="px-3 py-3 text-start">اسم العميل</th>
                    <th className="px-3 py-3 text-start">رقم الاتصال</th>
                    <th className="px-3 py-3 text-start">الفرع</th>
                    <th className="px-3 py-3 text-center">حالة الدفع</th>
                    <th className="px-3 py-3 text-center">طريقة الدفع</th>
                    <th className="px-3 py-3 text-end">المبلغ</th>
                    <th className="px-3 py-3 text-end">مدفوعات المبيعات</th>
                    <th className="px-3 py-3 text-end">بيع مستحق</th>
                    <th className="px-3 py-3 text-end">مرجعات البيع المستحقه</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSells.length === 0 ? (
                    <tr><td colSpan={12} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد فواتير مبيعات مطابقة</td></tr>
                  ) : (
                    filteredSells.map((inv) => {
                      const tot = Number(inv.total || 0);
                      const paid = Number(inv.paidAmount ?? tot);
                      const due = Math.max(0, tot - paid);
                      const payStatus = due <= 0.01 ? 'مدفوع' : paid > 0 ? 'جزئي' : 'مستحق';
                      const alreadyPlanned = installments.some((p) => p.invoiceNumber === inv.invoiceNumber);
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 text-center relative no-print">
                            <button
                              type="button"
                              onClick={(e) => {
                                if (openSellMenuId === inv.id) {
                                  setOpenSellMenuId(null);
                                  return;
                                }
                                sellTriggerRef.current = e.currentTarget;
                                setOpenSellMenuId(inv.id);
                              }}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer border transition ${
                                openSellMenuId === inv.id
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                              }`}
                            >
                              <span>{t('خيارات', 'Actions')}</span>
                              <ChevronDown className="w-3 h-3" />
                            </button>
                          </td>
                          <td className="px-3 py-2.5 font-mono">{inv.date}</td>
                          <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                          <td className="px-3 py-2.5 font-extrabold text-slate-900">{inv.customerName || 'عميل نقدي'}</td>
                          <td className="px-3 py-2.5 font-mono text-slate-500">{inv.customerPhone || '—'}</td>
                          <td className="px-3 py-2.5">{inv.branch || settings.branchName || 'الفرع الرئيسي'}</td>
                          <td className="px-3 py-2.5 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${payStatus === 'مدفوع' ? 'bg-emerald-100 text-emerald-700' : payStatus === 'جزئي' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}`}>
                              {payStatus}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center">{inv.paymentMethod || 'نقدا'}</td>
                          <td className="px-3 py-2.5 text-end font-black">{formatMoney(tot)}</td>
                          <td className="px-3 py-2.5 text-end font-bold text-emerald-700">{formatMoney(paid)}</td>
                          <td className="px-3 py-2.5 text-end font-bold text-rose-600">{formatMoney(due)}</td>
                          <td className="px-3 py-2.5 text-end text-slate-400">{formatMoney(inv.returnDue || 0)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot className="bg-slate-100 font-black border-t border-slate-200">
                  <tr>
                    <td colSpan={8} className="px-4 py-3 text-end">المجموع:</td>
                    <td className="px-3 py-3 text-end text-blue-700">
                      {formatMoney(filteredSells.reduce((s, i) => s + Number(i.total || 0), 0))}
                    </td>
                    <td className="px-3 py-3 text-end text-emerald-700">
                      {formatMoney(filteredSells.reduce((s, i) => s + Number(i.paidAmount ?? i.total ?? 0), 0))}
                    </td>
                    <td className="px-3 py-3 text-end text-rose-600">
                      {formatMoney(filteredSells.reduce((s, i) => s + Math.max(0, Number(i.total || 0) - Number(i.paidAmount ?? i.total ?? 0)), 0))}
                    </td>
                    <td className="px-3 py-3 text-end">{formatMoney(0)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* PAGE 3: عملاء التقسيط (/installment/customer — 6 Exact Columns)     */}
      {/* =================================================================== */}
      {view === 'customers' && (() => {
        const filteredPlans = installments.filter(
          (p) => custFilterName === 'all' || p.customerName === custFilterName
        );
        const custDueBalance = filteredPlans.reduce((sum, plan) => {
          const rem = (plan.schedule || []).reduce((rs, r) => {
            const tot = Number(r.totalAmount ?? r.amount ?? 0);
            const pd = Number(r.paidAmount ?? (r.status === 'paid' ? tot : 0));
            return rs + Math.max(0, tot - pd);
          }, 0);
          return sum + rem;
        }, 0);

        return (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('العملاء :', 'Customers:')}</label>
                <select
                  value={custFilterName}
                  onChange={(e) => setCustFilterName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                >
                  <option value="all">{t('يرجى الاختيار (الكل)', 'All Customers')}</option>
                  {uniqueInstallmentCustomers.map((cn) => (
                    <option key={cn} value={cn}>{cn}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('الرصيد المستحق:', 'Balance Due:')}</label>
                <input
                  readOnly
                  value={formatMoney(custDueBalance)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-black text-rose-600"
                />
              </div>
            </div>

            <div className="flex justify-end no-print">
              <ExcelToolbar
                compact
                fileName="عملاء-التقسيط"
                sheetName="عملاء التقسيط"
                headers={['العميل', 'تاريخ بدء القسط', 'المبلغ الإجمالي', 'قيمة القسط', 'عدد الأقساط', 'عدد الأقساط المدفوعة']}
                rows={filteredPlans.map((p) => [
                  p.customerName,
                  p.startDate,
                  p.financedAmount || p.totalAmount,
                  p.monthlyAmount,
                  (p.schedule || []).length,
                  (p.schedule || []).filter((r) => r.status === 'paid').length,
                ])}
              />
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('تاريخ بدء القسط', 'Start Date')}</th>
                    <th className="px-4 py-3 text-end">{t('المبلغ الإجمالي', 'Total Amount')}</th>
                    <th className="px-4 py-3 text-end">{t('قيمة القسط', 'Installment Value')}</th>
                    <th className="px-4 py-3 text-center">{t('عدد الأقساط', 'Total Installments')}</th>
                    <th className="px-4 py-3 text-center">{t('عدد الأقساط المدفوعة', 'Paid Installments')}</th>
                    <th className="px-4 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPlans.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد بيانات متاحة في الجدول</td></tr>
                  ) : (
                    filteredPlans.map((plan) => {
                      const paidCnt = (plan.schedule || []).filter((r) => r.status === 'paid').length;
                      const totalCnt = (plan.schedule || []).length || plan.months || 1;
                      return (
                        <tr key={plan.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5">
                            <div className="font-mono font-bold text-slate-800">{plan.startDate}</div>
                            <div className="text-[11px] font-black text-blue-700">{plan.customerName} ({plan.invoiceNumber})</div>
                          </td>
                          <td className="px-4 py-2.5 text-end font-black">{formatMoney(plan.financedAmount || plan.totalAmount)}</td>
                          <td className="px-4 py-2.5 text-end font-black text-blue-700">{formatMoney(plan.monthlyAmount)}</td>
                          <td className="px-4 py-2.5 text-center font-mono font-bold">{totalCnt}</td>
                          <td className="px-4 py-2.5 text-center font-mono font-black text-emerald-700">{paidCnt} / {totalCnt}</td>
                          <td className="px-4 py-2.5 text-center no-print">
                            <div className="inline-flex gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setSheetCustomer(plan.customerName);
                                  setView('sheet');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold cursor-pointer"
                              >
                                كشف الأقساط
                              </button>
                              <button
                                type="button"
                                onClick={() => removeInstallmentPlan(plan.id)}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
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

      {/* =================================================================== */}
      {/* PAGE 4: كشف الأقساط (/installment/installment — 4 KPIs + 13 Cols)   */}
      {/* =================================================================== */}
      {view === 'sheet' && (
        <div className="space-y-4 text-xs">
          {/* Exact 4 Colored Cash Cloud KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-4 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-blue-100">{t('مديونية العميل (شاملة)', 'Total Customer Debt')}</span>
                <User className="w-5 h-5 text-blue-200" />
              </div>
              <div className="text-2xl font-black mt-2">{formatMoney(customerTotalDebt)}</div>
              <div className="text-[11px] text-blue-100 mt-1 border-t border-white/15 pt-1.5">{t('إجمالي الذمة المالية', 'Overall Financial Balance')}</div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-cyan-600 to-teal-600 text-white p-4 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-cyan-100">{t('المجموع المستحق (الأقساط)', 'Total Due (Installments)')}</span>
                <FileSpreadsheet className="w-5 h-5 text-cyan-200" />
              </div>
              <div className="text-2xl font-black mt-2">{formatMoney(totalInstallmentsDueSum)}</div>
              <div className="text-[11px] text-cyan-100 mt-1 border-t border-white/15 pt-1.5">{t('إجمالي الفواتير المختارة', 'Selected Invoices Total')}</div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-green-700 text-white p-4 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-emerald-100">{t('المبلغ المحصل (الأقساط)', 'Collected Amount')}</span>
                <CheckCircle2 className="w-5 h-5 text-emerald-200" />
              </div>
              <div className="text-2xl font-black mt-2">{formatMoney(totalInstallmentsCollectedSum)}</div>
              <div className="text-[11px] text-emerald-100 mt-1 border-t border-white/15 pt-1.5">{t('ما تم دفعه فعلياً', 'Actually Collected')}</div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-rose-600 to-red-700 text-white p-4 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-rose-100">{t('المبلغ المتبقي (الأقساط)', 'Remaining Balance')}</span>
                <Clock className="w-5 h-5 text-rose-200" />
              </div>
              <div className="text-2xl font-black mt-2">{formatMoney(totalInstallmentsRemainingSum)}</div>
              <div className="text-[11px] text-rose-100 mt-1 border-t border-white/15 pt-1.5">{t('مبالغ قيد الانتظار', 'Pending Collection')}</div>
            </div>
          </div>

          {/* Collapsible Filters */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden no-print">
            <button
              type="button"
              onClick={() => setSheetFilterOpen((p) => !p)}
              className="w-full px-4 py-3 flex items-center justify-between font-black text-blue-700 cursor-pointer"
            >
              <span className="flex items-center gap-1.5"><Filter className="w-4 h-4" />{t('التصفية', 'Filters')}</span>
              <span className="text-[11px] text-slate-400">{sheetFilterOpen ? '▲' : '▼'}</span>
            </button>
            {sheetFilterOpen && (
              <div className="px-4 pb-4 grid sm:grid-cols-5 gap-3 border-t border-slate-100 pt-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">العملاء :</label>
                  <select value={sheetCustomer} onChange={(e) => setSheetCustomer(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="all">اختر الكل</option>
                    {uniqueInstallmentCustomers.map((cn) => <option key={cn} value={cn}>{cn}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">حالة القسط :</label>
                  <select value={sheetStatus} onChange={(e) => setSheetStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="all">الكل</option>
                    <option value="مكتمل">مكتمل</option>
                    <option value="جزئي">جزئي</option>
                    <option value="مستحق الدفع">مستحق الدفع</option>
                    <option value="متأخر">متأخر</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">من تاريخ :</label>
                  <input type="date" value={sheetFrom} onChange={(e) => setSheetFrom(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">إلي تاريخ :</label>
                  <input type="date" value={sheetTo} onChange={(e) => setSheetTo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">بحث :</label>
                  <input value={sheetSearch} onChange={(e) => setSheetSearch(e.target.value)} placeholder="فاتورة أو عميل..." className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>
            )}
          </div>

          {/* Exact 13-Column كشف الأقساط Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
            <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <h2 className="font-black text-sm text-slate-900">{t('كشف الأقساط', 'Installments Sheet')}</h2>
              <div className="flex items-center gap-2">
                <ExcelToolbar
                  compact
                  fileName="كشف-الأقساط"
                  sheetName="كشف الأقساط"
                  headers={['الرقم التسلسلي', 'رقم الفاتورة', 'عميل', 'تاريخ الاستحقاق', 'اجمالي مبلغ التقسيط', 'فائدة', 'المجموع', 'المبلغ المدفوع', 'المبلغ المتبقى', 'الأيام المتأخرة', 'حالة', 'تاريخ الدفع']}
                  rows={filteredSheetRows.map((r) => [
                    r.serial,
                    r.invoiceNumber,
                    r.customerName,
                    r.dueDate,
                    r.principalAmount,
                    r.interestAmount,
                    r.totalAmount,
                    r.paidAmount,
                    r.remainingAmount,
                    r.overdueDays,
                    r.statusLabel,
                    r.paidDate || '—',
                  ])}
                />
                <button type="button" onClick={() => window.print()} className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 font-extrabold cursor-pointer">
                  <Printer className="w-3.5 h-3.5 inline me-1" />طباعة
                </button>
              </div>
            </div>

            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-center">الرقم التسلسلي</th>
                  <th className="px-3 py-3 text-start">رقم الفاتورة</th>
                  <th className="px-3 py-3 text-start">عميل</th>
                  <th className="px-3 py-3 text-center">تاريخ الاستحقاق</th>
                  <th className="px-3 py-3 text-end">اجمالي مبلغ التقسيط</th>
                  <th className="px-3 py-3 text-end">فائدة</th>
                  <th className="px-3 py-3 text-end">المجموع</th>
                  <th className="px-3 py-3 text-end">المبلغ المدفوع</th>
                  <th className="px-3 py-3 text-end">المبلغ المتبقى</th>
                  <th className="px-3 py-3 text-center">الأيام المتأخرة</th>
                  <th className="px-3 py-3 text-center">حالة</th>
                  <th className="px-3 py-3 text-center">تاريخ الدفع</th>
                  <th className="px-3 py-3 text-center no-print">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSheetRows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="px-4 py-10 text-center text-slate-400 font-bold">
                      لا توجد بيانات متاحة في الجدول
                    </td>
                  </tr>
                ) : (
                  filteredSheetRows.map((row) => (
                    <tr key={`${row.planId}-${row.no}`} className={`hover:bg-slate-50/70 ${row.overdueDays > 0 ? 'bg-rose-50/35' : ''}`}>
                      <td className="px-3 py-2.5 text-center font-mono font-bold text-slate-600">#{row.no}</td>
                      <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{row.invoiceNumber}</td>
                      <td className="px-3 py-2.5 font-extrabold text-slate-900">{row.customerName}</td>
                      <td className="px-3 py-2.5 text-center font-mono">{row.dueDate}</td>
                      <td className="px-3 py-2.5 text-end font-bold">{formatMoney(row.principalAmount)}</td>
                      <td className="px-3 py-2.5 text-end text-slate-600">{formatMoney(row.interestAmount)}</td>
                      <td className="px-3 py-2.5 text-end font-black text-slate-900">{formatMoney(row.totalAmount)}</td>
                      <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(row.paidAmount)}</td>
                      <td className="px-3 py-2.5 text-end font-black text-rose-600">{formatMoney(row.remainingAmount)}</td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold text-rose-600">
                        {row.overdueDays > 0 ? `${row.overdueDays} يوم` : '0'}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                            row.statusLabel === 'مكتمل'
                              ? 'bg-emerald-100 text-emerald-700'
                              : row.statusLabel === 'جزئي'
                              ? 'bg-amber-100 text-amber-800'
                              : row.statusLabel === 'متأخر'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {row.statusLabel}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-slate-600">{row.paidDate || '—'}</td>
                      <td className="px-3 py-2.5 text-center no-print">
                        <div className="inline-flex items-center gap-1 flex-wrap justify-center">
                          {row.remainingAmount > 0.01 && (
                            <button
                              type="button"
                              onClick={() => openCollectModalForRow(row)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              تحصيل
                            </button>
                          )}
                          {row.paidAmount > 0 && (
                            <button
                              type="button"
                              onClick={() => openReceiptPreviewForRow(row)}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3 h-3" />
                              طباعة الإيصال
                            </button>
                          )}
                          {row.remainingAmount > 0.01 && (
                            <a
                              href={`https://wa.me/${String(row.customerPhone || '201124158545').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`مرحباً ${row.customerName}، تذكير باستحقاق قسط رقم ${row.no} بتاريخ ${row.dueDate} بقيمة ${formatMoney(row.remainingAmount)} — ${settings.businessName || 'المغربي كلاود'}`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              title="تذكير واتساب"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PAGE 5: تقرير اجمالي (/installment/contacts — 4 Exact Columns)      */}
      {/* =================================================================== */}
      {view === 'report' && (() => {
        const repRows = allRows.filter((r) => {
          if (repCustomer !== 'all' && r.customerName !== repCustomer) return false;
          if (repStatus === 'paid' && r.statusLabel !== 'مكتمل') return false;
          if (repStatus === 'due' && r.statusLabel !== 'مستحق الدفع' && r.statusLabel !== 'جزئي') return false;
          if (repStatus === 'overdue' && r.statusLabel !== 'متأخر') return false;
          if (repFrom && r.dueDate < repFrom) return false;
          if (repTo && r.dueDate > repTo) return false;
          return true;
        });

        const byCustomerMap = {};
        repRows.forEach((r) => {
          if (!byCustomerMap[r.customerName]) {
            byCustomerMap[r.customerName] = {
              customerName: r.customerName,
              customerPhone: r.customerPhone,
              totalCount: 0,
              paidCount: 0,
              dueAmount: 0,
            };
          }
          const entry = byCustomerMap[r.customerName];
          entry.totalCount += 1;
          if (r.statusLabel === 'مكتمل') entry.paidCount += 1;
          entry.dueAmount += r.remainingAmount;
        });
        const custAggregates = Object.values(byCustomerMap);
        const totalDueAll = custAggregates.reduce((s, c) => s + c.dueAmount, 0);

        return (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 no-print">
              <h2 className="font-black text-base text-slate-900">{t('تقرير اجمالي', 'Installments Contact Summary Report')}</h2>
              <div className="flex items-center gap-2">
                <ExcelToolbar
                  compact
                  fileName="تقرير-اجمالي-الأقساط"
                  sheetName="تقرير اجمالي"
                  headers={['عميل', 'حالة الدفعة', 'عدد الأقساط', 'المبلغ المتبقي']}
                  rows={custAggregates.map((c) => [
                    c.customerName,
                    c.dueAmount <= 0 ? 'مكتمل' : `${c.paidCount}/${c.totalCount} مدفوع`,
                    c.totalCount,
                    c.dueAmount,
                  ])}
                />
                <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                  <Printer className="w-3.5 h-3.5 inline me-1" />طباعة
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 no-print">
              <div>
                <label className="block font-bold text-slate-600 mb-1">العملاء :</label>
                <select value={repCustomer} onChange={(e) => setRepCustomer(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                  <option value="all">كل</option>
                  {uniqueInstallmentCustomers.map((cn) => <option key={cn} value={cn}>{cn}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">اجمالي المبلغ المستحق:</label>
                <input readOnly value={formatMoney(totalDueAll)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-black text-rose-600" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">حالة القسط :</label>
                <select value={repStatus} onChange={(e) => setRepStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                  <option value="all">الكل</option>
                  <option value="paid">مدفوع</option>
                  <option value="due">مستحق</option>
                  <option value="overdue">متأخر</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">من تاريخ :</label>
                <input type="date" value={repFrom} onChange={(e) => setRepFrom(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">إلي تاريخ :</label>
                <input type="date" value={repTo} onChange={(e) => setRepTo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-start">عميل</th>
                    <th className="px-4 py-3 text-center">حالة الدفعة</th>
                    <th className="px-4 py-3 text-center">عدد الأقساط</th>
                    <th className="px-4 py-3 text-center no-print">خيار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custAggregates.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد بيانات متاحة في الجدول</td></tr>
                  ) : (
                    custAggregates.map((c) => (
                      <tr key={c.customerName} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-extrabold text-slate-900">{c.customerName}</td>
                        <td className="px-4 py-2.5 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${c.dueAmount <= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                            {c.dueAmount <= 0 ? 'مدفوع بالكامل' : `متبقي ${formatMoney(c.dueAmount)}`}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-center font-mono font-bold">
                          {c.paidCount} / {c.totalCount}
                        </td>
                        <td className="px-4 py-2.5 text-center no-print">
                          <button
                            type="button"
                            onClick={() => {
                              setSheetCustomer(c.customerName);
                              setView('sheet');
                            }}
                            className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold cursor-pointer"
                          >
                            عرض الكشف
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
      })()}

      {/* =================================================================== */}
      {/* PAGE 6: سداد الديون المرتبط بجميع الأقساط وحساب العميل التلقائي     */}
      {/* =================================================================== */}
      {view === 'debts' && (
        <DebtSettlementView
          onOpenInstallmentSheet={(custName) => {
            setSheetCustomer(custName);
            setView('sheet');
          }}
        />
      )}

      {/* =================================================================== */}
      {/* MODAL 1: إضافة / تعديل خطة التقسيط (/installment/system Modal)      */}
      {/* =================================================================== */}
      {sysModal && (
        <div className="fixed inset-0 z-[95] bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!sysModal.name.trim()) return;
              if (!hasSavedSystems) {
                for (const defSys of DEFAULT_INSTALLMENT_SYSTEMS) {
                  if (defSys.id !== sysModal.id) await saveAddonRecord('installment_systems', defSys);
                }
              }
              await saveAddonRecord('installment_systems', {
                ...sysModal,
                id: sysModal.id || `ins-sys-${Date.now()}`,
                name: sysModal.name.trim(),
                number: Number(sysModal.number || 6),
                period: Number(sysModal.period || 1),
                benefit: Number(sysModal.benefit || 0),
                latfines: Number(sysModal.latfines || 0),
              });
              setSysModal(null);
              showToast(t('تم حفظ خطة التقسيط بنجاح', 'Installment system saved'));
            }}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-slate-900">
                {sysModal.id ? t('تعديل خطة التقسيط', 'Edit Plan') : t('إضافة خطة التقسيط', 'Add Installment Plan')}
              </h3>
              <button type="button" onClick={() => setSysModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">اسم الخطة:*</label>
                <input required placeholder="Name" value={sysModal.name} onChange={(e) => setSysModal({ ...sysModal, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">عدد الأقساط :*</label>
                <input type="number" min="1" required value={sysModal.number} onChange={(e) => setSysModal({ ...sysModal, number: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">فترة السداد بين الأقساط:</label>
                <div className="flex gap-1.5">
                  <input type="number" min="1" required value={sysModal.period} onChange={(e) => setSysModal({ ...sysModal, period: e.target.value })} className="w-24 px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
                  <select value={sysModal.type} onChange={(e) => setSysModal({ ...sysModal, type: e.target.value })} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="يوم">يوم</option>
                    <option value="شهر">شهر</option>
                    <option value="سنة">سنة</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">نسبة الفائدة % / نوع الفائدة:</label>
                <div className="flex gap-1.5">
                  <input type="number" step="0.1" required value={sysModal.benefit} onChange={(e) => setSysModal({ ...sysModal, benefit: e.target.value })} className="w-20 px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
                  <select value={sysModal.benefitType} onChange={(e) => setSysModal({ ...sysModal, benefitType: e.target.value })} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="فائدة بسيطة">فائدة بسيطة</option>
                    <option value="فائدة مركبة">فائدة مركبة</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">عقوبة التأخير في السداد %:</label>
                <div className="flex gap-1.5">
                  <input type="number" step="0.1" required value={sysModal.latfines} onChange={(e) => setSysModal({ ...sysModal, latfines: e.target.value })} className="w-24 px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
                  <select value={sysModal.latfinesType} onChange={(e) => setSysModal({ ...sysModal, latfinesType: e.target.value })} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="يوم">يوم</option>
                    <option value="شهر">شهر</option>
                    <option value="سنة">سنة</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">وصف:</label>
                <input value={sysModal.description || ''} onChange={(e) => setSysModal({ ...sysModal, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setSysModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: إضافة تقسيط من الفاتورة (Cash Cloud Add Installment Modal) */}
      {/* =================================================================== */}
      {addInstModal && (() => {
        const principal = Math.max(0, Number(addInstModal.installmentValue || 0) - Number(addInstModal.advanced || 0));
        const math = calcInstallmentMath({
          principal,
          count: Number(addInstModal.number || 1),
          period: Number(addInstModal.period || 1),
          unit: addInstModal.type || 'شهر',
          benefitPct: Number(addInstModal.benefit || 0),
          benefitType: addInstModal.benefitType || 'فائدة بسيطة',
        });
        return (
          <div className="fixed inset-0 z-[95] bg-slate-900/55 flex items-center justify-center p-4 no-print">
            <form onSubmit={handleSaveInstallmentFromSale} className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900">تقسيط الفاتورة — {addInstModal.invoiceNumber}</h3>
                <button type="button" onClick={() => setAddInstModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              <div className="grid sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                <div><div className="text-[10px] text-slate-500">اسم العميل :</div><div className="font-black">{addInstModal.customerName}</div></div>
                <div><div className="text-[10px] text-slate-500">إجمالي الفاتورة :</div><div className="font-black text-blue-700">{formatMoney(addInstModal.totalFat)}</div></div>
                <div><div className="text-[10px] text-slate-500">إجمالي المدفوع :</div><div className="font-black text-emerald-700">{formatMoney(addInstModal.totalPaid)}</div></div>
                <div><div className="text-[10px] text-slate-500">الدفع المستحق :</div><div className="font-black text-rose-600">{formatMoney(addInstModal.totalReq)}</div></div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">خطة التقسيط:</label>
                  <select
                    value={addInstModal.systemId}
                    onChange={(e) => {
                      const sys = installmentSystems.find((s) => s.id === e.target.value);
                      if (!sys) return;
                      setAddInstModal((p) => ({
                        ...p,
                        systemId: sys.id,
                        number: Number(sys.number || 6),
                        period: Number(sys.period || 1),
                        type: sys.type || 'شهر',
                        benefit: Number(sys.benefit || 0),
                        benefitType: sys.benefitType || 'فائدة بسيطة',
                        latfines: Number(sys.latfines || 0),
                        latfinesType: sys.latfinesType || 'شهر',
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  >
                    {installmentSystems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">الدفع المقدم (يُرحّل تلقائياً للخزينة):</label>
                  <div className="flex gap-1.5">
                    <input type="number" step="0.01" value={addInstModal.advanced} onChange={(e) => setAddInstModal({ ...addInstModal, advanced: e.target.value })} className="w-1/2 px-2.5 py-2 rounded-xl border border-slate-200 font-mono font-bold text-emerald-700" />
                    <select value={addInstModal.advancedMethod || 'نقدا'} onChange={(e) => setAddInstModal({ ...addInstModal, advancedMethod: e.target.value })} className="w-1/2 px-2 py-2 rounded-xl border border-slate-200 font-bold text-[11px]">
                      <option value="نقدا">نقداً</option>
                      <option value="بطاقة ائتمان / POS">بطاقة / شبكة</option>
                      <option value="تحويل بنكي">تحويل بنكي</option>
                      <option value="إنستا باي">إنستا باي</option>
                      <option value="فودافون كاش / محفظة">محفظة إلكترونية</option>
                      <option value="شيك">شيك</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">اجمالي مبلغ التقسيط:</label>
                  <input type="number" step="0.01" value={addInstModal.installmentValue} onChange={(e) => setAddInstModal({ ...addInstModal, installmentValue: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-blue-700" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">عدد الأقساط:*</label>
                  <input type="number" value={addInstModal.number} onChange={(e) => setAddInstModal({ ...addInstModal, number: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">مدة القسط:</label>
                  <div className="flex gap-1">
                    <input type="number" value={addInstModal.period} onChange={(e) => setAddInstModal({ ...addInstModal, period: e.target.value })} className="w-16 px-2 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
                    <select value={addInstModal.type} onChange={(e) => setAddInstModal({ ...addInstModal, type: e.target.value })} className="flex-1 px-2 py-2 rounded-xl border border-slate-200 font-bold">
                      <option value="يوم">يوم</option><option value="شهر">شهر</option><option value="سنة">سنة</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">تاريخ أول قسط:</label>
                  <input type="date" value={addInstModal.startDate} onChange={(e) => setAddInstModal({ ...addInstModal, startDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">نسبة الفائدة % <span className="text-[10px] text-rose-600">(سنوياً)</span>:</label>
                  <input type="number" step="0.1" value={addInstModal.benefit} onChange={(e) => setAddInstModal({ ...addInstModal, benefit: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">نوع الفائدة:</label>
                  <select value={addInstModal.benefitType} onChange={(e) => setAddInstModal({ ...addInstModal, benefitType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="فائدة بسيطة">فائدة بسيطة</option><option value="فائدة مركبة">فائدة مركبة</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">غرامة التأخير %:</label>
                  <input type="number" step="0.1" value={addInstModal.latfines} onChange={(e) => setAddInstModal({ ...addInstModal, latfines: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-center">
                <div><div className="text-slate-600 font-bold">فائدة إجمالية :</div><div className="font-black text-base text-slate-900">{formatMoney(math.totalInterest)}</div></div>
                <div><div className="text-slate-600 font-bold">إجمالي الدفع :</div><div className="font-black text-base text-blue-700">{formatMoney(math.totalPay)}</div></div>
                <div><div className="text-slate-600 font-bold">قيمة القسط :</div><div className="font-black text-base text-emerald-700">{formatMoney(math.perInstallment)}</div></div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setAddInstModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">إضافة وتوليد جدول الأقساط</button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* MODAL 3: نافذة تحصيل القسط (Collect Payment + Print Option)          */}
      {/* =================================================================== */}
      {collectTarget && (
        <div className="fixed inset-0 z-[95] bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <form onSubmit={handleConfirmCollection} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-sm text-slate-900">تحصيل القسط رقم #{collectTarget.no}</h3>
                <p className="text-[11px] text-slate-500">{collectTarget.customerName} — فاتورة {collectTarget.invoiceNumber}</p>
              </div>
              <button type="button" onClick={() => setCollectTarget(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
              <div><div className="text-[10px] text-slate-500">قيمة القسط</div><div className="font-black text-slate-900">{formatMoney(collectTarget.totalAmount)}</div></div>
              <div><div className="text-[10px] text-slate-500">المدفوع</div><div className="font-black text-emerald-700">{formatMoney(collectTarget.paidAmount)}</div></div>
              <div><div className="text-[10px] text-slate-500">المتبقي</div><div className="font-black text-rose-600">{formatMoney(collectTarget.remainingAmount)}</div></div>
            </div>

            {collectTarget.remainingAmount > 0.01 && (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-500">سداد جزئي أو كامل:</span>
                  {[
                    { label: 'جزئي 25%', amt: Math.round(collectTarget.remainingAmount * 0.25 * 100) / 100 },
                    { label: 'جزئي 50%', amt: Math.round(collectTarget.remainingAmount * 0.5 * 100) / 100 },
                    { label: 'جزئي 75%', amt: Math.round(collectTarget.remainingAmount * 0.75 * 100) / 100 },
                    { label: 'كامل القسط', amt: collectTarget.remainingAmount },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setCollectForm((p) => ({ ...p, amount: String(opt.amt) }))}
                      className={`px-2 py-1 rounded-lg font-black text-[10px] border cursor-pointer ${
                        Number(collectForm.amount) === opt.amt
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {Number(collectForm.amount || 0) > 0 && Number(collectForm.amount || 0) < collectTarget.remainingAmount - 0.01 && (
                  <div className="text-[10px] font-black text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
                    سداد جزئي من القسط — المديونية المتبقية من هذا القسط بعد السداد:{' '}
                    {formatMoney(Math.max(0, collectTarget.remainingAmount - Number(collectForm.amount || 0)))}
                  </div>
                )}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">المبلغ المدفوع:*</label>
                <input
                  type="number"
                  step="0.01"
                  max={collectTarget.remainingAmount > 0 ? collectTarget.remainingAmount : undefined}
                  required
                  value={collectForm.amount}
                  onChange={(e) => setCollectForm((p) => ({ ...p, amount: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-black text-emerald-700"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">طريقة الدفع:*</label>
                <select
                  value={collectForm.paymentMethod}
                  onChange={(e) => setCollectForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="نقدا">نقداً (خزينة)</option>
                  <option value="بطاقة ائتمان / POS">بطاقة ائتمان / POS</option>
                  <option value="تحويل بنكي">تحويل بنكي</option>
                  <option value="إنستا باي">إنستا باي (InstaPay)</option>
                  <option value="فودافون كاش / محفظة">فودافون كاش / محفظة إلكترونية</option>
                  <option value="أورنج / اتصالات كاش">أورنج / اتصالات كاش</option>
                  <option value="شيك بنكي">شيك بنكي</option>
                  <option value="نقداً + تحويل بنكي">دفع مقسم (نقداً + تحويل بنكي)</option>
                  <option value="نقداً + محفظة إلكترونية">دفع مقسم (نقداً + محفظة إلكترونية)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">تاريخ الدفع:</label>
                <input
                  type="date"
                  value={collectForm.paidDate}
                  onChange={(e) => setCollectForm((p) => ({ ...p, paidDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">ملاحظات:</label>
                <input
                  value={collectForm.notes}
                  onChange={(e) => setCollectForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="اختياري..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            {canDirectTreasury && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-emerald-900 text-[11px]">الربط بالخزينة والتصفية:</span>
                  <div className="inline-flex rounded-lg bg-white border border-emerald-200 p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setCollectForm((p) => ({ ...p, treasuryMode: 'collector_due' }))}
                      className={`px-2 py-0.5 rounded font-black cursor-pointer ${
                        (collectForm.treasuryMode || 'collector_due') === 'collector_due' ? 'bg-slate-900 text-white' : 'text-slate-600'
                      }`}
                    >
                      عهدة المحصّل
                    </button>
                    <button
                      type="button"
                      onClick={() => setCollectForm((p) => ({ ...p, treasuryMode: 'direct_vault' }))}
                      className={`px-2 py-0.5 rounded font-black cursor-pointer ${
                        collectForm.treasuryMode === 'direct_vault' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                      }`}
                    >
                      توريد مباشر للخزينة
                    </button>
                  </div>
                </div>
                {collectForm.treasuryMode === 'direct_vault' && (
                  <select
                    value={collectForm.treasuryVaultId || 'vault-main'}
                    onChange={(e) => setCollectForm((p) => ({ ...p, treasuryVaultId: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white font-bold text-[11px]"
                  >
                    {treasuryVaults.map((v) => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <label className="flex items-center gap-2 font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-2.5 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(collectForm.autoPrintReceipt)}
                onChange={(e) => setCollectForm((p) => ({ ...p, autoPrintReceipt: e.target.checked }))}
                className="w-4 h-4 accent-blue-600"
              />
              <Printer className="w-4 h-4" />
              <span>طباعة إيصال التحصيل تلقائياً عند الحفظ</span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setCollectTarget(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
                <Printer className="w-4 h-4" />
                حفظ التحصيل وطباعة الإيصال
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 4: إيصال تحصيل القسط (Receipt Preview & Thermal/A4 Print)     */}
      {/* =================================================================== */}
      {receiptData && (
        <div className="fixed inset-0 z-[98] bg-slate-900/65 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">إيصال تحصيل قسط</h3>
                  <p className="text-[11px] font-mono text-emerald-700 font-bold">{receiptData.receiptNo}</p>
                </div>
              </div>
              <button type="button" onClick={() => setReceiptData(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <div className="text-center border-b border-dashed border-slate-300 pb-2 mb-2">
                <div className="font-black text-sm text-slate-900">{settings.businessName || 'المغــــــربي كلاود'}</div>
                <div className="text-[11px] text-slate-500">سند / إيصال سداد قسط</div>
              </div>
              <div className="flex justify-between"><span className="text-slate-500">العميل:</span><span className="font-black text-slate-900">{receiptData.customerName}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">رقم الفاتورة:</span><span className="font-mono font-bold text-blue-700">{receiptData.invoiceNumber}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">رقم القسط:</span><span className="font-bold">#{receiptData.installmentNo} من {receiptData.totalInstallments}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">تاريخ التحصيل:</span><span className="font-mono">{receiptData.paidDate}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">طريقة الدفع:</span><span className="font-bold">{receiptData.paymentMethod}</span></div>
              <div className="flex justify-between pt-2 border-t border-slate-200"><span className="font-bold text-emerald-700">المبلغ المحصل الآن:</span><span className="font-black text-base text-emerald-700">{formatMoney(receiptData.collectedNow)}</span></div>
              <div className="flex justify-between"><span className="font-bold text-amber-700">المديونية المتبقية:</span><span className="font-black text-amber-700">{receiptData.contractRemainingAfter <= 0.01 ? 'خالص بالكامل (0)' : formatMoney(receiptData.contractRemainingAfter)}</span></div>
              <div className="flex justify-center pt-2">
                <QrCodeSvg value={`${receiptData.receiptNo}|${receiptData.customerName}|${receiptData.collectedNow}`} size={72} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => triggerPrintReceiptWindow(receiptData, 'thermal')}
                className="py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                طباعة الإيصال (حراري)
              </button>
              <button
                type="button"
                onClick={() => triggerPrintReceiptWindow(receiptData, 'a4')}
                className="py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                طباعة A4
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <a
                href={`https://wa.me/${String(receiptData.customerPhone || '201124158545').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`✅ إيصال تحصيل قسط (${receiptData.receiptNo})\nالعميل: ${receiptData.customerName}\nالقسط رقم: #${receiptData.installmentNo} من ${receiptData.totalInstallments}\nالمبلغ المدفوع: ${formatMoney(receiptData.collectedNow)}\nالمديونية المتبقية: ${receiptData.contractRemainingAfter <= 0.01 ? 'خالص بالكامل' : formatMoney(receiptData.contractRemainingAfter)}\nشكراً لتعاملكم معنا — ${settings.businessName || 'المغربي كلاود'}`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-2 rounded-xl bg-emerald-600 text-white font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                إرسال الإيصال واتساب
              </a>
              <button type="button" onClick={() => setReceiptData(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
      {/* =================================================================== */}
      {/* FLOATING PORTAL 12-ITEM CASH CLOUD ACTIONS MENU (/installment/sells)*/}
      {/* =================================================================== */}
      {openSellMenuId && (() => {
        const inv = invoices.find((x) => x.id === openSellMenuId);
        if (!inv) return null;
        const menuItemCls =
          'w-full px-3.5 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 text-start cursor-pointer transition';
        return createPortal(
          <div
            ref={sellMenuRef}
            style={{
              position: 'fixed',
              top: sellMenuPos.top,
              left: sellMenuPos.left,
              maxHeight: sellMenuPos.maxHeight,
            }}
            dir="rtl"
            className="z-[120] w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 py-1.5 overflow-y-auto text-xs font-bold"
          >
            {/* 1. تقسيط الفاتورة */}
            <button
              type="button"
              onClick={() => {
                setOpenSellMenuId(null);
                openAddInstallmentForSale(inv);
              }}
              className="w-full px-3.5 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 font-extrabold text-start cursor-pointer"
            >
              <Banknote className="w-3.5 h-3.5 text-emerald-600" />
              {t('تقسيط الفاتورة', 'Installment on Invoice')}
            </button>

            {/* 2. فحص */}
            <button
              type="button"
              onClick={() => {
                setOpenSellMenuId(null);
                setInspectSaleInv(inv);
              }}
              className={menuItemCls}
            >
              <Eye className="w-3.5 h-3.5 text-blue-600" />
              {t('فحص', 'View')}
            </button>

            {/* 3. تعديل */}
            {hasPermission('sell.update') && (
              <button
                type="button"
                onClick={() => {
                  setOpenSellMenuId(null);
                  setEditingSaleInv({
                    ...inv,
                    items: (inv.items || []).map((l) => ({ ...l })),
                  });
                }}
                className={menuItemCls}
              >
                <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                {t('تعديل', 'Edit')}
              </button>
            )}

            {/* 4. حذف */}
            {hasPermission('sell.delete') && (
              <button
                type="button"
                onClick={async () => {
                  setOpenSellMenuId(null);
                  if (!window.confirm(t(`هل أنت متأكد من حذف الفاتورة ${inv.invoiceNumber}؟`, 'Delete this invoice?'))) return;
                  await removeInvoice(inv.id);
                }}
                className="w-full px-3.5 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600 text-start cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('حذف', 'Delete')}
              </button>
            )}

            {/* 5. طباعة الفاتورة */}
            <button
              type="button"
              onClick={() => {
                setOpenSellMenuId(null);
                printThermalHtml({
                  invoice: inv,
                  settings,
                  formatMoney,
                  printedBy: user?.displayName || user?.username || user?.email || settings?.ownerName || 'المدير',
                });
              }}
              className={menuItemCls}
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              {t('طباعة الفاتورة', 'Print Invoice')}
            </button>

            {/* 6. التغليف */}
            <button
              type="button"
              onClick={() => {
                setOpenSellMenuId(null);
                printPackingSlip(inv);
              }}
              className={menuItemCls}
            >
              <Package className="w-3.5 h-3.5 text-amber-600" />
              {t('التغليف', 'Packing Slip')}
            </button>

            {/* 7. تعديل الشحن والتوصيل */}
            <button
              type="button"
              onClick={() => {
                setOpenSellMenuId(null);
                setShippingModalInv({
                  ...inv,
                  shippingStatus: inv.shippingStatus || 'تم الطلب',
                  shippingAddress: inv.shippingAddress || '',
                  shippingDetails: inv.shippingDetails || '',
                  deliveredTo: inv.deliveredTo || inv.customerName || '',
                  shipping: inv.shipping || 0,
                });
              }}
              className={menuItemCls}
            >
              <Truck className="w-3.5 h-3.5 text-cyan-600" />
              {t('تعديل الشحن والتوصيل', 'Edit Shipping')}
            </button>

            {/* 8. سند القبض */}
            <button
              type="button"
              onClick={() => {
                setOpenSellMenuId(null);
                setPaymentsModalInv(inv);
              }}
              className="w-full px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2 text-blue-700 text-start cursor-pointer border-t border-slate-100"
            >
              <Receipt className="w-3.5 h-3.5 text-blue-600" />
              {t('سند القبض', 'View Payments / Voucher')}
            </button>

            {/* 9. مبيعة مكررة */}
            <button
              type="button"
              onClick={async () => {
                setOpenSellMenuId(null);
                const { id: _oldId, ...rest } = inv;
                await createInvoice({
                  ...rest,
                  date: todayIso,
                  invoiceNumber: `INV-${String(Date.now()).slice(-6)}`,
                });
                showToast(t('تم إنشاء مبيعة مكررة من الفاتورة بنجاح', 'Sale duplicated'));
              }}
              className={menuItemCls}
            >
              <Copy className="w-3.5 h-3.5 text-teal-600" />
              {t('مبيعة مكررة', 'Duplicate Sell')}
            </button>

            {/* 10. مرجع المبيعات */}
            {inv.status !== 'returned' && (
              <button
                type="button"
                onClick={async () => {
                  setOpenSellMenuId(null);
                  if (
                    window.confirm(
                      t(
                        `هل تريد عمل ارتجاع وإلغاء الفاتورة ${inv.invoiceNumber} وإرجاع الكميات والحسابات والأقساط لأصلها؟`,
                        `Return & cancel invoice ${inv.invoiceNumber}?`
                      )
                    )
                  ) {
                    await updateInvoiceStatus(inv, 0, 'returned');
                    onSelectTab?.('sell-return');
                  }
                }}
                className={menuItemCls}
              >
                <RotateCcw className="w-3.5 h-3.5 text-orange-600" />
                {t('مرجع المبيعات', 'Sell Return')}
              </button>
            )}

            {/* 11. عرض رابط الفاتورة */}
            <button
              type="button"
              onClick={async () => {
                setOpenSellMenuId(null);
                await syncPublicCustomerPortal(inv);
                const url = getCustomerPortalUrl(inv);
                navigator.clipboard?.writeText(url);
                showToast(t('تم فتح ونسخ رابط الفاتورة بنجاح', 'Invoice link opened & copied'));
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
              className={menuItemCls}
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
              {t('عرض رابط الفاتورة', 'View Invoice URL')}
            </button>

            {/* 12. إشعار بيع جديد */}
            <button
              type="button"
              onClick={() => {
                setOpenSellMenuId(null);
                shareInvoiceWhatsApp(inv, 'new_sale');
              }}
              className="w-full px-3.5 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 text-start cursor-pointer border-t border-slate-100"
            >
              <Bell className="w-3.5 h-3.5 text-emerald-600" />
              {t('إشعار بيع جديد', 'New Sale Notification')}
            </button>
          </div>,
          document.body
        );
      })()}

      {/* =================================================================== */}
      {/* MODAL A: فحص الفاتورة (InvoiceReceiptModal)                         */}
      {/* =================================================================== */}
      {inspectSaleInv && (
        <InvoiceReceiptModal invoice={inspectSaleInv} onClose={() => setInspectSaleInv(null)} />
      )}

      {/* =================================================================== */}
      {/* MODAL B: تعديل الفاتورة (Edit Sale Modal)                           */}
      {/* =================================================================== */}
      {editingSaleInv && (
        <div className="fixed inset-0 z-[96] bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const subtotal = (editingSaleInv.items || []).reduce(
                (s, l) => s + Number(l.qty || 0) * Number(l.price || 0),
                0
              );
              const discount = Math.max(0, Number(editingSaleInv.discount || 0));
              const shipping = Math.max(0, Number(editingSaleInv.shipping || 0));
              const vatAmount = Math.max(0, Number(editingSaleInv.vatAmount || 0));
              const total = Math.max(0, Math.round((subtotal - discount + vatAmount + shipping) * 100) / 100);
              const paidAmount = Math.max(0, Math.min(total, Number(editingSaleInv.paidAmount || 0)));
              const status = total - paidAmount <= 0.01 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid';
              await updateInvoice({
                ...editingSaleInv,
                subtotal,
                discount,
                shipping,
                vatAmount,
                total,
                paidAmount,
                status,
              });
              setEditingSaleInv(null);
            }}
            className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-slate-900">تعديل الفاتورة — {editingSaleInv.invoiceNumber}</h3>
              <button type="button" onClick={() => setEditingSaleInv(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">اسم العميل:</label>
                <input
                  value={editingSaleInv.customerName || ''}
                  onChange={(e) => setEditingSaleInv({ ...editingSaleInv, customerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">المدفوع:</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingSaleInv.paidAmount ?? 0}
                  onChange={(e) => setEditingSaleInv({ ...editingSaleInv, paidAmount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-emerald-700"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">الخصم:</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingSaleInv.discount ?? 0}
                  onChange={(e) => setEditingSaleInv({ ...editingSaleInv, discount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">الشحن والتوصيل:</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingSaleInv.shipping ?? 0}
                  onChange={(e) => setEditingSaleInv({ ...editingSaleInv, shipping: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
            </div>
            <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {(editingSaleInv.items || []).map((it, idx) => (
                <div key={idx} className="p-2.5 flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 truncate flex-1">{it.name}</span>
                  <input
                    type="number"
                    min="1"
                    value={it.qty || 1}
                    onChange={(e) => {
                      const next = editingSaleInv.items.map((row, rIdx) =>
                        rIdx === idx ? { ...row, qty: Number(e.target.value || 1) } : row
                      );
                      setEditingSaleInv({ ...editingSaleInv, items: next });
                    }}
                    className="w-16 px-2 py-1 rounded border border-slate-200 text-center font-mono"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={it.price || 0}
                    onChange={(e) => {
                      const next = editingSaleInv.items.map((row, rIdx) =>
                        rIdx === idx ? { ...row, price: Number(e.target.value || 0) } : row
                      );
                      setEditingSaleInv({ ...editingSaleInv, items: next });
                    }}
                    className="w-24 px-2 py-1 rounded border border-slate-200 text-end font-mono"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setEditingSaleInv(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                <Save className="w-3.5 h-3.5" />حفظ التعديلات
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL C: تعديل الشحن والتوصيل                                       */}
      {/* =================================================================== */}
      {shippingModalInv && (
        <div className="fixed inset-0 z-[96] bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await updateInvoice({
                ...shippingModalInv,
                shipping: Number(shippingModalInv.shipping || 0),
              });
              setShippingModalInv(null);
              showToast('تم تحديث بيانات الشحن والتوصيل بنجاح');
            }}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-slate-900">تعديل الشحن والتوصيل — {shippingModalInv.invoiceNumber}</h3>
              <button type="button" onClick={() => setShippingModalInv(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">حالة الشحن:</label>
                <select
                  value={shippingModalInv.shippingStatus || 'تم الطلب'}
                  onChange={(e) => setShippingModalInv({ ...shippingModalInv, shippingStatus: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="تم الطلب">تم الطلب</option>
                  <option value="مغلفة">مغلفة</option>
                  <option value="شحنت">شحنت</option>
                  <option value="تم التوصيل">تم التوصيل</option>
                  <option value="ألغيت">ألغيت</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">عنوان الشحن:</label>
                <input
                  value={shippingModalInv.shippingAddress || ''}
                  onChange={(e) => setShippingModalInv({ ...shippingModalInv, shippingAddress: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">تفاصيل الشحن / المندوب:</label>
                <input
                  value={shippingModalInv.shippingDetails || ''}
                  onChange={(e) => setShippingModalInv({ ...shippingModalInv, shippingDetails: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">تم التسليم إلى:</label>
                <input
                  value={shippingModalInv.deliveredTo || ''}
                  onChange={(e) => setShippingModalInv({ ...shippingModalInv, deliveredTo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShippingModalInv(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">تحديث</button>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL D: سند القبض (/payments/{id} — View Payments & + سند قبض)     */}
      {/* =================================================================== */}
      {paymentsModalInv && (() => {
        const liveInv = invoices.find((x) => x.id === paymentsModalInv.id) || paymentsModalInv;
        const tot = Number(liveInv.total || 0);
        const paid = Number(liveInv.paidAmount ?? tot);
        const due = Math.max(0, tot - paid);
        const invPayments = Array.isArray(liveInv.payments) && liveInv.payments.length > 0
          ? liveInv.payments
          : paid > 0
          ? [{ id: 'p-init', date: liveInv.date, refNo: `PAY-${liveInv.invoiceNumber}`, amount: paid, method: liveInv.paymentMethod || 'نقدا', note: '', account: 'الخزينة الرئيسية' }]
          : [];
        return (
          <div className="fixed inset-0 z-[96] bg-slate-900/55 flex items-center justify-center p-4 no-print">
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900">سند القبض (الفاتورة رقم: {liveInv.invoiceNumber})</h3>
                <button type="button" onClick={() => { setPaymentsModalInv(null); setAddVoucherOpen(false); }} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                <div><div className="text-slate-500">اسم الشركة:</div><div className="font-black">{settings.businessName || 'المغربي كلاود'}</div></div>
                <div><div className="text-slate-500">زبون:</div><div className="font-black">{liveInv.customerName || 'عميل نقدي'}</div></div>
                <div>
                  <div className="text-slate-500">الفاتورة رقم. / التاريخ / الحالة:</div>
                  <div className="font-black text-blue-700">{liveInv.invoiceNumber} — {due <= 0.01 ? 'مدفوع' : paid > 0 ? 'جزئي' : 'مستحق'}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => shareInvoiceWhatsApp(liveInv, 'payment_received')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    إرسال إشعار استلام الدفع
                  </button>
                  <button
                    type="button"
                    onClick={() => shareInvoiceWhatsApp(liveInv, 'payment_reminder')}
                    className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    إرسال تذكير الدفع
                  </button>
                </div>
                {due > 0.01 && (
                  <button
                    type="button"
                    onClick={() => {
                      setVoucherForm({ amount: String(due), paymentMethod: 'نقدا', paidOn: todayIso, account: 'الخزينة الرئيسية', notes: '' });
                      setAddVoucherOpen((p) => !p);
                    }}
                    className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    + سند قبض
                  </button>
                )}
              </div>

              {addVoucherOpen && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const addAmt = Number(voucherForm.amount || 0);
                    if (addAmt <= 0) return;
                    const newPaid = Math.min(tot, paid + addAmt);
                    const newEntry = {
                      id: `pay-${Date.now()}`,
                      date: voucherForm.paidOn || todayIso,
                      refNo: `PAY-${String(Date.now()).slice(-6)}`,
                      amount: addAmt,
                      method: voucherForm.paymentMethod,
                      note: voucherForm.notes,
                      account: voucherForm.account,
                      collectorUid: user?.uid || '',
                      collectorName: user?.displayName || user?.name || user?.username || settings?.ownerName || 'المدير',
                      branch: liveInv.branch || liveInv.branchName || settings?.branchName || 'الفرع الرئيسي',
                    };
                    await updateInvoice({
                      ...liveInv,
                      paidAmount: newPaid,
                      status: newPaid >= tot - 0.01 ? 'paid' : 'partial',
                      payments: [...invPayments, newEntry],
                    });
                    setAddVoucherOpen(false);
                    showToast('تم حفظ سند القبض وتحديث دفعات الفاتورة بنجاح');
                  }}
                  className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 space-y-3"
                >
                  <div className="font-black text-blue-900">دفعات العملاء - قبض (إضافة سند قبض)</div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">المبلغ المدفوع:*</label>
                      <input type="number" step="0.01" required value={voucherForm.amount} onChange={(e) => setVoucherForm((p) => ({ ...p, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono font-black text-emerald-700" />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">طريقة الدفع:*</label>
                      <select value={voucherForm.paymentMethod} onChange={(e) => setVoucherForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                        <option value="نقدا">نقدا</option>
                        <option value="بطاقة">بطاقة</option>
                        <option value="شيك بنكي">شيك بنكي</option>
                        <option value="تحويل بنكي">تحويل بنكي</option>
                        <option value="مدفوع مقدماً">مدفوع مقدماً</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">المدفوعة على:*</label>
                      <input type="date" required value={voucherForm.paidOn} onChange={(e) => setVoucherForm((p) => ({ ...p, paidOn: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">حساب:</label>
                      <input value={voucherForm.account} onChange={(e) => setVoucherForm((p) => ({ ...p, account: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">ملاحظات:</label>
                      <input value={voucherForm.notes} onChange={(e) => setVoucherForm((p) => ({ ...p, notes: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setAddVoucherOpen(false)} className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 font-bold cursor-pointer">إغلاق</button>
                    <button type="submit" className="px-5 py-1.5 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">حفظ</button>
                  </div>
                </form>
              )}

              <div className="border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 text-start">تاريخ</th>
                      <th className="px-3 py-2.5 text-start">الرقم المرجعي</th>
                      <th className="px-3 py-2.5 text-end">القيمة</th>
                      <th className="px-3 py-2.5 text-center">طريقة الدفع</th>
                      <th className="px-3 py-2.5 text-start">ملاحظة</th>
                      <th className="px-3 py-2.5 text-start">حساب</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invPayments.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400 font-bold">لا توجد مدفوعات مسجلة حتى الآن</td></tr>
                    ) : (
                      invPayments.map((pm, idx) => (
                        <tr key={pm.id || idx}>
                          <td className="px-3 py-2 font-mono">{pm.date}</td>
                          <td className="px-3 py-2 font-mono font-bold text-blue-700">{pm.refNo}</td>
                          <td className="px-3 py-2 text-end font-black text-emerald-700">{formatMoney(pm.amount)}</td>
                          <td className="px-3 py-2 text-center font-bold">{pm.method}</td>
                          <td className="px-3 py-2 text-slate-500">{pm.note || '—'}</td>
                          <td className="px-3 py-2">{pm.account || 'الخزينة'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => printThermalHtml({ invoice: liveInv, settings, formatMoney, printedBy: user?.displayName || user?.username || user?.email || settings?.ownerName || 'المدير' })} className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 font-extrabold inline-flex items-center gap-1 cursor-pointer">
                  <Printer className="w-3.5 h-3.5" />طباعة
                </button>
                <button type="button" onClick={() => { setPaymentsModalInv(null); setAddVoucherOpen(false); }} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
