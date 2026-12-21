import React, { useEffect, useMemo, useState } from 'react';
import {
  Scissors,
  Calendar,
  ShoppingBag,
  Package,
  Gift,
  Users,
  Banknote,
  BarChart3,
  Settings,
  Plus,
  Search,
  Printer,
  Trash2,
  Edit3,
  Sparkles,
  CheckCircle2,
  Clock,
  X,
  DollarSign,
  Wallet,
  AlertTriangle,
  Lock,
  Layers,
  UserPlus,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { BulkPricingModal } from '../components/BulkPricingModal';
import { getPlanAccessContext, SALON_SUBPAGES } from '../utils/planAccess';
import { escapeHtml } from '../utils/safeHtml';
import { getBranchScope, sameBranchName } from '../utils/branchAccess';

const VIEW_FROM_TAB = {
  'salon-dashboard': 'dashboard',
  'salon-appointments': 'appointments',
  'salon-pos': 'pos',
  'salon-supplies': 'supplies',
  'salon-packages': 'packages',
  'salon-specialists': 'specialists',
  'salon-expenses': 'expenses',
  'salon-reports': 'reports',
  'salon-settings': 'settings',
};

const TAB_FROM_VIEW = {
  dashboard: 'salon-dashboard',
  appointments: 'salon-appointments',
  pos: 'salon-pos',
  supplies: 'salon-supplies',
  packages: 'salon-packages',
  specialists: 'salon-specialists',
  expenses: 'salon-expenses',
  reports: 'salon-reports',
  settings: 'salon-settings',
};

const DEFAULT_SALON_SERVICES = [
  { id: 'srv-cut', name: 'قص وتصفيف شعر', category: 'شعر', price: 150, durationMins: 30, commissionPct: 25 },
  { id: 'srv-blowdry', name: 'سشوار / بيبي ليس احترافي', category: 'شعر', price: 180, durationMins: 40, commissionPct: 25 },
  { id: 'srv-dye', name: 'صبغة وتلوين شعر كامل', category: 'صبغة', price: 650, durationMins: 90, commissionPct: 20 },
  { id: 'srv-protein', name: 'جلسة بروتين / كيراتين علاجي', category: 'علاج', price: 1400, durationMins: 120, commissionPct: 18 },
  { id: 'srv-makeup', name: 'مكياج سواريه كامل', category: 'تجميل', price: 850, durationMins: 75, commissionPct: 30 },
  { id: 'srv-skin', name: 'تنظيف بشرة عميق + ماسك', category: 'بشرة', price: 400, durationMins: 50, commissionPct: 25 },
  { id: 'srv-nails', name: 'باديكير ومانيكير + جيل بوليش', category: 'أظافر', price: 320, durationMins: 45, commissionPct: 25 },
  { id: 'srv-bride', name: 'باقة تجهيز عروسة شاملة', category: 'عرائس', price: 3500, durationMins: 240, commissionPct: 15 },
];

const SUPPLY_CATEGORIES = [
  'مستلزمات كوافير',
  'صبغات وكيماويات',
  'عناية بالشعر وبروتين',
  'عناية بالبشرة ومكياج',
  'أدوات ومعدات حلاقة وتجميل',
  'إكسسوارات وعرائس',
];

const SALON_EXPENSE_CATEGORIES = [
  'مستلزمات وخامات تشغيل كوافير',
  'عمولات متخصصين كوافير',
  'إيجار ومرافق الكوافير',
  'صيانة أجهزة ومعدات تجميل',
  'دعاية وإعلان سوشيال ميديا',
  'ضيافة ونظافة',
];

const APPT_STATUS_META = {
  booked: { ar: 'محجوز', en: 'Booked', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  in_progress: { ar: 'قيد التنفيذ', en: 'In Progress', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  completed: { ar: 'مكتمل', en: 'Completed', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  cancelled: { ar: 'ملغي', en: 'Cancelled', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
};

const PAYMENT_METHODS = ['نقدي', 'تحويل بنكي', 'إنستاباي', 'فودافون كاش', 'بطاقة'];

export function SalonBeautyPage({ initialView = 'salon-dashboard', onSelectTab }) {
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
      apptView: admin || hasPermission('salons.appointments_view') || hasPermission('salons.appointments_manage') || hasPermission('salons.access'),
      apptManage: admin || hasPermission('salons.appointments_manage'),
      pos: admin || hasPermission('salons.pos'),
      supplies: admin || hasPermission('salons.supplies'),
      packages: admin || hasPermission('salons.packages'),
      specialists: admin || hasPermission('salons.specialists'),
      expenses: admin || hasPermission('salons.expenses'),
      reports: admin || hasPermission('salons.reports'),
      settings: admin || hasPermission('salons.settings'),
      treasuryVault: admin || hasPermission('treasury.access') || hasPermission('module.treasury'),
      installments: admin || planAccess.isModuleAllowed('installments'),
    };
  }, [isSuperAdmin, isCompanyAdmin, hasPermission, planAccess]);

  const [selectedBranch, setSelectedBranch] = useState('all');

  const allBranchesList = useMemo(() => {
    const s = new Set([settings?.branchName || 'الفرع الرئيسي']);
    (addonData?.branches || []).forEach((b) => {
      if (typeof b === 'string' && b.trim()) s.add(b.trim());
      else if (b?.name) s.add(String(b.name).trim());
    });
    return Array.from(s);
  }, [settings?.branchName, addonData?.branches]);

  const branchScope = useMemo(
    () =>
      getBranchScope({
        user,
        settings,
        plans,
        isSuperAdmin,
        isCompanyAdmin,
        hasPermission,
        allBranches: allBranchesList,
        requestedBranch: selectedBranch,
      }),
    [user, settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission, allBranchesList, selectedBranch]
  );

  const activeBranchFilter = branchScope.effectiveBranchFilter || 'all';
  const defaultBranchName =
    activeBranchFilter !== 'all'
      ? activeBranchFilter
      : branchScope.defaultBranch || settings?.branchName || 'الفرع الرئيسي';

  const matchBranch = (recBranch) =>
    activeBranchFilter === 'all' ||
    sameBranchName(recBranch || defaultBranchName, activeBranchFilter, defaultBranchName);

  const [view, setView] = useState(() => VIEW_FROM_TAB[initialView] || 'dashboard');
  useEffect(() => {
    if (VIEW_FROM_TAB[initialView]) setView(VIEW_FROM_TAB[initialView]);
  }, [initialView]);

  const visibleSubpages = useMemo(
    () =>
      SALON_SUBPAGES.filter(
        (sp) =>
          planAccess.isSalonPageEnabled(sp.id) &&
          planAccess.checkTabAccess(sp.id).allowed
      ),
    [planAccess]
  );

  const navigateView = (nextView) => {
    setView(nextView);
    const tabId = TAB_FROM_VIEW[nextView];
    if (tabId && onSelectTab) onSelectTab(tabId);
  };

  // Raw data collections
  const appointments = useMemo(
    () => (Array.isArray(addonData.salon_appointments) ? addonData.salon_appointments : []).filter((a) => matchBranch(a.branch)),
    [addonData.salon_appointments, activeBranchFilter]
  );
  const customServices = useMemo(
    () => (Array.isArray(addonData.salon_services) && addonData.salon_services.length > 0 ? addonData.salon_services : DEFAULT_SALON_SERVICES),
    [addonData.salon_services]
  );
  const checkouts = useMemo(
    () => (Array.isArray(addonData.salon_checkouts) ? addonData.salon_checkouts : []).filter((c) => matchBranch(c.branch)),
    [addonData.salon_checkouts, activeBranchFilter]
  );
  const packagesList = useMemo(
    () => (Array.isArray(addonData.salon_packages) ? addonData.salon_packages : []).filter((p) => matchBranch(p.branch)),
    [addonData.salon_packages, activeBranchFilter]
  );
  const specialists = useMemo(
    () => (Array.isArray(addonData.salon_specialists) ? addonData.salon_specialists : []).filter((s) => matchBranch(s.branch)),
    [addonData.salon_specialists, activeBranchFilter]
  );
  const collections = useMemo(
    () => (Array.isArray(addonData.salon_collections) ? addonData.salon_collections : []).filter((c) => matchBranch(c.branch)),
    [addonData.salon_collections, activeBranchFilter]
  );
  const supplyLogs = useMemo(
    () => (Array.isArray(addonData.salon_supply_logs) ? addonData.salon_supply_logs : []).filter((l) => matchBranch(l.branch)),
    [addonData.salon_supply_logs, activeBranchFilter]
  );
  const salonExpenses = useMemo(
    () =>
      (expenses || [])
        .filter((e) => e.moduleSource === 'salons' || String(e.category || '').includes('كوافير') || String(e.category || '').includes('صالون'))
        .filter((e) => matchBranch(e.branch)),
    [expenses, activeBranchFilter]
  );
  const vaults = useMemo(
    () =>
      Array.isArray(addonData.accounts) && addonData.accounts.length > 0
        ? addonData.accounts
        : [{ id: 'vault-main', name: 'الخزينة الرئيسية' }],
    [addonData.accounts]
  );

  // Supplies filter from core products
  const [showAllProductsInSupplies, setShowAllProductsInSupplies] = useState(false);
  const [salonBulkPriceCfg, setSalonBulkPriceCfg] = useState(null);
  const isSalonSupplyProduct = (p) => {
    if (!p) return false;
    if (p.isSalonSupply) return true;
    const cat = String(p.category || '');
    const nm = String(p.name || '');
    return (
      SUPPLY_CATEGORIES.some((c) => cat.includes(c) || cat.includes('تجميل') || cat.includes('كوافير') || cat.includes('شعر') || cat.includes('بشرة')) ||
      /صبغة|بروتين|كيراتين|سيروم|شامبو|بلسم|حمام كريم|ماكينة|استشوار|مكواة|مكياج|كوافير|أظافر|مانيكير|شمع|حناء/.test(nm)
    );
  };
  const salonProducts = useMemo(
    () => (products || []).filter((p) => (showAllProductsInSupplies ? true : isSalonSupplyProduct(p) || (products || []).length <= 15)),
    [products, showAllProductsInSupplies]
  );
  const lowStockSupplies = useMemo(
    () => salonProducts.filter((p) => Number(p.stock || 0) <= Number(p.alertQty || 3)),
    [salonProducts]
  );

  // Treasury Sync Helper
  const syncSalonCollectionToTreasury = async (col) => {
    if (!col || !can.treasuryVault) return null;
    const targetVault = vaults.find((v) => v.id === col.vaultId) || vaults[0] || { id: 'vault-main', name: 'الخزينة الرئيسية' };
    const remRec = {
      id: `tr-sal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      refNo: col.receiptNo || `SAL-TR-${String(Date.now()).slice(-5)}`,
      type: 'remittance',
      sourceType: 'salon_collection',
      sourceReceiptNo: col.receiptNo,
      vaultId: targetVault.id,
      treasuryName: targetVault.name || 'الخزينة الرئيسية',
      staffUid: user?.uid || '',
      staffName: col.cashierName || currentUserName,
      branch: col.branch || defaultBranchName,
      amount: Number(col.amount || 0),
      paymentMethod: col.paymentMethod || 'نقدي',
      date: col.date || todayIso,
      notes: col.notes || `تحصيل كوافير ومستلزمات — ${col.customerName || 'عميل'}`,
      recordedBy: currentUserName,
      createdAt: new Date().toISOString(),
    };
    await saveAddonRecord('treasury_remittances', remRec);
    return remRec;
  };

  // Print Receipt Helper
  const printSalonReceipt = (titleAr, rowsHtml, footerHtml = '') => {
    const w = window.open('', '_blank', 'width=440,height=680');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${escapeHtml(titleAr)}</title>
    <style>
      body{font-family:Tahoma,Arial,sans-serif;padding:14px;color:#0f172a;font-size:12px}
      .top{text-align:center;border-bottom:2px dashed #94a3b8;padding-bottom:8px;margin-bottom:10px}
      .dev{font-size:10px;font-weight:800;color:#475569;margin-bottom:4px}
      .biz{font-size:16px;font-weight:900}
      table{width:100%;border-collapse:collapse;margin:8px 0}
      th,td{padding:5px 4px;border-bottom:1px solid #e2e8f0;text-align:right;font-size:11px}
      th{background:#f8fafc;font-weight:800}
      .tot{font-size:14px;font-weight:900;background:#f0fdf4;padding:8px;border-radius:8px;margin-top:8px;display:flex;justify-content:space-between}
      .meta{font-size:10px;color:#64748b;margin-top:10px;border-top:1px dashed #cbd5e1;padding-top:6px}
      @media print{body{padding:4px}}
    </style></head><body>
      <div class="top">
        <div class="dev">تم التطوير @ ELMGHRABI</div>
        <div class="biz">${escapeHtml(settings?.businessName || 'صالون وكوافير المغربي')}</div>
        <div style="font-size:11px;color:#475569">${escapeHtml(titleAr)}</div>
      </div>
      ${rowsHtml}
      ${footerHtml}
      <div class="meta">
        <div>التاريخ: ${escapeHtml(new Date().toLocaleString('ar-EG'))}</div>
        <div>تمت الطباعة بواسطة: <b>${escapeHtml(currentUserName)}</b></div>
      </div>
      <script>setTimeout(()=>window.print(),220)</script>
    </body></html>`);
    w.document.close();
  };

  // =========================================================================
  // APPOINTMENTS STATE & HANDLERS
  // =========================================================================
  const [apptModal, setApptModal] = useState(false);
  const [apptSearch, setApptSearch] = useState('');
  const [apptStatusFilter, setApptStatusFilter] = useState('all');
  const [apptForm, setApptForm] = useState({
    id: '',
    customerId: '',
    customerName: '',
    customerPhone: '',
    date: todayIso,
    time: '14:00',
    chair: 'كرسي 1',
    specialistId: '',
    specialistName: '',
    serviceName: DEFAULT_SALON_SERVICES[0].name,
    estimatedPrice: DEFAULT_SALON_SERVICES[0].price,
    deposit: 0,
    status: 'booked',
    branch: defaultBranchName,
    notes: '',
  });

  const handleSaveAppointment = async (e) => {
    e.preventDefault();
    const custObj = contacts.find((c) => c.id === apptForm.customerId);
    const specObj = specialists.find((s) => s.id === apptForm.specialistId);
    const finalCustName = custObj?.name || apptForm.customerName.trim();
    if (!finalCustName) return showToast(t('أدخل اسم العميلة/العميل', 'Enter client name'), 'error');

    const isNew = !apptForm.id;
    const apptId = apptForm.id || `sal-apt-${Date.now()}`;
    const rec = {
      ...apptForm,
      id: apptId,
      customerName: finalCustName,
      customerPhone: custObj?.phone || apptForm.customerPhone.trim(),
      specialistName: specObj?.name || apptForm.specialistName || 'غير محدد',
      estimatedPrice: Number(apptForm.estimatedPrice || 0),
      deposit: Number(apptForm.deposit || 0),
      branch: apptForm.branch || defaultBranchName,
      updatedAt: new Date().toISOString(),
    };
    await saveAddonRecord('salon_appointments', rec);

    if (isNew && rec.deposit > 0) {
      const col = {
        id: `sal-col-${Date.now()}`,
        receiptNo: `SAL-DEP-${String(Date.now()).slice(-5)}`,
        kind: 'appointment_deposit',
        customerName: rec.customerName,
        title: `عربون حجز (${rec.serviceName})`,
        amount: rec.deposit,
        paymentMethod: 'نقدي',
        branch: rec.branch,
        date: todayIso,
        cashierName: currentUserName,
      };
      await saveAddonRecord('salon_collections', col);
      await syncSalonCollectionToTreasury(col);
    }

    setApptModal(false);
    showToast(t('تم حفظ موعد الكوافير بنجاح', 'Appointment saved'));
  };

  // =========================================================================
  // POS CHECKOUT & SERVICE CATALOG STATE
  // =========================================================================
  const [posCatalogTab, setPosCatalogTab] = useState('services'); // 'services' | 'supplies'
  const [posSearch, setPosSearch] = useState('');
  const [posCart, setPosCart] = useState([]);
  const [posCustomerId, setPosCustomerId] = useState('');
  const [posCustomerName, setPosCustomerName] = useState('عميل مباشر');
  const [posSpecialistId, setPosSpecialistId] = useState('');
  const [posDiscount, setPosDiscount] = useState(0);
  const [posPaymentMethod, setPosPaymentMethod] = useState('نقدي');
  const [posVaultId, setPosVaultId] = useState('vault-main');
  const [posLinkedApptId, setPosLinkedApptId] = useState('');
  const [posConsumedItems, setPosConsumedItems] = useState([]); // { productId, name, qty, unitCost }
  const [consumePickId, setConsumePickId] = useState('');
  const [consumePickQty, setConsumePickQty] = useState(1);

  const [newServiceModal, setNewServiceModal] = useState(false);
  const [serviceDraft, setServiceDraft] = useState({ name: '', category: 'شعر', price: 200, durationMins: 45, commissionPct: 25 });

  const handleSaveCustomService = async (e) => {
    e.preventDefault();
    if (!serviceDraft.name.trim()) return;
    if (!addonData.salon_services || addonData.salon_services.length === 0) {
      for (const ds of DEFAULT_SALON_SERVICES) {
        await saveAddonRecord('salon_services', ds);
      }
    }
    await saveAddonRecord('salon_services', {
      id: `srv-${Date.now()}`,
      name: serviceDraft.name.trim(),
      category: serviceDraft.category || 'خدمات صالون',
      price: Number(serviceDraft.price || 0),
      durationMins: Number(serviceDraft.durationMins || 30),
      commissionPct: Number(serviceDraft.commissionPct || 20),
    });
    setNewServiceModal(false);
    setServiceDraft({ name: '', category: 'شعر', price: 200, durationMins: 45, commissionPct: 25 });
    showToast(t('تمت إضافة الخدمة لقائمة الكاشير', 'Service added to POS catalog'));
  };

  const addItemToPosCart = (item, kind) => {
    setPosCart((prev) => {
      const key = `${kind}:${item.id}`;
      const existing = prev.find((r) => r.key === key);
      if (existing) {
        return prev.map((r) => (r.key === key ? { ...r, qty: r.qty + 1 } : r));
      }
      return [
        ...prev,
        {
          key,
          refId: item.id,
          kind, // 'service' | 'supply'
          name: item.name,
          price: Number(kind === 'service' ? item.price : item.salePrice || 0),
          costPrice: Number(kind === 'supply' ? item.costPrice || 0 : 0),
          qty: 1,
          commissionPct: Number(item.commissionPct || 0),
        },
      ];
    });
  };

  const sendAppointmentToPos = (appt) => {
    setPosLinkedApptId(appt.id);
    setPosCustomerId(appt.customerId || '');
    setPosCustomerName(appt.customerName || 'عميل');
    setPosSpecialistId(appt.specialistId || '');
    const matchedSrv = customServices.find((s) => s.name === appt.serviceName);
    setPosCart([
      {
        key: `service:${matchedSrv?.id || 'apt'}`,
        refId: matchedSrv?.id || 'apt-srv',
        kind: 'service',
        name: appt.serviceName || 'خدمة كوافير',
        price: Number(appt.estimatedPrice || matchedSrv?.price || 150),
        costPrice: 0,
        qty: 1,
        commissionPct: Number(matchedSrv?.commissionPct || 25),
      },
    ]);
    navigateView('pos');
    showToast(t(`تم تحميل موعد "${appt.customerName}" إلى شاشة الكاشير`, 'Appointment loaded into POS'));
  };

  const posSubtotal = posCart.reduce((s, r) => s + Number(r.price || 0) * Number(r.qty || 1), 0);
  const posServicesTotal = posCart
    .filter((r) => r.kind === 'service')
    .reduce((s, r) => s + Number(r.price || 0) * Number(r.qty || 1), 0);
  const posSuppliesRetailTotal = posCart
    .filter((r) => r.kind === 'supply')
    .reduce((s, r) => s + Number(r.price || 0) * Number(r.qty || 1), 0);
  const posSuppliesRetailCogs = posCart
    .filter((r) => r.kind === 'supply')
    .reduce((s, r) => s + Number(r.costPrice || 0) * Number(r.qty || 1), 0);
  const posConsumedCost = posConsumedItems.reduce((s, c) => s + Number(c.unitCost || 0) * Number(c.qty || 1), 0);
  const posTotal = Math.max(0, Math.round((posSubtotal - Number(posDiscount || 0)) * 100) / 100);

  const selectedSpecObj = specialists.find((s) => s.id === posSpecialistId);
  const posCommissionAmount = selectedSpecObj
    ? Math.round((posServicesTotal * Number(selectedSpecObj.commissionPct || 0)) / 100 * 100) / 100
    : 0;

  const handleCheckoutPos = async () => {
    if (posCart.length === 0) return showToast(t('أضف خدمة أو مستلزم كوافير أولاً', 'Add at least one service or supply item'), 'error');
    const custObj = contacts.find((c) => c.id === posCustomerId);
    const clientName = custObj?.name || posCustomerName.trim() || 'عميل مباشر';
    const receiptNo = `SAL-${String(Date.now()).slice(-6)}`;

    const checkoutRec = {
      id: `sal-chk-${Date.now()}`,
      receiptNo,
      date: todayIso,
      customerId: custObj?.id || '',
      customerName: clientName,
      specialistId: selectedSpecObj?.id || '',
      specialistName: selectedSpecObj?.name || 'غير محدد',
      commissionAmount: posCommissionAmount,
      items: posCart,
      consumedMaterials: posConsumedItems,
      consumedCost: posConsumedCost,
      servicesTotal: posServicesTotal,
      suppliesTotal: posSuppliesRetailTotal,
      suppliesCogs: posSuppliesRetailCogs,
      discount: Number(posDiscount || 0),
      total: posTotal,
      paymentMethod: posPaymentMethod,
      vaultId: posVaultId,
      branch: defaultBranchName,
      cashierName: currentUserName,
      createdAt: new Date().toISOString(),
    };
    await saveAddonRecord('salon_checkouts', checkoutRec);

    if (posTotal > 0) {
      const colRec = {
        id: `sal-col-${Date.now()}`,
        receiptNo,
        kind: 'service_pos',
        customerName: clientName,
        title: `فاتورة كوافير (${posCart.map((x) => x.name).slice(0, 2).join(' + ')})`,
        amount: posTotal,
        servicesAmount: posServicesTotal,
        suppliesAmount: posSuppliesRetailTotal,
        cogs: Math.round((posSuppliesRetailCogs + posConsumedCost) * 100) / 100,
        paymentMethod: posPaymentMethod,
        vaultId: posVaultId,
        branch: defaultBranchName,
        date: todayIso,
        cashierName: currentUserName,
      };
      await saveAddonRecord('salon_collections', colRec);
      await syncSalonCollectionToTreasury(colRec);
    }

    // Deduct sold supplies & consumed salon materials from core products stock
    const deductions = {};
    posCart
      .filter((r) => r.kind === 'supply')
      .forEach((r) => {
        deductions[r.refId] = (deductions[r.refId] || 0) + Number(r.qty || 1);
      });
    posConsumedItems.forEach((c) => {
      deductions[c.productId] = (deductions[c.productId] || 0) + Number(c.qty || 1);
    });

    for (const [prodId, qtyToDeduct] of Object.entries(deductions)) {
      const p = (products || []).find((x) => x.id === prodId);
      if (p) {
        const nextStock = Math.max(0, Number(p.stock || 0) - qtyToDeduct);
        await saveProduct({ ...p, stock: nextStock });
      }
    }

    for (const c of posConsumedItems) {
      await saveAddonRecord('salon_supply_logs', {
        id: `sal-sup-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        date: todayIso,
        productId: c.productId,
        productName: c.name,
        qty: Number(c.qty || 1),
        unitCost: Number(c.unitCost || 0),
        totalCost: Number(c.unitCost || 0) * Number(c.qty || 1),
        specialistId: selectedSpecObj?.id || '',
        specialistName: selectedSpecObj?.name || currentUserName,
        reason: `استهلاك تشغيلي بفاتورة ${receiptNo}`,
        branch: defaultBranchName,
      });
    }

    if (posLinkedApptId) {
      const apt = (addonData.salon_appointments || []).find((a) => a.id === posLinkedApptId);
      if (apt) {
        await saveAddonRecord('salon_appointments', { ...apt, status: 'completed', receiptNo });
      }
    }

    const itemsRows = posCart
      .map(
        (r) =>
          `<tr><td>${escapeHtml(r.name)} (${r.kind === 'service' ? 'خدمة' : 'مستلزم'})</td><td>${r.qty}</td><td>${formatMoney(
            r.price * r.qty
          )}</td></tr>`
      )
      .join('');
    printSalonReceipt(
      `إيصال كاشير الكوافير — ${receiptNo}`,
      `<div style="margin-bottom:6px;font-size:11px">العميل: <b>${escapeHtml(clientName)}</b>${
        selectedSpecObj ? ` | المتخصص: <b>${escapeHtml(selectedSpecObj.name)}</b>` : ''
      }</div>
       <table><thead><tr><th>البند</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>${itemsRows}</tbody></table>`,
      `${Number(posDiscount || 0) > 0 ? `<div style="font-size:11px;color:#b91c1c">الخصم: - ${formatMoney(posDiscount)}</div>` : ''}
       <div class="tot"><span>الإجمالي المدفوع (${escapeHtml(posPaymentMethod)}):</span><span>${formatMoney(posTotal)}</span></div>`
    );

    setPosCart([]);
    setPosConsumedItems([]);
    setPosDiscount(0);
    setPosLinkedApptId('');
    showToast(t(`تم إصدار إيصال الكوافير ${receiptNo} وربطه بالخزينة والمخزون`, `Receipt ${receiptNo} completed`));
  };

  // =========================================================================
  // SUPPLIES MANAGEMENT STATE
  // =========================================================================
  const [supplyModal, setSupplyModal] = useState(false);
  const [supplySearch, setSupplySearch] = useState('');
  const [supplyForm, setSupplyForm] = useState({
    id: '',
    name: '',
    sku: '',
    category: SUPPLY_CATEGORIES[0],
    costPrice: '',
    salePrice: '',
    stock: '',
    alertQty: 3,
    expiryDate: '',
    usageType: 'both', // 'retail' | 'internal' | 'both'
  });
  const [consumeModal, setConsumeModal] = useState(false);
  const [consumeDraft, setConsumeDraft] = useState({ productId: '', qty: 1, specialistId: '', reason: 'تشغيل جلسات الصالون' });

  const handleSaveSupplyProduct = async (e) => {
    e.preventDefault();
    if (!supplyForm.name.trim()) return;
    await saveProduct({
      id: supplyForm.id || undefined,
      name: supplyForm.name.trim(),
      sku: supplyForm.sku.trim() || `SLN-${String(Date.now()).slice(-5)}`,
      category: supplyForm.category || SUPPLY_CATEGORIES[0],
      costPrice: Number(supplyForm.costPrice || 0),
      salePrice: Number(supplyForm.salePrice || 0),
      stock: Number(supplyForm.stock || 0),
      alertQty: Number(supplyForm.alertQty || 3),
      expiryDate: supplyForm.expiryDate || '',
      isSalonSupply: true,
      salonUsageType: supplyForm.usageType || 'both',
      branch: defaultBranchName,
    });
    setSupplyModal(false);
    showToast(t('تم حفظ مستلزم الكوافير في المخزون الرئيسي بنجاح', 'Salon supply saved to inventory'));
  };

  const handleLogSupplyConsumption = async (e) => {
    e.preventDefault();
    const p = (products || []).find((x) => x.id === consumeDraft.productId);
    if (!p) return showToast(t('اختر الصنف/المستلزم أولاً', 'Select a supply item'), 'error');
    const qty = Math.max(0.1, Number(consumeDraft.qty || 1));
    const nextStock = Math.max(0, Number(p.stock || 0) - qty);
    await saveProduct({ ...p, stock: nextStock });
    const spObj = specialists.find((s) => s.id === consumeDraft.specialistId);
    await saveAddonRecord('salon_supply_logs', {
      id: `sal-sup-${Date.now()}`,
      date: todayIso,
      productId: p.id,
      productName: p.name,
      qty,
      unitCost: Number(p.costPrice || 0),
      totalCost: Math.round(Number(p.costPrice || 0) * qty * 100) / 100,
      specialistId: spObj?.id || '',
      specialistName: spObj?.name || currentUserName,
      reason: consumeDraft.reason || 'صرف خامات تشغيل',
      branch: defaultBranchName,
    });
    setConsumeModal(false);
    showToast(t('تم صرف المستلزم وخصمه من المخزون وحساب تكلفته', 'Supply consumption recorded'));
  };

  // =========================================================================
  // BRIDAL & VIP PACKAGES STATE
  // =========================================================================
  const [pkgModal, setPkgModal] = useState(false);
  const [pkgForm, setPkgForm] = useState({
    id: '',
    packageName: 'باقة تجهيز عروسة متكاملة',
    customerId: '',
    customerName: '',
    customerPhone: '',
    totalSessions: 4,
    usedSessions: 0,
    totalPrice: 3500,
    downPayment: 1000,
    paymentMethod: 'نقدي',
    eventDate: todayIso,
    branch: defaultBranchName,
    notes: '',
  });
  const [pkgPayModal, setPkgPayModal] = useState(null);
  const [pkgPayAmount, setPkgPayAmount] = useState('');
  const [pkgPayMethod, setPkgPayMethod] = useState('نقدي');

  const handleSavePackage = async (e) => {
    e.preventDefault();
    const custObj = contacts.find((c) => c.id === pkgForm.customerId);
    const custName = custObj?.name || pkgForm.customerName.trim();
    if (!custName || !pkgForm.packageName.trim()) {
      return showToast(t('أدخل اسم الباقة واسم العميلة', 'Package name & client required'), 'error');
    }
    const isNew = !pkgForm.id;
    const totalVal = Number(pkgForm.totalPrice || 0);
    const downVal = Number(pkgForm.downPayment || 0);
    const rec = {
      id: pkgForm.id || `sal-pkg-${Date.now()}`,
      packageName: pkgForm.packageName.trim(),
      customerId: custObj?.id || '',
      customerName: custName,
      customerPhone: custObj?.phone || pkgForm.customerPhone.trim(),
      totalSessions: Math.max(1, Number(pkgForm.totalSessions || 1)),
      usedSessions: Math.max(0, Number(pkgForm.usedSessions || 0)),
      totalPrice: totalVal,
      paidAmount: isNew ? downVal : Number(pkgForm.paidAmount || downVal),
      remainingAmount: Math.max(0, totalVal - (isNew ? downVal : Number(pkgForm.paidAmount || downVal))),
      eventDate: pkgForm.eventDate || todayIso,
      branch: pkgForm.branch || defaultBranchName,
      notes: pkgForm.notes || '',
      createdAt: pkgForm.createdAt || new Date().toISOString(),
    };
    await saveAddonRecord('salon_packages', rec);

    if (isNew && downVal > 0) {
      const col = {
        id: `sal-col-${Date.now()}`,
        receiptNo: `SAL-PKG-${String(Date.now()).slice(-5)}`,
        kind: 'package',
        packageId: rec.id,
        customerName: rec.customerName,
        title: `مقدم باقة (${rec.packageName})`,
        amount: downVal,
        paymentMethod: pkgForm.paymentMethod || 'نقدي',
        branch: rec.branch,
        date: todayIso,
        cashierName: currentUserName,
      };
      await saveAddonRecord('salon_collections', col);
      await syncSalonCollectionToTreasury(col);
    }
    setPkgModal(false);
    showToast(t('تم حفظ الباقة وتسجيل التحصيل بنجاح', 'Package saved'));
  };

  const handleCollectPackagePayment = async (e) => {
    e.preventDefault();
    if (!pkgPayModal) return;
    const amt = Number(pkgPayAmount || 0);
    if (amt <= 0) return;
    const nextPaid = Math.min(Number(pkgPayModal.totalPrice || 0), Number(pkgPayModal.paidAmount || 0) + amt);
    const nextRem = Math.max(0, Number(pkgPayModal.totalPrice || 0) - nextPaid);
    await saveAddonRecord('salon_packages', { ...pkgPayModal, paidAmount: nextPaid, remainingAmount: nextRem });
    const col = {
      id: `sal-col-${Date.now()}`,
      receiptNo: `SAL-PK-${String(Date.now()).slice(-5)}`,
      kind: 'package',
      packageId: pkgPayModal.id,
      customerName: pkgPayModal.customerName,
      title: `سداد باقة (${pkgPayModal.packageName})`,
      amount: amt,
      paymentMethod: pkgPayMethod,
      branch: pkgPayModal.branch || defaultBranchName,
      date: todayIso,
      cashierName: currentUserName,
    };
    await saveAddonRecord('salon_collections', col);
    await syncSalonCollectionToTreasury(col);
    setPkgPayModal(null);
    setPkgPayAmount('');
    showToast(t(`تم تحصيل ${formatMoney(amt)} لصالح الباقة وربطه بالخزينة`, 'Package payment collected'));
  };

  // =========================================================================
  // SPECIALISTS & COMMISSIONS STATE
  // =========================================================================
  const [specModal, setSpecModal] = useState(false);
  const [specForm, setSpecForm] = useState({
    id: '',
    name: '',
    specialty: 'شعر وصبغة',
    chair: 'كرسي 1',
    mobile: '',
    commissionPct: 25,
    baseSalary: 0,
    branch: defaultBranchName,
    active: true,
  });

  const handleSaveSpecialist = async (e) => {
    e.preventDefault();
    if (!specForm.name.trim()) return;
    await saveAddonRecord('salon_specialists', {
      ...specForm,
      id: specForm.id || `sal-sp-${Date.now()}`,
      name: specForm.name.trim(),
      commissionPct: Number(specForm.commissionPct || 0),
      baseSalary: Number(specForm.baseSalary || 0),
      branch: specForm.branch || defaultBranchName,
    });
    setSpecModal(false);
    showToast(t('تم حفظ بيانات المتخصص/الكوافير بنجاح', 'Specialist saved'));
  };

  const handlePayoutSpecialist = async (spec, dueAmt) => {
    if (dueAmt <= 0) return showToast(t('لا توجد عمولة مستحقة حالياً', 'No due commission'), 'info');
    await saveExpense({
      date: todayIso,
      category: 'عمولات متخصصين كوافير',
      description: `صرف عمولة ${spec.name} (${spec.specialty || 'كوافير'})`,
      amount: dueAmt,
      paymentMethod: 'نقدي',
      branch: spec.branch || defaultBranchName,
      moduleSource: 'salons',
      specialistId: spec.id,
    });
    showToast(t(`تم صرف عمولة ${formatMoney(dueAmt)} وتسجيلها في مصروفات الكوافير`, 'Commission paid out'));
  };

  // =========================================================================
  // SALON EXPENSES STATE
  // =========================================================================
  const [expModal, setExpModal] = useState(false);
  const [expForm, setExpForm] = useState({
    category: SALON_EXPENSE_CATEGORIES[0],
    description: '',
    amount: '',
    paymentMethod: 'نقدي',
    date: todayIso,
    branch: defaultBranchName,
  });

  // =========================================================================
  // QUICK ADD CLIENT MODAL (Shared across POS, Appointments & Packages)
  // =========================================================================
  const [quickClientTarget, setQuickClientTarget] = useState(null); // 'pos' | 'appt' | 'pkg' | null
  const [quickClientForm, setQuickClientForm] = useState({ name: '', phone: '', notes: '' });
  const [savingQuickClient, setSavingQuickClient] = useState(false);

  const openQuickClientModal = (target) => {
    setQuickClientTarget(target);
    setQuickClientForm({ name: '', phone: '', notes: '' });
  };

  const handleSaveQuickClient = async (e) => {
    e.preventDefault();
    const cleanName = quickClientForm.name.trim();
    if (!cleanName) return showToast(t('أدخل اسم العميل/العميلة أولاً', 'Enter client name first'), 'error');
    setSavingQuickClient(true);
    try {
      const saved = await saveContact({
        name: cleanName,
        phone: quickClientForm.phone.trim(),
        notes: quickClientForm.notes.trim(),
        type: 'customer',
        branch: defaultBranchName,
      });
      if (saved?.id) {
        if (quickClientTarget === 'pos') {
          setPosCustomerId(saved.id);
          setPosCustomerName(saved.name || cleanName);
        } else if (quickClientTarget === 'appt') {
          setApptForm((p) => ({
            ...p,
            customerId: saved.id,
            customerName: saved.name || cleanName,
            customerPhone: saved.phone || quickClientForm.phone.trim(),
          }));
        } else if (quickClientTarget === 'pkg') {
          setPkgForm((p) => ({
            ...p,
            customerId: saved.id,
            customerName: saved.name || cleanName,
            customerPhone: saved.phone || quickClientForm.phone.trim(),
          }));
        }
        setQuickClientTarget(null);
      }
    } finally {
      setSavingQuickClient(false);
    }
  };

  const handleSaveSalonExpense = async (e) => {
    e.preventDefault();
    const amt = Number(expForm.amount || 0);
    if (amt <= 0) return;
    await saveExpense({
      ...expForm,
      amount: amt,
      moduleSource: 'salons',
    });
    setExpModal(false);
    setExpForm({
      category: SALON_EXPENSE_CATEGORIES[0],
      description: '',
      amount: '',
      paymentMethod: 'نقدي',
      date: todayIso,
      branch: defaultBranchName,
    });
    showToast(t('تم تسجيل مصروف الكوافير وربطه بالربح والخسارة', 'Salon expense recorded'));
  };

  // =========================================================================
  // P&L & ANALYTICS METRICS
  // =========================================================================
  const [repFrom, setRepFrom] = useState('');
  const [repTo, setRepTo] = useState('');

  const repMetrics = useMemo(() => {
    const inRange = (d) => (!repFrom || (d || '') >= repFrom) && (!repTo || (d || '') <= repTo);
    const fChk = checkouts.filter((c) => inRange(c.date));
    const fCols = collections.filter((c) => inRange(c.date));
    const fLogs = supplyLogs.filter((l) => inRange(l.date));
    const fExp = salonExpenses.filter((e) => inRange(e.date));

    const servicesRev = fChk.reduce((s, c) => s + Number(c.servicesTotal || 0), 0);
    const retailRev = fChk.reduce((s, c) => s + Number(c.suppliesTotal || 0), 0);
    const retailCogs = fChk.reduce((s, c) => s + Number(c.suppliesCogs || 0), 0);
    const discountsTotal = fChk.reduce((s, c) => s + Number(c.discount || 0), 0);
    const pkgAndDepRev = fCols
      .filter((c) => c.kind === 'package' || c.kind === 'appointment_deposit')
      .reduce((s, c) => s + Number(c.amount || 0), 0);
    const consumedMatCost = fLogs.reduce((s, l) => s + Number(l.totalCost || 0), 0);
    const expTotal = fExp.reduce((s, e) => s + Number(e.amount || 0), 0);
    const accruedComms = fChk.reduce((s, c) => s + Number(c.commissionAmount || 0), 0);

    const totalGrossRev = Math.round((servicesRev + retailRev + pkgAndDepRev - discountsTotal) * 100) / 100;
    const netProfit = Math.round((totalGrossRev - retailCogs - consumedMatCost - expTotal) * 100) / 100;

    return {
      servicesRev,
      retailRev,
      retailCogs,
      discountsTotal,
      pkgAndDepRev,
      consumedMatCost,
      expTotal,
      accruedComms,
      totalGrossRev,
      netProfit,
      fChk,
      fExp,
    };
  }, [checkouts, collections, supplyLogs, salonExpenses, repFrom, repTo]);

  const todayAppointments = appointments.filter((a) => a.date === todayIso);
  const todayRevenue = collections
    .filter((c) => c.date === todayIso)
    .reduce((s, c) => s + Number(c.amount || 0), 0);

  const isStandaloneSalonActive = Boolean(
    settings.activeSector?.focusMode &&
      Array.isArray(settings.activeSector?.essentialModules) &&
      settings.activeSector.essentialModules.includes('salons') &&
      settings.activeSector.essentialModules.length === 1
  );

  const toggleStandaloneSalonMode = async () => {
    if (isStandaloneSalonActive) {
      await updateSettings({ activeSector: null });
      showToast(t('تمت استعادة جميع أقسام المنصة بجانب قسم الكوافيرات', 'All platform modules restored'));
    } else {
      await updateSettings({
        activeSector: {
          sector: 'إدارة الكوافيرات ومستلزماتها (تشغيل مستقل)',
          focusMode: true,
          coreGroups: [],
          essentialModules: ['salons'],
          updatedAt: new Date().toISOString(),
        },
      });
      showToast(t('تم تفعيل تشغيل قسم الكوافيرات ومستلزماتها لوحده بنجاح!', 'Salon module activated in standalone mode!'));
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header & Sub-Navigation Ribbon */}
      <div className="bg-gradient-to-l from-fuchsia-950 via-rose-900 to-slate-900 rounded-3xl p-5 sm:p-6 text-white shadow-lg no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Scissors className="w-6 h-6 text-pink-200" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black">
                  {t('إدارة الكوافيرات ومستلزماتها الاحترافي', 'Salon, Beauty & Supplies Pro')}
                </h1>
                {isStandaloneSalonActive && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black">
                    {t('يعمل منفرداً', 'Standalone Active')}
                  </span>
                )}
              </div>
              <p className="text-xs text-pink-100/90 mt-0.5">
                {t(
                  'حجوزات المواعيد والكراسي • كاشير الخدمات والمستلزمات • باقات العرائس • عمولات الكوافيرات • الربط مع الخزينة والربح والخسارة',
                  'Appointments, Salon POS, Beauty Supplies Stock, Bridal Packages, Stylist Commissions & Treasury/P&L Sync'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {branchScope.showBranchFilter && (
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-extrabold outline-none"
              >
                <option value="all" className="text-slate-900">{t('كل الفروع', 'All Branches')}</option>
                {(branchScope.scopedBranchesList || allBranchesList).map((b) => (
                  <option key={b} value={b} className="text-slate-900">{b}</option>
                ))}
              </select>
            )}
            {(isCompanyAdmin || isSuperAdmin) && (
              <button
                type="button"
                onClick={toggleStandaloneSalonMode}
                className={`px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition ${
                  isStandaloneSalonActive
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                {isStandaloneSalonActive
                  ? t('إظهار باقي أقسام المنصة', 'Show All Sections')
                  : t('تشغيل القسم لوحده', 'Run Standalone')}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-white text-slate-900 hover:bg-pink-50 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {t('طباعة', 'Print')}
            </button>
          </div>
        </div>

        {/* Sub-page Navigation Pills */}
        <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-white/15">
          {visibleSubpages.map((sp) => {
            const targetView = VIEW_FROM_TAB[sp.id];
            const active = view === targetView;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => navigateView(targetView)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? 'bg-white text-rose-900 shadow-sm'
                    : 'bg-white/10 text-pink-50 hover:bg-white/20'
                }`}
              >
                {t(sp.labelAr, sp.labelEn)}
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: DASHBOARD */}
      {/* =================================================================== */}
      {view === 'dashboard' && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-500">{t('تحصيل اليوم (خدمات ومستلزمات)', "Today's Collections")}</div>
                <div className="text-xl font-black text-emerald-700 mt-1">{formatMoney(todayRevenue)}</div>
                <div className="text-[10px] text-slate-400 font-bold mt-0.5">
                  {t('إجمالي الإيرادات:', 'Gross Rev:')} {formatMoney(repMetrics.totalGrossRev)}
                </div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Banknote className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-500">{t('حجوزات اليوم / النشطة', "Today's Appointments")}</div>
                <div className="text-xl font-black text-rose-700 mt-1">
                  {todayAppointments.length}{' '}
                  <span className="text-xs font-bold text-slate-400">/ {appointments.length}</span>
                </div>
                <div className="text-[10px] text-slate-400 font-bold mt-0.5">
                  {appointments.filter((a) => a.status === 'booked').length} {t('في الانتظار', 'booked')}
                </div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-500">{t('مستلزمات الكوافير / النواقص', 'Supplies & Low Stock')}</div>
                <div className="text-xl font-black text-indigo-700 mt-1">{salonProducts.length}</div>
                <div className={`text-[10px] font-bold mt-0.5 ${lowStockSupplies.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {lowStockSupplies.length} {t('صنف قارب على النفاد', 'low stock alerts')}
                </div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Package className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-500">{t('صافي ربح الكوافير', 'Net Salon Profit')}</div>
                <div className={`text-xl font-black mt-1 ${repMetrics.netProfit >= 0 ? 'text-blue-700' : 'text-rose-700'}`}>
                  {formatMoney(repMetrics.netProfit)}
                </div>
                <div className="text-[10px] text-slate-400 font-bold mt-0.5">
                  {packagesList.length} {t('باقة عرائس/VIP', 'VIP packages')} • {specialists.length} {t('متخصص', 'stylists')}
                </div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Quick Action Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print">
            {[
              { id: 'pos', title: t('كاشير الخدمات والمستلزمات', 'Salon POS Checkout'), desc: t('حاسب العملاء واخصم المستلزمات', 'Bill services & supplies'), icon: ShoppingBag, cls: 'bg-rose-600 text-white' },
              { id: 'appointments', title: t('جدول المواعيد والكراسي', 'Appointments & Chairs'), desc: t('احجز مواعيد الصالون والغرف', 'Schedule chairs & rooms'), icon: Calendar, cls: 'bg-indigo-600 text-white' },
              { id: 'supplies', title: t('مخزون مستلزمات الكوافير', 'Beauty Supplies Stock'), desc: t('صبغات، بروتين، أدوات وصرف خامات', 'Dyes, keratin & usage logs'), icon: Package, cls: 'bg-emerald-600 text-white' },
              { id: 'packages', title: t('باقات العرائس والاشتراكات', 'Bridal & VIP Packages'), desc: t('تتبع الجلسات والمقدمات والمتبقي', 'Track sessions & downpayments'), icon: Gift, cls: 'bg-amber-600 text-white' },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => navigateView(card.id)}
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:border-rose-300 text-start transition flex items-start gap-3 cursor-pointer"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.cls}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-black text-xs text-slate-900">{card.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{card.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            {/* Today's Agenda */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-black text-sm text-slate-900">{t('مواعيد اليوم', "Today's Salon Schedule")}</h3>
                {can.apptManage && (
                  <button
                    type="button"
                    onClick={() => {
                      setApptForm({
                        id: '',
                        customerId: '',
                        customerName: '',
                        customerPhone: '',
                        date: todayIso,
                        time: '14:00',
                        chair: 'كرسي 1',
                        specialistId: specialists[0]?.id || '',
                        specialistName: specialists[0]?.name || '',
                        serviceName: customServices[0]?.name || '',
                        estimatedPrice: customServices[0]?.price || 150,
                        deposit: 0,
                        status: 'booked',
                        branch: defaultBranchName,
                        notes: '',
                      });
                      setApptModal(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-black cursor-pointer"
                  >
                    + {t('حجز جديد', 'New Booking')}
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-100">
                {todayAppointments.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 font-bold">
                    {t('لا توجد مواعيد مسجلة لليوم حتى الآن.', 'No appointments scheduled for today yet.')}
                  </div>
                ) : (
                  todayAppointments.slice(0, 6).map((a) => {
                    const st = APPT_STATUS_META[a.status] || APPT_STATUS_META.booked;
                    return (
                      <div key={a.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-black text-slate-900">{a.customerName} — {a.serviceName}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {a.time} • {a.chair} • {a.specialistName}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${st.cls}`}>{st.ar}</span>
                          {a.status !== 'completed' && a.status !== 'cancelled' && can.pos && (
                            <button
                              type="button"
                              onClick={() => sendAppointmentToPos(a)}
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black cursor-pointer"
                            >
                              {t('دفع', 'Pay')}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Low Stock Salon Supplies */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  {t('تنبيه نواقص مستلزمات الكوافير', 'Low Stock Salon Supplies')}
                </h3>
                <button
                  type="button"
                  onClick={() => navigateView('supplies')}
                  className="text-xs font-black text-indigo-600 hover:underline cursor-pointer"
                >
                  {t('عرض المخزون', 'Manage Stock')}
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {lowStockSupplies.length === 0 ? (
                  <div className="p-8 text-center text-xs text-emerald-600 font-bold">
                    {t('جميع مستلزمات الكوافير متوفرة بكميات آمنة.', 'All salon supplies are well stocked.')}
                  </div>
                ) : (
                  lowStockSupplies.slice(0, 6).map((p) => (
                    <div key={p.id} className="p-3.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-black text-slate-900">{p.name}</div>
                        <div className="text-[10px] text-slate-500">{p.category}</div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-black">
                        {t('المتبقي:', 'Stock:')} {p.stock}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: APPOINTMENTS & CHAIRS */}
      {/* =================================================================== */}
      {view === 'appointments' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-64">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  value={apptSearch}
                  onChange={(e) => setApptSearch(e.target.value)}
                  placeholder={t('بحث باسم العميل أو الخدمة أو الكرسي...', 'Search client, service or chair...')}
                  className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-rose-500"
                />
              </div>
              <select
                value={apptStatusFilter}
                onChange={(e) => setApptStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
              >
                <option value="all">{t('كل الحالات', 'All Statuses')}</option>
                {Object.entries(APPT_STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.ar}</option>
                ))}
              </select>
            </div>

            {can.apptManage && (
              <button
                type="button"
                onClick={() => {
                  setApptForm({
                    id: '',
                    customerId: '',
                    customerName: '',
                    customerPhone: '',
                    date: todayIso,
                    time: '14:00',
                    chair: 'كرسي 1',
                    specialistId: specialists[0]?.id || '',
                    specialistName: specialists[0]?.name || '',
                    serviceName: customServices[0]?.name || '',
                    estimatedPrice: customServices[0]?.price || 150,
                    deposit: 0,
                    status: 'booked',
                    branch: defaultBranchName,
                    notes: '',
                  });
                  setApptModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('إضافة حجز موعد', 'Add Appointment')}
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('العميل / الموبايل', 'Client')}</th>
                  <th className="px-4 py-3 text-start">{t('الموعد والكرسي', 'Date, Time & Chair')}</th>
                  <th className="px-4 py-3 text-start">{t('الخدمة والمتخصص', 'Service & Stylist')}</th>
                  <th className="px-4 py-3 text-center">{t('السعر / العربون', 'Est. Price / Deposit')}</th>
                  <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-4 py-3 text-center no-print">{t('الإجراء', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments
                  .filter((a) => apptStatusFilter === 'all' || a.status === apptStatusFilter)
                  .filter(
                    (a) =>
                      !apptSearch.trim() ||
                      (a.customerName || '').toLowerCase().includes(apptSearch.toLowerCase()) ||
                      (a.serviceName || '').toLowerCase().includes(apptSearch.toLowerCase()) ||
                      (a.chair || '').toLowerCase().includes(apptSearch.toLowerCase())
                  )
                  .map((a) => {
                    const st = APPT_STATUS_META[a.status] || APPT_STATUS_META.booked;
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-black text-slate-900">{a.customerName}</div>
                          <div className="text-[11px] text-slate-500 font-mono" dir="ltr">{a.customerPhone || '—'}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-800">{a.date} • {a.time}</div>
                          <div className="text-[11px] text-indigo-700 font-bold">{a.chair}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{a.serviceName}</div>
                          <div className="text-[11px] text-slate-500">{a.specialistName}</div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="font-black text-slate-900">{formatMoney(a.estimatedPrice)}</div>
                          {Number(a.deposit || 0) > 0 && (
                            <div className="text-[10px] text-emerald-700 font-bold">عربون: {formatMoney(a.deposit)}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <select
                            disabled={!can.apptManage}
                            value={a.status || 'booked'}
                            onChange={(e) => saveAddonRecord('salon_appointments', { ...a, status: e.target.value })}
                            className={`px-2 py-1 rounded-lg border text-[11px] font-black ${st.cls}`}
                          >
                            {Object.entries(APPT_STATUS_META).map(([k, v]) => (
                              <option key={k} value={k}>{v.ar}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-center no-print">
                          <div className="flex items-center justify-center gap-1">
                            {can.pos && a.status !== 'completed' && a.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => sendAppointmentToPos(a)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black cursor-pointer"
                              >
                                {t('تحويل للكاشير', 'Checkout')}
                              </button>
                            )}
                            {can.apptManage && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setApptForm(a);
                                    setApptModal(true);
                                  }}
                                  className="p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeAddonRecord('salon_appointments', a.id)}
                                  className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: SALON POS (SERVICES + BEAUTY SUPPLIES + CONSUMABLES) */}
      {/* =================================================================== */}
      {view === 'pos' && (
        <div className="grid lg:grid-cols-12 gap-4">
          {/* Catalog Panel */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-black">
                <button
                  type="button"
                  onClick={() => setPosCatalogTab('services')}
                  className={`px-3 py-1.5 rounded-lg cursor-pointer ${posCatalogTab === 'services' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-600'}`}
                >
                  {t('خدمات الكوافير والتجميل', 'Salon Services')}
                </button>
                <button
                  type="button"
                  onClick={() => setPosCatalogTab('supplies')}
                  className={`px-3 py-1.5 rounded-lg cursor-pointer ${posCatalogTab === 'supplies' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}
                >
                  {t('مستلزمات التجميل (بيع)', 'Beauty Supplies (Retail)')}
                </button>
              </div>
              <div className="flex items-center gap-2">
                {can.pos && (
                  <button
                    type="button"
                    onClick={() =>
                      setSalonBulkPriceCfg(
                        posCatalogTab === 'services'
                          ? { type: 'services' }
                          : { type: 'supplies' }
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    {posCatalogTab === 'services'
                      ? t('تسعير جماعي للخدمات', 'Bulk Price Services')
                      : t('تسعير جماعي للمستلزمات', 'Bulk Price Supplies')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNewServiceModal(true)}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-black cursor-pointer"
                >
                  + {t('خدمة جديدة', 'New Service')}
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={posSearch}
                onChange={(e) => setPosSearch(e.target.value)}
                placeholder={t('ابحث عن خدمة أو مستلزم كوافير...', 'Search service or beauty product...')}
                className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-rose-500"
              />
            </div>

            {posCatalogTab === 'services' ? (
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto pe-1">
                {customServices
                  .filter((s) => !posSearch.trim() || s.name.toLowerCase().includes(posSearch.toLowerCase()))
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => addItemToPosCart(s, 'service')}
                      className="p-3 rounded-xl border border-rose-100 bg-rose-50/40 hover:bg-rose-50 hover:border-rose-300 text-start transition cursor-pointer"
                    >
                      <div className="text-[10px] font-black text-rose-600">{s.category} • {s.durationMins || 30} د</div>
                      <div className="font-black text-xs text-slate-900 mt-0.5 line-clamp-2">{s.name}</div>
                      <div className="text-sm font-black text-emerald-700 mt-1.5">{formatMoney(s.price)}</div>
                    </button>
                  ))}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto pe-1">
                {salonProducts
                  .filter((p) => !posSearch.trim() || p.name.toLowerCase().includes(posSearch.toLowerCase()))
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={Number(p.stock || 0) <= 0}
                      onClick={() => addItemToPosCart(p, 'supply')}
                      className="p-3 rounded-xl border border-indigo-100 bg-indigo-50/40 hover:bg-indigo-50 hover:border-indigo-300 text-start transition cursor-pointer disabled:opacity-45"
                    >
                      <div className="flex items-center justify-between text-[10px] font-black">
                        <span className="text-indigo-600 truncate">{p.category}</span>
                        <span className={Number(p.stock || 0) <= 3 ? 'text-rose-600' : 'text-slate-500'}>مخزون: {p.stock}</span>
                      </div>
                      <div className="font-black text-xs text-slate-900 mt-0.5 line-clamp-2">{p.name}</div>
                      <div className="text-sm font-black text-emerald-700 mt-1.5">{formatMoney(p.salePrice)}</div>
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* Cart & Checkout Panel */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
            <h3 className="font-black text-sm text-slate-900 flex items-center justify-between">
              <span>{t('فاتورة الكوافير السريعة', 'Salon Checkout Ticket')}</span>
              {posCart.length > 0 && (
                <button type="button" onClick={() => setPosCart([])} className="text-[11px] text-rose-600 font-bold cursor-pointer">
                  {t('إفراغ', 'Clear')}
                </button>
              )}
            </h3>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('العميل / العميلة', 'Client')}</label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={posCustomerId}
                    onChange={(e) => {
                      setPosCustomerId(e.target.value);
                      const found = contacts.find((c) => c.id === e.target.value);
                      if (found) setPosCustomerName(found.name);
                    }}
                    className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    <option value="">{t('عميل مباشر (نقدي)', 'Walk-in Client')}</option>
                    {contacts.filter((c) => c.type !== 'supplier').map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => openQuickClientModal('pos')}
                    className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0 cursor-pointer"
                    title={t('إضافة عميل سريع', 'Quick Add Client')}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('المتخصص / الكوافير', 'Stylist')}</label>
                <select
                  value={posSpecialistId}
                  onChange={(e) => setPosSpecialistId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                >
                  <option value="">{t('بدون عمولة / عام', 'General')}</option>
                  {specialists.map((sp) => (
                    <option key={sp.id} value={sp.id}>{sp.name} ({sp.commissionPct}%)</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cart Lines */}
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-52 overflow-y-auto">
              {posCart.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 font-bold">
                  {t('اضغط على أي خدمة أو مستلزم من القائمة لإضافته للفاتورة', 'Click any service or supply item to add')}
                </div>
              ) : (
                posCart.map((r) => (
                  <div key={r.key} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="font-black text-slate-900 truncate">{r.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {r.kind === 'service' ? 'خدمة' : 'مستلزم بيع'} • {formatMoney(r.price)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="1"
                        value={r.qty}
                        onChange={(e) => {
                          const q = Math.max(1, Number(e.target.value || 1));
                          setPosCart((prev) => prev.map((x) => (x.key === r.key ? { ...x, qty: q } : x)));
                        }}
                        className="w-12 px-1.5 py-1 rounded-lg border border-slate-200 text-center font-black"
                      />
                      <button
                        type="button"
                        onClick={() => setPosCart((prev) => prev.filter((x) => x.key !== r.key))}
                        className="p-1 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Optional Internal Consumed Materials */}
            <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2 text-[11px]">
              <div className="font-black text-amber-900">{t('خامات ومستلزمات مستهلكة داخل الجلسة (تُخصم من المخزون بدون تحصيل مزدوج):', 'Internal Consumed Supplies (Deducted from Stock):')}</div>
              <div className="flex gap-1.5">
                <select
                  value={consumePickId}
                  onChange={(e) => setConsumePickId(e.target.value)}
                  className="flex-1 px-2 py-1.5 rounded-lg border border-amber-200 bg-white font-bold"
                >
                  <option value="">{t('اختر صبغة / بروتين / خامة...', 'Pick dye / serum / material...')}</option>
                  {salonProducts.filter((p) => Number(p.stock || 0) > 0).map((p) => (
                    <option key={p.id} value={p.id}>{p.name} (متاح: {p.stock})</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0.25"
                  step="0.25"
                  value={consumePickQty}
                  onChange={(e) => setConsumePickQty(e.target.value)}
                  className="w-14 px-1.5 py-1 rounded-lg border border-amber-200 bg-white text-center font-black"
                />
                <button
                  type="button"
                  onClick={() => {
                    const p = salonProducts.find((x) => x.id === consumePickId);
                    if (!p) return;
                    setPosConsumedItems((prev) => [
                      ...prev,
                      { productId: p.id, name: p.name, qty: Number(consumePickQty || 1), unitCost: Number(p.costPrice || 0) },
                    ]);
                    setConsumePickId('');
                    setConsumePickQty(1);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-black cursor-pointer"
                >
                  +
                </button>
              </div>
              {posConsumedItems.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {posConsumedItems.map((c, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-amber-300 font-bold">
                      {c.name} ×{c.qty}
                      <button type="button" onClick={() => setPosConsumedItems((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-600 cursor-pointer">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('خصم إضافي', 'Discount')}</label>
                <input
                  type="number"
                  min="0"
                  value={posDiscount}
                  onChange={(e) => setPosDiscount(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('طريقة الدفع', 'Payment Method')}</label>
                <select
                  value={posPaymentMethod}
                  onChange={(e) => setPosPaymentMethod(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>{pm}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-emerald-800">{t('الصافي المستحق للدفع', 'Net Payable')}</div>
                {posCommissionAmount > 0 && (
                  <div className="text-[10px] text-indigo-700 font-bold">
                    {t('عمولة المتخصص:', 'Stylist Comm:')} {formatMoney(posCommissionAmount)}
                  </div>
                )}
              </div>
              <div className="text-xl font-black text-emerald-700">{formatMoney(posTotal)}</div>
            </div>

            <button
              type="button"
              onClick={handleCheckoutPos}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs shadow-md cursor-pointer"
            >
              {t('إتمام التحصيل وطباعة الإيصال وتحديث الخزينة', 'Complete Checkout & Print Receipt')}
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: SALON SUPPLIES & INTERNAL CONSUMPTION LOGS */}
      {/* =================================================================== */}
      {view === 'supplies' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    value={supplySearch}
                    onChange={(e) => setSupplySearch(e.target.value)}
                    placeholder={t('ابحث في مستلزمات الكوافير...', 'Search salon supplies...')}
                    className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAllProductsInSupplies}
                    onChange={(e) => setShowAllProductsInSupplies(e.target.checked)}
                    className="accent-indigo-600 rounded"
                  />
                  <span>{t('عرض كل أصناف المخزن', 'Show All Store Inventory')}</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ExcelToolbar
                  fileName="مستلزمات-الكوافير"
                  sheetName="مستلزمات الكوافير"
                  headers={['الصنف', 'الفئة', 'سعر التكلفة', 'سعر البيع', 'الرصيد الحالي']}
                  rows={salonProducts.map((p) => [p.name, p.category, p.costPrice, p.salePrice, p.stock])}
                />
                {can.supplies && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSalonBulkPriceCfg({ type: 'supplies' })}
                      className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      {t('تسعير جماعي للمستلزمات', 'Bulk Price Supplies')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConsumeDraft({
                          productId: salonProducts[0]?.id || '',
                          qty: 1,
                          specialistId: specialists[0]?.id || '',
                          reason: 'صرف خامات تشغيل داخل الكوافير',
                        });
                        setConsumeModal(true);
                      }}
                      className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer"
                    >
                      {t('صرف خامة تشغيل', 'Log Consumption')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSupplyForm({
                          id: '',
                          name: '',
                          sku: '',
                          category: SUPPLY_CATEGORIES[0],
                          costPrice: '',
                          salePrice: '',
                          stock: '',
                          alertQty: 3,
                          expiryDate: '',
                          usageType: 'both',
                        });
                        setSupplyModal(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {t('إضافة مستلزم كوافير', 'Add Salon Supply')}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('المستلزم / الكود', 'Supply & SKU')}</th>
                    <th className="px-4 py-3 text-start">{t('التصنيف', 'Category')}</th>
                    <th className="px-4 py-3 text-center">{t('سعر التكلفة', 'Cost')}</th>
                    <th className="px-4 py-3 text-center">{t('سعر البيع', 'Retail Price')}</th>
                    <th className="px-4 py-3 text-center">{t('الرصيد المتاح', 'Stock')}</th>
                    <th className="px-4 py-3 text-center no-print">{t('تعديل', 'Edit')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salonProducts
                    .filter(
                      (p) =>
                        !supplySearch.trim() ||
                        (p.name || '').toLowerCase().includes(supplySearch.toLowerCase()) ||
                        (p.category || '').toLowerCase().includes(supplySearch.toLowerCase())
                    )
                    .map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-black text-slate-900">{p.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono" dir="ltr">{p.sku || p.id}</div>
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-600">{p.category}</td>
                        <td className="px-4 py-3 text-center font-bold text-slate-700">{formatMoney(p.costPrice)}</td>
                        <td className="px-4 py-3 text-center font-black text-emerald-700">{formatMoney(p.salePrice)}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                              Number(p.stock || 0) <= Number(p.alertQty || 3)
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {p.stock}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center no-print">
                          {can.supplies && (
                            <button
                              type="button"
                              onClick={() => {
                                setSupplyForm({
                                  id: p.id,
                                  name: p.name || '',
                                  sku: p.sku || '',
                                  category: p.category || SUPPLY_CATEGORIES[0],
                                  costPrice: p.costPrice ?? '',
                                  salePrice: p.salePrice ?? '',
                                  stock: p.stock ?? '',
                                  alertQty: p.alertQty ?? 3,
                                  expiryDate: p.expiryDate || '',
                                  usageType: p.salonUsageType || 'both',
                                });
                                setSupplyModal(true);
                              }}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Internal Consumption History */}
          {supplyLogs.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-4 py-3 bg-amber-50/70 border-b border-amber-100 font-black text-xs text-amber-900">
                {t('سجل صرف واستهلاك المستلزمات التشغيلية بالكوافير', 'Internal Supply Consumption Log')}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 text-start">{t('التاريخ', 'Date')}</th>
                      <th className="px-4 py-2.5 text-start">{t('الخامة / المستلزم', 'Supply Item')}</th>
                      <th className="px-4 py-2.5 text-center">{t('الكمية', 'Qty')}</th>
                      <th className="px-4 py-2.5 text-center">{t('التكلفة', 'Cost')}</th>
                      <th className="px-4 py-2.5 text-start">{t('المتخصص / البيان', 'Stylist & Note')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {supplyLogs.slice(0, 20).map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-2.5 font-mono text-slate-500">{l.date}</td>
                        <td className="px-4 py-2.5 font-black text-slate-900">{l.productName}</td>
                        <td className="px-4 py-2.5 text-center font-black">{l.qty}</td>
                        <td className="px-4 py-2.5 text-center font-black text-rose-700">{formatMoney(l.totalCost)}</td>
                        <td className="px-4 py-2.5 text-slate-600">{l.specialistName} • {l.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 5: BRIDAL & VIP PACKAGES */}
      {/* =================================================================== */}
      {view === 'packages' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">
            <div>
              <h3 className="font-black text-sm text-slate-900">{t('باقات العرائس والاشتراكات والجلسات', 'Bridal & Treatment Packages')}</h3>
              <p className="text-[11px] text-slate-500">{t('إدارة الباقات، المقدمات، المتبقي، وعدد الجلسات المستهلكة', 'Manage bridal packages, payments, and remaining sessions')}</p>
            </div>
            {can.packages && (
              <button
                type="button"
                onClick={() => {
                  setPkgForm({
                    id: '',
                    packageName: 'باقة تجهيز عروسة متكاملة',
                    customerId: '',
                    customerName: '',
                    customerPhone: '',
                    totalSessions: 4,
                    usedSessions: 0,
                    totalPrice: 3500,
                    downPayment: 1000,
                    paymentMethod: 'نقدي',
                    eventDate: todayIso,
                    branch: defaultBranchName,
                    notes: '',
                  });
                  setPkgModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('إضافة باقة جديدة', 'New Package')}
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('الباقة والعميل', 'Package & Client')}</th>
                  <th className="px-4 py-3 text-center">{t('الجلسات', 'Sessions')}</th>
                  <th className="px-4 py-3 text-center">{t('السعر الكلي', 'Total')}</th>
                  <th className="px-4 py-3 text-center">{t('المدفوع / المتبقي', 'Paid / Remaining')}</th>
                  <th className="px-4 py-3 text-center no-print">{t('الإجراءات', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {packagesList.map((pk) => (
                  <tr key={pk.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-black text-slate-900">{pk.packageName}</div>
                      <div className="text-[11px] text-slate-500">{pk.customerName} {pk.customerPhone ? `• ${pk.customerPhone}` : ''} • {pk.eventDate}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-black">
                        {pk.usedSessions || 0} / {pk.totalSessions || 1}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-black">{formatMoney(pk.totalPrice)}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="font-black text-emerald-700">{formatMoney(pk.paidAmount)}</div>
                      <div className="text-[10px] font-bold text-rose-600">متبقي: {formatMoney(pk.remainingAmount)}</div>
                    </td>
                    <td className="px-4 py-3 text-center no-print">
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {can.packages && Number(pk.usedSessions || 0) < Number(pk.totalSessions || 1) && (
                          <button
                            type="button"
                            onClick={() =>
                              saveAddonRecord('salon_packages', {
                                ...pk,
                                usedSessions: Number(pk.usedSessions || 0) + 1,
                              })
                            }
                            className="px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[10px] font-black cursor-pointer"
                          >
                            +1 جلسة
                          </button>
                        )}
                        {can.packages && Number(pk.remainingAmount || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPkgPayModal(pk);
                              setPkgPayAmount(String(pk.remainingAmount));
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black cursor-pointer"
                          >
                            {t('تحصيل دفعة', 'Collect')}
                          </button>
                        )}
                        {can.installments && Number(pk.remainingAmount || 0) > 0 && (
                          <button
                            type="button"
                            onClick={async () => {
                              await saveInstallmentPlan({
                                customerId: pk.customerId || '',
                                customerName: pk.customerName,
                                customerPhone: pk.customerPhone || '',
                                description: `باقة كوافير: ${pk.packageName}`,
                                totalAmount: Number(pk.totalPrice || 0),
                                downPayment: Number(pk.paidAmount || 0),
                                months: 3,
                                startDate: todayIso,
                                branch: pk.branch || defaultBranchName,
                              });
                              showToast(t('تم تحويل المتبقي إلى نظام التقسيط والأقساط', 'Remaining balance linked to installments'));
                            }}
                            className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-[10px] font-black cursor-pointer"
                          >
                            {t('تقسيط المتبقي', 'Installments')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeAddonRecord('salon_packages', pk.id)}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 6: SPECIALISTS & COMMISSIONS */}
      {/* =================================================================== */}
      {view === 'specialists' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">
            <div>
              <h3 className="font-black text-sm text-slate-900">{t('طاقم المتخصصين والكوافيرات والعمولات', 'Salon Stylists & Commissions')}</h3>
              <p className="text-[11px] text-slate-500">{t('حساب تلقائي لعمولة كل متخصص وصرفها مباشرة من مصروفات الكوافير', 'Auto-computed commissions per completed service')}</p>
            </div>
            {can.specialists && (
              <button
                type="button"
                onClick={() => {
                  setSpecForm({
                    id: '',
                    name: '',
                    specialty: 'شعر وصبغة',
                    chair: 'كرسي 1',
                    mobile: '',
                    commissionPct: 25,
                    baseSalary: 0,
                    branch: defaultBranchName,
                    active: true,
                  });
                  setSpecModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('إضافة متخصص / كوافير', 'Add Specialist')}
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('الاسم والتخصص', 'Specialist & Role')}</th>
                  <th className="px-4 py-3 text-center">{t('الكرسي / الموبايل', 'Chair / Mobile')}</th>
                  <th className="px-4 py-3 text-center">{t('نسبة العمولة', 'Comm %')}</th>
                  <th className="px-4 py-3 text-center">{t('الخدمات المنفذة', 'Services Done')}</th>
                  <th className="px-4 py-3 text-center">{t('المستحق / المصروف', 'Earned / Paid')}</th>
                  <th className="px-4 py-3 text-center no-print">{t('الإجراء', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {specialists.map((sp) => {
                  const spCheckouts = checkouts.filter((c) => c.specialistId === sp.id);
                  const earned = spCheckouts.reduce((s, c) => s + Number(c.commissionAmount || 0), 0);
                  const paidOut = salonExpenses
                    .filter((e) => e.specialistId === sp.id)
                    .reduce((s, e) => s + Number(e.amount || 0), 0);
                  const netDue = Math.max(0, Math.round((earned - paidOut) * 100) / 100);

                  return (
                    <tr key={sp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-black text-slate-900">{sp.name}</div>
                        <div className="text-[11px] text-slate-500">{sp.specialty}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="font-bold">{sp.chair}</div>
                        <div className="text-[10px] font-mono text-slate-400" dir="ltr">{sp.mobile || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-center font-black text-indigo-700">{sp.commissionPct || 0}%</td>
                      <td className="px-4 py-3 text-center font-bold">{spCheckouts.length}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="font-black text-emerald-700">{formatMoney(earned)}</div>
                        <div className="text-[10px] text-slate-500">مصروف: {formatMoney(paidOut)} • متبقي: <b>{formatMoney(netDue)}</b></div>
                      </td>
                      <td className="px-4 py-3 text-center no-print">
                        <div className="flex items-center justify-center gap-1">
                          {can.specialists && netDue > 0 && (
                            <button
                              type="button"
                              onClick={() => handlePayoutSpecialist(sp, netDue)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black cursor-pointer"
                            >
                              {t('صرف عمولة', 'Pay Comm')}
                            </button>
                          )}
                          {can.specialists && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setSpecForm(sp);
                                  setSpecModal(true);
                                }}
                                className="p-1.5 rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeAddonRecord('salon_specialists', sp.id)}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 7: SALON EXPENSES */}
      {/* =================================================================== */}
      {view === 'expenses' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">
            <div>
              <h3 className="font-black text-sm text-slate-900">{t('مصروفات تشغيل الكوافير والخامات والعمولات', 'Salon Operating Expenses')}</h3>
              <p className="text-[11px] text-slate-500">{t('تُخصم تلقائياً من صافي أرباح الكوافير وتظهر في تقارير الربح والخسارة', 'Automatically factored into Salon & Company P&L')}</p>
            </div>
            {can.expenses && (
              <button
                type="button"
                onClick={() => setExpModal(true)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('تسجيل مصروف كوافير', 'Add Salon Expense')}
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                  <th className="px-4 py-3 text-start">{t('الفئة', 'Category')}</th>
                  <th className="px-4 py-3 text-start">{t('الوصف', 'Description')}</th>
                  <th className="px-4 py-3 text-center">{t('المبلغ', 'Amount')}</th>
                  <th className="px-4 py-3 text-center">{t('الدفع', 'Method')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salonExpenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="px-4 py-3 font-mono text-slate-500">{ex.date}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{ex.category}</td>
                    <td className="px-4 py-3 text-slate-600">{ex.description || '—'}</td>
                    <td className="px-4 py-3 text-center font-black text-rose-700">{formatMoney(ex.amount)}</td>
                    <td className="px-4 py-3 text-center">{ex.paymentMethod || 'نقدي'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 8: SALON P&L REPORTS */}
      {/* =================================================================== */}
      {view === 'reports' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-black text-slate-700">{t('تصفية الفترة:', 'Date Range:')}</span>
              <input type="date" value={repFrom} onChange={(e) => setRepFrom(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50" />
              <span>→</span>
              <input type="date" value={repTo} onChange={(e) => setRepTo(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50" />
            </div>
            <ExcelToolbar
              fileName="تقارير-الكوافير"
              sheetName="أرباح الكوافير ومستلزماته"
              headers={['البند', 'القيمة']}
              rows={[
                ['إيرادات خدمات الكوافير', repMetrics.servicesRev],
                ['مبيعات مستلزمات التجميل', repMetrics.retailRev],
                ['باقات العرائس والحجوزات', repMetrics.pkgAndDepRev],
                ['الخصومات', -repMetrics.discountsTotal],
                ['تكلفة المستلزمات المباعة', -repMetrics.retailCogs],
                ['تكلفة الخامات المستهلكة', -repMetrics.consumedMatCost],
                ['مصروفات وعمولات الكوافير', -repMetrics.expTotal],
                ['صافي الربح', repMetrics.netProfit],
              ]}
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-100 font-black text-sm text-emerald-900 flex justify-between">
                <span>{t('إيرادات قسم الكوافيرات ومستلزماتها', 'Salon & Supplies Revenues')}</span>
                <span>{formatMoney(repMetrics.totalGrossRev)}</span>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {[
                  ['إيرادات خدمات الكوافير والكراسي:', repMetrics.servicesRev],
                  ['مبيعات مستلزمات الكوافير والتجميل:', repMetrics.retailRev],
                  ['مقدمات وتحصيلات باقات العرائس والمواعيد:', repMetrics.pkgAndDepRev],
                  ['إجمالي الخصومات الممنوحة:', -repMetrics.discountsTotal],
                ].map(([lbl, v], i) => (
                  <div key={i} className="px-4 py-3 flex justify-between">
                    <span className="font-bold text-slate-700">{lbl}</span>
                    <span className="font-black text-emerald-700">{formatMoney(v)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-rose-50 border-b border-rose-100 font-black text-sm text-rose-900 flex justify-between">
                <span>{t('التكاليف والمصروفات وصافي الربح', 'Costs & Net Profit')}</span>
                <span className={repMetrics.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                  {formatMoney(repMetrics.netProfit)}
                </span>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {[
                  ['تكلفة مستلزمات التجميل المباعة (COGS):', repMetrics.retailCogs],
                  ['تكلفة الخامات المستهلكة داخل الجلسات:', repMetrics.consumedMatCost],
                  ['مصروفات التشغيل وعمولات المتخصصين المصروفة:', repMetrics.expTotal],
                  ['إجمالي عمولات المتخصصين المحتسبة:', repMetrics.accruedComms],
                ].map(([lbl, v], i) => (
                  <div key={i} className="px-4 py-3 flex justify-between">
                    <span className="font-bold text-slate-700">{lbl}</span>
                    <span className="font-black text-rose-700">{formatMoney(v)}</span>
                  </div>
                ))}
                <div className="px-4 py-3.5 bg-slate-50 flex justify-between font-black text-sm">
                  <span>{t('صافي ربح الكوافير ومستلزماته:', 'Net Salon Profit:')}</span>
                  <span className={repMetrics.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                    {formatMoney(repMetrics.netProfit)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 9: SALON PAGE & STANDALONE SETTINGS */}
      {/* =================================================================== */}
      {view === 'settings' && (
        <div className="space-y-4 max-w-3xl">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-black text-sm text-slate-900">
                  {t('تشغيل قسم الكوافيرات ومستلزماته لوحده (Standalone Mode)', 'Run Salon & Beauty Supplies Standalone')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t(
                    'عند تفعيل الوضع المستقل، تظهر شاشات الكوافير ومستلزماته فقط في القائمة الجانبية بدون تشتيت بباقي أقسام المنصة.',
                    'Focus sidebar exclusively on Salon & Beauty Supplies.'
                  )}
                </p>
              </div>
              {(isCompanyAdmin || isSuperAdmin) && (
                <button
                  type="button"
                  onClick={toggleStandaloneSalonMode}
                  className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${
                    isStandaloneSalonActive ? 'bg-amber-400 text-slate-950' : 'bg-rose-600 text-white'
                  }`}
                >
                  {isStandaloneSalonActive ? t('إلغاء الوضع المستقل وإظهار الكل', 'Restore Full Sidebar') : t('تشغيل القسم لوحده الآن', 'Enable Standalone')}
                </button>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm text-slate-900">{t('الصفحات المفعّلة داخل قسم الكوافيرات ومستلزماتها:', 'Enabled Sub-Pages inside Salons Module:')}</h3>
              <button
                type="button"
                onClick={() => updateSettings({ salonsConfig: { enabledPages: SALON_SUBPAGES.map((x) => x.id) } })}
                className="text-xs font-black text-indigo-600 hover:underline cursor-pointer"
              >
                {t('تفعيل الكل', 'Enable All')}
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {SALON_SUBPAGES.map((sp) => {
                const enabledList = Array.isArray(settings.salonsConfig?.enabledPages)
                  ? settings.salonsConfig.enabledPages
                  : SALON_SUBPAGES.map((x) => x.id);
                const checked = enabledList.includes(sp.id);
                const lockedByPlan = Array.isArray(settings.subscription?.salonsPages) && !settings.subscription.salonsPages.includes(sp.id);
                return (
                  <label
                    key={sp.id}
                    className={`flex items-center justify-between p-3 rounded-xl border text-xs font-bold ${
                      lockedByPlan ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' : checked ? 'bg-rose-50/70 border-rose-200 text-slate-900 cursor-pointer' : 'bg-white border-slate-200 text-slate-500 cursor-pointer'
                    }`}
                  >
                    <span>{t(sp.labelAr, sp.labelEn)}</span>
                    {lockedByPlan ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <input
                        type="checkbox"
                        disabled={sp.id === 'salon-settings'}
                        checked={checked || sp.id === 'salon-settings'}
                        onChange={() => {
                          const next = checked
                            ? enabledList.filter((x) => x !== sp.id)
                            : [...enabledList, sp.id];
                          updateSettings({ salonsConfig: { enabledPages: next } });
                        }}
                        className="accent-rose-600"
                      />
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODALS */}
      {/* =================================================================== */}
      {apptModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveAppointment} className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-rose-900 text-white flex items-center justify-between">
              <h3 className="font-black text-sm">{apptForm.id ? t('تعديل الموعد', 'Edit Appointment') : t('حجز موعد كوافير جديد', 'New Salon Appointment')}</h3>
              <button type="button" onClick={() => setApptModal(false)} className="p-1 text-white/80 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{t('اختيار عميل مسجل', 'Existing Client')}</label>
                  <div className="flex items-center gap-1.5">
                    <select value={apptForm.customerId} onChange={(e) => setApptForm((p) => ({ ...p, customerId: e.target.value }))} className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                      <option value="">{t('-- إدخال اسم جديد --', '-- New Name --')}</option>
                      {contacts.filter((c) => c.type !== 'supplier').map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => openQuickClientModal('appt')}
                      className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0 cursor-pointer"
                      title={t('إضافة عميل سريع', 'Quick Add Client')}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('اسم العميل *', 'Client Name *')}</label>
                  <input value={apptForm.customerName} onChange={(e) => setApptForm((p) => ({ ...p, customerName: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" required={!apptForm.customerId} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">{t('التاريخ', 'Date')}</label>
                  <input type="date" value={apptForm.date} onChange={(e) => setApptForm((p) => ({ ...p, date: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('الوقت', 'Time')}</label>
                  <input type="time" value={apptForm.time} onChange={(e) => setApptForm((p) => ({ ...p, time: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('الكرسي / الجناح', 'Chair / Suite')}</label>
                  <input value={apptForm.chair} onChange={(e) => setApptForm((p) => ({ ...p, chair: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{t('الخدمة المطلوبة', 'Service')}</label>
                  <select
                    value={apptForm.serviceName}
                    onChange={(e) => {
                      const matched = customServices.find((s) => s.name === e.target.value);
                      setApptForm((p) => ({ ...p, serviceName: e.target.value, estimatedPrice: matched ? matched.price : p.estimatedPrice }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                  >
                    {customServices.map((s) => (
                      <option key={s.id} value={s.name}>{s.name} ({formatMoney(s.price)})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('المتخصص / الكوافير', 'Stylist')}</label>
                  <select value={apptForm.specialistId} onChange={(e) => setApptForm((p) => ({ ...p, specialistId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                    <option value="">{t('أي متخصص متاح', 'Any Available')}</option>
                    {specialists.map((sp) => (
                      <option key={sp.id} value={sp.id}>{sp.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{t('السعر التقديري', 'Est. Price')}</label>
                  <input type="number" value={apptForm.estimatedPrice} onChange={(e) => setApptForm((p) => ({ ...p, estimatedPrice: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('عربون مدفوع (يدخل الخزينة)', 'Deposit')}</label>
                  <input type="number" min="0" value={apptForm.deposit} onChange={(e) => setApptForm((p) => ({ ...p, deposit: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setApptModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-black cursor-pointer">{t('حفظ الموعد', 'Save')}</button>
            </div>
          </form>
        </div>
      )}

      {newServiceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveCustomService} className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex justify-between">
              <h3 className="font-black text-sm">{t('إضافة خدمة كوافير جديدة', 'Add Salon Service')}</h3>
              <button type="button" onClick={() => setNewServiceModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{t('اسم الخدمة *', 'Service Name *')}</label>
                <input required value={serviceDraft.name} onChange={(e) => setServiceDraft((p) => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">{t('السعر', 'Price')}</label>
                  <input type="number" required value={serviceDraft.price} onChange={(e) => setServiceDraft((p) => ({ ...p, price: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('المدة (د)', 'Mins')}</label>
                  <input type="number" value={serviceDraft.durationMins} onChange={(e) => setServiceDraft((p) => ({ ...p, durationMins: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('العمولة %', 'Comm %')}</label>
                  <input type="number" value={serviceDraft.commissionPct} onChange={(e) => setServiceDraft((p) => ({ ...p, commissionPct: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t flex justify-end gap-2">
              <button type="button" onClick={() => setNewServiceModal(false)} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-black cursor-pointer">{t('حفظ الخدمة', 'Save')}</button>
            </div>
          </form>
        </div>
      )}

      {supplyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveSupplyProduct} className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-indigo-900 text-white flex justify-between">
              <h3 className="font-black text-sm">{supplyForm.id ? t('تعديل مستلزم كوافير', 'Edit Supply') : t('إضافة مستلزم كوافير وتجميل للمخزون', 'Add Salon Supply')}</h3>
              <button type="button" onClick={() => setSupplyModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{t('اسم الصنف / المستلزم *', 'Supply Name *')}</label>
                  <input required value={supplyForm.name} onChange={(e) => setSupplyForm((p) => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('التصنيف', 'Category')}</label>
                  <select value={supplyForm.category} onChange={(e) => setSupplyForm((p) => ({ ...p, category: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                    {SUPPLY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">{t('سعر التكلفة *', 'Cost *')}</label>
                  <input type="number" required value={supplyForm.costPrice} onChange={(e) => setSupplyForm((p) => ({ ...p, costPrice: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('سعر البيع *', 'Sale Price *')}</label>
                  <input type="number" required value={supplyForm.salePrice} onChange={(e) => setSupplyForm((p) => ({ ...p, salePrice: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('الكمية الافتتاحية *', 'Stock Qty *')}</label>
                  <input type="number" required value={supplyForm.stock} onChange={(e) => setSupplyForm((p) => ({ ...p, stock: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t flex justify-end gap-2">
              <button type="button" onClick={() => setSupplyModal(false)} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer">{t('حفظ في المخزون', 'Save Supply')}</button>
            </div>
          </form>
        </div>
      )}

      {consumeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleLogSupplyConsumption} className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-amber-600 text-white flex justify-between">
              <h3 className="font-black text-sm">{t('صرف مستلزم/خامة تشغيل للصالون', 'Log Salon Material Consumption')}</h3>
              <button type="button" onClick={() => setConsumeModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{t('المستلزم / الخامة', 'Supply Item')}</label>
                <select value={consumeDraft.productId} onChange={(e) => setConsumeDraft((p) => ({ ...p, productId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                  {salonProducts.map((p) => <option key={p.id} value={p.id}>{p.name} (متاح: {p.stock})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{t('الكمية المصروفة', 'Quantity')}</label>
                  <input type="number" min="0.25" step="0.25" value={consumeDraft.qty} onChange={(e) => setConsumeDraft((p) => ({ ...p, qty: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('المتخصص المستلم', 'Stylist')}</label>
                  <select value={consumeDraft.specialistId} onChange={(e) => setConsumeDraft((p) => ({ ...p, specialistId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                    <option value="">{t('الإدارة / الصالون', 'Salon General')}</option>
                    {specialists.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t flex justify-end gap-2">
              <button type="button" onClick={() => setConsumeModal(false)} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-amber-600 text-white text-xs font-black cursor-pointer">{t('تأكيد الصرف والخصم', 'Confirm')}</button>
            </div>
          </form>
        </div>
      )}

      {pkgModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSavePackage} className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-amber-700 text-white flex justify-between">
              <h3 className="font-black text-sm">{t('إضافة باقة عرائس / اشتراك VIP', 'New Bridal / VIP Package')}</h3>
              <button type="button" onClick={() => setPkgModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{t('اسم الباقة *', 'Package Name *')}</label>
                <input required value={pkgForm.packageName} onChange={(e) => setPkgForm((p) => ({ ...p, packageName: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{t('عميل مسجل', 'Existing Client')}</label>
                  <div className="flex items-center gap-1.5">
                    <select value={pkgForm.customerId} onChange={(e) => setPkgForm((p) => ({ ...p, customerId: e.target.value }))} className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                      <option value="">{t('-- اسم جديد --', '-- Custom Name --')}</option>
                      {contacts.filter((c) => c.type !== 'supplier').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={() => openQuickClientModal('pkg')}
                      className="w-8 h-8 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0 cursor-pointer"
                      title={t('إضافة عميل سريع', 'Quick Add Client')}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('اسم العميل / العروسة *', 'Client Name *')}</label>
                  <input value={pkgForm.customerName} onChange={(e) => setPkgForm((p) => ({ ...p, customerName: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" required={!pkgForm.customerId} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">{t('إجمالي الباقة', 'Total Price')}</label>
                  <input type="number" required value={pkgForm.totalPrice} onChange={(e) => setPkgForm((p) => ({ ...p, totalPrice: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('المقدم المدفوع', 'Down Payment')}</label>
                  <input type="number" min="0" value={pkgForm.downPayment} onChange={(e) => setPkgForm((p) => ({ ...p, downPayment: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('عدد الجلسات', 'Sessions')}</label>
                  <input type="number" min="1" value={pkgForm.totalSessions} onChange={(e) => setPkgForm((p) => ({ ...p, totalSessions: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t flex justify-end gap-2">
              <button type="button" onClick={() => setPkgModal(false)} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-amber-600 text-white text-xs font-black cursor-pointer">{t('حفظ الباقة', 'Save')}</button>
            </div>
          </form>
        </div>
      )}

      {pkgPayModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleCollectPackagePayment} className="bg-white rounded-3xl max-w-sm w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-emerald-700 text-white flex justify-between">
              <h3 className="font-black text-sm">{t('تحصيل دفعة باقة', 'Collect Package Payment')}</h3>
              <button type="button" onClick={() => setPkgPayModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="font-bold text-slate-700">{pkgPayModal.packageName} — {pkgPayModal.customerName}</div>
              <div>
                <label className="block font-bold mb-1">{t('المبلغ المحصل', 'Amount')}</label>
                <input type="number" required min="1" value={pkgPayAmount} onChange={(e) => setPkgPayAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
              </div>
              <div>
                <label className="block font-bold mb-1">{t('طريقة الدفع', 'Method')}</label>
                <select value={pkgPayMethod} onChange={(e) => setPkgPayMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                  {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                </select>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t flex justify-end gap-2">
              <button type="button" onClick={() => setPkgPayModal(null)} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer">{t('تأكيد التحصيل', 'Collect')}</button>
            </div>
          </form>
        </div>
      )}

      {specModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveSpecialist} className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-rose-900 text-white flex justify-between">
              <h3 className="font-black text-sm">{specForm.id ? t('تعديل بيانات متخصص', 'Edit Specialist') : t('إضافة متخصص / كوافير', 'Add Specialist')}</h3>
              <button type="button" onClick={() => setSpecModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{t('الاسم *', 'Name *')}</label>
                <input required value={specForm.name} onChange={(e) => setSpecForm((p) => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{t('التخصص', 'Specialty')}</label>
                  <input value={specForm.specialty} onChange={(e) => setSpecForm((p) => ({ ...p, specialty: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('رقم الكرسي', 'Chair')}</label>
                  <input value={specForm.chair} onChange={(e) => setSpecForm((p) => ({ ...p, chair: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{t('نسبة العمولة %', 'Commission %')}</label>
                  <input type="number" min="0" max="100" value={specForm.commissionPct} onChange={(e) => setSpecForm((p) => ({ ...p, commissionPct: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('الموبايل', 'Mobile')}</label>
                  <input value={specForm.mobile} onChange={(e) => setSpecForm((p) => ({ ...p, mobile: e.target.value }))} dir="ltr" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono" />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t flex justify-end gap-2">
              <button type="button" onClick={() => setSpecModal(false)} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-black cursor-pointer">{t('حفظ', 'Save')}</button>
            </div>
          </form>
        </div>
      )}

      {expModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveSalonExpense} className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-rose-900 text-white flex justify-between">
              <h3 className="font-black text-sm">{t('تسجيل مصروف كوافير', 'Add Salon Expense')}</h3>
              <button type="button" onClick={() => setExpModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{t('فئة المصروف', 'Category')}</label>
                <select value={expForm.category} onChange={(e) => setExpForm((p) => ({ ...p, category: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                  {SALON_EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{t('المبلغ *', 'Amount *')}</label>
                  <input type="number" required min="1" value={expForm.amount} onChange={(e) => setExpForm((p) => ({ ...p, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-black" />
                </div>
                <div>
                  <label className="block font-bold mb-1">{t('التاريخ', 'Date')}</label>
                  <input type="date" value={expForm.date} onChange={(e) => setExpForm((p) => ({ ...p, date: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">{t('البيان / الملاحظات', 'Description')}</label>
                <input value={expForm.description} onChange={(e) => setExpForm((p) => ({ ...p, description: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t flex justify-end gap-2">
              <button type="button" onClick={() => setExpModal(false)} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-black cursor-pointer">{t('حفظ المصروف', 'Save Expense')}</button>
            </div>
          </form>
        </div>
      )}

      {quickClientTarget && (
        <div className="fixed inset-0 z-[60] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveQuickClient} className="bg-white rounded-3xl max-w-sm w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-l from-rose-700 to-fuchsia-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                <h3 className="font-black text-sm">{t('إضافة عميل سريع للكوافير', 'Quick Add Salon Client')}</h3>
              </div>
              <button type="button" onClick={() => setQuickClientTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{t('اسم العميل / العميلة *', 'Client Name *')}</label>
                <input
                  autoFocus
                  required
                  value={quickClientForm.name}
                  onChange={(e) => setQuickClientForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder={t('مثال: مدام سارة محمد', 'e.g. Sara Mohamed')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{t('رقم الموبايل (اختياري)', 'Mobile (Optional)')}</label>
                <input
                  value={quickClientForm.phone}
                  onChange={(e) => setQuickClientForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="010..."
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{t('ملاحظات سريعة (اختياري)', 'Quick Notes (Optional)')}</label>
                <input
                  value={quickClientForm.notes}
                  onChange={(e) => setQuickClientForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder={t('مثال: نوع الصبغة المفضلة...', 'Preferred shade or notes...')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:border-rose-500"
                />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t flex justify-end gap-2">
              <button type="button" onClick={() => setQuickClientTarget(null)} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" disabled={savingQuickClient} className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-50">
                {savingQuickClient ? t('جاري الحفظ...', 'Saving...') : t('حفظ واختيار العميل', 'Save & Select')}
              </button>
            </div>
          </form>
        </div>
      )}

      {salonBulkPriceCfg && (
        <BulkPricingModal
          open={Boolean(salonBulkPriceCfg)}
          onClose={() => setSalonBulkPriceCfg(null)}
          titleAr={
            salonBulkPriceCfg.type === 'services'
              ? 'التسعير الجماعي لخدمات الكوافير والتجميل'
              : 'التسعير الجماعي لمستلزمات الكوافير'
          }
          titleEn={
            salonBulkPriceCfg.type === 'services'
              ? 'Bulk Salon Services Pricing'
              : 'Bulk Beauty Supplies Pricing'
          }
          items={salonBulkPriceCfg.type === 'services' ? customServices : salonProducts}
          priceFields={
            salonBulkPriceCfg.type === 'services'
              ? [{ key: 'price', labelAr: 'سعر الخدمة', labelEn: 'Service Price' }]
              : [
                  { key: 'salePrice', labelAr: 'سعر البيع', labelEn: 'Sale Price', baseCostKey: 'costPrice' },
                  { key: 'costPrice', labelAr: 'سعر التكلفة / الشراء', labelEn: 'Cost Price', baseCostKey: 'costPrice' },
                  { key: 'wholesalePrice', labelAr: 'سعر الجملة', labelEn: 'Wholesale Price', baseCostKey: 'costPrice' },
                ]
          }
          getName={(it) => it?.name || 'عنصر'}
          getCategory={(it) =>
            salonBulkPriceCfg.type === 'services'
              ? `${Number(it?.durationMin || 30)} د`
              : it?.category || 'مستلزمات كوافير'
          }
          onApplyBatch={async (updatedItems) => {
            if (salonBulkPriceCfg.type === 'services') {
              for (const srv of updatedItems) {
                await saveAddonRecord('salon_services', { ...srv, updatedAt: new Date().toISOString() });
              }
            } else {
              for (const item of updatedItems) {
                await saveProduct({ ...item, updatedAt: new Date().toISOString() });
              }
            }
            return updatedItems.length;
          }}
        />
      )}
    </div>
  );
}
