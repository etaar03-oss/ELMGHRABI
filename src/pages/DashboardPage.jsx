import React, { useState, useMemo } from 'react';
import {
  ShoppingCart,
  Receipt,
  FileWarning,
  ArrowLeftRight,
  ArrowDownCircle,
  AlertTriangle,
  RotateCcw,
  Banknote,
  Calendar,
  ChevronDown,
  Info,
  Store,
  TrendingUp,
  TrendingDown,
  Wallet,
  Truck,
  Package,
  ClipboardList,
  CheckCircle2,
  Printer,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { QuickLinksStrip } from '../components/QuickLinksStrip';
import { hasMultiBranchEntitlement } from '../utils/branchAccess';

// Lightweight Interactive SVG Line Chart (Highcharts-style with circular point markers, gridlines & tooltips)
function HighchartsStyleLineChart({ data, yLabel, branchLabel, formatMoney }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const width = 560;
  const height = 210;
  const pad = { top: 20, right: 20, bottom: 42, left: 54 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(100, ...data.map((d) => Number(d.value || 0)));
  const niceMax = Math.ceil(maxVal / 100) * 100;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(niceMax * f));

  const points = data.map((d, i) => {
    const x = pad.left + (data.length <= 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const y = pad.top + plotH - (Number(d.value || 0) / niceMax) * plotH;
    return { ...d, x, y };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const labelStep = data.length > 14 ? Math.ceil(data.length / 8) : 1;

  return (
    <div className="relative w-full" dir="ltr">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 overflow-visible">
        {/* Horizontal Gridlines & Y-Axis Labels */}
        {yTicks.map((tk, idx) => {
          const y = pad.top + plotH - (tk / niceMax) * plotH;
          return (
            <g key={idx}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
                {tk.toLocaleString()}
              </text>
            </g>
          );
        })}

        {/* Y-Axis Title */}
        <text
          x={12}
          y={pad.top + plotH / 2}
          transform={`rotate(-90 12 ${pad.top + plotH / 2})`}
          textAnchor="middle"
          className="fill-slate-400 text-[9px] font-bold"
        >
          {yLabel}
        </text>

        {/* Line Path */}
        {points.length > 1 && (
          <polyline fill="none" stroke="#38bdf8" strokeWidth="2.2" points={polyline} />
        )}

        {/* Circular Point Markers & X-Axis Labels */}
        {points.map((pt, i) => (
          <g
            key={i}
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIdx === i ? 5 : 3.2}
              fill={hoveredIdx === i ? '#1868db' : '#38bdf8'}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            {i % labelStep === 0 && (
              <text
                x={pt.x}
                y={height - 12}
                textAnchor="middle"
                className="fill-slate-400 text-[8.5px] font-mono"
              >
                {pt.shortLabel}
              </text>
            )}
          </g>
        ))}

        {/* Hover Tooltip */}
        {hoveredIdx !== null && points[hoveredIdx] && (
          <g>
            <rect
              x={Math.min(width - 135, Math.max(pad.left, points[hoveredIdx].x - 60))}
              y={Math.max(4, points[hoveredIdx].y - 38)}
              width="126"
              height="30"
              rx="6"
              fill="#0f172a"
              opacity="0.92"
            />
            <text
              x={Math.min(width - 135, Math.max(pad.left, points[hoveredIdx].x - 60)) + 63}
              y={Math.max(4, points[hoveredIdx].y - 38) + 12}
              textAnchor="middle"
              className="fill-slate-300 text-[8.5px] font-mono"
            >
              {points[hoveredIdx].fullLabel}
            </text>
            <text
              x={Math.min(width - 135, Math.max(pad.left, points[hoveredIdx].x - 60)) + 63}
              y={Math.max(4, points[hoveredIdx].y - 38) + 24}
              textAnchor="middle"
              className="fill-emerald-400 text-[9.5px] font-black"
            >
              {formatMoney(points[hoveredIdx].value)}
            </text>
          </g>
        )}
      </svg>

      {/* Branch Legend */}
      <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-slate-600 mt-1" dir="rtl">
        <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
        <span>{branchLabel}</span>
      </div>
    </div>
  );
}

const DATE_PRESETS = [
  { id: 'today', label: 'اليوم' },
  { id: 'yesterday', label: 'الأمس' },
  { id: '7d', label: 'اخر 7 ايام' },
  { id: '30d', label: 'آخر 30 يومًا' },
  { id: 'this_month', label: 'هذا الشهر' },
  { id: 'last_month', label: 'الشهر الماضي' },
  { id: 'same_month_last_year', label: 'هذا الشهر من العام الماضي' },
  { id: 'this_year', label: 'هذه السنة' },
  { id: 'last_year', label: 'العام الماضي' },
  { id: 'current_fy', label: 'السنة المالية الحالية' },
  { id: 'last_fy', label: 'السنة المالية الماضية' },
  { id: 'custom', label: 'نطاق مخصص' },
];

const ARABIC_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
const SHORT_EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function DashboardPage({ onSelectTab }) {
  const {
    products,
    invoices,
    purchases,
    expenses,
    addonData,
    staffMembers,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    settings,
    plans,
    saveInvoice,
    updateInvoiceStatus,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const todayIso = new Date().toISOString().slice(0, 10);
  const [datePreset, setDatePreset] = useState('current_fy');
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState(`${new Date().getFullYear()}-01-01`);
  const [customTo, setCustomTo] = useState(todayIso);
  const [branchFilter, setBranchFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [duesBranchFilter, setDuesBranchFilter] = useState('all');
  const [ordersSearch, setOrdersSearch] = useState('');
  const [shipSearch, setShipSearch] = useState('');

  const allBranchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    return Array.from(s);
  }, [settings.branchName, addonData.branches]);

  const hasMultiBranchInPlan = hasMultiBranchEntitlement({ settings, plans, isSuperAdmin });

  // Staff cannot access "All Branches" unless plan allows multi-branch AND Admin explicitly granted dashboard.all_branches permission
  const canViewAllBranches = Boolean(
    hasMultiBranchInPlan &&
      (isSuperAdmin ||
        isCompanyAdmin ||
        (user?.accessAllBranches !== false && hasPermission('dashboard.all_branches')))
  );

  const branchesList = useMemo(() => {
    if (!hasMultiBranchInPlan) {
      return [user?.branch || settings.branchName || allBranchesList[0] || 'الفرع الرئيسي'];
    }
    if (canViewAllBranches) return allBranchesList;
    if (user?.accessAllBranches === false && Array.isArray(user?.allowedBranches) && user.allowedBranches.length > 0) {
      return user.allowedBranches;
    }
    if (user?.branch) return [user.branch];
    return [allBranchesList[0] || settings.branchName || 'الفرع الرئيسي'];
  }, [hasMultiBranchInPlan, canViewAllBranches, allBranchesList, user?.accessAllBranches, user?.allowedBranches, user?.branch, settings.branchName]);

  const effectiveBranchFilter = canViewAllBranches
    ? branchFilter
    : branchesList.includes(branchFilter)
    ? branchFilter
    : branchesList[0];

  const effectiveDuesBranchFilter = canViewAllBranches
    ? duesBranchFilter
    : branchesList.includes(duesBranchFilter)
    ? duesBranchFilter
    : branchesList[0];

  const showManagerFilters = Boolean(
    isSuperAdmin || isCompanyAdmin || hasPermission('report.register') || hasPermission('user.view')
  );

  const allShifts = addonData?.pos_shifts || [];
  const selectedShiftObj = useMemo(
    () => (shiftFilter === 'all' ? null : allShifts.find((sh) => sh.id === shiftFilter) || null),
    [shiftFilter, allShifts]
  );

  const employeeOptions = useMemo(() => {
    const opts = [];
    const seen = new Set();
    const addOpt = (key, label, uid = '', username = '') => {
      const cleanLabel = String(label || '').trim();
      if (!cleanLabel) return;
      const dedupKey = uid || cleanLabel.toLowerCase();
      if (seen.has(dedupKey)) return;
      seen.add(dedupKey);
      opts.push({
        key: key || dedupKey,
        label: cleanLabel,
        uid,
        username: String(username || '').trim().toLowerCase(),
        nameNorm: cleanLabel.toLowerCase(),
      });
    };

    addOpt(
      user?.uid || 'owner',
      settings.ownerName || 'مدير المنشأة',
      settings.ownerUid || '',
      'owner'
    );
    (staffMembers || []).forEach((st) =>
      addOpt(st.id || st.uid, st.name || st.username, st.uid || st.id, st.username)
    );
    (addonData?.hr_employees || []).forEach((hr) =>
      addOpt(`hr:${hr.name}`, hr.name, '', hr.name)
    );
    (invoices || []).forEach((inv) => {
      if (inv.cashierName) addOpt(inv.cashierUid || inv.cashierName, inv.cashierName, inv.cashierUid || '', '');
    });
    return opts;
  }, [staffMembers, addonData?.hr_employees, invoices, settings.ownerName, settings.ownerUid, user?.uid]);

  const selectedEmployeeObj = useMemo(
    () => (employeeFilter === 'all' ? null : employeeOptions.find((e) => e.key === employeeFilter) || null),
    [employeeFilter, employeeOptions]
  );

  // Date range matcher for all 12 Cash Cloud presets
  const matchDate = (dateStr) => {
    if (!dateStr) return true;
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return true;
    const diffDays = (now.getTime() - d.getTime()) / 86400000;

    switch (datePreset) {
      case 'today':
        return dateStr === todayIso;
      case 'yesterday': {
        const yest = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
        return dateStr === yest;
      }
      case '7d':
        return diffDays >= -1 && diffDays <= 7;
      case '30d':
        return diffDays >= -1 && diffDays <= 30;
      case 'this_month':
        return d.getFullYear() === y && d.getMonth() === m;
      case 'last_month': {
        const lm = m === 0 ? 11 : m - 1;
        const ly = m === 0 ? y - 1 : y;
        return d.getFullYear() === ly && d.getMonth() === lm;
      }
      case 'same_month_last_year':
        return d.getFullYear() === y - 1 && d.getMonth() === m;
      case 'this_year':
      case 'current_fy':
        return d.getFullYear() === y;
      case 'last_year':
      case 'last_fy':
        return d.getFullYear() === y - 1;
      case 'custom':
        return (!customFrom || dateStr >= customFrom) && (!customTo || dateStr <= customTo);
      default:
        return true;
    }
  };

  const sameBranchName = (recBranch, targetBranch) => {
    const a = String(recBranch || settings.branchName || 'الفرع الرئيسي').trim();
    const b = String(targetBranch || '').trim();
    if (!b) return true;
    if (a === b) return true;
    const baseA = a.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const baseB = b.replace(/\s*\([^)]*\)\s*$/, '').trim();
    return Boolean(baseA && baseB && baseA === baseB);
  };

  const matchBranch = (b) => {
    const recB = b || settings.branchName || 'الفرع الرئيسي';
    if (canViewAllBranches && effectiveBranchFilter === 'all') return true;
    if (effectiveBranchFilter !== 'all') return sameBranchName(recB, effectiveBranchFilter);
    return branchesList.some((allowedB) => sameBranchName(recB, allowedB));
  };

  const matchShiftAndEmployee = (rec) => {
    if (showManagerFilters && selectedShiftObj) {
      if (rec.shiftId) {
        if (rec.shiftId !== selectedShiftObj.id) return false;
      } else {
        const sDate = (selectedShiftObj.date || '').slice(0, 10);
        const eDate = (selectedShiftObj.closedAt || new Date().toISOString()).slice(0, 10);
        const rDate = String(rec.date || '').slice(0, 10);
        if (sDate && rDate && (rDate < sDate || rDate > eDate)) return false;
        const shCashier = String(selectedShiftObj.cashierName || '').trim().toLowerCase();
        const rCashier = String(rec.cashierName || '').trim().toLowerCase();
        if (shCashier && rCashier && rCashier !== shCashier) return false;
      }
    }
    if (showManagerFilters && selectedEmployeeObj) {
      const uidMatch = selectedEmployeeObj.uid && rec.cashierUid && rec.cashierUid === selectedEmployeeObj.uid;
      const rName = String(rec.cashierName || rec.createdBy || '').trim().toLowerCase();
      const nameMatch =
        rName &&
        (rName === selectedEmployeeObj.nameNorm ||
          (selectedEmployeeObj.username && rName === selectedEmployeeObj.username));
      if (!uidMatch && !nameMatch) return false;
    }
    return true;
  };

  const fInvoices = invoices.filter(
    (i) =>
      i.status !== 'returned' &&
      i.status !== 'quotation' &&
      matchDate(i.date) &&
      matchBranch(i.branch || i.branchName) &&
      matchShiftAndEmployee(i)
  );
  const fPurchases = purchases.filter(
    (p) => matchDate(p.date) && matchBranch(p.branch) && matchShiftAndEmployee(p)
  );
  const fExpenses = expenses.filter(
    (e) => matchDate(e.date) && matchBranch(e.branch) && matchShiftAndEmployee(e)
  );
  const fSellReturns = (addonData.sell_returns || []).filter(
    (r) => matchDate(r.date) && matchBranch(r.branch) && matchShiftAndEmployee(r)
  );
  const fPurchReturns = (addonData.purchase_returns || []).filter(
    (r) => matchDate(r.date) && matchBranch(r.branch) && matchShiftAndEmployee(r)
  );

  // 8 Exact KPI Values
  const totalSales = fInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const totalCollected = fInvoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const salesDue = Math.max(0, totalSales - totalCollected);
  const totalSalesReturn = fSellReturns.reduce((s, r) => s + Number(r.amount || 0), 0);

  const totalPurchases = fPurchases.reduce((s, p) => s + Number(p.total || 0), 0);
  const purchasesPaid = fPurchases.reduce((s, p) => s + Number(p.paidAmount ?? p.total ?? 0), 0);
  const purchasesDue = Math.max(0, totalPurchases - purchasesPaid);
  const totalPurchaseReturn = fPurchReturns.reduce((s, r) => s + Number(r.total || 0), 0);
  const totalExpenses = fExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netIncome = totalSales - totalExpenses;

  const kpiCards = [
    {
      label: t('اجمالي المبيعات', 'Total Sales'),
      value: formatMoney(totalSales),
      icon: ShoppingCart,
      badgeCls: 'bg-sky-100 text-sky-500',
    },
    {
      label: t('صافي الدخل', 'Net Income'),
      tooltip: t('صافي الدخل = إجمالي المبيعات - مرتجع المبيعات - المصاريف', 'Net = Total Sales - Returns - Expenses'),
      value: formatMoney(netIncome),
      icon: Receipt,
      badgeCls: 'bg-emerald-100 text-emerald-500',
    },
    {
      label: t('المبيعات المستحقة', 'Invoice Due'),
      value: formatMoney(salesDue),
      icon: FileWarning,
      badgeCls: 'bg-teal-100 text-teal-600',
    },
    {
      label: t('اجمالى مرجع المبيعات', 'Total Sell Return'),
      tooltip: t('إجمالي قيمة فواتير مرتجع المبيعات خلال الفترة المحددة', 'Total sales returns in period'),
      value: formatMoney(totalSalesReturn),
      icon: ArrowLeftRight,
      badgeCls: 'bg-blue-100 text-blue-600',
    },
    {
      label: t('إجمالي المشتريات', 'Total Purchases'),
      value: formatMoney(totalPurchases),
      icon: ArrowDownCircle,
      badgeCls: 'bg-cyan-100 text-cyan-600',
    },
    {
      label: t('المشتريات المستحقة', 'Purchase Due'),
      value: formatMoney(purchasesDue),
      icon: AlertTriangle,
      badgeCls: 'bg-amber-100 text-amber-600',
    },
    {
      label: t('اجمالى مرجع المشتريات', 'Total Purchase Return'),
      tooltip: t('إجمالي قيمة فواتير مرتجع المشتريات خلال الفترة المحددة', 'Total purchase returns in period'),
      value: formatMoney(totalPurchaseReturn),
      icon: RotateCcw,
      badgeCls: 'bg-indigo-100 text-indigo-600',
    },
    {
      label: t('مصروف', 'Expenses'),
      value: formatMoney(totalExpenses),
      icon: Banknote,
      badgeCls: 'bg-emerald-100 text-emerald-600',
    },
  ];

  // =========================================================================
  // Chart 1: Last 30 Days Daily Sales Series
  // =========================================================================
  const last30Data = useMemo(() => {
    const arr = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const dt = new Date(now.getTime() - i * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const val = invoices
        .filter((inv) => inv.status !== 'returned' && inv.status !== 'quotation' && inv.date === iso && matchBranch(inv.branch || inv.branchName) && matchShiftAndEmployee(inv))
        .reduce((s, inv) => s + Number(inv.total || 0), 0);
      arr.push({
        iso,
        shortLabel: `${dt.getDate()} ${SHORT_EN_MONTHS[dt.getMonth()]}`,
        fullLabel: `${dt.getDate()} ${SHORT_EN_MONTHS[dt.getMonth()]} ${dt.getFullYear()}`,
        value: Number(val.toFixed(2)),
      });
    }
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoices, effectiveBranchFilter, shiftFilter, employeeFilter, canViewAllBranches]);

  const max30 = last30Data.reduce((best, cur) => (cur.value > best.value ? cur : best), last30Data[0] || { value: 0, fullLabel: todayIso });
  const min30 = last30Data.reduce((best, cur) => (cur.value < best.value ? cur : best), last30Data[0] || { value: 0, fullLabel: todayIso });

  // =========================================================================
  // Chart 2: Current Financial Year (12 Months) Series
  // =========================================================================
  const fyYear = new Date().getFullYear();
  const fyData = useMemo(() => {
    return Array.from({ length: 12 }).map((_, mIdx) => {
      const prefix = `${fyYear}-${String(mIdx + 1).padStart(2, '0')}`;
      const val = invoices
        .filter((inv) => inv.status !== 'returned' && inv.status !== 'quotation' && String(inv.date || '').startsWith(prefix) && matchBranch(inv.branch || inv.branchName) && matchShiftAndEmployee(inv))
        .reduce((s, inv) => s + Number(inv.total || 0), 0);
      return {
        monthIdx: mIdx,
        shortLabel: `${SHORT_EN_MONTHS[mIdx]}-${String(fyYear).slice(-2)}`,
        fullLabel: `${ARABIC_MONTHS[mIdx]} ${fyYear}`,
        value: Number(val.toFixed(2)),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoices, effectiveBranchFilter, shiftFilter, employeeFilter, fyYear, canViewAllBranches]);

  const maxFy = fyData.reduce((best, cur) => (cur.value > best.value ? cur : best), fyData[0]);
  const minFy = fyData.reduce((best, cur) => (cur.value < best.value ? cur : best), fyData[0]);

  // =========================================================================
  // Bottom 5 Widgets Live Data
  // =========================================================================
  const customerDebts = invoices.filter(
    (i) =>
      i.status !== 'returned' &&
      i.status !== 'quotation' &&
      Number(i.total || 0) > Number(i.paidAmount || 0) &&
      (canViewAllBranches && effectiveDuesBranchFilter === 'all'
        ? true
        : sameBranchName(i.branch || i.branchName, effectiveDuesBranchFilter)) &&
      matchShiftAndEmployee(i)
  );
  const supplierDebts = purchases.filter(
    (p) =>
      Number(p.total || 0) > Number(p.paidAmount ?? p.total ?? 0) &&
      matchBranch(p.branch) &&
      matchShiftAndEmployee(p)
  );
  const lowStockProducts = products.filter(
    (p) =>
      Number(p.stock || 0) <= Number(p.minStock || 5) &&
      Number(p.stock || 0) < 900 &&
      (canViewAllBranches && effectiveBranchFilter === 'all'
        ? true
        : !p.warehouse || matchBranch(p.warehouse))
  );

  const ordersList = [...(addonData.quotations || []), ...(addonData.bookings || [])].filter((o) => {
    if (!matchBranch(o.branch)) return false;
    if (!ordersSearch.trim()) return true;
    const q = ordersSearch.trim().toLowerCase();
    return (
      String(o.refNo || o.bookingNo || '').toLowerCase().includes(q) ||
      String(o.customerName || '').toLowerCase().includes(q)
    );
  });

  const pendingShipments = invoices.filter((i) => {
    if (i.status === 'returned' || i.status === 'quotation') return false;
    const st = i.shippingStatus || 'تم الطلب';
    if (st === 'تم التوصيل' || st === 'ألغيت') return false;
    if (!matchBranch(i.branch || i.branchName) || !matchShiftAndEmployee(i)) return false;
    if (!shipSearch.trim()) return true;
    const q = shipSearch.trim().toLowerCase();
    return (
      String(i.invoiceNumber || '').toLowerCase().includes(q) ||
      String(i.customerName || '').toLowerCase().includes(q)
    );
  });

  const activePresetLabel = DATE_PRESETS.find((p) => p.id === datePreset)?.label || 'تصفية حسب التاريخ';

  return (
    <div className="space-y-5">
      {/* 1. EXACT CASH CLOUD TOP HERO BANNER */}
      <div className="rounded-2xl gradient-brand-rtl p-5 sm:p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md relative">
        <div>
          <h1 className="text-2xl font-black tracking-tight">
            {t('أهلاً وسهلاً بك 👋', 'Welcome Back 👋')}
          </h1>
          <p className="text-sm font-bold text-white/95 mt-1">
            {t('منصة متكاملة لإدارة أعمالك المالية', 'Complete Platform for Managing Your Business Finances')}
          </p>
          <p className="text-xs text-white/80 mt-0.5">
            {t('تابع أداء أعمالك وتحكم بكل تفاصيلها بسهولة.', 'Track your business performance and control every detail effortlessly.')}
          </p>
        </div>

        {/* Branch + Manager (Shift & Employee) + 12-Preset Date Filter Pill */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          {!canViewAllBranches ? (
            branchesList.length > 1 ? (
              <select
                value={effectiveBranchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-white/95 text-slate-800 text-xs font-extrabold shadow-sm outline-none cursor-pointer"
                title={t('الفروع المعينة لك فقط', 'Your assigned branches only')}
              >
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/20 text-white border border-white/25 text-xs font-black">
                <Store className="w-3.5 h-3.5" />
                {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
              </span>
            )
          ) : branchesList.length > 1 ? (
            <select
              value={effectiveBranchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-white/95 text-slate-800 text-xs font-extrabold shadow-sm outline-none cursor-pointer"
            >
              <option value="all">{t('كل الفروع', 'All Branches')}</option>
              {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          ) : null}

          {showManagerFilters && (
            <>
              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-white/95 text-slate-800 text-xs font-extrabold shadow-sm outline-none cursor-pointer max-w-[200px]"
                title={t('فلترة حسب الشفت', 'Filter by Shift')}
              >
                <option value="all">{t('كل الشيفتات', 'All Shifts')}</option>
                {allShifts.map((sh) => (
                  <option key={sh.id} value={sh.id}>
                    {sh.shiftNo} — {sh.shiftType} ({sh.cashierName})
                  </option>
                ))}
              </select>

              <select
                value={employeeFilter}
                onChange={(e) => setEmployeeFilter(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-white/95 text-slate-800 text-xs font-extrabold shadow-sm outline-none cursor-pointer max-w-[180px]"
                title={t('فلترة حسب الموظف', 'Filter by Employee')}
              >
                <option value="all">{t('كل الموظفين', 'All Employees')}</option>
                {employeeOptions.map((emp) => (
                  <option key={emp.key} value={emp.key}>
                    {emp.label}
                  </option>
                ))}
              </select>
            </>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setDateMenuOpen((p) => !p)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-800 text-xs font-extrabold shadow-sm hover:bg-slate-50 cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>{datePreset === 'current_fy' ? t('تصفية حسب التاريخ', 'Filter by Date') : activePresetLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {dateMenuOpen && (
              <div className="absolute end-0 top-12 z-40 w-60 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 p-2 space-y-1">
                {DATE_PRESETS.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      setDatePreset(pr.id);
                      if (pr.id !== 'custom') setDateMenuOpen(false);
                    }}
                    className={`w-full text-start px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      datePreset === pr.id ? 'gradient-brand-rtl text-white' : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {pr.label}
                  </button>
                ))}
                {datePreset === 'custom' && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 px-1">
                    <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs" />
                    <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs" />
                    <button type="button" onClick={() => setDateMenuOpen(false)} className="w-full py-1.5 rounded-lg bg-blue-600 text-white text-xs font-extrabold cursor-pointer">
                      {t('تطبيق', 'Apply')}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. EXACT 4x2 KPI SUMMARY CARDS INSIDE SUBTLE OUTER FRAME */}
      <div className="rounded-2xl bg-slate-50/70 border border-slate-200/80 p-3 sm:p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {kpiCards.map((kpi, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl p-4 ring-1 ring-slate-200/90 shadow-xs hover:shadow-md transition flex items-center gap-3.5"
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${kpi.badgeCls}`}>
                <kpi.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-500 flex items-center gap-1">
                  <span className="truncate">{kpi.label}</span>
                  {kpi.tooltip && (
                    <span title={kpi.tooltip} className="text-blue-500 cursor-help shrink-0">
                      <Info className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <div className="text-lg sm:text-xl font-black font-mono text-slate-900 mt-1 truncate">
                  {kpi.value}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. EXACT 2 SIDE-BY-SIDE HIGHCHARTS-STYLE LINE CHART CARDS */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Right Chart Card: المبيعات في آخر 30 يومًا */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <h3 className="font-black text-sm sm:text-base text-slate-900">
                {t('المبيعات في آخر 30 يومًا', 'Sales Last 30 Days')}
              </h3>
            </div>
            <button onClick={() => window.print()} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer no-print" title={t('طباعة', 'Print')}>
              <Printer className="w-4 h-4" />
            </button>
          </div>

          {/* 3 Mini Summary Stat Pills */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-purple-50/80 border border-purple-100 p-2.5">
              <div className="text-[10px] font-bold text-purple-700 flex items-center gap-1">
                <Store className="w-3 h-3 shrink-0" />
                <span className="truncate">{t('عدد الفروع النشطة', 'Active Branches')}</span>
              </div>
              <div className="text-base font-black text-purple-900 mt-0.5">{branchesList.length}</div>
              <div className="text-[10px] text-purple-600 font-bold">{t(`من إجمالي الفروع (${branchesList.length})`, `of ${branchesList.length}`)}</div>
            </div>

            <div className="rounded-xl bg-emerald-50/80 border border-emerald-100 p-2.5">
              <div className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 shrink-0" />
                <span className="truncate">{t('أعلى قيمة مبيعات', 'Highest Sale')}</span>
              </div>
              <div className="text-sm font-black font-mono text-emerald-800 mt-0.5">{formatMoney(max30?.value || 0)}</div>
              <div className="text-[10px] text-emerald-600 font-mono truncate">{max30?.fullLabel}</div>
            </div>

            <div className="rounded-xl bg-rose-50/80 border border-rose-100 p-2.5">
              <div className="text-[10px] font-bold text-rose-700 flex items-center gap-1">
                <TrendingDown className="w-3 h-3 shrink-0" />
                <span className="truncate">{t('أقل قيمة مبيعات', 'Lowest Sale')}</span>
              </div>
              <div className="text-sm font-black font-mono text-rose-800 mt-0.5">{formatMoney(min30?.value || 0)}</div>
              <div className="text-[10px] text-rose-600 font-mono truncate">{min30?.fullLabel}</div>
            </div>
          </div>

          <HighchartsStyleLineChart
            data={last30Data}
            yLabel={`إجمالي المبيعات (${settings.currency || 'EGP'})`}
            branchLabel={
              effectiveBranchFilter === 'all'
                ? settings.branchName || 'الفرع الرئيسي'
                : effectiveBranchFilter
            }
            formatMoney={formatMoney}
          />
        </div>

        {/* Left Chart Card: السنة المالية الحالية */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <h3 className="font-black text-sm sm:text-base text-slate-900">
                {t('السنة المالية الحالية', 'Current Financial Year')}
              </h3>
            </div>
            <button onClick={() => onSelectTab?.('product-sell-report')} className="text-xs font-extrabold text-blue-600 hover:underline cursor-pointer no-print">
              {t('تقرير المبيعات مفصل', 'Detailed Report')}
            </button>
          </div>

          {/* 2 Mini Summary Stat Pills */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-emerald-50/80 border border-emerald-100 p-2.5">
              <div className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 shrink-0" />
                <span>{t('أعلى قيمة مبيعات', 'Highest Month')}</span>
              </div>
              <div className="text-sm font-black font-mono text-emerald-800 mt-0.5">{formatMoney(maxFy?.value || 0)}</div>
              <div className="text-[10px] text-emerald-600 font-bold">{t('الشهر:', 'Month:')} {maxFy?.fullLabel}</div>
            </div>

            <div className="rounded-xl bg-rose-50/80 border border-rose-100 p-2.5">
              <div className="text-[10px] font-bold text-rose-700 flex items-center gap-1">
                <TrendingDown className="w-3 h-3 shrink-0" />
                <span>{t('أقل قيمة مبيعات', 'Lowest Month')}</span>
              </div>
              <div className="text-sm font-black font-mono text-rose-800 mt-0.5">{formatMoney(minFy?.value || 0)}</div>
              <div className="text-[10px] text-rose-600 font-bold">{t('الشهر:', 'Month:')} {minFy?.fullLabel}</div>
            </div>
          </div>

          <HighchartsStyleLineChart
            data={fyData}
            yLabel={`إجمالي المبيعات (${settings.currency || 'EGP'})`}
            branchLabel={
              effectiveBranchFilter === 'all'
                ? settings.branchName || 'الفرع الرئيسي'
                : effectiveBranchFilter
            }
            formatMoney={formatMoney}
          />
        </div>
      </div>

      {/* 4. BOTTOM WIDGETS 1–4 IN 2-COLUMN GRID */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Widget 1: ديون العملاء */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
              <h3 className="font-black text-sm text-slate-900">{t('ديون العملاء', 'Sales Payment Due')}</h3>
              <span title={t('في انتظار مدفوعات المبيعات. استنادًا إلى مدة دفع الفواتير.', 'Pending customer payments')} className="text-blue-500 cursor-help">
                <Info className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="flex items-center gap-1.5 no-print">
              {hasMultiBranchInPlan && branchesList.length > 1 && (
                <select
                  value={effectiveDuesBranchFilter}
                  onChange={(e) => setDuesBranchFilter(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-bold"
                >
                  {canViewAllBranches && <option value="all">{t('اختر الموقع (الكل)', 'All Locations')}</option>}
                  {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              )}
              <ExcelToolbar
                fileName="ديون-العملاء"
                sheetName="ديون العملاء"
                headers={['زبون', 'الفاتورة رقم', 'المبلغ المستحق']}
                rows={customerDebts.map((i) => [i.customerName || 'عميل', i.invoiceNumber, Number(i.total || 0) - Number(i.paidAmount || 0)])}
              />
            </div>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('زبون', 'Customer')}</th>
                  <th className="px-3 py-2.5 text-start">{t('الفاتورة رقم.', 'Invoice #')}</th>
                  <th className="px-3 py-2.5 text-end">{t('المبلغ المستحق', 'Due Amount')}</th>
                  <th className="px-3 py-2.5 text-center no-print">{t('خيار', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customerDebts.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد بيانات متاحة في الجدول', 'No data available')}</td></tr>
                ) : (
                  customerDebts.slice(0, 8).map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-extrabold text-slate-800">{inv.customerName || 'عميل'}</td>
                      <td className="px-3 py-2.5 font-mono text-blue-600">{inv.invoiceNumber}</td>
                      <td className="px-3 py-2.5 text-end font-black text-rose-600">{formatMoney(Number(inv.total || 0) - Number(inv.paidAmount || 0))}</td>
                      <td className="px-3 py-2.5 text-center no-print">
                        <button
                          onClick={() => updateInvoiceStatus(inv, inv.total, 'paid')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {t('تحصيل', 'Collect')}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Widget 2: ديون الموردين */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
              <h3 className="font-black text-sm text-slate-900">{t('ديون الموردين', 'Purchase Payment Due')}</h3>
              <span title={t('دفعة مشتريات معلقة استنادًا إلى حد دفع المورد.', 'Pending supplier payments')} className="text-blue-500 cursor-help">
                <Info className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="no-print">
              <ExcelToolbar
                fileName="ديون-الموردين"
                sheetName="ديون الموردين"
                headers={['المورد', 'الرقم المرجعي', 'المبلغ المستحق']}
                rows={supplierDebts.map((p) => [p.supplierName, p.refNumber || p.id, Number(p.total || 0) - Number(p.paidAmount ?? p.total ?? 0)])}
              />
            </div>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('المورد', 'Supplier')}</th>
                  <th className="px-3 py-2.5 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                  <th className="px-3 py-2.5 text-end">{t('المبلغ المستحق', 'Due Amount')}</th>
                  <th className="px-3 py-2.5 text-center no-print">{t('خيار', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {supplierDebts.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد بيانات متاحة في الجدول', 'No data available')}</td></tr>
                ) : (
                  supplierDebts.slice(0, 8).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-extrabold text-slate-800">{p.supplierName}</td>
                      <td className="px-3 py-2.5 font-mono text-blue-600">{p.refNumber || p.id.slice(-6)}</td>
                      <td className="px-3 py-2.5 text-end font-black text-amber-700">{formatMoney(Number(p.total || 0) - Number(p.paidAmount ?? p.total ?? 0))}</td>
                      <td className="px-3 py-2.5 text-center no-print">
                        <button onClick={() => onSelectTab?.('vouchers')} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold cursor-pointer">
                          {t('سداد', 'Pay')}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Widget 3: منبه المخزون */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
              <h3 className="font-black text-sm text-slate-900">{t('منبه المخزون', 'Product Stock Alert')}</h3>
              <span title={t('منتجات منخفضة المخزون استنادًا إلى كمية التنبيه المحددة في شاشة الصنف.', 'Low stock alert products')} className="text-blue-500 cursor-help">
                <Info className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="no-print">
              <ExcelToolbar
                fileName="منبه-المخزون"
                sheetName="منبه المخزون"
                headers={['صنف', 'الفرع', 'المخزون الحالي']}
                rows={lowStockProducts.map((p) => [p.name, p.warehouse || settings.branchName, p.stock])}
              />
            </div>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('صنف', 'Product')}</th>
                  <th className="px-3 py-2.5 text-start">{t('الفرع', 'Location')}</th>
                  <th className="px-3 py-2.5 text-center">{t('المخزون الحالي', 'Current Stock')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowStockProducts.length === 0 ? (
                  <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد بيانات متاحة في الجدول', 'No data available')}</td></tr>
                ) : (
                  lowStockProducts.slice(0, 8).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-extrabold text-slate-800">{p.name}</td>
                      <td className="px-3 py-2.5 text-slate-600">{p.warehouse || settings.branchName || 'الفرع الرئيسي'}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-black">{p.stock} {p.unit || ''}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Widget 4: طلبيات */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <ClipboardList className="w-4 h-4" />
              </div>
              <h3 className="font-black text-sm text-slate-900">{t('طلبيات', 'Sales Orders')}</h3>
            </div>
            <div className="flex items-center gap-1.5 no-print">
              <div className="relative">
                <Search className="w-3 h-3 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2" />
                <input value={ordersSearch} onChange={(e) => setOrdersSearch(e.target.value)} placeholder={t('بحث...', 'Search...')} className="ps-7 pe-2 py-1 rounded-lg border border-slate-200 text-[11px] w-32 outline-none" />
              </div>
              <ExcelToolbar
                fileName="طلبيات"
                sheetName="الطلبيات"
                headers={['تاريخ', 'رقم الطلب', 'اسم العميل', 'الفرع', 'الحالة']}
                rows={ordersList.map((o) => [o.date, o.refNo || o.bookingNo || o.id, o.customerName, o.branch || settings.branchName, o.status || 'مفتوح'])}
              />
            </div>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('تاريخ', 'Date')}</th>
                  <th className="px-3 py-2.5 text-start">{t('رقم الطلب', 'Order #')}</th>
                  <th className="px-3 py-2.5 text-start">{t('اسم العميل', 'Customer')}</th>
                  <th className="px-3 py-2.5 text-start">{t('الفرع', 'Branch')}</th>
                  <th className="px-3 py-2.5 text-center">{t('الحالة', 'Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ordersList.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد بيانات متاحة في الجدول', 'No data available')}</td></tr>
                ) : (
                  ordersList.slice(0, 6).map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-mono">{o.date}</td>
                      <td className="px-3 py-2.5 font-mono font-bold text-blue-600">{o.refNo || o.bookingNo || o.id.slice(-5)}</td>
                      <td className="px-3 py-2.5 font-extrabold">{o.customerName}</td>
                      <td className="px-3 py-2.5">{o.branch || settings.branchName}</td>
                      <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">{o.status || 'جديد'}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 5. BOTTOM FULL-WIDTH CARD: الشحنات المعلقة (8 Columns) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <h3 className="font-black text-sm text-slate-900">{t('الشحنات المعلقة', 'Pending Shipments')}</h3>
          </div>
          <div className="flex items-center gap-2 no-print">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2" />
              <input value={shipSearch} onChange={(e) => setShipSearch(e.target.value)} placeholder={t('بحث برقم الفاتورة أو العميل...', 'Search...')} className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 text-xs w-52 outline-none" />
            </div>
            <ExcelToolbar
              fileName="الشحنات-المعلقة"
              sheetName="الشحنات المعلقة"
              headers={['تاريخ', 'الفاتورة رقم', 'اسم العميل', 'الفرع', 'حالة الشحن والتوصيل', 'حالة الدفع']}
              rows={pendingShipments.map((i) => [i.date, i.invoiceNumber, i.customerName || 'نقدي', i.branch || settings.branchName, i.shippingStatus || 'تم الطلب', i.status])}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 text-center no-print">{t('خيار', 'Action')}</th>
                <th className="px-3 py-2.5 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-2.5 text-start">{t('الفاتورة رقم.', 'Invoice #')}</th>
                <th className="px-3 py-2.5 text-start">{t('اسم العميل', 'Customer')}</th>
                <th className="px-3 py-2.5 text-start">{t('رقم الاتصال', 'Phone')}</th>
                <th className="px-3 py-2.5 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-2.5 text-center">{t('حالة الشحن والتوصيل', 'Shipping Status')}</th>
                <th className="px-3 py-2.5 text-center">{t('حالة الدفع', 'Payment Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pendingShipments.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد بيانات متاحة في الجدول', 'No data available')}</td></tr>
              ) : (
                pendingShipments.slice(0, 10).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center no-print">
                      <button onClick={() => onSelectTab?.('shipments')} className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold cursor-pointer">
                        {t('إدارة', 'Manage')}
                      </button>
                    </td>
                    <td className="px-3 py-2.5 font-mono">{inv.date}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                    <td className="px-3 py-2.5 font-extrabold">{inv.customerName || 'عميل نقدي'}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-500">{inv.customerPhone || '—'}</td>
                    <td className="px-3 py-2.5">{inv.branch || settings.branchName || 'الفرع الرئيسي'}</td>
                    <td className="px-3 py-2.5 text-center">
                      <select
                        value={inv.shippingStatus || 'تم الطلب'}
                        onChange={async (e) => {
                          await saveInvoice({ ...inv, shippingStatus: e.target.value });
                          showToast(t('تم تحديث حالة الشحن', 'Shipping status updated'));
                        }}
                        className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-bold bg-amber-50 text-amber-800"
                      >
                        <option value="تم الطلب">تم الطلب</option>
                        <option value="مغلفة">مغلفة</option>
                        <option value="شحنت">شحنت</option>
                        <option value="تم التوصيل">تم التوصيل</option>
                        <option value="ألغيت">ألغيت</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${Number(inv.paidAmount || 0) >= Number(inv.total || 0) ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                        {Number(inv.paidAmount || 0) >= Number(inv.total || 0) ? t('مدفوع', 'Paid') : t('مستحق', 'Due')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Quick Links at bottom of Dashboard */}
      <QuickLinksStrip onSelectTab={onSelectTab} />
    </div>
  );
}
