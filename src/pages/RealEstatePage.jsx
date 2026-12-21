import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Home,
  KeyRound,
  FileSignature,
  Banknote,
  Users,
  Wrench,
  BarChart3,
  Settings,
  Plus,
  Search,
  Printer,
  Trash2,
  Edit3,
  CheckCircle2,
  CalendarClock,
  Wallet,
  TrendingUp,
  Layers,
  MapPin,
  ShieldCheck,
  Lock,
  ExternalLink,
  X,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BulkPricingModal } from '../components/BulkPricingModal';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { getPlanAccessContext, REALESTATE_SUBPAGES } from '../utils/planAccess';
import { escapeHtml } from '../utils/safeHtml';
import { getBranchScope } from '../utils/branchAccess';

const VIEW_FROM_TAB = {
  'realestate-dashboard': 'dashboard',
  'realestate-units': 'units',
  'realestate-sales': 'sales',
  'realestate-leases': 'leases',
  'realestate-commissions': 'commissions',
  'realestate-expenses': 'expenses',
  'realestate-reports': 'reports',
  'realestate-settings': 'settings',
};

const TAB_FROM_VIEW = {
  dashboard: 'realestate-dashboard',
  units: 'realestate-units',
  sales: 'realestate-sales',
  leases: 'realestate-leases',
  commissions: 'realestate-commissions',
  expenses: 'realestate-expenses',
  reports: 'realestate-reports',
  settings: 'realestate-settings',
};

const UNIT_TYPES = [
  'شقة سكنية',
  'فيلا / دوبلكس',
  'محل تجاري',
  'مكتب إداري',
  'أرض',
  'دور كامل',
  'شاليه / وحدة مصيفية',
];

const UNIT_STATUS_META = {
  available: { ar: 'متاح', en: 'Available', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  reserved: { ar: 'محجوز (عربون)', en: 'Reserved', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  sold: { ar: 'مباع', en: 'Sold', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  rented: { ar: 'مؤجر', en: 'Rented', cls: 'bg-purple-100 text-purple-800 border-purple-200' },
  maintenance: { ar: 'تحت الصيانة / التشطيب', en: 'Maintenance', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
};

const PAYMENT_METHODS = ['نقدي', 'تحويل بنكي', 'شيك', 'إنستاباي', 'فودافون كاش', 'بطاقة'];

const isCashMethod = (m) => {
  const s = String(m || '').toLowerCase();
  if (!s) return true;
  if (s.includes('بنك') || s.includes('تحويل') || s.includes('شيك') || s.includes('بطاق') || s.includes('إنستا') || s.includes('محفظ') || s.includes('فودافون')) {
    return false;
  }
  return s.includes('نقد') || s.includes('cash');
};

export function RealEstatePage({ initialView = 'realestate-dashboard', onSelectTab }) {
  const {
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    contacts,
    expenses,
    installments,
    addonData,
    saveContact,
    saveExpense,
    saveInstallmentPlan,
    updateAddonData,
    saveAddonRecord,
    removeAddonRecord,
    updateSettings,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const planAccess = useMemo(
    () => getPlanAccessContext({ settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission }),
    [settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission]
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const currentUserName = user?.displayName || user?.name || user?.username || settings?.ownerName || 'المدير';

  const can = useMemo(() => {
    const admin = Boolean(isSuperAdmin || isCompanyAdmin);
    return {
      unitsManage: admin || hasPermission('realestate.units_manage'),
      salesManage: admin || hasPermission('realestate.sales_manage'),
      leasesManage: admin || hasPermission('realestate.leases_manage'),
      collect: admin || hasPermission('realestate.collect'),
      commissions: admin || hasPermission('realestate.commissions'),
      expenses: admin || hasPermission('realestate.expenses'),
      reports: admin || hasPermission('realestate.reports'),
      settings: admin || hasPermission('realestate.settings'),
      treasuryVault:
        planAccess.isModuleAllowed('treasury') &&
        (admin || hasPermission('treasury.access') || hasPermission('treasury.settle') || hasPermission('module.treasury')),
      installmentsMod: planAccess.isModuleAllowed('installments'),
    };
  }, [isSuperAdmin, isCompanyAdmin, hasPermission, planAccess]);

  const [view, setView] = useState(VIEW_FROM_TAB[initialView] || 'dashboard');
  useEffect(() => {
    setView(VIEW_FROM_TAB[initialView] || 'dashboard');
  }, [initialView]);

  const navigateView = (nextView) => {
    const targetTab = TAB_FROM_VIEW[nextView] || 'realestate-dashboard';
    setView(nextView);
    if (typeof onSelectTab === 'function') onSelectTab(targetTab);
  };

  // Permitted & Enabled Subpages for Top Navigation Strip
  const visibleSubpages = useMemo(
    () =>
      REALESTATE_SUBPAGES.filter((sp) => {
        const res = planAccess.checkTabAccess(sp.id);
        return res.allowed;
      }),
    [planAccess]
  );

  // Addon Data Streams
  const projects = useMemo(
    () => (Array.isArray(addonData?.realestate_projects) ? addonData.realestate_projects : []),
    [addonData?.realestate_projects]
  );
  const units = useMemo(
    () => (Array.isArray(addonData?.realestate_units) ? addonData.realestate_units : []),
    [addonData?.realestate_units]
  );
  const contracts = useMemo(
    () => (Array.isArray(addonData?.realestate_contracts) ? addonData.realestate_contracts : []),
    [addonData?.realestate_contracts]
  );
  const collections = useMemo(
    () => (Array.isArray(addonData?.realestate_collections) ? addonData.realestate_collections : []),
    [addonData?.realestate_collections]
  );
  const brokers = useMemo(
    () => (Array.isArray(addonData?.realestate_brokers) ? addonData.realestate_brokers : []),
    [addonData?.realestate_brokers]
  );
  const vaults = useMemo(() => {
    const saved = Array.isArray(addonData?.treasuries) ? addonData.treasuries : [];
    const hasMain = saved.some((v) => v.id === 'vault-main');
    return hasMain
      ? saved
      : [{ id: 'vault-main', name: 'الخزينة الرئيسية', branch: settings?.branchName || 'الفرع الرئيسي', openingBalance: 0 }, ...saved];
  }, [addonData?.treasuries, settings?.branchName]);

  const allBranches = useMemo(() => {
    const set = new Set([settings?.branchName || 'الفرع الرئيسي']);
    (addonData?.branches || []).forEach((b) => b?.name && set.add(b.name));
    return Array.from(set);
  }, [settings?.branchName, addonData?.branches]);

  const customersList = useMemo(
    () => (contacts || []).filter((c) => c.type !== 'supplier'),
    [contacts]
  );

  const realEstateExpenses = useMemo(
    () =>
      (expenses || []).filter(
        (ex) =>
          ex.moduleSource === 'realestate' ||
          String(ex.category || '').includes('عقار') ||
          String(ex.category || '').includes('عمولات عقارية')
      ),
    [expenses]
  );

  // Filters
  const [branchFilter, setBranchFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const {
    showBranchFilter,
    canViewAllBranches,
    scopedBranchesList: branchesList,
    effectiveBranchFilter,
    matchesBranch: matchBranch,
  } = getBranchScope({
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    allBranches,
    requestedBranch: branchFilter,
  });

  const filteredProjectsList = useMemo(
    () => projects.filter((p) => matchBranch(p.branch)),
    [projects, effectiveBranchFilter, canViewAllBranches]
  );

  // Filtered Views
  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units.filter((u) => {
      if (!matchBranch(u.branch)) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (projectFilter !== 'all' && u.projectId !== projectFilter) return false;
      if (q) {
        const hay = `${u.code || ''} ${u.title || ''} ${u.projectName || ''} ${u.type || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [units, effectiveBranchFilter, canViewAllBranches, statusFilter, projectFilter, search]);

  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((c) => {
      if (!matchBranch(c.branch)) return false;
      if (dateFrom && (c.startDate || '') < dateFrom) return false;
      if (dateTo && (c.startDate || '') > dateTo) return false;
      if (q) {
        const hay = `${c.contractNo || ''} ${c.unitTitle || ''} ${c.customerName || ''} ${c.brokerName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contracts, effectiveBranchFilter, canViewAllBranches, dateFrom, dateTo, search]);

  const filteredCollections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return collections.filter((col) => {
      if (!matchBranch(col.branch)) return false;
      if (dateFrom && (col.date || '') < dateFrom) return false;
      if (dateTo && (col.date || '') > dateTo) return false;
      if (q) {
        const hay = `${col.receiptNo || ''} ${col.contractNo || ''} ${col.customerName || ''} ${col.unitTitle || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [collections, effectiveBranchFilter, canViewAllBranches, dateFrom, dateTo, search]);

  // Core KPIs & P&L Math
  const metrics = useMemo(() => {
    const scopedUnits = units.filter((u) => matchBranch(u.branch));
    const availableCount = scopedUnits.filter((u) => u.status === 'available').length;
    const rentedCount = scopedUnits.filter((u) => u.status === 'rented').length;
    const soldCount = scopedUnits.filter((u) => u.status === 'sold').length;
    const reservedCount = scopedUnits.filter((u) => u.status === 'reserved').length;
    const occupiedCount = rentedCount + soldCount + reservedCount;
    const occupancyPct = scopedUnits.length > 0 ? Math.round((occupiedCount / scopedUnits.length) * 100) : 0;

    const activeSaleContracts = filteredContracts.filter((c) => c.contractType === 'sale' && c.status !== 'cancelled');
    const activeLeaseContracts = filteredContracts.filter((c) => c.contractType === 'lease' && c.status !== 'cancelled');

    const totalLeaseCollections = filteredCollections
      .filter((c) => c.kind === 'rent' || c.kind === 'reservation_deposit')
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    const totalSaleCollected = filteredCollections
      .filter((c) => c.kind === 'down_payment' || c.kind === 'sale_payment')
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    const totalSaleValue = activeSaleContracts.reduce((s, c) => s + Number(c.totalValue || 0), 0);
    const totalSaleCostBasis = activeSaleContracts.reduce((s, c) => s + Number(c.costBasis || 0), 0);
    const saleGrossProfit = Math.round((totalSaleValue - totalSaleCostBasis) * 100) / 100;

    const scopedExpenses = realEstateExpenses.filter(
      (ex) => matchBranch(ex.branch) && (!dateFrom || (ex.date || '') >= dateFrom) && (!dateTo || (ex.date || '') <= dateTo)
    );
    const totalExpenses = Math.round(scopedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0) * 100) / 100;

    const totalCommissionsDue = filteredContracts
      .filter((c) => c.status !== 'cancelled')
      .reduce((s, c) => s + Number(c.commissionAmount || 0), 0);
    const totalCommissionsPaid = filteredContracts
      .filter((c) => c.status !== 'cancelled')
      .reduce((s, c) => s + Number(c.commissionPaid || 0), 0);

    const totalRealEstateProfit = Math.round((saleGrossProfit + totalLeaseCollections - totalExpenses) * 100) / 100;
    const totalCashInflow = Math.round((totalLeaseCollections + totalSaleCollected) * 100) / 100;

    return {
      totalUnits: scopedUnits.length,
      availableCount,
      rentedCount,
      soldCount,
      reservedCount,
      occupancyPct,
      activeSaleCount: activeSaleContracts.length,
      activeLeaseCount: activeLeaseContracts.length,
      totalLeaseCollections: Math.round(totalLeaseCollections * 100) / 100,
      totalSaleCollected: Math.round(totalSaleCollected * 100) / 100,
      totalSaleValue: Math.round(totalSaleValue * 100) / 100,
      totalSaleCostBasis: Math.round(totalSaleCostBasis * 100) / 100,
      saleGrossProfit,
      totalExpenses,
      totalCommissionsDue: Math.round(totalCommissionsDue * 100) / 100,
      totalCommissionsPaid: Math.round(totalCommissionsPaid * 100) / 100,
      totalRealEstateProfit,
      totalCashInflow,
      scopedExpenses,
    };
  }, [units, filteredContracts, filteredCollections, realEstateExpenses, branchFilter, dateFrom, dateTo]);

  // =========================================================================
  // MODALS & FORMS STATE
  // =========================================================================
  const [projModal, setProjModal] = useState(false);
  const [projForm, setProjForm] = useState({
    id: '',
    name: '',
    code: '',
    location: '',
    branch: settings?.branchName || 'الفرع الرئيسي',
    floors: '5',
    completionPct: '100',
    linkToPm: true,
    notes: '',
  });

  const [unitModal, setUnitModal] = useState(false);
  const [bulkUnitPricingOpen, setBulkUnitPricingOpen] = useState(false);
  const [unitForm, setUnitForm] = useState({
    id: '',
    code: '',
    title: '',
    projectId: '',
    type: UNIT_TYPES[0],
    areaSqm: '120',
    floor: '1',
    rooms: '3',
    costPrice: '',
    salePrice: '',
    rentMonthly: '',
    branch: settings?.branchName || 'الفرع الرئيسي',
    status: 'available',
    linkToAssets: false,
    notes: '',
  });

  const [contractModal, setContractModal] = useState(false);
  const [contractForm, setContractForm] = useState({
    contractType: 'sale',
    unitId: '',
    contactId: '',
    newCustomerName: '',
    newCustomerPhone: '',
    brokerId: '',
    commissionPct: String(settings?.realestateConfig?.defaultBrokerPct ?? 2.5),
    totalValue: '',
    downPayment: '',
    startDate: todayIso,
    endDate: '',
    paymentCycle: 'شهري',
    scheduleInstallments: true,
    installmentMonths: '12',
    paymentMethod: 'نقدي',
    collectorDueMode: settings?.realestateConfig?.defaultVaultMode || 'collector_due',
    vaultId: settings?.realestateConfig?.defaultVaultId || 'vault-main',
    notes: '',
  });

  const [collectModal, setCollectModal] = useState(null); // contract
  const [collectForm, setCollectForm] = useState({
    amount: '',
    kind: 'rent',
    paymentMethod: 'نقدي',
    date: todayIso,
    collectorDueMode: 'collector_due',
    vaultId: 'vault-main',
    notes: '',
  });

  const [brokerModal, setBrokerModal] = useState(false);
  const [brokerForm, setBrokerForm] = useState({ id: '', name: '', phone: '', agency: '', defaultPct: '2.5', notes: '' });

  const [payoutModal, setPayoutModal] = useState(null); // contract commission payout
  const [payoutForm, setPayoutForm] = useState({
    amount: '',
    paymentMethod: 'نقدي',
    withdrawFromVault: false,
    vaultId: 'vault-main',
    date: todayIso,
    notes: '',
  });

  const [expenseModal, setExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'صيانة وتشطيب عقارات',
    unitId: '',
    projectId: '',
    amount: '',
    paymentMethod: 'نقدي',
    withdrawFromVault: false,
    vaultId: 'vault-main',
    branch: settings?.branchName || 'الفرع الرئيسي',
    date: todayIso,
    notes: '',
  });

  // Config draft for realestate-settings
  const allPageIds = useMemo(() => REALESTATE_SUBPAGES.map((p) => p.id), []);
  const currentEnabledPages = useMemo(
    () =>
      Array.isArray(settings?.realestateConfig?.enabledPages)
        ? settings.realestateConfig.enabledPages
        : allPageIds,
    [settings?.realestateConfig?.enabledPages, allPageIds]
  );
  const [cfgDraft, setCfgDraft] = useState({
    enabledPages: currentEnabledPages,
    contractPrefix: settings?.realestateConfig?.contractPrefix || 'RE',
    defaultBrokerPct: settings?.realestateConfig?.defaultBrokerPct ?? 2.5,
    defaultVaultMode: settings?.realestateConfig?.defaultVaultMode || 'collector_due',
    defaultVaultId: settings?.realestateConfig?.defaultVaultId || 'vault-main',
  });
  useEffect(() => {
    setCfgDraft({
      enabledPages: Array.isArray(settings?.realestateConfig?.enabledPages)
        ? settings.realestateConfig.enabledPages
        : allPageIds,
      contractPrefix: settings?.realestateConfig?.contractPrefix || 'RE',
      defaultBrokerPct: settings?.realestateConfig?.defaultBrokerPct ?? 2.5,
      defaultVaultMode: settings?.realestateConfig?.defaultVaultMode || 'collector_due',
      defaultVaultId: settings?.realestateConfig?.defaultVaultId || 'vault-main',
    });
  }, [settings?.realestateConfig, allPageIds]);

  // =========================================================================
  // PRINT HELPERS (XSS-SAFE + PRINTED-BY NAME)
  // =========================================================================
  const printCollectionReceipt = (col) => {
    if (!col) return;
    const w = window.open('', '_blank', 'width=760,height=720');
    if (!w) return showToast(t('يرجى السماح بالنوافذ المنبثقة للطباعة', 'Allow popups to print'), 'error');
    const kindLabel =
      col.kind === 'rent'
        ? 'إيصال تحصيل إيجار عقار'
        : col.kind === 'down_payment'
        ? 'إيصال مقدم عقد بيع عقار'
        : col.kind === 'reservation_deposit'
        ? 'إيصال عربون حجز وحدة عقارية'
        : 'إيصال دفعة عقد عقاري';
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>${escapeHtml(kindLabel)} - ${escapeHtml(col.receiptNo)}</title>
      <style>
        body{font-family:Tahoma,Arial,sans-serif;padding:24px;color:#0f172a;font-size:13px;max-width:680px;margin:auto}
        .box{border:2px solid #0f172a;border-radius:14px;padding:20px}
        .c{text-align:center;border-bottom:2px dashed #cbd5e1;padding-bottom:10px;margin-bottom:12px}
        .r{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed #e2e8f0}
        .amt{background:#ecfdf5;border:2px solid #059669;border-radius:10px;padding:12px;text-align:center;font-size:18px;font-weight:900;color:#065f46;margin:14px 0}
        .sign{display:flex;justify-content:space-between;margin-top:24px;font-size:11px;color:#475569;border-top:1px dashed #94a3b8;padding-top:10px}
      </style></head><body><div class="box">
        <div class="c">
          <div style="font-size:19px;font-weight:900">${escapeHtml(settings?.businessName || 'المغــــــربي كلاود')}</div>
          ${settings?.phone ? `<div>هاتف: ${escapeHtml(settings.phone)}</div>` : ''}
          <div style="font-weight:900;color:#047857;margin-top:4px">${escapeHtml(kindLabel)}</div>
          <div style="font-family:monospace;margin-top:2px">${escapeHtml(col.receiptNo)}</div>
        </div>
        <div class="amt">${formatMoney(col.amount)}</div>
        <div class="r"><span>التاريخ:</span><b>${escapeHtml(col.date)}</b></div>
        <div class="r"><span>رقم العقد:</span><b>${escapeHtml(col.contractNo)}</b></div>
        <div class="r"><span>الوحدة العقارية:</span><b>${escapeHtml(col.unitTitle)}</b></div>
        <div class="r"><span>العميل / المستأجر:</span><b>${escapeHtml(col.customerName)}</b></div>
        <div class="r"><span>الفرع:</span><b>${escapeHtml(col.branch || 'الفرع الرئيسي')}</b></div>
        <div class="r"><span>طريقة الدفع:</span><b>${escapeHtml(col.paymentMethod)}</b></div>
        ${col.notes ? `<div class="r"><span>ملاحظات:</span><span>${escapeHtml(col.notes)}</span></div>` : ''}
        <div class="sign">
          <span>المحصل: ${escapeHtml(col.collectorName || currentUserName)}</span>
          <span>القائم بالطباعة: ${escapeHtml(currentUserName)}</span>
          <span>توقيع المستلم: ..............</span>
        </div>
      </div><script>setTimeout(()=>window.print(),250)</script></body></html>`);
    w.document.close();
  };

  const printContractSheet = (c) => {
    if (!c) return;
    const w = window.open('', '_blank', 'width=840,height=780');
    if (!w) return showToast(t('يرجى السماح بالنوافذ المنبثقة للطباعة', 'Allow popups to print'), 'error');
    const cLabel =
      c.contractType === 'sale'
        ? 'عقد بيع وتمليك وحدة عقارية'
        : c.contractType === 'reservation'
        ? 'استمارة حجز وحدة وعربون'
        : 'عقد إيجار وحدة عقارية';
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>${escapeHtml(cLabel)} - ${escapeHtml(c.contractNo)}</title>
      <style>
        body{font-family:Tahoma,Arial,sans-serif;padding:28px;color:#0f172a;font-size:13px;max-width:780px;margin:auto;line-height:1.7}
        .hdr{text-align:center;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:16px}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;border:1px solid #cbd5e1;border-radius:10px;padding:14px;background:#f8fafc}
        .sign{display:flex;justify-content:space-between;margin-top:40px;font-weight:bold}
      </style></head><body>
        <div class="hdr">
          <div style="font-size:21px;font-weight:900">${escapeHtml(settings?.businessName || 'المغــــــربي كلاود')}</div>
          <div style="font-size:17px;font-weight:900;color:#0f766e">${escapeHtml(cLabel)}</div>
          <div>رقم العقد: <b>${escapeHtml(c.contractNo)}</b> • التاريخ: <b>${escapeHtml(c.startDate)}</b></div>
        </div>
        <div class="grid">
          <div><b>العميل / الطرف الثاني:</b> ${escapeHtml(c.customerName)}</div>
          <div><b>الهاتف:</b> ${escapeHtml(c.customerPhone || '—')}</div>
          <div><b>المشروع / البرج:</b> ${escapeHtml(c.projectName || '—')}</div>
          <div><b>الوحدة العقارية:</b> ${escapeHtml(c.unitTitle)}</div>
          <div><b>إجمالي قيمة العقد:</b> ${formatMoney(c.totalValue)}</div>
          <div><b>المدفوع حتى تاريخه:</b> ${formatMoney(c.paidAmount)}</div>
          <div><b>المتبقي:</b> ${formatMoney(c.remainingAmount)}</div>
          <div><b>الفرع:</b> ${escapeHtml(c.branch || 'الفرع الرئيسي')}</div>
          ${c.endDate ? `<div><b>تاريخ الانتهاء / التجديد:</b> ${escapeHtml(c.endDate)}</div>` : ''}
          ${c.brokerName ? `<div><b>الوسيط العقاري:</b> ${escapeHtml(c.brokerName)}</div>` : ''}
        </div>
        ${c.notes ? `<div style="margin-top:14px;padding:10px;border:1px dashed #94a3b8;border-radius:8px;"><b>بنود وملاحظات إضافية:</b> ${escapeHtml(c.notes)}</div>` : ''}
        <div style="margin-top:14px;font-size:11px;color:#475569">تم تحرير وطباعة هذا المستند بواسطة: <b>${escapeHtml(currentUserName)}</b></div>
        <div class="sign"><span>توقيع الطرف الأول (الإدارة): ....................</span><span>توقيع الطرف الثاني (${escapeHtml(c.customerName)}): ....................</span></div>
      <script>setTimeout(()=>window.print(),250)</script></body></html>`);
    w.document.close();
  };

  // =========================================================================
  // TREASURY SYNC HELPER FOR REAL ESTATE COLLECTIONS & WITHDRAWALS
  // =========================================================================
  const syncCollectionToTreasury = async (col) => {
    if (!col || col.collectorDueMode !== 'direct_vault' || !can.treasuryVault) return null;
    const targetVault = vaults.find((v) => v.id === col.vaultId) || vaults[0] || { id: 'vault-main', name: 'الخزينة الرئيسية' };
    const remRec = {
      id: `tr-re-${Date.now()}`,
      refNo: `RE-TR-${String(Date.now()).slice(-5)}`,
      type: 'remittance',
      sourceType: 'realestate_collection',
      sourceReceiptNo: col.receiptNo,
      vaultId: targetVault.id,
      treasuryName: targetVault.name || 'الخزينة الرئيسية',
      staffUid: col.collectorUid || '',
      staffName: col.collectorName || currentUserName,
      branch: col.branch || settings?.branchName || 'الفرع الرئيسي',
      amount: Number(col.amount || 0),
      paymentMethod: col.paymentMethod || 'نقدي',
      date: col.date || todayIso,
      notes: `توريد عقاري تلقائي (${col.unitTitle}) — ${col.customerName} — إيصال ${col.receiptNo}`,
      recordedBy: currentUserName,
      createdAt: new Date().toISOString(),
    };
    await saveAddonRecord('treasury_remittances', remRec);
    return remRec;
  };

  // =========================================================================
  // CRUD ACTIONS (WITH PERMISSION CHECKS)
  // =========================================================================
  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!can.unitsManage) return showToast(t('ليس لديك صلاحية إدارة المشاريع العقارية', 'Permission denied'), 'error');
    if (!projForm.name.trim()) return;
    const id = projForm.id || `re-proj-${Date.now()}`;
    const nextProj = {
      id,
      name: projForm.name.trim(),
      code: projForm.code.trim() || `PRJ-${String(projects.length + 101)}`,
      location: projForm.location.trim(),
      branch: projForm.branch || settings?.branchName || 'الفرع الرئيسي',
      floors: Number(projForm.floors || 1),
      completionPct: Math.min(100, Math.max(0, Number(projForm.completionPct || 0))),
      notes: projForm.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    await saveAddonRecord('realestate_projects', nextProj);
    if (projForm.linkToPm && !projForm.id) {
      await saveAddonRecord('projects', {
        id: `pm-re-${id}`,
        name: `[عقاري] ${nextProj.name}`,
        category: 'مشاريع عقارية',
        status: nextProj.completionPct >= 100 ? 'مكتمل' : 'قيد التنفيذ',
        progress: nextProj.completionPct,
        branch: nextProj.branch,
        notes: nextProj.location,
        createdAt: nextProj.createdAt,
      });
    }
    setProjModal(false);
    showToast(t('تم حفظ المشروع العقاري بنجاح', 'Real estate project saved'));
  };

  const handleSaveUnit = async (e) => {
    e.preventDefault();
    if (!can.unitsManage) return showToast(t('ليس لديك صلاحية إدارة الوحدات العقارية', 'Permission denied'), 'error');
    if (!unitForm.title.trim()) return;
    const id = unitForm.id || `re-unit-${Date.now()}`;
    const proj = projects.find((p) => p.id === unitForm.projectId);
    const nextUnit = {
      id,
      code: unitForm.code.trim() || `U-${String(units.length + 101)}`,
      title: unitForm.title.trim(),
      projectId: unitForm.projectId || '',
      projectName: proj?.name || 'مستقل (بدون مشروع)',
      type: unitForm.type,
      areaSqm: Number(unitForm.areaSqm || 0),
      floor: unitForm.floor,
      rooms: Number(unitForm.rooms || 0),
      costPrice: Number(unitForm.costPrice || 0),
      salePrice: Number(unitForm.salePrice || 0),
      rentMonthly: Number(unitForm.rentMonthly || 0),
      branch: unitForm.branch || proj?.branch || settings?.branchName || 'الفرع الرئيسي',
      status: unitForm.status || 'available',
      notes: unitForm.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    await saveAddonRecord('realestate_units', nextUnit);
    if (unitForm.linkToAssets && !unitForm.id && Number(nextUnit.costPrice || nextUnit.salePrice) > 0) {
      await saveAddonRecord('assets', {
        id: `ast-re-${id}`,
        name: `${nextUnit.title} (${nextUnit.code})`,
        category: 'عقارات وأراضي',
        purchaseCost: Number(nextUnit.costPrice || nextUnit.salePrice || 0),
        currentValue: Number(nextUnit.salePrice || nextUnit.costPrice || 0),
        purchaseDate: todayIso,
        branch: nextUnit.branch,
        status: 'active',
      });
    }
    setUnitModal(false);
    showToast(t('تم حفظ الوحدة العقارية بنجاح', 'Unit saved'));
  };

  const handleCreateContract = async (e) => {
    e.preventDefault();
    const isSaleOrRes = contractForm.contractType === 'sale' || contractForm.contractType === 'reservation';
    if (isSaleOrRes && !can.salesManage) return showToast(t('ليس لديك صلاحية عقود البيع والحجز', 'Permission denied'), 'error');
    if (!isSaleOrRes && !can.leasesManage) return showToast(t('ليس لديك صلاحية عقود الإيجار', 'Permission denied'), 'error');

    const unit = units.find((u) => u.id === contractForm.unitId);
    if (!unit) return showToast(t('اختر الوحدة العقارية أولاً', 'Select a unit first'), 'error');

    let contactObj = customersList.find((c) => c.id === contractForm.contactId) || null;
    if (!contactObj && contractForm.newCustomerName.trim()) {
      contactObj = await saveContact({
        type: 'customer',
        name: contractForm.newCustomerName.trim(),
        phone: contractForm.newCustomerPhone.trim(),
      });
    }
    const custName = contactObj?.name || contractForm.newCustomerName.trim();
    if (!custName) return showToast(t('حدد العميل أو أدخل اسمه', 'Select or enter customer name'), 'error');

    const totalVal = Math.max(0, Number(contractForm.totalValue || 0));
    const initialPaid = Math.min(totalVal, Math.max(0, Number(contractForm.downPayment || 0)));
    const remainingVal = Math.max(0, Math.round((totalVal - initialPaid) * 100) / 100);
    const broker = brokers.find((b) => b.id === contractForm.brokerId) || null;
    const commPct = Math.max(0, Number(contractForm.commissionPct || 0));
    const commAmt = broker ? Math.round((totalVal * (commPct / 100)) * 100) / 100 : 0;

    const prefix = settings?.realestateConfig?.contractPrefix || 'RE';
    const contractId = `re-cnt-${Date.now()}`;
    const contractNo = `${prefix}-${new Date().getFullYear()}-${String(contracts.length + 101)}`;

    // Link remaining balance on sale contract to core Installments module if selected
    let linkedInstPlanId = '';
    if (
      contractForm.contractType === 'sale' &&
      contractForm.scheduleInstallments &&
      remainingVal > 0 &&
      can.installmentsMod
    ) {
      const months = Math.max(1, Number(contractForm.installmentMonths || 12));
      const perInst = Math.round((remainingVal / months) * 100) / 100;
      const schedule = Array.from({ length: months }).map((_, idx) => {
        const d = new Date(`${contractForm.startDate || todayIso}T00:00:00`);
        d.setMonth(d.getMonth() + idx + 1);
        const amt = idx === months - 1 ? Math.round((remainingVal - perInst * (months - 1)) * 100) / 100 : perInst;
        return {
          installmentNo: idx + 1,
          dueDate: d.toISOString().slice(0, 10),
          principal: amt,
          interest: 0,
          totalAmount: amt,
          paidAmount: 0,
          status: 'pending',
          branch: unit.branch,
        };
      });
      const savedPlan = await saveInstallmentPlan({
        id: `inst-re-${contractId}`,
        moduleSource: 'realestate',
        realEstateContractId: contractId,
        invoiceNumber: contractNo,
        customerId: contactObj?.id || '',
        customerName: custName,
        customerPhone: contactObj?.phone || contractForm.newCustomerPhone || '',
        systemName: `تقسيط عقاري (${months} شهر) — ${unit.title}`,
        totalInvoice: totalVal,
        downPayment: initialPaid,
        downPaymentSource: 'realestate_contract',
        financedAmount: remainingVal,
        benefitAmount: 0,
        totalWithBenefit: remainingVal,
        count: months,
        period: 1,
        type: 'شهر',
        startDate: contractForm.startDate || todayIso,
        branch: unit.branch,
        status: 'active',
        schedule,
      });
      linkedInstPlanId = savedPlan?.id || `inst-re-${contractId}`;
    }

    const contractRec = {
      id: contractId,
      contractNo,
      contractType: contractForm.contractType,
      unitId: unit.id,
      unitTitle: `${unit.title} (${unit.code})`,
      projectId: unit.projectId || '',
      projectName: unit.projectName || '',
      contactId: contactObj?.id || '',
      customerName: custName,
      customerPhone: contactObj?.phone || contractForm.newCustomerPhone || '',
      brokerId: broker?.id || '',
      brokerName: broker?.name || '',
      commissionPct: broker ? commPct : 0,
      commissionAmount: commAmt,
      commissionPaid: 0,
      totalValue: totalVal,
      costBasis: Number(unit.costPrice || 0),
      downPayment: initialPaid,
      paidAmount: initialPaid,
      remainingAmount: remainingVal,
      startDate: contractForm.startDate || todayIso,
      endDate: contractForm.endDate || '',
      paymentCycle: contractForm.paymentCycle || 'شهري',
      branch: unit.branch || settings?.branchName || 'الفرع الرئيسي',
      status: contractForm.contractType === 'reservation' ? 'reserved' : 'active',
      linkedInstallmentPlanId: linkedInstPlanId,
      notes: contractForm.notes.trim(),
      createdAt: new Date().toISOString(),
      createdByUid: user?.uid || '',
      createdByName: currentUserName,
    };

    await saveAddonRecord('realestate_contracts', contractRec);

    // Update Unit status
    const nextUnitStatus =
      contractForm.contractType === 'sale'
        ? 'sold'
        : contractForm.contractType === 'reservation'
        ? 'reserved'
        : 'rented';
    await saveAddonRecord('realestate_units', { ...unit, status: nextUnitStatus });

    // Record initial collection (Down payment / Reservation Deposit / First Rent)
    if (initialPaid > 0) {
      const colRec = {
        id: `re-col-${Date.now()}`,
        receiptNo: `RE-REC-${String(Date.now()).slice(-6)}`,
        contractId: contractRec.id,
        contractNo: contractRec.contractNo,
        unitId: unit.id,
        unitTitle: contractRec.unitTitle,
        projectName: contractRec.projectName,
        customerName: custName,
        kind:
          contractForm.contractType === 'lease'
            ? 'rent'
            : contractForm.contractType === 'reservation'
            ? 'reservation_deposit'
            : 'down_payment',
        amount: initialPaid,
        paymentMethod: contractForm.paymentMethod,
        date: contractForm.startDate || todayIso,
        branch: contractRec.branch,
        collectorUid: user?.uid || '',
        collectorName: currentUserName,
        collectorDueMode: contractForm.collectorDueMode,
        vaultId: contractForm.vaultId,
        notes: `دفعة تعاقد — ${contractRec.contractNo}`,
        createdAt: new Date().toISOString(),
      };
      await syncCollectionToTreasury(colRec);
      await saveAddonRecord('realestate_collections', colRec);
    }

    setContractModal(false);
    showToast(t(`تم إبرام العقد ${contractNo} وتحديث حالة الوحدة بنجاح!`, `Contract ${contractNo} created!`));
  };

  const handleCollectPayment = async (e) => {
    e.preventDefault();
    if (!can.collect || !collectModal) return showToast(t('ليس لديك صلاحية التحصيل العقاري', 'Permission denied'), 'error');
    const amt = Math.round(Number(collectForm.amount || 0) * 100) / 100;
    if (amt <= 0) return showToast(t('أدخل مبلغاً أكبر من صفر', 'Enter positive amount'), 'error');

    const colRec = {
      id: `re-col-${Date.now()}`,
      receiptNo: `RE-REC-${String(Date.now()).slice(-6)}`,
      contractId: collectModal.id,
      contractNo: collectModal.contractNo,
      unitId: collectModal.unitId,
      unitTitle: collectModal.unitTitle,
      projectName: collectModal.projectName,
      customerName: collectModal.customerName,
      kind: collectModal.contractType === 'lease' ? 'rent' : collectForm.kind,
      amount: amt,
      paymentMethod: collectForm.paymentMethod,
      date: collectForm.date || todayIso,
      branch: collectModal.branch || settings?.branchName || 'الفرع الرئيسي',
      collectorUid: user?.uid || '',
      collectorName: currentUserName,
      collectorDueMode: collectForm.collectorDueMode,
      vaultId: collectForm.vaultId,
      notes: collectForm.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    await syncCollectionToTreasury(colRec);
    await saveAddonRecord('realestate_collections', colRec);

    // Update contract paidAmount & remainingAmount
    const nextPaid = Math.round((Number(collectModal.paidAmount || 0) + amt) * 100) / 100;
    const nextRem = Math.max(0, Math.round((Number(collectModal.totalValue || 0) - nextPaid) * 100) / 100);
    await saveAddonRecord('realestate_contracts', {
      ...collectModal,
      paidAmount: nextPaid,
      remainingAmount: collectModal.contractType === 'lease' ? collectModal.remainingAmount : nextRem,
    });

    setCollectModal(null);
    printCollectionReceipt(colRec);
    showToast(t(`تم تحصيل ${formatMoney(amt)} وإصدار الإيصال بنجاح`, 'Collection recorded'));
  };

  const handleReleaseContract = async (c) => {
    const isSale = c.contractType === 'sale' || c.contractType === 'reservation';
    if ((isSale && !can.salesManage) || (!isSale && !can.leasesManage)) {
      return showToast(t('ليس لديك صلاحية تعديل هذا العقد', 'Permission denied'), 'error');
    }
    if (!window.confirm(t('هل تريد إنهاء/إلغاء هذا العقد وإعادة الوحدة إلى الحالة المتاحة؟', 'End/cancel contract and release unit?'))) {
      return;
    }
    await saveAddonRecord('realestate_contracts', { ...c, status: 'cancelled' });
    const unit = units.find((u) => u.id === c.unitId);
    if (unit) await saveAddonRecord('realestate_units', { ...unit, status: 'available' });
    showToast(t('تم إنهاء العقد وإتاحة الوحدة مجدداً', 'Contract ended & unit released'));
  };

  const handleSaveBroker = async (e) => {
    e.preventDefault();
    if (!can.commissions) return showToast(t('ليس لديك صلاحية الوسطاء والعمولات', 'Permission denied'), 'error');
    if (!brokerForm.name.trim()) return;
    await saveAddonRecord('realestate_brokers', {
      id: brokerForm.id || `re-brk-${Date.now()}`,
      name: brokerForm.name.trim(),
      phone: brokerForm.phone.trim(),
      agency: brokerForm.agency.trim(),
      defaultPct: Number(brokerForm.defaultPct || 2.5),
      notes: brokerForm.notes.trim(),
      createdAt: new Date().toISOString(),
    });
    setBrokerModal(false);
    showToast(t('تم حفظ الوسيط العقاري', 'Broker saved'));
  };

  const handlePayCommission = async (e) => {
    e.preventDefault();
    if (!can.commissions || !payoutModal) return showToast(t('ليس لديك صلاحية صرف العمولات', 'Permission denied'), 'error');
    const amt = Math.round(Number(payoutForm.amount || 0) * 100) / 100;
    if (amt <= 0) return;

    // 1. Log real Expense so P&L + Expenses + Cash Custody stay 100% accurate
    await saveExpense({
      title: `عمولة سمسرة عقارية — ${payoutModal.brokerName} (${payoutModal.contractNo})`,
      category: 'عمولات عقارية',
      amount: amt,
      paymentMethod: payoutForm.paymentMethod,
      date: payoutForm.date || todayIso,
      branch: payoutModal.branch || settings?.branchName || 'الفرع الرئيسي',
      notes: payoutForm.notes || `وحدة: ${payoutModal.unitTitle}`,
      moduleSource: 'realestate',
      realEstateUnitId: payoutModal.unitId,
      realEstateContractId: payoutModal.id,
    });

    // 2. Optional direct Vault withdrawal
    if (payoutForm.withdrawFromVault && can.treasuryVault) {
      const targetVault = vaults.find((v) => v.id === payoutForm.vaultId) || vaults[0];
      await saveAddonRecord('treasury_remittances', {
        id: `tr-re-wd-${Date.now()}`,
        refNo: `RE-WD-${String(Date.now()).slice(-5)}`,
        type: 'withdrawal',
        sourceType: 'realestate_commission',
        vaultId: targetVault.id,
        treasuryName: targetVault.name,
        staffUid: user?.uid || '',
        staffName: currentUserName,
        branch: payoutModal.branch || settings?.branchName || 'الفرع الرئيسي',
        amount: amt,
        paymentMethod: payoutForm.paymentMethod,
        date: payoutForm.date || todayIso,
        notes: `صرف عمولة وسيط عقاري: ${payoutModal.brokerName} — ${payoutModal.contractNo}`,
        recordedBy: currentUserName,
        createdAt: new Date().toISOString(),
      });
    }

    await saveAddonRecord('realestate_contracts', {
      ...payoutModal,
      commissionPaid: Math.round((Number(payoutModal.commissionPaid || 0) + amt) * 100) / 100,
    });
    setPayoutModal(null);
    showToast(t('تم صرف العمولة وترحيلها للمصاريف والربح والخسارة', 'Commission paid & synced'));
  };

  const handleSaveReExpense = async (e) => {
    e.preventDefault();
    if (!can.expenses) return showToast(t('ليس لديك صلاحية مصروفات العقارات', 'Permission denied'), 'error');
    const amt = Math.round(Number(expenseForm.amount || 0) * 100) / 100;
    if (!expenseForm.title.trim() || amt <= 0) return;

    const unit = units.find((u) => u.id === expenseForm.unitId);
    const proj = projects.find((p) => p.id === expenseForm.projectId);

    const savedExp = await saveExpense({
      title: `${expenseForm.title.trim()}${unit ? ` — ${unit.title}` : proj ? ` — ${proj.name}` : ''}`,
      category: expenseForm.category || 'مصروفات عقارية',
      amount: amt,
      paymentMethod: expenseForm.paymentMethod,
      date: expenseForm.date || todayIso,
      branch: expenseForm.branch || unit?.branch || settings?.branchName || 'الفرع الرئيسي',
      notes: expenseForm.notes.trim(),
      moduleSource: 'realestate',
      realEstateUnitId: unit?.id || '',
      realEstateProjectId: proj?.id || unit?.projectId || '',
    });

    if (!savedExp) return;

    if (expenseForm.withdrawFromVault && can.treasuryVault) {
      const targetVault = vaults.find((v) => v.id === expenseForm.vaultId) || vaults[0];
      await saveAddonRecord('treasury_remittances', {
        id: `tr-re-exp-${Date.now()}`,
        refNo: `RE-EXP-${String(Date.now()).slice(-5)}`,
        type: 'withdrawal',
        sourceType: 'realestate_expense',
        vaultId: targetVault.id,
        treasuryName: targetVault.name,
        staffUid: user?.uid || '',
        staffName: currentUserName,
        branch: expenseForm.branch || settings?.branchName || 'الفرع الرئيسي',
        amount: amt,
        paymentMethod: expenseForm.paymentMethod,
        date: expenseForm.date || todayIso,
        notes: `صرف مصروف عقاري: ${expenseForm.title.trim()}`,
        recordedBy: currentUserName,
        createdAt: new Date().toISOString(),
      });
    }

    setExpenseModal(false);
    setExpenseForm({
      title: '',
      category: 'صيانة وتشطيب عقارات',
      unitId: '',
      projectId: '',
      amount: '',
      paymentMethod: 'نقدي',
      withdrawFromVault: false,
      vaultId: 'vault-main',
      branch: settings?.branchName || 'الفرع الرئيسي',
      date: todayIso,
      notes: '',
    });
    showToast(t('تم تسجيل المصروف العقاري وربطه بالتقارير المالية', 'Real estate expense recorded'));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!can.settings) return showToast(t('ليس لديك صلاحية تخصيص صفحات العقارات', 'Permission denied'), 'error');
    const cleanPages = Array.from(new Set([...(cfgDraft.enabledPages || []), 'realestate-settings']));
    await updateSettings({
      realestateConfig: {
        enabledPages: cleanPages,
        contractPrefix: String(cfgDraft.contractPrefix || 'RE').trim() || 'RE',
        defaultBrokerPct: Math.max(0, Number(cfgDraft.defaultBrokerPct || 0)),
        defaultVaultMode: cfgDraft.defaultVaultMode || 'collector_due',
        defaultVaultId: cfgDraft.defaultVaultId || 'vault-main',
      },
    });
    showToast(t('تم حفظ إعدادات تشغيل صفحات العقارات وتطبيقها فوراً!', 'Real estate page settings saved!'));
  };

  const openNewContract = (type) => {
    const firstAvail = units.find((u) => u.status === 'available' || u.status === 'reserved') || units[0];
    setContractForm({
      contractType: type,
      unitId: firstAvail?.id || '',
      contactId: '',
      newCustomerName: '',
      newCustomerPhone: '',
      brokerId: '',
      commissionPct: String(settings?.realestateConfig?.defaultBrokerPct ?? 2.5),
      totalValue:
        type === 'lease'
          ? String(firstAvail?.rentMonthly || '')
          : String(firstAvail?.salePrice || ''),
      downPayment: '',
      startDate: todayIso,
      endDate: '',
      paymentCycle: 'شهري',
      scheduleInstallments: type === 'sale',
      installmentMonths: '12',
      paymentMethod: 'نقدي',
      collectorDueMode: settings?.realestateConfig?.defaultVaultMode || 'collector_due',
      vaultId: settings?.realestateConfig?.defaultVaultId || 'vault-main',
      notes: '',
    });
    setContractModal(true);
  };

  const toggleConfigPage = (pid) => {
    if (pid === 'realestate-settings') return;
    setCfgDraft((prev) => {
      const has = (prev.enabledPages || []).includes(pid);
      const next = has
        ? prev.enabledPages.filter((x) => x !== pid)
        : [...(prev.enabledPages || []), pid];
      return { ...prev, enabledPages: next };
    });
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Header + Linked Tools Quick Jumps */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl gradient-brand-rtl text-white flex items-center justify-center shadow-sm no-print shrink-0">
            <Building2 className="w-5 h-5" />
          </span>
          <div>
            <div className="hidden print:flex items-center justify-between gap-4 text-[11px] font-bold text-slate-600 mb-1">
              <span>{settings?.businessName || 'المغــــــربي كلاود'}</span>
              <span>{t('القائم بالطباعة:', 'Printed by:')} {currentUserName}</span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900">
              {t('نظام إدارة العقارات والاستثمار العقاري', 'Real Estate & Property Management')}
            </h1>
            <p className="text-[11px] text-slate-500 font-bold no-print">
              {t(
                'مربوط مباشرة مع العملاء، الأقساط، الخزينة وتصفية الموظفين، المصاريف، الأصول، وقائمة الربح والخسارة',
                'Linked directly to Contacts, Installments, Treasury, Expenses, Assets & Profit/Loss'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          {showBranchFilter ? (
            <select
              value={effectiveBranchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
            >
              {canViewAllBranches && <option value="all">{t('كل الفروع', 'All Branches')}</option>}
              {branchesList.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          ) : (
            <span className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
              {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
            </span>
          )}
          <button
            type="button"
            onClick={() => onSelectTab?.('treasury')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5" />
            {t('الخزينة', 'Treasury')}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab?.('profit-loss')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs font-black cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            {t('الربح / الخسارة', 'Profit & Loss')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-black cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {t('طباعة', 'Print')}
          </button>
        </div>
      </div>

      {/* Dynamic Enabled & Permitted Sub-Pages Switcher */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200/80 flex flex-wrap gap-1.5 no-print">
        {visibleSubpages.map((sp) => {
          const vKey = VIEW_FROM_TAB[sp.id];
          const active = view === vKey;
          return (
            <button
              key={sp.id}
              type="button"
              onClick={() => navigateView(vKey)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                active
                  ? 'gradient-brand-rtl text-white shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
              }`}
            >
              {t(sp.labelAr, sp.labelEn)}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* VIEW 1: DASHBOARD                                                 */}
      {/* ================================================================= */}
      {view === 'dashboard' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: t('إجمالي الوحدات', 'Total Units'), val: metrics.totalUnits, sub: `${metrics.availableCount} متاح`, cls: 'border-slate-200 bg-white text-slate-900' },
              { label: t('نسبة الإشغال', 'Occupancy'), val: `${metrics.occupancyPct}%`, sub: `${metrics.rentedCount} مؤجر • ${metrics.soldCount} مباع`, cls: 'border-indigo-200 bg-indigo-50/50 text-indigo-800' },
              { label: t('عقود البيع', 'Sales Contracts'), val: metrics.activeSaleCount, sub: formatMoney(metrics.totalSaleValue), cls: 'border-blue-200 bg-blue-50/50 text-blue-800' },
              { label: t('عقود الإيجار', 'Leases'), val: metrics.activeLeaseCount, sub: formatMoney(metrics.totalLeaseCollections), cls: 'border-purple-200 bg-purple-50/50 text-purple-800' },
              { label: t('المصروفات العقارية', 'RE Expenses'), val: formatMoney(metrics.totalExpenses), sub: `${metrics.scopedExpenses.length} بند مسجل`, cls: 'border-rose-200 bg-rose-50/50 text-rose-800' },
              { label: t('صافي ربح العقارات', 'Net RE Profit'), val: formatMoney(metrics.totalRealEstateProfit), sub: `${t('محصّل:', 'Cash In:')} ${formatMoney(metrics.totalCashInflow)}`, cls: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
            ].map((k, idx) => (
              <div key={idx} className={`rounded-2xl p-3.5 border shadow-xs ${k.cls}`}>
                <div className="text-[11px] font-bold text-slate-500">{k.label}</div>
                <div className="text-lg sm:text-xl font-black mt-1">{k.val}</div>
                <div className="text-[10px] font-bold text-slate-500 mt-0.5 truncate">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-slate-900">{t('إجراءات عقارية سريعة', 'Quick Real Estate Actions')}</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {can.unitsManage && (
                  <button
                    type="button"
                    onClick={() => {
                      setUnitForm({ id: '', code: '', title: '', projectId: projects[0]?.id || '', type: UNIT_TYPES[0], areaSqm: '120', floor: '1', rooms: '3', costPrice: '', salePrice: '', rentMonthly: '', branch: settings?.branchName || 'الفرع الرئيسي', status: 'available', linkToAssets: false, notes: '' });
                      setUnitModal(true);
                    }}
                    className="p-3 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50 text-start cursor-pointer"
                  >
                    <div className="font-black text-xs text-slate-900">+ {t('إضافة وحدة عقارية جديدة', 'Add Property Unit')}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{t('شقة / فيلا / محل / أرض', 'Apartment / Villa / Shop / Land')}</div>
                  </button>
                )}
                {can.salesManage && (
                  <button
                    type="button"
                    onClick={() => openNewContract('sale')}
                    className="p-3 rounded-xl border border-blue-200 hover:border-blue-400 bg-blue-50/50 text-start cursor-pointer"
                  >
                    <div className="font-black text-xs text-blue-800">+ {t('عقد بيع وتمليك جديد', 'New Sale Contract')}</div>
                    <div className="text-[10px] text-blue-600 mt-0.5">{t('يربط تلقائياً بالأقساط والخزينة', 'Links to Installments & Treasury')}</div>
                  </button>
                )}
                {can.leasesManage && (
                  <button
                    type="button"
                    onClick={() => openNewContract('lease')}
                    className="p-3 rounded-xl border border-purple-200 hover:border-purple-400 bg-purple-50/50 text-start cursor-pointer"
                  >
                    <div className="font-black text-xs text-purple-800">+ {t('عقد إيجار جديد', 'New Lease Contract')}</div>
                    <div className="text-[10px] text-purple-600 mt-0.5">{t('تحصيل إيجارات وربط بالربح والخسارة', 'Rent collection & P&L sync')}</div>
                  </button>
                )}
                {can.expenses && (
                  <button
                    type="button"
                    onClick={() => setExpenseModal(true)}
                    className="p-3 rounded-xl border border-rose-200 hover:border-rose-400 bg-rose-50/50 text-start cursor-pointer"
                  >
                    <div className="font-black text-xs text-rose-800">+ {t('تسجيل مصروف صيانة / تشطيب', 'Record Property Expense')}</div>
                    <div className="text-[10px] text-rose-600 mt-0.5">{t('يرحّل للمصاريف والخزينة فوراً', 'Syncs to Expenses & Vaults')}</div>
                  </button>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-slate-900">{t('أحدث التحصيلات العقارية', 'Latest Collections')}</h2>
                <button type="button" onClick={() => navigateView('reports')} className="text-xs font-bold text-blue-600 hover:underline cursor-pointer">
                  {t('عرض التقارير', 'View Reports')}
                </button>
              </div>
              {filteredCollections.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 font-bold">{t('لا توجد تحصيلات عقارية مسجلة حتى الآن', 'No real estate collections yet')}</div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {filteredCollections.slice(0, 6).map((col) => (
                    <div key={col.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-black text-slate-800 truncate">{col.customerName} — {col.unitTitle}</div>
                        <div className="text-[10px] text-slate-500">{col.receiptNo} • {col.date} • {col.paymentMethod}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-black text-emerald-700">{formatMoney(col.amount)}</span>
                        <button type="button" onClick={() => printCollectionReceipt(col)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer">
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: PROJECTS & UNITS                                          */}
      {/* ================================================================= */}
      {view === 'units' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                {t('المشاريع والأبراج والكمبوندات العقارية', 'Real Estate Projects & Towers')} ({filteredProjectsList.length})
              </h2>
              {can.unitsManage && (
                <button
                  type="button"
                  onClick={() => {
                    setProjForm({ id: '', name: '', code: '', location: '', branch: settings?.branchName || 'الفرع الرئيسي', floors: '5', completionPct: '100', linkToPm: true, notes: '' });
                    setProjModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('إضافة مشروع عقاري', 'Add Project')}
                </button>
              )}
            </div>
            {filteredProjectsList.length === 0 ? (
              <div className="text-xs text-slate-400 font-bold py-2">{t('لم يتم إضافة مشاريع عقارية بعد — يمكنك إضافة برج/كمبوند أو إضافة وحدات مستقلة مباشرة.', 'No projects yet.')}</div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredProjectsList.map((p) => {
                  const pUnits = units.filter((u) => u.projectId === p.id);
                  return (
                    <div key={p.id} className="rounded-2xl p-3.5 border border-slate-200 bg-slate-50/70 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-black text-sm text-slate-900">{p.name}</div>
                          <div className="text-[11px] text-slate-500 font-bold">{p.code} • <MapPin className="w-3 h-3 inline" /> {p.location || p.branch}</div>
                        </div>
                        {can.unitsManage && (
                          <div className="flex gap-1">
                            <button type="button" onClick={() => { setProjForm({ ...p, linkToPm: false }); setProjModal(true); }} className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => removeAddonRecord('realestate_projects', p.id)} className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                        <span>{t('الوحدات:', 'Units:')} {pUnits.length}</span>
                        <span>{t('الإنجاز:', 'Progress:')} {p.completionPct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('بحث بالكود أو اسم الوحدة...', 'Search unit...')}
                    className="ps-8 pe-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                  />
                </div>
                <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
                  <option value="all">{t('كل المشاريع', 'All Projects')}</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
                  <option value="all">{t('كل الحالات', 'All Statuses')}</option>
                  {Object.entries(UNIT_STATUS_META).map(([k, v]) => (
                    <option key={k} value={k}>{t(v.ar, v.en)}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2 no-print">
                <ExcelToolbar
                  fileName="realestate-units"
                  sheetName="الوحدات العقارية"
                  headers={['كود الوحدة', 'اسم الوحدة', 'المشروع', 'النوع', 'المساحة م2', 'سعر التكلفة', 'سعر البيع', 'الإيجار الشهري', 'الحالة', 'الفرع']}
                  rows={filteredUnits.map((u) => [
                    u.code || '',
                    u.title || '',
                    u.projectName || '',
                    u.type || '',
                    u.areaSqm || 0,
                    u.costPrice || 0,
                    u.salePrice || 0,
                    u.rentMonthly || 0,
                    UNIT_STATUS_META[u.status]?.ar || u.status,
                    u.branch || '',
                  ])}
                />
                {can.unitsManage && (
                  <button
                    type="button"
                    onClick={() => setBulkUnitPricingOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    {t('تسعير جماعي للوحدات', 'Bulk Unit Pricing')}
                  </button>
                )}
                {can.unitsManage && (
                  <button
                    type="button"
                    onClick={() => {
                      setUnitForm({ id: '', code: '', title: '', projectId: projects[0]?.id || '', type: UNIT_TYPES[0], areaSqm: '120', floor: '1', rooms: '3', costPrice: '', salePrice: '', rentMonthly: '', branch: settings?.branchName || 'الفرع الرئيسي', status: 'available', linkToAssets: false, notes: '' });
                      setUnitModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('إضافة وحدة عقارية', 'Add Unit')}
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 text-slate-600 font-black border-b border-slate-200">
                  <tr>
                    <th className="p-2.5 text-start">{t('الكود / الوحدة', 'Code & Unit')}</th>
                    <th className="p-2.5 text-start">{t('المشروع والنوع', 'Project & Type')}</th>
                    <th className="p-2.5 text-start">{t('المساحة / الطابق', 'Area / Floor')}</th>
                    <th className="p-2.5 text-end">{t('التكلفة', 'Cost')}</th>
                    <th className="p-2.5 text-end">{t('سعر البيع', 'Sale Price')}</th>
                    <th className="p-2.5 text-end">{t('الإيجار الشهري', 'Monthly Rent')}</th>
                    <th className="p-2.5 text-center">{t('الحالة', 'Status')}</th>
                    <th className="p-2.5 text-center no-print">{t('إجراءات', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUnits.length === 0 ? (
                    <tr><td colSpan={8} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد وحدات عقارية مطابقة', 'No units found')}</td></tr>
                  ) : (
                    filteredUnits.map((u) => {
                      const sm = UNIT_STATUS_META[u.status] || UNIT_STATUS_META.available;
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70">
                          <td className="p-2.5">
                            <div className="font-black text-slate-900">{u.title}</div>
                            <div className="text-[10px] text-slate-500 font-mono">{u.code} • {u.branch}</div>
                          </td>
                          <td className="p-2.5">
                            <div className="font-bold text-slate-800">{u.projectName}</div>
                            <div className="text-[10px] text-slate-500">{u.type}</div>
                          </td>
                          <td className="p-2.5 font-bold text-slate-700">{u.areaSqm} م² • طابق {u.floor}</td>
                          <td className="p-2.5 text-end font-bold text-slate-600">{formatMoney(u.costPrice || 0)}</td>
                          <td className="p-2.5 text-end font-black text-blue-700">{formatMoney(u.salePrice || 0)}</td>
                          <td className="p-2.5 text-end font-black text-purple-700">{formatMoney(u.rentMonthly || 0)}</td>
                          <td className="p-2.5 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black ${sm.cls}`}>{t(sm.ar, sm.en)}</span>
                          </td>
                          <td className="p-2.5 text-center no-print">
                            <div className="inline-flex items-center gap-1">
                              {can.unitsManage && (
                                <>
                                  <button type="button" onClick={() => { setUnitForm({ ...u, linkToAssets: false }); setUnitModal(true); }} className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                                  <button type="button" onClick={() => removeAddonRecord('realestate_units', u.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                                </>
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
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 3 & 4: SALES CONTRACTS OR LEASE CONTRACTS                    */}
      {/* ================================================================= */}
      {(view === 'sales' || view === 'leases') && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                {view === 'sales'
                  ? t('عقود البيع والتمليك والحجوزات (مربوطة بالأقساط والخزينة)', 'Real Estate Sales & Reservations')
                  : t('عقود الإيجار والتحصيل الدوري (مربوطة بالخزينة والربح والخسارة)', 'Real Estate Lease Contracts & Collections')}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('بحث برقم العقد / العميل / الوحدة...', 'Search contract...')}
                className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
              />
              {view === 'sales' && can.salesManage && (
                <>
                  <button type="button" onClick={() => openNewContract('reservation')} className="px-3.5 py-2 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black cursor-pointer">
                    + {t('حجز وعربون', 'Reservation')}
                  </button>
                  <button type="button" onClick={() => openNewContract('sale')} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer">
                    + {t('عقد بيع جديد', 'New Sale Contract')}
                  </button>
                </>
              )}
              {view === 'leases' && can.leasesManage && (
                <button type="button" onClick={() => openNewContract('lease')} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer">
                  + {t('عقد إيجار جديد', 'New Lease Contract')}
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 text-slate-600 font-black border-b border-slate-200">
                <tr>
                  <th className="p-2.5 text-start">{t('رقم العقد والنوع', 'Contract')}</th>
                  <th className="p-2.5 text-start">{t('الوحدة والعميل', 'Unit & Customer')}</th>
                  <th className="p-2.5 text-end">{t('القيمة / الإيجار', 'Contract Value')}</th>
                  <th className="p-2.5 text-end">{t('المحصّل', 'Collected')}</th>
                  <th className="p-2.5 text-end">{t('المتبقي', 'Remaining')}</th>
                  <th className="p-2.5 text-center">{t('التواريخ والحالة', 'Dates & Status')}</th>
                  <th className="p-2.5 text-center no-print">{t('إجراءات', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredContracts
                  .filter((c) => (view === 'sales' ? c.contractType === 'sale' || c.contractType === 'reservation' : c.contractType === 'lease'))
                  .map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="p-2.5">
                        <div className="font-black text-slate-900">{c.contractNo}</div>
                        <div className="text-[10px] font-bold text-slate-500">
                          {c.contractType === 'sale' ? 'بيع وتمليك' : c.contractType === 'reservation' ? 'حجز وعربون' : `إيجار (${c.paymentCycle})`}
                        </div>
                        {c.linkedInstallmentPlanId && (
                          <button type="button" onClick={() => onSelectTab?.('installments')} className="text-[10px] font-black text-indigo-600 hover:underline cursor-pointer">
                            مربوط بالأقساط ↗
                          </button>
                        )}
                      </td>
                      <td className="p-2.5">
                        <div className="font-black text-slate-800">{c.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-bold">{c.unitTitle}</div>
                      </td>
                      <td className="p-2.5 text-end font-black text-slate-900">{formatMoney(c.totalValue)}</td>
                      <td className="p-2.5 text-end font-black text-emerald-700">{formatMoney(c.paidAmount)}</td>
                      <td className="p-2.5 text-end font-black text-amber-700">{formatMoney(c.remainingAmount)}</td>
                      <td className="p-2.5 text-center">
                        <div className="text-[11px] font-bold text-slate-700">{c.startDate}{c.endDate ? ` ← ${c.endDate}` : ''}</div>
                        <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-black ${
                          c.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-700'
                            : c.status === 'reserved'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {c.status === 'cancelled' ? 'منتهي / ملغي' : c.status === 'reserved' ? 'محجوز' : 'ساري'}
                        </span>
                      </td>
                      <td className="p-2.5 text-center no-print">
                        <div className="inline-flex items-center gap-1">
                          {can.collect && c.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => {
                                setCollectModal(c);
                                setCollectForm({
                                  amount: c.contractType === 'lease' ? String(c.totalValue || '') : String(c.remainingAmount || ''),
                                  kind: c.contractType === 'lease' ? 'rent' : 'sale_payment',
                                  paymentMethod: 'نقدي',
                                  date: todayIso,
                                  collectorDueMode: settings?.realestateConfig?.defaultVaultMode || 'collector_due',
                                  vaultId: settings?.realestateConfig?.defaultVaultId || 'vault-main',
                                  notes: '',
                                });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer"
                            >
                              {t('تحصيل', 'Collect')}
                            </button>
                          )}
                          <button type="button" onClick={() => printContractSheet(c)} className="p-1.5 rounded-lg bg-slate-100 text-slate-700 cursor-pointer" title={t('طباعة العقد', 'Print Contract')}>
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          {c.status !== 'cancelled' && ((view === 'sales' && can.salesManage) || (view === 'leases' && can.leasesManage)) && (
                            <button type="button" onClick={() => handleReleaseContract(c)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer" title={t('إنهاء / إلغاء', 'Release')}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 5: BROKERS & COMMISSIONS                                     */}
      {/* ================================================================= */}
      {view === 'commissions' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-slate-900">{t('الوسطاء العقاريين (السماسرة)', 'Real Estate Brokers')} ({brokers.length})</h2>
              {can.commissions && (
                <button
                  type="button"
                  onClick={() => { setBrokerForm({ id: '', name: '', phone: '', agency: '', defaultPct: '2.5', notes: '' }); setBrokerModal(true); }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('إضافة وسيط عقاري', 'Add Broker')}
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {brokers.map((b) => (
                <div key={b.id} className="rounded-2xl p-3.5 border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-black text-xs text-slate-900">{b.name}</div>
                    <div className="text-[11px] text-slate-500 font-bold">{b.agency || 'وسيط حر'} • {b.phone || '—'} • {b.defaultPct}%</div>
                  </div>
                  {can.commissions && (
                    <button type="button" onClick={() => removeAddonRecord('realestate_brokers', b.id)} className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
            <h2 className="text-sm font-black text-slate-900">{t('مستحقات وصرف عمولات العقود (مربوطة بالمصاريف والخزينة)', 'Broker Commissions & Payouts')}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 text-slate-600 font-black border-b border-slate-200">
                  <tr>
                    <th className="p-2.5 text-start">{t('العقد والوحدة', 'Contract & Unit')}</th>
                    <th className="p-2.5 text-start">{t('الوسيط', 'Broker')}</th>
                    <th className="p-2.5 text-end">{t('نسبة %', 'Rate')}</th>
                    <th className="p-2.5 text-end">{t('العمولة المستحقة', 'Due')}</th>
                    <th className="p-2.5 text-end">{t('المدفوع', 'Paid')}</th>
                    <th className="p-2.5 text-end">{t('المتبقي', 'Remaining')}</th>
                    <th className="p-2.5 text-center no-print">{t('صرف', 'Payout')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredContracts.filter((c) => c.brokerName && Number(c.commissionAmount || 0) > 0).map((c) => {
                    const rem = Math.max(0, Math.round((Number(c.commissionAmount || 0) - Number(c.commissionPaid || 0)) * 100) / 100);
                    return (
                      <tr key={c.id}>
                        <td className="p-2.5 font-black text-slate-900">{c.contractNo} — {c.unitTitle}</td>
                        <td className="p-2.5 font-bold text-slate-700">{c.brokerName}</td>
                        <td className="p-2.5 text-end font-bold">{c.commissionPct}%</td>
                        <td className="p-2.5 text-end font-black text-slate-900">{formatMoney(c.commissionAmount)}</td>
                        <td className="p-2.5 text-end font-black text-emerald-700">{formatMoney(c.commissionPaid || 0)}</td>
                        <td className="p-2.5 text-end font-black text-rose-700">{formatMoney(rem)}</td>
                        <td className="p-2.5 text-center no-print">
                          {can.commissions && rem > 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPayoutModal(c);
                                setPayoutForm({ amount: String(rem), paymentMethod: 'نقدي', withdrawFromVault: can.treasuryVault, vaultId: vaults[0]?.id || 'vault-main', date: todayIso, notes: '' });
                              }}
                              className="px-3 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-black cursor-pointer"
                            >
                              {t('صرف عمولة', 'Pay')}
                            </button>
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
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 6: PROPERTY EXPENSES & MAINTENANCE                           */}
      {/* ================================================================= */}
      {view === 'expenses' && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-slate-900">{t('مصروفات وصيانة وتشطيب العقارات', 'Real Estate Expenses & Maintenance')}</h2>
              <p className="text-[11px] text-slate-500 font-bold">{t('تُرحّل تلقائياً لصفحة المصاريف، الخزينة، وحساب صافي الربح والخسارة', 'Synced directly with Expenses, Treasury Vaults & Profit & Loss')}</p>
            </div>
            {can.expenses && (
              <button
                type="button"
                onClick={() => setExpenseModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('تسجيل مصروف عقاري', 'Add Property Expense')}
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 text-slate-600 font-black border-b border-slate-200">
                <tr>
                  <th className="p-2.5 text-start">{t('التاريخ', 'Date')}</th>
                  <th className="p-2.5 text-start">{t('البند والتفاصيل', 'Description')}</th>
                  <th className="p-2.5 text-start">{t('الفئة والفرع', 'Category & Branch')}</th>
                  <th className="p-2.5 text-start">{t('طريقة الدفع', 'Method')}</th>
                  <th className="p-2.5 text-end">{t('المبلغ', 'Amount')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.scopedExpenses.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد مصروفات عقارية مسجلة', 'No real estate expenses recorded')}</td></tr>
                ) : (
                  metrics.scopedExpenses.map((ex) => (
                    <tr key={ex.id}>
                      <td className="p-2.5 font-bold text-slate-600">{ex.date}</td>
                      <td className="p-2.5 font-black text-slate-900">{ex.title || ex.description}</td>
                      <td className="p-2.5 font-bold text-slate-600">{ex.category} • {ex.branch}</td>
                      <td className="p-2.5 font-bold text-slate-700">{ex.paymentMethod}</td>
                      <td className="p-2.5 text-end font-black text-rose-700">{formatMoney(ex.amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 7: REAL ESTATE REPORTS & P&L BREAKDOWN                       */}
      {/* ================================================================= */}
      {view === 'reports' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-black text-slate-900">{t('التقرير المالي وربحية النشاط العقاري', 'Real Estate P&L & Financial Report')}</h2>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
              <ExcelToolbar
                fileName="realestate-profit-loss"
                sheetName="أرباح العقارات"
                headers={['البند', 'القيمة']}
                rows={[
                  ['إيرادات الإيجارات والحجوزات', metrics.totalLeaseCollections],
                  ['إجمالي قيمة عقود البيع النشطة', metrics.totalSaleValue],
                  ['تكلفة اقتناء/إنشاء الوحدات المباعة', metrics.totalSaleCostBasis],
                  ['مجمل ربح مبيعات العقارات', metrics.saleGrossProfit],
                  ['إجمالي المصروفات والعمولات العقارية', metrics.totalExpenses],
                  ['صافي الربح العقاري النهائي', metrics.totalRealEstateProfit],
                ]}
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
              <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-100 font-black text-sm text-emerald-800">{t('ملخص الإيرادات والمبيعات العقارية', 'Real Estate Revenues')}</div>
              <div className="divide-y divide-slate-100 text-xs p-2">
                <div className="px-3 py-2.5 flex justify-between"><span className="font-bold text-slate-600">{t('تحصيلات الإيجارات والعربون:', 'Rent & Deposit Collections:')}</span><b className="text-emerald-700">{formatMoney(metrics.totalLeaseCollections)}</b></div>
                <div className="px-3 py-2.5 flex justify-between"><span className="font-bold text-slate-600">{t('مبيعات العقارات التعاقدية:', 'Total Sale Contract Value:')}</span><b className="text-blue-700">{formatMoney(metrics.totalSaleValue)}</b></div>
                <div className="px-3 py-2.5 flex justify-between"><span className="font-bold text-slate-600">{t('المحصّل نقدياً/بنكياً من البيع:', 'Sale Cash Collected:')}</span><b className="text-slate-900">{formatMoney(metrics.totalSaleCollected)}</b></div>
                <div className="px-3 py-2.5 flex justify-between"><span className="font-bold text-slate-600">{t('أرباح البيع العقاري (بعد تكلفة الوحدة):', 'Gross Sale Profit:')}</span><b className="text-emerald-700">{formatMoney(metrics.saleGrossProfit)}</b></div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
              <div className="px-4 py-3 bg-rose-50 border-b border-rose-100 font-black text-sm text-rose-800">{t('التكاليف والمصروفات وصافي الربح', 'Costs, Expenses & Net Profit')}</div>
              <div className="divide-y divide-slate-100 text-xs p-2">
                <div className="px-3 py-2.5 flex justify-between"><span className="font-bold text-slate-600">{t('تكلفة الوحدات المباعة (Cost Basis):', 'Sold Unit Cost Basis:')}</span><b className="text-rose-700">{formatMoney(metrics.totalSaleCostBasis)}</b></div>
                <div className="px-3 py-2.5 flex justify-between"><span className="font-bold text-slate-600">{t('مصروفات الصيانة والعمولات المسجلة:', 'Property Expenses & Commissions:')}</span><b className="text-rose-700">{formatMoney(metrics.totalExpenses)}</b></div>
                <div className="px-3 py-2.5 flex justify-between"><span className="font-bold text-slate-600">{t('إجمالي عمولات الوسطاء المستحقة:', 'Total Broker Commissions:')}</span><b className="text-amber-700">{formatMoney(metrics.totalCommissionsDue)}</b></div>
                <div className="px-3 py-3 flex justify-between bg-emerald-50/70 rounded-xl mt-1"><span className="font-black text-slate-900">{t('صافي الربح / الخسارة العقارية:', 'Net Real Estate Profit:')}</span><b className={metrics.totalRealEstateProfit >= 0 ? 'text-emerald-700 text-sm' : 'text-rose-700 text-sm'}>{formatMoney(metrics.totalRealEstateProfit)}</b></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 8: ENABLED PAGES & SYSTEM CONFIGURATION                      */}
      {/* ================================================================= */}
      {view === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-5">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Settings className="w-4 h-4 text-blue-600" />
              {t('تخصيص وتشغيل صفحات قسم العقارات', 'Configure Enabled Real Estate Pages')}
            </h2>
            <p className="text-xs text-slate-500 font-bold mt-1">
              {t(
                'اختر الصفحات التي تريد تشغيلها وإظهارها في القائمة الجانبية لنشاطك العقاري (مع تطبيق صلاحيات كل موظف تلقائياً).',
                'Select which sub-pages of Real Estate are active and visible in the sidebar for your business.'
              )}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {REALESTATE_SUBPAGES.map((sp) => {
              const checked = (cfgDraft.enabledPages || []).includes(sp.id);
              const lockedByAdmin = Array.isArray(planAccess.sub?.realestatePages) && !planAccess.sub.realestatePages.includes(sp.id);
              const isSettingsPage = sp.id === 'realestate-settings';
              return (
                <label
                  key={sp.id}
                  className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs font-bold cursor-pointer ${
                    lockedByAdmin
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                      : checked
                      ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <span className="truncate">{t(sp.labelAr, sp.labelEn)}</span>
                  <input
                    type="checkbox"
                    checked={checked && !lockedByAdmin}
                    disabled={lockedByAdmin || isSettingsPage || !can.settings}
                    onChange={() => toggleConfigPage(sp.id)}
                    className="rounded text-emerald-600"
                  />
                </label>
              );
            })}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('بادئة أرقام العقود:', 'Contract Prefix:')}</label>
              <input
                value={cfgDraft.contractPrefix}
                onChange={(e) => setCfgDraft((p) => ({ ...p, contractPrefix: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('نسبة السمسرة الافتراضية (%):', 'Default Broker %:')}</label>
              <input
                type="number"
                step="0.1"
                value={cfgDraft.defaultBrokerPct}
                onChange={(e) => setCfgDraft((p) => ({ ...p, defaultBrokerPct: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('توجيه التحصيل الافتراضي:', 'Default Collection Mode:')}</label>
              <select
                value={cfgDraft.defaultVaultMode}
                onChange={(e) => setCfgDraft((p) => ({ ...p, defaultVaultMode: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              >
                <option value="collector_due">{t('عهدة الموظف لتوريدها للخزينة', 'Collector Custody (Due to Treasury)')}</option>
                <option value="direct_vault">{t('إيداع مباشر في الخزينة', 'Direct Deposit to Vault')}</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('الخزينة الافتراضية:', 'Default Vault:')}</label>
              <select
                value={cfgDraft.defaultVaultId}
                onChange={(e) => setCfgDraft((p) => ({ ...p, defaultVaultId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              >
                {vaults.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
          </div>

          {can.settings && (
            <button type="submit" className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-black text-xs shadow-sm cursor-pointer">
              {t('حفظ وتشغيل الصفحات المختارة', 'Save & Apply Real Estate Settings')}
            </button>
          )}
        </form>
      )}

      {/* ================================================================= */}
      {/* MODALS                                                            */}
      {/* ================================================================= */}
      {projModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveProject} className="bg-white rounded-3xl max-w-lg w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-sm">{t('بيانات المشروع / البرج العقاري', 'Real Estate Project')}</h3>
              <button type="button" onClick={() => setProjModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <input required placeholder={t('اسم المشروع / البرج *', 'Project Name *')} value={projForm.name} onChange={(e) => setProjForm((p) => ({ ...p, name: e.target.value }))} className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input placeholder={t('الكود (اختياري)', 'Code')} value={projForm.code} onChange={(e) => setProjForm((p) => ({ ...p, code: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input placeholder={t('الموقع / العنوان', 'Location')} value={projForm.location} onChange={(e) => setProjForm((p) => ({ ...p, location: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <select value={projForm.branch} onChange={(e) => setProjForm((p) => ({ ...p, branch: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
              <input type="number" min="0" max="100" placeholder={t('نسبة الإنجاز %', 'Completion %')} value={projForm.completionPct} onChange={(e) => setProjForm((p) => ({ ...p, completionPct: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            {!projForm.id && (
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={projForm.linkToPm} onChange={(e) => setProjForm((p) => ({ ...p, linkToPm: e.target.checked }))} />
                {t('ربط المشروع تلقائياً في إدارة المشاريع (PM)', 'Link with Projects Management (PM)')}
              </label>
            )}
            <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-black text-xs cursor-pointer">{t('حفظ المشروع', 'Save Project')}</button>
          </form>
        </div>
      )}

      {unitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveUnit} className="bg-white rounded-3xl max-w-xl w-full p-5 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-sm">{t('بيانات الوحدة العقارية', 'Property Unit Details')}</h3>
              <button type="button" onClick={() => setUnitModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              <input required placeholder={t('اسم/عنوان الوحدة (مثلاً: شقة 402 بحري) *', 'Unit Title *')} value={unitForm.title} onChange={(e) => setUnitForm((p) => ({ ...p, title: e.target.value }))} className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input placeholder={t('كود الوحدة', 'Unit Code')} value={unitForm.code} onChange={(e) => setUnitForm((p) => ({ ...p, code: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <select value={unitForm.projectId} onChange={(e) => setUnitForm((p) => ({ ...p, projectId: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="">{t('وحدة مستقلة (بدون مشروع)', 'Standalone Unit')}</option>
                {projects.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
              </select>
              <select value={unitForm.type} onChange={(e) => setUnitForm((p) => ({ ...p, type: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {UNIT_TYPES.map((tp) => <option key={tp} value={tp}>{tp}</option>)}
              </select>
              <input type="number" placeholder={t('المساحة بالمتر م²', 'Area (m2)')} value={unitForm.areaSqm} onChange={(e) => setUnitForm((p) => ({ ...p, areaSqm: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input type="number" placeholder={t('تكلفة الاستحواذ / البناء', 'Cost Price')} value={unitForm.costPrice} onChange={(e) => setUnitForm((p) => ({ ...p, costPrice: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input type="number" placeholder={t('سعر البيع المستهدف', 'Sale Price')} value={unitForm.salePrice} onChange={(e) => setUnitForm((p) => ({ ...p, salePrice: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input type="number" placeholder={t('قيمة الإيجار الشهري', 'Monthly Rent')} value={unitForm.rentMonthly} onChange={(e) => setUnitForm((p) => ({ ...p, rentMonthly: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <select value={unitForm.branch} onChange={(e) => setUnitForm((p) => ({ ...p, branch: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
              <select value={unitForm.status} onChange={(e) => setUnitForm((p) => ({ ...p, status: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {Object.entries(UNIT_STATUS_META).map(([k, v]) => <option key={k} value={k}>{t(v.ar, v.en)}</option>)}
              </select>
            </div>
            {!unitForm.id && (
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={unitForm.linkToAssets} onChange={(e) => setUnitForm((p) => ({ ...p, linkToAssets: e.target.checked }))} />
                {t('إدراج الوحدة في سجل الأصول الثابتة (Assets)', 'Add to Fixed Assets Registry')}
              </label>
            )}
            <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-black text-xs cursor-pointer">{t('حفظ الوحدة العقارية', 'Save Unit')}</button>
          </form>
        </div>
      )}

      {contractModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateContract} className="bg-white rounded-3xl max-w-2xl w-full p-5 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-sm">
                {contractForm.contractType === 'sale' ? t('إبرام عقد بيع وتمليك عقاري', 'New Real Estate Sale Contract') : contractForm.contractType === 'reservation' ? t('تسجيل حجز وعربون وحدة', 'New Unit Reservation') : t('إبرام عقد إيجار عقاري', 'New Lease Contract')}
              </h3>
              <button type="button" onClick={() => setContractModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-500 mb-1">{t('الوحدة العقارية *', 'Property Unit *')}</label>
                <select
                  required
                  value={contractForm.unitId}
                  onChange={(e) => {
                    const u = units.find((x) => x.id === e.target.value);
                    setContractForm((p) => ({
                      ...p,
                      unitId: e.target.value,
                      totalValue: u ? String(p.contractType === 'lease' ? u.rentMonthly || '' : u.salePrice || '') : p.totalValue,
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="">{t('اختر الوحدة...', 'Choose unit...')}</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>{u.title} ({u.code}) — {UNIT_STATUS_META[u.status]?.ar}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('اختيار عميل مسجل', 'Existing Customer')}</label>
                <select value={contractForm.contactId} onChange={(e) => setContractForm((p) => ({ ...p, contactId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="">{t('+ أو أدخل عميلاً جديداً بالخانة المجاورة', '+ Or type new customer')}</option>
                  {customersList.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.phone || '—'})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input placeholder={t('اسم عميل جديد', 'New customer')} value={contractForm.newCustomerName} onChange={(e) => setContractForm((p) => ({ ...p, newCustomerName: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
                <input placeholder={t('هاتف العميل', 'Phone')} value={contractForm.newCustomerPhone} onChange={(e) => setContractForm((p) => ({ ...p, newCustomerPhone: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{contractForm.contractType === 'lease' ? t('قيمة الإيجار الدوري *', 'Periodic Rent *') : t('إجمالي سعر التعاقد *', 'Contract Value *')}</label>
                <input required type="number" step="0.01" value={contractForm.totalValue} onChange={(e) => setContractForm((p) => ({ ...p, totalValue: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('المبلغ المدفوع الآن (مقدم / عربون / أول دفعة)', 'Initial Paid Now')}</label>
                <input type="number" step="0.01" value={contractForm.downPayment} onChange={(e) => setContractForm((p) => ({ ...p, downPayment: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('تاريخ البداية', 'Start Date')}</label>
                <input type="date" value={contractForm.startDate} onChange={(e) => setContractForm((p) => ({ ...p, startDate: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('تاريخ الانتهاء / التجديد (اختياري)', 'End Date')}</label>
                <input type="date" value={contractForm.endDate} onChange={(e) => setContractForm((p) => ({ ...p, endDate: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('الوسيط العقاري (اختياري)', 'Broker (Optional)')}</label>
                <select value={contractForm.brokerId} onChange={(e) => {
                  const br = brokers.find((b) => b.id === e.target.value);
                  setContractForm((p) => ({ ...p, brokerId: e.target.value, commissionPct: br ? String(br.defaultPct) : p.commissionPct }));
                }} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="">{t('مباشر (بدون وسيط)', 'Direct (No Broker)')}</option>
                  {brokers.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.defaultPct}%)</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('نسبة العمولة %', 'Commission %')}</label>
                <input type="number" step="0.1" value={contractForm.commissionPct} onChange={(e) => setContractForm((p) => ({ ...p, commissionPct: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('طريقة التحصيل', 'Payment Method')}</label>
                <select value={contractForm.paymentMethod} onChange={(e) => setContractForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">{t('توجيه المبلغ في الخزينة', 'Treasury Routing')}</label>
                <select value={contractForm.collectorDueMode} onChange={(e) => setContractForm((p) => ({ ...p, collectorDueMode: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="collector_due">{t('عهدة الموظف المحصل (مستحق للخزينة)', 'Collector Custody (Due)')}</option>
                  {can.treasuryVault && <option value="direct_vault">{t('إيداع فوري في الخزينة المختارة', 'Direct Vault Deposit')}</option>}
                </select>
              </div>
              {contractForm.collectorDueMode === 'direct_vault' && can.treasuryVault && (
                <div className="sm:col-span-2">
                  <select value={contractForm.vaultId} onChange={(e) => setContractForm((p) => ({ ...p, vaultId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/40 font-bold">
                    {vaults.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                </div>
              )}
              {contractForm.contractType === 'sale' && can.installmentsMod && (
                <div className="sm:col-span-2 bg-indigo-50/70 border border-indigo-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-black text-indigo-900 cursor-pointer">
                    <input type="checkbox" checked={contractForm.scheduleInstallments} onChange={(e) => setContractForm((p) => ({ ...p, scheduleInstallments: e.target.checked }))} />
                    {t('جدولة المبلغ المتبقي تلقائياً في نظام الأقساط', 'Auto-schedule remaining in Installments')}
                  </label>
                  {contractForm.scheduleInstallments && (
                    <div className="flex items-center gap-1.5">
                      <span>{t('عدد الأشهر:', 'Months:')}</span>
                      <input type="number" min="1" max="120" value={contractForm.installmentMonths} onChange={(e) => setContractForm((p) => ({ ...p, installmentMonths: e.target.value }))} className="w-16 px-2 py-1 rounded-lg border border-indigo-300 bg-white font-black text-center" />
                    </div>
                  )}
                </div>
              )}
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-black text-xs cursor-pointer">{t('حفظ وإبرام العقد', 'Create Contract')}</button>
          </form>
        </div>
      )}

      {collectModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCollectPayment} className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-sm">{t('تحصيل دفعة / إيجار عقاري', 'Collect Real Estate Payment')}</h3>
              <button type="button" onClick={() => setCollectModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-xs font-bold text-slate-600">{collectModal.customerName} — {collectModal.unitTitle}</div>
            <div className="space-y-2.5 text-xs">
              <input required type="number" step="0.01" placeholder={t('المبلغ المحصّل *', 'Amount *')} value={collectForm.amount} onChange={(e) => setCollectForm((p) => ({ ...p, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
              <div className="grid grid-cols-2 gap-2">
                <select value={collectForm.paymentMethod} onChange={(e) => setCollectForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                </select>
                <input type="date" value={collectForm.date} onChange={(e) => setCollectForm((p) => ({ ...p, date: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <select value={collectForm.collectorDueMode} onChange={(e) => setCollectForm((p) => ({ ...p, collectorDueMode: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="collector_due">{t('عهدة الموظف (يظهر كمستحق في تقرير الخزينة)', 'Collector Custody (Due)')}</option>
                {can.treasuryVault && <option value="direct_vault">{t('توريد مباشر في الخزينة', 'Direct Vault Deposit')}</option>}
              </select>
              {collectForm.collectorDueMode === 'direct_vault' && can.treasuryVault && (
                <select value={collectForm.vaultId} onChange={(e) => setCollectForm((p) => ({ ...p, vaultId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/40 font-bold">
                  {vaults.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              )}
              <input placeholder={t('ملاحظات (اختياري)', 'Notes')} value={collectForm.notes} onChange={(e) => setCollectForm((p) => ({ ...p, notes: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-black text-xs cursor-pointer">{t('تحصيل وطباعة الإيصال', 'Collect & Print Receipt')}</button>
          </form>
        </div>
      )}

      {brokerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveBroker} className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-sm">{t('إضافة وسيط عقاري', 'Add Broker')}</h3>
              <button type="button" onClick={() => setBrokerModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2.5 text-xs">
              <input required placeholder={t('اسم الوسيط *', 'Broker Name *')} value={brokerForm.name} onChange={(e) => setBrokerForm((p) => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input placeholder={t('الهاتف', 'Phone')} value={brokerForm.phone} onChange={(e) => setBrokerForm((p) => ({ ...p, phone: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input placeholder={t('الشركة / المكتب العقاري', 'Agency')} value={brokerForm.agency} onChange={(e) => setBrokerForm((p) => ({ ...p, agency: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input type="number" step="0.1" placeholder={t('نسبة العمولة الافتراضية %', 'Default %')} value={brokerForm.defaultPct} onChange={(e) => setBrokerForm((p) => ({ ...p, defaultPct: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-black text-xs cursor-pointer">{t('حفظ الوسيط', 'Save Broker')}</button>
          </form>
        </div>
      )}

      {payoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handlePayCommission} className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-sm">{t('صرف عمولة وسيط عقاري', 'Pay Broker Commission')}</h3>
              <button type="button" onClick={() => setPayoutModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-xs font-bold text-slate-600">{payoutModal.brokerName} — {payoutModal.contractNo}</div>
            <div className="space-y-2.5 text-xs">
              <input required type="number" step="0.01" value={payoutForm.amount} onChange={(e) => setPayoutForm((p) => ({ ...p, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
              <div className="grid grid-cols-2 gap-2">
                <select value={payoutForm.paymentMethod} onChange={(e) => setPayoutForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                </select>
                <input type="date" value={payoutForm.date} onChange={(e) => setPayoutForm((p) => ({ ...p, date: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              {can.treasuryVault && (
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={payoutForm.withdrawFromVault} onChange={(e) => setPayoutForm((p) => ({ ...p, withdrawFromVault: e.target.checked }))} />
                  {t('خصم المبلغ من رصيد الخزينة تلقائياً', 'Withdraw from Treasury Vault')}
                </label>
              )}
              {payoutForm.withdrawFromVault && can.treasuryVault && (
                <select value={payoutForm.vaultId} onChange={(e) => setPayoutForm((p) => ({ ...p, vaultId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {vaults.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              )}
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-black text-xs cursor-pointer">{t('تأكيد الصرف وترحيله للمصاريف', 'Confirm Payout')}</button>
          </form>
        </div>
      )}

      {expenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveReExpense} className="bg-white rounded-3xl max-w-lg w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-sm">{t('تسجيل مصروف / صيانة عقارية', 'Record Real Estate Expense')}</h3>
              <button type="button" onClick={() => setExpenseModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              <input required placeholder={t('بيان المصروف *', 'Expense Description *')} value={expenseForm.title} onChange={(e) => setExpenseForm((p) => ({ ...p, title: e.target.value }))} className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <select value={expenseForm.category} onChange={(e) => setExpenseForm((p) => ({ ...p, category: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="صيانة وتشطيب عقارات">{t('صيانة وتشطيب عقارات', 'Maintenance & Finishing')}</option>
                <option value="مرافق وحراسة عقارية">{t('مرافق وحراسة عقارية', 'Utilities & Security')}</option>
                <option value="مصروفات عقارية">{t('مصروفات عقارية عامة', 'General Property Expense')}</option>
                <option value="تسويق عقاري">{t('تسويق عقاري', 'Real Estate Marketing')}</option>
              </select>
              <input required type="number" step="0.01" placeholder={t('المبلغ *', 'Amount *')} value={expenseForm.amount} onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-black" />
              <select value={expenseForm.unitId} onChange={(e) => setExpenseForm((p) => ({ ...p, unitId: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="">{t('وحدة عقارية (اختياري)', 'Unit (Optional)')}</option>
                {units.map((u) => <option key={u.id} value={u.id}>{u.title} ({u.code})</option>)}
              </select>
              <select value={expenseForm.branch} onChange={(e) => setExpenseForm((p) => ({ ...p, branch: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
              <select value={expenseForm.paymentMethod} onChange={(e) => setExpenseForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
              </select>
              <input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm((p) => ({ ...p, date: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              {can.treasuryVault && (
                <label className="sm:col-span-2 flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={expenseForm.withdrawFromVault} onChange={(e) => setExpenseForm((p) => ({ ...p, withdrawFromVault: e.target.checked }))} />
                  {t('خصم المبلغ مباشرة من الخزينة المختارة', 'Withdraw from Treasury Vault')}
                </label>
              )}
              {expenseForm.withdrawFromVault && can.treasuryVault && (
                <select value={expenseForm.vaultId} onChange={(e) => setExpenseForm((p) => ({ ...p, vaultId: e.target.value }))} className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {vaults.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              )}
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-black text-xs cursor-pointer">{t('حفظ المصروف وربطه بالربح والخسارة', 'Save Expense')}</button>
          </form>
        </div>
      )}

      <BulkPricingModal
        open={bulkUnitPricingOpen}
        onClose={() => setBulkUnitPricingOpen(false)}
        titleAr="التسعير الجماعي للوحدات العقارية"
        titleEn="Bulk Real Estate Units Pricing"
        items={units || []}
        initialSelectedIds={
          filteredUnits.length < (units || []).length
            ? filteredUnits.map((u) => u.id)
            : null
        }
        priceFields={[
          { key: 'salePrice', labelAr: 'سعر البيع', labelEn: 'Sale Price', baseCostKey: 'costPrice' },
          { key: 'costPrice', labelAr: 'التكلفة التقديرية', labelEn: 'Estimated Cost', baseCostKey: 'costPrice' },
          { key: 'rentMonthly', labelAr: 'الإيجار الشهري', labelEn: 'Monthly Rent' },
        ]}
        getName={(u) => (u?.title ? `${u.title}${u.code ? ` (${u.code})` : ''}` : u?.code || 'وحدة عقارية')}
        getCategory={(u) => u?.type || 'عقار'}
        onApplyBatch={async (updatedUnits) => {
          for (const u of updatedUnits) {
            await saveAddonRecord('realestate_units', { ...u, updatedAt: new Date().toISOString() });
          }
          return updatedUnits.length;
        }}
      />
    </div>
  );
}
