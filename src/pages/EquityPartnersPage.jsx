import React, { useState, useMemo, useEffect } from 'react';
import {
  PieChart,
  Users,
  Wallet,
  TrendingUp,
  FileText,
  Scale,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Printer,
  X,
  AlertTriangle,
  Info,
  ChevronLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { getBranchScope } from '../utils/branchAccess';

const ACCOUNTS_LIST = [
  'الصندوق الرئيسي',
  'حساب البنك',
  'حساب شيكات تحت التحصيل',
];

const DEFAULT_EQ_SETTINGS = {
  warnOwnershipNot100: true,
  warnWithdrawalOverLimit: true,
  notes: '',
};

export function EquityPartnersPage() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    invoices,
    purchases,
    expenses,
    settings,
    plans,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const yearStart = `${new Date().getFullYear()}-01-01`;
  const yearEnd = `${new Date().getFullYear()}-12-31`;
  const todayStr = new Date().toISOString().slice(0, 10);

  const [tab, setTab] = useState('dashboard'); // dashboard | partners | reports | profits | statement | equity | settings
  const [reportSub, setReportSub] = useState(null); // null | summary | capital | withdrawals | movements
  const [equitySub, setEquitySub] = useState(null); // null | statement | changes

  // Shared Date / Branch Filters
  const [dateFrom, setDateFrom] = useState(yearStart);
  const [dateTo, setDateTo] = useState(yearEnd);
  const [branchFilter, setBranchFilter] = useState('all');
  const [partnerSearch, setPartnerSearch] = useState('');

  // Statement & Movements specific filters
  const [stmtPartnerId, setStmtPartnerId] = useState('');
  const [movPartnerId, setMovPartnerId] = useState('all');
  const [movType, setMovType] = useState('all'); // all | capital_in | drawing
  const [movAccount, setMovAccount] = useState('all');

  const partners = addonData?.equity_partners || [];
  const movements = addonData?.equity_transactions || [];
  const savedCfgRec = (addonData?.equity_settings || []).find((x) => x.id === 'default');

  const [eqSettings, setEqSettings] = useState(DEFAULT_EQ_SETTINGS);
  useEffect(() => {
    if (savedCfgRec?.config) {
      setEqSettings({ ...DEFAULT_EQ_SETTINGS, ...savedCfgRec.config });
    }
  }, [savedCfgRec]);

  // Add / Edit Partner Modal (Exact Cash Cloud Fields)
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [showExtraOpts, setShowExtraOpts] = useState(false);
  const [showNotesOpt, setShowNotesOpt] = useState(false);
  const [pForm, setPForm] = useState({
    name: '',
    ownershipPct: '0.00',
    joinedAt: todayStr,
    openingCapital: '0.00',
    linkedAccount: 'الصندوق الرئيسي',
    isActive: true,
    code: '',
    phone: '',
    email: '',
    withdrawalLimit: '',
    notes: '',
  });

  // Capital Deposit / Personal Withdrawal Modal
  const [showMovModal, setShowMovModal] = useState(false);
  const [mForm, setMForm] = useState({
    partnerId: '',
    type: 'capital_in', // capital_in | drawing
    amount: '',
    date: todayStr,
    account: 'الصندوق الرئيسي',
    refNo: '',
    notes: '',
  });

  const branches = useMemo(() => {
    if (Array.isArray(settings?.branches) && settings.branches.length > 0) {
      return settings.branches.map((b) => (typeof b === 'string' ? b : b.name || 'الفرع الرئيسي (BL0001)'));
    }
    return [settings?.branchName || 'الفرع الرئيسي (BL0001)'];
  }, [settings]);

  const {
    showBranchFilter,
    canViewAllBranches,
    scopedBranchesList,
    effectiveBranchFilter,
    matchesBranch,
  } = getBranchScope({
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    allBranches: branches,
    requestedBranch: branchFilter,
  });

  const inRange = (d) => {
    const dt = String(d || '').slice(0, 10);
    if (!dt) return true;
    if (dateFrom && dt < dateFrom) return false;
    if (dateTo && dt > dateTo) return false;
    return true;
  };

  // --- Financial Profit Calculations (All-time Balance Sheet vs Filtered Period P&L) ---
  const allTimeNetProfit = useMemo(() => {
    const sales = invoices
      .filter((i) => i.status !== 'returned' && i.status !== 'quotation')
      .reduce((s, i) => s + Number(i.total || 0), 0);
    const pur = purchases.reduce((s, p) => s + Number(p.total || 0), 0);
    const exp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    return Math.round((sales - pur - exp) * 100) / 100;
  }, [invoices, purchases, expenses]);

  const periodNetProfit = useMemo(() => {
    const sales = invoices
      .filter(
        (i) =>
          i.status !== 'returned' &&
          i.status !== 'quotation' &&
          inRange(i.date) &&
          matchesBranch(i.branch || i.branchName)
      )
      .reduce((s, i) => s + Number(i.total || 0), 0);
    const pur = purchases.filter((p) => inRange(p.date) && matchesBranch(p.branch)).reduce((s, p) => s + Number(p.total || 0), 0);
    const exp = expenses.filter((e) => inRange(e.date) && matchesBranch(e.branch)).reduce((s, e) => s + Number(e.amount || 0), 0);
    return Math.round((sales - pur - exp) * 100) / 100;
  }, [invoices, purchases, expenses, dateFrom, dateTo, effectiveBranchFilter, canViewAllBranches]);

  // --- Enriched Partner Analytical Metrics (Exact Cash Cloud Formulas) ---
  const partnerRows = useMemo(() => {
    return partners.map((pt) => {
      const pct = Number(pt.ownershipPct ?? pt.share ?? 0);
      const isActive = pt.isActive !== false;
      const opening = Number(pt.openingCapital || 0);
      const allPartnerMovs = movements.filter((m) => m.partnerId === pt.id);
      const periodPartnerMovs = allPartnerMovs.filter((m) => inRange(m.date));

      const capitalAddedAll = allPartnerMovs
        .filter((m) => m.type === 'capital_in')
        .reduce((s, m) => s + Number(m.amount || 0), 0);
      const capitalAddedPeriod = periodPartnerMovs
        .filter((m) => m.type === 'capital_in')
        .reduce((s, m) => s + Number(m.amount || 0), 0);

      const withdrawalsAll = allPartnerMovs
        .filter((m) => m.type === 'drawing')
        .reduce((s, m) => s + Number(m.amount || 0), 0);
      const withdrawalsPeriod = periodPartnerMovs
        .filter((m) => m.type === 'drawing')
        .reduce((s, m) => s + Number(m.amount || 0), 0);

      const totalCapital = Math.round((opening + capitalAddedAll) * 100) / 100;
      const estProfitShare = isActive
        ? Math.round(((periodNetProfit * pct) / 100) * 100) / 100
        : 0;
      const analyticalEquity = Math.round((totalCapital + estProfitShare - withdrawalsAll) * 100) / 100;
      const limit = pt.withdrawalLimit !== '' && pt.withdrawalLimit != null ? Number(pt.withdrawalLimit) : null;
      const remainingLimit = limit != null ? Math.round((limit - withdrawalsAll) * 100) / 100 : null;
      const limitPct = limit && limit > 0 ? Math.round((withdrawalsAll / limit) * 100) : null;
      const overLimit = limit != null && withdrawalsAll > limit;

      const depositAccounts = Array.from(
        new Set([
          ...(opening > 0 && pt.linkedAccount ? [pt.linkedAccount] : []),
          ...allPartnerMovs.filter((m) => m.type === 'capital_in' && m.account).map((m) => m.account),
        ])
      );

      return {
        ...pt,
        pct,
        isActive,
        opening,
        capitalAddedAll,
        capitalAddedPeriod,
        totalCapital,
        withdrawalsAll,
        withdrawalsPeriod,
        estProfitShare,
        analyticalEquity,
        limit,
        remainingLimit,
        limitPct,
        overLimit,
        depositAccounts,
      };
    });
  }, [partners, movements, periodNetProfit, dateFrom, dateTo]);

  const activePartners = partnerRows.filter((p) => p.isActive);
  const totalActivePct = activePartners.reduce((s, p) => s + p.pct, 0);
  const totalCapitalSum = partnerRows.reduce((s, p) => s + p.totalCapital, 0);
  const totalOpeningSum = partnerRows.reduce((s, p) => s + p.opening, 0);
  const totalCapitalPeriodSum = partnerRows.reduce((s, p) => s + p.capitalAddedPeriod, 0);
  const totalWithdrawalsSum = partnerRows.reduce((s, p) => s + p.withdrawalsAll, 0);
  const totalEstSharesSum = partnerRows.reduce((s, p) => s + p.estProfitShare, 0);
  const totalAnalyticalEquitySum = partnerRows.reduce((s, p) => s + p.analyticalEquity, 0);

  // --- Handlers ---
  const openAddPartner = () => {
    setEditingPartner(null);
    setShowExtraOpts(false);
    setShowNotesOpt(false);
    setPForm({
      name: '',
      ownershipPct: String(Math.max(0, Math.round((100 - totalActivePct) * 100) / 100)),
      joinedAt: todayStr,
      openingCapital: '0',
      linkedAccount: 'الصندوق الرئيسي',
      isActive: true,
      code: `PT-${String(partners.length + 1).padStart(3, '0')}`,
      phone: '',
      email: '',
      withdrawalLimit: '',
      notes: '',
    });
    setShowPartnerModal(true);
  };

  const openEditPartner = (pt) => {
    setEditingPartner(pt);
    setShowExtraOpts(Boolean(pt.code || pt.phone || pt.email || pt.withdrawalLimit));
    setShowNotesOpt(Boolean(pt.notes));
    setPForm({
      name: pt.name || '',
      ownershipPct: String(pt.ownershipPct ?? pt.share ?? 0),
      joinedAt: pt.joinedAt || todayStr,
      openingCapital: String(pt.openingCapital ?? 0),
      linkedAccount: pt.linkedAccount || 'الصندوق الرئيسي',
      isActive: pt.isActive !== false,
      code: pt.code || '',
      phone: pt.phone || '',
      email: pt.email || '',
      withdrawalLimit: pt.withdrawalLimit ?? '',
      notes: pt.notes || '',
    });
    setShowPartnerModal(true);
  };

  const handleSavePartner = async (e) => {
    e.preventDefault();
    if (!pForm.name.trim()) return;
    await saveAddonRecord('equity_partners', {
      id: editingPartner?.id || `pt-${Date.now()}`,
      name: pForm.name.trim(),
      ownershipPct: Number(pForm.ownershipPct || 0),
      share: Number(pForm.ownershipPct || 0),
      joinedAt: pForm.joinedAt,
      openingCapital: Number(pForm.openingCapital || 0),
      linkedAccount: pForm.linkedAccount,
      isActive: Boolean(pForm.isActive),
      code: pForm.code.trim(),
      phone: pForm.phone.trim(),
      email: pForm.email.trim(),
      withdrawalLimit: pForm.withdrawalLimit === '' ? '' : Number(pForm.withdrawalLimit),
      notes: pForm.notes.trim(),
    });
    setShowPartnerModal(false);
    showToast(editingPartner ? t('تم تحديث بيانات الشريك بنجاح', 'Partner updated') : t('تمت إضافة الشريك بنجاح', 'Partner added'));
  };

  const openMovementModal = (presetPartnerId = '', presetType = 'capital_in') => {
    setMForm({
      partnerId: presetPartnerId || partners[0]?.id || '',
      type: presetType,
      amount: '',
      date: todayStr,
      account: 'الصندوق الرئيسي',
      refNo: `EQ-${Date.now().toString().slice(-5)}`,
      notes: '',
    });
    setShowMovModal(true);
  };

  const handleSaveMovement = async (e) => {
    e.preventDefault();
    const pt = partnerRows.find((p) => p.id === mForm.partnerId);
    const amt = Number(mForm.amount || 0);
    if (!pt || amt <= 0) {
      showToast(t('يرجى اختيار الشريك وإدخال مبلغ صحيح', 'Select partner and valid amount'), 'info');
      return;
    }
    if (
      mForm.type === 'drawing' &&
      eqSettings.warnWithdrawalOverLimit &&
      pt.limit != null &&
      pt.withdrawalsAll + amt > pt.limit
    ) {
      showToast(
        t(`تنبيه: هذا السحب يتجاوز حد السحب الشخصي المحدد للشريك (${formatMoney(pt.limit)})`, 'Warning: exceeds partner withdrawal limit'),
        'info'
      );
    }
    await saveAddonRecord('equity_transactions', {
      id: `eqm-${Date.now()}`,
      partnerId: pt.id,
      partnerName: pt.name,
      type: mForm.type,
      amount: amt,
      date: mForm.date,
      account: mForm.account,
      refNo: mForm.refNo || `EQ-${Date.now().toString().slice(-5)}`,
      createdBy: user?.displayName || user?.email || 'admin',
      notes: mForm.notes || (mForm.type === 'capital_in' ? 'إضافة رأس مال' : 'مسحوبات شخصية'),
    });
    setShowMovModal(false);
    showToast(t('تم تسجيل الحركة بنجاح', 'Movement recorded'));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await saveAddonRecord('equity_settings', { id: 'default', config: eqSettings });
    showToast(t('تم حفظ إعدادات مركز الشركاء', 'Settings saved'));
  };

  const filteredMovements = useMemo(() => {
    return movements
      .filter((m) => {
        if (movPartnerId !== 'all' && m.partnerId !== movPartnerId) return false;
        if (movType !== 'all' && m.type !== movType) return false;
        if (movAccount !== 'all' && (m.account || '') !== movAccount) return false;
        if (!inRange(m.date)) return false;
        return true;
      })
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [movements, movPartnerId, movType, movAccount, dateFrom, dateTo]);

  const selectedStmtPartner = partnerRows.find((p) => p.id === stmtPartnerId) || null;
  const statementRows = useMemo(() => {
    if (!selectedStmtPartner) return [];
    const list = [];
    if (selectedStmtPartner.opening > 0) {
      list.push({
        id: 'opening',
        date: selectedStmtPartner.joinedAt || yearStart,
        type: 'capital_in',
        label: 'رأس المال الافتتاحي',
        account: selectedStmtPartner.linkedAccount || 'الصندوق الرئيسي',
        refNo: 'OPENING',
        amount: selectedStmtPartner.opening,
        notes: 'رصيد افتتاحي',
      });
    }
    movements
      .filter((m) => {
        if (m.partnerId !== selectedStmtPartner.id) return false;
        if (movType !== 'all' && m.type !== movType) return false;
        if (movAccount !== 'all' && (m.account || '') !== movAccount) return false;
        return inRange(m.date);
      })
      .forEach((m) =>
        list.push({
          ...m,
          label: m.type === 'drawing' ? 'مسحوبات شخصية' : 'إضافات رأس المال',
        })
      );
    return list.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  }, [selectedStmtPartner, movements, movType, movAccount, dateFrom, dateTo, yearStart]);

  const renderWarningBanner = () =>
    eqSettings.warnOwnershipNot100 && Math.abs(totalActivePct - 100) > 0.01 ? (
      <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>إجمالي النسب: {totalActivePct.toFixed(2)}%</span>
        </div>
        <span className="font-bold text-amber-800">
          تحذير: مجموع نسب الشراكة للنشطين ليس 100% (يمكنك المتابعة أثناء الإعداد).
        </span>
      </div>
    ) : null;

  return (
    <div className="space-y-4 pb-8">
      {/* Global Header & 7 Exact Cash Cloud Pill Tabs */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <PieChart className="w-5 h-5 text-indigo-600" />
              {t('مركز الشركاء', 'Equity Partners Center')}
            </h1>
            <p className="text-[11px] font-bold text-slate-400">{t('الشركاء وحقوق الملكية التحليلية', 'Partners & Analytical Equity')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {partners.length > 0 && (
              <button
                type="button"
                onClick={() => openMovementModal()}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" />
                {t('تسجيل إيداع / سحب', 'Record Capital / Drawing')}
              </button>
            )}
            <button
              type="button"
              onClick={openAddPartner}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t('إضافة شريك', 'Add Partner')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {[
            { id: 'dashboard', label: t('لوحة عامة', 'Dashboard'), icon: PieChart },
            { id: 'partners', label: t('الشركاء', 'Partners'), icon: Users },
            { id: 'reports', label: t('رأس المال والمسحوبات', 'Capital & Withdrawals'), icon: Wallet },
            { id: 'profits', label: t('الأرباح', 'Profits'), icon: TrendingUp },
            { id: 'statement', label: t('كشف الحساب', 'Statement'), icon: FileText },
            { id: 'equity', label: t('حقوق الملكية', 'Equity'), icon: Scale },
            { id: 'settings', label: t('الإعدادات', 'Settings'), icon: Settings },
          ].map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => {
                  setTab(tb.id);
                  setReportSub(null);
                  setEquitySub(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                  tab === tb.id ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tb.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          TAB 1: لوحة عامة (Exact 6 KPI Cards + Amber Warning + Blue Info Banner)
         ===================================================================== */}
      {tab === 'dashboard' && (
        <div className="space-y-4">
          {renderWarningBanner()}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: 'عدد الشركاء', val: partnerRows.length, sub: `النشطون: ${activePartners.length}`, icon: Users, bg: 'bg-blue-500' },
              { label: 'إجمالي رأس المال', val: formatMoney(totalCapitalSum), sub: `الافتتاحي: ${formatMoney(totalOpeningSum)}`, icon: Wallet, bg: 'bg-teal-600' },
              { label: 'إجمالي المسحوبات الشخصية', val: formatMoney(totalWithdrawalsSum), sub: 'إجمالي المسحوبات المسجلة', icon: ArrowUpRight, bg: 'bg-orange-500' },
              { label: 'صافي الربح الحالي', val: formatMoney(periodNetProfit), sub: 'السنة المالية الحالية (يمكن تغيير الفترة من تبويب الأرباح)', icon: TrendingUp, bg: 'bg-emerald-600' },
              { label: 'إجمالي الحصص التقديرية', val: formatMoney(totalEstSharesSum), sub: 'عرض تحليلي فقط — غير مرحّل', icon: PieChart, bg: 'bg-purple-600' },
              { label: 'حقوق الشريك التحليلية', val: formatMoney(totalAnalyticalEquitySum), sub: 'يشمل الحصة التقديرية من نتيجة الفترة', icon: Scale, bg: 'bg-indigo-600' },
            ].map((k, idx) => {
              const Icon = k.icon;
              return (
                <div key={idx} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-extrabold text-slate-500">{k.label}</div>
                    <div className="text-2xl font-black text-slate-900">{k.val}</div>
                    <div className="text-[11px] font-semibold text-slate-400">{k.sub}</div>
                  </div>
                  <span className={`w-11 h-11 rounded-2xl ${k.bg} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                    <Icon className="w-5 h-5" />
                  </span>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-3 text-xs font-bold text-sky-900 flex items-center gap-2">
            <Info className="w-4 h-4 text-sky-600 shrink-0" />
            <span>حصة الربح/الخسارة تقديرية للعرض فقط — لا ترحيل محاسبي ولا حركة حساب ولا تحديث رأس مال.</span>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: الشركاء (Exact 9 Columns + Export + Add Partner Modal)
         ===================================================================== */}
      {tab === 'partners' && (
        <div className="space-y-4">
          {renderWarningBanner()}

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <ExcelToolbar
                  compact
                  filename={`ELMGHRABI-Partners-${todayStr}.xlsx`}
                  headers={['اسم الشريك', 'نسبة الشراكة %', 'رأس المال', 'المسحوبات', 'حد السحب الشخصي', 'حصة الربح التقديرية', 'حقوق الشريك التحليلية', 'الحالة']}
                  rows={partnerRows.map((p) => [
                    p.name,
                    p.pct,
                    p.totalCapital,
                    p.withdrawalsAll,
                    p.limit ?? 'بدون حد',
                    p.estProfitShare,
                    p.analyticalEquity,
                    p.isActive ? 'نشط' : 'غير نشط',
                  ])}
                />
                <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /> {t('طباعة', 'Print')}
                </button>
              </div>
              <input
                value={partnerSearch}
                onChange={(e) => setPartnerSearch(e.target.value)}
                placeholder={t('بحث ...', 'Search...')}
                className="px-3 py-1.5 rounded-xl border border-slate-200 w-56 outline-none focus:border-emerald-500"
              />
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-3 text-start">اسم الشريك</th>
                    <th className="px-2.5 py-3 text-center">نسبة الشراكة %</th>
                    <th className="px-2.5 py-3 text-end">رأس المال</th>
                    <th className="px-2.5 py-3 text-end">المسحوبات</th>
                    <th className="px-2.5 py-3 text-center">حد السحب الشخصي</th>
                    <th className="px-2.5 py-3 text-end">حصة الربح التقديرية</th>
                    <th className="px-2.5 py-3 text-end">حقوق الشريك التحليلية</th>
                    <th className="px-2.5 py-3 text-center">الحالة</th>
                    <th className="px-2.5 py-3 text-center">خيار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {partnerRows
                    .filter((p) => !partnerSearch.trim() || `${p.name} ${p.code} ${p.phone}`.toLowerCase().includes(partnerSearch.trim().toLowerCase()))
                    .map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5">
                          <div className="font-black text-slate-900">{p.name}</div>
                          {p.code && <div className="text-[10px] font-mono text-slate-400">{p.code}</div>}
                        </td>
                        <td className="px-2.5 py-2.5 text-center font-black text-indigo-700">{p.pct.toFixed(2)}%</td>
                        <td className="px-2.5 py-2.5 text-end font-bold text-teal-700">{formatMoney(p.totalCapital)}</td>
                        <td className="px-2.5 py-2.5 text-end font-bold text-orange-600">{formatMoney(p.withdrawalsAll)}</td>
                        <td className="px-2.5 py-2.5 text-center">
                          {p.limit != null ? (
                            <span className={`font-bold ${p.overLimit ? 'text-rose-600' : 'text-slate-700'}`}>{formatMoney(p.limit)}</span>
                          ) : (
                            <span className="text-slate-400">بدون حد</span>
                          )}
                        </td>
                        <td className="px-2.5 py-2.5 text-end font-bold text-purple-700">{formatMoney(p.estProfitShare)}</td>
                        <td className="px-2.5 py-2.5 text-end font-black text-blue-700">{formatMoney(p.analyticalEquity)}</td>
                        <td className="px-2.5 py-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                            {p.isActive ? 'نشط' : 'غير نشط'}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5">
                          <div className="flex items-center justify-center gap-1">
                            <button type="button" onClick={() => openMovementModal(p.id, 'capital_in')} title="إيداع رأس مال" className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"><ArrowDownLeft className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => openMovementModal(p.id, 'drawing')} title="سحب شخصي" className="p-1.5 rounded-lg bg-orange-50 text-orange-700 hover:bg-orange-100 cursor-pointer"><ArrowUpRight className="w-3.5 h-3.5" /></button>
                            {isCompanyAdmin && (
                              <>
                                <button type="button" onClick={() => openEditPartner(p)} title="تعديل" className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                                <button type="button" onClick={() => removeAddonRecord('equity_partners', p.id)} title="حذف" className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  {partnerRows.length === 0 && (
                    <tr><td colSpan={9} className="p-8 text-center text-slate-400 font-bold">لا يوجد شركاء مسجلون بعد — اضغط (إضافة شريك) للبدء</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: رأس المال والمسحوبات (Exact 4-Card Gradient Launcher + 4 Sub-Pages)
         ===================================================================== */}
      {tab === 'reports' && !reportSub && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <div>
              <h2 className="font-black text-base text-slate-900">تقارير الشركاء</h2>
              <p className="text-xs text-slate-500 font-semibold">اختر تقريراً للفتح — البطاقات أزرار تنقّل قابلة للضغط.</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { id: 'summary', title: 'ملخص الشركاء', desc: 'نسب الشراكة ورأس المال والمسحوبات والحصة التقديرية وحقوق الشريك', grad: 'from-blue-600 to-blue-700' },
                { id: 'capital', title: 'رأس مال الشركاء', desc: 'رأس المال الافتتاحي والإضافات والحسابات المستقبلة للإيداعات', grad: 'from-emerald-600 to-emerald-700' },
                { id: 'withdrawals', title: 'مسحوبات الشركاء', desc: 'مسحوبات الفترة مقارنة بحد السحب الشخصي ونسبة الاستهلاك', grad: 'from-orange-500 to-amber-600' },
                { id: 'movements', title: 'حركة رأس المال والمسحوبات', desc: 'سجل تفصيلي بكل حركات الإيداع والسحب مع التصفية والطباعة', grad: 'from-teal-600 to-cyan-700' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setReportSub(c.id)}
                  className={`rounded-2xl p-5 bg-gradient-to-br ${c.grad} text-white text-start shadow-md hover:opacity-95 transition flex flex-col justify-between gap-4 cursor-pointer`}
                >
                  <div className="space-y-1.5">
                    <div className="font-black text-base">{c.title}</div>
                    <p className="text-[11px] text-white/85 leading-relaxed">{c.desc}</p>
                  </div>
                  <div className="flex items-center justify-end gap-1 text-xs font-extrabold">
                    <span>اضغط للفتح</span>
                    <ChevronLeft className="w-4 h-4" />
                  </div>
                </button>
              ))}
            </div>
            <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-2.5 text-xs font-bold text-sky-900">
              تقارير تحليلية داخل الموديول — تُحسب عند الطلب فقط بدون ترحيل محاسبي.
            </div>
          </div>
        </div>
      )}

      {/* TAB 3 SUB-PAGE 1: ملخص الشركاء (9 Columns) */}
      {tab === 'reports' && reportSub === 'summary' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="font-black text-base text-slate-900">ملخص الشركاء</h2>
            <button type="button" onClick={() => setReportSub(null)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer">
              <ArrowRight className="w-3.5 h-3.5" /> رجوع لتقارير الشركاء
            </button>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
            {showBranchFilter ? (
              <select value={effectiveBranchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold">
                {canViewAllBranches && <option value="all">كل الفروع</option>}
                {scopedBranchesList.map((b, i) => <option key={i} value={b}>{b}</option>)}
              </select>
            ) : (
              <span className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-700">
                الفرع: {effectiveBranchFilter}
              </span>
            )}
          </div>
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 font-extrabold text-blue-900">
            صافي نتيجة الفترة: {formatMoney(periodNetProfit)} ({dateFrom} — {dateTo}) · عرض تحليلي فقط — غير مرحّل
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-2.5 py-2.5 text-start">اسم الشريك</th>
                  <th className="px-2 py-2.5 text-center">نسبة الشراكة %</th>
                  <th className="px-2 py-2.5 text-end">رأس المال الافتتاحي</th>
                  <th className="px-2 py-2.5 text-end">إضافات الفترة</th>
                  <th className="px-2 py-2.5 text-end">رأس المال</th>
                  <th className="px-2 py-2.5 text-end">المسحوبات</th>
                  <th className="px-2 py-2.5 text-center">حد السحب</th>
                  <th className="px-2 py-2.5 text-end">حصة الربح التقديرية</th>
                  <th className="px-2.5 py-2.5 text-end">حقوق الشريك التحليلية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partnerRows.map((p) => (
                  <tr key={p.id}>
                    <td className="px-2.5 py-2 font-black">{p.name}</td>
                    <td className="px-2 py-2 text-center font-bold">{p.pct.toFixed(2)}%</td>
                    <td className="px-2 py-2 text-end">{formatMoney(p.opening)}</td>
                    <td className="px-2 py-2 text-end text-emerald-700">{formatMoney(p.capitalAddedPeriod)}</td>
                    <td className="px-2 py-2 text-end font-bold">{formatMoney(p.totalCapital)}</td>
                    <td className="px-2 py-2 text-end text-rose-600">{formatMoney(p.withdrawalsAll)}</td>
                    <td className="px-2 py-2 text-center">{p.limit != null ? formatMoney(p.limit) : 'بدون حد'}</td>
                    <td className="px-2 py-2 text-end text-purple-700 font-bold">{formatMoney(p.estProfitShare)}</td>
                    <td className="px-2.5 py-2 text-end font-black text-blue-700">{formatMoney(p.analyticalEquity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3 SUB-PAGE 2: رأس مال الشركاء (5 Columns) */}
      {tab === 'reports' && reportSub === 'capital' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="font-black text-base text-slate-900">رأس مال الشركاء</h2>
            <button type="button" onClick={() => setReportSub(null)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer">
              <ArrowRight className="w-3.5 h-3.5" /> رجوع
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-2.5 text-start">اسم الشريك</th>
                  <th className="px-3 py-2.5 text-end">رأس المال الافتتاحي</th>
                  <th className="px-3 py-2.5 text-end">إضافات رأس المال خلال الفترة</th>
                  <th className="px-3 py-2.5 text-end">إجمالي رأس المال الحالي</th>
                  <th className="px-3 py-2.5 text-start">الحسابات التي استقبلت الإيداعات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partnerRows.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2.5 font-black">{p.name}</td>
                    <td className="px-3 py-2.5 text-end">{formatMoney(p.opening)}</td>
                    <td className="px-3 py-2.5 text-end text-emerald-700 font-bold">{formatMoney(p.capitalAddedPeriod)}</td>
                    <td className="px-3 py-2.5 text-end font-black text-blue-700">{formatMoney(p.totalCapital)}</td>
                    <td className="px-3 py-2.5 text-slate-600">{p.depositAccounts.join('، ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3 SUB-PAGE 3: مسحوبات الشركاء (7 Columns) */}
      {tab === 'reports' && reportSub === 'withdrawals' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="font-black text-base text-slate-900">مسحوبات الشركاء</h2>
            <button type="button" onClick={() => setReportSub(null)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer">
              <ArrowRight className="w-3.5 h-3.5" /> رجوع
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-2.5 text-start">اسم الشريك</th>
                  <th className="px-3 py-2.5 text-end">مسحوبات الفترة</th>
                  <th className="px-3 py-2.5 text-end">إجمالي المسحوبات</th>
                  <th className="px-3 py-2.5 text-end">حد السحب الشخصي</th>
                  <th className="px-3 py-2.5 text-end">المتبقي من الحد</th>
                  <th className="px-3 py-2.5 text-center">%</th>
                  <th className="px-3 py-2.5 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partnerRows.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2.5 font-black">{p.name}</td>
                    <td className="px-3 py-2.5 text-end text-orange-600 font-bold">{formatMoney(p.withdrawalsPeriod)}</td>
                    <td className="px-3 py-2.5 text-end font-black text-rose-600">{formatMoney(p.withdrawalsAll)}</td>
                    <td className="px-3 py-2.5 text-end">{p.limit != null ? formatMoney(p.limit) : 'بدون حد'}</td>
                    <td className="px-3 py-2.5 text-end">{p.remainingLimit != null ? formatMoney(p.remainingLimit) : '—'}</td>
                    <td className="px-3 py-2.5 text-center font-bold">{p.limitPct != null ? `${p.limitPct}%` : '—'}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${p.overLimit ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {p.overLimit ? 'تجاوز الحد !' : 'ضمن الحد'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3 SUB-PAGE 4: حركة رأس المال والمسحوبات (9 Columns) */}
      {tab === 'reports' && reportSub === 'movements' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="font-black text-base text-slate-900">حركة رأس المال والمسحوبات</h2>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => openMovementModal()} className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">
                + تسجيل حركة
              </button>
              <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-xl bg-slate-100 font-bold inline-flex items-center gap-1 cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> طباعة
              </button>
              <button type="button" onClick={() => setReportSub(null)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer">
                <ArrowRight className="w-3.5 h-3.5" /> رجوع
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <select value={movPartnerId} onChange={(e) => setMovPartnerId(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">
              <option value="all">الشريك: الكل</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={movType} onChange={(e) => setMovType(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">
              <option value="all">نوع الحركة: الكل</option>
              <option value="capital_in">إضافات رأس المال</option>
              <option value="drawing">مسحوبات شخصية</option>
            </select>
            <select value={movAccount} onChange={(e) => setMovAccount(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">
              <option value="all">الحساب: الكل</option>
              {ACCOUNTS_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono" />
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono" />
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-2.5 py-2.5 text-start">تاريخ</th>
                  <th className="px-2.5 py-2.5 text-start">اسم الشريك</th>
                  <th className="px-2.5 py-2.5 text-center">نوع الحركة</th>
                  <th className="px-2.5 py-2.5 text-end">المبلغ المدفوع</th>
                  <th className="px-2.5 py-2.5 text-start">حساب</th>
                  <th className="px-2.5 py-2.5 text-center">المرجع</th>
                  <th className="px-2.5 py-2.5 text-center">أنشئ بواسطة</th>
                  <th className="px-2.5 py-2.5 text-start">ملاحظات</th>
                  <th className="px-2 py-2.5 text-center">خيار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMovements.length === 0 ? (
                  <tr><td colSpan={9} className="p-6 text-center text-slate-400 font-bold">لا توجد حركات مسجلة في هذه الفترة</td></tr>
                ) : (
                  filteredMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="px-2.5 py-2 font-mono text-slate-500">{m.date}</td>
                      <td className="px-2.5 py-2 font-extrabold">{m.partnerName}</td>
                      <td className="px-2.5 py-2 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${m.type === 'drawing' ? 'bg-orange-100 text-orange-800' : 'bg-emerald-100 text-emerald-700'}`}>
                          {m.type === 'drawing' ? 'مسحوبات شخصية' : 'إضافات رأس المال'}
                        </span>
                      </td>
                      <td className={`px-2.5 py-2 text-end font-black ${m.type === 'drawing' ? 'text-rose-600' : 'text-emerald-700'}`}>{formatMoney(m.amount)}</td>
                      <td className="px-2.5 py-2">{m.account || 'الصندوق الرئيسي'}</td>
                      <td className="px-2.5 py-2 text-center font-mono text-slate-500">{m.refNo || '—'}</td>
                      <td className="px-2.5 py-2 text-center">{m.createdBy || 'admin'}</td>
                      <td className="px-2.5 py-2 text-slate-500">{m.notes || '—'}</td>
                      <td className="px-2 py-2 text-center">
                        {isCompanyAdmin && (
                          <button type="button" onClick={() => removeAddonRecord('equity_transactions', m.id)} className="text-rose-500 p-1 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: الأرباح (4 KPI Cards + 6-Column Analytical Distribution Table)
         ===================================================================== */}
      {tab === 'profits' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-3 font-bold text-sky-900">
            حصة الربح/الخسارة تقديرية للعرض فقط — لا ترحيل محاسبي ولا حركة حساب ولا تحديث رأس مال.
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-end gap-3">
            <div>
              <label className="block font-bold text-slate-500 mb-1">من تاريخ</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 font-mono" />
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">إلى تاريخ</label>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 font-mono" />
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">عنوان المشروع / الفرع</label>
              {showBranchFilter ? (
                <select value={effectiveBranchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 font-bold">
                  {canViewAllBranches && <option value="all">كل الفروع</option>}
                  {scopedBranchesList.map((b, i) => <option key={i} value={b}>{b}</option>)}
                </select>
              ) : (
                <div className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700">
                  {effectiveBranchFilter}
                </div>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="font-bold text-slate-500">صافي الأرباح</div>
              <div className="text-xl font-black text-emerald-700 mt-1">{formatMoney(allTimeNetProfit)}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">صافي الربح من الميزانية — كل العمليات بلا قيد فترة</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="font-bold text-slate-500">صافي نتيجة الفترة</div>
              <div className="text-xl font-black text-blue-700 mt-1">{formatMoney(periodNetProfit)}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">صافي الربح من قائمة الدخل ({dateFrom} — {dateTo})</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="font-bold text-slate-500">إجمالي الحصص التقديرية</div>
              <div className="text-xl font-black text-purple-700 mt-1">{formatMoney(totalEstSharesSum)}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">عرض تحليلي فقط — غير مرحّل</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="font-bold text-slate-500">عدد الشركاء (نشط)</div>
              <div className="text-xl font-black text-slate-900 mt-1">{activePartners.length}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900">توزيع الحصص التقديرية</h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-3 py-2.5 text-start">اسم الشريك</th>
                    <th className="px-3 py-2.5 text-center">نسبة الشراكة %</th>
                    <th className="px-3 py-2.5 text-center">النوع</th>
                    <th className="px-3 py-2.5 text-end">المبلغ التقديري</th>
                    <th className="px-3 py-2.5 text-end">مسحوبات الشريك</th>
                    <th className="px-3 py-2.5 text-end">الفرق</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activePartners.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-400 font-bold">لا يوجد شركاء نشطون</td></tr>
                  ) : (
                    activePartners.map((p) => {
                      const diff = Math.round((p.estProfitShare - p.withdrawalsPeriod) * 100) / 100;
                      return (
                        <tr key={p.id}>
                          <td className="px-3 py-2.5 font-black">{p.name}</td>
                          <td className="px-3 py-2.5 text-center font-bold">{p.pct.toFixed(2)}%</td>
                          <td className="px-3 py-2.5 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${p.estProfitShare >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                              {p.estProfitShare >= 0 ? 'ربح' : 'خسارة'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(p.estProfitShare)}</td>
                          <td className="px-3 py-2.5 text-end text-rose-600 font-bold">{formatMoney(p.withdrawalsPeriod)}</td>
                          <td className={`px-3 py-2.5 text-end font-black ${diff >= 0 ? 'text-blue-700' : 'text-rose-700'}`}>{formatMoney(diff)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-400">
              صافي الأرباح: نفس رقم صافي الربح في الميزانية. صافي نتيجة الفترة وإجمالي الحصص وجدول التوزيع: نفس صافي الربح في قائمة الدخل (حسب الفلاتر) — بدون مجمل الربح.
            </p>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: كشف الحساب (Exact Partner Filter -> Statement)
         ===================================================================== */}
      {tab === 'statement' && (
        <div className="space-y-4 text-xs">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900">الفلاتر</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">اسم الشريك:*</label>
                <select value={stmtPartnerId} onChange={(e) => setStmtPartnerId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="">يرجى الاختيار</option>
                  {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">من تاريخ</label>
                <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">إلى تاريخ</label>
                <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">نوع الحركة</label>
                <select value={movType} onChange={(e) => setMovType(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">الكل</option>
                  <option value="capital_in">إضافات رأس المال</option>
                  <option value="drawing">مسحوبات شخصية</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">حساب</label>
                <select value={movAccount} onChange={(e) => setMovAccount(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">الكل</option>
                  {ACCOUNTS_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
            </div>
          </div>

          {!selectedStmtPartner ? (
            <div className="bg-white rounded-2xl p-10 border border-slate-200/80 text-center text-slate-500 font-extrabold">
              اختر شريكًا لعرض كشف الحساب التحليلي.
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div className="grid sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-teal-50 border border-teal-200"><div className="text-teal-700 font-bold">إجمالي رأس المال</div><div className="text-base font-black text-teal-900">{formatMoney(selectedStmtPartner.totalCapital)}</div></div>
                <div className="p-3 rounded-xl bg-orange-50 border border-orange-200"><div className="text-orange-700 font-bold">المسحوبات</div><div className="text-base font-black text-orange-900">{formatMoney(selectedStmtPartner.withdrawalsAll)}</div></div>
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200"><div className="text-purple-700 font-bold">حصة الربح التقديرية</div><div className="text-base font-black text-purple-900">{formatMoney(selectedStmtPartner.estProfitShare)}</div></div>
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200"><div className="text-indigo-700 font-bold">حقوق الشريك التحليلية</div><div className="text-base font-black text-indigo-900">{formatMoney(selectedStmtPartner.analyticalEquity)}</div></div>
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="px-3 py-2.5 text-start">التاريخ</th>
                      <th className="px-3 py-2.5 text-start">البيان</th>
                      <th className="px-3 py-2.5 text-start">الحساب</th>
                      <th className="px-3 py-2.5 text-center">المرجع</th>
                      <th className="px-3 py-2.5 text-end">له (+)</th>
                      <th className="px-3 py-2.5 text-end">عليه (-)</th>
                      <th className="px-3 py-2.5 text-start">ملاحظات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {statementRows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono">{r.date}</td>
                        <td className="px-3 py-2 font-extrabold">{r.label}</td>
                        <td className="px-3 py-2">{r.account}</td>
                        <td className="px-3 py-2 text-center font-mono text-slate-500">{r.refNo}</td>
                        <td className="px-3 py-2 text-end font-black text-emerald-700">{r.type !== 'drawing' ? formatMoney(r.amount) : '—'}</td>
                        <td className="px-3 py-2 text-end font-black text-rose-600">{r.type === 'drawing' ? formatMoney(r.amount) : '—'}</td>
                        <td className="px-3 py-2 text-slate-500">{r.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 6: حقوق الملكية (Exact 2-Card Launcher + 2 Sub-Pages)
         ===================================================================== */}
      {tab === 'equity' && !equitySub && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div>
            <h2 className="font-black text-base text-slate-900">حقوق الملكية</h2>
            <p className="text-xs text-slate-500 font-semibold">اختر تقريراً للفتح — البطاقات أزرار تنقّل قابلة للضغط.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <button type="button" onClick={() => setEquitySub('statement')} className="rounded-2xl p-6 bg-gradient-to-br from-indigo-600 to-blue-700 text-white text-start shadow-md hover:opacity-95 transition flex flex-col justify-between gap-4 cursor-pointer">
              <div>
                <div className="font-black text-lg">قائمة حقوق الملكية التحليلية</div>
                <p className="text-xs text-white/85 mt-1">عرض إجمالي لحقوق الملكية: أول الفترة + الإضافات + حصة الربح التقديرية − المسحوبات = آخر الفترة.</p>
              </div>
              <div className="flex justify-end items-center gap-1 text-xs font-extrabold">اضغط للفتح <ChevronLeft className="w-4 h-4" /></div>
            </button>
            <button type="button" onClick={() => setEquitySub('changes')} className="rounded-2xl p-6 bg-gradient-to-br from-purple-600 to-indigo-700 text-white text-start shadow-md hover:opacity-95 transition flex flex-col justify-between gap-4 cursor-pointer">
              <div>
                <div className="font-black text-lg">التغيرات في حقوق الملكية</div>
                <p className="text-xs text-white/85 mt-1">تفصيل التغيرات في حقوق الملكية للإجمالي ولكل شريك على حدة خلال الفترة.</p>
              </div>
              <div className="flex justify-end items-center gap-1 text-xs font-extrabold">اضغط للفتح <ChevronLeft className="w-4 h-4" /></div>
            </button>
          </div>
          <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-2.5 text-xs font-bold text-sky-900">
            حقوق ملكية تحليلية فقط — ليست حقوق ملكية محاسبية نهائية، ولا يوجد ترحيل أرباح.
          </div>
        </div>
      )}

      {tab === 'equity' && equitySub === 'statement' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="font-black text-base text-slate-900">قائمة حقوق الملكية التحليلية</h2>
            <button type="button" onClick={() => setEquitySub(null)} className="px-3 py-1.5 rounded-xl bg-slate-100 font-bold inline-flex items-center gap-1 cursor-pointer">
              <ArrowRight className="w-3.5 h-3.5" /> رجوع
            </button>
          </div>
          <div className="font-extrabold text-blue-700">صافي نتيجة الفترة: {formatMoney(periodNetProfit)}</div>
          <table className="w-full border border-slate-200 rounded-xl overflow-hidden">
            <thead className="bg-slate-100 text-slate-700">
              <tr><th className="px-4 py-3 text-start">البيان</th><th className="px-4 py-3 text-end">الإجمالي</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="px-4 py-3 font-bold">رأس المال أول الفترة</td><td className="px-4 py-3 text-end font-bold">{formatMoney(totalOpeningSum)}</td></tr>
              <tr><td className="px-4 py-3 font-bold">إضافات رأس المال خلال الفترة</td><td className="px-4 py-3 text-end font-bold text-emerald-700">{formatMoney(totalCapitalPeriodSum)}</td></tr>
              <tr><td className="px-4 py-3 font-bold">حصة الربح التقديرية (غير مرحّلة)</td><td className="px-4 py-3 text-end font-bold text-purple-700">{formatMoney(totalEstSharesSum)}</td></tr>
              <tr><td className="px-4 py-3 font-bold">المسحوبات الشخصية</td><td className="px-4 py-3 text-end font-bold text-rose-600">({formatMoney(totalWithdrawalsSum)})</td></tr>
              <tr className="bg-indigo-50/70 font-black text-sm"><td className="px-4 py-3 text-indigo-950">حقوق الملكية التحليلية آخر الفترة</td><td className="px-4 py-3 text-end text-indigo-700">{formatMoney(totalAnalyticalEquitySum)}</td></tr>
            </tbody>
          </table>
        </div>
      )}

      {tab === 'equity' && equitySub === 'changes' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="font-black text-base text-slate-900">التغيرات في حقوق الملكية</h2>
            <button type="button" onClick={() => setEquitySub(null)} className="px-3 py-1.5 rounded-xl bg-slate-100 font-bold inline-flex items-center gap-1 cursor-pointer">
              <ArrowRight className="w-3.5 h-3.5" /> رجوع
            </button>
          </div>
          <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-2.5 font-extrabold text-indigo-900">
            أول المدة + إضافات رأس المال + حصة الربح/الخسارة التقديرية − المسحوبات الشخصية = آخر المدة
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-2.5 text-start">اسم الشريك</th>
                  <th className="px-3 py-2.5 text-end">حقوق الملكية أول الفترة</th>
                  <th className="px-3 py-2.5 text-end">إضافات رأس المال</th>
                  <th className="px-3 py-2.5 text-end">حصة الربح التقديرية</th>
                  <th className="px-3 py-2.5 text-end">المسحوبات الشخصية</th>
                  <th className="px-3 py-2.5 text-end">حقوق الملكية آخر الفترة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partnerRows.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2.5 font-black">{p.name}</td>
                    <td className="px-3 py-2.5 text-end">{formatMoney(p.opening)}</td>
                    <td className="px-3 py-2.5 text-end text-emerald-700">{formatMoney(p.capitalAddedPeriod)}</td>
                    <td className="px-3 py-2.5 text-end text-purple-700">{formatMoney(p.estProfitShare)}</td>
                    <td className="px-3 py-2.5 text-end text-rose-600">({formatMoney(p.withdrawalsAll)})</td>
                    <td className="px-3 py-2.5 text-end font-black text-indigo-700">{formatMoney(p.analyticalEquity)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 font-black border-t-2 border-slate-200">
                <tr>
                  <td className="px-3 py-3">الإجمالي</td>
                  <td className="px-3 py-3 text-end">{formatMoney(totalOpeningSum)}</td>
                  <td className="px-3 py-3 text-end text-emerald-700">{formatMoney(totalCapitalPeriodSum)}</td>
                  <td className="px-3 py-3 text-end text-purple-700">{formatMoney(totalEstSharesSum)}</td>
                  <td className="px-3 py-3 text-end text-rose-600">({formatMoney(totalWithdrawalsSum)})</td>
                  <td className="px-3 py-3 text-end text-indigo-700">{formatMoney(totalAnalyticalEquitySum)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 7: الإعدادات (Exact Cash Cloud 2 Checkboxes + Internal Notes)
         ===================================================================== */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs max-w-2xl">
          <div>
            <h2 className="font-black text-base text-slate-900">إعدادات مركز الشركاء</h2>
            <p className="text-[11px] text-slate-400 font-bold">إعدادات خفيفة فقط. لا حساب أرباح ولا حركات من هذه الصفحة.</p>
          </div>
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 font-extrabold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={eqSettings.warnOwnershipNot100} onChange={(e) => setEqSettings((p) => ({ ...p, warnOwnershipNot100: e.target.checked }))} className="w-4 h-4 accent-emerald-600" />
            <span>تنبيه عند مجموع نسب الشراكة ≠ 100%</span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 font-extrabold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={eqSettings.warnWithdrawalOverLimit} onChange={(e) => setEqSettings((p) => ({ ...p, warnWithdrawalOverLimit: e.target.checked }))} className="w-4 h-4 accent-emerald-600" />
            <span>تنبيه عند تجاوز حد السحب الشخصي</span>
          </label>
          <div>
            <label className="block font-extrabold text-slate-700 mb-1.5">ملاحظات داخلية</label>
            <textarea rows={3} value={eqSettings.notes} onChange={(e) => setEqSettings((p) => ({ ...p, notes: e.target.value }))} className="w-full p-3 rounded-xl border border-slate-200" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer">حفظ</button>
            <button type="button" onClick={() => setTab('dashboard')} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">إلغاء</button>
          </div>
        </form>
      )}

      {/* =====================================================================
          EXACT CASH CLOUD MODAL: إضافة شريك
         ===================================================================== */}
      {showPartnerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSavePartner} className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900">{editingPartner ? 'تعديل بيانات الشريك' : 'إضافة شريك'}</h3>
              <button type="button" onClick={() => setShowPartnerModal(false)} className="text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">اسم الشريك:*</label>
                <input required value={pForm.name} onChange={(e) => setPForm((p) => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">نسبة الشراكة %:*</label>
                <input required type="number" min="0" max="100" step="any" value={pForm.ownershipPct} onChange={(e) => setPForm((p) => ({ ...p, ownershipPct: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-indigo-700" />
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">تاريخ الانضمام</label>
                <input type="date" value={pForm.joinedAt} onChange={(e) => setPForm((p) => ({ ...p, joinedAt: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 items-start">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">رأس المال الافتتاحي</label>
                <input type="number" min="0" step="any" value={pForm.openingCapital} onChange={(e) => setPForm((p) => ({ ...p, openingCapital: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-teal-700" />
                <p className="text-[10px] text-slate-400 mt-1">عند إدخال مبلغ واختيار الحساب يُسجّل في دفتر أستاذ الحساب كإيداع رأس مالي.</p>
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">الحساب المرتبط بالمبلغ:*</label>
                <select value={pForm.linkedAccount} onChange={(e) => setPForm((p) => ({ ...p, linkedAccount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {ACCOUNTS_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">الحساب الذي يُضاف إليه المبلغ في دفتر الأستاذ.</p>
              </div>
              <div className="pt-6">
                <label className="flex items-center gap-2 font-extrabold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={pForm.isActive} onChange={(e) => setPForm((p) => ({ ...p, isActive: e.target.checked }))} className="w-4 h-4 accent-emerald-600" />
                  <span>نشط</span>
                </label>
              </div>
            </div>

            {/* Collapsible 1: خيارات إضافية */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <button type="button" onClick={() => setShowExtraOpts((v) => !v)} className="w-full px-4 py-2.5 bg-slate-50 flex items-center justify-between font-extrabold text-slate-700 cursor-pointer">
                <span>خيارات إضافية</span>
                {showExtraOpts ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showExtraOpts && (
                <div className="p-3.5 grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 bg-white">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">الكود</label>
                    <input value={pForm.code} onChange={(e) => setPForm((p) => ({ ...p, code: e.target.value }))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">الهاتف</label>
                    <input value={pForm.phone} onChange={(e) => setPForm((p) => ({ ...p, phone: e.target.value }))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">البريد</label>
                    <input type="email" value={pForm.email} onChange={(e) => setPForm((p) => ({ ...p, email: e.target.value }))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">حد السحب الشخصي</label>
                    <input type="number" min="0" step="any" value={pForm.withdrawalLimit} onChange={(e) => setPForm((p) => ({ ...p, withdrawalLimit: e.target.value }))} placeholder="بدون حد" className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold" />
                  </div>
                </div>
              )}
            </div>

            {/* Collapsible 2: ملاحظات */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <button type="button" onClick={() => setShowNotesOpt((v) => !v)} className="w-full px-4 py-2.5 bg-slate-50 flex items-center justify-between font-extrabold text-slate-700 cursor-pointer">
                <span>ملاحظات</span>
                {showNotesOpt ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showNotesOpt && (
                <div className="p-3 bg-white">
                  <textarea rows={2} value={pForm.notes} onChange={(e) => setPForm((p) => ({ ...p, notes: e.target.value }))} className="w-full p-2.5 rounded-lg border border-slate-200" />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShowPartnerModal(false)} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer">حفظ</button>
            </div>
          </form>
        </div>
      )}

      {/* RECORD CAPITAL / DRAWING MOVEMENT MODAL */}
      {showMovModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveMovement} className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900">تسجيل حركة رأس مال / مسحوبات</h3>
              <button type="button" onClick={() => setShowMovModal(false)} className="text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setMForm((p) => ({ ...p, type: 'capital_in' }))} className={`py-2 rounded-xl font-extrabold border cursor-pointer ${mForm.type === 'capital_in' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                + إضافات رأس المال
              </button>
              <button type="button" onClick={() => setMForm((p) => ({ ...p, type: 'drawing' }))} className={`py-2 rounded-xl font-extrabold border cursor-pointer ${mForm.type === 'drawing' ? 'bg-orange-600 text-white border-orange-600' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                − مسحوبات شخصية
              </button>
            </div>
            <select required value={mForm.partnerId} onChange={(e) => setMForm((p) => ({ ...p, partnerId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
              <option value="">— اختر الشريك —</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2.5">
              <input required type="number" min="1" step="any" value={mForm.amount} onChange={(e) => setMForm((p) => ({ ...p, amount: e.target.value }))} placeholder="المبلغ *" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
              <input type="date" value={mForm.date} onChange={(e) => setMForm((p) => ({ ...p, date: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-mono" />
            </div>
            <select value={mForm.account} onChange={(e) => setMForm((p) => ({ ...p, account: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
              {ACCOUNTS_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <input value={mForm.notes} onChange={(e) => setMForm((p) => ({ ...p, notes: e.target.value }))} placeholder="ملاحظات..." className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowMovModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">حفظ</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
