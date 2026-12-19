import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  History,
  MessageCircle,
  Plus,
  Printer,
  Receipt,
  Search,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from './ExcelToolbar';
import { getPlanAccessContext } from '../utils/planAccess';
import { escapeHtml } from '../utils/safeHtml';

export function DebtSettlementView({ onOpenInstallmentSheet }) {
  const {
    installments,
    contacts,
    addonData,
    settleCustomerDebts,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    settings,
    user,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const planAccess = useMemo(
    () => getPlanAccessContext({ settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission }),
    [settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission]
  );
  const isTreasuryModuleOnPlan = planAccess.isModuleAllowed('treasury');
  const canDirectTreasury =
    isTreasuryModuleOnPlan &&
    (isSuperAdmin || isCompanyAdmin || hasPermission('treasury.settle') || hasPermission('treasury.access') || hasPermission('module.treasury'));

  const treasuryVaults = useMemo(() => {
    const saved = Array.isArray(addonData?.treasuries) ? addonData.treasuries : [];
    const hasMain = saved.some((v) => v.id === 'vault-main');
    return hasMain
      ? saved
      : [{ id: 'vault-main', name: 'الخزينة الرئيسية', branch: settings?.branchName || 'الفرع الرئيسي' }, ...saved];
  }, [addonData?.treasuries, settings?.branchName]);

  const [treasuryMode, setTreasuryMode] = useState('collector_due'); // 'collector_due' | 'direct_vault'
  const [treasuryVaultId, setTreasuryVaultId] = useState('vault-main');

  const todayIso = new Date().toISOString().slice(0, 10);
  const currentPrinterName =
    user?.displayName || user?.name || user?.username || settings?.ownerName || 'المدير';

  const [searchQuery, setSearchQuery] = useState('');
  const [custDropdownOpen, setCustDropdownOpen] = useState(false);
  const custDropdownRef = useRef(null);
  const [statusFilter, setStatusFilter] = useState('debt'); // 'all' | 'debt' | 'overdue' | 'settled'
  const [selectedCustKey, setSelectedCustKey] = useState('');
  const [planFilterId, setPlanFilterId] = useState('all');
  const [selectedRowKeys, setSelectedRowKeys] = useState([]); // optional subset of `${planId}::${no}`
  const [partialMode, setPartialMode] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('نقداً');
  const [splitMode, setSplitMode] = useState(false);
  const [splitRows, setSplitRows] = useState([
    { method: 'نقداً', amount: '' },
    { method: 'تحويل بنكي', amount: '' },
  ]);
  const [paidDate, setPaidDate] = useState(todayIso);
  const [notes, setNotes] = useState('');
  const [autoPrint, setAutoPrint] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const PAYMENT_METHODS = [
    { value: 'نقداً', label: 'نقداً (خزينة)' },
    { value: 'بطاقة ائتمان / POS', label: 'بطاقة ائتمان / POS' },
    { value: 'تحويل بنكي', label: 'تحويل بنكي' },
    { value: 'إنستا باي', label: 'إنستا باي (InstaPay)' },
    { value: 'فودافون كاش', label: 'فودافون كاش' },
    { value: 'أورنج / اتصالات كاش', label: 'أورنج / اتصالات كاش' },
    { value: 'شيك بنكي', label: 'شيك بنكي' },
    { value: 'خصم من الرصيد', label: 'خصم / تسوية من الرصيد' },
  ];

  const [historySearch, setHistorySearch] = useState('');
  const [activeVoucher, setActiveVoucher] = useState(null);

  const settlementVouchers = useMemo(
    () => (Array.isArray(addonData?.debt_settlements) ? addonData.debt_settlements : []),
    [addonData?.debt_settlements]
  );

  // Build customer-centric consolidated profiles linked to ALL installment contracts
  const customerProfiles = useMemo(() => {
    const map = {};
    (installments || []).forEach((plan) => {
      const key = plan.customerId
        ? `id:${plan.customerId}`
        : `name:${String(plan.customerName || 'عميل تقسيط').trim()}`;
      if (!map[key]) {
        const contact = (contacts || []).find(
          (c) =>
            (plan.customerId && c.id === plan.customerId) ||
            (plan.customerName && String(c.name || '').trim() === String(plan.customerName).trim())
        );
        map[key] = {
          key,
          customerId: plan.customerId || contact?.id || '',
          customerName: plan.customerName || contact?.name || 'عميل تقسيط',
          customerPhone: plan.customerPhone || contact?.phone || '',
          plans: [],
          rows: [],
          totalFinanced: 0,
          totalPaid: 0,
          totalRemaining: 0,
          overdueAmount: 0,
          overdueCount: 0,
          openRowsCount: 0,
          paidRowsCount: 0,
          totalRowsCount: 0,
          nextDueDate: '',
        };
      }
      const entry = map[key];
      entry.plans.push(plan);
      const sched = plan.schedule || [];
      sched.forEach((r) => {
        const tot = Math.round(Number(r.totalAmount ?? r.amount ?? 0) * 100) / 100;
        const pd = Math.round(Number(r.paidAmount ?? (r.status === 'paid' ? tot : 0)) * 100) / 100;
        const rem = Math.max(0, Math.round((tot - pd) * 100) / 100);
        const msDiff =
          new Date(`${todayIso}T00:00:00`).getTime() - new Date(`${r.dueDate}T00:00:00`).getTime();
        const overdueDays = rem > 0.01 && r.dueDate && msDiff > 0 ? Math.floor(msDiff / 86400000) : 0;

        entry.totalFinanced += tot;
        entry.totalPaid += pd;
        entry.totalRemaining += rem;
        entry.totalRowsCount += 1;
        if (rem <= 0.01 || r.status === 'paid') {
          entry.paidRowsCount += 1;
        } else {
          entry.openRowsCount += 1;
          if (!entry.nextDueDate || (r.dueDate && r.dueDate < entry.nextDueDate)) {
            entry.nextDueDate = r.dueDate;
          }
        }
        if (overdueDays > 0) {
          entry.overdueAmount += rem;
          entry.overdueCount += 1;
        }

        entry.rows.push({
          ...r,
          planId: plan.id,
          invoiceNumber: plan.invoiceNumber || '—',
          planDescription: plan.description || '',
          totalInstallments: sched.length || 1,
          totalAmount: tot,
          paidAmount: pd,
          remainingAmount: rem,
          overdueDays,
          statusLabel:
            rem <= 0.01 || r.status === 'paid'
              ? 'مكتمل'
              : pd > 0 || r.status === 'partial'
                ? 'جزئي'
                : overdueDays > 0
                  ? 'متأخر'
                  : 'مستحق الدفع',
        });
      });
    });

    const list = Object.values(map).map((item) => {
      item.totalFinanced = Math.round(item.totalFinanced * 100) / 100;
      item.totalPaid = Math.round(item.totalPaid * 100) / 100;
      item.totalRemaining = Math.round(item.totalRemaining * 100) / 100;
      item.overdueAmount = Math.round(item.overdueAmount * 100) / 100;
      item.paidPct =
        item.totalFinanced > 0
          ? Math.min(100, Math.round((item.totalPaid / item.totalFinanced) * 100))
          : 100;
      item.rows.sort((a, b) => {
        const dc = String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
        if (dc !== 0) return dc;
        return Number(a.no || 0) - Number(b.no || 0);
      });
      return item;
    });

    // Sort: Overdue > Active Debt > Settled
    list.sort((a, b) => {
      if (b.overdueAmount !== a.overdueAmount) return b.overdueAmount - a.overdueAmount;
      if (b.totalRemaining !== a.totalRemaining) return b.totalRemaining - a.totalRemaining;
      return String(a.customerName).localeCompare(String(b.customerName));
    });
    return list;
  }, [installments, contacts, todayIso]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (custDropdownRef.current && !custDropdownRef.current.contains(e.target)) {
        setCustDropdownOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setCustDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  // Dropdown matches ALL installment customers regardless of status pill so any client can be picked quickly
  const dropdownMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customerProfiles;
    return customerProfiles.filter(
      (c) =>
        String(c.customerName).toLowerCase().includes(q) ||
        String(c.customerPhone || '').toLowerCase().includes(q) ||
        c.plans.some((p) => String(p.invoiceNumber || '').toLowerCase().includes(q))
    );
  }, [customerProfiles, searchQuery]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customerProfiles.filter((c) => {
      if (statusFilter === 'debt' && c.totalRemaining <= 0.01) return false;
      if (statusFilter === 'overdue' && c.overdueAmount <= 0.01) return false;
      if (statusFilter === 'settled' && c.totalRemaining > 0.01) return false;
      if (!q) return true;
      return (
        String(c.customerName).toLowerCase().includes(q) ||
        String(c.customerPhone || '').toLowerCase().includes(q) ||
        c.plans.some((p) => String(p.invoiceNumber || '').toLowerCase().includes(q))
      );
    });
  }, [customerProfiles, searchQuery, statusFilter]);

  const activeCustomer = useMemo(() => {
    if (selectedCustKey) {
      const exact = customerProfiles.find((c) => c.key === selectedCustKey);
      if (exact) return exact;
    }
    return filteredCustomers[0] || customerProfiles[0] || null;
  }, [selectedCustKey, customerProfiles, filteredCustomers]);

  const scopedRows = useMemo(() => {
    if (!activeCustomer) return [];
    if (planFilterId === 'all') return activeCustomer.rows;
    return activeCustomer.rows.filter((r) => r.planId === planFilterId);
  }, [activeCustomer, planFilterId]);

  const scopedOpenRows = useMemo(
    () => scopedRows.filter((r) => r.remainingAmount > 0.01),
    [scopedRows]
  );

  const targetedOpenRows = useMemo(() => {
    if (!selectedRowKeys.length) return scopedOpenRows;
    const set = new Set(selectedRowKeys);
    const matched = scopedOpenRows.filter((r) => set.has(`${r.planId}::${r.no}`));
    return matched.length > 0 ? matched : scopedOpenRows;
  }, [scopedOpenRows, selectedRowKeys]);

  const scopedRemainingTotal = useMemo(
    () => Math.round(targetedOpenRows.reduce((s, r) => s + r.remainingAmount, 0) * 100) / 100,
    [targetedOpenRows]
  );

  const scopedOverdueTotal = useMemo(
    () =>
      Math.round(
        scopedOpenRows
          .filter((r) => r.overdueDays > 0)
          .reduce((s, r) => s + r.remainingAmount, 0) * 100
      ) / 100,
    [scopedOpenRows]
  );

  const splitTotalAmount = useMemo(
    () =>
      Math.round(
        splitRows.reduce((s, r) => s + Math.max(0, Number(r.amount || 0)), 0) * 100
      ) / 100,
    [splitRows]
  );

  const effectivePayAmount = splitMode ? splitTotalAmount : Number(payAmount || 0);

  // Live FIFO Allocation Preview BEFORE submitting
  const previewAllocations = useMemo(() => {
    const amt = Math.max(0, Math.round(effectivePayAmount * 100) / 100);
    if (!amt || targetedOpenRows.length === 0) {
      return { items: [], applied: 0, remainingAfter: activeCustomer?.totalRemaining || 0 };
    }
    let left = amt;
    const items = [];
    for (const row of targetedOpenRows) {
      if (left <= 0.009) break;
      const take = Math.min(row.remainingAmount, Math.round(left * 100) / 100);
      if (take <= 0) continue;
      left = Math.max(0, Math.round((left - take) * 100) / 100);
      items.push({
        planId: row.planId,
        invoiceNumber: row.invoiceNumber,
        no: row.no,
        dueDate: row.dueDate,
        take,
        rowAfter: Math.max(0, Math.round((row.remainingAmount - take) * 100) / 100),
      });
    }
    const applied = Math.round((amt - left) * 100) / 100;
    const remainingAfter = Math.max(0, Math.round(((activeCustomer?.totalRemaining || 0) - applied) * 100) / 100);
    return { items, applied, remainingAfter };
  }, [effectivePayAmount, targetedOpenRows, activeCustomer]);

  // Global KPI stats
  const kpis = useMemo(() => {
    const debtorsCount = customerProfiles.filter((c) => c.totalRemaining > 0.01).length;
    const totalDebtAll = customerProfiles.reduce((s, c) => s + c.totalRemaining, 0);
    const totalOverdueAll = customerProfiles.reduce((s, c) => s + c.overdueAmount, 0);
    const overdueCustomersCount = customerProfiles.filter((c) => c.overdueAmount > 0.01).length;
    const collectedViaDebtPage = settlementVouchers.reduce((s, v) => s + Number(v.amountPaid || 0), 0);
    return {
      debtorsCount,
      totalDebtAll,
      totalOverdueAll,
      overdueCustomersCount,
      collectedViaDebtPage,
      vouchersCount: settlementVouchers.length,
    };
  }, [customerProfiles, settlementVouchers]);

  const selectCustomer = (cust) => {
    setSelectedCustKey(cust.key);
    setPlanFilterId('all');
    setSelectedRowKeys([]);
    setPartialMode(false);
    const firstOpen = cust.rows.find((r) => r.remainingAmount > 0.01);
    const initialAmt = firstOpen ? String(firstOpen.remainingAmount) : '';
    setPayAmount(initialAmt);
    setSplitRows([
      { method: 'نقداً', amount: initialAmt },
      { method: 'تحويل بنكي', amount: '' },
    ]);
    setNotes('');
    if (statusFilter === 'debt' && cust.totalRemaining <= 0.01) setStatusFilter('all');
    if (statusFilter === 'overdue' && cust.overdueAmount <= 0.01) setStatusFilter('all');
    if (statusFilter === 'settled' && cust.totalRemaining > 0.01) setStatusFilter('all');
  };

  const applyQuickAmount = (amtVal) => {
    const clean = Math.max(0, Math.round(Number(amtVal || 0) * 100) / 100);
    setPayAmount(String(clean));
    if (splitMode) {
      setSplitRows((prev) =>
        prev.map((row, idx) => (idx === 0 ? { ...row, amount: String(clean) } : { ...row, amount: '' }))
      );
    }
  };

  // Consolidated High-Craft Receipt Print (80mm Thermal & A4)
  const printDebtVoucher = (voucher, mode = 'thermal') => {
    if (!voucher) return;
    const w = window.open('', '_blank', 'width=840,height=780');
    if (!w) {
      showToast(t('يرجى السماح بالنوافذ المنبثقة للطباعة', 'Please allow popups to print'), 'error');
      return;
    }
    const isThermal = mode === 'thermal';
    const allocRows = (voucher.allocations || [])
      .map(
        (al) => `
      <tr>
        <td style="padding:5px 4px;border-bottom:1px solid #e2e8f0;">${escapeHtml(al.invoiceNumber || '—')}</td>
        <td style="padding:5px 4px;border-bottom:1px solid #e2e8f0;text-align:center;">#${escapeHtml(al.installmentNo)} / ${escapeHtml(al.totalInstallments)}</td>
        <td style="padding:5px 4px;border-bottom:1px solid #e2e8f0;text-align:center;">${escapeHtml(al.dueDate || '—')}</td>
        <td style="padding:5px 4px;border-bottom:1px solid #e2e8f0;text-align:end;font-weight:800;color:#059669;">${formatMoney(al.paidNow)}</td>
        <td style="padding:5px 4px;border-bottom:1px solid #e2e8f0;text-align:end;">${al.remainingOnRowAfter <= 0.01 ? 'مسدد' : formatMoney(al.remainingOnRowAfter)}</td>
      </tr>`
      )
      .join('');

    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>إيصال سداد مديونية ${escapeHtml(voucher.receiptNo)}</title>
    <style>
      @page { size: ${isThermal ? '80mm auto' : 'A4'}; margin: ${isThermal ? '4mm' : '14mm'}; }
      body { font-family: Tahoma, Arial, sans-serif; color: #0f172a; margin: 0 auto; max-width: ${isThermal ? '72mm' : '182mm'}; padding: ${isThermal ? '4mm' : '14px'}; font-size: ${isThermal ? '11px' : '13px'}; line-height: 1.5; }
      .center { text-align: center; }
      .bold { font-weight: 900; }
      .hdr { border-bottom: 2px dashed #334155; padding-bottom: 8px; margin-bottom: 10px; }
      .row { display: flex; justify-content: space-between; gap: 8px; margin: 4px 0; }
      .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; margin: 8px 0; background: #f8fafc; }
      .total-box { border: 2px solid #059669; background: #ecfdf5; padding: 9px 10px; border-radius: 8px; margin: 10px 0; }
      table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: ${isThermal ? '10px' : '12px'}; }
      th { background: #f1f5f9; padding: 5px 4px; text-align: start; font-weight: 800; border-bottom: 1px solid #cbd5e1; }
      .sign { margin-top: 18px; border-top: 1px dashed #94a3b8; padding-top: 8px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; font-size: ${isThermal ? '9.5px' : '11px'}; color: #475569; }
    </style></head><body>
      <div class="hdr center">
        <div class="bold" style="font-size:${isThermal ? '15px' : '21px'}">${escapeHtml(settings?.businessName || 'المغــــــربي كلاود')}</div>
        ${settings?.phone ? `<div>هاتف: ${escapeHtml(settings.phone)}</div>` : ''}
        <div class="bold" style="margin-top:4px;font-size:${isThermal ? '13px' : '16px'};color:#059669">إيصال سداد مديونية وأقساط</div>
      </div>

      <div class="row"><span>رقم الإيصال:</span><span class="bold">${escapeHtml(voucher.receiptNo)}</span></div>
      <div class="row"><span>تاريخ السداد:</span><span class="bold">${escapeHtml(voucher.paidDate)}</span></div>
      <div class="row"><span>اسم العميل:</span><span class="bold">${escapeHtml(voucher.customerName)}</span></div>
      ${voucher.customerPhone ? `<div class="row"><span>هاتف العميل:</span><span class="bold">${escapeHtml(voucher.customerPhone)}</span></div>` : ''}
      <div class="row"><span>طريقة الدفع:</span><span class="bold">${escapeHtml(voucher.paymentMethod)}</span></div>

      <div class="box">
        <div class="row"><span>إجمالي المديونية قبل السداد:</span><span class="bold">${formatMoney(voucher.debtBefore)}</span></div>
        <div class="row" style="color:#059669"><span>المبلغ المدفوع الآن:</span><span class="bold">${formatMoney(voucher.amountPaid)}</span></div>
        <div class="row" style="color:${voucher.debtAfter <= 0.01 ? '#059669' : '#b45309'}">
          <span>المديونية المتبقية:</span>
          <span class="bold">${voucher.debtAfter <= 0.01 ? 'خالص بالكامل (0)' : formatMoney(voucher.debtAfter)}</span>
        </div>
      </div>

      ${Array.isArray(voucher.paymentBreakdown) && voucher.paymentBreakdown.length > 1 ? `
        <div class="box">
          <div class="bold" style="margin-bottom:4px;">تفاصيل طرق السداد:</div>
          ${voucher.paymentBreakdown.map((sp) => `<div class="row"><span>${escapeHtml(sp.method)}</span><span class="bold">${formatMoney(sp.amount)}</span></div>`).join('')}
        </div>
      ` : ''}

      <div class="total-box">
        <div class="row bold" style="font-size:${isThermal ? '13px' : '15px'};color:#065f46">
          <span>صافي المقبوض نقدياً/إلكترونياً:</span>
          <span>${formatMoney(voucher.amountPaid)}</span>
        </div>
      </div>

      ${allocRows ? `
        <div style="margin-top:8px;">
          <div class="bold" style="font-size:${isThermal ? '11px' : '12px'};margin-bottom:4px;">تفاصيل الأقساط المشمولة بالسداد:</div>
          <table>
            <thead>
              <tr>
                <th>العقد/الفاتورة</th>
                <th style="text-align:center;">القسط</th>
                <th style="text-align:center;">الاستحقاق</th>
                <th style="text-align:end;">المسدد</th>
                <th style="text-align:end;">المتبقي</th>
              </tr>
            </thead>
            <tbody>${allocRows}</tbody>
          </table>
        </div>
      ` : ''}

      ${voucher.notes ? `<div class="row" style="margin-top:8px;"><span>ملاحظات:</span><span>${escapeHtml(voucher.notes)}</span></div>` : ''}

      <div class="sign">
        <span>المحصل: ${escapeHtml(voucher.collectorName || 'الإدارة')}</span>
        <span>القائم بالطباعة: ${escapeHtml(currentPrinterName)}</span>
        <span>توقيع المستلم: ................</span>
      </div>
      <div class="center" style="margin-top:10px;font-size:10px;color:#64748b">شكراً لتعاملكم معنا — تم التطوير @ ELMGHRABI</div>
      <script>setTimeout(()=>window.print(),250)</script>
    </body></html>`);
    w.document.close();
  };

  const handleConfirmDebtPayment = async (e) => {
    e.preventDefault();
    if (!activeCustomer) return;
    const rawAmt = effectivePayAmount;
    if (rawAmt <= 0) {
      return showToast(t('أدخل مبلغ سداد أكبر من صفر', 'Enter payment amount greater than 0'), 'error');
    }
    if (scopedRemainingTotal <= 0.009) {
      return showToast(t('لا توجد مديونية مفتوحة لهذا العميل في النطاق المحدد', 'No open debt in selected scope'), 'info');
    }
    const cappedAmt = Math.min(rawAmt, scopedRemainingTotal);
    const activeSplits = splitMode
      ? splitRows
          .map((sp) => ({ method: sp.method, amount: Math.round(Number(sp.amount || 0) * 100) / 100 }))
          .filter((sp) => sp.amount > 0)
      : [{ method: paymentMethod, amount: cappedAmt }];
    if (splitMode && activeSplits.length === 0) {
      return showToast(t('أدخل قيمة واحدة على الأقل في طرق الدفع المقسمة', 'Enter at least one split payment amount'), 'error');
    }
    setSubmitting(true);
    try {
      const voucher = await settleCustomerDebts({
        customerId: activeCustomer.customerId,
        customerName: activeCustomer.customerName,
        customerPhone: activeCustomer.customerPhone,
        amount: cappedAmt,
        paymentMethod,
        paymentSplits: activeSplits,
        selectedRowKeys: selectedRowKeys.length > 0 ? selectedRowKeys : null,
        treasuryMode: canDirectTreasury ? treasuryMode : 'collector_due',
        treasuryVaultId: treasuryVaultId || 'vault-main',
        paidDate: paidDate || todayIso,
        notes,
        planFilterId,
      });
      if (voucher) {
        setActiveVoucher(voucher);
        setPayAmount('');
        setSelectedRowKeys([]);
        setPartialMode(false);
        setSplitRows([
          { method: 'نقداً', amount: '' },
          { method: 'تحويل بنكي', amount: '' },
        ]);
        setNotes('');
        if (autoPrint) {
          setTimeout(() => printDebtVoucher(voucher, 'thermal'), 180);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filteredVouchers = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return settlementVouchers.filter((v) => {
      if (!q) return true;
      return (
        String(v.customerName || '').toLowerCase().includes(q) ||
        String(v.receiptNo || '').toLowerCase().includes(q) ||
        String(v.customerPhone || '').toLowerCase().includes(q)
      );
    });
  }, [settlementVouchers, historySearch]);

  const sendWhatsAppVoucher = (voucher) => {
    const phone = String(voucher.customerPhone || '').replace(/\D/g, '');
    const msg =
      `إيصال سداد مديونية وأقساط\n` +
      `رقم الإيصال: ${voucher.receiptNo}\n` +
      `العميل: ${voucher.customerName}\n` +
      `التاريخ: ${voucher.paidDate}\n` +
      `المبلغ المدفوع الآن: ${formatMoney(voucher.amountPaid)}\n` +
      `المديونية قبل السداد: ${formatMoney(voucher.debtBefore)}\n` +
      `المديونية المتبقية: ${voucher.debtAfter <= 0.01 ? 'خالص بالكامل' : formatMoney(voucher.debtAfter)}\n` +
      `طريقة الدفع: ${voucher.paymentMethod}\n` +
      `${settings?.businessName || 'المغــــــربي كلاود'}`;
    const url = phone
      ? `https://wa.me/${phone.startsWith('0') ? `2${phone}` : phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Top 4 Debt Settlement KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-rose-200/80 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500">{t('إجمالي مديونية العملاء', 'Total Customer Debts')}</p>
            <p className="text-xl font-black text-rose-600 mt-1">{formatMoney(kpis.totalDebtAll)}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{t('مرتبطة بجميع الأقساط المفتوحة', 'Linked across all installments')}</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500">{t('متأخرات مستحقة فوراً', 'Overdue Debt Amount')}</p>
            <p className="text-xl font-black text-amber-600 mt-1">{formatMoney(kpis.totalOverdueAll)}</p>
            <p className="text-[10px] text-amber-700/80 mt-0.5 font-bold">
              {kpis.overdueCustomersCount} {t('عميل لديهم متأخرات', 'customers overdue')}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-blue-200/80 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500">{t('العملاء المدينون حالياً', 'Active Debt Customers')}</p>
            <p className="text-xl font-black text-blue-700 mt-1">{kpis.debtorsCount}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {t('من إجمالي', 'out of')} {customerProfiles.length} {t('عميل تقسيط', 'installment clients')}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500">{t('المحصّل عبر سداد الديون', 'Debt Payments Collected')}</p>
            <p className="text-xl font-black text-emerald-600 mt-1">{formatMoney(kpis.collectedViaDebtPage)}</p>
            <p className="text-[10px] text-emerald-700/80 mt-0.5 font-bold">
              {kpis.vouchersCount} {t('إيصال سداد مسجل', 'recorded receipts')}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Directory (Right) + Active Customer Settlement Workspace (Left) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Customer Directory Column */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3 no-print">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600" />
              {t('عملاء المديونية والأقساط', 'Debtors & Installment Accounts')}
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-black text-[10px]">
              {filteredCustomers.length}
            </span>
          </div>

          <div className="relative" ref={custDropdownRef}>
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setCustDropdownOpen(true)}
              onClick={() => setCustDropdownOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCustDropdownOpen(true);
              }}
              placeholder={
                activeCustomer
                  ? t(`ابحث أو اختر عميل تقسيط... (${activeCustomer.customerName})`, `Search or select client... (${activeCustomer.customerName})`)
                  : t('ابحث أو اختر عميل تقسيط بالاسم أو الهاتف...', 'Search or pick installment customer...')
              }
              className="w-full ps-9 pe-16 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-400 outline-none font-bold"
            />
            <div className="absolute top-1/2 -translate-y-1/2 end-2 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCustDropdownOpen(true);
                  }}
                  title={t('مسح البحث', 'Clear')}
                  className="p-1 rounded-lg hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setCustDropdownOpen((prev) => !prev)}
                title={t('عرض قائمة عملاء التقسيط', 'Show installment customers')}
                className="p-1 rounded-lg hover:bg-slate-200/80 text-slate-500 cursor-pointer"
              >
                <ChevronDown className={`w-4 h-4 transition-transform ${custDropdownOpen ? 'rotate-180 text-blue-600' : ''}`} />
              </button>
            </div>

            {custDropdownOpen && (
              <div className="absolute z-40 start-0 end-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-black text-slate-600">
                  <span>{t('اختر من عملاء التقسيط', 'Select Installment Customer')}</span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{dropdownMatches.length}</span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {dropdownMatches.length === 0 ? (
                    <div className="px-4 py-6 text-center text-slate-400 font-bold">
                      {t('لا يوجد عملاء تقسيط مطابقون', 'No matching installment customers')}
                    </div>
                  ) : (
                    dropdownMatches.map((c) => {
                      const isActive = activeCustomer?.key === c.key;
                      return (
                        <button
                          key={c.key}
                          type="button"
                          onClick={() => {
                            selectCustomer(c);
                            setSearchQuery('');
                            setCustDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2.5 text-start flex items-center justify-between gap-2 transition cursor-pointer ${
                            isActive ? 'bg-blue-50/90' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${
                                c.overdueAmount > 0
                                  ? 'bg-rose-100 text-rose-700'
                                  : c.totalRemaining > 0.01
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {String(c.customerName || 'ع').slice(0, 1)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-black text-slate-900 truncate flex items-center gap-1.5">
                                <span>{c.customerName}</span>
                                {isActive && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-600 text-white font-black">
                                    {t('محدد', 'Active')}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-500 font-bold truncate">
                                {c.customerPhone || t('بدون هاتف', 'No phone')} • {c.plans.length} {t('عقد', 'contracts')} • {c.openRowsCount} {t('قسط متبقي', 'open')}
                              </div>
                            </div>
                          </div>
                          <div className="text-end shrink-0">
                            <div className={`font-black text-xs ${c.totalRemaining <= 0.01 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {c.totalRemaining <= 0.01 ? t('خالص', 'Settled') : formatMoney(c.totalRemaining)}
                            </div>
                            {c.overdueAmount > 0.01 && (
                              <span className="inline-block text-[9px] font-black text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded mt-0.5">
                                {t('متأخر', 'Late')}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'debt', label: t('لديهم مديونية', 'With Debt') },
              { id: 'overdue', label: t('متأخرون', 'Overdue') },
              { id: 'all', label: t('الكل', 'All') },
              { id: 'settled', label: t('مسدد بالكامل', 'Settled') },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`px-3 py-1.5 rounded-lg font-extrabold text-[11px] cursor-pointer transition ${
                  statusFilter === pill.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[560px] overflow-y-auto pe-1">
            {filteredCustomers.length === 0 ? (
              <div className="text-center py-10 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 font-bold">
                {t('لا يوجد عملاء مطابقون للتصفية الحالية', 'No matching customer accounts')}
              </div>
            ) : (
              filteredCustomers.map((c) => {
                const isSelected = activeCustomer?.key === c.key;
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => selectCustomer(c)}
                    className={`w-full text-start p-3 rounded-2xl border transition cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/15'
                        : 'border-slate-200/90 hover:border-blue-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl font-black text-sm flex items-center justify-center shrink-0 ${
                            c.overdueAmount > 0
                              ? 'bg-rose-100 text-rose-700'
                              : c.totalRemaining > 0.01
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {String(c.customerName || 'ع').slice(0, 1)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-black text-slate-900 truncate">{c.customerName}</div>
                          <div className="text-[10px] text-slate-500 font-bold flex flex-wrap gap-2 mt-0.5">
                            <span>{c.customerPhone || t('بدون هاتف', 'No phone')}</span>
                            <span>•</span>
                            <span>
                              {c.plans.length} {t('عقد', 'contracts')} ({c.openRowsCount} {t('قسط مفتوح', 'open')})
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <div
                          className={`font-black text-sm ${
                            c.totalRemaining <= 0.01 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {c.totalRemaining <= 0.01 ? t('خالص', 'Settled') : formatMoney(c.totalRemaining)}
                        </div>
                        {c.overdueAmount > 0.01 && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-black">
                            {t('متأخر', 'Overdue')} {formatMoney(c.overdueAmount)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5">
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                        <span>{t('نسبة السداد:', 'Paid:')} {c.paidPct}%</span>
                        <span>
                          {formatMoney(c.totalPaid)} / {formatMoney(c.totalFinanced)}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            c.totalRemaining <= 0.01 ? 'bg-emerald-500' : 'bg-blue-600'
                          }`}
                          style={{ width: `${c.paidPct}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Customer Settlement & Linked Installments Workspace */}
        <div className="lg:col-span-7 space-y-4">
          {!activeCustomer ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2 text-slate-500">
              <CalendarClock className="w-10 h-10 mx-auto text-slate-300" />
              <p className="font-black text-slate-700 text-sm">
                {t('لا توجد عقود تقسيط حالياً', 'No installment contracts available yet')}
              </p>
              <p>{t('قم بتقسيط فاتورة من تبويب "كل المبيعات" لتظهر المديونية هنا تلقائياً.', 'Create an installment plan from All Sales first.')}</p>
            </div>
          ) : (
            <>
              {/* Account Header + Auto-Adjusted Balance Banner */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl gradient-brand-rtl text-white font-black text-lg flex items-center justify-center shadow-xs">
                      {String(activeCustomer.customerName || 'ع').slice(0, 1)}
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900">{activeCustomer.customerName}</h2>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-bold mt-0.5">
                        {activeCustomer.customerPhone && <span>{activeCustomer.customerPhone}</span>}
                        <span>•</span>
                        <span>{activeCustomer.plans.length} {t('عقود تقسيط مرتبطة', 'linked contracts')}</span>
                        {activeCustomer.nextDueDate && (
                          <>
                            <span>•</span>
                            <span className="text-blue-700">
                              {t('أقرب استحقاق:', 'Next due:')} {activeCustomer.nextDueDate}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 no-print">
                    {onOpenInstallmentSheet && (
                      <button
                        type="button"
                        onClick={() => onOpenInstallmentSheet(activeCustomer.customerName)}
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {t('كشف الأقساط الكامل', 'Full Schedule')}
                      </button>
                    )}
                  </div>
                </div>

                {/* Financial Balance Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <div className="text-[10px] font-bold text-slate-500">{t('إجمالي العقود', 'Total Contracts')}</div>
                    <div className="text-sm font-black text-slate-900 mt-0.5">{formatMoney(activeCustomer.totalFinanced)}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                    <div className="text-[10px] font-bold text-emerald-700">{t('إجمالي المسدد', 'Total Paid')}</div>
                    <div className="text-sm font-black text-emerald-700 mt-0.5">{formatMoney(activeCustomer.totalPaid)}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200">
                    <div className="text-[10px] font-bold text-rose-700">{t('رصيد المديونية الحالي', 'Current Debt Balance')}</div>
                    <div className="text-sm font-black text-rose-700 mt-0.5">{formatMoney(activeCustomer.totalRemaining)}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/70">
                    <div className="text-[10px] font-bold text-amber-800">{t('أقساط مسددة / الكل', 'Paid / Total')}</div>
                    <div className="text-sm font-black text-amber-900 mt-0.5 font-mono">
                      {activeCustomer.paidRowsCount} / {activeCustomer.totalRowsCount}
                    </div>
                  </div>
                </div>

                {/* Interactive Debt Payment Form */}
                <form
                  onSubmit={handleConfirmDebtPayment}
                  className="bg-gradient-to-br from-slate-50 to-blue-50/40 border border-blue-200/80 rounded-2xl p-4 space-y-3.5 no-print"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                      <Banknote className="w-4 h-4 text-emerald-600" />
                      {t('سداد دفعة وضبط حساب العميل تلقائياً', 'Pay Debt & Auto-Adjust Account')}
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                      <Sparkles className="w-3 h-3" />
                      {t('توزيع ذكي FIFO من الأقدم للأحدث', 'Smart FIFO Distribution')}
                    </span>
                  </div>

                  {/* Scope Selector (All contracts vs Specific invoice) */}
                  {selectedRowKeys.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[11px]">
                      <span className="font-black text-amber-900">
                        {partialMode
                          ? t(`سداد جزئي / محدد على ${selectedRowKeys.length} قسط مختار (إجمالي المستحق: ${formatMoney(scopedRemainingTotal)})`, `Partial / selected payment (${selectedRowKeys.length} rows — ${formatMoney(scopedRemainingTotal)})`)
                          : t(`تم تحديد ${selectedRowKeys.length} قسط معين للسداد (إجماليها: ${formatMoney(scopedRemainingTotal)})`, `Selected ${selectedRowKeys.length} installments (${formatMoney(scopedRemainingTotal)})`)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRowKeys([]);
                          setPartialMode(false);
                        }}
                        className="px-2 py-0.5 rounded-lg bg-white border border-amber-300 text-amber-800 font-black cursor-pointer"
                      >
                        {t('إلغاء التحديد (تلقائي لكل الأقساط)', 'Clear Selection')}
                      </button>
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">{t('نطاق السداد', 'Payment Scope')}</label>
                      <select
                        value={planFilterId}
                        onChange={(e) => {
                          setPlanFilterId(e.target.value);
                          setSelectedRowKeys([]);
                          setPartialMode(false);
                          applyQuickAmount('');
                        }}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                      >
                        <option value="all">
                          {t('جميع عقود وأقساط العميل', 'All Customer Contracts')} ({formatMoney(activeCustomer.totalRemaining)})
                        </option>
                        {activeCustomer.plans.map((pl) => {
                          const rem = (pl.schedule || []).reduce((s, r) => {
                            const tot = Number(r.totalAmount ?? r.amount ?? 0);
                            const pd = Number(r.paidAmount ?? (r.status === 'paid' ? tot : 0));
                            return s + Math.max(0, tot - pd);
                          }, 0);
                          return (
                            <option key={pl.id} value={pl.id}>
                              {t('عقد / فاتورة', 'Invoice')} #{pl.invoiceNumber} — {t('متبقي', 'Rem')}: {formatMoney(rem)}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {splitMode
                          ? t('إجمالي المبلغ (مجموع طرق الدفع المقسمة)', 'Total Payment (Split Sum)')
                          : t('مبلغ السداد المطلوب تحصيله', 'Payment Amount')}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={scopedRemainingTotal > 0 ? scopedRemainingTotal : undefined}
                        value={splitMode ? (splitTotalAmount || '') : payAmount}
                        readOnly={splitMode}
                        onChange={(e) => setPayAmount(e.target.value)}
                        placeholder={scopedRemainingTotal > 0 ? `الحد الأقصى ${scopedRemainingTotal}` : '0.00'}
                        disabled={scopedRemainingTotal <= 0.009}
                        className={`w-full px-3 py-2.5 rounded-xl border font-black text-sm outline-none focus:ring-2 ${
                          splitMode
                            ? 'border-blue-300 bg-blue-50/50 text-blue-800'
                            : 'border-emerald-300 bg-white text-emerald-700 focus:ring-emerald-500/20'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Quick Fill & Partial Installment Chips */}
                  {scopedRemainingTotal > 0.009 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 me-1">{t('خيارات السداد:', 'Payment options:')}</span>
                        {targetedOpenRows[0] && (
                          <button
                            type="button"
                            onClick={() => {
                              setPartialMode(true);
                              if (!selectedRowKeys.length) {
                                setSelectedRowKeys([`${targetedOpenRows[0].planId}::${targetedOpenRows[0].no}`]);
                              }
                              applyQuickAmount(Math.round((targetedOpenRows[0].remainingAmount * 0.5) * 100) / 100);
                            }}
                            className={`px-2.5 py-1 rounded-lg border font-extrabold cursor-pointer transition ${
                              partialMode
                                ? 'bg-amber-500 border-amber-500 text-white'
                                : 'bg-amber-50 border-amber-200 hover:bg-amber-100 text-amber-800'
                            }`}
                          >
                            {t('سداد جزئي من القسط', 'Partial Installment')}
                          </button>
                        )}
                        {scopedOpenRows[0] && (
                          <button
                            type="button"
                            onClick={() => {
                              setPartialMode(false);
                              applyQuickAmount(scopedOpenRows[0].remainingAmount);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-slate-700 font-extrabold cursor-pointer"
                          >
                            {t('القسط التالي كاملاً', 'Next Full')} ({formatMoney(scopedOpenRows[0].remainingAmount)})
                          </button>
                        )}
                        {scopedOverdueTotal > 0.009 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPartialMode(false);
                              setSelectedRowKeys([]);
                              applyQuickAmount(scopedOverdueTotal);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-extrabold cursor-pointer"
                          >
                            {t('المتأخرات فقط', 'Overdue Only')} ({formatMoney(scopedOverdueTotal)})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setPartialMode(false);
                            applyQuickAmount(Math.round((scopedRemainingTotal / 2) * 100) / 100);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-slate-700 font-extrabold cursor-pointer"
                        >
                          50% ({formatMoney(scopedRemainingTotal / 2)})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPartialMode(false);
                            applyQuickAmount(scopedRemainingTotal);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer"
                        >
                          {t('سداد كامل المديونية', 'Full Settlement')} ({formatMoney(scopedRemainingTotal)})
                        </button>
                      </div>

                      {/* Partial Installment Fraction Controls when Partial Mode is active or target row partial */}
                      {(partialMode || (targetedOpenRows[0] && effectivePayAmount > 0 && effectivePayAmount < targetedOpenRows[0].remainingAmount - 0.01)) && targetedOpenRows[0] && (
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/80 border border-amber-200/80 rounded-xl px-3 py-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-black text-amber-900">
                              {t(`نسب السداد الجزئي لقسط #${targetedOpenRows[0].no}:`, `Partial % for #${targetedOpenRows[0].no}:`)}
                            </span>
                            {[0.25, 0.5, 0.75].map((pct) => {
                              const val = Math.round(targetedOpenRows[0].remainingAmount * pct * 100) / 100;
                              return (
                                <button
                                  key={pct}
                                  type="button"
                                  onClick={() => applyQuickAmount(val)}
                                  className="px-2 py-0.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-black cursor-pointer"
                                >
                                  {Math.round(pct * 100)}% ({formatMoney(val)})
                                </button>
                              );
                            })}
                          </div>
                          {effectivePayAmount > 0 && effectivePayAmount < targetedOpenRows[0].remainingAmount - 0.01 && (
                            <span className="text-[10px] font-black text-rose-700">
                              {t('المتبقي من القسط بعد الجزء:', 'Row remaining after:')}{' '}
                              {formatMoney(Math.max(0, targetedOpenRows[0].remainingAmount - effectivePayAmount))}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Payment Methods Mode Switch: Single Method vs Multi-Method Split Payment */}
                  <div className="bg-white/80 border border-slate-200 rounded-xl p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-slate-800">{t('طرق وخيارات الدفع', 'Payment Methods & Split Options')}</span>
                      <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
                        <button
                          type="button"
                          onClick={() => setSplitMode(false)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer transition ${
                            !splitMode ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t('طريقة دفع واحدة', 'Single Method')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSplitMode(true);
                            if (payAmount && Number(payAmount) > 0 && splitTotalAmount <= 0) {
                              setSplitRows([
                                { method: paymentMethod || 'نقداً', amount: String(payAmount) },
                                { method: 'تحويل بنكي', amount: '' },
                              ]);
                            }
                          }}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer transition ${
                            splitMode ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t('أكثر من طريقة دفع (دفع مقسم)', 'Split / Multiple Methods')}
                        </button>
                      </div>
                    </div>

                    {!splitMode ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">{t('طريقة الدفع', 'Method')}</label>
                          <select
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                          >
                            {PAYMENT_METHODS.map((pm) => (
                              <option key={pm.value} value={pm.value}>{pm.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">{t('تاريخ السداد', 'Payment Date')}</label>
                          <input
                            type="date"
                            value={paidDate}
                            onChange={(e) => setPaidDate(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">{t('ملاحظات الإيصال', 'Notes')}</label>
                          <input
                            type="text"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder={t('اختياري...', 'Optional...')}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="space-y-2">
                          {splitRows.map((sp, idx) => (
                            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                              <div className="col-span-6 sm:col-span-5">
                                <select
                                  value={sp.method}
                                  onChange={(e) =>
                                    setSplitRows((prev) =>
                                      prev.map((item, i) => (i === idx ? { ...item, method: e.target.value } : item))
                                    )
                                  }
                                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                                >
                                  {PAYMENT_METHODS.map((pm) => (
                                    <option key={pm.value} value={pm.value}>{pm.label}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="col-span-4 sm:col-span-5">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={sp.amount}
                                  onChange={(e) =>
                                    setSplitRows((prev) =>
                                      prev.map((item, i) => (i === idx ? { ...item, amount: e.target.value } : item))
                                    )
                                  }
                                  placeholder={t('المبلغ...', 'Amount...')}
                                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-mono font-black text-emerald-700"
                                />
                              </div>
                              <div className="col-span-2 flex justify-end">
                                {splitRows.length > 2 ? (
                                  <button
                                    type="button"
                                    onClick={() => setSplitRows((prev) => prev.filter((_, i) => i !== idx))}
                                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                    title={t('حذف', 'Remove')}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <span className="text-[10px] font-bold text-slate-400">#{idx + 1}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              setSplitRows((prev) => [
                                ...prev,
                                { method: PAYMENT_METHODS[prev.length % PAYMENT_METHODS.length].value, amount: '' },
                              ])
                            }
                            className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-black inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            {t('إضافة وسيلة دفع أخرى', 'Add Payment Method')}
                          </button>
                          <div className="flex items-center gap-3 text-[11px]">
                            <input
                              type="date"
                              value={paidDate}
                              onChange={(e) => setPaidDate(e.target.value)}
                              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                            />
                            <span className="font-black text-emerald-700">
                              {t('مجموع المقسم:', 'Split sum:')} {formatMoney(splitTotalAmount)}
                            </span>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder={t('ملاحظات الإيصال (اختياري)...', 'Receipt notes (optional)...')}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        />
                      </div>
                    )}
                  </div>

                  {/* Real-time FIFO Allocation Preview BEFORE Submit */}
                  {previewAllocations.items.length > 0 && (
                    <div className="bg-white rounded-xl border border-emerald-200 p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-black text-emerald-800">
                          {t('معاينة التوزيع التلقائي على الأقساط قبل الحفظ:', 'Auto-allocation preview:')}
                        </span>
                        <span className="font-black text-slate-700">
                          {t('المديونية المتبقية:', 'Remaining Debt:')}{' '}
                          <span className={previewAllocations.remainingAfter <= 0.01 ? 'text-emerald-600' : 'text-amber-700'}>
                            {previewAllocations.remainingAfter <= 0.01
                              ? t('خالص بالكامل (0)', 'Settled (0)')
                              : formatMoney(previewAllocations.remainingAfter)}
                          </span>
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {previewAllocations.items.map((it, idx) => (
                          <span
                            key={`${it.planId}-${it.no}-${idx}`}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                              it.rowAfter <= 0.01
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-blue-50 border-blue-200 text-blue-800'
                            }`}
                          >
                            {it.invoiceNumber} • #{it.no}: {formatMoney(it.take)}{' '}
                            {it.rowAfter <= 0.01 ? '✓ خالص' : `(جزئي — متبقي ${formatMoney(it.rowAfter)})`}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Optional Plan- & Permission-Gated Treasury Sync Control */}
                  {canDirectTreasury && (
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black text-emerald-900 text-[11px]">
                          {t('الربط بتوريدات الخزينة والتصفية:', 'Treasury Remittance & Settlement Link:')}
                        </span>
                        <div className="inline-flex rounded-xl bg-white border border-emerald-200 p-0.5 text-[10px]">
                          <button
                            type="button"
                            onClick={() => setTreasuryMode('collector_due')}
                            className={`px-2.5 py-1 rounded-lg font-black cursor-pointer transition ${
                              treasuryMode === 'collector_due' ? 'bg-slate-900 text-white' : 'text-slate-600'
                            }`}
                          >
                            {t('عهدة المحصّل (لتصفية الموظفين)', 'Collector Custody (Settle Later)')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setTreasuryMode('direct_vault')}
                            className={`px-2.5 py-1 rounded-lg font-black cursor-pointer transition ${
                              treasuryMode === 'direct_vault' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                            }`}
                          >
                            {t('توريد فوري مباشر للخزينة', 'Direct Remit to Vault')}
                          </button>
                        </div>
                      </div>
                      {treasuryMode === 'direct_vault' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="text-[11px] font-bold text-emerald-800">{t('اختر الخزينة المستلمة للنقدي:', 'Target Vault:')}</label>
                          <select
                            value={treasuryVaultId}
                            onChange={(e) => setTreasuryVaultId(e.target.value)}
                            className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-white font-bold text-xs"
                          >
                            {treasuryVaults.map((v) => (
                              <option key={v.id} value={v.id}>{v.name}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoPrint}
                        onChange={(e) => setAutoPrint(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>{t('طباعة الإيصال تلقائياً فور تأكيد السداد', 'Auto-print receipt on confirmation')}</span>
                    </label>
                    <button
                      type="submit"
                      disabled={submitting || scopedRemainingTotal <= 0.009 || effectivePayAmount <= 0}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {submitting
                        ? t('جاري الترحيل...', 'Processing...')
                        : t('تأكيد السداد وضبط حساب العميل', 'Confirm Payment & Adjust Balance')}
                    </button>
                  </div>
                </form>
              </div>

              {/* Linked Installments Breakdown Table for Selected Customer */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-blue-600" />
                    {t('جدول الأقساط المرتبط بالعميل', 'Customer Linked Installments')}
                  </h3>
                  <span className="text-[11px] font-bold text-slate-500">
                    {t('اضغط على أي قسط لتعبئة قيمته مباشرة', 'Click any installment to fill its due amount')}
                  </span>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-[340px] overflow-y-auto">
                  <table className="w-full text-[11px]">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="px-2 py-2.5 text-center no-print">✓</th>
                        <th className="px-3 py-2.5 text-start">{t('العقد / الفاتورة', 'Contract / Invoice')}</th>
                        <th className="px-3 py-2.5 text-center">{t('القسط', 'No')}</th>
                        <th className="px-3 py-2.5 text-center">{t('الاستحقاق', 'Due Date')}</th>
                        <th className="px-3 py-2.5 text-end">{t('القيمة', 'Amount')}</th>
                        <th className="px-3 py-2.5 text-end">{t('المدفوع', 'Paid')}</th>
                        <th className="px-3 py-2.5 text-end">{t('المتبقي', 'Remaining')}</th>
                        <th className="px-3 py-2.5 text-center">{t('الحالة', 'Status')}</th>
                        <th className="px-3 py-2.5 text-center no-print">{t('خيارات السداد', 'Pay Options')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {scopedRows.map((row, idx) => {
                        const rKey = `${row.planId}::${row.no}`;
                        const isChecked = selectedRowKeys.includes(rKey);
                        return (
                        <tr
                          key={`${row.planId}-${row.no}-${idx}`}
                          className={`hover:bg-slate-50/80 ${
                            isChecked ? 'bg-blue-50/60' : row.statusLabel === 'متأخر' ? 'bg-rose-50/35' : ''
                          }`}
                        >
                          <td className="px-2 py-2 text-center no-print">
                            {row.remainingAmount > 0.01 ? (
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  const nextKeys = e.target.checked
                                    ? [...selectedRowKeys, rKey]
                                    : selectedRowKeys.filter((k) => k !== rKey);
                                  setSelectedRowKeys(nextKeys);
                                  setPartialMode(false);
                                  if (nextKeys.length > 0) {
                                    const sumChecked = scopedOpenRows
                                      .filter((r) => nextKeys.includes(`${r.planId}::${r.no}`))
                                      .reduce((s, r) => s + r.remainingAmount, 0);
                                    applyQuickAmount(sumChecked);
                                  } else {
                                    applyQuickAmount('');
                                  }
                                }}
                                className="rounded border-slate-300 cursor-pointer accent-blue-600"
                              />
                            ) : (
                              <span className="text-emerald-500">•</span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-black text-blue-700">{row.invoiceNumber}</td>
                          <td className="px-3 py-2 text-center font-mono font-bold">
                            #{row.no} / {row.totalInstallments}
                          </td>
                          <td className="px-3 py-2 text-center font-mono">
                            {row.dueDate}
                            {row.overdueDays > 0 && (
                              <span className="block text-[9px] text-rose-600 font-black">
                                {t('متأخر', 'Late')} {row.overdueDays} {t('يوم', 'd')}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-end font-bold">{formatMoney(row.totalAmount)}</td>
                          <td className="px-3 py-2 text-end font-bold text-emerald-700">{formatMoney(row.paidAmount)}</td>
                          <td className="px-3 py-2 text-end font-black text-rose-700">{formatMoney(row.remainingAmount)}</td>
                          <td className="px-3 py-2 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                row.statusLabel === 'مكتمل'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : row.statusLabel === 'متأخر'
                                    ? 'bg-rose-100 text-rose-700'
                                    : row.statusLabel === 'جزئي'
                                      ? 'bg-blue-100 text-blue-700'
                                      : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {row.statusLabel}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-center no-print">
                            {row.remainingAmount > 0.01 ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPlanFilterId(row.planId);
                                    setSelectedRowKeys([rKey]);
                                    setPartialMode(true);
                                    applyQuickAmount(Math.round(row.remainingAmount * 0.5 * 100) / 100);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-black cursor-pointer"
                                >
                                  {t('جزئي', 'Partial')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPlanFilterId(row.planId);
                                    setSelectedRowKeys([rKey]);
                                    setPartialMode(false);
                                    applyQuickAmount(row.remainingAmount);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-black cursor-pointer"
                                >
                                  {t('كامل', 'Full')}
                                </button>
                              </div>
                            ) : (
                              <span className="text-emerald-600 font-black">✓</span>
                            )}
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Consolidated Debt Payment Vouchers Log & Receipt Re-print */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 no-print">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <History className="w-4 h-4 text-emerald-600" />
            {t('سجل إيصالات سداد الديون', 'Debt Settlement Vouchers History')}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder={t('بحث برقم الإيصال أو العميل...', 'Search receipt or customer...')}
                className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
              />
            </div>
            <ExcelToolbar
              compact
              fileName="سجل-سداد-الديون"
              sheetName="سداد الديون"
              headers={['رقم الإيصال', 'التاريخ', 'العميل', 'قبل السداد', 'المبلغ المدفوع', 'بعد السداد', 'طريقة الدفع', 'المحصل']}
              rows={filteredVouchers.map((v) => [
                v.receiptNo,
                v.paidDate,
                v.customerName,
                v.debtBefore,
                v.amountPaid,
                v.debtAfter,
                v.paymentMethod,
                v.collectorName || '',
              ])}
            />
          </div>
        </div>

        <div className="border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 text-start">{t('رقم الإيصال', 'Receipt #')}</th>
                <th className="px-3 py-2.5 text-center">{t('التاريخ', 'Date')}</th>
                <th className="px-3 py-2.5 text-start">{t('العميل', 'Customer')}</th>
                <th className="px-3 py-2.5 text-end">{t('قبل السداد', 'Before')}</th>
                <th className="px-3 py-2.5 text-end">{t('المسدد الآن', 'Paid Now')}</th>
                <th className="px-3 py-2.5 text-end">{t('المتبقي بعده', 'After')}</th>
                <th className="px-3 py-2.5 text-center">{t('طريقة الدفع', 'Method')}</th>
                <th className="px-3 py-2.5 text-center">{t('المحصل', 'Collector')}</th>
                <th className="px-3 py-2.5 text-center no-print">{t('الإيصال', 'Receipt')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVouchers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400 font-bold">
                    {t('لا توجد عمليات سداد مسجلة بعد — عند سداد أي مديونية سيظهر الإيصال هنا للطباعة في أي وقت.', 'No debt payments recorded yet.')}
                  </td>
                </tr>
              ) : (
                filteredVouchers.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-mono font-black text-blue-700">{v.receiptNo}</td>
                    <td className="px-3 py-2.5 text-center font-mono">{v.paidDate}</td>
                    <td className="px-3 py-2.5 font-extrabold text-slate-900">{v.customerName}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-slate-500">{formatMoney(v.debtBefore)}</td>
                    <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(v.amountPaid)}</td>
                    <td className="px-3 py-2.5 text-end font-black text-amber-700">
                      {Number(v.debtAfter || 0) <= 0.01 ? (
                        <span className="text-emerald-600">{t('خالص', 'Settled')}</span>
                      ) : (
                        formatMoney(v.debtAfter)
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold">{v.paymentMethod}</td>
                    <td className="px-3 py-2.5 text-center text-slate-600">
                      <div>{v.collectorName || '—'}</div>
                      {isTreasuryModuleOnPlan && (
                        <span
                          className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-black ${
                            v.treasurySynced
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {v.treasurySynced
                            ? `${t('مورّد لـ', 'Vault:')} ${v.treasuryName || 'الخزينة'}`
                            : t('عهدة للتصفية', 'Pending Settlement')}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center no-print">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setActiveVoucher(v)}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Receipt className="w-3 h-3" />
                          {t('معاينة وطباعة', 'Print')}
                        </button>
                        <button
                          type="button"
                          onClick={() => sendWhatsAppVoucher(v)}
                          title={t('إرسال واتساب', 'Send WhatsApp')}
                          className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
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

      {/* Consolidated Debt Receipt Preview Modal */}
      {activeVoucher && (
        <div className="fixed inset-0 z-[98] bg-slate-900/60 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-emerald-600" />
                {t('إيصال سداد مديونية وأقساط', 'Debt Settlement Receipt')} — {activeVoucher.receiptNo}
              </h3>
              <button
                type="button"
                onClick={() => setActiveVoucher(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-3">
              <div className="text-center border-b border-dashed border-slate-300 pb-2.5">
                <div className="font-black text-base text-slate-900">
                  {settings?.businessName || 'المغــــــربي كلاود'}
                </div>
                {settings?.phone && <div className="text-[11px] text-slate-500">هاتف: {settings.phone}</div>}
                <div className="text-xs font-black text-emerald-700 mt-1">سند قبض وسداد مديونية عميل</div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div><span className="text-slate-500">رقم الإيصال:</span> <strong className="font-mono">{activeVoucher.receiptNo}</strong></div>
                <div><span className="text-slate-500">تاريخ السداد:</span> <strong className="font-mono">{activeVoucher.paidDate}</strong></div>
                <div><span className="text-slate-500">اسم العميل:</span> <strong>{activeVoucher.customerName}</strong></div>
                <div><span className="text-slate-500">طريقة الدفع:</span> <strong>{activeVoucher.paymentMethod}</strong></div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1.5">
                <div className="flex justify-between font-bold text-slate-600">
                  <span>{t('المديونية قبل السداد:', 'Debt Before:')}</span>
                  <span>{formatMoney(activeVoucher.debtBefore)}</span>
                </div>
                <div className="flex justify-between font-black text-emerald-800 text-sm">
                  <span>{t('المبلغ المدفوع الآن:', 'Amount Paid Now:')}</span>
                  <span>{formatMoney(activeVoucher.amountPaid)}</span>
                </div>
                <div className="flex justify-between font-black text-amber-800 border-t border-emerald-200 pt-1.5">
                  <span>{t('المديونية المتبقية:', 'Remaining Debt:')}</span>
                  <span className={activeVoucher.debtAfter <= 0.01 ? 'text-emerald-700' : 'text-rose-700'}>
                    {activeVoucher.debtAfter <= 0.01 ? t('خالص بالكامل (0)', 'Settled (0)') : formatMoney(activeVoucher.debtAfter)}
                  </span>
                </div>
              </div>

              {Array.isArray(activeVoucher.paymentBreakdown) && activeVoucher.paymentBreakdown.length > 1 && (
                <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-1">
                  <div className="text-[10px] font-black text-slate-600">{t('تفاصيل طرق الدفع:', 'Payment Split Breakdown:')}</div>
                  {activeVoucher.paymentBreakdown.map((sp, i) => (
                    <div key={i} className="flex justify-between text-[11px] font-bold">
                      <span>{sp.method}</span>
                      <span className="text-emerald-700">{formatMoney(sp.amount)}</span>
                    </div>
                  ))}
                </div>
              )}

              {Array.isArray(activeVoucher.allocations) && activeVoucher.allocations.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-[11px]">
                    <thead className="bg-slate-100 text-slate-600">
                      <tr>
                        <th className="px-2.5 py-1.5 text-start">{t('العقد', 'Contract')}</th>
                        <th className="px-2.5 py-1.5 text-center">{t('القسط', 'No')}</th>
                        <th className="px-2.5 py-1.5 text-end">{t('المسدد', 'Paid')}</th>
                        <th className="px-2.5 py-1.5 text-end">{t('المتبقي', 'Rem')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeVoucher.allocations.map((al, i) => (
                        <tr key={i}>
                          <td className="px-2.5 py-1.5 font-bold text-blue-700">{al.invoiceNumber}</td>
                          <td className="px-2.5 py-1.5 text-center font-mono">#{al.installmentNo} / {al.totalInstallments}</td>
                          <td className="px-2.5 py-1.5 text-end font-black text-emerald-700">{formatMoney(al.paidNow)}</td>
                          <td className="px-2.5 py-1.5 text-end">
                            {al.remainingOnRowAfter <= 0.01 ? 'مسدد' : formatMoney(al.remainingOnRowAfter)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex justify-between text-[10px] text-slate-500 pt-1">
                <span>المحصل: {activeVoucher.collectorName || 'الإدارة'}</span>
                <span>القائم بالطباعة: {currentPrinterName}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => sendWhatsAppVoucher(activeVoucher)}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                {t('واتساب', 'WhatsApp')}
              </button>
              <button
                type="button"
                onClick={() => printDebtVoucher(activeVoucher, 'thermal')}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                {t('طباعة حراري 80mm', 'Print 80mm')}
              </button>
              <button
                type="button"
                onClick={() => printDebtVoucher(activeVoucher, 'a4')}
                className="px-3.5 py-2 rounded-xl gradient-brand-rtl text-white font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                {t('طباعة A4 رسمي', 'Print A4')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
