import React, { useState, useMemo, useRef } from 'react';
import {
  Printer,
  CheckCircle2,
  Search,
  Download,
  Filter,
  RotateCcw,
  Pencil,
  Trash2,
  MessageCircle,
  X,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal } from '../components/InvoiceReceiptModal';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { hasMultiBranchEntitlement } from '../utils/branchAccess';
import { SHIPPING_STATUSES, normalizeShippingStatus } from '../utils/shippingStatus';

export function SalesPage({ onSelectTab }) {
  const {
    invoices,
    contacts,
    addonData,
    settings,
    plans,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    updateInvoiceStatus,
    returnInvoice,
    updateInvoice,
    removeInvoice,
    createInvoice,
    getCustomerPortalUrl,
    syncPublicCustomerPortal,
    formatMoney,
    showToast,
    t,
  } = useApp();
  const [search, setSearch] = useState('');
  const searchInputRef = useRef(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [editingInv, setEditingInv] = useState(null);

  const isManagerView = Boolean(isSuperAdmin || isCompanyAdmin);
  const canCrossShiftLookup =
    isManagerView || hasPermission('sell.search_any_shift_return') || hasPermission('sell.returns_all');
  const [crossShiftSearchOnly, setCrossShiftSearchOnly] = useState(false);
  const shifts = useMemo(() => addonData?.pos_shifts || [], [addonData?.pos_shifts]);

  const sameBranchName = (recBranch, targetBranch) => {
    const a = String(recBranch || settings?.branchName || 'الفرع الرئيسي').trim();
    const b = String(targetBranch || '').trim();
    if (!b) return true;
    if (a === b) return true;
    const baseA = a.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const baseB = b.replace(/\s*\([^)]*\)\s*$/, '').trim();
    return Boolean(baseA && baseB && baseA === baseB);
  };

  const userAllowedBranches = useMemo(() => {
    if (user?.allowedBranches?.length > 0) return user.allowedBranches;
    if (user?.branch) return [user.branch];
    return [settings?.branchName || 'الفرع الرئيسي (BL0001)'];
  }, [user, settings?.branchName]);

  const managerBranches = useMemo(() => {
    const list = [settings?.branchName || 'الفرع الرئيسي (BL0001)'];
    (addonData?.branches || []).forEach((b) => {
      if (b?.name && !list.includes(b.name)) list.push(b.name);
    });
    invoices.forEach((inv) => {
      const b = inv.branch || inv.branchName;
      if (b && !list.some((x) => sameBranchName(x, b))) list.push(b);
    });
    return list;
  }, [settings?.branchName, addonData?.branches, invoices]);

  const showBranchFilter = Boolean(
    hasMultiBranchEntitlement({ settings, plans, isSuperAdmin }) && managerBranches.length > 1
  );

  const myOpenShift = useMemo(() => {
    if (!user) return null;
    const myIds = [user.displayName, user.username, user.email]
      .filter(Boolean)
      .map((v) => String(v).trim().toLowerCase());
    return (
      shifts.find((s) => {
        if (s.status !== 'open') return false;
        if (s.cashierUid && user.uid && s.cashierUid === user.uid) return true;
        return myIds.includes(String(s.cashierName || '').trim().toLowerCase());
      }) || null
    );
  }, [shifts, user]);

  const handleShareCustomerWhatsApp = async (inv) => {
    await syncPublicCustomerPortal(inv);
    const portalUrl = getCustomerPortalUrl(inv);
    const matchedContact = (contacts || []).find((c) => c.id === inv.customerId);
    const phoneClean = (matchedContact?.phone || inv.customerPhone || '').replace(/[^0-9]/g, '');
    const due = Math.max(0, Number(inv.total || 0) - Number(inv.paidAmount || 0));
    const msg = encodeURIComponent(
      `مرحباً ${inv.customerName || 'عميلنا العزيز'} 👋\n` +
        `فاتورة رقم: ${inv.invoiceNumber}\n` +
        `إجمالي الفاتورة: ${formatMoney(inv.total)}\n` +
        `المدفوع: ${formatMoney(inv.paidAmount)}\n` +
        `المتبقي: ${formatMoney(due)}\n` +
        `━━━━━━━━━━━━━━\n` +
        `افتح كشف حسابك بالكامل من الرابط:\n${portalUrl}`
    );
    const url = phoneClean ? `https://wa.me/${phoneClean}?text=${msg}` : `https://wa.me/?text=${msg}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingInv) return;
    const subtotal = (editingInv.items || []).reduce(
      (s, l) => s + Number(l.qty || 0) * Number(l.price || 0),
      0
    );
    const discount = Math.max(0, Number(editingInv.discount || 0));
    const shipping = Math.max(0, Number(editingInv.shipping || 0));
    const vatAmount = Math.max(0, Number(editingInv.vatAmount || 0));
    const total = Math.max(0, Math.round((subtotal - discount + vatAmount + shipping) * 100) / 100);
    const paidAmount = Math.max(0, Math.min(total, Number(editingInv.paidAmount || 0)));
    const nextStatus =
      editingInv.status === 'returned' || editingInv.status === 'quotation'
        ? editingInv.status
        : total - paidAmount <= 0.01
        ? 'paid'
        : paidAmount > 0
        ? 'partial'
        : 'unpaid';

    await updateInvoice({
      ...editingInv,
      subtotal,
      discount,
      shipping,
      vatAmount,
      total,
      paidAmount,
      status: nextStatus,
    });
    setEditingInv(null);
  };

  const handleDeleteInvoice = async (inv) => {
    if (
      window.confirm(
        t(
          `هل أنت متأكد من حذف الفاتورة رقم ${inv.invoiceNumber} نهائياً؟`,
          `Are you sure you want to permanently delete invoice ${inv.invoiceNumber}?`
        )
      )
    ) {
      await removeInvoice(inv);
    }
  };

  const qLower = search.trim().toLowerCase();
  const isCrossShiftMatch = (inv) => {
    if (!canCrossShiftLookup || !qLower) return false;
    return (inv.invoiceNumber || '').toLowerCase().includes(qLower);
  };

  const handleInvoiceSearchSubmit = (e) => {
    if (e) e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) {
      showToast(t('أدخل رقم الفاتورة أو اسم العميل ثم اضغط بحث', 'Enter invoice # or customer name to search'), 'info');
      searchInputRef.current?.focus();
      return;
    }
    const matches = filtered.length;
    if (matches > 0) {
      showToast(t(`تم العثور على ${matches} فاتورة مطابقة`, `Found ${matches} matching invoice(s)`));
    } else {
      const existsInOtherShift =
        !isManagerView &&
        !canCrossShiftLookup &&
        invoices.some((i) => (i.invoiceNumber || '').toLowerCase().includes(q));
      showToast(
        existsInOtherShift
          ? t(
              'هذه الفاتورة مسجلة في شيفت أو فرع آخر وليس لديك صلاحية البحث عبر الشفتات',
              'Invoice belongs to another shift/branch without cross-shift search permission'
            )
          : t(`لم يتم العثور على فاتورة مطابقة لـ "${search.trim()}"`, `No invoice matching "${search.trim()}"`),
        'info'
      );
    }
  };

  const filtered = invoices.filter((inv) => {
    const crossMatched = isCrossShiftMatch(inv);
    if (!isManagerView) {
      if (!crossMatched) {
        if (crossShiftSearchOnly) return false;
        // Enforce employee's own branch ONLY
        const invBranch = inv.branch || inv.branchName || settings?.branchName || 'الفرع الرئيسي';
        const branchOk = userAllowedBranches.some((ab) => sameBranchName(invBranch, ab));
        if (!branchOk) return false;

        // Enforce employee's own active shift ONLY (no previous shifts or other cashiers)
        if (!myOpenShift) return false;
        if (inv.shiftId) {
          if (inv.shiftId !== myOpenShift.id) return false;
        } else {
          if (myOpenShift.openedAt && inv.createdAt && inv.createdAt < myOpenShift.openedAt) return false;
          const myUidMatch = user?.uid && inv.cashierUid && inv.cashierUid === user.uid;
          const myIds = [user?.displayName, user?.username, user?.email]
            .filter(Boolean)
            .map((v) => String(v).trim().toLowerCase());
          const invC = String(inv.cashierName || '').trim().toLowerCase();
          if (!myUidMatch && (!invC || !myIds.includes(invC))) return false;
        }
      }
    } else {
      if (branchFilter !== 'all') {
        const invBranch = inv.branch || inv.branchName || settings?.branchName || 'الفرع الرئيسي';
        if (!sameBranchName(invBranch, branchFilter)) return false;
      }
      if (shiftFilter !== 'all') {
        const selSh = shifts.find((s) => s.id === shiftFilter);
        if (inv.shiftId) {
          if (inv.shiftId !== shiftFilter) return false;
        } else if (selSh) {
          const sDate = (selSh.date || '').slice(0, 10);
          const eDate = (selSh.closedAt || new Date().toISOString()).slice(0, 10);
          const rDate = String(inv.date || '').slice(0, 10);
          if (sDate && rDate && (rDate < sDate || rDate > eDate)) return false;
        }
      }
    }

    const matchStatus = statusFilter === 'all' || inv.status === statusFilter;
    const matchPay = paymentFilter === 'all' || inv.paymentMethod === paymentFilter;
    const matchQ =
      !qLower ||
      (inv.invoiceNumber || '').toLowerCase().includes(qLower) ||
      (inv.customerName || '').toLowerCase().includes(qLower);
    return matchStatus && matchPay && matchQ;
  });

  const activeInvoices = filtered.filter((i) => i.status !== 'returned' && i.status !== 'quotation');
  const sumTotal = activeInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const sumPaid = activeInvoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const sumDue = Math.max(0, sumTotal - sumPaid);

  const exportCsv = () => {
    const header = ['Invoice #', 'Date', 'Customer', 'Branch', 'Status', 'Method', 'Total', 'Paid', 'Due'];
    const rows = filtered.map((i) => [
      i.invoiceNumber,
      i.date,
      `"${i.customerName}"`,
      `"${i.branch || i.branchName || settings.branchName}"`,
      i.status,
      `"${i.paymentMethod}"`,
      i.total,
      i.paidAmount,
      Math.max(0, Number(i.total) - Number(i.paidAmount || 0)),
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ELMGHRABI-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Exact Cash Cloud /sells Header + Collapsible Filter Card */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-black text-slate-900">{t('كل المبيعات والفواتير', 'All Sales & Invoices')}</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setShowFilters(true);
              setTimeout(() => {
                searchInputRef.current?.focus();
                searchInputRef.current?.select();
              }, 50);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs cursor-pointer transition"
          >
            <Search className="w-3.5 h-3.5" />
            {t('بحث عن فاتورة', 'Search Invoice')}
          </button>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            {t('التصفية', 'Filters')}
          </button>
          <button
            onClick={() => onSelectTab('pos')}
            className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
          >
            {t('+ إضافة مبيعات (الكاشير)', '+ Add Sale (POS)')}
          </button>
        </div>
      </div>

      {/* Employee Branch & Shift Scope Notice */}
      {!isManagerView && (
        <div className={`rounded-2xl px-4 py-2.5 border text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${
          myOpenShift
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}>
          <span>
            {myOpenShift
              ? t(
                  `عرض مبيعات فرعك (${userAllowedBranches.join('، ')}) والشيفت الحالي الخاص بك فقط: ${myOpenShift.shiftNo} (${myOpenShift.shiftType})`,
                  `Showing your branch (${userAllowedBranches.join(', ')}) & active shift only: ${myOpenShift.shiftNo}`
                )
              : t(
                  `عرض مبيعات فرعك (${userAllowedBranches.join('، ')}) — لا يوجد شيفت مفتوح لك حالياً`,
                  `Branch: ${userAllowedBranches.join(', ')} — No open shift for you right now`
                )}
          </span>
          {!myOpenShift && (
            <button
              type="button"
              onClick={() => onSelectTab('pos')}
              className="px-3 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-extrabold cursor-pointer"
            >
              {t('فتح شيفت من الكاشير', 'Open Shift in POS')}
            </button>
          )}
        </div>
      )}

      {showFilters && (
        <div className={`bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs grid sm:grid-cols-3 ${isManagerView ? 'lg:grid-cols-5' : ''} gap-3`}>
          <div className="space-y-1.5">
            <form onSubmit={handleInvoiceSearchSubmit} className="flex items-stretch gap-1.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  ref={searchInputRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    canCrossShiftLookup && !isManagerView
                      ? t('بحث برقم الفاتورة (من أي شيفت) أو العميل...', 'Search invoice # (any shift) or customer...')
                      : t('بحث برقم الفاتورة أو اسم العميل...', 'Search invoice # or customer...')
                  }
                  className="w-full ps-9 pe-7 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-blue-500"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCrossShiftSearchOnly(false);
                      searchInputRef.current?.focus();
                    }}
                    title={t('مسح البحث', 'Clear Search')}
                    className="absolute top-1/2 -translate-y-1/2 end-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer transition"
              >
                <Search className="w-3.5 h-3.5" />
                {t('بحث', 'Search')}
              </button>
            </form>
            {!isManagerView && canCrossShiftLookup && (
              <button
                type="button"
                onClick={() => setCrossShiftSearchOnly((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer transition ${
                  crossShiftSearchOnly
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}
              >
                <Search className="w-3 h-3" />
                {t('صلاحية البحث برقم الفاتورة في جميع الشفتات مفعلة', 'Cross-Shift Invoice Lookup Active')}
              </button>
            )}
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none"
          >
            <option value="all">{t('حالة الدفع: الكل', 'Payment Status: All')}</option>
            <option value="paid">{t('مدفوعة', 'Paid')}</option>
            <option value="partial">{t('مدفوعة جزئياً', 'Partial')}</option>
            <option value="unpaid">{t('آجل / مستحقة', 'Due / Unpaid')}</option>
            <option value="quotation">{t('عرض سعر', 'Quotation')}</option>
            <option value="returned">{t('مرجع بيع', 'Returned')}</option>
          </select>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none"
          >
            <option value="all">{t('طريقة الدفع: الكل', 'Method: All')}</option>
            <option value="نقدي">{t('نقدي', 'Cash')}</option>
            <option value="بطاقة / شبكة">{t('بطاقة / شبكة', 'Card')}</option>
            <option value="تحويل بنكي">{t('تحويل بنكي', 'Bank Transfer')}</option>
            <option value="آجل">{t('آجل', 'Credit')}</option>
          </select>
          {isManagerView && (
            <>
              {showBranchFilter && (
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none"
                >
                  <option value="all">{t('الفرع: الكل', 'Branch: All')}</option>
                  {managerBranches.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              )}
              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none"
              >
                <option value="all">{t('الشيفت: الكل', 'Shift: All')}</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftNo} — {s.cashierName} ({s.date})
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      )}

      {/* Cash Cloud DataTable Export Toolbar + 10-Column Table with Totals Footer */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            <ExcelToolbar
              compact
              filename={`ELMGHRABI-sales-${new Date().toISOString().slice(0, 10)}.csv`}
              headers={['رقم الفاتورة', 'التاريخ', 'العميل', 'الفرع', 'الفاتورة من (المستخدم)', 'الحالة', 'المرتجع بواسطة (المستخدم)', 'طريقة الدفع', 'الإجمالي', 'المدفوع', 'المتبقي']}
              rows={filtered.map((i) => [
                i.invoiceNumber,
                i.date,
                i.customerName,
                i.branch || i.branchName || settings.branchName,
                i.cashierName || settings.ownerName || '—',
                i.status,
                i.status === 'returned' ? `${i.returnedByName || '—'}${i.returnedInShiftNo ? ` (${i.returnedInShiftNo})` : ''}` : '—',
                i.paymentMethod,
                i.total,
                i.paidAmount,
                i.status === 'returned' ? 0 : Math.max(0, Number(i.total) - Number(i.paidAmount || 0)),
              ])}
              templateHeaders={['التاريخ', 'العميل', 'طريقة الدفع', 'الإجمالي', 'المدفوع']}
              templateSampleRow={[new Date().toISOString().slice(0, 10), 'عميل نقدي', 'نقدي', 500, 500]}
              onImportRows={async (parsed) => {
                let count = 0;
                for (const row of parsed) {
                  const total = Number(row['الإجمالي'] || row._cols?.[3] || 0);
                  if (!total) continue;
                  const paid = Number(row['المدفوع'] ?? row._cols?.[4] ?? total);
                  await createInvoice({
                    date: row['التاريخ'] || row._cols?.[0] || new Date().toISOString().slice(0, 10),
                    customerId: 'walk-in',
                    customerName: row['العميل'] || row._cols?.[1] || 'عميل نقدي',
                    paymentMethod: row['طريقة الدفع'] || row._cols?.[2] || 'نقدي',
                    items: [{ productId: `imp-${count}`, name: 'مبيعات مستوردة من Excel', qty: 1, price: total }],
                    subtotal: total,
                    discount: 0,
                    vatAmount: 0,
                    total,
                    paidAmount: Math.min(total, paid),
                    status: paid >= total ? 'paid' : paid > 0 ? 'partial' : 'unpaid',
                  });
                  count++;
                }
                return count;
              }}
            />
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-blue-600" />
              {t('طباعة الجدول', 'Print Table')}
            </button>
          </div>
          <span className="text-xs font-bold text-slate-400">
            {t(`عرض ${filtered.length} فاتورة`, `Showing ${filtered.length} invoices`)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-center">{t('الإجراءات', 'Actions')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة رقم.', 'Invoice #')}</th>
                <th className="px-3 py-3 text-start">{t('اسم العميل', 'Customer')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة من', 'Created By')}</th>
                <th className="px-3 py-3 text-center">{t('حالة الدفع', 'Status')}</th>
                <th className="px-3 py-3 text-start">{t('المرتجع من / التفاصيل', 'Returned By')}</th>
                <th className="px-3 py-3 text-start">{t('طريقة الدفع', 'Method')}</th>
                <th className="px-3 py-3 text-end">{t('المبلغ', 'Total')}</th>
                <th className="px-3 py-3 text-end">{t('مدفوعات المبيعات', 'Paid')}</th>
                <th className="px-3 py-3 text-end">{t('بيع مستحق', 'Due')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((inv) => {
                const due = inv.status === 'returned' ? 0 : Math.max(0, Number(inv.total || 0) - Number(inv.paidAmount || 0));
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1 flex-wrap">
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                          title={t('طباعة / باركود الفاتورة', 'Print / QR')}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleShareCustomerWhatsApp(inv)}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          title={t('مشاركة حساب العميل على واتساب', 'Share Customer Account on WhatsApp')}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        {inv.status !== 'paid' && inv.status !== 'returned' && (
                          <button
                            onClick={() => updateInvoiceStatus(inv, inv.total, 'paid')}
                            className="p-1.5 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 cursor-pointer"
                            title={t('سند قبض / تحصيل كامل', 'Mark Paid')}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {inv.status !== 'returned' && inv.status !== 'quotation' && (
                          <button
                            onClick={async () => {
                              if (
                                window.confirm(
                                  t(
                                    `هل تريد عمل ارتجاع وإلغاء الفاتورة ${inv.invoiceNumber} وإرجاع الكميات والحسابات لأصلها؟`,
                                    `Return & cancel invoice ${inv.invoiceNumber} and revert stock/accounts?`
                                  )
                                )
                              ) {
                                await returnInvoice(inv);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                            title={t('مرجع مبيعات وإلغاء العملية', 'Return & Cancel Sale')}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {hasPermission('sell.update') && (
                          <button
                            onClick={() =>
                              setEditingInv({
                                ...inv,
                                items: (inv.items || []).map((l) => ({ ...l })),
                              })
                            }
                            className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                            title={t('تعديل الفاتورة', 'Edit Invoice')}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {hasPermission('sell.delete') && (
                          <button
                            onClick={() => handleDeleteInvoice(inv)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            title={t('حذف الفاتورة', 'Delete Invoice')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 font-mono">{inv.date}</td>
                    <td className="px-3 py-2.5 font-extrabold text-blue-600">{inv.invoiceNumber}</td>
                    <td className="px-3 py-2.5 font-bold text-slate-800">{inv.customerName}</td>
                    <td className="px-3 py-2.5 text-slate-500">
                      {inv.branch || inv.branchName || settings.branchName}
                      {!isManagerView && isCrossShiftMatch(inv) && inv.shiftId !== myOpenShift?.id && (
                        <span className="block text-[10px] font-extrabold text-indigo-600">
                          {t('من شيفت آخر (متاح للمرتجع)', 'Cross-shift match')}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-800">{inv.cashierName || settings?.ownerName || '—'}</div>
                      {inv.shiftNo && <div className="text-[10px] font-mono text-slate-400">{inv.shiftNo}</div>}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          inv.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : inv.status === 'partial'
                            ? 'bg-amber-100 text-amber-700'
                            : inv.status === 'quotation'
                            ? 'bg-indigo-100 text-indigo-700'
                            : inv.status === 'returned'
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {inv.status === 'paid'
                          ? t('مدفوعة', 'Paid')
                          : inv.status === 'partial'
                          ? t('جزئي', 'Partial')
                          : inv.status === 'quotation'
                          ? t('عرض سعر', 'Quotation')
                          : inv.status === 'returned'
                          ? t('مرتجع', 'Returned')
                          : t('مستحقة', 'Due')}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      {inv.status === 'returned' ? (
                        <div>
                          <div className="font-bold text-rose-700">{inv.returnedByName || '—'}</div>
                          {(inv.returnedInShiftNo || inv.returnedAt) && (
                            <div className="text-[10px] text-slate-500 font-mono">
                              {[inv.returnedInShiftNo, inv.returnedAt ? String(inv.returnedAt).slice(0, 10) : ''].filter(Boolean).join(' • ')}
                            </div>
                          )}
                          {inv.returnReason && (
                            <div className="text-[10px] text-slate-500">{inv.returnReason}</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{inv.paymentMethod}</td>
                    <td className="px-3 py-2.5 text-end font-black">
                      {formatMoney(inv.total)}
                      {inv.status === 'returned' && Number(inv.returnedAmount || 0) > 0 && (
                        <div className="text-[10px] font-bold text-rose-500 line-through">
                          {formatMoney(inv.returnedAmount)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-end font-bold text-emerald-700">
                      {formatMoney(inv.paidAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-end font-bold text-rose-600">
                      {formatMoney(due)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {/* Cash Cloud Summary Footer Row (المجموع:) */}
            <tfoot className="bg-slate-100/90 font-black text-slate-900 border-t-2 border-slate-200">
              <tr>
                <td colSpan={9} className="px-4 py-3 text-start">
                  {t('المجموع:', 'Totals:')}
                </td>
                <td className="px-3 py-3 text-end text-blue-700">{formatMoney(sumTotal)}</td>
                <td className="px-3 py-3 text-end text-emerald-700">{formatMoney(sumPaid)}</td>
                <td className="px-3 py-3 text-end text-rose-700">{formatMoney(sumDue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* PERMISSION-GATED EDIT INVOICE MODAL */}
      {editingInv && hasPermission('sell.update') && (() => {
        const sub = (editingInv.items || []).reduce(
          (s, l) => s + Number(l.qty || 0) * Number(l.price || 0),
          0
        );
        const computedTotal = Math.max(
          0,
          Math.round(
            (sub - Number(editingInv.discount || 0) + Number(editingInv.vatAmount || 0) + Number(editingInv.shipping || 0)) *
              100
          ) / 100
        );
        const computedDue = Math.max(0, Math.round((computedTotal - Number(editingInv.paidAmount || 0)) * 100) / 100);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleSaveEdit}
              className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs my-auto max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  {t('تعديل الفاتورة (صلاحية المدير):', 'Edit Invoice (Admin Only):')}{' '}
                  <span className="font-mono text-blue-600">{editingInv.invoiceNumber}</span>
                </h3>
                <button type="button" onClick={() => setEditingInv(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-extrabold text-slate-600 mb-1">{t('اسم العميل', 'Customer')}</label>
                  <input
                    value={editingInv.customerName || ''}
                    onChange={(e) => setEditingInv((p) => ({ ...p, customerName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-extrabold text-slate-600 mb-1">{t('التاريخ', 'Date')}</label>
                  <input
                    type="date"
                    value={editingInv.date || ''}
                    onChange={(e) => setEditingInv((p) => ({ ...p, date: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-extrabold text-slate-600 mb-1">{t('طريقة الدفع', 'Method')}</label>
                  <select
                    value={editingInv.paymentMethod || 'نقدي'}
                    onChange={(e) => setEditingInv((p) => ({ ...p, paymentMethod: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  >
                    <option value="نقدي">نقدي</option>
                    <option value="بطاقة / شبكة">بطاقة / شبكة</option>
                    <option value="تحويل بنكي">تحويل بنكي</option>
                    <option value="آجل">آجل</option>
                    <option value="بالتقسيط">بالتقسيط</option>
                  </select>
                </div>
              </div>

              {/* Editable Line Items */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-2.5 py-2 text-start">{t('الصنف', 'Item')}</th>
                      <th className="px-2 py-2 text-center w-20">{t('الكمية', 'Qty')}</th>
                      <th className="px-2 py-2 text-center w-24">{t('السعر', 'Price')}</th>
                      <th className="px-2.5 py-2 text-end w-24">{t('المجموع', 'Total')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(editingInv.items || []).map((line, idx) => (
                      <tr key={idx}>
                        <td className="px-2.5 py-2 font-bold">{line.name}</td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            min="1"
                            step="any"
                            value={line.qty}
                            onChange={(e) =>
                              setEditingInv((p) => ({
                                ...p,
                                items: p.items.map((r, i) =>
                                  i === idx ? { ...r, qty: Number(e.target.value) } : r
                                ),
                              }))
                            }
                            className="w-full px-2 py-1 rounded-lg border border-slate-200 text-center font-bold"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={line.price}
                            onChange={(e) =>
                              setEditingInv((p) => ({
                                ...p,
                                items: p.items.map((r, i) =>
                                  i === idx ? { ...r, price: Number(e.target.value) } : r
                                ),
                              }))
                            }
                            className="w-full px-2 py-1 rounded-lg border border-slate-200 text-center font-bold"
                          />
                        </td>
                        <td className="px-2.5 py-2 text-end font-black text-blue-700">
                          {formatMoney(Number(line.qty || 0) * Number(line.price || 0))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-extrabold text-slate-600 mb-1">{t('الخصم', 'Discount')}</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editingInv.discount || 0}
                    onChange={(e) => setEditingInv((p) => ({ ...p, discount: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-extrabold text-slate-600 mb-1">{t('الشحن', 'Shipping')}</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editingInv.shipping || 0}
                    onChange={(e) => setEditingInv((p) => ({ ...p, shipping: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-extrabold text-indigo-700 mb-1">{t('حالة الشحن', 'Shipping Status')}</label>
                  <select
                    value={normalizeShippingStatus(editingInv.shippingStatus) || ''}
                    onChange={(e) => setEditingInv((p) => ({ ...p, shippingStatus: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/40 font-bold"
                  >
                    <option value="">{t('تجاهل (بدون شحن)', 'No Shipping')}</option>
                    {SHIPPING_STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>{t(s.ar, s.en)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-extrabold text-emerald-700 mb-1">{t('المبلغ المدفوع', 'Paid Amount')}</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editingInv.paidAmount ?? 0}
                    onChange={(e) => setEditingInv((p) => ({ ...p, paidAmount: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-black text-emerald-700"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 font-black">
                <span>{t('الإجمالي الجديد:', 'New Total:')} <b className="text-blue-700">{formatMoney(computedTotal)}</b></span>
                <span>{t('المدفوع:', 'Paid:')} <b className="text-emerald-700">{formatMoney(editingInv.paidAmount || 0)}</b></span>
                <span>{t('المتبقي:', 'Remaining:')} <b className="text-rose-600">{formatMoney(computedDue)}</b></span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setEditingInv(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">
                  {t('إلغاء', 'Cancel')}
                </button>
                <button type="submit" className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold flex items-center gap-1.5 cursor-pointer">
                  <Save className="w-4 h-4" />
                  {t('حفظ تعديلات الفاتورة', 'Save Changes')}
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      <InvoiceReceiptModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}
