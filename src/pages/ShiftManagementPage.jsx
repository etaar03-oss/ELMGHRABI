import React, { useState, useMemo } from 'react';
import {
  Clock,
  PlayCircle,
  StopCircle,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Eye,
  X,
  Banknote,
  CreditCard,
  Receipt,
  UserCheck,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

export function ShiftManagementPage() {
  const {
    addonData,
    saveAddonRecord,
    resetShiftData,
    resetBranchData,
    verifyResetPassword,
    invoices,
    expenses,
    staffMembers,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    canResetTools,
    hasPermission,
    settings,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const isManagerView = Boolean(isSuperAdmin || isCompanyAdmin);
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

  // Open Shift Modal
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [openForm, setOpenForm] = useState({
    cashierName: user?.displayName || user?.username || user?.email || 'الكاشير',
    shiftType: 'الشيفت الصباحي',
    branch: settings?.branchName || 'الفرع الرئيسي (BL0001)',
    openingCash: '0',
    notes: '',
  });

  // Close & Reconcile Shift Modal
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [countedCash, setCountedCash] = useState('');
  const [closeNote, setCloseNote] = useState('');

  // Shift Detailed Audit Modal (Z-Report)
  const [inspectShift, setInspectShift] = useState(null);

  // Filters
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Manager Reset Shift / Branch Modals (تصفير الشيفت أو الفرع من قبل المدير)
  const [resetShiftTarget, setResetShiftTarget] = useState(null);
  const [resetShiftOpts, setResetShiftOpts] = useState({ deleteShiftRecord: true, restoreStock: true });
  const [showManagerResetModal, setShowManagerResetModal] = useState(false);
  const [resetModalMode, setResetModalMode] = useState('shift');
  const [selShiftId, setSelShiftId] = useState('');
  const [selBranchName, setSelBranchName] = useState('');
  const [branchResetOpts, setBranchResetOpts] = useState({
    wipeInvoices: true,
    wipePurchases: true,
    wipeExpenses: true,
    wipeShifts: true,
    wipeReturnsAndLogs: true,
    wipeInstallments: true,
    stockAction: 'restore',
  });
  const [resetting, setResetting] = useState(false);
  const [resetPwd, setResetPwd] = useState('');
  const [resetPwdErr, setResetPwdErr] = useState('');

  const resetBranchChoices = useMemo(() => {
    const list = [settings?.branchName || 'الفرع الرئيسي (BL0001)'];
    (addonData?.branches || []).forEach((b) => {
      if (b?.name && !list.includes(b.name)) list.push(b.name);
    });
    shifts.forEach((s) => {
      if (s?.branch && !list.includes(s.branch)) list.push(s.branch);
    });
    return list;
  }, [settings?.branchName, addonData?.branches, shifts]);

  // Helper: compute live stats for a shift from invoices & expenses matching its date/window
  const computeShiftMetrics = (sh) => {
    if (!sh) {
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
    const startIso = sh.openedAt || `${sh.date}T00:00:00.000Z`;
    const endIso = sh.closedAt || new Date().toISOString();

    const matchesCashier = (rec) => {
      if (sh.cashierUid && rec.cashierUid) return rec.cashierUid === sh.cashierUid;
      if (sh.cashierName && rec.cashierName) {
        return String(rec.cashierName).trim().toLowerCase() === String(sh.cashierName).trim().toLowerCase();
      }
      return isManagerView;
    };

    const shiftInvoices = invoices.filter((inv) => {
      if (inv.status === 'returned' || inv.status === 'quotation') return false;
      if (inv.shiftId) return inv.shiftId === sh.id;
      if (inv.createdAt && sh.openedAt) {
        if (inv.createdAt < startIso || inv.createdAt > endIso) return false;
      } else {
        const d = (inv.date || '').slice(0, 10);
        if (d < startIso.slice(0, 10) || d > endIso.slice(0, 10)) return false;
      }
      return matchesCashier(inv);
    });
    const shiftExpenses = expenses.filter((ex) => {
      if (ex.shiftId) return ex.shiftId === sh.id;
      if (ex.createdAt && sh.openedAt) {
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
          inv.returnedInShiftId === sh.id &&
          inv.shiftId !== sh.id &&
          (!inv.returnedMethod || inv.returnedMethod === 'نقدي')
      )
      .reduce((s, i) => s + Number(i.returnedPaidAmount || 0), 0);
    const expectedCash =
      Math.round((Number(sh.openingCash || 0) + cashSales - totalExpenses - crossShiftCashRefunds) * 100) / 100;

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
  };

  const activeMetrics = useMemo(() => computeShiftMetrics(openShift), [openShift, invoices, expenses]);

  const handleOpenShift = async (e) => {
    e.preventDefault();
    const now = new Date();
    const targetName = isManagerView
      ? openForm.cashierName || user?.displayName || user?.username || 'الكاشير'
      : user?.displayName || user?.username || user?.email || 'الكاشير';
    const matchedStaff = (staffMembers || []).find(
      (st) =>
        String(st.name || st.username || st.email || '').trim().toLowerCase() ===
        String(targetName).trim().toLowerCase()
    );
    const targetUid = isManagerView ? matchedStaff?.uid || user?.uid || '' : user?.uid || '';
    const payload = {
      id: `sh-${Date.now()}`,
      shiftNo: `SH-${String(shifts.length + 101)}`,
      date: now.toISOString().slice(0, 10),
      openedAt: now.toISOString(),
      openedTimeLabel: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      closedAt: '',
      closedTimeLabel: '',
      status: 'open',
      cashierUid: targetUid,
      cashierName: targetName,
      shiftType: openForm.shiftType,
      branch: openForm.branch,
      openingCash: Number(openForm.openingCash || 0),
      notes: openForm.notes,
    };
    await saveAddonRecord('pos_shifts', payload);
    setShowOpenModal(false);
    showToast(t(`تم فتح ${payload.shiftType} (${payload.shiftNo}) بنجاح`, `Shift ${payload.shiftNo} opened`));
  };

  const handleCloseShift = async (e) => {
    e.preventDefault();
    if (!openShift) return;
    const now = new Date();
    const actualCash = Number(countedCash || 0);
    const variance = Math.round((actualCash - activeMetrics.expectedCash) * 100) / 100;

    const closedRec = {
      ...openShift,
      status: 'closed',
      closedAt: now.toISOString(),
      closedTimeLabel: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      invoiceCount: activeMetrics.shiftInvoices.length,
      cashSales: activeMetrics.cashSales,
      cardSales: activeMetrics.cardSales,
      creditSales: activeMetrics.creditSales,
      totalSales: activeMetrics.totalSales,
      totalExpenses: activeMetrics.totalExpenses,
      expectedCash: activeMetrics.expectedCash,
      actualCash,
      variance,
      closeNote,
    };
    await saveAddonRecord('pos_shifts', closedRec);
    setShowCloseModal(false);
    setCountedCash('');
    setCloseNote('');
    setInspectShift(closedRec);
    showToast(t(`تم إغلاق وجرد الشيفت ${closedRec.shiftNo} بنجاح`, `Shift ${closedRec.shiftNo} closed`));
  };

  const printShiftReport = (sh) => {
    const m = sh.status === 'open' ? computeShiftMetrics(sh) : sh;
    const win = window.open('', '_blank', 'width=560,height=740');
    if (!win) return;
    win.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>تقرير مراجعة الشيفت ${sh.shiftNo}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;padding:20px;font-size:12px;color:#0f172a}.box{border:2px solid #0f172a;border-radius:12px;padding:18px;max-width:460px;margin:auto}.c{text-align:center}.r{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed #cbd5e1}.tot{background:#f1f5f9;padding:8px 10px;border-radius:8px;margin-top:8px;font-weight:900}</style>
      </head><body><div class="box">
      <div class="c"><h2 style="margin:0">${settings.businessName || 'المغــــــربي كلاود'}</h2><div>تقرير حركة ومراجعة الشيفت (Z-Report) — ${sh.shiftNo}</div></div>
      <div class="r"><span>الموظف / الكاشير:</span><b>${sh.cashierName}</b></div>
      <div class="r"><span>نوع الشيفت:</span><b>${sh.shiftType}</b></div>
      <div class="r"><span>التاريخ:</span><b>${sh.date}</b></div>
      <div class="r"><span>القائم بالطباعة:</span><b>${user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير'}</b></div>
      <div class="r"><span>وقت الفتح / الإغلاق:</span><b>${sh.openedTimeLabel || '—'} / ${sh.closedTimeLabel || 'مفتوح'}</b></div>
      <div class="r"><span>العهدة الافتتاحية بالدرج:</span><b>${formatMoney(sh.openingCash)}</b></div>
      <div class="r"><span>مبيعات نقدي (كاش):</span><b style="color:#047857">${formatMoney(m.cashSales)}</b></div>
      <div class="r"><span>مبيعات شبكة / بطاقة / تحويل:</span><b style="color:#1d4ed8">${formatMoney(m.cardSales)}</b></div>
      ${canSeeShiftCredit ? `<div class="r"><span>مبيعات آجل (مستحق):</span><b style="color:#b45309">${formatMoney(m.creditSales)}</b></div>` : ''}
      <div class="r"><span>إجمالي المبيعات:</span><b>${formatMoney(canSeeShiftCredit ? m.totalSales : Number(m.cashSales || 0) + Number(m.cardSales || 0))}</b></div>
      <div class="r"><span>المصروفات خلال الشيفت:</span><b style="color:#be123c">-${formatMoney(m.totalExpenses)}</b></div>
      <div class="tot"><div class="r" style="border:0"><span>المتوقع بالدرج:</span><span>${formatMoney(m.expectedCash)}</span></div>
      ${sh.status === 'closed' ? `<div class="r" style="border:0"><span>الفعلي عند الجرد:</span><span>${formatMoney(sh.actualCash)}</span></div>
      <div class="r" style="border:0"><span>الفرق (العجز / الزيادة):</span><span style="color:${Number(sh.variance) < 0 ? '#be123c' : '#047857'}">${Number(sh.variance) === 0 ? 'متطابق ✓' : formatMoney(sh.variance)}</span></div>` : ''}</div>
      ${sh.closeNote ? `<div style="margin-top:8px">ملاحظات الإغلاق: ${sh.closeNote}</div>` : ''}
      </div><script>window.onload=()=>setTimeout(()=>window.print(),300);</script></body></html>`);
    win.document.close();
  };

  const filteredShifts = useMemo(() => {
    if (!isManagerView) {
      // Regular employees only see & reconcile their own currently open shift — zero previous shifts
      return shifts.filter((s) => s.status === 'open' && isOwnShift(s));
    }
    return shifts.filter((s) => {
      if (dateFrom && (s.date || '') < dateFrom) return false;
      if (dateTo && (s.date || '') > dateTo) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      return true;
    });
  }, [shifts, dateFrom, dateTo, statusFilter, isManagerView, user]);

  return (
    <div className="space-y-4 pb-8">
      {/* Top Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl gradient-brand-rtl text-white flex items-center justify-center shadow-sm">
            <Clock className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900">
              {t('إدارة وتقرير حركة الشيفتات ومناوبات الكاشير', 'Shift Management & Z-Report Audit')}
            </h1>
            <p className="text-[11px] text-slate-500 font-bold">
              {isManagerView
                ? t('فتح وإغلاق وجرد كل شيفت ومراجعة المبيعات النقدية والشبكة والآجل والعجز أو الزيادة بالدرج', 'Open, close & audit every cashier shift with live variance tracking')
                : canSeeShiftCredit
                ? t('متابعة وجرد الشيفت الخاص بك فقط (معزول عن أي شيفت سابق مع إظهار عمود الآجل حسب صلاحيتك)', 'Reconcile your own active shift only (credit sales visible per your role)')
                : t('متابعة وجرد الشيفت الخاص بك فقط (معزول تماماً عن أي شيفت سابق أو مبيعات آجل)', 'Reconcile your own active shift only (isolated from previous shifts and credit sales)')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExcelToolbar
            compact
            filename={`ELMGHRABI-Shifts-${new Date().toISOString().slice(0, 10)}.xlsx`}
            headers={[
              'رقم الشيفت',
              'التاريخ',
              'الموظف',
              'نوع الشيفت',
              'الحالة',
              'العهدة الافتتاحية',
              'نقدي',
              'بطاقة/شبكة',
              ...(canSeeShiftCredit ? ['آجل'] : []),
              'المصروفات',
              'المتوقع بالدرج',
              ...(isManagerView ? ['الفعلي', 'العجز/الزيادة'] : []),
            ]}
            rows={filteredShifts.map((s) => {
              const m = s.status === 'open' ? computeShiftMetrics(s) : s;
              return [
                s.shiftNo,
                s.date,
                s.cashierName,
                s.shiftType,
                s.status === 'open' ? 'مفتوح' : 'مغلق',
                s.openingCash || 0,
                m.cashSales || 0,
                m.cardSales || 0,
                ...(canSeeShiftCredit ? [m.creditSales || 0] : []),
                m.totalExpenses || 0,
                m.expectedCash || 0,
                ...(isManagerView
                  ? [s.status === 'closed' ? s.actualCash : '', s.status === 'closed' ? s.variance : '']
                  : []),
              ];
            })}
          />
          {canResetTools && (
            <button
              type="button"
              onClick={() => {
                setSelShiftId(shifts[0]?.id || '');
                setSelBranchName(resetBranchChoices[0] || '');
                setResetModalMode('shift');
                setShowManagerResetModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t('تصفير شيفت / فرع (حذف التجريبي)', 'Reset Shift / Branch')}
            </button>
          )}
          {!openShift ? (
            <button
              type="button"
              onClick={() => setShowOpenModal(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <PlayCircle className="w-4 h-4" />
              {t('فتح شيفت جديد', 'Open New Shift')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setCountedCash(String(activeMetrics.expectedCash));
                setShowCloseModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <StopCircle className="w-4 h-4" />
              {t('إغلاق وجرد الشيفت الحالي', 'Close & Reconcile Shift')}
            </button>
          )}
        </div>
      </div>

      {/* LIVE ACTIVE SHIFT MONITOR CARD */}
      {openShift && (
        <div className="rounded-2xl bg-gradient-to-l from-slate-900 via-blue-950 to-emerald-950 text-white p-5 shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-black text-base">{openShift.shiftType} ({openShift.shiftNo})</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-bold">
                <UserCheck className="w-3.5 h-3.5 inline me-1" /> {openShift.cashierName}
              </span>
            </div>
            <div className="text-xs text-emerald-200 font-mono">
              {t('بدأ الساعة:', 'Opened at:')} {openShift.openedTimeLabel} ({openShift.date})
            </div>
          </div>

          <div className={`grid grid-cols-2 sm:grid-cols-3 ${canSeeShiftCredit ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} gap-3 text-xs`}>
            <div className="p-3 rounded-xl bg-white/10">
              <div className="text-white/70">{t('العهدة الافتتاحية', 'Opening Cash')}</div>
              <div className="text-base font-black mt-1">{formatMoney(openShift.openingCash)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white/10">
              <div className="text-emerald-200">{t('مبيعات نقدي (كاش)', 'Cash Sales')}</div>
              <div className="text-base font-black text-emerald-300 mt-1">{formatMoney(activeMetrics.cashSales)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white/10">
              <div className="text-sky-200">{t('بطاقة / شبكة / تحويل', 'Card / Transfer')}</div>
              <div className="text-base font-black text-sky-300 mt-1">{formatMoney(activeMetrics.cardSales)}</div>
            </div>
            {canSeeShiftCredit && (
              <div className="p-3 rounded-xl bg-white/10">
                <div className="text-amber-200">{t('مبيعات آجل', 'Credit Sales')}</div>
                <div className="text-base font-black text-amber-300 mt-1">{formatMoney(activeMetrics.creditSales)}</div>
              </div>
            )}
            <div className="p-3 rounded-xl bg-white/10">
              <div className="text-rose-200">{t('المصروفات', 'Expenses')}</div>
              <div className="text-base font-black text-rose-300 mt-1">-{formatMoney(activeMetrics.totalExpenses)}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/25 border border-emerald-400/40">
              <div className="text-emerald-100 font-bold">{t('المتوقع بالدرج الآن', 'Expected Drawer')}</div>
              <div className="text-lg font-black text-white mt-1">{formatMoney(activeMetrics.expectedCash)}</div>
            </div>
          </div>
        </div>
      )}

      {/* SHIFTS AUDIT HISTORY TABLE */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-black text-base text-slate-900">
            {isManagerView
              ? t('سجل وحركة جميع الشيفتات للمراجعة', 'All Shifts Audit History')
              : t('الشيفت الحالي الخاص بك فقط', 'Your Active Shift Only')}{' '}
            ({filteredShifts.length})
          </h2>
          {isManagerView && (
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold">
                <option value="all">{t('الحالة: الكل', 'All')}</option>
                <option value="open">{t('مفتوح', 'Open')}</option>
                <option value="closed">{t('مغلق', 'Closed')}</option>
              </select>
            </div>
          )}
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="px-2.5 py-3 text-start">{t('الشيفت', 'Shift #')}</th>
                <th className="px-2.5 py-3 text-start">{t('الكاشير / الموظف', 'Cashier')}</th>
                <th className="px-2.5 py-3 text-center">{t('التاريخ والوقت', 'Date & Time')}</th>
                <th className="px-2.5 py-3 text-end">{t('العهدة', 'Opening')}</th>
                <th className="px-2.5 py-3 text-end">{t('نقدي', 'Cash')}</th>
                <th className="px-2.5 py-3 text-end">{t('شبكة', 'Card')}</th>
                {canSeeShiftCredit && <th className="px-2.5 py-3 text-end">{t('آجل', 'Credit')}</th>}
                <th className="px-2.5 py-3 text-end">{t('المتوقع', 'Expected')}</th>
                {isManagerView && <th className="px-2.5 py-3 text-end">{t('الفعلي', 'Actual')}</th>}
                <th className="px-2.5 py-3 text-center">{isManagerView ? t('العجز / الزيادة', 'Variance') : t('الحالة', 'Status')}</th>
                <th className="px-2.5 py-3 text-center">{t('مراجعة', 'Audit')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredShifts.length === 0 ? (
                <tr>
                  <td colSpan={9 + (canSeeShiftCredit ? 1 : 0) + (isManagerView ? 1 : 0)} className="p-8 text-center text-slate-400 font-bold">
                    {isManagerView
                      ? t('لا توجد شيفتات مسجلة بعد — اضغط (فتح شيفت جديد) لبدء متابعة وجرد الورديات', 'No shifts recorded yet — click Open New Shift')
                      : t('لا يوجد شيفت مفتوح لك حالياً — اضغط (فتح شيفت جديد) لبدء ورديتك', 'No open shift for you yet — click Open New Shift')}
                  </td>
                </tr>
              ) : (
                filteredShifts.map((s) => {
                  const m = s.status === 'open' ? computeShiftMetrics(s) : s;
                  const v = Number(s.variance || 0);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-2.5 py-2.5">
                        <div className="font-mono font-black text-blue-700">{s.shiftNo}</div>
                        <div className="text-[10px] text-slate-500">{s.shiftType}</div>
                      </td>
                      <td className="px-2.5 py-2.5 font-extrabold text-slate-900">{s.cashierName}</td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-[11px]">
                        <div>{s.date}</div>
                        <div className="text-slate-400">{s.openedTimeLabel} → {s.closedTimeLabel || t('مفتوح', 'Open')}</div>
                      </td>
                      <td className="px-2.5 py-2.5 text-end font-bold">{formatMoney(s.openingCash)}</td>
                      <td className="px-2.5 py-2.5 text-end font-bold text-emerald-700">{formatMoney(m.cashSales)}</td>
                      <td className="px-2.5 py-2.5 text-end font-bold text-blue-700">{formatMoney(m.cardSales)}</td>
                      {canSeeShiftCredit && <td className="px-2.5 py-2.5 text-end font-bold text-amber-700">{formatMoney(m.creditSales)}</td>}
                      <td className="px-2.5 py-2.5 text-end font-black">{formatMoney(m.expectedCash)}</td>
                      {isManagerView && <td className="px-2.5 py-2.5 text-end font-black">{s.status === 'closed' ? formatMoney(s.actualCash) : '—'}</td>}
                      <td className="px-2.5 py-2.5 text-center">
                        {s.status === 'open' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[10px]">{t('مفتوح الآن', 'Open')}</span>
                        ) : v === 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[10px]">{t('متطابق ✓', 'Exact ✓')}</span>
                        ) : v > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-extrabold text-[10px]">+{formatMoney(v)}</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-extrabold text-[10px]">{formatMoney(v)}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5">
                        <div className="flex items-center justify-center gap-1">
                          <button type="button" onClick={() => setInspectShift(s)} className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer" title={t('مراجعة تفاصيل الشيفت', 'Review Shift')}>
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => printShiftReport(s)} className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer" title={t('طباعة Z-Report', 'Print Z-Report')}>
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          {canResetTools && (
                            <button
                              type="button"
                              onClick={() => {
                                setResetShiftOpts({ deleteShiftRecord: true, restoreStock: true });
                                setResetShiftTarget(s);
                              }}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title={t('تصفير / حذف الشيفت التجريبي وعملياته', 'Reset / Delete Shift & Transactions')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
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

      {/* OPEN NEW SHIFT MODAL */}
      {showOpenModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleOpenShift} className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900">{t('فتح شيفت / وردية جديدة', 'Open New Shift')}</h3>
              <button type="button" onClick={() => setShowOpenModal(false)} className="text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('الكاشير / الموظف المسؤول', 'Cashier / Staff')}</label>
              {isManagerView ? (
                <>
                  <input required list="shift-staff-list" value={openForm.cashierName} onChange={(e) => setOpenForm((p) => ({ ...p, cashierName: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
                  <datalist id="shift-staff-list">
                    {(staffMembers || []).map((st) => <option key={st.id} value={st.name || st.email} />)}
                  </datalist>
                </>
              ) : (
                <input
                  readOnly
                  value={user?.displayName || user?.username || user?.email || 'الكاشير'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black text-slate-800"
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('نوع الشيفت', 'Shift Type')}</label>
                <select value={openForm.shiftType} onChange={(e) => setOpenForm((p) => ({ ...p, shiftType: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="الشيفت الصباحي">الشيفت الصباحي</option>
                  <option value="الشيفت المسائي">الشيفت المسائي</option>
                  <option value="الشيفت الليلي">الشيفت الليلي</option>
                  <option value="وردية كاملة">وردية كاملة</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('العهدة الافتتاحية بالدرج', 'Opening Cash')}</label>
                <input type="number" min="0" step="any" value={openForm.openingCash} onChange={(e) => setOpenForm((p) => ({ ...p, openingCash: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-black text-emerald-700" />
              </div>
            </div>
            <input value={openForm.notes} onChange={(e) => setOpenForm((p) => ({ ...p, notes: e.target.value }))} placeholder={t('ملاحظات فتح الشيفت (اختياري)...', 'Opening notes...')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowOpenModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">{t('بدء الشيفت الآن', 'Start Shift')}</button>
            </div>
          </form>
        </div>
      )}

      {/* CLOSE & RECONCILE SHIFT MODAL */}
      {showCloseModal && openShift && (() => {
        const diff = Math.round((Number(countedCash || 0) - activeMetrics.expectedCash) * 100) / 100;
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <form onSubmit={handleCloseShift} className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="font-black text-base text-rose-700">{t('إغلاق وجرد الشيفت:', 'Close & Reconcile:')} {openShift.shiftNo}</h3>
                <button type="button" onClick={() => setShowCloseModal(false)} className="text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex justify-between"><span>{t('العهدة الافتتاحية:', 'Opening Cash:')}</span><b>{formatMoney(openShift.openingCash)}</b></div>
                <div className="flex justify-between"><span>{t('المبيعات النقدية:', 'Cash Sales:')}</span><b className="text-emerald-700">+{formatMoney(activeMetrics.cashSales)}</b></div>
                <div className="flex justify-between"><span>{t('المصروفات:', 'Expenses:')}</span><b className="text-rose-600">-{formatMoney(activeMetrics.totalExpenses)}</b></div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200 font-black text-sm">
                  <span>{t('المبلغ المتوقع بالدرج:', 'Expected Cash in Drawer:')}</span>
                  <span className="text-blue-700">{formatMoney(activeMetrics.expectedCash)}</span>
                </div>
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('المبلغ الفعلي الموجود بالدرج عند العد *', 'Actual Counted Cash *')}</label>
                <input required type="number" min="0" step="any" value={countedCash} onChange={(e) => setCountedCash(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border-2 border-blue-200 focus:border-blue-600 text-base font-black text-center outline-none" />
              </div>
              <div className={`p-3 rounded-xl border font-black flex justify-between items-center ${diff === 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : diff > 0 ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
                <span>{diff === 0 ? t('الدرج متطابق تماماً ✓', 'Drawer Matches Exactly ✓') : diff > 0 ? t('زيادة في الدرج (+):', 'Overage (+):') : t('عجز في الدرج (-):', 'Shortage (-):')}</span>
                <span>{formatMoney(diff)}</span>
              </div>
              <textarea rows={2} value={closeNote} onChange={(e) => setCloseNote(e.target.value)} placeholder={t('ملاحظات الإغلاق أو سبب العجز/الزيادة...', 'Closing notes...')} className="w-full p-2.5 rounded-xl border border-slate-200" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCloseModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
                <button type="submit" className="px-6 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer">{t('تأكيد إغلاق وجرد الشيفت', 'Confirm Close Shift')}</button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* DETAILED SHIFT REVIEW MODAL (Z-Report + Invoices inside Shift) */}
      {inspectShift && (() => {
        const m = computeShiftMetrics(inspectShift);
        const visibleInvoices = canSeeShiftCredit
          ? m.shiftInvoices
          : m.shiftInvoices.filter((inv) => inv.paymentMethod !== 'آجل');
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs my-auto max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-black text-base text-slate-900">
                    {t('مراجعة حركة الشيفت:', 'Shift Audit:')} {inspectShift.shiftNo} — {inspectShift.cashierName}
                  </h3>
                  <div className="text-[11px] text-slate-500">
                    {inspectShift.shiftType} • {inspectShift.date} ({inspectShift.openedTimeLabel} → {inspectShift.closedTimeLabel || t('مفتوح', 'Open')})
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => printShiftReport(inspectShift)} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                    <Printer className="w-3.5 h-3.5" /> {t('طباعة', 'Print')}
                  </button>
                  <button type="button" onClick={() => setInspectShift(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
              </div>

              <div className={`grid grid-cols-2 ${canSeeShiftCredit ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-2.5`}>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><div className="text-emerald-700 font-bold">{t('نقدي', 'Cash')}</div><div className="text-sm font-black text-emerald-800">{formatMoney(m.cashSales)}</div></div>
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200"><div className="text-blue-700 font-bold">{t('شبكة/بطاقة', 'Card')}</div><div className="text-sm font-black text-blue-800">{formatMoney(m.cardSales)}</div></div>
                {canSeeShiftCredit && <div className="p-3 rounded-xl bg-amber-50 border border-amber-200"><div className="text-amber-700 font-bold">{t('آجل', 'Credit')}</div><div className="text-sm font-black text-amber-800">{formatMoney(m.creditSales)}</div></div>}
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200"><div className="text-rose-700 font-bold">{t('مصروفات', 'Expenses')}</div><div className="text-sm font-black text-rose-800">{formatMoney(m.totalExpenses)}</div></div>
              </div>

              <div>
                <h4 className="font-black text-slate-800 mb-2">{t('فواتير هذا الشيفت', 'Invoices During Shift')} ({visibleInvoices.length})</h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-600 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-start">{t('الفاتورة', 'Inv #')}</th>
                        <th className="px-3 py-2 text-start">{t('العميل', 'Customer')}</th>
                        <th className="px-3 py-2 text-center">{t('الطريقة', 'Method')}</th>
                        <th className="px-3 py-2 text-end">{t('الإجمالي', 'Total')}</th>
                        <th className="px-3 py-2 text-end">{t('المدفوع', 'Paid')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleInvoices.length === 0 ? (
                        <tr><td colSpan={5} className="p-5 text-center text-slate-400 font-bold">{t('لا توجد فواتير مسجلة في هذا الشيفت', 'No invoices in this shift')}</td></tr>
                      ) : (
                        visibleInvoices.map((inv) => (
                          <tr key={inv.id}>
                            <td className="px-3 py-2 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                            <td className="px-3 py-2 font-bold">{inv.customerName}</td>
                            <td className="px-3 py-2 text-center">{inv.paymentMethod}</td>
                            <td className="px-3 py-2 text-end font-black">{formatMoney(inv.total)}</td>
                            <td className="px-3 py-2 text-end font-bold text-emerald-700">{formatMoney(inv.paidAmount)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MANAGER CONFIRM RESET SINGLE SHIFT MODAL */}
      {isManagerView && resetShiftTarget && (() => {
        const m = computeShiftMetrics(resetShiftTarget);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-t-4 border-t-rose-600 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="font-black text-base text-rose-700 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  {t('تصفير / حذف بيانات الشيفت:', 'Reset Shift Data:')} {resetShiftTarget.shiftNo}
                </h3>
                <button type="button" onClick={() => setResetShiftTarget(null)} className="p-1 rounded hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-1">
                <div className="flex justify-between"><span>{t('الموظف:', 'Cashier:')}</span><b>{resetShiftTarget.cashierName}</b></div>
                <div className="flex justify-between"><span>{t('الفرع:', 'Branch:')}</span><b>{resetShiftTarget.branch || settings?.branchName}</b></div>
                <div className="flex justify-between"><span>{t('التاريخ:', 'Date:')}</span><b>{resetShiftTarget.date}</b></div>
                <div className="flex justify-between"><span>{t('عدد الفواتير المرتبطة:', 'Invoices:')}</span><b>{m.shiftInvoices.length}</b></div>
                <div className="flex justify-between"><span>{t('إجمالي المبيعات:', 'Total Sales:')}</span><b>{formatMoney(m.totalSales)}</b></div>
              </div>
              <div className="space-y-2.5">
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resetShiftOpts.restoreStock}
                    onChange={(e) => setResetShiftOpts((p) => ({ ...p, restoreStock: e.target.checked }))}
                    className="accent-emerald-600"
                  />
                  {t('إرجاع كميات الأصناف المباعة للمخزون قبل الحذف', 'Restore sold item quantities to inventory')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetShiftOpts((p) => ({ ...p, deleteShiftRecord: true }))}
                    className={`p-2 rounded-xl border font-bold cursor-pointer ${
                      resetShiftOpts.deleteShiftRecord ? 'bg-rose-50 border-rose-400 text-rose-800' : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {t('حذف الشيفت بالكامل', 'Delete Shift Completely')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetShiftOpts((p) => ({ ...p, deleteShiftRecord: false }))}
                    className={`p-2 rounded-xl border font-bold cursor-pointer ${
                      !resetShiftOpts.deleteShiftRecord ? 'bg-amber-50 border-amber-400 text-amber-800' : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {t('تصفير الأرقام فقط', 'Zero Metrics Only')}
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setResetShiftTarget(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={async () => {
                    const typed = window.prompt(t('أدخل كلمة مرور المدير للتأكيد:', 'Enter Manager password to confirm reset:'));
                    if (typed === null) return;
                    setResetting(true);
                    try {
                      const check = await verifyResetPassword(typed);
                      if (!check.ok) {
                        showToast(check.error, 'error');
                        return;
                      }
                      await resetShiftData(resetShiftTarget.id, resetShiftOpts);
                      setResetShiftTarget(null);
                    } finally {
                      setResetting(false);
                    }
                  }}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {resetting ? t('جاري التصفير...', 'Resetting...') : t('تأكيد التصفير والحذف', 'Confirm Reset')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MANAGER ADVANCED RESET SHIFT / BRANCH MODAL */}
      {canResetTools && showManagerResetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border-t-4 border-t-rose-600 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-rose-600" />
                {t('نظام تصفير الفروع والشيفتات (صلاحية المدير)', 'Manager Branch & Shift Reset Center')}
              </h3>
              <button type="button" onClick={() => setShowManagerResetModal(false)} className="p-1 rounded hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl font-extrabold">
              <button
                type="button"
                onClick={() => setResetModalMode('shift')}
                className={`py-2 rounded-lg cursor-pointer ${resetModalMode === 'shift' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-600'}`}
              >
                {t('تصفير شيفت محدد', 'Reset Specific Shift')}
              </button>
              <button
                type="button"
                onClick={() => setResetModalMode('branch')}
                className={`py-2 rounded-lg cursor-pointer ${resetModalMode === 'branch' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-600'}`}
              >
                {t('تصفير فرع بالكامل', 'Reset Entire Branch')}
              </button>
            </div>

            {resetModalMode === 'shift' ? (
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t('اختر الشيفت المراد تصفييره / حذفه:', 'Select Shift to Reset:')}</label>
                  <select value={selShiftId} onChange={(e) => setSelShiftId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="">{t('-- اختر الشيفت --', '-- Select Shift --')}</option>
                    {shifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shiftNo} — {s.cashierName} ({s.date}) [{s.status === 'open' ? 'مفتوح' : 'مغلق'}]
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={resetShiftOpts.restoreStock} onChange={(e) => setResetShiftOpts((p) => ({ ...p, restoreStock: e.target.checked }))} className="accent-emerald-600" />
                  {t('إرجاع كميات الأصناف للمخزون عند حذف مبيعات الشيفت', 'Restore sold quantities to inventory')}
                </label>
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={resetShiftOpts.deleteShiftRecord} onChange={(e) => setResetShiftOpts((p) => ({ ...p, deleteShiftRecord: e.target.checked }))} className="accent-rose-600" />
                  {t('حذف سجل الشيفت نفسه مع عملياته', 'Delete the shift record along with its transactions')}
                </label>
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 space-y-1">
                  <label className="block font-bold text-rose-800">{t('كلمة المرور للتأكيد:', 'Password to Confirm:')}</label>
                  <input
                    type="password"
                    value={resetPwd}
                    onChange={(e) => { setResetPwd(e.target.value); setResetPwdErr(''); }}
                    placeholder={t('أدخل كلمة مرور المدير...', 'Enter password...')}
                    className="w-full px-3 py-1.5 rounded-lg border border-rose-300 bg-white font-bold"
                  />
                  {resetPwdErr && <div className="text-[11px] font-black text-rose-700">{resetPwdErr}</div>}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowManagerResetModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
                  <button
                    type="button"
                    disabled={!selShiftId || resetting}
                    onClick={async () => {
                      setResetPwdErr('');
                      setResetting(true);
                      try {
                        const check = await verifyResetPassword(resetPwd);
                        if (!check.ok) {
                          setResetPwdErr(check.error);
                          return;
                        }
                        await resetShiftData(selShiftId, resetShiftOpts);
                        setResetPwd('');
                        setShowManagerResetModal(false);
                      } finally {
                        setResetting(false);
                      }
                    }}
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {resetting ? t('جاري التصفير...', 'Resetting...') : t('تصفير الشيفت الآن', 'Reset Shift Now')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t('اختر الفرع المراد تصفير بياناته التجريبية:', 'Select Branch to Reset:')}</label>
                  <select value={selBranchName} onChange={(e) => setSelBranchName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    {resetBranchChoices.map((bn) => <option key={bn} value={bn}>{bn}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  {[
                    ['wipeInvoices', t('فواتير المبيعات', 'Invoices')],
                    ['wipePurchases', t('المشتريات', 'Purchases')],
                    ['wipeExpenses', t('المصاريف', 'Expenses')],
                    ['wipeShifts', t('كل شيفتات الفرع', 'Branch Shifts')],
                    ['wipeInstallments', t('عقود التقسيط', 'Installments')],
                    ['wipeReturnsAndLogs', t('المرتجعات والحجوزات والصيانة', 'Returns / Bookings / Repairs')],
                  ].map(([k, lbl]) => (
                    <label key={k} className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={Boolean(branchResetOpts[k])} onChange={(e) => setBranchResetOpts((p) => ({ ...p, [k]: e.target.checked }))} className="accent-rose-600" />
                      {lbl}
                    </label>
                  ))}
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t('أرصدة كميات مخزون الفرع:', 'Branch Stock Quantities:')}</label>
                  <select value={branchResetOpts.stockAction} onChange={(e) => setBranchResetOpts((p) => ({ ...p, stockAction: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="restore">{t('استعادة الكميات من العمليات التجريبية المحذوفة', 'Restore stock from deleted test invoices/purchases')}</option>
                    <option value="zero">{t('تصفير كميات أصناف هذا الفرع إلى 0', 'Zero all product stock in this branch (0)')}</option>
                    <option value="keep">{t('الإبقاء على الكميات الحالية كما هي', 'Keep current stock unchanged')}</option>
                  </select>
                </div>
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 space-y-1">
                  <label className="block font-bold text-rose-800">{t('كلمة المرور للتأكيد:', 'Password to Confirm:')}</label>
                  <input
                    type="password"
                    value={resetPwd}
                    onChange={(e) => { setResetPwd(e.target.value); setResetPwdErr(''); }}
                    placeholder={t('أدخل كلمة مرور المدير...', 'Enter password...')}
                    className="w-full px-3 py-1.5 rounded-lg border border-rose-300 bg-white font-bold"
                  />
                  {resetPwdErr && <div className="text-[11px] font-black text-rose-700">{resetPwdErr}</div>}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowManagerResetModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
                  <button
                    type="button"
                    disabled={!selBranchName || resetting}
                    onClick={async () => {
                      setResetPwdErr('');
                      setResetting(true);
                      try {
                        const check = await verifyResetPassword(resetPwd);
                        if (!check.ok) {
                          setResetPwdErr(check.error);
                          return;
                        }
                        await resetBranchData(selBranchName, branchResetOpts);
                        setResetPwd('');
                        setShowManagerResetModal(false);
                      } finally {
                        setResetting(false);
                      }
                    }}
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {resetting ? t('جاري التصفير...', 'Resetting...') : t('تصفير الفرع بالكامل', 'Reset Branch Now')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
