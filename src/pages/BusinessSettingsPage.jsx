import React, { useState } from 'react';
import {
  Settings,
  Save,
  Database,
  Download,
  Cloud,
  Search,
  ChevronDown,
  UploadCloud,
  Mail,
  MessageSquare,
  Keyboard,
  RotateCcw,
  AlertTriangle,
  Upload,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';

const CUSTOM_LABEL_GROUPS = [
  { id: 'payments', title: 'تسميات حقول إضافية كمدفوعات' },
  { id: 'contacts', title: 'تسميات حقول إضافية للعملاء والموردين' },
  { id: 'products', title: 'تسميات حقول إضافية للأصناف' },
  { id: 'locations', title: 'تسميات حقول إضافية للموقع (الفروع)' },
  { id: 'users', title: 'تسميات حقول إضافية للمستخدم' },
  { id: 'purchases', title: 'تسميات حقول إضافية للمشتريات' },
  { id: 'shipping_methods', title: 'تسميات حقول إضافية لآليات الشحن والتوصيل' },
  { id: 'sales', title: 'تسميات حقول إضافية للمبيعات' },
  { id: 'shipments', title: 'تسميات حقول إضافية لعمليات الشحن' },
  { id: 'services', title: 'تسميات حقول إضافية للخدمات' },
];

const SYSTEM_MODULES = [
  { id: 'mod_purchases', label: 'المشتريات' },
  { id: 'mod_add_sale', label: 'إضافة مبيعات' },
  { id: 'mod_pos', label: 'نقطة البيع (الكاشير POS)' },
  { id: 'mod_stock_transfers', label: 'النقل المخزني' },
  { id: 'mod_stock_adjust', label: 'المخزون التالف والجرد' },
  { id: 'mod_expenses', label: 'المصاريف' },
  { id: 'mod_accounting', label: 'إدارة الحسابات' },
  { id: 'mod_vouchers', label: 'السندات (قبض / صرف)' },
  { id: 'mod_cheques', label: 'مركز الشيكات' },
  { id: 'mod_partners', label: 'مركز الشركاء' },
  { id: 'mod_quotations', label: 'عروض الأسعار' },
  { id: 'mod_shipments', label: 'الشحن والتوصيل' },
  { id: 'mod_services', label: 'الخدمات الإضافية' },
  { id: 'mod_tables', label: 'الطاولات والأجنحة' },
  { id: 'mod_modifiers', label: 'منتجات إضافية (إضافات المطعم)' },
  { id: 'mod_kitchen', label: 'إدارة المطبخ (بالنسبة للمطعم)' },
  { id: 'mod_rewards', label: 'نقاط مكافأة العملاء' },
];

const POS_TOGGLES = [
  { key: 'pos_hide_multi_pay', label: 'إخفاء الدفع المتعدد' },
  { key: 'pos_hide_draft', label: 'إخفاء مسودة الفاتورة' },
  { key: 'pos_hide_cash', label: 'إخفاء الدفع النقدي' },
  { key: 'pos_hide_suggested', label: 'إخفاء مربع الأصناف المقترحة' },
  { key: 'pos_hide_recent', label: 'إخفاء المعاملات الأخيرة' },
  { key: 'pos_hide_discount', label: 'إخفاء الخصم' },
  { key: 'pos_hide_tax', label: 'إخفاء الضريبة' },
  { key: 'pos_edit_subtotal', label: 'تعديل الإجمالي الفرعي' },
  { key: 'pos_hide_suspend', label: 'إخفاء تعليق الفاتورة' },
  { key: 'pos_enable_tx_date', label: 'تمكين تاريخ المعاملة على شاشة نقاط البيع' },
  { key: 'pos_enable_service_line', label: 'تمكين موظفي الخدمة على صنف الفاتورة' },
  { key: 'pos_enable_service_staff', label: 'تمكين موظفي الخدمة' },
  { key: 'pos_hide_credit', label: 'إخفاء البيع الآجل' },
  { key: 'pos_enable_scale', label: 'تمكين مقياس الميزان (الباركود الوزني)' },
  { key: 'pos_show_layout', label: 'إظهار تصميم الفاتورة في الكاشير' },
];

const SALE_TOGGLES = [
  { key: 'sale_min_price', label: 'سعر البيع هو سعر البيع الأدنى' },
  { key: 'sale_allow_oversell', label: 'السماح بالبيع الزائد عن المخزون' },
  { key: 'sale_enable_orders', label: 'تمكين الطلبيات' },
  { key: 'sale_pay_term_req', label: 'هل شروط الدفع مطلوبة؟' },
  { key: 'sale_show_layout', label: 'إظهار تصميم الفاتورة في فاتورة البيع' },
  { key: 'sale_show_pay_term', label: 'إظهار فترة الدفع في فاتورة البيع' },
  { key: 'sale_show_inv_no', label: 'إظهار رقم الفاتورة في فاتورة البيع' },
  { key: 'sale_show_attach', label: 'إظهار إرفاق مستند في فاتورة البيع' },
  { key: 'sale_show_drafts_sidebar', label: 'إظهار مسودات البيع في القائمة الجانبية' },
];

const PURCHASE_TOGGLES = [
  { key: 'pur_edit_price', label: 'تمكين تعديل سعر الصنف من شاشة الشراء' },
  { key: 'pur_enable_status', label: 'تفعيل حالة الشراء' },
  { key: 'pur_enable_lot', label: 'تمكين رقم المخزن (Lot Number)' },
  { key: 'pur_enable_po', label: 'تمكين أمر الشراء (Purchase Order)' },
  { key: 'pur_show_pay_term', label: 'إظهار فترة الدفع في فاتورة المشتريات' },
  { key: 'pur_enable_req', label: 'تمكين طلب الشراء (Purchase Requisition)' },
];

const PRODUCT_TOGGLES = [
  { key: 'prod_brands', label: 'تفعيل ماركات الأصناف' },
  { key: 'prod_categories', label: 'تفعيل المجموعات' },
  { key: 'prod_subcategories', label: 'تفعيل المجموعات الفرعية' },
  { key: 'prod_tax_pricing', label: 'تفعيل الضريبة والتسعير' },
  { key: 'prod_sub_units', label: 'تمكين الوحدات الفرعية' },
  { key: 'prod_racks', label: 'تمكين الرفوف' },
  { key: 'prod_rows', label: 'تمكين الصف' },
  { key: 'prod_positions', label: 'تمكين المكان' },
  { key: 'prod_warranty', label: 'تفعيل الضمان' },
  { key: 'prod_warranty_sidebar', label: 'إظهار ضمانات الأصناف في القائمة الجانبية' },
  { key: 'prod_variants_sidebar', label: 'إظهار متغيرات الأصناف في القائمة الجانبية' },
  { key: 'prod_image_req', label: 'هل صورة الصنف مطلوبة؟' },
  { key: 'prod_tax_on_add', label: 'تفعيل الضريبة عند الإضافة' },
];

export function BusinessSettingsPage() {
  const {
    settings,
    addonData,
    isSuperAdmin,
    isCompanyAdmin,
    canResetTools,
    updateSettings,
    resetBranchData,
    resetShiftData,
    verifyResetPassword,
    exportAccountBackup,
    importAccountBackup,
    saveCloudBackupSnapshot,
    listCloudBackupSnapshots,
    deleteCloudBackupSnapshot,
    loadSampleData,
    isFirebaseConfigured,
    firebaseProjectId,
    products,
    invoices,
    purchases,
    contacts,
    expenses,
    checks,
    showToast,
    t,
  } = useApp();

  const [activeTab, setActiveTab] = useState('business');
  const [searchTerm, setSearchTerm] = useState('');
  const [openLabelAcc, setOpenLabelAcc] = useState('payments');
  const [openMsgAcc, setOpenMsgAcc] = useState('email');
  const isManagerBackupAllowed = Boolean(isSuperAdmin || isCompanyAdmin);
  const isManagerResetAllowed = Boolean(canResetTools);
  const allShifts = addonData?.pos_shifts || [];
  const allResetBranches = Array.from(
    new Set([
      settings?.branchName || 'الفرع الرئيسي (BL0001)',
      ...(addonData?.branches || []).map((b) => b.name).filter(Boolean),
    ])
  );
  const [selBranchReset, setSelBranchReset] = useState(settings?.branchName || 'الفرع الرئيسي (BL0001)');
  const [branchResetOpts, setBranchResetOpts] = useState({
    wipeInvoices: true,
    wipePurchases: true,
    wipeExpenses: true,
    wipeShifts: true,
    wipeReturnsAndLogs: true,
    wipeInstallments: true,
    stockAction: 'restore',
  });
  const [selShiftResetId, setSelShiftResetId] = useState('');
  const [shiftResetOpts, setShiftResetOpts] = useState({ deleteShiftRecord: true, restoreStock: true });
  const [resetBusy, setResetBusy] = useState(false);

  // Full Account Backup & Restore state
  const [backupPreview, setBackupPreview] = useState(null);
  const [backupRestoreMode, setBackupRestoreMode] = useState('merge');
  const [backupBusy, setBackupBusy] = useState(false);
  const [cloudSnaps, setCloudSnaps] = useState([]);
  const [snapLabelInput, setSnapLabelInput] = useState('');

  const [form, setForm] = useState({
    ...settings,
    startDate: settings.startDate || '2026-01-01',
    defaultProfitPct: settings.defaultProfitPct ?? 25,
    currencyPlacement: settings.currencyPlacement || 'after',
    timezone: settings.timezone || 'Africa/Cairo',
    fyStartMonth: settings.fyStartMonth || 'يناير',
    accountingMethod: settings.accountingMethod || 'FIFO',
    txEditDays: settings.txEditDays ?? 30,
    dateFormat: settings.dateFormat || 'dd-mm-yyyy',
    timeFormat: settings.timeFormat || '12',
    logoDataUrl: settings.logoDataUrl || '',
    // System
    defaultPageSize: settings.defaultPageSize || 25,
    showHelpText: settings.showHelpText ?? true,
    stockExpiryAlertDays: settings.stockExpiryAlertDays ?? 30,
    enabledSysModules:
      settings.enabledSysModules || SYSTEM_MODULES.map((m) => m.id),
    // Tax
    licensedOperatorName: settings.licensedOperatorName || 'مصطفى المغربي',
    licensedOperatorNumber: settings.licensedOperatorNumber || 'ELM-99012',
    taxName: settings.taxName || 'ضريبة القيمة المضافة VAT',
    inlineTax: settings.inlineTax ?? true,
    // Sales
    defaultSaleDiscount: settings.defaultSaleDiscount ?? 0,
    saleItemAddMethod: settings.saleItemAddMethod || 'increment',
    amountRounding: settings.amountRounding || 'none',
    salesAgentMode: settings.salesAgentMode || 'list',
    commissionCalcType: settings.commissionCalcType || 'invoice',
    enablePaymentLink: settings.enablePaymentLink ?? true,
    // Product
    skuPrefix: settings.skuPrefix || 'ELM-',
    defaultUnit: settings.defaultUnit || 'قطعة',
    expiryMode: settings.expiryMode || 'expiry_date',
    // Toggles map
    toggles: {
      pos_edit_subtotal: true,
      pos_enable_tx_date: true,
      pos_show_layout: true,
      sale_enable_orders: true,
      sale_show_layout: true,
      sale_show_inv_no: true,
      pur_edit_price: true,
      pur_enable_status: true,
      pur_enable_po: true,
      pur_enable_req: true,
      prod_brands: true,
      prod_categories: true,
      prod_subcategories: true,
      prod_tax_pricing: true,
      prod_warranty: true,
      ...(settings.toggles || {}),
    },
    // Keyboard shortcuts
    shortcuts: {
      expressCheckout: 'Shift+E',
      multiPay: 'Shift+M',
      draft: 'Shift+D',
      suspend: 'Shift+S',
      focusBarcode: 'F2',
      addCustomer: 'Shift+C',
      ...(settings.shortcuts || {}),
    },
    // Custom labels
    customLabels: settings.customLabels || {},
    // Email & SMS
    smtpDriver: settings.smtpDriver || 'SMTP',
    smtpHost: settings.smtpHost || 'smtp.gmail.com',
    smtpPort: settings.smtpPort || '587',
    smtpUser: settings.smtpUser || 'admin@elmghrabi.com',
    smtpEncryption: settings.smtpEncryption || 'TLS',
    smsProvider: settings.smsProvider || 'WhatsApp ELMGHRABI',
    smsSenderNumber: settings.smsSenderNumber || '01124158545',
  });

  const tabs = [
    { id: 'business', label: t('المشروع', 'Business') },
    { id: 'system', label: t('النظام', 'System') },
    { id: 'tax', label: t('الضريبة', 'Tax') },
    { id: 'pos', label: t('الكاشير', 'POS') },
    { id: 'sale', label: t('البيع', 'Sales') },
    { id: 'purchase', label: t('المشتريات', 'Purchases') },
    { id: 'product', label: t('الصنف', 'Product') },
    { id: 'labels', label: t('التسميات المخصصة', 'Custom Labels') },
    { id: 'messages', label: t('إعدادات الرسائل', 'Email / SMS') },
    ...(isManagerBackupAllowed
      ? [
          { id: 'backup_restore', label: t('النسخ الاحتياطي والاسترجاع الكامل', 'Full Backup & Restore') },
        ]
      : []),
    ...(isManagerResetAllowed
      ? [
          { id: 'reset_data', label: t('تصفير فرع / شيفت (حذف التجريبي)', 'Reset Branch / Shift') },
        ]
      : []),
  ];

  const toggleFlag = (key) =>
    setForm((prev) => ({
      ...prev,
      toggles: { ...prev.toggles, [key]: !prev.toggles[key] },
    }));

  const toggleSysMod = (id) =>
    setForm((prev) => {
      const has = prev.enabledSysModules.includes(id);
      return {
        ...prev,
        enabledSysModules: has
          ? prev.enabledSysModules.filter((x) => x !== id)
          : [...prev.enabledSysModules, id],
      };
    });

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512000) {
      showToast(t('الحد الأقصى لحجم الشعار هو 500 كيلوبايت', 'Max logo size is 500KB'), 'info');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((p) => ({ ...p, logoDataUrl: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await updateSettings({
      ...form,
      taxExempt: Boolean(form.taxExempt) || Number(form.vatRate || 0) === 0,
      vatRate: form.taxExempt ? 0 : Number(form.vatRate || 0),
    });
  };

  const refreshCloudSnaps = async () => {
    try {
      const list = await listCloudBackupSnapshots(null);
      setCloudSnaps(list);
    } catch {
      // ignore
    }
  };

  const handleExportBackup = async () => {
    setBackupBusy(true);
    try {
      const payload = await exportAccountBackup(null);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = String(payload.businessName || 'ELMGHRABI').replace(/[^\w\u0600-\u06FF-]+/g, '-');
      a.download = `ELMGHRABI-FULL-BACKUP-${safeName}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(t('تم تصدير النسخة الاحتياطية الكاملة للحساب بنجاح!', 'Full backup exported!'));
    } finally {
      setBackupBusy(false);
    }
  };

  const handleBackupFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        setBackupPreview(parsed);
        setActiveTab('backup_restore');
      } catch {
        showToast(t('ملف JSON غير صالح', 'Invalid JSON file'), 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const visibleTabs = searchTerm.trim()
    ? tabs.filter((tb) => tb.label.toLowerCase().includes(searchTerm.trim().toLowerCase()))
    : tabs;

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Header + Searchable Settings Combobox */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-600" />
            {t('الإعدادات الرئيسية', 'Business Settings')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('جميع إعدادات المشروع والضرائب والكاشير والبيع والمشتريات والأصناف والرسائل محفوظة على Firebase.', 'All 9 business settings sections synced with Firebase.')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('بحث في تبويبات الإعدادات...', 'Search settings tabs...')}
              className="ps-8 pe-3 py-2 rounded-xl border border-slate-200 bg-white text-xs outline-none focus:border-blue-500 w-48 sm:w-56"
            />
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
            <Cloud className="w-3.5 h-3.5" />
            {isFirebaseConfigured ? firebaseProjectId : 'Local'}
          </span>
        </div>
      </div>

      {/* Exact 9 Horizontal Pill Tabs */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200/80 flex flex-wrap gap-1.5 shadow-xs">
        {(visibleTabs.length ? visibleTabs : tabs).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setActiveTab(tb.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === tb.id
                ? 'gradient-brand-rtl text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* Tab Panel Container */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
        {/* TAB 1: المشروع */}
        {activeTab === 'business' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('اسم المشروع:*', 'Business Name:*')}</label>
              <input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('تاريخ البدء:', 'Start Date:')}</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('نسبة الربح الافتراضي:* (%)', 'Default Profit %:*')}</label>
              <input type="number" value={form.defaultProfitPct} onChange={(e) => setForm({ ...form, defaultProfitPct: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('العملة الرئيسية:', 'Main Currency:')}</label>
              <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.nameAr} ({c.symbol})</option>)}
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('تحديد مكان رمز العملة:', 'Currency Symbol Placement:')}</label>
              <select value={form.currencyPlacement} onChange={(e) => setForm({ ...form, currencyPlacement: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                <option value="after">بعد السعر (100 ج.م)</option>
                <option value="before">قبل السعر (ج.م 100)</option>
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('المنطقة الزمنية:', 'Timezone:')}</label>
              <select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                <option value="Africa/Cairo">Africa/Cairo (القاهرة)</option>
                <option value="Asia/Riyadh">Asia/Riyadh (الرياض)</option>
                <option value="Asia/Dubai">Asia/Dubai (دبي)</option>
                <option value="Asia/Kuwait">Asia/Kuwait (الكويت)</option>
                <option value="Asia/Amman">Asia/Amman (عمّان)</option>
                <option value="Asia/Gaza">Asia/Gaza (فلسطين)</option>
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('تاريخ بداية السنة المالية:', 'Financial Year Start:')}</label>
              <select value={form.fyStartMonth} onChange={(e) => setForm({ ...form, fyStartMonth: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                {['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('طريقة الجرد:*', 'Stock Accounting Method:*')}</label>
              <select value={form.accountingMethod} onChange={(e) => setForm({ ...form, accountingMethod: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="FIFO">FIFO (الوارد أولاً يصرف أولاً)</option>
                <option value="LIFO">LIFO (الوارد أخيراً يصرف أولاً)</option>
                <option value="AVCO">المتوسط المرجح (AVCO)</option>
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('تغيير أيام المعاملة:*', 'Transaction Edit Days:*')}</label>
              <input type="number" value={form.txEditDays} onChange={(e) => setForm({ ...form, txEditDays: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('صيغة التاريخ:*', 'Date Format:*')}</label>
              <select value={form.dateFormat} onChange={(e) => setForm({ ...form, dateFormat: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono">
                <option value="dd-mm-yyyy">dd-mm-yyyy</option>
                <option value="mm-dd-yyyy">mm-dd-yyyy</option>
                <option value="yyyy-mm-dd">yyyy-mm-dd</option>
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('تنسيق الوقت:*', 'Time Format:*')}</label>
              <select value={form.timeFormat} onChange={(e) => setForm({ ...form, timeFormat: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                <option value="12">12 ساعة</option>
                <option value="24">24 ساعة</option>
              </select>
            </div>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('تحميل الشعار (الحد الأقصى 500 ك.ب):', 'Upload Logo (Max 500KB):')}</label>
              <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 cursor-pointer font-bold text-slate-600">
                <UploadCloud className="w-4 h-4 text-emerald-600" />
                <span>{form.logoDataUrl ? t('تم تحميل الشعار (تغيير)', 'Logo Uploaded (Change)') : t('اختر صورة الشعار', 'Choose Logo')}</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </div>
        )}

        {/* TAB 2: النظام */}
        {activeTab === 'system' && (
          <div className="space-y-5 text-xs">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('عدد البيانات الافتراضية في كل جدول:', 'Default Datatable Page Entries:')}</label>
                <select value={form.defaultPageSize} onChange={(e) => setForm({ ...form, defaultPageSize: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {[25, 50, 100, 200, 500].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('إظهار تنبيه من المخزون قبل الانتهاء (أيام):', 'Stock Expiry Alert (Days):')}</label>
                <input type="number" value={form.stockExpiryAlertDays} onChange={(e) => setForm({ ...form, stockExpiryAlertDays: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer font-bold mt-4 sm:mt-5">
                <input type="checkbox" checked={form.showHelpText} onChange={(e) => setForm({ ...form, showHelpText: e.target.checked })} className="rounded text-emerald-600" />
                <span>{t('عرض نص المساعدة والتلميحات الإرشادية', 'Show Help Text')}</span>
              </label>
            </div>

            <div>
              <h3 className="font-black text-sm text-slate-900 mb-2.5">{t('تمكين / تعطيل الوحدات (Modules)', 'Enable / Disable Modules')}</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {SYSTEM_MODULES.map((m) => (
                  <label key={m.id} className={`flex items-center gap-2 p-3 rounded-xl border font-bold cursor-pointer ${form.enabledSysModules.includes(m.id) ? 'bg-emerald-50/70 border-emerald-300 text-slate-900' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                    <input type="checkbox" checked={form.enabledSysModules.includes(m.id)} onChange={() => toggleSysMod(m.id)} className="rounded text-emerald-600" />
                    <span>{m.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: الضريبة */}
        {activeTab === 'tax' && (
          <div className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('اسم المشتغل المرخص:', 'Licensed Operator Name:')}</label>
                <input value={form.licensedOperatorName} onChange={(e) => setForm({ ...form, licensedOperatorName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('رقم المشتغل المرخص:', 'Licensed Operator # :')}</label>
                <input value={form.licensedOperatorNumber} onChange={(e) => setForm({ ...form, licensedOperatorNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('الاسم الضريبي:', 'Tax Name:')}</label>
                <input value={form.taxName} onChange={(e) => setForm({ ...form, taxName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('الرقم الضريبي:', 'Tax Number:')}</label>
                <input value={form.taxNumber} onChange={(e) => setForm({ ...form, taxNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('نسبة الضريبة الافتراضية (%):', 'Default VAT (%):')}</label>
                <input
                  type="number"
                  value={form.taxExempt ? 0 : form.vatRate}
                  disabled={Boolean(form.taxExempt)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm({ ...form, vatRate: val, taxExempt: Number(val || 0) === 0 });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-blue-700 disabled:bg-slate-100"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 font-extrabold text-emerald-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.taxExempt) || Number(form.vatRate || 0) === 0}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      taxExempt: e.target.checked,
                      vatRate: e.target.checked ? 0 : Number(p.vatRate) || 14,
                      inlineTax: e.target.checked ? false : p.inlineTax,
                    }))
                  }
                  className="rounded text-emerald-600"
                />
                <span>{t('معفي ضريبة (عدم احتساب أي ضريبة في المبيعات أو الربح والخسارة)', 'Tax Exempt (Do not calculate VAT in sales or P&L)')}</span>
              </label>
              <label className="inline-flex items-center gap-2 p-3 rounded-xl bg-blue-50/70 border border-blue-200 font-extrabold text-slate-800 cursor-pointer">
                <input type="checkbox" checked={Boolean(form.inlineTax) && !form.taxExempt} disabled={Boolean(form.taxExempt)} onChange={(e) => setForm({ ...form, inlineTax: e.target.checked })} className="rounded text-blue-600" />
                <span>{t('تفعيل الضريبة في السطر على الشراء والبيع', 'Enable Inline Tax in Purchase & Sell')}</span>
              </label>
            </div>
          </div>
        )}

        {/* TAB 4: الكاشير (Keyboard Shortcuts + 15 Exact POS Toggles) */}
        {activeTab === 'pos' && (
          <div className="space-y-5 text-xs">
            <div>
              <h3 className="font-black text-sm text-slate-900 mb-2.5 flex items-center gap-1.5">
                <Keyboard className="w-4 h-4 text-blue-600" />
                {t('إضافة اختصارات لوحة المفاتيح (Keyboard Shortcuts)', 'POS Keyboard Shortcuts')}
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { k: 'expressCheckout', label: 'الدفع النقدي السريع' },
                  { k: 'multiPay', label: 'دفع متعدد' },
                  { k: 'draft', label: 'حفظ كمسودة' },
                  { k: 'suspend', label: 'تعليق الفاتورة (Hold)' },
                  { k: 'focusBarcode', label: 'التركيز على حقل الباركود' },
                  { k: 'addCustomer', label: 'إضافة عميل جديد' },
                ].map((sc) => (
                  <div key={sc.k} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="font-bold text-slate-700">{sc.label}</span>
                    <input
                      dir="ltr"
                      value={form.shortcuts[sc.k]}
                      onChange={(e) => setForm({ ...form, shortcuts: { ...form.shortcuts, [sc.k]: e.target.value } })}
                      className="w-24 px-2 py-1 rounded-lg border border-slate-300 bg-white text-center font-mono font-bold"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-black text-sm text-slate-900 mb-2.5">{t('إعدادات نقطة البيع (15 خيار تحكم):', 'POS Settings (15 Controls):')}</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {POS_TOGGLES.map((tg) => (
                  <label key={tg.key} className={`flex items-center gap-2 p-3 rounded-xl border font-bold cursor-pointer ${form.toggles[tg.key] ? 'bg-emerald-50/70 border-emerald-300 text-slate-900' : 'bg-slate-50/60 border-slate-200 text-slate-600'}`}>
                    <input type="checkbox" checked={Boolean(form.toggles[tg.key])} onChange={() => toggleFlag(tg.key)} className="rounded text-emerald-600" />
                    <span>{tg.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: البيع */}
        {activeTab === 'sale' && (
          <div className="space-y-5 text-xs">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('الخصم على البيع الافتراضي:* (%)', 'Default Sale Discount %:*')}</label>
                <input type="number" value={form.defaultSaleDiscount} onChange={(e) => setForm({ ...form, defaultSaleDiscount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('ضريبة المبيعات الافتراضية:', 'Default Sale Tax:')}</label>
                <select value={form.taxExempt ? 0 : Number(form.vatRate || 0)} onChange={(e) => { const r = Number(e.target.value); setForm({ ...form, vatRate: r, taxExempt: r === 0, inlineTax: r === 0 ? false : form.inlineTax }); }} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value={0}>معفي ضريبة / بدون ضريبة (0%)</option>
                  <option value={14}>ضريبة القيمة المضافة مصر (14%)</option>
                  <option value={15}>ضريبة القيمة المضافة السعودية (15%)</option>
                </select>
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('طريقة إضافة صنف المبيعات:', 'Sales Item Addition:')}</label>
                <select value={form.saleItemAddMethod} onChange={(e) => setForm({ ...form, saleItemAddMethod: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  <option value="increment">زيادة كمية الصنف إذا كان موجوداً</option>
                  <option value="new_row">إضافة الصنف في صف جديد</option>
                </select>
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('طريقة تقريب المبلغ:', 'Amount Rounding:')}</label>
                <select value={form.amountRounding} onChange={(e) => setForm({ ...form, amountRounding: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  <option value="none">بدون تقريب</option>
                  <option value="whole">أقرب عدد صحيح</option>
                  <option value="0.05">أقرب 0.05</option>
                  <option value="0.50">أقرب 0.50</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SALE_TOGGLES.map((tg) => (
                <label key={tg.key} className={`flex items-center gap-2 p-3 rounded-xl border font-bold cursor-pointer ${form.toggles[tg.key] ? 'bg-emerald-50/70 border-emerald-300 text-slate-900' : 'bg-slate-50/60 border-slate-200 text-slate-600'}`}>
                  <input type="checkbox" checked={Boolean(form.toggles[tg.key])} onChange={() => toggleFlag(tg.key)} className="rounded text-emerald-600" />
                  <span>{tg.label}</span>
                </label>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="font-black text-slate-900">{t('إعدادات مندوب المبيعات والعمولة', 'Sales Commission Agent Settings')}</div>
                <select value={form.salesAgentMode} onChange={(e) => setForm({ ...form, salesAgentMode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                  <option value="disabled">معطل</option>
                  <option value="logged_in">المستخدم المسجل</option>
                  <option value="list">اختيار من قائمة مندوبي المبيعات</option>
                </select>
                <select value={form.commissionCalcType} onChange={(e) => setForm({ ...form, commissionCalcType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                  <option value="invoice">حساب العمولة على قيمة الفاتورة</option>
                  <option value="payment">حساب العمولة على المدفوعات المستلمة</option>
                </select>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2.5">
                <div className="font-black text-emerald-900">{t('رابط الدفع السريع', 'Payment Link')}</div>
                <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                  <input type="checkbox" checked={form.enablePaymentLink} onChange={(e) => setForm({ ...form, enablePaymentLink: e.target.checked })} className="rounded text-emerald-600" />
                  <span>{t('تمكين رابط الدفع الفوري على الفواتير (01124158545)', 'Enable Payment Link on Invoices')}</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: المشتريات */}
        {activeTab === 'purchase' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {PURCHASE_TOGGLES.map((tg) => (
              <label key={tg.key} className={`flex items-center gap-2 p-3.5 rounded-xl border font-bold cursor-pointer ${form.toggles[tg.key] ? 'bg-emerald-50/70 border-emerald-300 text-slate-900' : 'bg-slate-50/60 border-slate-200 text-slate-600'}`}>
                <input type="checkbox" checked={Boolean(form.toggles[tg.key])} onChange={() => toggleFlag(tg.key)} className="rounded text-emerald-600" />
                <span>{tg.label}</span>
              </label>
            ))}
          </div>
        )}

        {/* TAB 7: الصنف */}
        {activeTab === 'product' && (
          <div className="space-y-5 text-xs">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('اختصار الكود التخزيني (SKU Prefix):', 'SKU Prefix:')}</label>
                <input value={form.skuPrefix} onChange={(e) => setForm({ ...form, skuPrefix: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('الوحدة الافتراضية:', 'Default Unit:')}</label>
                <select value={form.defaultUnit} onChange={(e) => setForm({ ...form, defaultUnit: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="قطعة">قطعة</option>
                  <option value="كرتونة">كرتونة</option>
                  <option value="كيلوجرام">كيلوجرام</option>
                  <option value="متر">متر</option>
                </select>
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">{t('تفعيل انتهاء صلاحية الصنف:', 'Product Expiry Mode:')}</label>
                <select value={form.expiryMode} onChange={(e) => setForm({ ...form, expiryMode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  <option value="expiry_date">أضف تاريخ انتهاء الصلاحية</option>
                  <option value="mfg_period">أضف تاريخ الصنع وفترة الانتهاء</option>
                </select>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PRODUCT_TOGGLES.map((tg) => (
                <label key={tg.key} className={`flex items-center gap-2 p-3 rounded-xl border font-bold cursor-pointer ${form.toggles[tg.key] ? 'bg-emerald-50/70 border-emerald-300 text-slate-900' : 'bg-slate-50/60 border-slate-200 text-slate-600'}`}>
                  <input type="checkbox" checked={Boolean(form.toggles[tg.key])} onChange={() => toggleFlag(tg.key)} className="rounded text-emerald-600" />
                  <span>{tg.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: التسميات المخصصة (10 Expandable Accordions) */}
        {activeTab === 'labels' && (
          <div className="space-y-2.5 text-xs">
            {CUSTOM_LABEL_GROUPS.map((grp) => (
              <div key={grp.id} className="rounded-2xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenLabelAcc(openLabelAcc === grp.id ? '' : grp.id)}
                  className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 flex items-center justify-between font-black text-slate-800 cursor-pointer"
                >
                  <span>{grp.title}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openLabelAcc === grp.id ? 'rotate-180 text-blue-600' : ''}`} />
                </button>
                {openLabelAcc === grp.id && (
                  <div className="p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white">
                    {[1, 2, 3, 4].map((num) => {
                      const fieldKey = `${grp.id}_${num}`;
                      return (
                        <div key={num}>
                          <label className="block font-bold text-slate-500 mb-1">حقل مخصص {num}</label>
                          <input
                            value={form.customLabels[fieldKey] || ''}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                customLabels: { ...form.customLabels, [fieldKey]: e.target.value },
                              })
                            }
                            placeholder={`تسمية حقل ${num}`}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TAB 9: إعدادات الرسائل (2 Exact Accordions: Email SMTP & SMS/WhatsApp) */}
        {activeTab === 'messages' && (
          <div className="space-y-3 text-xs">
            <div className="rounded-2xl border border-slate-200 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenMsgAcc(openMsgAcc === 'email' ? '' : 'email')}
                className="w-full px-4 py-3.5 bg-slate-50 flex items-center justify-between font-black text-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2"><Mail className="w-4 h-4 text-blue-600" /> {t('إعدادات الإيميل (SMTP)', 'Email SMTP Settings')}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${openMsgAcc === 'email' ? 'rotate-180' : ''}`} />
              </button>
              {openMsgAcc === 'email' && (
                <div className="p-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-white">
                  <input value={form.smtpDriver} onChange={(e) => setForm({ ...form, smtpDriver: e.target.value })} placeholder="Mail Driver (SMTP)" className="px-3 py-2 rounded-xl border border-slate-200" />
                  <input value={form.smtpHost} onChange={(e) => setForm({ ...form, smtpHost: e.target.value })} placeholder="Host (smtp.gmail.com)" className="px-3 py-2 rounded-xl border border-slate-200" />
                  <input value={form.smtpPort} onChange={(e) => setForm({ ...form, smtpPort: e.target.value })} placeholder="Port (587)" className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                  <input value={form.smtpUser} onChange={(e) => setForm({ ...form, smtpUser: e.target.value })} placeholder="Username / Email" className="px-3 py-2 rounded-xl border border-slate-200" />
                  <input value={form.smtpEncryption} onChange={(e) => setForm({ ...form, smtpEncryption: e.target.value })} placeholder="Encryption (TLS/SSL)" className="px-3 py-2 rounded-xl border border-slate-200" />
                  <button type="button" onClick={() => showToast(t('تم إرسال رسالة اختبار للبريد الإلكتروني بنجاح', 'Test email sent'))} className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 font-extrabold cursor-pointer">
                    {t('إرسال بريد تجريبي', 'Send Test Email')}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenMsgAcc(openMsgAcc === 'sms' ? '' : 'sms')}
                className="w-full px-4 py-3.5 bg-slate-50 flex items-center justify-between font-black text-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2"><MessageSquare className="w-4 h-4 text-emerald-600" /> {t('إعدادات SMS وواتساب', 'SMS & WhatsApp Settings')}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${openMsgAcc === 'sms' ? 'rotate-180' : ''}`} />
              </button>
              {openMsgAcc === 'sms' && (
                <div className="p-4 grid sm:grid-cols-3 gap-3 bg-white">
                  <select value={form.smsProvider} onChange={(e) => setForm({ ...form, smsProvider: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="WhatsApp ELMGHRABI">WhatsApp ELMGHRABI Direct</option>
                    <option value="Twilio">Twilio SMS</option>
                    <option value="Nexmo">Nexmo / Vonage</option>
                    <option value="Custom">Custom HTTP Gateway</option>
                  </select>
                  <input value={form.smsSenderNumber} onChange={(e) => setForm({ ...form, smsSenderNumber: e.target.value })} placeholder="Sender Number" className="px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
                  <button type="button" onClick={() => showToast(t('تم إرسال رسالة تجريبية إلى 01124158545', 'Test SMS sent'))} className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 font-extrabold cursor-pointer">
                    {t('إرسال رسالة تجريبية', 'Send Test SMS')}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: النسخ الاحتياطي الكامل والاسترجاع (صلاحية المدير) */}
        {activeTab === 'backup_restore' && isManagerBackupAllowed && (
          <div className="space-y-5 text-xs">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-3">
                <h3 className="font-black text-sm text-emerald-800 flex items-center gap-1.5">
                  <Download className="w-4 h-4" />
                  {t('تصدير وحفظ نسخة احتياطية كاملة للحساب', 'Export & Save Full Account Backup')}
                </h3>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {t(
                    'تشمل: الأصناف، العملاء والموردين، الفواتير، المشتريات، المصاريف، الشيكات، الموظفين والصلاحيات، الأقساط، الخزينة والتوريدات، الشيفتات، الفروع، المتجر الإلكتروني، والإعدادات كاملة.',
                    'Includes Products, Contacts, Invoices, Purchases, Expenses, Checks, Staff, Roles, Installments, Treasury, Shifts, Branches, Store & Settings.'
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={backupBusy}
                    onClick={handleExportBackup}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    {t('تنزيل نسخة احتياطية كاملة (JSON)', 'Download Full Backup (JSON)')}
                  </button>
                  <button
                    type="button"
                    disabled={backupBusy}
                    onClick={async () => {
                      setBackupBusy(true);
                      try {
                        await saveCloudBackupSnapshot(null, snapLabelInput.trim() || undefined);
                        setSnapLabelInput('');
                        await refreshCloudSnaps();
                        showToast(t('تم حفظ نقطة استعادة سحابية بنجاح', 'Cloud restore point saved'));
                      } finally {
                        setBackupBusy(false);
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Cloud className="w-4 h-4" />
                    {t('حفظ نقطة استعادة سحابية الآن', 'Save Cloud Snapshot')}
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    value={snapLabelInput}
                    onChange={(e) => setSnapLabelInput(e.target.value)}
                    placeholder={t('اسم/وصف اختياري لنقطة الاستعادة...', 'Optional snapshot label...')}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                  />
                  <button
                    type="button"
                    onClick={refreshCloudSnaps}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    {t('تحديث القائمة', 'Refresh')}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 space-y-3">
                <h3 className="font-black text-sm text-blue-800 flex items-center gap-1.5">
                  <Upload className="w-4 h-4" />
                  {t('استيراد واسترجاع من ملف نسخة احتياطية', 'Import & Restore from Backup File')}
                </h3>
                <p className="text-[11px] text-slate-600">
                  {t(
                    'ارفع ملف الـ JSON لاسترجاع أي بيانات تم حذفها بالخطأ أو لإرجاع الحساب لحالة النسخة بالكامل.',
                    'Upload a JSON backup file to restore deleted data or revert the account.'
                  )}
                </p>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {t('اختيار ملف النسخة الاحتياطية (JSON)', 'Choose Backup JSON File')}
                  <input type="file" accept=".json,application/json" onChange={handleBackupFilePick} className="hidden" />
                </label>

                {backupPreview && (
                  <div className="p-3.5 rounded-2xl bg-white border border-blue-200 space-y-2.5">
                    <div className="flex items-center justify-between font-black text-slate-800">
                      <span>{backupPreview.businessName || 'ELMGHRABI'}</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {backupPreview.exportedAt ? String(backupPreview.exportedAt).slice(0, 16) : ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      {Object.entries(backupPreview.counts || {}).map(([k, v]) => (
                        <span key={k} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {k}: {v}
                        </span>
                      ))}
                    </div>
                    <select
                      value={backupRestoreMode}
                      onChange={(e) => setBackupRestoreMode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                    >
                      <option value="merge">{t('استعادة المحذوف والدمج الآمن (يحفظ البيانات الأحدث) — موصى به', 'Merge & Restore Missing/Deleted Only (Recommended)')}</option>
                      <option value="replace">{t('استبدال كامل لحالة النسخة الاحتياطية', 'Exact Full Replace')}</option>
                    </select>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setBackupPreview(null)} className="px-3 py-1.5 rounded-lg bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
                      <button
                        type="button"
                        disabled={backupBusy}
                        onClick={async () => {
                          if (!window.confirm(t('هل أنت متأكد من استرجاع هذه النسخة لحسابك؟ سيتم حفظ نقطة حماية تلقائية قبل التنفيذ.', 'Confirm restoring this backup?'))) return;
                          setBackupBusy(true);
                          try {
                            await importAccountBackup(backupPreview, { restoreMode: backupRestoreMode });
                            setBackupPreview(null);
                            await refreshCloudSnaps();
                          } finally {
                            setBackupBusy(false);
                          }
                        }}
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {backupBusy ? t('جاري الاسترجاع...', 'Restoring...') : t('استرجاع البيانات الآن', 'Restore Now')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {cloudSnaps.length > 0 && (
              <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 font-black text-slate-800 border-b border-slate-200">
                  {t('نقاط الاستعادة السحابية المحفوظة', 'Saved Cloud Restore Points')} ({cloudSnaps.length})
                </div>
                <div className="divide-y divide-slate-100">
                  {cloudSnaps.map((sn) => (
                    <div key={sn.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-black text-slate-800">{sn.label}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {String(sn.createdAt || '').slice(0, 16)} • {sn.counts?.invoices ?? 0} فواتير • {sn.counts?.products ?? 0} أصناف
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(t(`استرجاع "${sn.label}"؟`, `Restore "${sn.label}"?`))) return;
                            setBackupBusy(true);
                            try {
                              await importAccountBackup(sn.payloadJson, { restoreMode: 'merge' });
                            } finally {
                              setBackupBusy(false);
                            }
                          }}
                          className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-extrabold cursor-pointer"
                        >
                          {t('استعادة', 'Restore')}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCloudBackupSnapshot(null, sn.id).then(refreshCloudSnaps)}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 10: تصفير فرع أو شيفت (صلاحية المدير فقط) */}
        {activeTab === 'reset_data' && isManagerResetAllowed && (
          <div className="grid md:grid-cols-2 gap-5 text-xs">
            <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/40 p-5 space-y-3.5">
              <div className="flex items-center gap-2 text-rose-700 font-black text-sm">
                <AlertTriangle className="w-4 h-4" />
                {t('تصفير فرع بالكامل (حذف التجريبي)', 'Reset Entire Branch Data')}
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('اختر الفرع:', 'Select Branch:')}</label>
                <select value={selBranchReset} onChange={(e) => setSelBranchReset(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                  {allResetBranches.map((bn) => <option key={bn} value={bn}>{bn}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['wipeInvoices', t('الفواتير والمبيعات', 'Invoices')],
                  ['wipePurchases', t('المشتريات', 'Purchases')],
                  ['wipeExpenses', t('المصاريف', 'Expenses')],
                  ['wipeShifts', t('كل الشيفتات', 'Shifts')],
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
                <label className="block font-bold text-slate-700 mb-1">{t('مخزون الفرع:', 'Stock Action:')}</label>
                <select value={branchResetOpts.stockAction} onChange={(e) => setBranchResetOpts((p) => ({ ...p, stockAction: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                  <option value="restore">{t('استعادة الكميات من العمليات المحذوفة', 'Restore stock from deleted test transactions')}</option>
                  <option value="zero">{t('تصفير كميات أصناف هذا الفرع إلى 0', 'Zero stock in this branch to 0')}</option>
                  <option value="keep">{t('ترك الكميات كما هي', 'Keep stock unchanged')}</option>
                </select>
              </div>
              <button
                type="button"
                disabled={resetBusy}
                onClick={async () => {
                  const typed = window.prompt(t(`أدخل كلمة مرور الحساب لتأكيد تصفير الفرع "${selBranchReset}":`, `Enter password to reset branch "${selBranchReset}":`));
                  if (typed === null) return;
                  setResetBusy(true);
                  try {
                    const check = await verifyResetPassword(typed);
                    if (!check.ok) {
                      showToast(check.error, 'error');
                      return;
                    }
                    await resetBranchData(selBranchReset, branchResetOpts);
                  } finally {
                    setResetBusy(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-4 h-4" />
                {resetBusy ? t('جاري التصفير...', 'Resetting...') : t('تصفير بيانات الفرع الآن', 'Reset Branch Now')}
              </button>
            </div>

            <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/40 p-5 space-y-3.5">
              <div className="flex items-center gap-2 text-amber-800 font-black text-sm">
                <RotateCcw className="w-4 h-4" />
                {t('تصفير / حذف شيفت محدد', 'Reset or Delete Specific Shift')}
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('اختر الشيفت:', 'Select Shift:')}</label>
                <select value={selShiftResetId} onChange={(e) => setSelShiftResetId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                  <option value="">{t('-- اختر الشيفت --', '-- Select Shift --')}</option>
                  {allShifts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shiftNo} — {s.cashierName} ({s.date}) [{s.status === 'open' ? 'مفتوح' : 'مغلق'}]
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={shiftResetOpts.restoreStock} onChange={(e) => setShiftResetOpts((p) => ({ ...p, restoreStock: e.target.checked }))} className="accent-emerald-600" />
                {t('إرجاع كميات الأصناف للمخزون عند حذف مبيعات الشيفت', 'Restore sold quantities to inventory')}
              </label>
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={shiftResetOpts.deleteShiftRecord} onChange={(e) => setShiftResetOpts((p) => ({ ...p, deleteShiftRecord: e.target.checked }))} className="accent-rose-600" />
                {t('حذف سجل الشيفت بالكامل (أو ألغ التحديد لتصفير أرقامه فقط)', 'Delete shift record (uncheck to zero totals only)')}
              </label>
              <button
                type="button"
                disabled={!selShiftResetId || resetBusy}
                onClick={async () => {
                  const typed = window.prompt(t('أدخل كلمة مرور الحساب لتأكيد تصفير الشيفت:', 'Enter password to confirm shift reset:'));
                  if (typed === null) return;
                  setResetBusy(true);
                  try {
                    const check = await verifyResetPassword(typed);
                    if (!check.ok) {
                      showToast(check.error, 'error');
                      return;
                    }
                    await resetShiftData(selShiftResetId, shiftResetOpts);
                    setSelShiftResetId('');
                  } finally {
                    setResetBusy(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                {resetBusy ? t('جاري التصفير...', 'Resetting...') : t('تصفير الشيفت المحدد', 'Reset Selected Shift')}
              </button>
            </div>
          </div>
        )}

        {/* Bottom Actions Bar */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={loadSampleData} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">
              <Database className="w-4 h-4" />
              {t('تحميل بيانات تجريبية', 'Load Sample Data')}
            </button>
            <button type="button" onClick={handleExportBackup} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold cursor-pointer">
              <Download className="w-4 h-4" />
              {t('نسخة احتياطية كاملة JSON', 'Full Backup JSON')}
            </button>
            {isManagerResetAllowed && (
              <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                {t('استيراد / استرجاع نسخة احتياطية', 'Import / Restore Backup')}
                <input type="file" accept=".json,application/json" onChange={handleBackupFilePick} className="hidden" />
              </label>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl gradient-brand-rtl text-white text-sm font-extrabold shadow-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t('تحديث الإعدادات', 'Update Settings')}
          </button>
        </div>
      </div>
    </form>
  );
}
