import React, { useEffect, useMemo, useState } from 'react';
import {
  Sun,
  Calculator,
  MapPin,
  FileSignature,
  Wrench,
  Activity,
  Banknote,
  BarChart3,
  Settings,
  Plus,
  Search,
  Printer,
  Trash2,
  Edit3,
  BatteryCharging,
  Zap,
  ShieldCheck,
  Wallet,
  TrendingUp,
  Leaf,
  CheckCircle2,
  Package,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { getPlanAccessContext, SOLAR_SUBPAGES } from '../utils/planAccess';
import { escapeHtml } from '../utils/safeHtml';
import { getBranchScope } from '../utils/branchAccess';

const VIEW_FROM_TAB = {
  'solar-dashboard': 'dashboard',
  'solar-calculator': 'calculator',
  'solar-sites': 'sites',
  'solar-projects': 'projects',
  'solar-maintenance': 'maintenance',
  'solar-monitoring': 'monitoring',
  'solar-expenses': 'expenses',
  'solar-reports': 'reports',
  'solar-settings': 'settings',
};

const TAB_FROM_VIEW = {
  dashboard: 'solar-dashboard',
  calculator: 'solar-calculator',
  sites: 'solar-sites',
  projects: 'solar-projects',
  maintenance: 'solar-maintenance',
  monitoring: 'solar-monitoring',
  expenses: 'solar-expenses',
  reports: 'solar-reports',
  settings: 'solar-settings',
};

const SYSTEM_TYPES = [
  { id: 'hybrid', ar: 'هايبرد (متصل بالشبكة + بطاريات)', en: 'Hybrid (Grid + Battery)' },
  { id: 'offgrid', ar: 'منفصل تماماً (أوف جريد ببطاريات)', en: 'Off-Grid (Standalone)' },
  { id: 'ongrid', ar: 'متصل بالشبكة (أون جريد بدون بطاريات)', en: 'On-Grid (Net Metering)' },
  { id: 'agri_pump', ar: 'ري زراعي / غاطس طاقة شمسية', en: 'Solar Agricultural Pump' },
];

const QUICK_APPLIANCES = [
  { name: 'مكيف سبليت 1.5 حصان (إنفرتر)', watts: 1100, qty: 1, dayHours: 6, nightHours: 4 },
  { name: 'ثلاجة منزلية', watts: 180, qty: 1, dayHours: 10, nightHours: 8 },
  { name: 'غاطس بئر زراعي 10 حصان', watts: 7500, qty: 1, dayHours: 7, nightHours: 0 },
  { name: 'إضاءة LED وتلفاز وراوتر', watts: 220, qty: 1, dayHours: 4, nightHours: 6 },
  { name: 'موتور مياه 1 حصان', watts: 750, qty: 1, dayHours: 2, nightHours: 1 },
];

const PROJECT_STATUS_META = {
  quoted: { ar: 'عرض سعر', en: 'Quoted', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  installing: { ar: 'قيد التركيب والتشغيل', en: 'Installing', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  active: { ar: 'تعمل وتنتج (مفعّلة)', en: 'Active & Generating', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  cancelled: { ar: 'ملغي', en: 'Cancelled', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
};

const PAYMENT_METHODS = ['نقدي', 'تحويل بنكي', 'شيك', 'إنستاباي', 'فودافون كاش', 'بطاقة'];

export function SolarEnergyPage({ initialView = 'solar-dashboard', onSelectTab }) {
  const {
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    contacts,
    products,
    expenses,
    addonData,
    saveContact,
    saveProduct,
    saveExpense,
    saveInstallmentPlan,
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
      calculator: admin || hasPermission('solar.calculator'),
      sitesManage: admin || hasPermission('solar.sites_manage'),
      projectsManage: admin || hasPermission('solar.projects_manage'),
      collect: admin || hasPermission('solar.collect'),
      maintenance: admin || hasPermission('solar.maintenance'),
      monitoring: admin || hasPermission('solar.monitoring'),
      expenses: admin || hasPermission('solar.expenses'),
      reports: admin || hasPermission('solar.reports'),
      settings: admin || hasPermission('solar.settings'),
      inventoryUpdate: admin || hasPermission('product.update'),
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
    const targetTab = TAB_FROM_VIEW[nextView] || 'solar-dashboard';
    setView(nextView);
    if (typeof onSelectTab === 'function') onSelectTab(targetTab);
  };

  const visibleSubpages = useMemo(
    () => SOLAR_SUBPAGES.filter((sp) => planAccess.checkTabAccess(sp.id).allowed),
    [planAccess]
  );

  // Addon Streams
  const sites = useMemo(
    () => (Array.isArray(addonData?.solar_sites) ? addonData.solar_sites : []),
    [addonData?.solar_sites]
  );
  const solarProjects = useMemo(
    () => (Array.isArray(addonData?.solar_projects) ? addonData.solar_projects : []),
    [addonData?.solar_projects]
  );
  const solarCollections = useMemo(
    () => (Array.isArray(addonData?.solar_collections) ? addonData.solar_collections : []),
    [addonData?.solar_collections]
  );
  const solarMaintenance = useMemo(
    () => (Array.isArray(addonData?.solar_maintenance) ? addonData.solar_maintenance : []),
    [addonData?.solar_maintenance]
  );
  const vaults = useMemo(() => {
    const saved = Array.isArray(addonData?.treasuries) ? addonData.treasuries : [];
    const hasMain = saved.some((v) => v.id === 'vault-main');
    return hasMain
      ? saved
      : [{ id: 'vault-main', name: 'الخزينة الرئيسية', branch: settings?.branchName || 'الفرع الرئيسي', openingBalance: 0 }, ...saved];
  }, [addonData?.treasuries, settings?.branchName]);

  const allBranches = useMemo(() => {
    const s = new Set([settings?.branchName || 'الفرع الرئيسي']);
    (addonData?.branches || []).forEach((b) => b?.name && s.add(b.name));
    return Array.from(s);
  }, [settings?.branchName, addonData?.branches]);

  const customersList = useMemo(
    () => (contacts || []).filter((c) => c.type !== 'supplier'),
    [contacts]
  );

  const solarExpenses = useMemo(
    () =>
      (expenses || []).filter(
        (ex) =>
          ex.moduleSource === 'solar' ||
          String(ex.category || '').includes('طاقة شمسية') ||
          String(ex.category || '').includes('تركيبات شمسية')
      ),
    [expenses]
  );

  // Filters
  const [branchFilter, setBranchFilter] = useState('all');
  const [search, setSearch] = useState('');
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

  const filteredSitesList = useMemo(
    () => sites.filter((st) => matchBranch(st.branch)),
    [sites, effectiveBranchFilter, canViewAllBranches]
  );
  const filteredMaintList = useMemo(
    () => solarMaintenance.filter((m) => matchBranch(m.branch)),
    [solarMaintenance, effectiveBranchFilter, canViewAllBranches]
  );

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return solarProjects.filter((p) => {
      if (!matchBranch(p.branch)) return false;
      if (dateFrom && (p.startDate || '') < dateFrom) return false;
      if (dateTo && (p.startDate || '') > dateTo) return false;
      if (q) {
        const hay = `${p.contractNo || ''} ${p.title || ''} ${p.customerName || ''} ${p.inverterSerial || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [solarProjects, effectiveBranchFilter, canViewAllBranches, dateFrom, dateTo, search]);

  const filteredCollections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return solarCollections.filter((c) => {
      if (!matchBranch(c.branch)) return false;
      if (dateFrom && (c.date || '') < dateFrom) return false;
      if (dateTo && (c.date || '') > dateTo) return false;
      if (q) {
        const hay = `${c.receiptNo || ''} ${c.contractNo || ''} ${c.customerName || ''} ${c.projectTitle || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [solarCollections, effectiveBranchFilter, canViewAllBranches, dateFrom, dateTo, search]);

  const metrics = useMemo(() => {
    const activeProjs = filteredProjects.filter((p) => p.status !== 'cancelled');
    const totalKwp = Math.round(activeProjs.reduce((s, p) => s + Number(p.capacityKwp || 0), 0) * 100) / 100;
    const totalContractVal = Math.round(activeProjs.reduce((s, p) => s + Number(p.totalValue || 0), 0) * 100) / 100;
    const totalCostBasis = Math.round(activeProjs.reduce((s, p) => s + Number(p.costBasis || 0), 0) * 100) / 100;
    const grossProjectProfit = Math.round((totalContractVal - totalCostBasis) * 100) / 100;

    const totalMaintRev = Math.round(
      filteredCollections.filter((c) => c.kind === 'maintenance').reduce((s, c) => s + Number(c.amount || 0), 0) * 100
    ) / 100;
    const totalCashCollected = Math.round(
      filteredCollections.reduce((s, c) => s + Number(c.amount || 0), 0) * 100
    ) / 100;

    const scopedExpenses = solarExpenses.filter(
      (ex) => matchBranch(ex.branch) && (!dateFrom || (ex.date || '') >= dateFrom) && (!dateTo || (ex.date || '') <= dateTo)
    );
    const totalExpenses = Math.round(scopedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0) * 100) / 100;
    const netSolarProfit = Math.round((grossProjectProfit + totalMaintRev - totalExpenses) * 100) / 100;

    // Estimated clean energy metrics across installed active plants
    const sunHours = Number(settings?.solarConfig?.defaultSunHours ?? 5.5);
    const monthlyKwhEst = Math.round(totalKwp * sunHours * 30 * 0.8);
    const co2SavedTonsYr = Math.round(((monthlyKwhEst * 12 * 0.00045) * 100)) / 100;

    return {
      projectCount: activeProjs.length,
      activeStationsCount: activeProjs.filter((p) => p.status === 'active').length,
      totalKwp,
      totalContractVal,
      totalCostBasis,
      grossProjectProfit,
      totalMaintRev,
      totalCashCollected,
      totalExpenses,
      netSolarProfit,
      monthlyKwhEst,
      co2SavedTonsYr,
      scopedExpenses,
    };
  }, [filteredProjects, filteredCollections, solarExpenses, branchFilter, dateFrom, dateTo, settings?.solarConfig?.defaultSunHours]);

  // =========================================================================
  // SOLAR ENGINEERING CALCULATOR STATE & LIVE SIZING MATH
  // =========================================================================
  const [calcLoads, setCalcLoads] = useState([
    { id: 'l1', name: 'إضاءة وتشغيل منزلي', watts: 350, qty: 1, dayHours: 5, nightHours: 5 },
    { id: 'l2', name: 'ثلاجة إنفرتر', watts: 180, qty: 1, dayHours: 10, nightHours: 8 },
  ]);
  const [newLoad, setNewLoad] = useState({ name: '', watts: '', qty: '1', dayHours: '5', nightHours: '3' });
  const [calcParams, setCalcParams] = useState({
    systemType: 'hybrid',
    sunHours: String(settings?.solarConfig?.defaultSunHours ?? 5.5),
    panelWatt: '585',
    batteryType: 'lithium_48v',
    batteryUnitAh: '100',
    kwhTariff: String(settings?.solarConfig?.defaultKwhTariff ?? 2.2),
    estSystemPrice: '',
  });

  const calcResult = useMemo(() => {
    const peakLoadW = calcLoads.reduce((s, l) => s + Number(l.watts || 0) * Number(l.qty || 1), 0);
    const dayWh = calcLoads.reduce((s, l) => s + Number(l.watts || 0) * Number(l.qty || 1) * Number(l.dayHours || 0), 0);
    const nightWh = calcLoads.reduce((s, l) => s + Number(l.watts || 0) * Number(l.qty || 1) * Number(l.nightHours || 0), 0);
    const totalDailyWh = dayWh + nightWh;

    const sunH = Math.max(2, Number(calcParams.sunHours || 5.5));
    const panelW = Math.max(100, Number(calcParams.panelWatt || 585));
    const eff = 0.8; // system & temperature derating
    const requiredArrayW = totalDailyWh > 0 ? totalDailyWh / (sunH * eff) : 0;
    const panelCount = Math.max(0, Math.ceil(requiredArrayW / panelW));
    const actualKwp = Math.round(((panelCount * panelW) / 1000) * 100) / 100;

    // Inverter sizing: peak concurrent load * 1.25 safety factor in kVA
    const inverterKva = peakLoadW > 0 ? Math.max(1, Math.ceil((peakLoadW * 1.25) / 1000)) : 0;

    // Battery Bank sizing (skipped for on-grid / direct agri pump)
    const needsBattery = calcParams.systemType === 'hybrid' || calcParams.systemType === 'offgrid';
    const isLithium = calcParams.batteryType.startsWith('lithium');
    const sysVolt = calcParams.batteryType.includes('48v') ? 48 : calcParams.batteryType.includes('24v') ? 24 : 12;
    const dod = isLithium ? 0.85 : 0.5;
    const batteryUnitAh = Math.max(50, Number(calcParams.batteryUnitAh || 100));
    const reqBatteryWh = needsBattery ? (nightWh * (calcParams.systemType === 'offgrid' ? 1.3 : 1.05)) / dod : 0;
    const totalRequiredAhAtBus = reqBatteryWh > 0 ? Math.ceil(reqBatteryWh / sysVolt) : 0;
    const unitWh = sysVolt * batteryUnitAh;
    const batteryCount = needsBattery && reqBatteryWh > 0 ? Math.max(1, Math.ceil(reqBatteryWh / unitWh)) : 0;

    const monthlyKwh = Math.round(actualKwp * sunH * 30 * eff);
    const tariff = Math.max(0, Number(calcParams.kwhTariff || 0));
    const monthlySavings = Math.round(monthlyKwh * tariff);
    const estPrice = Number(calcParams.estSystemPrice || 0);
    const paybackMonths = estPrice > 0 && monthlySavings > 0 ? Math.round((estPrice / monthlySavings) * 10) / 10 : 0;

    return {
      peakLoadW,
      totalDailyKwh: Math.round((totalDailyWh / 1000) * 100) / 100,
      nightKwh: Math.round((nightWh / 1000) * 100) / 100,
      panelCount,
      actualKwp,
      inverterKva,
      needsBattery,
      sysVolt,
      totalRequiredAhAtBus,
      batteryCount,
      monthlyKwh,
      monthlySavings,
      paybackMonths,
    };
  }, [calcLoads, calcParams]);

  // =========================================================================
  // FORMS & MODALS STATE
  // =========================================================================
  const [siteModal, setSiteModal] = useState(false);
  const [siteForm, setSiteForm] = useState({
    id: '',
    contactId: '',
    customerName: '',
    customerPhone: '',
    address: '',
    roofType: 'سطح خرساني مسطح',
    areaSqm: '80',
    shading: 'بدون ظلال',
    branch: settings?.branchName || 'الفرع الرئيسي',
    surveyDate: todayIso,
    notes: '',
  });

  const [projModal, setProjModal] = useState(false);
  const [projForm, setProjForm] = useState({
    title: '',
    systemType: 'hybrid',
    capacityKwp: '',
    panelCount: '',
    panelSpec: '585W Mono PERC',
    inverterSpec: '5 kVA Hybrid',
    inverterSerial: '',
    batterySpec: '',
    warrantyYears: '10',
    contactId: '',
    newCustomerName: '',
    newCustomerPhone: '',
    totalValue: '',
    costBasis: '',
    downPayment: '',
    paymentMethod: 'نقدي',
    collectorDueMode: settings?.solarConfig?.defaultVaultMode || 'collector_due',
    vaultId: settings?.solarConfig?.defaultVaultId || 'vault-main',
    scheduleInstallments: true,
    installmentMonths: '12',
    linkToPm: true,
    bomItems: [], // [{ productId, name, qty, costPrice }]
    deductStock: true,
    branch: settings?.branchName || 'الفرع الرئيسي',
    startDate: todayIso,
    status: 'installing',
    notes: '',
  });
  const [bomPickId, setBomPickId] = useState('');
  const [bomPickQty, setBomPickQty] = useState('1');

  const [collectModal, setCollectModal] = useState(null);
  const [collectForm, setCollectForm] = useState({
    amount: '',
    kind: 'project_payment',
    paymentMethod: 'نقدي',
    date: todayIso,
    collectorDueMode: 'collector_due',
    vaultId: 'vault-main',
    notes: '',
  });

  const [maintModal, setMaintModal] = useState(false);
  const [maintForm, setMaintForm] = useState({
    projectId: '',
    serviceType: 'غسيل وفحص ألواح دوري',
    feeAmount: '',
    paymentMethod: 'نقدي',
    collectorDueMode: 'collector_due',
    vaultId: 'vault-main',
    nextServiceDate: '',
    date: todayIso,
    notes: '',
  });

  const [expenseModal, setExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'مواد ومهمات طاقة شمسية',
    projectId: '',
    amount: '',
    paymentMethod: 'نقدي',
    withdrawFromVault: false,
    vaultId: 'vault-main',
    branch: settings?.branchName || 'الفرع الرئيسي',
    date: todayIso,
    notes: '',
  });

  // Config draft for solar-settings
  const allPageIds = useMemo(() => SOLAR_SUBPAGES.map((p) => p.id), []);
  const [cfgDraft, setCfgDraft] = useState({
    enabledPages: Array.isArray(settings?.solarConfig?.enabledPages) ? settings.solarConfig.enabledPages : allPageIds,
    contractPrefix: settings?.solarConfig?.contractPrefix || 'SOL',
    defaultSunHours: settings?.solarConfig?.defaultSunHours ?? 5.5,
    defaultKwhTariff: settings?.solarConfig?.defaultKwhTariff ?? 2.2,
    defaultVaultMode: settings?.solarConfig?.defaultVaultMode || 'collector_due',
    defaultVaultId: settings?.solarConfig?.defaultVaultId || 'vault-main',
  });
  useEffect(() => {
    setCfgDraft({
      enabledPages: Array.isArray(settings?.solarConfig?.enabledPages) ? settings.solarConfig.enabledPages : allPageIds,
      contractPrefix: settings?.solarConfig?.contractPrefix || 'SOL',
      defaultSunHours: settings?.solarConfig?.defaultSunHours ?? 5.5,
      defaultKwhTariff: settings?.solarConfig?.defaultKwhTariff ?? 2.2,
      defaultVaultMode: settings?.solarConfig?.defaultVaultMode || 'collector_due',
      defaultVaultId: settings?.solarConfig?.defaultVaultId || 'vault-main',
    });
  }, [settings?.solarConfig, allPageIds]);

  // =========================================================================
  // PRINT HELPERS (XSS-SAFE + PRINTED-BY NAME)
  // =========================================================================
  const printSolarReceipt = (col) => {
    if (!col) return;
    const w = window.open('', '_blank', 'width=760,height=700');
    if (!w) return showToast(t('يرجى السماح بالنوافذ المنبثقة للطباعة', 'Allow popups'), 'error');
    const lbl = col.kind === 'maintenance' ? 'إيصال صيانة محطة طاقة شمسية' : 'إيصال تحصيل عقد طاقة شمسية';
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>${escapeHtml(lbl)} - ${escapeHtml(col.receiptNo)}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;padding:24px;color:#0f172a;font-size:13px;max-width:680px;margin:auto}.box{border:2px solid #0f172a;border-radius:14px;padding:20px}.c{text-align:center;border-bottom:2px dashed #cbd5e1;padding-bottom:10px;margin-bottom:12px}.r{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed #e2e8f0}.amt{background:#fffbeb;border:2px solid #d97706;border-radius:10px;padding:12px;text-align:center;font-size:18px;font-weight:900;color:#92400e;margin:14px 0}.sign{display:flex;justify-content:space-between;margin-top:24px;font-size:11px;color:#475569;border-top:1px dashed #94a3b8;padding-top:10px}</style>
      </head><body><div class="box">
        <div class="c">
          <div style="font-size:19px;font-weight:900">${escapeHtml(settings?.businessName || 'المغــــــربي كلاود')}</div>
          <div style="font-weight:900;color:#b45309;margin-top:4px">${escapeHtml(lbl)}</div>
          <div style="font-family:monospace">${escapeHtml(col.receiptNo)}</div>
        </div>
        <div class="amt">${formatMoney(col.amount)}</div>
        <div class="r"><span>التاريخ:</span><b>${escapeHtml(col.date)}</b></div>
        <div class="r"><span>رقم العقد:</span><b>${escapeHtml(col.contractNo)}</b></div>
        <div class="r"><span>المشروع / المنظومة:</span><b>${escapeHtml(col.projectTitle)}</b></div>
        <div class="r"><span>العميل:</span><b>${escapeHtml(col.customerName)}</b></div>
        <div class="r"><span>طريقة الدفع:</span><b>${escapeHtml(col.paymentMethod)}</b></div>
        <div class="sign"><span>المحصل: ${escapeHtml(col.collectorName || currentUserName)}</span><span>القائم بالطباعة: ${escapeHtml(currentUserName)}</span><span>توقيع المستلم: .........</span></div>
      </div><script>setTimeout(()=>window.print(),250)</script></body></html>`);
    w.document.close();
  };

  const printTechnicalProposal = (proj) => {
    if (!proj) return;
    const w = window.open('', '_blank', 'width=840,height=780');
    if (!w) return;
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>عقد وشهادة ضمان منظومة شمسية - ${escapeHtml(proj.contractNo)}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;padding:28px;color:#0f172a;font-size:13px;max-width:780px;margin:auto;line-height:1.7}.hdr{text-align:center;border-bottom:2px solid #d97706;padding-bottom:12px;margin-bottom:16px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;border:1px solid #cbd5e1;border-radius:10px;padding:14px;background:#fffbeb}.sign{display:flex;justify-content:space-between;margin-top:36px;font-weight:bold}</style>
      </head><body>
        <div class="hdr">
          <div style="font-size:21px;font-weight:900">${escapeHtml(settings?.businessName || 'المغــــــربي كلاود')}</div>
          <div style="font-size:17px;font-weight:900;color:#b45309">عقد توريد وتركيب وشهادة ضمان طاقة شمسية</div>
          <div>رقم العقد: <b>${escapeHtml(proj.contractNo)}</b> • التاريخ: <b>${escapeHtml(proj.startDate)}</b></div>
        </div>
        <div class="grid">
          <div><b>العميل:</b> ${escapeHtml(proj.customerName)}</div>
          <div><b>الهاتف:</b> ${escapeHtml(proj.customerPhone || '—')}</div>
          <div><b>اسم المنظومة:</b> ${escapeHtml(proj.title)}</div>
          <div><b>القدرة المركّبة:</b> ${escapeHtml(proj.capacityKwp)} kWp (${escapeHtml(proj.panelCount)} لوح)</div>
          <div><b>الألواح:</b> ${escapeHtml(proj.panelSpec)}</div>
          <div><b>الإنفرتر / السيريال:</b> ${escapeHtml(proj.inverterSpec)} (${escapeHtml(proj.inverterSerial || '—')})</div>
          <div><b>البطاريات:</b> ${escapeHtml(proj.batterySpec || 'بدون بطاريات')}</div>
          <div><b>فترة الضمان:</b> ${escapeHtml(proj.warrantyYears || 10)} سنوات</div>
          <div><b>إجمالي قيمة العقد:</b> ${formatMoney(proj.totalValue)}</div>
          <div><b>المحصّل / المتبقي:</b> ${formatMoney(proj.paidAmount)} / ${formatMoney(proj.remainingAmount)}</div>
        </div>
        <div style="margin-top:14px;font-size:11px;color:#475569">تمت الطباعة بواسطة: <b>${escapeHtml(currentUserName)}</b></div>
        <div class="sign"><span>توقيع المهندس / الإدارة: ..................</span><span>توقيع العميل (${escapeHtml(proj.customerName)}): ..................</span></div>
      <script>setTimeout(()=>window.print(),250)</script></body></html>`);
    w.document.close();
  };

  // =========================================================================
  // TREASURY SYNC HELPER
  // =========================================================================
  const syncSolarCollectionToTreasury = async (col) => {
    if (!col || col.collectorDueMode !== 'direct_vault' || !can.treasuryVault) return null;
    const targetVault = vaults.find((v) => v.id === col.vaultId) || vaults[0] || { id: 'vault-main', name: 'الخزينة الرئيسية' };
    const remRec = {
      id: `tr-sol-${Date.now()}`,
      refNo: `SOL-TR-${String(Date.now()).slice(-5)}`,
      type: 'remittance',
      sourceType: 'solar_collection',
      sourceReceiptNo: col.receiptNo,
      vaultId: targetVault.id,
      treasuryName: targetVault.name || 'الخزينة الرئيسية',
      staffUid: col.collectorUid || '',
      staffName: col.collectorName || currentUserName,
      branch: col.branch || settings?.branchName || 'الفرع الرئيسي',
      amount: Number(col.amount || 0),
      paymentMethod: col.paymentMethod || 'نقدي',
      date: col.date || todayIso,
      notes: `توريد طاقة شمسية (${col.projectTitle}) — ${col.customerName} — إيصال ${col.receiptNo}`,
      recordedBy: currentUserName,
      createdAt: new Date().toISOString(),
    };
    await saveAddonRecord('treasury_remittances', remRec);
    return remRec;
  };

  // =========================================================================
  // CRUD HANDLERS
  // =========================================================================
  const convertCalcToProjectModal = () => {
    setProjForm((prev) => ({
      ...prev,
      title: `منظومة شمسية ${calcResult.actualKwp} kWp (${calcParams.systemType})`,
      systemType: calcParams.systemType,
      capacityKwp: String(calcResult.actualKwp),
      panelCount: String(calcResult.panelCount),
      panelSpec: `${calcParams.panelWatt}W × ${calcResult.panelCount} لوح`,
      inverterSpec: `${calcResult.inverterKva} kVA`,
      batterySpec: calcResult.needsBattery ? `${calcResult.batteryCount} بطارية (${calcParams.batteryUnitAh}Ah / ${calcResult.sysVolt}V)` : 'بدون بطاريات',
      totalValue: calcParams.estSystemPrice || '',
    }));
    navigateView('projects');
    setProjModal(true);
  };

  const handleSaveSite = async (e) => {
    e.preventDefault();
    if (!can.sitesManage) return showToast(t('ليس لديك صلاحية إدارة المعاينات', 'Permission denied'), 'error');
    const cObj = customersList.find((c) => c.id === siteForm.contactId);
    const name = cObj?.name || siteForm.customerName.trim();
    if (!name) return showToast(t('حدد العميل أو أدخل اسمه', 'Customer required'), 'error');
    await saveAddonRecord('solar_sites', {
      ...siteForm,
      id: siteForm.id || `sol-site-${Date.now()}`,
      customerName: name,
      customerPhone: cObj?.phone || siteForm.customerPhone.trim(),
      createdAt: new Date().toISOString(),
    });
    setSiteModal(false);
    showToast(t('تم حفظ معاينة الموقع بنجاح', 'Site survey saved'));
  };

  const handleAddBomItem = () => {
    const prod = (products || []).find((p) => p.id === bomPickId);
    const qty = Math.max(1, Number(bomPickQty || 1));
    if (!prod) return;
    setProjForm((prev) => {
      const nextBom = [...(prev.bomItems || []), { productId: prod.id, name: prod.name, qty, costPrice: Number(prod.costPrice || 0) }];
      const bomCost = nextBom.reduce((s, it) => s + Number(it.costPrice || 0) * Number(it.qty || 1), 0);
      return { ...prev, bomItems: nextBom, costBasis: String(Math.round(bomCost * 100) / 100) };
    });
    setBomPickId('');
    setBomPickQty('1');
  };

  const handleCreateSolarProject = async (e) => {
    e.preventDefault();
    if (!can.projectsManage) return showToast(t('ليس لديك صلاحية عقود الطاقة الشمسية', 'Permission denied'), 'error');
    if (!projForm.title.trim()) return;

    let contactObj = customersList.find((c) => c.id === projForm.contactId) || null;
    if (!contactObj && projForm.newCustomerName.trim()) {
      contactObj = await saveContact({
        type: 'customer',
        name: projForm.newCustomerName.trim(),
        phone: projForm.newCustomerPhone.trim(),
      });
    }
    const custName = contactObj?.name || projForm.newCustomerName.trim();
    if (!custName) return showToast(t('حدد العميل أو أدخل اسمه', 'Customer required'), 'error');

    const totalVal = Math.max(0, Number(projForm.totalValue || 0));
    const downPay = Math.min(totalVal, Math.max(0, Number(projForm.downPayment || 0)));
    const remaining = Math.max(0, Math.round((totalVal - downPay) * 100) / 100);
    const prefix = settings?.solarConfig?.contractPrefix || 'SOL';
    const projId = `sol-prj-${Date.now()}`;
    const contractNo = `${prefix}-${new Date().getFullYear()}-${String(solarProjects.length + 101)}`;

    // Deduct BOM items from real Inventory if checked and permitted
    if (projForm.deductStock && (projForm.bomItems || []).length > 0 && can.inventoryUpdate) {
      for (const bom of projForm.bomItems) {
        const prod = (products || []).find((p) => p.id === bom.productId);
        if (prod && Number(prod.stock || 0) < 9000) {
          await saveProduct({ ...prod, stock: Math.max(0, Number(prod.stock || 0) - Number(bom.qty || 1)) });
        }
      }
    }

    // Link remaining balance to Installments module
    let linkedInstPlanId = '';
    if (projForm.scheduleInstallments && remaining > 0 && can.installmentsMod) {
      const months = Math.max(1, Number(projForm.installmentMonths || 12));
      const perInst = Math.round((remaining / months) * 100) / 100;
      const schedule = Array.from({ length: months }).map((_, idx) => {
        const d = new Date(`${projForm.startDate || todayIso}T00:00:00`);
        d.setMonth(d.getMonth() + idx + 1);
        const amt = idx === months - 1 ? Math.round((remaining - perInst * (months - 1)) * 100) / 100 : perInst;
        return {
          installmentNo: idx + 1,
          dueDate: d.toISOString().slice(0, 10),
          principal: amt,
          interest: 0,
          totalAmount: amt,
          paidAmount: 0,
          status: 'pending',
          branch: projForm.branch,
        };
      });
      const savedPlan = await saveInstallmentPlan({
        id: `inst-sol-${projId}`,
        moduleSource: 'solar',
        solarProjectId: projId,
        invoiceNumber: contractNo,
        customerId: contactObj?.id || '',
        customerName: custName,
        customerPhone: contactObj?.phone || projForm.newCustomerPhone || '',
        systemName: `تقسيط منظومة شمسية (${months} شهر) — ${projForm.title.trim()}`,
        totalInvoice: totalVal,
        downPayment: downPay,
        downPaymentSource: 'solar_contract',
        financedAmount: remaining,
        benefitAmount: 0,
        totalWithBenefit: remaining,
        count: months,
        period: 1,
        type: 'شهر',
        startDate: projForm.startDate || todayIso,
        branch: projForm.branch,
        status: 'active',
        schedule,
      });
      linkedInstPlanId = savedPlan?.id || `inst-sol-${projId}`;
    }

    if (projForm.linkToPm) {
      await saveAddonRecord('projects', {
        id: `pm-sol-${projId}`,
        name: `[طاقة شمسية] ${projForm.title.trim()}`,
        category: 'مشاريع الطاقة الشمسية',
        status: projForm.status === 'active' ? 'مكتمل' : 'قيد التنفيذ',
        progress: projForm.status === 'active' ? 100 : 40,
        branch: projForm.branch,
        createdAt: new Date().toISOString(),
      });
    }

    const projRec = {
      id: projId,
      contractNo,
      title: projForm.title.trim(),
      systemType: projForm.systemType,
      capacityKwp: Number(projForm.capacityKwp || 0),
      panelCount: Number(projForm.panelCount || 0),
      panelSpec: projForm.panelSpec.trim(),
      inverterSpec: projForm.inverterSpec.trim(),
      inverterSerial: projForm.inverterSerial.trim(),
      batterySpec: projForm.batterySpec.trim(),
      warrantyYears: Number(projForm.warrantyYears || 10),
      contactId: contactObj?.id || '',
      customerName: custName,
      customerPhone: contactObj?.phone || projForm.newCustomerPhone || '',
      totalValue: totalVal,
      costBasis: Number(projForm.costBasis || 0),
      paidAmount: downPay,
      remainingAmount: remaining,
      linkedInstallmentPlanId: linkedInstPlanId,
      bomItems: projForm.bomItems || [],
      branch: projForm.branch || settings?.branchName || 'الفرع الرئيسي',
      startDate: projForm.startDate || todayIso,
      status: projForm.status || 'installing',
      notes: projForm.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    await saveAddonRecord('solar_projects', projRec);

    if (downPay > 0) {
      const colRec = {
        id: `sol-col-${Date.now()}`,
        receiptNo: `SOL-REC-${String(Date.now()).slice(-6)}`,
        projectId: projRec.id,
        contractNo: projRec.contractNo,
        projectTitle: projRec.title,
        customerName: custName,
        kind: 'down_payment',
        amount: downPay,
        paymentMethod: projForm.paymentMethod,
        date: projForm.startDate || todayIso,
        branch: projRec.branch,
        collectorUid: user?.uid || '',
        collectorName: currentUserName,
        collectorDueMode: projForm.collectorDueMode,
        vaultId: projForm.vaultId,
        notes: `مقدم تعاقد طاقة شمسية — ${contractNo}`,
        createdAt: new Date().toISOString(),
      };
      await syncSolarCollectionToTreasury(colRec);
      await saveAddonRecord('solar_collections', colRec);
    }

    setProjModal(false);
    showToast(t(`تم إنشاء عقد الطاقة الشمسية ${contractNo} بنجاح!`, `Solar contract ${contractNo} created!`));
  };

  const handleCollectSolarPayment = async (e) => {
    e.preventDefault();
    if (!can.collect || !collectModal) return showToast(t('ليس لديك صلاحية التحصيل', 'Permission denied'), 'error');
    const amt = Math.round(Number(collectForm.amount || 0) * 100) / 100;
    if (amt <= 0) return;

    const colRec = {
      id: `sol-col-${Date.now()}`,
      receiptNo: `SOL-REC-${String(Date.now()).slice(-6)}`,
      projectId: collectModal.id,
      contractNo: collectModal.contractNo,
      projectTitle: collectModal.title,
      customerName: collectModal.customerName,
      kind: collectForm.kind || 'project_payment',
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
    await syncSolarCollectionToTreasury(colRec);
    await saveAddonRecord('solar_collections', colRec);

    const nextPaid = Math.round((Number(collectModal.paidAmount || 0) + amt) * 100) / 100;
    const nextRem = Math.max(0, Math.round((Number(collectModal.totalValue || 0) - nextPaid) * 100) / 100);
    await saveAddonRecord('solar_projects', { ...collectModal, paidAmount: nextPaid, remainingAmount: nextRem });
    setCollectModal(null);
    printSolarReceipt(colRec);
    showToast(t(`تم تحصيل ${formatMoney(amt)} بنجاح`, 'Collected'));
  };

  const handleSaveMaintenance = async (e) => {
    e.preventDefault();
    if (!can.maintenance) return showToast(t('ليس لديك صلاحية الصيانة الدورية', 'Permission denied'), 'error');
    const prj = solarProjects.find((p) => p.id === maintForm.projectId);
    if (!prj) return showToast(t('اختر المحطة / المشروع أولاً', 'Select solar station'), 'error');
    const fee = Math.max(0, Number(maintForm.feeAmount || 0));

    await saveAddonRecord('solar_maintenance', {
      id: `sol-mnt-${Date.now()}`,
      projectId: prj.id,
      contractNo: prj.contractNo,
      projectTitle: prj.title,
      customerName: prj.customerName,
      serviceType: maintForm.serviceType,
      feeAmount: fee,
      date: maintForm.date || todayIso,
      nextServiceDate: maintForm.nextServiceDate || '',
      branch: prj.branch,
      notes: maintForm.notes.trim(),
      createdAt: new Date().toISOString(),
    });

    if (fee > 0) {
      const colRec = {
        id: `sol-col-${Date.now()}`,
        receiptNo: `SOL-MNT-${String(Date.now()).slice(-6)}`,
        projectId: prj.id,
        contractNo: prj.contractNo,
        projectTitle: prj.title,
        customerName: prj.customerName,
        kind: 'maintenance',
        amount: fee,
        paymentMethod: maintForm.paymentMethod,
        date: maintForm.date || todayIso,
        branch: prj.branch || settings?.branchName || 'الفرع الرئيسي',
        collectorUid: user?.uid || '',
        collectorName: currentUserName,
        collectorDueMode: maintForm.collectorDueMode,
        vaultId: maintForm.vaultId,
        notes: `صيانة شمسية: ${maintForm.serviceType}`,
        createdAt: new Date().toISOString(),
      };
      await syncSolarCollectionToTreasury(colRec);
      await saveAddonRecord('solar_collections', colRec);
    }
    setMaintModal(false);
    showToast(t('تم تسجيل زيارة الصيانة وربطها بالخزينة والأرباح', 'Maintenance visit recorded'));
  };

  const handleSaveSolarExpense = async (e) => {
    e.preventDefault();
    if (!can.expenses) return showToast(t('ليس لديك صلاحية مصروفات الطاقة الشمسية', 'Permission denied'), 'error');
    const amt = Math.round(Number(expenseForm.amount || 0) * 100) / 100;
    if (!expenseForm.title.trim() || amt <= 0) return;

    const prj = solarProjects.find((p) => p.id === expenseForm.projectId);
    const savedExp = await saveExpense({
      title: `${expenseForm.title.trim()}${prj ? ` — ${prj.title}` : ''}`,
      category: expenseForm.category || 'مصروفات طاقة شمسية',
      amount: amt,
      paymentMethod: expenseForm.paymentMethod,
      date: expenseForm.date || todayIso,
      branch: expenseForm.branch || prj?.branch || settings?.branchName || 'الفرع الرئيسي',
      notes: expenseForm.notes.trim(),
      moduleSource: 'solar',
      solarProjectId: prj?.id || '',
    });
    if (!savedExp) return;

    if (expenseForm.withdrawFromVault && can.treasuryVault) {
      const targetVault = vaults.find((v) => v.id === expenseForm.vaultId) || vaults[0];
      await saveAddonRecord('treasury_remittances', {
        id: `tr-sol-exp-${Date.now()}`,
        refNo: `SOL-EXP-${String(Date.now()).slice(-5)}`,
        type: 'withdrawal',
        sourceType: 'solar_expense',
        vaultId: targetVault.id,
        treasuryName: targetVault.name,
        staffUid: user?.uid || '',
        staffName: currentUserName,
        branch: expenseForm.branch || settings?.branchName || 'الفرع الرئيسي',
        amount: amt,
        paymentMethod: expenseForm.paymentMethod,
        date: expenseForm.date || todayIso,
        notes: `صرف مصروف طاقة شمسية: ${expenseForm.title.trim()}`,
        recordedBy: currentUserName,
        createdAt: new Date().toISOString(),
      });
    }
    setExpenseModal(false);
    setExpenseForm({ title: '', category: 'مواد ومهمات طاقة شمسية', projectId: '', amount: '', paymentMethod: 'نقدي', withdrawFromVault: false, vaultId: 'vault-main', branch: settings?.branchName || 'الفرع الرئيسي', date: todayIso, notes: '' });
    showToast(t('تم تسجيل المصروف وترحيله للمصاريف والربح والخسارة', 'Solar expense saved'));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!can.settings) return showToast(t('ليس لديك صلاحية تخصيص الصفحات', 'Permission denied'), 'error');
    const cleanPages = Array.from(new Set([...(cfgDraft.enabledPages || []), 'solar-settings']));
    await updateSettings({
      solarConfig: {
        enabledPages: cleanPages,
        contractPrefix: String(cfgDraft.contractPrefix || 'SOL').trim() || 'SOL',
        defaultSunHours: Math.max(2, Number(cfgDraft.defaultSunHours || 5.5)),
        defaultKwhTariff: Math.max(0, Number(cfgDraft.defaultKwhTariff || 2.2)),
        defaultVaultMode: cfgDraft.defaultVaultMode || 'collector_due',
        defaultVaultId: cfgDraft.defaultVaultId || 'vault-main',
      },
    });
    showToast(t('تم حفظ إعدادات تشغيل صفحات الطاقة الشمسية!', 'Solar page settings saved!'));
  };

  const toggleConfigPage = (pid) => {
    if (pid === 'solar-settings') return;
    setCfgDraft((prev) => {
      const has = (prev.enabledPages || []).includes(pid);
      return { ...prev, enabledPages: has ? prev.enabledPages.filter((x) => x !== pid) : [...(prev.enabledPages || []), pid] };
    });
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Header */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-amber-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm no-print shrink-0">
            <Sun className="w-6 h-6" />
          </span>
          <div>
            <div className="hidden print:flex items-center justify-between gap-4 text-[11px] font-bold text-slate-600 mb-1">
              <span>{settings?.businessName || 'المغــــــربي كلاود'}</span>
              <span>{t('القائم بالطباعة:', 'Printed by:')} {currentUserName}</span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900">
              {t('منظومة إدارة الطاقة الشمسية المتكاملة (Solar Energy Pro)', 'Solar Energy Systems & Engineering Pro')}
            </h1>
            <p className="text-[11px] text-slate-500 font-bold no-print">
              {t(
                'حاسبة أحمال هندسية، معاينات، عقود تركيب وسحب مخزون، ضمانات وسيريال، مراقبة kWh، وربط مباشر بالخزينة والأقساط والربح والخسارة',
                'Engineering load calculator, surveys, inventory-linked contracts, warranties, kWh monitoring, Treasury & P&L'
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
              {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          ) : (
            <span className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
              {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
            </span>
          )}
          <button type="button" onClick={() => onSelectTab?.('treasury')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black cursor-pointer">
            <Wallet className="w-3.5 h-3.5" /> {t('الخزينة', 'Treasury')}
          </button>
          <button type="button" onClick={() => onSelectTab?.('profit-loss')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs font-black cursor-pointer">
            <TrendingUp className="w-3.5 h-3.5" /> {t('الربح / الخسارة', 'Profit & Loss')}
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-black cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> {t('طباعة', 'Print')}
          </button>
        </div>
      </div>

      {/* Sub-Page Switcher */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200/80 flex flex-wrap gap-1.5 no-print">
        {visibleSubpages.map((sp) => {
          const vKey = VIEW_FROM_TAB[sp.id];
          const active = view === vKey;
          return (
            <button
              key={sp.id}
              type="button"
              onClick={() => navigateView(vKey)}
              className={`px-3 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                active ? 'bg-gradient-to-l from-amber-500 to-orange-600 text-white shadow-sm' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
              }`}
            >
              {t(sp.labelAr, sp.labelEn)}
            </button>
          );
        })}
      </div>

      {/* VIEW 1: DASHBOARD */}
      {view === 'dashboard' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: t('إجمالي القدرة المركّبة', 'Installed Capacity'), val: `${metrics.totalKwp} kWp`, sub: `${metrics.projectCount} مشروع`, cls: 'border-amber-200 bg-amber-50/70 text-amber-900' },
              { label: t('إنتاج شهري تقديري', 'Est. Monthly Output'), val: `${metrics.monthlyKwhEst.toLocaleString()} kWh`, sub: `${metrics.co2SavedTonsYr} طن CO₂/سنة`, cls: 'border-emerald-200 bg-emerald-50/60 text-emerald-800' },
              { label: t('قيمة عقود التركيب', 'Contracts Value'), val: formatMoney(metrics.totalContractVal), sub: `${metrics.activeStationsCount} محطة مفعّلة`, cls: 'border-blue-200 bg-blue-50/60 text-blue-800' },
              { label: t('إيرادات الصيانة', 'Maintenance Rev'), val: formatMoney(metrics.totalMaintRev), sub: `${solarMaintenance.length} زيارة`, cls: 'border-indigo-200 bg-indigo-50/60 text-indigo-800' },
              { label: t('المصروفات والتنفيذ', 'Solar Expenses'), val: formatMoney(metrics.totalExpenses), sub: `${metrics.scopedExpenses.length} بند`, cls: 'border-rose-200 bg-rose-50/60 text-rose-800' },
              { label: t('صافي ربح الطاقة الشمسية', 'Net Solar Profit'), val: formatMoney(metrics.netSolarProfit), sub: `${t('محصّل:', 'Cash:')} ${formatMoney(metrics.totalCashCollected)}`, cls: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
            ].map((k, i) => (
              <div key={i} className={`rounded-2xl p-3.5 border shadow-xs ${k.cls}`}>
                <div className="text-[11px] font-bold text-slate-600">{k.label}</div>
                <div className="text-lg font-black mt-1">{k.val}</div>
                <div className="text-[10px] font-bold text-slate-500 mt-0.5 truncate">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
              <h2 className="text-sm font-black text-slate-900">{t('إجراءات هندسية وتشغيلية سريعة', 'Quick Engineering & Financial Actions')}</h2>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {can.calculator && (
                  <button type="button" onClick={() => navigateView('calculator')} className="p-3 rounded-xl border border-amber-200 bg-amber-50/60 text-start cursor-pointer">
                    <div className="font-black text-xs text-amber-900">⚡ {t('فتح حاسبة الأحمال الشمسية Pro', 'Open Solar Load Calculator')}</div>
                    <div className="text-[10px] text-amber-700 mt-0.5">{t('احسب الألواح والإنفرتر والبطاريات وفترة الاسترداد', 'Size PV, Inverter, Batteries & ROI')}</div>
                  </button>
                )}
                {can.projectsManage && (
                  <button type="button" onClick={() => setProjModal(true)} className="p-3 rounded-xl border border-blue-200 bg-blue-50/60 text-start cursor-pointer">
                    <div className="font-black text-xs text-blue-900">+ {t('عقد توريد وتركيب جديد', 'New Solar Contract')}</div>
                    <div className="text-[10px] text-blue-700 mt-0.5">{t('يربط بالمخزون والأقساط والخزينة', 'Links Inventory, Installments & Vault')}</div>
                  </button>
                )}
                {can.sitesManage && (
                  <button type="button" onClick={() => setSiteModal(true)} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-start cursor-pointer">
                    <div className="font-black text-xs text-slate-900">+ {t('تسجيل معاينة موقع فنية', 'New Site Survey')}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{t('تقييم السطح والاتجاه والظل', 'Roof, Orientation & Shading')}</div>
                  </button>
                )}
                {can.expenses && (
                  <button type="button" onClick={() => setExpenseModal(true)} className="p-3 rounded-xl border border-rose-200 bg-rose-50/60 text-start cursor-pointer">
                    <div className="font-black text-xs text-rose-900">+ {t('تسجيل مصروف تركيب / كابلات', 'Record Installation Expense')}</div>
                    <div className="text-[10px] text-rose-700 mt-0.5">{t('يرحّل للمصاريف والخزينة والربح والخسارة', 'Syncs to Expenses & P&L')}</div>
                  </button>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-slate-900">{t('أحدث التحصيلات والعقود', 'Latest Solar Collections')}</h2>
                <button type="button" onClick={() => navigateView('reports')} className="text-xs font-bold text-amber-700 hover:underline cursor-pointer">{t('تقارير الأرباح', 'P&L Report')}</button>
              </div>
              {filteredCollections.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 font-bold">{t('لا توجد تحصيلات مسجلة بعد', 'No collections yet')}</div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  {filteredCollections.slice(0, 6).map((c) => (
                    <div key={c.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-black text-slate-900">{c.customerName} — {c.projectTitle}</div>
                        <div className="text-[10px] text-slate-500">{c.receiptNo} • {c.date} • {c.paymentMethod}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-emerald-700">{formatMoney(c.amount)}</span>
                        <button type="button" onClick={() => printSolarReceipt(c)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"><Printer className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: SOLAR ENGINEERING LOAD CALCULATOR PRO */}
      {view === 'calculator' && (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 border border-slate-200/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Calculator className="w-4 h-4 text-amber-600" />
                {t('حاسبة الأحمال الشمسية الهندسية وتصميم المنظومة', 'Engineering Solar Load & System Sizer')}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_APPLIANCES.map((qa, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCalcLoads((p) => [...p, { ...qa, id: `qa-${Date.now()}-${idx}` }])}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[10px] font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    + {qa.name} ({qa.watts}W)
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
              <div className="text-[11px] font-black text-slate-700">
                {t('أضف جهازاً أو حملاً كهربائياً لحساب المنظومة المطلوبة:', 'Add an Appliance / Electrical Load:')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs items-end">
                <div className="col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">{t('اسم الجهاز / الحمل *', 'Appliance Name *')}</label>
                  <input placeholder={t('مثال: مكيف / ثلاجة / إضاءة', 'e.g. AC / Fridge')} value={newLoad.name} onChange={(e) => setNewLoad((p) => ({ ...p, name: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('القدرة (واط W) *', 'Power (Watts) *')}</label>
                  <input type="number" min="1" placeholder={t('مثلاً: 1100', 'e.g. 1100')} value={newLoad.watts} onChange={(e) => setNewLoad((p) => ({ ...p, watts: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('العدد (كم جهاز)', 'Quantity')}</label>
                  <input type="number" min="1" value={newLoad.qty} onChange={(e) => setNewLoad((p) => ({ ...p, qty: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold text-center" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('ساعات التشغيل نهاراً', 'Day Hours')}</label>
                  <input type="number" min="0" max="16" step="0.5" value={newLoad.dayHours} onChange={(e) => setNewLoad((p) => ({ ...p, dayHours: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold text-center" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('ساعات التشغيل ليلاً', 'Night Hours')}</label>
                  <div className="flex gap-1.5">
                    <input type="number" min="0" max="16" step="0.5" value={newLoad.nightHours} onChange={(e) => setNewLoad((p) => ({ ...p, nightHours: e.target.value }))} className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-white font-bold text-center" />
                    <button
                      type="button"
                      title={t('إضافة الحمل للجدول', 'Add Load')}
                      onClick={() => {
                        if (!newLoad.name.trim() || Number(newLoad.watts) <= 0) return;
                        setCalcLoads((p) => [...p, { id: `ld-${Date.now()}`, name: newLoad.name.trim(), watts: Number(newLoad.watts), qty: Math.max(1, Number(newLoad.qty || 1)), dayHours: Number(newLoad.dayHours || 0), nightHours: Number(newLoad.nightHours || 0) }]);
                        setNewLoad({ name: '', watts: '', qty: '1', dayHours: '5', nightHours: '3' });
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black cursor-pointer shrink-0"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 text-slate-600 font-black border-b">
                  <tr>
                    <th className="p-2 text-start">{t('الحمل / الجهاز', 'Load')}</th>
                    <th className="p-2 text-center">{t('الواط × العدد', 'Watts × Qty')}</th>
                    <th className="p-2 text-center">{t('نهار / ليل', 'Day / Night')}</th>
                    <th className="p-2 text-end">{t('استهلاك يومي Wh', 'Daily Wh')}</th>
                    <th className="p-2 text-center">{t('حذف', 'Del')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calcLoads.map((l) => {
                    const wh = Number(l.watts) * Number(l.qty) * (Number(l.dayHours) + Number(l.nightHours));
                    return (
                      <tr key={l.id}>
                        <td className="p-2 font-black text-slate-900">{l.name}</td>
                        <td className="p-2 text-center font-bold">{l.watts}W × {l.qty}</td>
                        <td className="p-2 text-center font-bold">{l.dayHours}س / {l.nightHours}س</td>
                        <td className="p-2 text-end font-black text-amber-700">{wh.toLocaleString()} Wh</td>
                        <td className="p-2 text-center"><button type="button" onClick={() => setCalcLoads((p) => p.filter((x) => x.id !== l.id))} className="text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5 inline" /></button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid sm:grid-cols-3 gap-2.5 text-xs pt-2 border-t">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('نوع المنظومة', 'System Type')}</label>
                <select value={calcParams.systemType} onChange={(e) => setCalcParams((p) => ({ ...p, systemType: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {SYSTEM_TYPES.map((st) => <option key={st.id} value={st.id}>{t(st.ar, st.en)}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('قدرة اللوح (واط)', 'Panel Wattage')}</label>
                <select value={calcParams.panelWatt} onChange={(e) => setCalcParams((p) => ({ ...p, panelWatt: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {['450', '550', '585', '610', '660'].map((w) => <option key={w} value={w}>{w} W</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('ساعات الذروة الشمسية', 'Peak Sun Hours')}</label>
                <input type="number" step="0.1" value={calcParams.sunHours} onChange={(e) => setCalcParams((p) => ({ ...p, sunHours: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('نوع وفولت البطاريات', 'Battery Bank')}</label>
                <select value={calcParams.batteryType} onChange={(e) => setCalcParams((p) => ({ ...p, batteryType: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="lithium_48v">ليثيوم LiFePO4 — 48V</option>
                  <option value="lithium_24v">ليثيوم LiFePO4 — 24V</option>
                  <option value="gel_24v">جل / أنبوبي — 24V</option>
                  <option value="gel_12v">جل / أنبوبي — 12V</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('سعة البطارية الواحدة (Ah)', 'Battery Unit (Ah)')}</label>
                <select value={calcParams.batteryUnitAh} onChange={(e) => setCalcParams((p) => ({ ...p, batteryUnitAh: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {['100', '150', '200', '300'].map((ah) => <option key={ah} value={ah}>{ah} Ah</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('سعر التكلفة التقديري للعقد', 'Quoted Price (ROI)')}</label>
                <input type="number" placeholder="اختياري لحساب ROI" value={calcParams.estSystemPrice} onChange={(e) => setCalcParams((p) => ({ ...p, estSystemPrice: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('سعر الكيلوواط الكهربائي (لحساب الوفر الشهري)', 'Electricity Tariff / kWh')}</label>
                <input type="number" step="0.1" min="0" value={calcParams.kwhTariff} onChange={(e) => setCalcParams((p) => ({ ...p, kwhTariff: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
            </div>
          </div>

          {/* Live Sizing Recommendation Output Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div className="font-black text-sm text-amber-300 flex items-center gap-2"><Zap className="w-4 h-4" /> {t('التصميم الهندسي المقترح', 'Recommended System')}</div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black">{calcResult.actualKwp} kWp</span>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between"><span>{t('الاستهلاك اليومي المطلوب:', 'Daily Consumption:')}</span><b>{calcResult.totalDailyKwh} kWh</b></div>
              <div className="flex justify-between"><span>{t('القدرة اللحظية القصوى:', 'Peak Concurrent Load:')}</span><b>{calcResult.peakLoadW} W</b></div>
              <div className="p-3 rounded-2xl bg-white/10 space-y-1.5">
                <div className="flex justify-between text-amber-300"><span>{t('عدد الألواح المطلوبة:', 'PV Panels:')}</span><b>{calcResult.panelCount} × {calcParams.panelWatt}W</b></div>
                <div className="flex justify-between text-cyan-300"><span>{t('قدرة الإنفرتر المقترح:', 'Inverter Capacity:')}</span><b>{calcResult.inverterKva} kVA</b></div>
                <div className="flex justify-between text-emerald-300"><span>{t('بنك البطاريات:', 'Battery Bank:')}</span><b>{calcResult.needsBattery ? `${calcResult.batteryCount} × ${calcParams.batteryUnitAh}Ah (${calcResult.sysVolt}V)` : 'بدون بطاريات'}</b></div>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 space-y-1">
                <div className="flex justify-between"><span>{t('إنتاج الكهرباء الشهري:', 'Monthly Production:')}</span><b>{calcResult.monthlyKwh} kWh</b></div>
                <div className="flex justify-between"><span>{t('الوفر الشهري المالي:', 'Monthly Bill Savings:')}</span><b>{formatMoney(calcResult.monthlySavings)}</b></div>
                {calcResult.paybackMonths > 0 && (
                  <div className="flex justify-between text-amber-300"><span>{t('فترة استرداد رأس المال:', 'ROI Payback:')}</span><b>{calcResult.paybackMonths} شهر</b></div>
                )}
              </div>
            </div>
            {can.projectsManage && (
              <button type="button" onClick={convertCalcToProjectModal} className="w-full py-3 rounded-2xl bg-gradient-to-l from-amber-500 to-orange-600 text-white font-black text-xs shadow-lg cursor-pointer">
                ⚡ {t('تحويل التصميم إلى عقد تركيب طاقة شمسية', 'Convert to Solar Contract')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* VIEW 3: SITE SURVEYS */}
      {view === 'sites' && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-slate-900">{t('المعاينات الفنية ومواقع التركيب', 'Technical Site Surveys')} ({filteredSitesList.length})</h2>
            {can.sitesManage && (
              <button type="button" onClick={() => { setSiteForm({ id: '', contactId: '', customerName: '', customerPhone: '', address: '', roofType: 'سطح خرساني مسطح', areaSqm: '80', shading: 'بدون ظلال', branch: settings?.branchName || 'الفرع الرئيسي', surveyDate: todayIso, notes: '' }); setSiteModal(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-black cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> {t('إضافة معاينة فنية', 'Add Survey')}
              </button>
            )}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSitesList.length === 0 ? (
              <div className="col-span-full p-8 text-center text-xs text-slate-400 font-bold">{t('لا توجد معاينات مواقع مسجلة بعد', 'No site surveys yet')}</div>
            ) : (
              filteredSitesList.map((st) => (
                <div key={st.id} className="rounded-2xl p-4 border border-slate-200 bg-slate-50/70 space-y-2 text-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-black text-slate-900 text-sm">{st.customerName}</div>
                      <div className="text-[11px] text-slate-500 font-bold">{st.address || st.branch} • {st.surveyDate}</div>
                    </div>
                    {can.sitesManage && (
                      <button type="button" onClick={() => removeAddonRecord('solar_sites', st.id)} className="text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                  <div className="font-bold text-slate-700">{st.roofType} • {st.areaSqm} م² • {st.shading}</div>
                  {can.projectsManage && (
                    <button
                      type="button"
                      onClick={() => {
                        setProjForm((p) => ({ ...p, contactId: st.contactId || '', newCustomerName: st.contactId ? '' : st.customerName, newCustomerPhone: st.customerPhone || '', branch: st.branch || settings?.branchName || 'الفرع الرئيسي', notes: st.notes || '' }));
                        navigateView('projects');
                        setProjModal(true);
                      }}
                      className="w-full py-1.5 rounded-xl bg-amber-100 text-amber-900 font-black cursor-pointer"
                    >
                      + {t('تحويل لعقد تركيب', 'Convert to Project')}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: SOLAR SUPPLY & INSTALL CONTRACTS + INVENTORY */}
      {view === 'projects' && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-slate-900">{t('عقود ومشاريع التوريد والتركيب (مربوطة بالمخزون والأقساط والخزينة)', 'Solar Supply & Install Projects')}</h2>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('بحث بالعقد / العميل / السيريال...', 'Search...')} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
              {can.projectsManage && (
                <button type="button" onClick={() => setProjModal(true)} className="px-4 py-2 rounded-xl bg-gradient-to-l from-amber-500 to-orange-600 text-white text-xs font-black cursor-pointer">
                  + {t('عقد طاقة شمسية جديد', 'New Solar Project')}
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 text-slate-600 font-black border-b">
                <tr>
                  <th className="p-2.5 text-start">{t('العقد والمنظومة', 'Contract & System')}</th>
                  <th className="p-2.5 text-start">{t('العميل والمواصفات', 'Customer & Specs')}</th>
                  <th className="p-2.5 text-end">{t('القيمة', 'Total')}</th>
                  <th className="p-2.5 text-end">{t('التكلفة', 'Cost')}</th>
                  <th className="p-2.5 text-end">{t('المحصّل', 'Paid')}</th>
                  <th className="p-2.5 text-end">{t('المتبقي', 'Due')}</th>
                  <th className="p-2.5 text-center">{t('الحالة', 'Status')}</th>
                  <th className="p-2.5 text-center no-print">{t('إجراءات', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProjects.length === 0 ? (
                  <tr><td colSpan={8} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد مشاريع طاقة شمسية مسجلة', 'No solar projects yet')}</td></tr>
                ) : (
                  filteredProjects.map((p) => {
                    const sm = PROJECT_STATUS_META[p.status] || PROJECT_STATUS_META.installing;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="p-2.5">
                          <div className="font-black text-slate-900">{p.contractNo} — {p.title}</div>
                          <div className="text-[10px] font-bold text-amber-700">{p.capacityKwp} kWp • {p.panelCount} لوح • ضمان {p.warrantyYears} سنوات</div>
                        </td>
                        <td className="p-2.5">
                          <div className="font-bold text-slate-800">{p.customerName}</div>
                          <div className="text-[10px] text-slate-500">{p.inverterSpec} {p.inverterSerial ? `(${p.inverterSerial})` : ''}</div>
                        </td>
                        <td className="p-2.5 text-end font-black text-slate-900">{formatMoney(p.totalValue)}</td>
                        <td className="p-2.5 text-end font-bold text-slate-600">{formatMoney(p.costBasis || 0)}</td>
                        <td className="p-2.5 text-end font-black text-emerald-700">{formatMoney(p.paidAmount)}</td>
                        <td className="p-2.5 text-end font-black text-amber-700">{formatMoney(p.remainingAmount)}</td>
                        <td className="p-2.5 text-center"><span className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${sm.cls}`}>{t(sm.ar, sm.en)}</span></td>
                        <td className="p-2.5 text-center no-print">
                          <div className="inline-flex items-center gap-1">
                            {can.collect && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCollectModal(p);
                                  setCollectForm({ amount: String(p.remainingAmount || ''), kind: 'project_payment', paymentMethod: 'نقدي', date: todayIso, collectorDueMode: settings?.solarConfig?.defaultVaultMode || 'collector_due', vaultId: settings?.solarConfig?.defaultVaultId || 'vault-main', notes: '' });
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer"
                              >
                                {t('تحصيل', 'Collect')}
                              </button>
                            )}
                            {can.projectsManage && p.status !== 'active' && (
                              <button type="button" onClick={() => saveAddonRecord('solar_projects', { ...p, status: 'active' })} className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-[10px] font-black cursor-pointer">
                                {t('تشغيل', 'Activate')}
                              </button>
                            )}
                            <button type="button" onClick={() => printTechnicalProposal(p)} className="p-1.5 rounded-lg bg-slate-100 text-slate-700 cursor-pointer"><Printer className="w-3.5 h-3.5" /></button>
                            {can.projectsManage && (
                              <button type="button" onClick={() => removeAddonRecord('solar_projects', p.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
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
      )}

      {/* VIEW 5: MAINTENANCE & WARRANTIES */}
      {view === 'maintenance' && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-slate-900">{t('الصيانة الدورية والضمانات (الألواح والإنفرتر والبطاريات)', 'Solar Maintenance & Warranties')}</h2>
            {can.maintenance && (
              <button type="button" onClick={() => setMaintModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-black cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> {t('تسجيل زيارة صيانة / غسيل', 'Record Maintenance')}
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 text-slate-600 font-black border-b">
                <tr>
                  <th className="p-2.5 text-start">{t('التاريخ', 'Date')}</th>
                  <th className="p-2.5 text-start">{t('المحطة والعميل', 'Station & Customer')}</th>
                  <th className="p-2.5 text-start">{t('نوع الخدمة', 'Service')}</th>
                  <th className="p-2.5 text-center">{t('الزيارة القادمة', 'Next Visit')}</th>
                  <th className="p-2.5 text-end">{t('رسوم الصيانة', 'Fee')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMaintList.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد زيارات صيانة مسجلة بعد', 'No maintenance visits yet')}</td></tr>
                ) : (
                  filteredMaintList.map((m) => (
                    <tr key={m.id}>
                      <td className="p-2.5 font-bold text-slate-600">{m.date}</td>
                      <td className="p-2.5 font-black text-slate-900">{m.projectTitle} — {m.customerName}</td>
                      <td className="p-2.5 font-bold text-slate-700">{m.serviceType}</td>
                      <td className="p-2.5 text-center font-bold text-blue-700">{m.nextServiceDate || '—'}</td>
                      <td className="p-2.5 text-end font-black text-emerald-700">{formatMoney(m.feeAmount || 0)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 6: GENERATION & ROI MONITORING */}
      {view === 'monitoring' && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2"><Activity className="w-4 h-4 text-emerald-600" /> {t('مراقبة أداء المحطات الشمسية والعائد البيئي والمالي', 'Solar Stations Output & ROI Monitor')}</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredProjects.filter((p) => p.status !== 'cancelled').map((p) => {
              const sunH = Number(settings?.solarConfig?.defaultSunHours ?? 5.5);
              const tariff = Number(settings?.solarConfig?.defaultKwhTariff ?? 2.2);
              const mKwh = Math.round(Number(p.capacityKwp || 0) * sunH * 30 * 0.8);
              const mSave = Math.round(mKwh * tariff);
              return (
                <div key={p.id} className="rounded-2xl p-4 border border-emerald-200 bg-emerald-50/40 space-y-2 text-xs">
                  <div className="font-black text-sm text-slate-900">{p.title}</div>
                  <div className="text-[11px] font-bold text-slate-500">{p.customerName} • سيريال الإنفرتر: {p.inverterSerial || '—'}</div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-100">
                    <div><span className="text-slate-500 block text-[10px]">القدرة المركّبة</span><b>{p.capacityKwp} kWp</b></div>
                    <div><span className="text-slate-500 block text-[10px]">الإنتاج الشهري</span><b className="text-emerald-700">{mKwh} kWh</b></div>
                    <div><span className="text-slate-500 block text-[10px]">الوفر التقديري</span><b className="text-blue-700">{formatMoney(mSave)} / شهر</b></div>
                    <div><span className="text-slate-500 block text-[10px]">الضمان المتاح</span><b>{p.warrantyYears} سنوات</b></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 7: SOLAR EXPENSES */}
      {view === 'expenses' && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-slate-900">{t('مصروفات التركيب والمهندسين واللوجستيات', 'Solar Installation & Engineer Expenses')}</h2>
              <p className="text-[11px] text-slate-500 font-bold">{t('مربوطة مباشرة بالمصاريف والخزينة وقائمة الربح والخسارة', 'Synced with Expenses, Treasury Vaults & P&L')}</p>
            </div>
            {can.expenses && (
              <button type="button" onClick={() => setExpenseModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-black cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> {t('تسجيل مصروف طاقة شمسية', 'Record Expense')}
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 text-slate-600 font-black border-b">
                <tr>
                  <th className="p-2.5 text-start">{t('التاريخ', 'Date')}</th>
                  <th className="p-2.5 text-start">{t('البيان', 'Description')}</th>
                  <th className="p-2.5 text-start">{t('الفئة والفرع', 'Category & Branch')}</th>
                  <th className="p-2.5 text-end">{t('المبلغ', 'Amount')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.scopedExpenses.length === 0 ? (
                  <tr><td colSpan={4} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد مصروفات مسجلة', 'No expenses recorded')}</td></tr>
                ) : (
                  metrics.scopedExpenses.map((ex) => (
                    <tr key={ex.id}>
                      <td className="p-2.5 font-bold text-slate-600">{ex.date}</td>
                      <td className="p-2.5 font-black text-slate-900">{ex.title || ex.description}</td>
                      <td className="p-2.5 font-bold text-slate-600">{ex.category} • {ex.branch}</td>
                      <td className="p-2.5 text-end font-black text-rose-700">{formatMoney(ex.amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 8: SOLAR P&L REPORTS */}
      {view === 'reports' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-slate-900">{t('التقرير المالي وربحية قسم الطاقة الشمسية', 'Solar Energy Financial & P&L Report')}</h2>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
              <ExcelToolbar
                fileName="solar-profit-loss"
                sheetName="أرباح الطاقة الشمسية"
                headers={['البند', 'القيمة']}
                rows={[
                  ['إجمالي قيمة عقود التركيب', metrics.totalContractVal],
                  ['تكلفة المعدات والألواح والبطاريات', metrics.totalCostBasis],
                  ['مجمل ربح عقود الطاقة الشمسية', metrics.grossProjectProfit],
                  ['إيرادات الصيانة الدورية', metrics.totalMaintRev],
                  ['المصروفات والعمالة', metrics.totalExpenses],
                  ['صافي ربح الطاقة الشمسية', metrics.netSolarProfit],
                ]}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2.5 text-xs">
            <div className="flex justify-between py-2 border-b"><span className="font-bold text-slate-600">{t('إجمالي عقود التوريد والتركيب:', 'Solar Contracts Revenue:')}</span><b className="text-blue-700">{formatMoney(metrics.totalContractVal)}</b></div>
            <div className="flex justify-between py-2 border-b"><span className="font-bold text-slate-600">{t('− تكلفة المعدات والألواح والبطاريات:', '− Equipment & BOM Cost:')}</span><b className="text-rose-700">{formatMoney(metrics.totalCostBasis)}</b></div>
            <div className="flex justify-between py-2 border-b"><span className="font-bold text-slate-600">{t('+ إيرادات الصيانة الدورية والغسيل:', '+ Periodic Maintenance Revenue:')}</span><b className="text-emerald-700">{formatMoney(metrics.totalMaintRev)}</b></div>
            <div className="flex justify-between py-2 border-b"><span className="font-bold text-slate-600">{t('− مصروفات التركيب والمهندسين:', '− Installation Expenses:')}</span><b className="text-rose-700">{formatMoney(metrics.totalExpenses)}</b></div>
            <div className="flex justify-between py-3 bg-emerald-50 px-3 rounded-xl"><span className="font-black text-slate-900">{t('= صافي الربح / الخسارة لقسم الطاقة الشمسية:', '= Net Solar Profit / Loss:')}</span><b className={metrics.netSolarProfit >= 0 ? 'text-emerald-700 text-sm' : 'text-rose-700 text-sm'}>{formatMoney(metrics.netSolarProfit)}</b></div>
          </div>
        </div>
      )}

      {/* VIEW 9: ENABLE / DISABLE SOLAR SUB-PAGES */}
      {view === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-5">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2"><Settings className="w-4 h-4 text-amber-600" /> {t('تشغيل وإغلاق صفحات قسم الطاقة الشمسية', 'Enable / Disable Solar Sub-Pages')}</h2>
            <p className="text-xs text-slate-500 font-bold mt-1">{t('يمكنك تشغيل أي صفحة أو غلق أي صفحة في قسم الطاقة الشمسية لتظهر أو تختفي من القائمة الجانبية مع الالتزام التام بصلاحيات الموظفين.', 'Toggle which Solar sub-pages are enabled and visible.')}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {SOLAR_SUBPAGES.map((sp) => {
              const checked = (cfgDraft.enabledPages || []).includes(sp.id);
              const lockedByAdmin = Array.isArray(planAccess.sub?.solarPages) && !planAccess.sub.solarPages.includes(sp.id);
              const isSettingsPage = sp.id === 'solar-settings';
              return (
                <label key={sp.id} className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs font-bold cursor-pointer ${lockedByAdmin ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : checked ? 'bg-amber-50/70 border-amber-300 text-slate-900' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                  <span className="truncate">{t(sp.labelAr, sp.labelEn)}</span>
                  <input type="checkbox" checked={checked && !lockedByAdmin} disabled={lockedByAdmin || isSettingsPage || !can.settings} onChange={() => toggleConfigPage(sp.id)} className="rounded text-amber-600" />
                </label>
              );
            })}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t text-xs">
            <div><label className="block font-bold text-slate-600 mb-1">{t('بادئة العقود:', 'Contract Prefix:')}</label><input value={cfgDraft.contractPrefix} onChange={(e) => setCfgDraft((p) => ({ ...p, contractPrefix: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
            <div><label className="block font-bold text-slate-600 mb-1">{t('ساعات الشمس الافتراضية:', 'Default Sun Hours:')}</label><input type="number" step="0.1" value={cfgDraft.defaultSunHours} onChange={(e) => setCfgDraft((p) => ({ ...p, defaultSunHours: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
            <div><label className="block font-bold text-slate-600 mb-1">{t('سعر الكيلوواط (لحساب الوفر):', 'kWh Tariff:')}</label><input type="number" step="0.1" value={cfgDraft.defaultKwhTariff} onChange={(e) => setCfgDraft((p) => ({ ...p, defaultKwhTariff: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
            <div><label className="block font-bold text-slate-600 mb-1">{t('توجيه التحصيل الافتراضي:', 'Treasury Mode:')}</label><select value={cfgDraft.defaultVaultMode} onChange={(e) => setCfgDraft((p) => ({ ...p, defaultVaultMode: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="collector_due">عهدة الموظف للخزينة</option><option value="direct_vault">إيداع مباشر في الخزينة</option></select></div>
          </div>
          {can.settings && (
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-gradient-to-l from-amber-500 to-orange-600 text-white font-black text-xs shadow-sm cursor-pointer">{t('حفظ وتطبيق الصفحات المختارة', 'Save Solar Page Settings')}</button>
          )}
        </form>
      )}

      {/* MODALS */}
      {siteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveSite} className="bg-white rounded-3xl max-w-lg w-full p-5 space-y-3 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b pb-2"><h3 className="font-black text-sm">{t('تسجيل معاينة موقع للطاقة الشمسية', 'Site Survey')}</h3><button type="button" onClick={() => setSiteModal(false)}><X className="w-4 h-4" /></button></div>
            <select value={siteForm.contactId} onChange={(e) => setSiteForm((p) => ({ ...p, contactId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="">{t('اختر عميلاً مسجلاً أو أدخل اسماً بالأسفل', 'Select customer...')}</option>{customersList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <div className="grid grid-cols-2 gap-2"><input placeholder={t('اسم العميل', 'Customer Name')} value={siteForm.customerName} onChange={(e) => setSiteForm((p) => ({ ...p, customerName: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" /><input placeholder={t('الهاتف', 'Phone')} value={siteForm.customerPhone} onChange={(e) => setSiteForm((p) => ({ ...p, customerPhone: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
            <input placeholder={t('العنوان / الموقع', 'Address')} value={siteForm.address} onChange={(e) => setSiteForm((p) => ({ ...p, address: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block font-bold text-slate-500 mb-1">{t('نوع السطح / الأرض', 'Roof Type')}</label><input placeholder={t('نوع السطح / الأرض', 'Roof Type')} value={siteForm.roofType} onChange={(e) => setSiteForm((p) => ({ ...p, roofType: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
              <div><label className="block font-bold text-slate-500 mb-1">{t('المساحة المتاحة (م²)', 'Area (m2)')}</label><input type="number" placeholder={t('المساحة م²', 'Area m2')} value={siteForm.areaSqm} onChange={(e) => setSiteForm((p) => ({ ...p, areaSqm: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-600 text-white font-black cursor-pointer">{t('حفظ المعاينة', 'Save Survey')}</button>
          </form>
        </div>
      )}

      {projModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateSolarProject} className="bg-white rounded-3xl max-w-2xl w-full p-5 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b pb-2"><h3 className="font-black text-sm">{t('عقد توريد وتركيب منظومة طاقة شمسية', 'New Solar Project Contract')}</h3><button type="button" onClick={() => setProjModal(false)}><X className="w-4 h-4" /></button></div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input required placeholder={t('اسم المنظومة / المشروع *', 'Project Title *')} value={projForm.title} onChange={(e) => setProjForm((p) => ({ ...p, title: e.target.value }))} className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <select value={projForm.contactId} onChange={(e) => setProjForm((p) => ({ ...p, contactId: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="">{t('عميل مسجل (أو أدخل جديداً)', 'Existing customer')}</option>{customersList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <div className="grid grid-cols-2 gap-1.5"><input placeholder={t('عميل جديد', 'New customer')} value={projForm.newCustomerName} onChange={(e) => setProjForm((p) => ({ ...p, newCustomerName: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" /><input placeholder={t('الهاتف', 'Phone')} value={projForm.newCustomerPhone} onChange={(e) => setProjForm((p) => ({ ...p, newCustomerPhone: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
              <input type="number" step="0.1" placeholder={t('القدرة kWp', 'Capacity kWp')} value={projForm.capacityKwp} onChange={(e) => setProjForm((p) => ({ ...p, capacityKwp: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input type="number" placeholder={t('عدد الألواح', 'Panel Count')} value={projForm.panelCount} onChange={(e) => setProjForm((p) => ({ ...p, panelCount: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input placeholder={t('مواصفات الإنفرتر', 'Inverter Spec')} value={projForm.inverterSpec} onChange={(e) => setProjForm((p) => ({ ...p, inverterSpec: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input placeholder={t('سيريال الإنفرتر / الضمان', 'Inverter Serial')} value={projForm.inverterSerial} onChange={(e) => setProjForm((p) => ({ ...p, inverterSerial: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              <input required type="number" step="0.01" placeholder={t('إجمالي سعر العقد *', 'Contract Value *')} value={projForm.totalValue} onChange={(e) => setProjForm((p) => ({ ...p, totalValue: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-black" />
              <input type="number" step="0.01" placeholder={t('تكلفة المعدات (Cost Basis)', 'Equipment Cost Basis')} value={projForm.costBasis} onChange={(e) => setProjForm((p) => ({ ...p, costBasis: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-black" />
              <input type="number" step="0.01" placeholder={t('المقدم المحصّل الآن', 'Down Payment')} value={projForm.downPayment} onChange={(e) => setProjForm((p) => ({ ...p, downPayment: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-black" />
              <select value={projForm.collectorDueMode} onChange={(e) => setProjForm((p) => ({ ...p, collectorDueMode: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="collector_due">عهدة الموظف للخزينة</option>{can.treasuryVault && <option value="direct_vault">إيداع مباشر في الخزينة</option>}</select>

              {/* Optional Inventory BOM picker */}
              <div className="sm:col-span-2 bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
                <div className="font-black text-slate-800">{t('ربط بمكونات المخزون (ألواح / بطاريات / إنفرترات):', 'Pick Components from Inventory (Optional):')}</div>
                <div className="flex gap-2 items-end">
                  <select value={bomPickId} onChange={(e) => setBomPickId(e.target.value)} className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"><option value="">{t('اختر صنفاً من المخزون...', 'Select product...')}</option>{(products || []).map((pr) => <option key={pr.id} value={pr.id}>{pr.name} (متاح: {pr.stock})</option>)}</select>
                  <div><label className="block text-[10px] font-bold text-slate-500 mb-0.5 text-center">{t('الكمية', 'Qty')}</label><input type="number" min="1" value={bomPickQty} onChange={(e) => setBomPickQty(e.target.value)} className="w-16 px-2 py-1.5 rounded-xl border border-slate-200 bg-white text-center font-bold" /></div>
                  <button type="button" onClick={handleAddBomItem} className="px-3 py-1.5 rounded-xl bg-slate-800 text-white font-black cursor-pointer">+</button>
                </div>
                {(projForm.bomItems || []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">{projForm.bomItems.map((b, i) => <span key={i} className="px-2 py-1 rounded-lg bg-white border text-[10px] font-bold">{b.name} × {b.qty}</span>)}</div>
                )}
              </div>

              {can.installmentsMod && (
                <div className="sm:col-span-2 bg-indigo-50 p-2.5 rounded-xl border border-indigo-200 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-black text-indigo-900 cursor-pointer"><input type="checkbox" checked={projForm.scheduleInstallments} onChange={(e) => setProjForm((p) => ({ ...p, scheduleInstallments: e.target.checked }))} /> {t('جدولة المتبقي في الأقساط تلقائياً', 'Auto-schedule remaining in Installments')}</label>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-indigo-800">{t('عدد الأشهر:', 'Months:')}</span>
                    <input type="number" min="1" max="120" value={projForm.installmentMonths} onChange={(e) => setProjForm((p) => ({ ...p, installmentMonths: e.target.value }))} className="w-16 px-2 py-1 rounded-lg border bg-white text-center font-black" />
                  </div>
                </div>
              )}
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-l from-amber-500 to-orange-600 text-white font-black cursor-pointer">{t('حفظ العقد وربط المنظومة', 'Create Solar Contract')}</button>
          </form>
        </div>
      )}

      {collectModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCollectSolarPayment} className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b pb-2"><h3 className="font-black text-sm">{t('تحصيل دفعة عقد طاقة شمسية', 'Collect Solar Payment')}</h3><button type="button" onClick={() => setCollectModal(null)}><X className="w-4 h-4" /></button></div>
            <input required type="number" step="0.01" placeholder={t('المبلغ *', 'Amount *')} value={collectForm.amount} onChange={(e) => setCollectForm((p) => ({ ...p, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
            <select value={collectForm.paymentMethod} onChange={(e) => setCollectForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">{PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}</select>
            <select value={collectForm.collectorDueMode} onChange={(e) => setCollectForm((p) => ({ ...p, collectorDueMode: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="collector_due">عهدة الموظف للخزينة</option>{can.treasuryVault && <option value="direct_vault">إيداع مباشر في الخزينة</option>}</select>
            {collectForm.collectorDueMode === 'direct_vault' && can.treasuryVault && (
              <select value={collectForm.vaultId} onChange={(e) => setCollectForm((p) => ({ ...p, vaultId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">{vaults.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
            )}
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black cursor-pointer">{t('تحصيل وطباعة الإيصال', 'Collect & Print')}</button>
          </form>
        </div>
      )}

      {maintModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveMaintenance} className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b pb-2"><h3 className="font-black text-sm">{t('تسجيل زيارة صيانة طاقة شمسية', 'Record Solar Maintenance')}</h3><button type="button" onClick={() => setMaintModal(false)}><X className="w-4 h-4" /></button></div>
            <select required value={maintForm.projectId} onChange={(e) => setMaintForm((p) => ({ ...p, projectId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="">{t('اختر المحطة / المشروع *', 'Select station...')}</option>{solarProjects.map((pr) => <option key={pr.id} value={pr.id}>{pr.contractNo} — {pr.title}</option>)}</select>
            <input required placeholder={t('نوع الصيانة (غسيل ألواح / فحص إنفرتر...)', 'Service Type')} value={maintForm.serviceType} onChange={(e) => setMaintForm((p) => ({ ...p, serviceType: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            <input type="number" step="0.01" placeholder={t('رسوم الصيانة المحصّلة', 'Fee')} value={maintForm.feeAmount} onChange={(e) => setMaintForm((p) => ({ ...p, feeAmount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
            <div><label className="block font-bold text-slate-500 mb-1">{t('تاريخ الزيارة الدورية القادمة:', 'Next Service Date:')}</label><input type="date" value={maintForm.nextServiceDate} onChange={(e) => setMaintForm((p) => ({ ...p, nextServiceDate: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" /></div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-600 text-white font-black cursor-pointer">{t('حفظ الزيارة', 'Save Visit')}</button>
          </form>
        </div>
      )}

      {expenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveSolarExpense} className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b pb-2"><h3 className="font-black text-sm">{t('تسجيل مصروف طاقة شمسية', 'Record Solar Expense')}</h3><button type="button" onClick={() => setExpenseModal(false)}><X className="w-4 h-4" /></button></div>
            <input required placeholder={t('بيان المصروف *', 'Description *')} value={expenseForm.title} onChange={(e) => setExpenseForm((p) => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            <input required type="number" step="0.01" placeholder={t('المبلغ *', 'Amount *')} value={expenseForm.amount} onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
            <select value={expenseForm.projectId} onChange={(e) => setExpenseForm((p) => ({ ...p, projectId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"><option value="">{t('ربط بمشروع (اختياري)', 'Optional project')}</option>{solarProjects.map((pr) => <option key={pr.id} value={pr.id}>{pr.title}</option>)}</select>
            {can.treasuryVault && (
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer"><input type="checkbox" checked={expenseForm.withdrawFromVault} onChange={(e) => setExpenseForm((p) => ({ ...p, withdrawFromVault: e.target.checked }))} /> {t('خصم من الخزينة المختارة', 'Withdraw from Vault')}</label>
            )}
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-600 text-white font-black cursor-pointer">{t('حفظ المصروف وربطه بالربح والخسارة', 'Save Expense')}</button>
          </form>
        </div>
      )}
    </div>
  );
}
