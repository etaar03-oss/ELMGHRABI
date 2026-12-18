import React, { useState, useMemo } from 'react';
import {
  Building2,
  LayoutDashboard,
  PackageCheck,
  UserCheck,
  RotateCcw,
  Wrench,
  Tag,
  Settings,
  Plus,
  Trash2,
  Edit3,
  X,
  Filter,
  ChevronDown,
  ChevronUp,
  Search,
  Printer,
  Columns3,
  CreditCard,
  Receipt,
  BadgeDollarSign,
  Bell,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from './ExcelToolbar';

const ASSET_PAYMENT_METHODS = [
  { id: 'advance', label: 'مدفوع مقدماً' },
  { id: 'cash', label: 'نقدا' },
  { id: 'card', label: 'بطاقة' },
  { id: 'cheque', label: 'شيك بنكي' },
  { id: 'bank_transfer', label: 'تحويل بنكي' },
  { id: 'other', label: 'دفع مخصص' },
  { id: 'custom_pay_1', label: 'الدفع المخصص 1' },
  { id: 'custom_pay_2', label: 'الدفع المخصص 2' },
  { id: 'custom_pay_3', label: 'الدفع المخصص 3' },
  { id: 'custom_pay_4', label: 'الدفع المخصص 4' },
  { id: 'custom_pay_5', label: 'الدفع المخصص 5' },
  { id: 'custom_pay_6', label: 'الدفع المخصص 6' },
  { id: 'custom_pay_7', label: 'الدفع المخصص 7' },
];

const MAINTENANCE_STATUSES = [
  { id: 'new', label: 'جديد', pill: 'bg-sky-50 text-sky-700 border-sky-200' },
  { id: 'in_progress', label: 'قيد التنفيذ', pill: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'completed', label: 'منجز', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'cancelled', label: 'ألغيت', pill: 'bg-rose-50 text-rose-700 border-rose-200' },
];

const MAINTENANCE_PRIORITIES = [
  { id: 'high', label: 'مرتفع', pill: 'bg-rose-100 text-rose-800' },
  { id: 'medium', label: 'متوسط', pill: 'bg-amber-50 text-amber-700' },
  { id: 'low', label: 'منخفض', pill: 'bg-slate-100 text-slate-700' },
];

const PURCHASE_TYPES = [
  { id: 'owned', label: 'مملوكة' },
  { id: 'rented', label: 'مستأجرة' },
  { id: 'leased', label: 'مؤجر' },
];

const ASSET_TABLE_COLUMNS = [
  { id: 'action', label: 'خيار', defaultVisible: true },
  { id: 'code', label: 'كود الأصل', defaultVisible: false },
  { id: 'name', label: 'اسم الأصل', defaultVisible: true },
  { id: 'category', label: 'فئة الأصل', defaultVisible: true },
  { id: 'status', label: 'حالة الأصل', defaultVisible: true },
  { id: 'quantity', label: 'الكمية', defaultVisible: true },
  { id: 'unitPrice', label: 'سعر الوحدة', defaultVisible: true },
  { id: 'purchaseDate', label: 'تاريخ الشراء', defaultVisible: true },
  { id: 'supplier', label: 'المورد', defaultVisible: true },
  { id: 'paymentStatus', label: 'حالة الدفع', defaultVisible: true },
  { id: 'paymentMethod', label: 'طريقة الدفع', defaultVisible: true },
  { id: 'totalAmount', label: 'المبلغ الإجمالي', defaultVisible: true },
  { id: 'paidAmount', label: 'المبلغ المدفوع', defaultVisible: true },
  { id: 'dueAmount', label: 'المبلغ المتبقي', defaultVisible: true },
  { id: 'deprExpense', label: 'مصروف الإهلاك', defaultVisible: true },
  { id: 'deprYears', label: 'مدة الاهلاك', defaultVisible: true },
  { id: 'accumDepr', label: 'مجمع الاهلاك', defaultVisible: true },
  { id: 'netValueAtSale', label: 'صافي القيمة عند البيع', defaultVisible: true },
  { id: 'saleAmount', label: 'مبلغ البيع', defaultVisible: true },
  { id: 'saleProfitLoss', label: 'ربح/خسارة البيع', defaultVisible: true },
  { id: 'currentValue', label: 'القيمة الحالية', defaultVisible: true },
  { id: 'warranty', label: 'ضمان', defaultVisible: true },
  { id: 'isAllocatable', label: 'قابل للتخصيص؟', defaultVisible: true },
  { id: 'allocatedQty', label: 'الكمية المخصصة', defaultVisible: true },
  { id: 'serialNo', label: 'الرقم التسلسلي', defaultVisible: true },
  { id: 'image', label: 'صورة', defaultVisible: true },
  { id: 'location', label: 'عنوان المشروع', defaultVisible: true },
  { id: 'description', label: 'الوصف', defaultVisible: true },
];

function formatDateTimeLocalNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getPaymentMethodLabel(methodId) {
  return ASSET_PAYMENT_METHODS.find((m) => m.id === methodId || m.label === methodId)?.label || methodId || 'نقدا';
}

function computeWarrantyInfo(warranties = [], todayIso) {
  if (!Array.isArray(warranties) || warranties.length === 0) {
    return { active: false, expiringSoon: false, label: 'خارج الضمان', endDate: '' };
  }
  const tNow = new Date(todayIso).getTime();
  let bestEnd = 0;
  warranties.forEach((w) => {
    if (!w.startDate || !w.months) return;
    const d = new Date(w.startDate);
    d.setMonth(d.getMonth() + Number(w.months || 0));
    if (d.getTime() > bestEnd) bestEnd = d.getTime();
  });
  if (!bestEnd) return { active: false, expiringSoon: false, label: 'خارج الضمان', endDate: '' };
  const endIso = new Date(bestEnd).toISOString().slice(0, 10);
  const diffDays = Math.ceil((bestEnd - tNow) / 86400000);
  if (diffDays < 0) return { active: false, expiringSoon: true, label: `منتهي (${endIso})`, endDate: endIso };
  if (diffDays <= 30) return { active: true, expiringSoon: true, label: `ينتهي خلال ${diffDays} يوم`, endDate: endIso };
  return { active: true, expiringSoon: false, label: `ضمان ساري حتى ${endIso}`, endDate: endIso };
}

function computeDepreciation(asset, todayIso) {
  const totalCost = Number(asset.totalAmount ?? Number(asset.unitPrice || 0) * Number(asset.quantity || 1));
  const years = Math.max(1, Number(asset.depreciationYears || asset.years || 10));
  const annualDepr = totalCost / years;
  const start = new Date(asset.purchaseDate || asset.date || todayIso);
  const refDate = new Date(asset.saleDate || todayIso);
  const elapsedYears = Math.max(0, (refDate.getTime() - start.getTime()) / (365.25 * 86400000));
  const accumDepr = Math.min(totalCost, Math.round(annualDepr * elapsedYears * 100) / 100);
  const currentValue = asset.status === 'مباع' ? 0 : Math.max(0, Math.round((totalCost - accumDepr) * 100) / 100);
  return {
    totalCost,
    years,
    annualDepr: Math.round(annualDepr * 100) / 100,
    accumDepr,
    currentValue,
  };
}

export function AssetsManagementModule() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    staffMembers,
    contacts,
    saveExpense,
    settings,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    formatMoney,
    showToast,
  } = useApp();

  const todayIso = new Date().toISOString().slice(0, 10);
  const currentActorName = user?.displayName || user?.name || settings?.ownerName || 'المدير العام';

  const employees = useMemo(() => {
    const list = [settings?.ownerName || user?.displayName || user?.name || 'المدير العام', ...staffMembers.map((s) => s.name)].filter(Boolean);
    return Array.from(new Set(list));
  }, [staffMembers, settings?.ownerName, user]);

  const branchOptions = useMemo(() => {
    const list = [];
    if (settings?.branchName) list.push(settings.branchName);
    (settings?.branches || []).forEach((b) => {
      const nm = typeof b === 'string' ? b : b?.name;
      if (nm) list.push(nm);
    });
    if (list.length === 0) list.push('الفرع الرئيسي (BL0001)');
    return Array.from(new Set(list));
  }, [settings]);

  const suppliers = useMemo(() => (contacts || []).filter((c) => c.type === 'supplier' || c.type === 'both'), [contacts]);
  const customers = useMemo(() => (contacts || []).filter((c) => c.type === 'customer' || c.type === 'both'), [contacts]);
  const paymentAccounts = useMemo(() => {
    const list = Array.isArray(addonData.accounts) ? addonData.accounts : [];
    return list.length > 0 ? list : [{ id: 'acc-cash', name: 'الصندوق الرئيسي', balance: 0 }];
  }, [addonData.accounts]);

  // Granular Cash Cloud Permissions (إدارة الأصول 0/6)
  const hasAnyGranularAsset =
    typeof hasPermission === 'function' &&
    ['asset.view', 'asset.create', 'asset.edit', 'asset.delete', 'asset.view_all_maintenance', 'asset.view_own_maintenance'].some((p) =>
      hasPermission(p)
    );
  const canAsset = (perm) =>
    isSuperAdmin ||
    isCompanyAdmin ||
    hasPermission?.(perm) ||
    (!hasAnyGranularAsset && (hasPermission?.('module.assets') || hasPermission?.('assets.access')));

  // Persisted Collections
  const allAssets = useMemo(() => (Array.isArray(addonData.am_assets) ? addonData.am_assets : []), [addonData.am_assets]);
  const allAllocations = useMemo(() => (Array.isArray(addonData.am_allocations) ? addonData.am_allocations : []), [addonData.am_allocations]);
  const allRevocations = useMemo(() => (Array.isArray(addonData.am_revocations) ? addonData.am_revocations : []), [addonData.am_revocations]);
  const allMaintenances = useMemo(() => (Array.isArray(addonData.am_maintenance) ? addonData.am_maintenance : []), [addonData.am_maintenance]);
  const allAssetCats = useMemo(() => (Array.isArray(addonData.am_categories) ? addonData.am_categories : []), [addonData.am_categories]);

  const savedSettings = (addonData.am_settings || [])[0] || {
    id: 'am-settings-default',
    asset_code_prefix: '',
    allocation_code_prefix: 'ALL-',
    revoke_code_prefix: 'REV-',
    asset_maintenance_prefix: 'MNT-',
    send_for_maintenence_recipients: [],
    enable_asset_send_for_maintenance_email: false,
    send_for_maintenance_subject: 'Asset {asset_code} sent for maintaiaince',
    send_for_maintenance_body:
      'Asset {asset_code} sent for maintenance by {created_by}\nMaintenance ID: {maintenance_id}\nStatus: {status}\nPriority: {priority}\nDetails: {details}',
    enable_asset_assigned_for_maintenance_email: false,
    assigned_for_maintenance_subject: 'Asset {asset_code} assigned for maintaiaince',
    assigned_for_maintenance_body:
      'Asset {asset_code} assigned for maintenance\nMaintenance ID: {maintenance_id}\nStatus: {status}\nPriority: {priority}\nDetails: {details}',
  };

  // Top Module Navigation State
  const [amTab, setAmTab] = useState('dashboard'); // 'dashboard' | 'assets' | 'allocation' | 'revocation' | 'maintenance' | 'categories' | 'settings'

  // Allocated qty helper per asset
  const allocatedByAssetId = useMemo(() => {
    const map = {};
    allAllocations.forEach((al) => {
      const qty = Number(al.quantity || 0);
      const rev = Number(al.revokedQty || 0);
      const net = Math.max(0, qty - rev);
      map[al.assetId] = (map[al.assetId] || 0) + net;
    });
    return map;
  }, [allAllocations]);

  // =========================================================================
  // ASSETS LIST STATE (/asset/assets)
  // =========================================================================
  const [assetFilterOpen, setAssetFilterOpen] = useState(true);
  const [assetFilterLoc, setAssetFilterLoc] = useState('all');
  const [assetFilterCat, setAssetFilterCat] = useState('all');
  const [assetFilterType, setAssetFilterType] = useState('all');
  const [assetFilterAllocatable, setAssetFilterAllocatable] = useState(false);
  const [assetSearch, setAssetSearch] = useState('');
  const [assetPageLen, setAssetPageLen] = useState(25);
  const [showColvis, setShowColvis] = useState(false);
  const [visibleCols, setVisibleCols] = useState(() => {
    const map = {};
    ASSET_TABLE_COLUMNS.forEach((c) => {
      map[c.id] = c.defaultVisible;
    });
    return map;
  });
  const [openAssetMenuId, setOpenAssetMenuId] = useState(null);

  // Add / Edit Asset Modal (شراء أصل جديد)
  const [assetModal, setAssetModal] = useState(false);
  const [editingAssetId, setEditingAssetId] = useState(null);
  const [extraOptsOpen, setExtraOptsOpen] = useState(false);
  const [payNoteOpen, setPayNoteOpen] = useState(false);
  const [purchaseTaxOpen, setPurchaseTaxOpen] = useState(false);
  const [warrantiesOpen, setWarrantiesOpen] = useState(false);

  const emptyAssetForm = () => ({
    location: branchOptions[0] || '',
    name: '',
    category: allAssetCats[0]?.name || '',
    purchaseType: 'owned',
    depreciationYears: 10,
    code: '',
    model: '',
    serialNo: '',
    isAllocatable: true,
    description: '',
    purchaseDate: todayIso,
    supplierName: suppliers[0]?.name || 'مورد عام',
    unitPrice: '',
    quantity: '1',
    paidAmount: '',
    paidOn: formatDateTimeLocalNow(),
    paymentMethod: 'cash',
    transactionNo: '',
    accountName: paymentAccounts[0]?.name || 'الصندوق الرئيسي',
    paymentNote: '',
    purchaseTaxId: 'غير ذلك',
    purchaseTaxAmount: '0.00',
    purchaseTaxMethod: 'cash',
    purchaseTaxAccount: paymentAccounts[0]?.name || 'الصندوق الرئيسي',
    warranties: [],
  });
  const [assetForm, setAssetForm] = useState(emptyAssetForm);

  // Row Action Modals
  const [allocModal, setAllocModal] = useState(false);
  const [editingAllocId, setEditingAllocId] = useState(null);
  const [allocForm, setAllocForm] = useState({
    refNo: '',
    assetId: '',
    receiver: employees[0] || '',
    quantity: '1',
    allocatedFrom: formatDateTimeLocalNow(),
    allocatedUpto: '',
    reason: '',
  });
  const [openAllocMenuId, setOpenAllocMenuId] = useState(null);

  const [revokeModalAlloc, setRevokeModalAlloc] = useState(null);
  const [revokeForm, setRevokeForm] = useState({
    refNo: '',
    quantity: '1',
    revokedAt: formatDateTimeLocalNow(),
    reason: '',
  });

  const [sendMaintAsset, setSendMaintAsset] = useState(null);
  const [maintExtraOpen, setMaintExtraOpen] = useState(false);
  const [sendMaintForm, setSendMaintForm] = useState({
    status: 'new',
    priority: 'medium',
    maintenanceNote: '',
    details: '',
    branch: branchOptions[0] || '',
    transactionDate: formatDateTimeLocalNow(),
    expenseReason: '',
    paidAmount: '',
    paymentMethod: 'cash',
    accountName: paymentAccounts[0]?.name || 'الصندوق الرئيسي',
  });

  const [addPayAsset, setAddPayAsset] = useState(null);
  const [addPayForm, setAddPayForm] = useState({
    method: 'cash',
    paidOn: formatDateTimeLocalNow(),
    amount: '',
    accountName: paymentAccounts[0]?.name || 'الصندوق الرئيسي',
    note: '',
  });

  const [viewPayAsset, setViewPayAsset] = useState(null);
  const [sellAsset, setSellAsset] = useState(null);
  const [sellForm, setSellForm] = useState({
    customerName: '',
    saleDate: formatDateTimeLocalNow(),
    saleAmount: '',
    paidAmount: '',
    paidOn: formatDateTimeLocalNow(),
    method: 'cash',
    accountName: paymentAccounts[0]?.name || 'الصندوق الرئيسي',
    note: '',
  });

  // Maintenance Page & Edit Modal
  const [maintFilterOpen, setMaintFilterOpen] = useState(true);
  const [maintFilterStatus, setMaintFilterStatus] = useState('all');
  const [maintFilterPriority, setMaintFilterPriority] = useState('all');
  const [maintFilterAssignee, setMaintFilterAssignee] = useState('all');
  const [maintSearch, setMaintSearch] = useState('');
  const [editMaintRecord, setEditMaintRecord] = useState(null);
  const [editMaintExtraOpen, setEditMaintExtraOpen] = useState(false);
  const [editMaintForm, setEditMaintForm] = useState({
    status: 'new',
    priority: 'medium',
    assignedTo: '',
    maintenanceNote: '',
    details: '',
  });

  // Allocation / Revocation Search
  const [allocSearch, setAllocSearch] = useState('');
  const [revSearch, setRevSearch] = useState('');

  // Asset Categories Modal & Search
  const [catModal, setCatModal] = useState(false);
  const [editingCatId, setEditingCatId] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [catSearch, setCatSearch] = useState('');

  // Asset Settings Vertical Tabs
  const [settingsSubTab, setSettingsSubTab] = useState('prefixes'); // 'prefixes' | 'notifications'
  const [settingsDraft, setSettingsDraft] = useState(savedSettings);

  // =========================================================================
  // HANDLERS
  // =========================================================================
  const openAddAssetModal = (existing = null) => {
    setOpenAssetMenuId(null);
    if (existing) {
      setEditingAssetId(existing.id);
      setAssetForm({
        location: existing.location || branchOptions[0] || '',
        name: existing.name || '',
        category: existing.category || '',
        purchaseType: existing.purchaseType || 'owned',
        depreciationYears: existing.depreciationYears || 10,
        code: existing.code || '',
        model: existing.model || '',
        serialNo: existing.serialNo || '',
        isAllocatable: Boolean(existing.isAllocatable),
        description: existing.description || '',
        purchaseDate: existing.purchaseDate || todayIso,
        supplierName: existing.supplierName || '',
        unitPrice: String(existing.unitPrice ?? ''),
        quantity: String(existing.quantity ?? 1),
        paidAmount: String(existing.paidAmount ?? existing.totalAmount ?? ''),
        paidOn: existing.paidOn || formatDateTimeLocalNow(),
        paymentMethod: existing.paymentMethod || 'cash',
        transactionNo: existing.transactionNo || '',
        accountName: existing.accountName || paymentAccounts[0]?.name || 'الصندوق الرئيسي',
        paymentNote: existing.paymentNote || '',
        purchaseTaxId: existing.purchaseTaxId || 'غير ذلك',
        purchaseTaxAmount: String(existing.purchaseTaxAmount || '0.00'),
        purchaseTaxMethod: existing.purchaseTaxMethod || 'cash',
        purchaseTaxAccount: existing.purchaseTaxAccount || paymentAccounts[0]?.name || 'الصندوق الرئيسي',
        warranties: Array.isArray(existing.warranties) ? existing.warranties : [],
      });
    } else {
      setEditingAssetId(null);
      setAssetForm(emptyAssetForm());
    }
    setExtraOptsOpen(false);
    setPayNoteOpen(false);
    setPurchaseTaxOpen(false);
    setWarrantiesOpen(false);
    setAssetModal(true);
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    if (!assetForm.name.trim()) return;
    const qty = Math.max(1, Number(assetForm.quantity || 1));
    const unitPrice = Math.max(0, Number(assetForm.unitPrice || 0));
    const totalAmount = Math.round(qty * unitPrice * 100) / 100;
    const paidAmount = Math.min(totalAmount, Math.max(0, Number(assetForm.paidAmount || totalAmount)));
    const dueAmount = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);
    const paymentStatus = paidAmount >= totalAmount && totalAmount > 0 ? 'مدفوع' : paidAmount > 0 ? 'جزئي' : 'مستحق';

    const existing = editingAssetId ? allAssets.find((a) => a.id === editingAssetId) : null;
    const yearStr = String(new Date().getFullYear());
    const autoSeq = String(allAssets.length + 1).padStart(4, '0');
    const prefix = savedSettings.asset_code_prefix || '';
    const code = assetForm.code.trim() || existing?.code || `${prefix}${yearStr}/${autoSeq}`;

    const initialPayments =
      existing?.payments ||
      (paidAmount > 0
        ? [
            {
              id: `apay-${Date.now()}`,
              refNo: `PAY-${String(Date.now()).slice(-5)}`,
              date: assetForm.paidOn || formatDateTimeLocalNow(),
              amount: paidAmount,
              method: assetForm.paymentMethod,
              accountName: assetForm.accountName,
              note: assetForm.paymentNote || '',
            },
          ]
        : []);

    const payload = {
      ...(existing || {}),
      id: editingAssetId || `am-${Date.now()}`,
      code,
      name: assetForm.name.trim(),
      location: assetForm.location || branchOptions[0],
      category: assetForm.category || 'عام',
      purchaseType: assetForm.purchaseType || 'owned',
      depreciationYears: Math.max(1, Number(assetForm.depreciationYears || 10)),
      model: assetForm.model || '',
      serialNo: assetForm.serialNo || '',
      isAllocatable: Boolean(assetForm.isAllocatable),
      description: assetForm.description || '',
      purchaseDate: assetForm.purchaseDate || todayIso,
      supplierName: assetForm.supplierName || 'مورد عام',
      unitPrice,
      quantity: qty,
      totalAmount,
      paidAmount,
      dueAmount,
      paymentStatus,
      paymentMethod: assetForm.paymentMethod,
      accountName: assetForm.accountName,
      paymentNote: assetForm.paymentNote || '',
      purchaseTaxId: assetForm.purchaseTaxId,
      purchaseTaxAmount: Number(assetForm.purchaseTaxAmount || 0),
      warranties: assetForm.warranties || [],
      status: existing?.status || 'نشط',
      payments: initialPayments,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };

    await saveAddonRecord('am_assets', payload);
    setAssetModal(false);
    showToast(editingAssetId ? 'تم تحديث بيانات الأصل' : `تم شراء وتسجيل الأصل (${code})`);
  };

  const openAllocationModalFor = (assetObj = null, existingAlloc = null) => {
    setOpenAssetMenuId(null);
    setOpenAllocMenuId(null);
    if (existingAlloc) {
      setEditingAllocId(existingAlloc.id);
      setAllocForm({
        refNo: existingAlloc.refNo || '',
        assetId: existingAlloc.assetId || '',
        receiver: existingAlloc.receiver || employees[0] || '',
        quantity: String(existingAlloc.quantity || 1),
        allocatedFrom: existingAlloc.allocatedFrom || formatDateTimeLocalNow(),
        allocatedUpto: existingAlloc.allocatedUpto || '',
        reason: existingAlloc.reason || '',
      });
    } else {
      setEditingAllocId(null);
      setAllocForm({
        refNo: '',
        assetId: assetObj?.id || allAssets.find((a) => a.isAllocatable && a.status !== 'مباع')?.id || '',
        receiver: employees[0] || '',
        quantity: '1',
        allocatedFrom: formatDateTimeLocalNow(),
        allocatedUpto: '',
        reason: '',
      });
    }
    setAllocModal(true);
  };

  const handleSaveAllocation = async (e) => {
    e.preventDefault();
    const assetObj = allAssets.find((a) => a.id === allocForm.assetId);
    if (!assetObj) {
      showToast('يرجى اختيار أصل صالح', 'error');
      return;
    }
    const existing = editingAllocId ? allAllocations.find((al) => al.id === editingAllocId) : null;
    const prefix = savedSettings.allocation_code_prefix || 'ALL-';
    const refNo = allocForm.refNo.trim() || existing?.refNo || `${prefix}${String(allAllocations.length + 1).padStart(4, '0')}`;
    const payload = {
      ...(existing || {}),
      id: editingAllocId || `amal-${Date.now()}`,
      refNo,
      assetId: assetObj.id,
      assetName: assetObj.name,
      assetCode: assetObj.code,
      serialNo: assetObj.serialNo || '—',
      category: assetObj.category || 'عام',
      receiver: allocForm.receiver,
      allocatedBy: existing?.allocatedBy || currentActorName,
      quantity: Math.max(1, Number(allocForm.quantity || 1)),
      revokedQty: existing?.revokedQty || 0,
      allocatedFrom: allocForm.allocatedFrom,
      allocatedUpto: allocForm.allocatedUpto || '',
      reason: allocForm.reason || '',
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    await saveAddonRecord('am_allocations', payload);
    setAllocModal(false);
    showToast(editingAllocId ? 'تم تحديث التخصيص' : `تم تخصيص الأصل (${refNo})`);
  };

  const openSendMaintenanceModal = (assetObj) => {
    setOpenAssetMenuId(null);
    setSendMaintAsset(assetObj);
    setMaintExtraOpen(false);
    setSendMaintForm({
      status: 'new',
      priority: 'medium',
      maintenanceNote: '',
      details: '',
      branch: assetObj.location || branchOptions[0],
      transactionDate: formatDateTimeLocalNow(),
      expenseReason: `صيانة أصل: ${assetObj.name} (${assetObj.code})`,
      paidAmount: '',
      paymentMethod: 'cash',
      accountName: paymentAccounts[0]?.name || 'الصندوق الرئيسي',
    });
  };

  const handleSaveSendMaintenance = async (e) => {
    e.preventDefault();
    if (!sendMaintAsset) return;
    const prefix = savedSettings.asset_maintenance_prefix || 'MNT-';
    const maintCode = `${prefix}${String(allMaintenances.length + 1).padStart(4, '0')}`;
    const warranty = computeWarrantyInfo(sendMaintAsset.warranties, todayIso);
    const paidAmt = Math.max(0, Number(sendMaintForm.paidAmount || 0));

    await saveAddonRecord('am_maintenance', {
      id: `ammnt-${Date.now()}`,
      code: maintCode,
      assetId: sendMaintAsset.id,
      assetName: `${sendMaintAsset.name} (${sendMaintAsset.code})`,
      assetCode: sendMaintAsset.code,
      status: sendMaintForm.status || 'new',
      priority: sendMaintForm.priority || 'medium',
      warrantyLabel: warranty.label,
      maintenanceNote: sendMaintForm.maintenanceNote || '',
      details: sendMaintForm.details || sendMaintForm.maintenanceNote || '',
      createdAt: new Date().toISOString(),
      createdAtLabel: String(sendMaintForm.transactionDate || formatDateTimeLocalNow()).replace('T', ' '),
      assignedTo: '',
      createdBy: currentActorName,
      paidAmount: paidAmt,
    });

    if (paidAmt > 0) {
      await saveExpense({
        id: `amexp-${Date.now()}`,
        date: String(sendMaintForm.transactionDate || todayIso).slice(0, 10),
        category: 'صيانة الأصول',
        branch: sendMaintForm.branch || branchOptions[0],
        amount: paidAmt,
        paidAmount: paidAmt,
        paymentMethod: getPaymentMethodLabel(sendMaintForm.paymentMethod),
        note: sendMaintForm.expenseReason || `صيانة أصل: ${sendMaintAsset.name}`,
      });
    }

    setSendMaintAsset(null);
    setAmTab('maintenance');
    showToast(`تم إرسال الأصل للصيانة (${maintCode})`);
  };

  // Filtered Assets
  const filteredAssets = useMemo(() => {
    return allAssets.filter((a) => {
      if (assetFilterLoc !== 'all' && a.location !== assetFilterLoc) return false;
      if (assetFilterCat !== 'all' && a.category !== assetFilterCat) return false;
      if (assetFilterType !== 'all' && a.purchaseType !== assetFilterType) return false;
      if (assetFilterAllocatable && !a.isAllocatable) return false;
      if (assetSearch.trim()) {
        const q = assetSearch.trim().toLowerCase();
        if (!`${a.code} ${a.name} ${a.category} ${a.supplierName} ${a.serialNo}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allAssets, assetFilterLoc, assetFilterCat, assetFilterType, assetFilterAllocatable, assetSearch]);

  // Dashboard Metrics
  const userAllocatedQty = useMemo(() => {
    return allAllocations
      .filter((al) => al.receiver === currentActorName)
      .reduce((s, al) => s + Math.max(0, Number(al.quantity || 0) - Number(al.revokedQty || 0)), 0);
  }, [allAllocations, currentActorName]);

  const userAllocatedByCat = useMemo(() => {
    const map = {};
    allAllocations
      .filter((al) => al.receiver === currentActorName)
      .forEach((al) => {
        const net = Math.max(0, Number(al.quantity || 0) - Number(al.revokedQty || 0));
        if (net > 0) map[al.category || 'عام'] = (map[al.category || 'عام'] || 0) + net;
      });
    return Object.entries(map);
  }, [allAllocations, currentActorName]);

  const totalAssetsQty = useMemo(
    () => allAssets.reduce((s, a) => s + Number(a.quantity || 0), 0),
    [allAssets]
  );
  const totalAllocatedAllQty = useMemo(
    () => Object.values(allocatedByAssetId).reduce((s, q) => s + Number(q || 0), 0),
    [allocatedByAssetId]
  );
  const assetsByCat = useMemo(() => {
    const map = {};
    allAssets.forEach((a) => {
      const c = a.category || 'عام';
      map[c] = (map[c] || 0) + Number(a.quantity || 0);
    });
    return Object.entries(map);
  }, [allAssets]);

  const warrantyExpiringAssets = useMemo(() => {
    return allAssets
      .map((a) => ({ ...a, wInfo: computeWarrantyInfo(a.warranties, todayIso) }))
      .filter((a) => a.wInfo.expiringSoon);
  }, [allAssets, todayIso]);

  // =========================================================================
  // TOP BAR (7 EXACT CASH CLOUD ASSET LINKS)
  // =========================================================================
  const renderNavbar = () => (
    <div className="bg-white rounded-2xl border border-slate-200/80 px-3 sm:px-4 py-2.5 shadow-xs flex flex-wrap items-center gap-1 sm:gap-1.5 no-print">
      {[
        { id: 'dashboard', label: 'إدارة الأصول (AM)', icon: LayoutDashboard },
        { id: 'assets', label: 'الأصول المشتراة', icon: PackageCheck },
        { id: 'allocation', label: 'كشف العهدة - المخصصة', icon: UserCheck },
        { id: 'revocation', label: 'الأصول المسترجعة', icon: RotateCcw },
        { id: 'maintenance', label: 'الصيانة', icon: Wrench },
        { id: 'categories', label: 'فئات الأصول', icon: Tag },
        { id: 'settings', label: 'إعدادات', icon: Settings },
      ].map((tb) => {
        const active = amTab === tb.id;
        return (
          <button
            key={tb.id}
            type="button"
            onClick={() => {
              setAmTab(tb.id);
              if (tb.id === 'settings') setSettingsDraft(savedSettings);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
              active ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <tb.icon className="w-3.5 h-3.5" />
            <span>{tb.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-4">
      {renderNavbar()}

      {/* ================================================================= */}
      {/* 1. DASHBOARD (/asset/dashboard)                                   */}
      {/* ================================================================= */}
      {amTab === 'dashboard' && (
        <div className="space-y-5 text-xs">
          {/* Top Section: User-Scoped */}
          <div className="grid lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-center">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-500">الأصول المخصصة لك</div>
                  <div className="text-2xl font-black text-slate-900 font-mono mt-0.5">{userAllocatedQty.toFixed(2)}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="px-4 py-3 border-b border-slate-100 font-black text-slate-800">
                الأصول منتهية الصلاحية أو تنتهي صلاحيتها في شهر واحد (حسب مخصصاتك)
              </div>
              <table className="w-full text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                  <tr>
                    <th className="px-4 py-2.5 text-start">المجموعة الرئيسية</th>
                    <th className="px-4 py-2.5 text-end">الأصول المخصصة لك</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userAllocatedByCat.length === 0 ? (
                    <tr><td colSpan={2} className="px-4 py-6 text-center text-slate-400 font-bold">لا توجد بيانات</td></tr>
                  ) : (
                    userAllocatedByCat.map(([cat, qty]) => (
                      <tr key={cat}>
                        <td className="px-4 py-2.5 font-bold">{cat}</td>
                        <td className="px-4 py-2.5 text-end font-mono font-black text-blue-700">{qty.toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Bottom Section: Company-Wide */}
          <div className="grid lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-500">إجمالي الأصول</div>
                  <div className="text-2xl font-black text-slate-900 font-mono mt-0.5">{totalAssetsQty.toFixed(2)}</div>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <PackageCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-500">إجمالي الأصول المخصصة</div>
                  <div className="text-2xl font-black text-slate-900 font-mono mt-0.5">{totalAllocatedAllQty.toFixed(2)}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="px-4 py-3 border-b border-slate-100 font-black text-slate-800">الأصول حسب الفئة</div>
              <table className="w-full text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                  <tr>
                    <th className="px-4 py-2.5 text-start">المجموعة الرئيسية</th>
                    <th className="px-4 py-2.5 text-end">إجمالي الأصول</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assetsByCat.length === 0 ? (
                    <tr><td colSpan={2} className="px-4 py-6 text-center text-slate-400 font-bold">لا توجد بيانات</td></tr>
                  ) : (
                    assetsByCat.map(([cat, qty]) => (
                      <tr key={cat}>
                        <td className="px-4 py-2.5 font-bold">{cat}</td>
                        <td className="px-4 py-2.5 text-end font-mono font-black">{qty.toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="px-4 py-3 border-b border-slate-100 font-black text-slate-800">الأصول منتهية الصلاحية أو تنتهي صلاحيتها في شهر واحد</div>
              <table className="w-full text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                  <tr>
                    <th className="px-4 py-2.5 text-start">الأصول المشتراة</th>
                    <th className="px-4 py-2.5 text-end">حالة الضمان</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {warrantyExpiringAssets.length === 0 ? (
                    <tr><td colSpan={2} className="px-4 py-6 text-center text-slate-400 font-bold">لا توجد بيانات</td></tr>
                  ) : (
                    warrantyExpiringAssets.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-2.5 font-bold">{a.name} ({a.code})</td>
                        <td className="px-4 py-2.5 text-end font-bold text-rose-600">{a.wInfo.label}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. الأصول المشتراة (/asset/assets — 28 Columns + 7 Actions)       */}
      {/* ================================================================= */}
      {amTab === 'assets' && (
        <div className="space-y-4 text-xs">
          {/* Collapsible Filter Panel التصفية */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 no-print">
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setAssetFilterOpen((p) => !p)} className="font-black text-sm text-slate-800 inline-flex items-center gap-1.5 cursor-pointer">
                <Filter className="w-4 h-4 text-blue-600" /> التصفية {assetFilterOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {canAsset('asset.create') && (
                <button type="button" onClick={() => openAddAssetModal(null)} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                  <Plus className="w-4 h-4" /> + إضافة
                </button>
              )}
            </div>
            {assetFilterOpen && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 items-end">
                <div>
                  <label className="block font-bold text-slate-500 mb-1">الفرع:</label>
                  <select value={assetFilterLoc} onChange={(e) => setAssetFilterLoc(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="all">الكل</option>
                    {branchOptions.map((b, i) => <option key={i} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-500 mb-1">فئة الأصل:</label>
                  <select value={assetFilterCat} onChange={(e) => setAssetFilterCat(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="all">الكل</option>
                    {allAssetCats.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-500 mb-1">نوع الشراء:</label>
                  <select value={assetFilterType} onChange={(e) => setAssetFilterType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="all">الكل</option>
                    {PURCHASE_TYPES.map((pt) => <option key={pt.id} value={pt.id}>{pt.label}</option>)}
                  </select>
                </div>
                <label className="inline-flex items-center gap-2 font-extrabold text-slate-700 py-2 cursor-pointer">
                  <input type="checkbox" checked={assetFilterAllocatable} onChange={(e) => setAssetFilterAllocatable(e.target.checked)} />
                  قابل للتخصيص؟
                </label>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <div>
                <h1 className="text-base font-black text-slate-900">الأصول المشتراة</h1>
                <div className="text-[11px] font-bold text-slate-500">جميع الأصول ({filteredAssets.length})</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select value={assetPageLen} onChange={(e) => setAssetPageLen(Number(e.target.value))} className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-bold">
                  {[25, 50, 100, 200, 500, 1000].map((n) => <option key={n} value={n}>عرض {n}</option>)}
                </select>
                <ExcelToolbar
                  filename="الأصول-المشتراة.xlsx"
                  headers={['كود الأصل', 'اسم الأصل', 'فئة الأصل', 'حالة الأصل', 'الكمية', 'سعر الوحدة', 'المبلغ الإجمالي', 'القيمة الحالية']}
                  rows={filteredAssets.map((a) => [a.code, a.name, a.category, a.status, a.quantity, a.unitPrice, a.totalAmount, computeDepreciation(a, todayIso).currentValue])}
                />
                <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /> طباعة
                </button>
                <div className="relative">
                  <button type="button" onClick={() => setShowColvis((p) => !p)} className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 font-extrabold inline-flex items-center gap-1 cursor-pointer">
                    <Columns3 className="w-3.5 h-3.5" /> عرض الأعمدة
                  </button>
                  {showColvis && (
                    <div className="absolute end-0 top-10 w-60 max-h-72 overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200 p-2.5 z-40 space-y-1">
                      {ASSET_TABLE_COLUMNS.map((col) => (
                        <label key={col.id} className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 font-bold cursor-pointer">
                          <input type="checkbox" checked={Boolean(visibleCols[col.id])} onChange={(e) => setVisibleCols({ ...visibleCols, [col.id]: e.target.checked })} />
                          <span>{col.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                  <input value={assetSearch} onChange={(e) => setAssetSearch(e.target.value)} placeholder="بحث ..." className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200" />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs whitespace-nowrap">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    {ASSET_TABLE_COLUMNS.filter((c) => visibleCols[c.id]).map((c) => (
                      <th key={c.id} className="px-3 py-2.5 text-start">{c.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAssets.length === 0 ? (
                    <tr><td colSpan={ASSET_TABLE_COLUMNS.filter((c) => visibleCols[c.id]).length} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد بيانات</td></tr>
                  ) : (
                    filteredAssets.slice(0, assetPageLen).map((a) => {
                      const depr = computeDepreciation(a, todayIso);
                      const wInfo = computeWarrantyInfo(a.warranties, todayIso);
                      const allocQty = allocatedByAssetId[a.id] || 0;
                      const cellMap = {
                        action: (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setOpenAssetMenuId(openAssetMenuId === a.id ? null : a.id)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              خيار <ChevronDown className="w-3 h-3" />
                            </button>
                            {openAssetMenuId === a.id && (
                              <div className="absolute start-0 top-8 w-48 bg-white rounded-2xl shadow-2xl border border-slate-200 p-1.5 z-40 font-bold space-y-0.5">
                                {a.isAllocatable && a.status !== 'مباع' && (
                                  <button type="button" onClick={() => openAllocationModalFor(a, null)} className="w-full text-start px-2.5 py-1.5 rounded-xl hover:bg-blue-50 text-blue-700 cursor-pointer block">تخصيص الأصول</button>
                                )}
                                {a.status !== 'مباع' && (
                                  <button type="button" onClick={() => openSendMaintenanceModal(a)} className="w-full text-start px-2.5 py-1.5 rounded-xl hover:bg-amber-50 text-amber-700 cursor-pointer block">ارسال الأصل للصيانة</button>
                                )}
                                {canAsset('asset.edit') && (
                                  <button type="button" onClick={() => openAddAssetModal(a)} className="w-full text-start px-2.5 py-1.5 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer block">تعديل</button>
                                )}
                                {canAsset('asset.delete') && (
                                  <button type="button" onClick={() => { setOpenAssetMenuId(null); if (window.confirm(`حذف الأصل "${a.name}"؟`)) removeAddonRecord('am_assets', a.id); }} className="w-full text-start px-2.5 py-1.5 rounded-xl hover:bg-rose-50 text-rose-600 cursor-pointer block">حذف</button>
                                )}
                                <button type="button" onClick={() => { setOpenAssetMenuId(null); setAddPayAsset(a); setAddPayForm({ method: 'cash', paidOn: formatDateTimeLocalNow(), amount: String(a.dueAmount || 0), accountName: paymentAccounts[0]?.name || 'الصندوق الرئيسي', note: '' }); }} className="w-full text-start px-2.5 py-1.5 rounded-xl hover:bg-emerald-50 text-emerald-700 cursor-pointer block">إضافة صرف</button>
                                <button type="button" onClick={() => { setOpenAssetMenuId(null); setViewPayAsset(a); }} className="w-full text-start px-2.5 py-1.5 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer block">سندات الصرف</button>
                                {a.status !== 'مباع' && (
                                  <button type="button" onClick={() => { setOpenAssetMenuId(null); setSellAsset(a); setSellForm({ customerName: customers[0]?.name || '', saleDate: formatDateTimeLocalNow(), saleAmount: String(depr.currentValue || 0), paidAmount: String(depr.currentValue || 0), paidOn: formatDateTimeLocalNow(), method: 'cash', accountName: paymentAccounts[0]?.name || 'الصندوق الرئيسي', note: '' }); }} className="w-full text-start px-2.5 py-1.5 rounded-xl hover:bg-indigo-50 text-indigo-700 cursor-pointer block">بيع أصل</button>
                                )}
                              </div>
                            )}
                          </div>
                        ),
                        code: <span className="font-mono font-bold text-slate-700">{a.code}</span>,
                        name: <span className="font-extrabold text-slate-900">{a.name}</span>,
                        category: a.category,
                        status: <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${a.status === 'مباع' ? 'bg-slate-200 text-slate-700' : 'bg-emerald-50 text-emerald-700'}`}>{a.status || 'نشط'}</span>,
                        quantity: <span className="font-mono">{a.quantity}</span>,
                        unitPrice: <span className="font-mono">{formatMoney(a.unitPrice)}</span>,
                        purchaseDate: <span className="font-mono">{a.purchaseDate}</span>,
                        supplier: a.supplierName,
                        paymentStatus: <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.paymentStatus === 'مدفوع' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{a.paymentStatus}</span>,
                        paymentMethod: getPaymentMethodLabel(a.paymentMethod),
                        totalAmount: <span className="font-mono font-bold">{formatMoney(a.totalAmount)}</span>,
                        paidAmount: <span className="font-mono text-emerald-700">{formatMoney(a.paidAmount)}</span>,
                        dueAmount: <span className="font-mono text-rose-600">{formatMoney(a.dueAmount)}</span>,
                        deprExpense: <span className="font-mono">{formatMoney(depr.annualDepr)}</span>,
                        deprYears: `${depr.years} سنوات`,
                        accumDepr: <span className="font-mono">{formatMoney(depr.accumDepr)}</span>,
                        netValueAtSale: a.netValueAtSale != null ? formatMoney(a.netValueAtSale) : '—',
                        saleAmount: a.saleAmount != null ? formatMoney(a.saleAmount) : '—',
                        saleProfitLoss: a.saleProfitLoss != null ? formatMoney(a.saleProfitLoss) : '—',
                        currentValue: <span className="font-mono font-black text-blue-700">{formatMoney(depr.currentValue)}</span>,
                        warranty: <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${wInfo.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{wInfo.label}</span>,
                        isAllocatable: a.isAllocatable ? 'نعم' : 'لا',
                        allocatedQty: <span className="font-mono font-bold">{allocQty}</span>,
                        serialNo: a.serialNo || '—',
                        image: a.model || '—',
                        location: a.location,
                        description: a.description || '—',
                      };
                      return (
                        <tr key={a.id} className="hover:bg-slate-50/70">
                          {ASSET_TABLE_COLUMNS.filter((c) => visibleCols[c.id]).map((c) => (
                            <td key={c.id} className="px-3 py-2.5">{cellMap[c.id]}</td>
                          ))}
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
      {/* 3. كشف العهدة - المخصصة (/asset/allocation)                        */}
      {/* ================================================================= */}
      {amTab === 'allocation' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden text-xs">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <h1 className="text-base font-black text-slate-900">كشف العهدة - المخصصة ({allAllocations.length})</h1>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                <input value={allocSearch} onChange={(e) => setAllocSearch(e.target.value)} placeholder="بحث ..." className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200" />
              </div>
              <ExcelToolbar
                filename="كشف-العهدة-المخصصة.xlsx"
                headers={['رقم العهدة', 'مخصص لـ', 'اسم الأصل', 'الرقم التسلسلي', 'الكمية', 'الكمية المسترجعة', 'من تاريخ', 'حتى تاريخ', 'مخصص من قبل', 'فئة الأصل', 'السبب']}
                rows={allAllocations.map((al) => [al.refNo, al.receiver, al.assetName, al.serialNo, al.quantity, al.revokedQty || 0, al.allocatedFrom, al.allocatedUpto || '—', al.allocatedBy, al.category, al.reason || ''])}
              />
              <button type="button" onClick={() => openAllocationModalFor(null, null)} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                <Plus className="w-4 h-4" /> + إضافة
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs whitespace-nowrap">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="px-3 py-2.5 text-center">خيار</th>
                  <th className="px-3 py-2.5 text-start">رقم العهدة</th>
                  <th className="px-3 py-2.5 text-start">مخصص لـ</th>
                  <th className="px-3 py-2.5 text-start">اسم الأصل</th>
                  <th className="px-3 py-2.5 text-start">الرقم التسلسلي</th>
                  <th className="px-3 py-2.5 text-center">الكمية</th>
                  <th className="px-3 py-2.5 text-center">الكمية المسترجعة</th>
                  <th className="px-3 py-2.5 text-center">من تاريخ</th>
                  <th className="px-3 py-2.5 text-center">حتى تاريخ</th>
                  <th className="px-3 py-2.5 text-start">مخصص من قبل</th>
                  <th className="px-3 py-2.5 text-start">فئة الأصل</th>
                  <th className="px-3 py-2.5 text-start">السبب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allAllocations
                  .filter((al) => !allocSearch.trim() || `${al.refNo} ${al.receiver} ${al.assetName}`.toLowerCase().includes(allocSearch.trim().toLowerCase()))
                  .map((al) => {
                    const remaining = Math.max(0, Number(al.quantity || 0) - Number(al.revokedQty || 0));
                    return (
                      <tr key={al.id}>
                        <td className="px-3 py-2.5 text-center relative">
                          <button type="button" onClick={() => setOpenAllocMenuId(openAllocMenuId === al.id ? null : al.id)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer">
                            خيار <ChevronDown className="w-3 h-3" />
                          </button>
                          {openAllocMenuId === al.id && (
                            <div className="absolute start-3 top-10 w-36 bg-white rounded-xl shadow-2xl border border-slate-200 p-1.5 z-30 text-start font-bold space-y-0.5">
                              <button type="button" onClick={() => openAllocationModalFor(null, al)} className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-blue-50 text-blue-700 cursor-pointer block">تعديل</button>
                              <button type="button" onClick={() => { setOpenAllocMenuId(null); removeAddonRecord('am_allocations', al.id); }} className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer block">حذف</button>
                              {remaining > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenAllocMenuId(null);
                                    setRevokeModalAlloc(al);
                                    setRevokeForm({ refNo: '', quantity: String(remaining), revokedAt: formatDateTimeLocalNow(), reason: '' });
                                  }}
                                  className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-amber-50 text-amber-700 cursor-pointer block"
                                >
                                  استرجاع
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{al.refNo}</td>
                        <td className="px-3 py-2.5 font-extrabold">{al.receiver}</td>
                        <td className="px-3 py-2.5 font-bold">{al.assetName}</td>
                        <td className="px-3 py-2.5 font-mono">{al.serialNo}</td>
                        <td className="px-3 py-2.5 text-center font-mono font-bold">{al.quantity}</td>
                        <td className="px-3 py-2.5 text-center font-mono text-amber-700">{al.revokedQty || 0}</td>
                        <td className="px-3 py-2.5 text-center font-mono">{String(al.allocatedFrom || '').replace('T', ' ')}</td>
                        <td className="px-3 py-2.5 text-center font-mono">{al.allocatedUpto ? String(al.allocatedUpto).replace('T', ' ') : '—'}</td>
                        <td className="px-3 py-2.5">{al.allocatedBy}</td>
                        <td className="px-3 py-2.5">{al.category}</td>
                        <td className="px-3 py-2.5 text-slate-500">{al.reason || '—'}</td>
                      </tr>
                    );
                  })}
                {allAllocations.length === 0 && (
                  <tr><td colSpan={12} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد بيانات</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. الأصول المسترجعة (/asset/revocation — 11 Columns)              */}
      {/* ================================================================= */}
      {amTab === 'revocation' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden text-xs">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <h1 className="text-base font-black text-slate-900">الأصول المسترجعة ({allRevocations.length})</h1>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                <input value={revSearch} onChange={(e) => setRevSearch(e.target.value)} placeholder="بحث ..." className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200" />
              </div>
              <ExcelToolbar
                filename="الأصول-المسترجعة.xlsx"
                headers={['رمز الاسترجاع', 'تم استرجاعة من', 'رقم العهدة', 'اسم الأصل', 'الرقم التسلسلي', 'الكمية', 'تم استرجاعة في', 'قام بإستلامه', 'فئة الأصل', 'السبب']}
                rows={allRevocations.map((r) => [r.refNo, r.revokedFrom, r.allocationRef, r.assetName, r.serialNo, r.quantity, r.revokedAt, r.receivedBy, r.category, r.reason || ''])}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs whitespace-nowrap">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="px-3 py-2.5 text-center">خيار</th>
                  <th className="px-3 py-2.5 text-start">رمز الاسترجاع</th>
                  <th className="px-3 py-2.5 text-start">تم استرجاعة من</th>
                  <th className="px-3 py-2.5 text-start">رقم العهدة</th>
                  <th className="px-3 py-2.5 text-start">اسم الأصل</th>
                  <th className="px-3 py-2.5 text-start">الرقم التسلسلي</th>
                  <th className="px-3 py-2.5 text-center">الكمية</th>
                  <th className="px-3 py-2.5 text-center">تم استرجاعة في</th>
                  <th className="px-3 py-2.5 text-start">قام بإستلامه</th>
                  <th className="px-3 py-2.5 text-start">فئة الأصل</th>
                  <th className="px-3 py-2.5 text-start">السبب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allRevocations
                  .filter((r) => !revSearch.trim() || `${r.refNo} ${r.revokedFrom} ${r.assetName}`.toLowerCase().includes(revSearch.trim().toLowerCase()))
                  .map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2.5 text-center">
                        <button type="button" onClick={() => removeAddonRecord('am_revocations', r.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                      <td className="px-3 py-2.5 font-mono font-bold text-amber-700">{r.refNo}</td>
                      <td className="px-3 py-2.5 font-bold">{r.revokedFrom}</td>
                      <td className="px-3 py-2.5 font-mono text-blue-700">{r.allocationRef}</td>
                      <td className="px-3 py-2.5 font-bold">{r.assetName}</td>
                      <td className="px-3 py-2.5 font-mono">{r.serialNo}</td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold">{r.quantity}</td>
                      <td className="px-3 py-2.5 text-center font-mono">{String(r.revokedAt || '').replace('T', ' ')}</td>
                      <td className="px-3 py-2.5">{r.receivedBy}</td>
                      <td className="px-3 py-2.5">{r.category}</td>
                      <td className="px-3 py-2.5 text-slate-500">{r.reason || '—'}</td>
                    </tr>
                  ))}
                {allRevocations.length === 0 && (
                  <tr><td colSpan={11} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد بيانات</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 5. الصيانة (/asset/asset-maintenance — 3 Filters + 10 Columns)    */}
      {/* ================================================================= */}
      {amTab === 'maintenance' && (
        <div className="space-y-4 text-xs">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 no-print">
            <button type="button" onClick={() => setMaintFilterOpen((p) => !p)} className="font-black text-sm text-slate-800 inline-flex items-center gap-1.5 cursor-pointer">
              <Filter className="w-4 h-4 text-blue-600" /> التصفية {maintFilterOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {maintFilterOpen && (
              <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block font-bold text-slate-500 mb-1">الحالة:</label>
                  <select value={maintFilterStatus} onChange={(e) => setMaintFilterStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="all">الكل</option>
                    {MAINTENANCE_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-500 mb-1">أفضلية:</label>
                  <select value={maintFilterPriority} onChange={(e) => setMaintFilterPriority(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="all">الكل</option>
                    {MAINTENANCE_PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-500 mb-1">مخصص لـــ:</label>
                  <select value={maintFilterAssignee} onChange={(e) => setMaintFilterAssignee(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="all">الكل</option>
                    {employees.map((e, i) => <option key={i} value={e}>{e}</option>)}
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <h1 className="text-base font-black text-slate-900">الصيانة</h1>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                  <input value={maintSearch} onChange={(e) => setMaintSearch(e.target.value)} placeholder="بحث ..." className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200" />
                </div>
                <ExcelToolbar
                  filename="صيانة-الأصول.xlsx"
                  headers={['رقم الصيانة', 'أصل', 'الحالة', 'أفضلية', 'ضمان', 'التفاصيل', 'التاريخ والوقت', 'مخصص لـــ', 'انشأ من قبل']}
                  rows={allMaintenances.map((m) => [m.code, m.assetName, MAINTENANCE_STATUSES.find((s) => s.id === m.status)?.label || m.status, MAINTENANCE_PRIORITIES.find((p) => p.id === m.priority)?.label || m.priority, m.warrantyLabel, m.details, m.createdAtLabel, m.assignedTo || 'غير محدد', m.createdBy])}
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs whitespace-nowrap">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="px-3 py-2.5 text-start">رقم الصيانة</th>
                    <th className="px-3 py-2.5 text-start">أصل</th>
                    <th className="px-3 py-2.5 text-center">الحالة</th>
                    <th className="px-3 py-2.5 text-center">أفضلية</th>
                    <th className="px-3 py-2.5 text-center">ضمان</th>
                    <th className="px-3 py-2.5 text-start">التفاصيل</th>
                    <th className="px-3 py-2.5 text-center">التاريخ والوقت</th>
                    <th className="px-3 py-2.5 text-start">مخصص لـــ</th>
                    <th className="px-3 py-2.5 text-start">انشأ من قبل</th>
                    <th className="px-3 py-2.5 text-center">خيار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allMaintenances
                    .filter((m) => {
                      const ownOnly = !isSuperAdmin && !isCompanyAdmin && hasPermission?.('asset.view_own_maintenance') && !hasPermission?.('asset.view_all_maintenance');
                      if (ownOnly && m.assignedTo !== currentActorName && m.createdBy !== currentActorName) return false;
                      if (maintFilterStatus !== 'all' && m.status !== maintFilterStatus) return false;
                      if (maintFilterPriority !== 'all' && m.priority !== maintFilterPriority) return false;
                      if (maintFilterAssignee !== 'all' && m.assignedTo !== maintFilterAssignee) return false;
                      if (maintSearch.trim() && !`${m.code} ${m.assetName} ${m.details}`.toLowerCase().includes(maintSearch.trim().toLowerCase())) return false;
                      return true;
                    })
                    .map((m) => {
                      const st = MAINTENANCE_STATUSES.find((s) => s.id === m.status) || MAINTENANCE_STATUSES[0];
                      const pr = MAINTENANCE_PRIORITIES.find((p) => p.id === m.priority) || MAINTENANCE_PRIORITIES[1];
                      return (
                        <tr key={m.id}>
                          <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{m.code}</td>
                          <td className="px-3 py-2.5 font-extrabold">{m.assetName}</td>
                          <td className="px-3 py-2.5 text-center"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.pill}`}>{st.label}</span></td>
                          <td className="px-3 py-2.5 text-center"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pr.pill}`}>{pr.label}</span></td>
                          <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">{m.warrantyLabel || 'خارج الضمان'}</span></td>
                          <td className="px-3 py-2.5 text-slate-600">{m.details || '—'}</td>
                          <td className="px-3 py-2.5 text-center font-mono">{m.createdAtLabel}</td>
                          <td className="px-3 py-2.5 font-bold">{m.assignedTo || 'غير محدد'}</td>
                          <td className="px-3 py-2.5">{m.createdBy}</td>
                          <td className="px-3 py-2.5 text-center">
                            <div className="inline-flex gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditMaintRecord(m);
                                  setEditMaintExtraOpen(false);
                                  setEditMaintForm({
                                    status: m.status || 'new',
                                    priority: m.priority || 'medium',
                                    assignedTo: m.assignedTo || '',
                                    maintenanceNote: m.maintenanceNote || '',
                                    details: m.details || '',
                                  });
                                }}
                                className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold cursor-pointer"
                              >
                                تعديل
                              </button>
                              <button type="button" onClick={() => removeAddonRecord('am_maintenance', m.id)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-bold cursor-pointer">حذف</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  {allMaintenances.length === 0 && (
                    <tr><td colSpan={10} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد بيانات</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 6. فئات الأصول (/taxonomies?type=asset)                           */}
      {/* ================================================================= */}
      {amTab === 'categories' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden text-xs">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-black text-slate-900">فئات الأصول</h1>
              <p className="text-[11px] font-bold text-slate-500">إدارة فئات الأصول ({allAssetCats.length})</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                <input value={catSearch} onChange={(e) => setCatSearch(e.target.value)} placeholder="بحث ..." className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200" />
              </div>
              <ExcelToolbar filename="فئات-الأصول.xlsx" headers={['فئة الأصل', 'الوصف']} rows={allAssetCats.map((c) => [c.name, c.description || ''])} />
              <button type="button" onClick={() => { setEditingCatId(null); setCatForm({ name: '', description: '' }); setCatModal(true); }} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                <Plus className="w-4 h-4" /> + إضافة
              </button>
            </div>
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 font-bold text-slate-600 border-b">
              <tr>
                <th className="px-4 py-3 text-start">فئة الأصل</th>
                <th className="px-4 py-3 text-start">الوصف</th>
                <th className="px-4 py-3 text-center">خيار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allAssetCats
                .filter((c) => !catSearch.trim() || `${c.name} ${c.description || ''}`.toLowerCase().includes(catSearch.trim().toLowerCase()))
                .map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{c.name}</td>
                    <td className="px-4 py-3 text-slate-600">{c.description || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex gap-1">
                        <button type="button" onClick={() => { setEditingCatId(c.id); setCatForm({ name: c.name, description: c.description || '' }); setCatModal(true); }} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold cursor-pointer">تعديل</button>
                        <button type="button" onClick={() => removeAddonRecord('am_categories', c.id)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-bold cursor-pointer">حذف</button>
                      </div>
                    </td>
                  </tr>
                ))}
              {allAssetCats.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد بيانات</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ================================================================= */}
      {/* 7. إعدادات الأصول (/asset/settings — 2 Vertical Tabs)             */}
      {/* ================================================================= */}
      {amTab === 'settings' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-3 shadow-xs space-y-1 h-fit">
            <h1 className="px-3 py-2 font-black text-sm text-slate-900 border-b border-slate-100 mb-1">إعدادات الأصول</h1>
            {[
              { id: 'prefixes', label: 'الاختصارات', icon: Tag },
              { id: 'notifications', label: 'إشعارات', icon: Bell },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSettingsSubTab(st.id)}
                className={`w-full text-start px-3 py-2.5 rounded-xl font-extrabold flex items-center gap-2 cursor-pointer ${
                  settingsSubTab === st.id ? 'gradient-brand-rtl text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <st.icon className="w-4 h-4" />
                <span>{st.label}</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveAddonRecord('am_settings', { ...settingsDraft, id: 'am-settings-default' });
              showToast('تم تحديث إعدادات الأصول');
            }}
            className="lg:col-span-9 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-5"
          >
            {settingsSubTab === 'prefixes' ? (
              <div className="space-y-4">
                <h2 className="font-black text-base text-slate-900 border-b border-slate-100 pb-2">الاختصارات (Prefixes)</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">بادئة كود الأصل:</label>
                    <input value={settingsDraft.asset_code_prefix || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, asset_code_prefix: e.target.value })} placeholder="مثال: AST-" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">بادئة كود التخصيص:</label>
                    <input value={settingsDraft.allocation_code_prefix || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, allocation_code_prefix: e.target.value })} placeholder="ALL-" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">بادئة كود الاسترجاع:</label>
                    <input value={settingsDraft.revoke_code_prefix || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, revoke_code_prefix: e.target.value })} placeholder="REV-" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">بادئة طلب الصيانة:</label>
                    <input value={settingsDraft.asset_maintenance_prefix || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, asset_maintenance_prefix: e.target.value })} placeholder="MNT-" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <h2 className="font-black text-base text-slate-900 border-b border-slate-100 pb-2">إشعارات الصيانة</h2>

                {/* Box 1 */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="font-black text-slate-900">تنبيه ارسال الاصول للصيانة:</div>
                  <div className="text-[11px] font-mono text-blue-700 bg-white p-2 rounded-xl border border-slate-200">
                    الوسوم المتاحة: {'{asset_code}'}, {'{created_by}'}, {'{maintenance_id}'}, {'{status}'}, {'{priority}'}, {'{maintenance_note}'}
                  </div>
                  <div>
                    <label className="block font-bold mb-1">المستلمون:</label>
                    <div className="flex flex-wrap gap-1.5">
                      {employees.map((em, idx) => {
                        const list = settingsDraft.send_for_maintenence_recipients || [];
                        const active = list.includes(em);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSettingsDraft({ ...settingsDraft, send_for_maintenence_recipients: active ? list.filter((x) => x !== em) : [...list, em] })}
                            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${active ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200'}`}
                          >
                            {em}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settingsDraft.enable_asset_send_for_maintenance_email)}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, enable_asset_send_for_maintenance_email: e.target.checked })}
                    />
                    تفعيل البريد
                  </label>
                  {settingsDraft.enable_asset_send_for_maintenance_email && (
                    <div className="space-y-2 pt-2">
                      <input value={settingsDraft.send_for_maintenance_subject || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, send_for_maintenance_subject: e.target.value })} placeholder="الموضوع" className="w-full px-3 py-2 rounded-xl border bg-white" />
                      <textarea rows={3} value={settingsDraft.send_for_maintenance_body || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, send_for_maintenance_body: e.target.value })} placeholder="الرسالة" className="w-full px-3 py-2 rounded-xl border bg-white font-mono" />
                    </div>
                  )}
                </div>

                {/* Box 2 */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="font-black text-slate-900">تنبيه تعيين الصيانة لموظف:</div>
                  <div className="text-[11px] font-mono text-blue-700 bg-white p-2 rounded-xl border border-slate-200">
                    الوسوم المتاحة: {'{asset_code}'}, {'{created_by}'}, {'{maintenance_id}'}, {'{status}'}, {'{priority}'}, {'{send_for_maintenance_details}'}
                  </div>
                  <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settingsDraft.enable_asset_assigned_for_maintenance_email)}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, enable_asset_assigned_for_maintenance_email: e.target.checked })}
                    />
                    تفعيل البريد
                  </label>
                  {settingsDraft.enable_asset_assigned_for_maintenance_email && (
                    <div className="space-y-2 pt-2">
                      <input value={settingsDraft.assigned_for_maintenance_subject || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, assigned_for_maintenance_subject: e.target.value })} placeholder="الموضوع" className="w-full px-3 py-2 rounded-xl border bg-white" />
                      <textarea rows={3} value={settingsDraft.assigned_for_maintenance_body || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, assigned_for_maintenance_body: e.target.value })} placeholder="الرسالة" className="w-full px-3 py-2 rounded-xl border bg-white font-mono" />
                    </div>
                  )}
                </div>
              </div>
            )}

            <button type="submit" className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">تحديث</button>
          </form>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 1: شراء أصل جديد / تحرير الأصل (5 EXACT SECTIONS)            */}
      {/* ================================================================= */}
      {assetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[92dvh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900">{editingAssetId ? `تحرير الأصل (${assetForm.code})` : 'شراء أصل جديد'}</h3>
              <button type="button" onClick={() => setAssetModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleSaveAsset} className="space-y-4">
              {/* Section 1: بيانات الأصل */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-black text-sm text-slate-900">بيانات الأصل</div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-bold mb-1">عنوان المشروع *</label>
                    <select required value={assetForm.location} onChange={(e) => setAssetForm({ ...assetForm, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white font-bold">
                      {branchOptions.map((b, i) => <option key={i} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">اسم الأصل *</label>
                    <input required value={assetForm.name} onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">فئة الأصل</label>
                    <select value={assetForm.category} onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white font-bold">
                      <option value="">يرجى الاختيار</option>
                      {allAssetCats.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">نوع الشراء</label>
                    <select value={assetForm.purchaseType} onChange={(e) => setAssetForm({ ...assetForm, purchaseType: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white font-bold">
                      <option value="">يرجى الاختيار</option>
                      {PURCHASE_TYPES.map((pt) => <option key={pt.id} value={pt.id}>{pt.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">سنوات الاهلاك *</label>
                    <input required type="number" min="1" value={assetForm.depreciationYears} onChange={(e) => setAssetForm({ ...assetForm, depreciationYears: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white font-mono" />
                  </div>
                </div>

                <button type="button" onClick={() => setExtraOptsOpen((p) => !p)} className="text-blue-700 font-extrabold inline-flex items-center gap-1 cursor-pointer">
                  خيارات إضافية {extraOptsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                {extraOptsOpen && (
                  <div className="grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200">
                    <div>
                      <label className="block font-bold mb-1">كود الأصل <span className="text-[10px] text-slate-400">(اتركه فارغًا للإنشاء التلقائي)</span></label>
                      <input value={assetForm.code} onChange={(e) => setAssetForm({ ...assetForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">اسم الموديل / الرقم</label>
                      <input value={assetForm.model} onChange={(e) => setAssetForm({ ...assetForm, model: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white" />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">رقم سري</label>
                      <input value={assetForm.serialNo} onChange={(e) => setAssetForm({ ...assetForm, serialNo: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white font-mono" />
                    </div>
                    <label className="flex items-center gap-2 font-bold pt-5 cursor-pointer">
                      <input type="checkbox" checked={assetForm.isAllocatable} onChange={(e) => setAssetForm({ ...assetForm, isAllocatable: e.target.checked })} />
                      قابل للتخصيص؟
                    </label>
                    <div className="sm:col-span-2">
                      <label className="block font-bold mb-1">الوصف:</label>
                      <textarea rows={2} value={assetForm.description} onChange={(e) => setAssetForm({ ...assetForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white" />
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: بيانات شراء الأصل */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-black text-sm text-slate-900">بيانات شراء الأصل</div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
                  <div>
                    <label className="block font-bold mb-1">تاريخ الشراء *</label>
                    <input required type="date" value={assetForm.purchaseDate} onChange={(e) => setAssetForm({ ...assetForm, purchaseDate: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">المورد *</label>
                    <select required value={assetForm.supplierName} onChange={(e) => setAssetForm({ ...assetForm, supplierName: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-bold">
                      <option value="مورد عام">مورد عام</option>
                      {suppliers.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">سعر الوحدة *</label>
                    <input required type="number" step="0.01" value={assetForm.unitPrice} onChange={(e) => setAssetForm({ ...assetForm, unitPrice: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">الكمية *</label>
                    <input required type="number" min="1" value={assetForm.quantity} onChange={(e) => setAssetForm({ ...assetForm, quantity: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">إجمالي المجموع</label>
                    <input readOnly value={(Number(assetForm.unitPrice || 0) * Math.max(1, Number(assetForm.quantity || 1))).toFixed(2)} className="w-full px-2.5 py-2 rounded-xl border bg-slate-100 font-mono font-black text-blue-700" />
                  </div>
                </div>
              </div>

              {/* Section 3: بيانات دفع الأصل */}
              {(() => {
                const tot = Number(assetForm.unitPrice || 0) * Math.max(1, Number(assetForm.quantity || 1));
                const paid = assetForm.paidAmount === '' ? tot : Number(assetForm.paidAmount || 0);
                const due = Math.max(0, tot - paid);
                return (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex justify-between items-center">
                      <div className="font-black text-sm text-slate-900">بيانات دفع الأصل</div>
                      <div className="font-black text-rose-600 font-mono">المبلغ المستحق: {due.toFixed(2)}</div>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <div>
                        <label className="block font-bold mb-1">المبلغ المدفوع *</label>
                        <input type="number" step="0.01" placeholder={tot.toFixed(2)} value={assetForm.paidAmount} onChange={(e) => setAssetForm({ ...assetForm, paidAmount: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-mono" />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">المدفوعة على *</label>
                        <input required type="datetime-local" value={assetForm.paidOn} onChange={(e) => setAssetForm({ ...assetForm, paidOn: e.target.value })} className="w-full px-2 py-2 rounded-xl border bg-white font-mono" />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">طريقة الدفع *</label>
                        <select required value={assetForm.paymentMethod} onChange={(e) => setAssetForm({ ...assetForm, paymentMethod: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-bold">
                          {ASSET_PAYMENT_METHODS.map((pm) => <option key={pm.id} value={pm.id}>{pm.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold mb-1">حساب:</label>
                        <select value={assetForm.accountName} onChange={(e) => setAssetForm({ ...assetForm, accountName: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-bold">
                          <option value="غير ذلك">غير ذلك</option>
                          {paymentAccounts.map((acc) => <option key={acc.id} value={acc.name}>{acc.name}</option>)}
                        </select>
                      </div>
                    </div>
                    {String(assetForm.paymentMethod).startsWith('custom_pay') && (
                      <input placeholder="رقم العملية..." value={assetForm.transactionNo} onChange={(e) => setAssetForm({ ...assetForm, transactionNo: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white" />
                    )}
                    <button type="button" onClick={() => setPayNoteOpen((p) => !p)} className="text-blue-700 font-extrabold inline-flex items-center gap-1 cursor-pointer">
                      ملاحظات {payNoteOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {payNoteOpen && (
                      <textarea rows={2} placeholder="ملاحظات الدفع..." value={assetForm.paymentNote} onChange={(e) => setAssetForm({ ...assetForm, paymentNote: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white" />
                    )}
                  </div>
                );
              })()}

              {/* Section 4: اضافة ضريبة شراء الاصل */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <button type="button" onClick={() => setPurchaseTaxOpen((p) => !p)} className="font-black text-slate-900 inline-flex items-center gap-1.5 cursor-pointer">
                  اضافة ضريبة شراء الاصل {purchaseTaxOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {purchaseTaxOpen && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-200">
                    <div className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded-xl font-bold">
                      تُخصم الضريبة من صندوق الدفع فقط ولا تدخل في تكلفة الأصل أو الإهلاك.
                    </div>
                    <div className="grid sm:grid-cols-4 gap-2">
                      <div>
                        <label className="block font-bold mb-1">الضريبة المطبقة</label>
                        <select value={assetForm.purchaseTaxId} onChange={(e) => setAssetForm({ ...assetForm, purchaseTaxId: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-bold">
                          <option value="غير ذلك">غير ذلك</option>
                          <option value={`VAT ${settings?.vatRate || 14}%`}>ضريبة القيمة المضافة ({settings?.vatRate || 14}%)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold mb-1">مبلغ الضريبة</label>
                        <input type="number" step="0.01" value={assetForm.purchaseTaxAmount} onChange={(e) => setAssetForm({ ...assetForm, purchaseTaxAmount: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-mono" />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">طريقة الدفع</label>
                        <select value={assetForm.purchaseTaxMethod} onChange={(e) => setAssetForm({ ...assetForm, purchaseTaxMethod: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-bold">
                          {ASSET_PAYMENT_METHODS.map((pm) => <option key={pm.id} value={pm.id}>{pm.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold mb-1">حساب</label>
                        <select value={assetForm.purchaseTaxAccount} onChange={(e) => setAssetForm({ ...assetForm, purchaseTaxAccount: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border bg-white font-bold">
                          {paymentAccounts.map((acc) => <option key={acc.id} value={acc.name}>{acc.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 5: ضمانات الاصناف */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <button type="button" onClick={() => setWarrantiesOpen((p) => !p)} className="font-black text-slate-900 inline-flex items-center gap-1.5 cursor-pointer">
                  ضمانات الاصناف {warrantiesOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {warrantiesOpen && (
                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    {(assetForm.warranties || []).map((w, idx) => (
                      <div key={idx} className="grid sm:grid-cols-5 gap-2 items-center bg-white p-2 rounded-xl border">
                        <input type="date" value={w.startDate} onChange={(e) => { const next = [...assetForm.warranties]; next[idx].startDate = e.target.value; setAssetForm({ ...assetForm, warranties: next }); }} className="px-2 py-1.5 rounded-lg border" />
                        <input type="number" placeholder="مدة الضمان (بالاشهر)" value={w.months} onChange={(e) => { const next = [...assetForm.warranties]; next[idx].months = e.target.value; setAssetForm({ ...assetForm, warranties: next }); }} className="px-2 py-1.5 rounded-lg border" />
                        <input type="number" placeholder="تكلفة إضافية" value={w.cost} onChange={(e) => { const next = [...assetForm.warranties]; next[idx].cost = e.target.value; setAssetForm({ ...assetForm, warranties: next }); }} className="px-2 py-1.5 rounded-lg border" />
                        <input placeholder="ملاحظات إضافية" value={w.note} onChange={(e) => { const next = [...assetForm.warranties]; next[idx].note = e.target.value; setAssetForm({ ...assetForm, warranties: next }); }} className="px-2 py-1.5 rounded-lg border" />
                        <button type="button" onClick={() => setAssetForm({ ...assetForm, warranties: assetForm.warranties.filter((_, i) => i !== idx) })} className="text-rose-500 cursor-pointer"><Trash2 className="w-4 h-4 mx-auto" /></button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAssetForm({ ...assetForm, warranties: [...(assetForm.warranties || []), { startDate: todayIso, months: '12', cost: '0', note: '' }] })}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 font-extrabold cursor-pointer"
                    >
                      + أضف المزيد
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setAssetModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">{editingAssetId ? 'تحديث' : 'حفظ'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 2: توزيع الأصول / تعديل التخصيص                           */}
      {/* ================================================================= */}
      {allocModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingAllocId ? `تعديل (${allocForm.refNo})` : 'توزيع الأصول'}</h3>
              <button type="button" onClick={() => setAllocModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveAllocation} className="space-y-3">
              {!editingAllocId && (
                <div>
                  <label className="block font-bold mb-1">رقم العهدة <span className="text-[10px] text-slate-400">(اتركه فارغًا للإنشاء التلقائي)</span></label>
                  <input value={allocForm.refNo} onChange={(e) => setAllocForm({ ...allocForm, refNo: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono" />
                </div>
              )}
              <div>
                <label className="block font-bold mb-1">أصل *</label>
                <select required value={allocForm.assetId} onChange={(e) => setAllocForm({ ...allocForm, assetId: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                  <option value="">يرجى الاختيار</option>
                  {allAssets.filter((a) => a.isAllocatable && a.status !== 'مباع').map((a) => {
                    const avail = Math.max(0, Number(a.quantity || 0) - (allocatedByAssetId[a.id] || 0));
                    return <option key={a.id} value={a.id}>{a.name} ({avail})</option>;
                  })}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">تخصيص لـ *</label>
                  <select required value={allocForm.receiver} onChange={(e) => setAllocForm({ ...allocForm, receiver: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                    {employees.map((e, i) => <option key={i} value={e}>{e}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">الكمية *</label>
                  <input required type="number" min="1" value={allocForm.quantity} onChange={(e) => setAllocForm({ ...allocForm, quantity: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">من تاريخ *</label>
                  <input required type="datetime-local" value={allocForm.allocatedFrom} onChange={(e) => setAllocForm({ ...allocForm, allocatedFrom: e.target.value })} className="w-full px-2 py-2 rounded-xl border font-mono" />
                </div>
                <div>
                  <label className="block font-bold mb-1">حتى تاريخ</label>
                  <input type="datetime-local" value={allocForm.allocatedUpto} onChange={(e) => setAllocForm({ ...allocForm, allocatedUpto: e.target.value })} className="w-full px-2 py-2 rounded-xl border font-mono" />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">السبب:</label>
                <textarea rows={2} value={allocForm.reason} onChange={(e) => setAllocForm({ ...allocForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAllocModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">{editingAllocId ? 'تحديث' : 'حفظ'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 3: إبطال / استرجاع عهدة                                     */}
      {/* ================================================================= */}
      {revokeModalAlloc && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">إبطال {revokeModalAlloc.refNo}</h3>
              <button type="button" onClick={() => setRevokeModalAlloc(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const remaining = Math.max(1, Number(revokeModalAlloc.quantity || 0) - Number(revokeModalAlloc.revokedQty || 0));
                const qty = Math.min(remaining, Math.max(1, Number(revokeForm.quantity || 1)));
                const prefix = savedSettings.revoke_code_prefix || 'REV-';
                const revRef = revokeForm.refNo.trim() || `${prefix}${String(allRevocations.length + 1).padStart(4, '0')}`;
                await saveAddonRecord('am_revocations', {
                  id: `amrev-${Date.now()}`,
                  refNo: revRef,
                  allocationId: revokeModalAlloc.id,
                  allocationRef: revokeModalAlloc.refNo,
                  revokedFrom: revokeModalAlloc.receiver,
                  assetId: revokeModalAlloc.assetId,
                  assetName: revokeModalAlloc.assetName,
                  serialNo: revokeModalAlloc.serialNo,
                  quantity: qty,
                  revokedAt: revokeForm.revokedAt,
                  receivedBy: currentActorName,
                  category: revokeModalAlloc.category,
                  reason: revokeForm.reason || '',
                });
                await saveAddonRecord('am_allocations', {
                  ...revokeModalAlloc,
                  revokedQty: Number(revokeModalAlloc.revokedQty || 0) + qty,
                });
                setRevokeModalAlloc(null);
                showToast(`تم استرجاع العهدة (${revRef})`);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block font-bold mb-1">رمز الاسترجاع:</label>
                <input value={revokeForm.refNo} onChange={(e) => setRevokeForm({ ...revokeForm, refNo: e.target.value })} placeholder="اختياري — يُولّد تلقائياً" className="w-full px-3 py-2 rounded-xl border font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">الكمية *</label>
                  <input required type="number" min="1" value={revokeForm.quantity} onChange={(e) => setRevokeForm({ ...revokeForm, quantity: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono" />
                </div>
                <div>
                  <label className="block font-bold mb-1">تم استرجاعة في *</label>
                  <input required type="datetime-local" value={revokeForm.revokedAt} onChange={(e) => setRevokeForm({ ...revokeForm, revokedAt: e.target.value })} className="w-full px-2 py-2 rounded-xl border font-mono" />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">السبب:</label>
                <textarea rows={2} value={revokeForm.reason} onChange={(e) => setRevokeForm({ ...revokeForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRevokeModalAlloc(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4: ارسال الأصل للصيانة                                      */}
      {/* ================================================================= */}
      {sendMaintAsset && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[92dvh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">ارسال الأصل للصيانة</h3>
              <button type="button" onClick={() => setSendMaintAsset(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border flex items-center justify-between">
              <span className="font-black">أصل: {sendMaintAsset.name} ({sendMaintAsset.code})</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold">{computeWarrantyInfo(sendMaintAsset.warranties, todayIso).label}</span>
            </div>
            <form onSubmit={handleSaveSendMaintenance} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">الحالة:</label>
                  <select value={sendMaintForm.status} onChange={(e) => setSendMaintForm({ ...sendMaintForm, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                    {MAINTENANCE_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">أفضلية:</label>
                  <select value={sendMaintForm.priority} onChange={(e) => setSendMaintForm({ ...sendMaintForm, priority: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                    {MAINTENANCE_PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </div>
              </div>

              <button type="button" onClick={() => setMaintExtraOpen((p) => !p)} className="text-blue-700 font-extrabold inline-flex items-center gap-1 cursor-pointer">
                خيارات إضافية {maintExtraOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {maintExtraOpen && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <textarea rows={2} placeholder="ملاحظة الطلب..." value={sendMaintForm.maintenanceNote} onChange={(e) => setSendMaintForm({ ...sendMaintForm, maintenanceNote: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                  <textarea rows={2} placeholder="رد الصيانة..." value={sendMaintForm.details} onChange={(e) => setSendMaintForm({ ...sendMaintForm, details: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                </div>
              )}

              <div className="p-3 rounded-2xl bg-slate-50 border space-y-2.5">
                <div className="font-black text-slate-900">بيانات الدفع</div>
                <div className="text-[10px] text-amber-800 bg-amber-50 p-2 rounded-lg font-bold">يُسجَّل المصروف تلقائياً في جدول المصاريف تحت فئة صيانة الأصول — يمكن تعديله لاحقاً من شاشة المصاريف.</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  <select value={sendMaintForm.branch} onChange={(e) => setSendMaintForm({ ...sendMaintForm, branch: e.target.value })} className="px-3 py-2 rounded-xl border bg-white font-bold">
                    {branchOptions.map((b, i) => <option key={i} value={b}>{b}</option>)}
                  </select>
                  <input type="datetime-local" value={sendMaintForm.transactionDate} onChange={(e) => setSendMaintForm({ ...sendMaintForm, transactionDate: e.target.value })} className="px-2 py-2 rounded-xl border bg-white font-mono" />
                </div>
                <input placeholder="سبب الصرف" value={sendMaintForm.expenseReason} onChange={(e) => setSendMaintForm({ ...sendMaintForm, expenseReason: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white" />
                <div className="grid sm:grid-cols-3 gap-2">
                  <input type="number" step="0.01" placeholder="المبلغ المدفوع" value={sendMaintForm.paidAmount} onChange={(e) => setSendMaintForm({ ...sendMaintForm, paidAmount: e.target.value })} className="px-3 py-2 rounded-xl border bg-white font-mono" />
                  <select value={sendMaintForm.paymentMethod} onChange={(e) => setSendMaintForm({ ...sendMaintForm, paymentMethod: e.target.value })} className="px-3 py-2 rounded-xl border bg-white font-bold">
                    {ASSET_PAYMENT_METHODS.filter((pm) => pm.id !== 'advance').map((pm) => <option key={pm.id} value={pm.id}>{pm.label}</option>)}
                  </select>
                  <select value={sendMaintForm.accountName} onChange={(e) => setSendMaintForm({ ...sendMaintForm, accountName: e.target.value })} className="px-3 py-2 rounded-xl border bg-white font-bold">
                    {paymentAccounts.map((acc) => <option key={acc.id} value={acc.name}>{acc.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSendMaintAsset(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 5: تعديل الصيانة (الصيانة - #<code>)                         */}
      {/* ================================================================= */}
      {editMaintRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">الصيانة - #{editMaintRecord.code}</h3>
              <button type="button" onClick={() => setEditMaintRecord(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveAddonRecord('am_maintenance', { ...editMaintRecord, ...editMaintForm });
                setEditMaintRecord(null);
                showToast('تم تحديث سجل الصيانة');
              }}
              className="space-y-3"
            >
              <div>
                <label className="block font-bold mb-1">الحالة:</label>
                <select value={editMaintForm.status} onChange={(e) => setEditMaintForm({ ...editMaintForm, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                  {MAINTENANCE_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">أفضلية:</label>
                <select value={editMaintForm.priority} onChange={(e) => setEditMaintForm({ ...editMaintForm, priority: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                  {MAINTENANCE_PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">مخصص لـــ:</label>
                <select value={editMaintForm.assignedTo} onChange={(e) => setEditMaintForm({ ...editMaintForm, assignedTo: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                  <option value="">يرجى الاختيار</option>
                  {employees.map((em, i) => <option key={i} value={em}>{em}</option>)}
                </select>
              </div>
              <button type="button" onClick={() => setEditMaintExtraOpen((p) => !p)} className="text-blue-700 font-extrabold inline-flex items-center gap-1 cursor-pointer">
                خيارات إضافية {editMaintExtraOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {editMaintExtraOpen && (
                <div className="space-y-2 pt-2 border-t">
                  <textarea rows={2} placeholder="ملاحظة الطلب..." value={editMaintForm.maintenanceNote} onChange={(e) => setEditMaintForm({ ...editMaintForm, maintenanceNote: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                  <textarea rows={2} placeholder="رد الصيانة..." value={editMaintForm.details} onChange={(e) => setEditMaintForm({ ...editMaintForm, details: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditMaintRecord(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">تحديث</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 6: إضافة صرف للأصل                                          */}
      {/* ================================================================= */}
      {addPayAsset && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-black text-base flex items-center gap-1.5"><CreditCard className="w-4 h-4 text-emerald-600" /> إضافة صرف — {addPayAsset.code}</h3>
              <button type="button" onClick={() => setAddPayAsset(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border text-[11px] space-y-1">
              <div>المورد: <b>{addPayAsset.supplierName}</b> | المتبقي: <b className="text-rose-600">{formatMoney(addPayAsset.dueAmount)}</b></div>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const amt = Math.max(0.01, Number(addPayForm.amount || 0));
                const nextPaid = Math.min(Number(addPayAsset.totalAmount || 0), Number(addPayAsset.paidAmount || 0) + amt);
                const nextDue = Math.max(0, Number(addPayAsset.totalAmount || 0) - nextPaid);
                const nextStatus = nextDue <= 0 ? 'مدفوع' : 'جزئي';
                const newPay = {
                  id: `apay-${Date.now()}`,
                  refNo: `PAY-${String(Date.now()).slice(-5)}`,
                  date: addPayForm.paidOn,
                  amount: amt,
                  method: addPayForm.method,
                  accountName: addPayForm.accountName,
                  note: addPayForm.note || '',
                };
                await saveAddonRecord('am_assets', {
                  ...addPayAsset,
                  paidAmount: nextPaid,
                  dueAmount: nextDue,
                  paymentStatus: nextStatus,
                  payments: [...(addPayAsset.payments || []), newPay],
                });
                setAddPayAsset(null);
                showToast('تم تسجيل سند الصرف');
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">المبلغ المدفوع *</label>
                  <input required type="number" step="0.01" value={addPayForm.amount} onChange={(e) => setAddPayForm({ ...addPayForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono" />
                </div>
                <div>
                  <label className="block font-bold mb-1">المدفوعة على *</label>
                  <input required type="datetime-local" value={addPayForm.paidOn} onChange={(e) => setAddPayForm({ ...addPayForm, paidOn: e.target.value })} className="w-full px-2 py-2 rounded-xl border font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">طريقة الدفع *</label>
                  <select value={addPayForm.method} onChange={(e) => setAddPayForm({ ...addPayForm, method: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                    {ASSET_PAYMENT_METHODS.map((pm) => <option key={pm.id} value={pm.id}>{pm.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">حساب:</label>
                  <select value={addPayForm.accountName} onChange={(e) => setAddPayForm({ ...addPayForm, accountName: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                    {paymentAccounts.map((acc) => <option key={acc.id} value={acc.name}>{acc.name}</option>)}
                  </select>
                </div>
              </div>
              <textarea rows={2} placeholder="ملاحظات..." value={addPayForm.note} onChange={(e) => setAddPayForm({ ...addPayForm, note: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAddPayAsset(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 7: سندات الصرف للأصل                                        */}
      {/* ================================================================= */}
      {viewPayAsset && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-black text-base flex items-center gap-1.5"><Receipt className="w-4 h-4 text-blue-600" /> سندات الصرف — {viewPayAsset.name} ({viewPayAsset.code})</h3>
              <button type="button" onClick={() => setViewPayAsset(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                  <tr><th className="p-2.5 text-start">تاريخ</th><th className="p-2.5 text-start">الرقم المرجعي</th><th className="p-2.5 text-end">القيمة</th><th className="p-2.5 text-start">طريقة الدفع</th><th className="p-2.5 text-start">حساب</th><th className="p-2.5 text-start">ملاحظة</th></tr>
                </thead>
                <tbody className="divide-y">
                  {(viewPayAsset.payments || []).map((p) => (
                    <tr key={p.id}><td className="p-2.5 font-mono">{String(p.date || '').replace('T', ' ')}</td><td className="p-2.5 font-mono text-blue-700">{p.refNo}</td><td className="p-2.5 text-end font-mono font-black text-emerald-700">{formatMoney(p.amount)}</td><td className="p-2.5">{getPaymentMethodLabel(p.method)}</td><td className="p-2.5">{p.accountName}</td><td className="p-2.5">{p.note || '—'}</td></tr>
                  ))}
                  {(viewPayAsset.payments || []).length === 0 && (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-400">لا توجد دفعات مسجلة</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-slate-900 text-white font-extrabold cursor-pointer">طباعة</button>
              <button type="button" onClick={() => setViewPayAsset(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 8: بيع أصل                                                  */}
      {/* ================================================================= */}
      {sellAsset && (() => {
        const depr = computeDepreciation(sellAsset, todayIso);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[92dvh] overflow-y-auto">
              <div className="flex justify-between items-center border-b pb-2">
                <h3 className="font-black text-base flex items-center gap-1.5"><BadgeDollarSign className="w-5 h-5 text-indigo-600" /> بيع أصل</h3>
                <button type="button" onClick={() => setSellAsset(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border grid grid-cols-2 gap-2 text-[11px]">
                <div>اسم الأصل: <b>{sellAsset.name}</b></div>
                <div>كود الأصل: <b className="font-mono">{sellAsset.code}</b></div>
                <div>تاريخ الشراء: <b className="font-mono">{sellAsset.purchaseDate}</b></div>
                <div>تكلفة الأصل الأصلية: <b>{formatMoney(depr.totalCost)}</b></div>
                <div>مجمع الإهلاك حتى تاريخ البيع: <b className="text-rose-600">{formatMoney(depr.accumDepr)}</b></div>
                <div>صافي القيمة الدفترية: <b className="text-blue-700">{formatMoney(depr.currentValue)}</b></div>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const saleAmt = Math.max(0, Number(sellForm.saleAmount || 0));
                  const netAtSale = depr.currentValue;
                  const pnl = Math.round((saleAmt - netAtSale) * 100) / 100;
                  await saveAddonRecord('am_assets', {
                    ...sellAsset,
                    status: 'مباع',
                    saleDate: sellForm.saleDate,
                    saleCustomer: sellForm.customerName,
                    saleAmount: saleAmt,
                    netValueAtSale: netAtSale,
                    saleProfitLoss: pnl,
                    saleNote: sellForm.note || '',
                  });
                  setSellAsset(null);
                  showToast('تم إتمام بيع الأصل واحتساب ربح/خسارة البيع');
                }}
                className="space-y-3"
              >
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold mb-1">زبون *</label>
                    <select required value={sellForm.customerName} onChange={(e) => setSellForm({ ...sellForm, customerName: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                      <option value="عميل نقدي">عميل نقدي</option>
                      {customers.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">تاريخ البيع *</label>
                    <input required type="datetime-local" value={sellForm.saleDate} onChange={(e) => setSellForm({ ...sellForm, saleDate: e.target.value })} className="w-full px-2 py-2 rounded-xl border font-mono" />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5 items-end">
                  <div>
                    <label className="block font-bold mb-1">مبلغ البيع *</label>
                    <input required type="number" step="0.01" value={sellForm.saleAmount} onChange={(e) => setSellForm({ ...sellForm, saleAmount: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono" />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="font-bold">المبلغ المدفوع *</label>
                      <button type="button" onClick={() => setSellForm({ ...sellForm, paidAmount: sellForm.saleAmount })} className="text-[10px] text-blue-700 font-black cursor-pointer">مبلغ الدفع = مبلغ البيع</button>
                    </div>
                    <input required type="number" step="0.01" value={sellForm.paidAmount} onChange={(e) => setSellForm({ ...sellForm, paidAmount: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-mono" />
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-2">
                  <input required type="datetime-local" value={sellForm.paidOn} onChange={(e) => setSellForm({ ...sellForm, paidOn: e.target.value })} className="px-2 py-2 rounded-xl border font-mono" />
                  <select value={sellForm.method} onChange={(e) => setSellForm({ ...sellForm, method: e.target.value })} className="px-2.5 py-2 rounded-xl border font-bold">
                    {ASSET_PAYMENT_METHODS.map((pm) => <option key={pm.id} value={pm.id}>{pm.label}</option>)}
                  </select>
                  <select value={sellForm.accountName} onChange={(e) => setSellForm({ ...sellForm, accountName: e.target.value })} className="px-2.5 py-2 rounded-xl border font-bold">
                    {paymentAccounts.map((acc) => <option key={acc.id} value={acc.name}>{acc.name}</option>)}
                  </select>
                </div>
                <textarea rows={2} placeholder="ملاحظة..." value={sellForm.note} onChange={(e) => setSellForm({ ...sellForm, note: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setSellAsset(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">بيع أصل</button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* MODAL 9: إضافة / تعديل فئة الأصل                                  */}
      {/* ================================================================= */}
      {catModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-black text-base">{editingCatId ? 'تعديل' : 'إضافة'}</h3>
              <button type="button" onClick={() => setCatModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!catForm.name.trim()) return;
                await saveAddonRecord('am_categories', { id: editingCatId || `amcat-${Date.now()}`, name: catForm.name.trim(), description: catForm.description || '' });
                setCatModal(false);
                showToast('تم حفظ فئة الأصل');
              }}
              className="space-y-3"
            >
              <div>
                <label className="block font-bold mb-1">فئة الأصل *</label>
                <input required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              </div>
              <div>
                <label className="block font-bold mb-1">الوصف:</label>
                <textarea rows={3} value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCatModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
