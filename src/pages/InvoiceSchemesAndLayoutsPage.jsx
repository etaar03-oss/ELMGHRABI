import React, { useState, useMemo } from 'react';
import {
  FileText,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Eye,
  Printer,
  ChevronDown,
  ChevronUp,
  X,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  Search,
  Maximize2,
  Save,
  Sliders,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { BrandLogo } from '../components/BrandLogo';
import { printThermalHtml } from '../components/InvoiceReceiptModal';

export const CASH_CLOUD_DESIGNS = [
  { id: 'elmghrabi-current', label: 'شكل المغربي الحالي (الإيصال الذكي الافتراضي)' },
  { id: 'classic', label: 'كلاسيك (للطابعة العادية)' },
  { id: 'classic2', label: 'كلاسيك 2 (للطابعة العادية)' },
  { id: 'elegant', label: 'أنيق (للطابعة العادية)' },
  { id: 'detailed', label: 'مفصلة (للطابعة العادية)' },
  { id: 'columnize-taxes', label: 'عمود الضرائب (للطابعة العادية)' },
  { id: 'columnize-taxes-80', label: 'عمود الضرائب 80 ملم' },
  { id: 'slim', label: 'معتدل البنية (موصى به للطابعة الحرارية 80 مم)' },
  { id: 'slim2', label: 'معتدل البنية 2 (مقاس ورق 80 مم و 58 مم)' },
  { id: 'slim-new-80', label: 'معتدل البنية جديد ملائم 80 ملم — NEW' },
  { id: 'slim-new-58', label: 'معتدل البنية جديد 58 ملم — NEW' },
];

export const QR_FIELD_OPTIONS = [
  { id: 'business_name', label: 'اسم المشروع' },
  { id: 'business_address', label: 'عنوان موقع النشاط التجاري' },
  { id: 'tax_1', label: 'ضريبة النشاط التجاري 1' },
  { id: 'tax_2', label: 'ضريبة الأعمال 2' },
  { id: 'invoice_no', label: 'الفاتورة رقم.' },
  { id: 'invoice_date', label: 'تاريخ الفاتورة' },
  { id: 'subtotal', label: 'المجموع' },
  { id: 'total_with_tax', label: 'المبلغ الإجمالي مع الضريبة' },
  { id: 'tax_total', label: 'مجموع الضريبة' },
  { id: 'customer_name', label: 'اسم العميل' },
  { id: 'invoice_url', label: 'عرض رابط الفاتورة / كشف الحساب' },
];

export const DEFAULT_ELMGHRABI_LAYOUT = {
  id: 'layout-elmghrabi-default',
  name: 'شكل المغربي الحالي (الافتراضي)',
  design: 'elmghrabi-current',
  isDefault: true,
  usedInBranches: 'الفرع الرئيسي + كل الفروع',

  // Section 1: البيانات الأساسية (16)
  showLetterHead: false,
  showLogo: true,
  headerText: '',
  subHeadingsCount: 0,
  subHeading1: '',
  subHeading2: '',
  subHeading3: '',
  subHeading4: '',
  subHeading5: '',

  // Section 2: بيانات الفاتورة والعميل (43)
  invoiceHeading: 'فاتورة مبيعات',
  invoiceHeadingNotPaid: 'آجل / مستحقة',
  invoiceHeadingPaid: 'مدفوعة',
  proformaHeading: 'الفاتورة الأولية',
  quotationHeading: 'عرض سعر',
  salesOrderHeading: 'طلبيات',
  invoiceNoPrefix: 'الفاتورة',
  quotationNoPrefix: 'رقم العرض',
  dateLabel: 'التاريخ',
  dueDateLabel: 'تاريخ الاستحقاق',
  showDueDate: false,
  dateTimeFormat: '',
  salesPersonLabel: 'القائم بالبيع',
  printerPersonLabel: 'القائم بالطباعة',
  commissionAgentLabel: 'مندوب المبيعات',
  showBusinessName: true,
  showLocationName: true,
  showSalesPerson: true,
  showPrinterPerson: true,
  showCommissionAgent: false,

  showCustomer: true,
  showCustomerMobile: true,
  customerLabel: 'العميل',
  showClientId: false,
  clientIdLabel: 'معرف العميل',
  clientTaxLabel: 'الرقم الضريبي للعميل',
  showRewardPoint: false,
  contactCustomFieldsCount: 0,
  contactCustomFields: [false, false, false, false],
  contactCustomFieldLabels: ['حقل عميل 1', 'حقل عميل 2', 'حقل عميل 3', 'حقل عميل 4'],

  showLandmark: true,
  showCity: true,
  showState: true,
  showCountry: true,
  showZipCode: false,
  locationCustomFieldsCount: 0,
  locationCustomFields: [false, false, false, false],
  locationCustomFieldLabels: ['مسمى موقع 1', 'مسمى موقع 2', 'مسمى موقع 3', 'مسمى موقع 4'],

  showMobileNumber: true,
  showAlternateNumber: false,
  showEmail: false,
  showTax1: true,
  showTax2: false,

  // Section 3: جدول الأصناف + إعداد عدد الحقول (22)
  tableProductLabel: 'الصنف',
  tableQtyLabel: 'الكمية',
  tableUnitPriceLabel: 'السعر',
  tableSubtotalLabel: 'المجموع',
  catCodeLabel: 'HSN / رمز المجموعة',
  totalQuantityLabel: 'الكمية الإجمالية',
  itemDiscountLabel: 'الخصم',
  discountedUnitPriceLabel: 'السعر بعد الخصم',
  showUnitPriceCol: false,
  showDiscountCol: false,
  showBrand: false,
  showSku: false,
  showCatCode: false,
  showSaleDescription: false,
  showProductDescription: false,
  productCustomFieldsCount: 0,
  productCustomFields: [false, false, false, false],
  productCustomFieldLabels: ['حقل صنف 1', 'حقل صنف 2', 'حقل صنف 3', 'حقل صنف 4'],
  showImage: false,
  showWarrantyName: false,
  showWarrantyExpDate: false,
  showWarrantyDescription: false,
  showBaseUnitDetails: false,

  // Section 4: الملخص المالي (18)
  subTotalLabel: 'المجموع الفرعي',
  subtotalBeforeLineDiscount: false,
  discountLabel: 'الخصم',
  taxLabel: 'الضريبة',
  totalLabel: 'إجمالي الفاتورة',
  totalItemsLabel: 'إجمالي الأصناف',
  showTotalItems: false,
  roundOffLabel: 'تقريب إلى',
  totalDueLabel: 'المبلغ المتبقي',
  paidLabel: 'المبلغ المدفوع',
  showPayments: true,
  showBarcode: false,
  prevBalLabel: 'الرصيد المستحق الإجمالي',
  showPreviousBal: false,
  changeReturnLabel: 'الباقي - فرق الدفع',
  showTotalInWords: false,
  numToWordFormat: 'international',
  taxSummaryLabel: 'ملخص الضرائب',

  // Section 5: نهاية الفاتورة
  footerText: '',

  // Section 6: رمز الاستجابة السريعة (QR) (14)
  showQrCode: true,
  showQrCodeLabel: true,
  zatcaQr: false,
  qrCodeFields: ['business_name', 'invoice_no', 'invoice_date', 'total_with_tax', 'customer_name', 'invoice_url'],

  // Section 7: إعدادات وحدة الإصلاح (16)
  repair: {
    showRepairStatus: true,
    repairStatusLabel: 'حالة الصيانة:',
    showRepairWarranty: true,
    repairWarrantyLabel: 'ضمان الصيانة:',
    showBrand: true,
    brandLabel: 'الماركة:',
    showDevice: true,
    deviceLabel: 'الجهاز:',
    showModel: true,
    modelNoLabel: 'الموديل:',
    showSerialNo: true,
    serialNoLabel: 'الرقم التسلسلي S/N:',
    showDefects: true,
    defectsLabel: 'العطل / الملاحظات:',
    showRepairChecklist: false,
    repairChecklistLabel: 'قائمة التحقق:',
  },

  // Section 8: ملاحظة الآجل / تفاصيل مرجع البيع (3)
  cnHeading: 'بيان الآجل / المرتجع',
  cnNoLabel: 'الرقم المرجعي',
  cnAmountLabel: 'المبلغ الإجمالي',
};

export function resolveActiveInvoiceLayout(addonData, branchName = '', preferredLayoutId = '') {
  const saved = Array.isArray(addonData?.invoice_layouts) ? addonData.invoice_layouts : [];
  const mergedDefault = { ...DEFAULT_ELMGHRABI_LAYOUT };
  if (saved.length === 0) return mergedDefault;
  if (preferredLayoutId) {
    const byId = saved.find((l) => l.id === preferredLayoutId || l.name === preferredLayoutId);
    if (byId) return { ...mergedDefault, ...byId, repair: { ...mergedDefault.repair, ...(byId.repair || {}) } };
  }
  const branchMatch = (addonData?.branches || []).find((b) => b.name === branchName);
  if (branchMatch?.invoiceLayoutPos) {
    const byBranch = saved.find((l) => l.id === branchMatch.invoiceLayoutPos || l.name === branchMatch.invoiceLayoutPos);
    if (byBranch) return { ...mergedDefault, ...byBranch, repair: { ...mergedDefault.repair, ...(byBranch.repair || {}) } };
  }
  const def = saved.find((l) => l.isDefault) || saved[0];
  return { ...mergedDefault, ...def, repair: { ...mergedDefault.repair, ...(def.repair || {}) } };
}

export function InvoiceSchemesAndLayoutsPage() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    settings,
    invoices,
    user,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const [invTab, setInvTab] = useState('layouts'); // 'layouts' | 'schemes'

  // Persisted Invoice Layouts (always keeps DEFAULT_ELMGHRABI_LAYOUT as default option!)
  const layoutsList = useMemo(() => {
    const saved = Array.isArray(addonData?.invoice_layouts) ? addonData.invoice_layouts : [];
    const hasCurrent = saved.some((l) => l.id === DEFAULT_ELMGHRABI_LAYOUT.id || l.design === 'elmghrabi-current');
    if (saved.length === 0) {
      return [
        DEFAULT_ELMGHRABI_LAYOUT,
        {
          ...DEFAULT_ELMGHRABI_LAYOUT,
          id: 'layout-classic2-a4',
          name: 'كلاسيك 2 (A4 القياسي)',
          design: 'classic2',
          isDefault: false,
          showUnitPriceCol: true,
          showSku: true,
          usedInBranches: 'الفروع التجارية / المبيعات',
        },
      ];
    }
    return hasCurrent ? saved : [DEFAULT_ELMGHRABI_LAYOUT, ...saved];
  }, [addonData?.invoice_layouts]);

  // Persisted Invoice Schemes
  const schemesList = useMemo(() => {
    const saved = Array.isArray(addonData?.invoice_schemes) ? addonData.invoice_schemes : [];
    if (saved.length > 0) return saved;
    return [
      { id: 'sch-default', name: 'الافتراضي', prefix: 'ELM-', numberType: 'sequential', formatType: 'XXXX', startNumber: 1001, totalDigits: 4, isDefault: true },
      { id: 'sch-pos', name: 'نقاط البيع السريعة (POS)', prefix: 'POS-', numberType: 'sequential', formatType: '2026-XXXX', startNumber: 1, totalDigits: 4, isDefault: false },
    ];
  }, [addonData?.invoice_schemes]);

  // Layout Editor State
  const [editingLayout, setEditingLayout] = useState(null);
  const [openSections, setOpenSections] = useState({
    s1: true,
    s2: false,
    s3: true,
    s4: false,
    s5: false,
    s6: false,
    s7: false,
    s8: false,
  });
  const [previewPaper, setPreviewPaper] = useState('80mm');
  const [previewZoom, setPreviewZoom] = useState(90);
  const [showLivePreview, setShowLivePreview] = useState(true);

  // Scheme Modal State
  const [schemeSearch, setSchemeSearch] = useState('');
  const [schemeModal, setSchemeModal] = useState(false);
  const [editingSchemeId, setEditingSchemeId] = useState(null);
  const [schemeForm, setSchemeForm] = useState({
    name: '',
    formatType: '', // '' | 'XXXX' | '2026-XXXX'
    numberType: 'sequential',
    prefix: '',
    startNumber: '0',
    totalDigits: '4',
    isDefault: false,
  });

  const openCreateLayout = () => {
    setEditingLayout({
      ...DEFAULT_ELMGHRABI_LAYOUT,
      id: `lay-${Date.now()}`,
      name: '',
      design: 'classic2',
      isDefault: false,
      usedInBranches: settings.branchName || 'الفرع الرئيسي',
    });
    setOpenSections({ s1: true, s2: true, s3: true, s4: false, s5: false, s6: false, s7: false, s8: false });
  };

  const openEditLayout = (lay) => {
    setEditingLayout({
      ...DEFAULT_ELMGHRABI_LAYOUT,
      ...lay,
      repair: { ...DEFAULT_ELMGHRABI_LAYOUT.repair, ...(lay.repair || {}) },
    });
    setOpenSections({ s1: true, s2: false, s3: true, s4: false, s5: false, s6: false, s7: false, s8: false });
  };

  const persistCurrentLayout = async (goBack = false) => {
    if (!editingLayout) return;
    if (!String(editingLayout.name || '').trim()) {
      showToast(t('يرجى إدخال اسم تصميم الفاتورة', 'Please enter layout name'), 'info');
      return;
    }
    // Ensure DEFAULT_ELMGHRABI_LAYOUT is persisted if this is the first edit
    if ((addonData?.invoice_layouts || []).length === 0 && editingLayout.id !== DEFAULT_ELMGHRABI_LAYOUT.id) {
      await saveAddonRecord('invoice_layouts', DEFAULT_ELMGHRABI_LAYOUT);
    }
    if (editingLayout.isDefault) {
      for (const l of layoutsList) {
        if (l.id !== editingLayout.id && l.isDefault) {
          await saveAddonRecord('invoice_layouts', { ...l, isDefault: false });
        }
      }
    }
    await saveAddonRecord('invoice_layouts', {
      ...editingLayout,
      name: editingLayout.name.trim(),
      updatedAt: new Date().toISOString(),
    });
    showToast(t(`تم حفظ إعدادات شكل الفاتورة "${editingLayout.name}" بنجاح`, 'Invoice layout saved'));
    if (goBack) setEditingLayout(null);
  };

  const setDefaultLayout = async (target) => {
    for (const l of layoutsList) {
      await saveAddonRecord('invoice_layouts', { ...l, isDefault: l.id === target.id });
    }
    showToast(t(`تم تعيين "${target.name}" كشكل الفاتورة الافتراضي`, `Default layout set to "${target.name}"`));
  };

  const samplePreviewInvoice = useMemo(
    () =>
      invoices[0] || {
        invoiceNumber: 'ELM-2026-1001',
        date: new Date().toISOString().slice(0, 10),
        customerName: 'محمد مصطفى',
        customerPhone: '01124158545',
        cashierName: user?.displayName || 'أحمد سامي',
        printedBy: user?.displayName || 'أحمد سامي',
        paymentMethod: 'نقدي',
        subtotal: 1500,
        discount: 50,
        vatAmount: 203,
        total: 1653,
        paidAmount: 1653,
        items: [
          { name: 'صنف تجريبي 1', sku: 'SKU-101', brand: 'ELMGHRABI', qty: 2, price: 500, discount: 0 },
          { name: 'صنف تجريبي 2', sku: 'SKU-102', brand: 'ELMGHRABI', qty: 1, price: 500, discount: 50 },
        ],
      },
    [invoices, user?.displayName]
  );

  // =========================================================================
  // EDITOR VIEW (/invoice-layouts/create OR /edit)
  // =========================================================================
  if (editingLayout) {
    const toggleSec = (k) => setOpenSections((p) => ({ ...p, [k]: !p[k] }));
    const expandAll = () => setOpenSections({ s1: true, s2: true, s3: true, s4: true, s5: true, s6: true, s7: true, s8: true });
    const collapseAll = () => setOpenSections({ s1: false, s2: false, s3: false, s4: false, s5: false, s6: false, s7: false, s8: false });

    const setContactFieldsCount = (count) => {
      const n = Math.max(0, Math.min(4, Number(count || 0)));
      const next = [0, 1, 2, 3].map((i) => i < n);
      setEditingLayout((p) => ({ ...p, contactCustomFieldsCount: n, contactCustomFields: next }));
    };
    const setLocationFieldsCount = (count) => {
      const n = Math.max(0, Math.min(4, Number(count || 0)));
      const next = [0, 1, 2, 3].map((i) => i < n);
      setEditingLayout((p) => ({ ...p, locationCustomFieldsCount: n, locationCustomFields: next }));
    };
    const setProductFieldsCount = (count) => {
      const n = Math.max(0, Math.min(4, Number(count || 0)));
      const next = [0, 1, 2, 3].map((i) => i < n);
      setEditingLayout((p) => ({ ...p, productCustomFieldsCount: n, productCustomFields: next }));
    };

    const SectionCard = ({ sKey, title, countLabel, children }) => (
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() => toggleSec(sKey)}
          className="w-full px-4 py-3 bg-slate-50/80 hover:bg-slate-100/80 flex items-center justify-between text-xs font-black text-slate-900 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <span>{title}</span>
            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-mono">{countLabel}</span>
          </span>
          {openSections[sKey] ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
        </button>
        {openSections[sKey] && (
          <div className="p-4 space-y-4 text-xs border-t border-slate-100">
            {children}
            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => persistCurrentLayout(false)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {t('حفظ هذا القسم', 'Save Section')}
              </button>
            </div>
          </div>
        )}
      </div>
    );

    const activeCustomProdIndices = [0, 1, 2, 3].filter((i) => editingLayout.productCustomFields?.[i]);

    return (
      <div className="space-y-4">
        {/* Top Control Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setEditingLayout(null)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer">
              <ArrowRight className="w-3.5 h-3.5" /> {t('رجوع', 'Back')}
            </button>
            <div>
              <h1 className="text-base font-black text-slate-900">
                {t('تعديل تصميم الفاتورة وأقسام إعدادات الشكل:', 'Edit Invoice Layout:')} {editingLayout.name || t('تصميم جديد', 'New Layout')}
              </h1>
              <div className="text-[11px] text-slate-500">
                {t('التصميم الحالي يتيح لك التحكم الكامل بـ 8 أقسام وإعداد عدد الحقول مع الإبقاء على شكل المغربي الحالي.', 'Configure all 8 layout sections, custom field counts, and keep current format.')}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button type="button" onClick={() => setShowLivePreview((p) => !p)} className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 font-extrabold inline-flex items-center gap-1 cursor-pointer">
              <Eye className="w-3.5 h-3.5" /> {t('معاينة', 'Preview')}
            </button>
            <button type="button" onClick={expandAll} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer">
              {t('توسيع الكل', 'Expand All')}
            </button>
            <button type="button" onClick={collapseAll} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer">
              {t('طي الكل', 'Collapse All')}
            </button>
            <button type="button" onClick={() => persistCurrentLayout(true)} className="px-4 py-1.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer shadow-xs">
              {t('حفظ وتحديث', 'Save & Close')}
            </button>
          </div>
        </div>

        <div className={`grid gap-4 items-start ${showLivePreview ? 'lg:grid-cols-12' : ''}`}>
          {/* ACCORDION SECTIONS (Left / Main) */}
          <div className={`${showLivePreview ? 'lg:col-span-7' : ''} space-y-3`}>
            {/* Section 1: البيانات الأساسية */}
            <SectionCard sKey="s1" title="1. البيانات الأساسية" countLabel="16">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">اسم التصميم:*</label>
                  <input required value={editingLayout.name} onChange={(e) => setEditingLayout({ ...editingLayout, name: e.target.value })} placeholder="مثال: الافتراضي / كلاسيك A4" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">التصميم (قالب الفاتورة):*</label>
                  <select value={editingLayout.design} onChange={(e) => setEditingLayout({ ...editingLayout, design: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    {CASH_CLOUD_DESIGNS.map((d) => (
                      <option key={d.id} value={d.id}>{d.label}</option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 font-bold cursor-pointer">
                  <input type="checkbox" checked={Boolean(editingLayout.showLetterHead)} onChange={(e) => setEditingLayout({ ...editingLayout, showLetterHead: e.target.checked })} className="accent-blue-600" />
                  عرض رأس الصفحة (Letterhead)
                </label>
                <label className="flex items-center gap-2 font-bold cursor-pointer">
                  <input type="checkbox" checked={Boolean(editingLayout.showLogo)} onChange={(e) => setEditingLayout({ ...editingLayout, showLogo: e.target.checked })} className="accent-blue-600" />
                  عرض شعار الفاتورة
                </label>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">عنوان الصفحة:</label>
                  <input value={editingLayout.headerText} onChange={(e) => setEditingLayout({ ...editingLayout, headerText: e.target.value })} placeholder="نص يظهر أعلى الفاتورة..." className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div className="sm:col-span-2 bg-slate-50 p-3 rounded-xl border border-slate-200/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-800">إعداد عدد حقول العناوين الفرعية أعلى الفاتورة (0–5):</span>
                    <select
                      value={Number(editingLayout.subHeadingsCount || 0)}
                      onChange={(e) => setEditingLayout({ ...editingLayout, subHeadingsCount: Number(e.target.value) })}
                      className="px-2.5 py-1 rounded-lg border bg-white font-mono font-black text-blue-700"
                    >
                      {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} حقول</option>)}
                    </select>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {[1, 2, 3, 4, 5].slice(0, Number(editingLayout.subHeadingsCount || 0)).map((num) => (
                      <input
                        key={num}
                        placeholder={`العنوان الفرعي ${num}`}
                        value={editingLayout[`subHeading${num}`] || ''}
                        onChange={(e) => setEditingLayout({ ...editingLayout, [`subHeading${num}`]: e.target.value })}
                        className="px-3 py-1.5 rounded-lg border bg-white"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* Section 2: بيانات الفاتورة والعميل */}
            <SectionCard sKey="s2" title="2. بيانات الفاتورة والعميل" countLabel="43">
              <div className="grid sm:grid-cols-3 gap-2.5">
                <div><label className="block font-bold mb-1">عنوان الفاتورة:</label><input value={editingLayout.invoiceHeading} onChange={(e) => setEditingLayout({ ...editingLayout, invoiceHeading: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">عنوان غير مدفوعة:</label><input value={editingLayout.invoiceHeadingNotPaid} onChange={(e) => setEditingLayout({ ...editingLayout, invoiceHeadingNotPaid: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">عنوان مدفوعة:</label><input value={editingLayout.invoiceHeadingPaid} onChange={(e) => setEditingLayout({ ...editingLayout, invoiceHeadingPaid: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">الفاتورة الأولية:</label><input value={editingLayout.proformaHeading} onChange={(e) => setEditingLayout({ ...editingLayout, proformaHeading: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">عرض السعر:</label><input value={editingLayout.quotationHeading} onChange={(e) => setEditingLayout({ ...editingLayout, quotationHeading: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">عنوان الطلبية:</label><input value={editingLayout.salesOrderHeading} onChange={(e) => setEditingLayout({ ...editingLayout, salesOrderHeading: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">رقم الفاتورة:</label><input value={editingLayout.invoiceNoPrefix} onChange={(e) => setEditingLayout({ ...editingLayout, invoiceNoPrefix: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">علامة التاريخ:</label><input value={editingLayout.dateLabel} onChange={(e) => setEditingLayout({ ...editingLayout, dateLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">تاريخ الاستحقاق:</label><input value={editingLayout.dueDateLabel} onChange={(e) => setEditingLayout({ ...editingLayout, dueDateLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
              </div>
              <div className="flex flex-wrap gap-4 pt-1">
                {[
                  ['showBusinessName', 'عرض اسم المشروع'],
                  ['showLocationName', 'عرض اسم الفرع/المكان'],
                  ['showSalesPerson', 'إظهار القائم بالبيع'],
                  ['showPrinterPerson', 'إظهار القائم بالطباعة'],
                  ['showDueDate', 'عرض تاريخ الاستحقاق'],
                  ['showCommissionAgent', 'عرض الوكيل بالعمولة'],
                ].map(([k, lbl]) => (
                  <label key={k} className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                    <input type="checkbox" checked={Boolean(editingLayout[k])} onChange={(e) => setEditingLayout({ ...editingLayout, [k]: e.target.checked })} className="accent-blue-600" />
                    {lbl}
                  </label>
                ))}
              </div>

              {/* Customer & Contact Custom Fields Count */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-slate-800">الحقول الخاصة بتفاصيل العميل وعدد الحقول المخصصة (0–4):</span>
                  <select
                    value={Number(editingLayout.contactCustomFieldsCount || 0)}
                    onChange={(e) => setContactFieldsCount(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border bg-white font-mono font-black text-blue-700"
                  >
                    {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} حقول عميل</option>)}
                  </select>
                </div>
                <div className="flex flex-wrap gap-4">
                  {[
                    ['showCustomer', 'عرض معلومات الزبون'],
                    ['showCustomerMobile', 'عرض رقم جوال الزبون'],
                    ['showClientId', 'عرض معرف العميل'],
                    ['showRewardPoint', 'إظهار نقطة المكافأة'],
                  ].map(([k, lbl]) => (
                    <label key={k} className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input type="checkbox" checked={Boolean(editingLayout[k])} onChange={(e) => setEditingLayout({ ...editingLayout, [k]: e.target.checked })} className="accent-blue-600" />
                      {lbl}
                    </label>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  <div><label className="block font-bold mb-1">تسمية الزبون:</label><input value={editingLayout.customerLabel} onChange={(e) => setEditingLayout({ ...editingLayout, customerLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border bg-white" /></div>
                  <div><label className="block font-bold mb-1">تسمية الضريبي للعميل:</label><input value={editingLayout.clientTaxLabel} onChange={(e) => setEditingLayout({ ...editingLayout, clientTaxLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border bg-white" /></div>
                </div>
                {Number(editingLayout.contactCustomFieldsCount || 0) > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {[0, 1, 2, 3].slice(0, Number(editingLayout.contactCustomFieldsCount || 0)).map((idx) => (
                      <input
                        key={idx}
                        value={editingLayout.contactCustomFieldLabels?.[idx] || ''}
                        onChange={(e) => {
                          const next = [...(editingLayout.contactCustomFieldLabels || [])];
                          next[idx] = e.target.value;
                          setEditingLayout({ ...editingLayout, contactCustomFieldLabels: next });
                        }}
                        placeholder={`مسمى حقل عميل ${idx + 1}`}
                        className="px-2.5 py-1 rounded-lg border bg-white"
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Address + Location Fields Count + Contact & Tax */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-slate-800">حقول العنوان والاتصال والضرائب + عدد حقول الموقع (0–4):</span>
                  <select
                    value={Number(editingLayout.locationCustomFieldsCount || 0)}
                    onChange={(e) => setLocationFieldsCount(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border bg-white font-mono font-black text-emerald-700"
                  >
                    {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} حقول موقع</option>)}
                  </select>
                </div>
                <div className="flex flex-wrap gap-3.5">
                  {[
                    ['showLandmark', 'العنوان'],
                    ['showCity', 'الحي'],
                    ['showState', 'المدينة'],
                    ['showCountry', 'الدولة'],
                    ['showZipCode', 'الرمز البريدي'],
                    ['showMobileNumber', 'رقم الموبايل'],
                    ['showAlternateNumber', 'رقم آخر'],
                    ['showEmail', 'البريد الإلكتروني'],
                    ['showTax1', 'تفاصيل الضريبة 1'],
                    ['showTax2', 'تفاصيل الضريبة 2'],
                  ].map(([k, lbl]) => (
                    <label key={k} className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input type="checkbox" checked={Boolean(editingLayout[k])} onChange={(e) => setEditingLayout({ ...editingLayout, [k]: e.target.checked })} className="accent-emerald-600" />
                      {lbl}
                    </label>
                  ))}
                </div>
                {Number(editingLayout.locationCustomFieldsCount || 0) > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {[0, 1, 2, 3].slice(0, Number(editingLayout.locationCustomFieldsCount || 0)).map((idx) => (
                      <input
                        key={idx}
                        value={editingLayout.locationCustomFieldLabels?.[idx] || ''}
                        onChange={(e) => {
                          const next = [...(editingLayout.locationCustomFieldLabels || [])];
                          next[idx] = e.target.value;
                          setEditingLayout({ ...editingLayout, locationCustomFieldLabels: next });
                        }}
                        placeholder={`مسمى موقع ${idx + 1}`}
                        className="px-2.5 py-1 rounded-lg border bg-white"
                      />
                    ))}
                  </div>
                )}
              </div>
            </SectionCard>

            {/* Section 3: جدول الأصناف + إعداد عدد الحقول */}
            <SectionCard sKey="s3" title="3. جدول الأصناف وإعداد عدد الحقول" countLabel="22">
              <div className="grid sm:grid-cols-4 gap-2.5">
                <div><label className="block font-bold mb-1">علامة الصنف:</label><input value={editingLayout.tableProductLabel} onChange={(e) => setEditingLayout({ ...editingLayout, tableProductLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">علامة الكمية:</label><input value={editingLayout.tableQtyLabel} onChange={(e) => setEditingLayout({ ...editingLayout, tableQtyLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">سعر الوحدة:</label><input value={editingLayout.tableUnitPriceLabel} onChange={(e) => setEditingLayout({ ...editingLayout, tableUnitPriceLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">المجموع الفرعي:</label><input value={editingLayout.tableSubtotalLabel} onChange={(e) => setEditingLayout({ ...editingLayout, tableSubtotalLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">HSN / الفئة:</label><input value={editingLayout.catCodeLabel} onChange={(e) => setEditingLayout({ ...editingLayout, catCodeLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">الكمية الإجمالية:</label><input value={editingLayout.totalQuantityLabel} onChange={(e) => setEditingLayout({ ...editingLayout, totalQuantityLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">خصم الصنف:</label><input value={editingLayout.itemDiscountLabel} onChange={(e) => setEditingLayout({ ...editingLayout, itemDiscountLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">السعر بعد الخصم:</label><input value={editingLayout.discountedUnitPriceLabel} onChange={(e) => setEditingLayout({ ...editingLayout, discountedUnitPriceLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
              </div>

              {/* Explicit Field Count Selector for Item Custom Fields & Columns */}
              <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-blue-900 inline-flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-blue-600" />
                    إعداد عدد الحقول في جدول الأصناف (الحقول المخصصة 0–4):
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setProductFieldsCount(n)}
                        className={`px-2.5 py-1 rounded-lg font-mono font-black cursor-pointer ${
                          Number(editingLayout.productCustomFieldsCount || 0) === n
                            ? 'bg-blue-600 text-white'
                            : 'bg-white border border-blue-200 text-blue-700'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                {Number(editingLayout.productCustomFieldsCount || 0) > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[0, 1, 2, 3].slice(0, Number(editingLayout.productCustomFieldsCount || 0)).map((idx) => (
                      <div key={idx} className="space-y-1">
                        <label className="block text-[10px] font-bold text-blue-800">عنوان حقل مخصص {idx + 1}:</label>
                        <input
                          value={editingLayout.productCustomFieldLabels?.[idx] || ''}
                          onChange={(e) => {
                            const next = [...(editingLayout.productCustomFieldLabels || [])];
                            next[idx] = e.target.value;
                            setEditingLayout({ ...editingLayout, productCustomFieldLabels: next });
                          }}
                          className="w-full px-2.5 py-1 rounded-lg border bg-white font-bold"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3.5 pt-1">
                {[
                  ['showUnitPriceCol', 'عرض عمود سعر الوحدة'],
                  ['showDiscountCol', 'عرض عمود الخصم'],
                  ['showBrand', 'إظهار العلامة التجارية'],
                  ['showSku', 'عرض SKU'],
                  ['showCatCode', 'إظهار رمز المجموعة'],
                  ['showSaleDescription', 'عرض وصف البيع (IMEI / السيريال)'],
                  ['showProductDescription', 'عرض وصف الصنف'],
                  ['showImage', 'عرض صورة الصنف'],
                  ['showWarrantyName', 'عرض اسم الضمان'],
                  ['showWarrantyExpDate', 'عرض تاريخ انتهاء الضمان'],
                  ['showWarrantyDescription', 'إظهار وصف الضمان'],
                  ['showBaseUnitDetails', 'عرض تفاصيل الوحدة الأساسية'],
                ].map(([k, lbl]) => (
                  <label key={k} className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                    <input type="checkbox" checked={Boolean(editingLayout[k])} onChange={(e) => setEditingLayout({ ...editingLayout, [k]: e.target.checked })} className="accent-blue-600" />
                    {lbl}
                  </label>
                ))}
              </div>
            </SectionCard>

            {/* Section 4: الملخص المالي */}
            <SectionCard sKey="s4" title="4. الملخص المالي" countLabel="18">
              <div className="grid sm:grid-cols-3 gap-2.5">
                <div><label className="block font-bold mb-1">المجموع الفرعي:</label><input value={editingLayout.subTotalLabel} onChange={(e) => setEditingLayout({ ...editingLayout, subTotalLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">تسمية الخصم:</label><input value={editingLayout.discountLabel} onChange={(e) => setEditingLayout({ ...editingLayout, discountLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">تسمية الضريبة:</label><input value={editingLayout.taxLabel} onChange={(e) => setEditingLayout({ ...editingLayout, taxLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">تسمية المجموع:</label><input value={editingLayout.totalLabel} onChange={(e) => setEditingLayout({ ...editingLayout, totalLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">إجمالي الأصناف:</label><input value={editingLayout.totalItemsLabel} onChange={(e) => setEditingLayout({ ...editingLayout, totalItemsLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">المبلغ المدفوع:</label><input value={editingLayout.paidLabel} onChange={(e) => setEditingLayout({ ...editingLayout, paidLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">المبلغ المستحق:</label><input value={editingLayout.totalDueLabel} onChange={(e) => setEditingLayout({ ...editingLayout, totalDueLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">الباقي - فرق الدفع:</label><input value={editingLayout.changeReturnLabel} onChange={(e) => setEditingLayout({ ...editingLayout, changeReturnLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div>
                  <label className="block font-bold mb-1">تركيب الكلمة (تفقيط):</label>
                  <select value={editingLayout.numToWordFormat} onChange={(e) => setEditingLayout({ ...editingLayout, numToWordFormat: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border font-bold">
                    <option value="international">الدولية</option>
                    <option value="indian">هندي</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-1">
                {[
                  ['showPayments', 'عرض معلومات الدفع'],
                  ['showTotalItems', 'عرض إجمالي الأصناف'],
                  ['subtotalBeforeLineDiscount', 'عرض المجموع قبل خصم الأصناف'],
                  ['showBarcode', 'عرض الباركود'],
                  ['showPreviousBal', 'إظهار إجمالي الرصيد المستحق (كل المبيعات)'],
                  ['showTotalInWords', 'إظهار الإجمالي بالكلمات'],
                ].map(([k, lbl]) => (
                  <label key={k} className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                    <input type="checkbox" checked={Boolean(editingLayout[k])} onChange={(e) => setEditingLayout({ ...editingLayout, [k]: e.target.checked })} className="accent-blue-600" />
                    {lbl}
                  </label>
                ))}
              </div>
            </SectionCard>

            {/* Section 5: نهاية الفاتورة */}
            <SectionCard sKey="s5" title="5. نهاية الفاتورة" countLabel="3">
              <div>
                <label className="block font-bold mb-1">نص نهاية الفاتورة (Footer):</label>
                <textarea rows={2} value={editingLayout.footerText} onChange={(e) => setEditingLayout({ ...editingLayout, footerText: e.target.value })} placeholder="شكراً لتعاملكم مع المغربي كلاود..." className="w-full px-3 py-2 rounded-xl border" />
              </div>
              <label className="inline-flex items-center gap-2 font-black text-emerald-700 cursor-pointer">
                <input type="checkbox" checked={Boolean(editingLayout.isDefault)} onChange={(e) => setEditingLayout({ ...editingLayout, isDefault: e.target.checked })} className="accent-emerald-600" />
                تعيين هذا الشكل كافتراضي للتطبيق
              </label>
            </SectionCard>

            {/* Section 6: رمز الاستجابة السريعة (QR) */}
            <SectionCard sKey="s6" title="6. رمز الاستجابة السريعة (QR)" countLabel="14">
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input type="checkbox" checked={Boolean(editingLayout.showQrCode)} onChange={(e) => setEditingLayout({ ...editingLayout, showQrCode: e.target.checked })} className="accent-blue-600" /> إظهار رمز الاستجابة السريعة</label>
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input type="checkbox" checked={Boolean(editingLayout.showQrCodeLabel)} onChange={(e) => setEditingLayout({ ...editingLayout, showQrCodeLabel: e.target.checked })} className="accent-blue-600" /> عرض التصنيفات أسفل الـ QR</label>
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input type="checkbox" checked={Boolean(editingLayout.zatcaQr)} onChange={(e) => setEditingLayout({ ...editingLayout, zatcaQr: e.target.checked })} className="accent-emerald-600" /> رمز الاستجابة السريعة ZATCA (Fatoora)</label>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 space-y-2">
                <div className="font-extrabold text-slate-700">الحقول المطلوب إظهارها داخل رمز QR ({(editingLayout.qrCodeFields || []).length} حقول):</div>
                <div className="flex flex-wrap gap-3">
                  {QR_FIELD_OPTIONS.map((qf) => {
                    const checked = (editingLayout.qrCodeFields || []).includes(qf.id);
                    return (
                      <label key={qf.id} className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditingLayout((p) => {
                              const curr = p.qrCodeFields || [];
                              return {
                                ...p,
                                qrCodeFields: checked ? curr.filter((x) => x !== qf.id) : [...curr, qf.id],
                              };
                            })
                          }
                          className="accent-indigo-600"
                        />
                        {qf.label}
                      </label>
                    );
                  })}
                </div>
              </div>
            </SectionCard>

            {/* Section 7: إعدادات وحدة إصلاح */}
            <SectionCard sKey="s7" title="7. إعدادات وحدة الإصلاح والصيانة" countLabel="16">
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  ['showRepairStatus', 'repairStatusLabel', 'حالة الإصلاح'],
                  ['showRepairWarranty', 'repairWarrantyLabel', 'ضمان الإصلاح'],
                  ['showBrand', 'brandLabel', 'الماركة التجارية'],
                  ['showDevice', 'deviceLabel', 'الجهاز'],
                  ['showModel', 'modelNoLabel', 'الموديل'],
                  ['showSerialNo', 'serialNoLabel', 'الرقم التسلسلي S/N'],
                  ['showDefects', 'defectsLabel', 'العيوب / الأعطال'],
                  ['showRepairChecklist', 'repairChecklistLabel', 'قائمة التحقق من الإصلاح'],
                ].map(([chkKey, lblKey, title]) => (
                  <div key={chkKey} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingLayout.repair?.[chkKey])}
                        onChange={(e) =>
                          setEditingLayout({
                            ...editingLayout,
                            repair: { ...(editingLayout.repair || {}), [chkKey]: e.target.checked },
                          })
                        }
                        className="accent-blue-600"
                      />
                      إظهار {title}
                    </label>
                    <input
                      value={editingLayout.repair?.[lblKey] || ''}
                      onChange={(e) =>
                        setEditingLayout({
                          ...editingLayout,
                          repair: { ...(editingLayout.repair || {}), [lblKey]: e.target.value },
                        })
                      }
                      placeholder={`تسمية ${title}`}
                      className="w-full px-2.5 py-1 rounded-lg border bg-white"
                    />
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Section 8: ملاحظة الأجل / تفاصيل مرجع البيع */}
            <SectionCard sKey="s8" title="8. ملاحظة الآجل / تفاصيل مرجع البيع" countLabel="3">
              <div className="grid sm:grid-cols-3 gap-2.5">
                <div><label className="block font-bold mb-1">عنوان:</label><input value={editingLayout.cnHeading} onChange={(e) => setEditingLayout({ ...editingLayout, cnHeading: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">الرقم المرجعي:</label><input value={editingLayout.cnNoLabel} onChange={(e) => setEditingLayout({ ...editingLayout, cnNoLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
                <div><label className="block font-bold mb-1">المبلغ الإجمالي:</label><input value={editingLayout.cnAmountLabel} onChange={(e) => setEditingLayout({ ...editingLayout, cnAmountLabel: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border" /></div>
              </div>
            </SectionCard>
          </div>

          {/* LIVE SPLIT PREVIEW PANEL */}
          {showLivePreview && (
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3 sticky top-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 text-xs">
                <div className="font-black text-slate-900">معاينة الفاتورة · جاهز</div>
                <div className="flex items-center gap-1">
                  {['A4', '80mm', '58mm'].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setPreviewPaper(sz)}
                      className={`px-2 py-1 rounded-lg font-extrabold cursor-pointer ${previewPaper === sz ? 'gradient-brand-rtl text-white' : 'bg-slate-100 text-slate-600'}`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="inline-flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-lg">
                  <button type="button" onClick={() => setPreviewZoom((z) => Math.max(60, z - 10))} className="cursor-pointer"><ZoomOut className="w-3.5 h-3.5" /></button>
                  <span className="font-mono font-bold px-1">{previewZoom}%</span>
                  <button type="button" onClick={() => setPreviewZoom((z) => Math.min(110, z + 10))} className="cursor-pointer"><ZoomIn className="w-3.5 h-3.5" /></button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    printThermalHtml({
                      invoice: samplePreviewInvoice,
                      settings,
                      paperWidth: previewPaper,
                      formatMoney,
                      layoutConfig: editingLayout,
                    })
                  }
                  className="px-3 py-1 rounded-lg bg-slate-900 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> طباعة تجريبية
                </button>
              </div>

              <div className="bg-slate-100 rounded-2xl p-3 overflow-x-auto flex justify-center">
                <div
                  style={{ zoom: `${previewZoom}%` }}
                  className={`bg-white text-slate-900 p-4 rounded-xl border border-slate-200 shadow-xs space-y-2.5 ${
                    previewPaper === '58mm' ? 'w-[225px] text-[10px]' : previewPaper === '80mm' ? 'w-[300px] text-[11px]' : 'w-full text-xs'
                  }`}
                >
                  <div className="text-center border-b border-dashed border-slate-300 pb-2 space-y-0.5">
                    {editingLayout.showLogo && <div className="flex justify-center"><BrandLogo size={26} titleText="تم التطوير @ ELMGHRABI" /></div>}
                    {editingLayout.showBusinessName && <div className="font-black">{settings.businessName}</div>}
                    {editingLayout.headerText && <div className="font-bold text-blue-700">{editingLayout.headerText}</div>}
                    {[1, 2, 3, 4, 5].slice(0, Number(editingLayout.subHeadingsCount || 0)).map((num) =>
                      editingLayout[`subHeading${num}`] ? <div key={num} className="text-[10px] text-slate-500">{editingLayout[`subHeading${num}`]}</div> : null
                    )}
                    {editingLayout.showLocationName && <div className="text-[10px] text-slate-500">{settings.branchName || 'الفرع الرئيسي'}</div>}
                    {editingLayout.showLandmark && <div className="text-[10px] text-slate-500">{settings.address}</div>}
                    {editingLayout.showMobileNumber && settings.phone && <div className="text-[10px] font-mono">{settings.phone}</div>}
                    {editingLayout.showTax1 && settings.taxNumber && <div className="text-[10px]">الرقم الضريبي: {settings.taxNumber}</div>}
                  </div>

                  <div className="text-center font-black text-blue-700 text-xs">{editingLayout.invoiceHeading || 'فاتورة'}</div>

                  <div className="space-y-0.5 text-[10.5px]">
                    <div className="flex justify-between"><span>{editingLayout.invoiceNoPrefix || 'رقم الفاتورة'}:</span><b className="font-mono">{samplePreviewInvoice.invoiceNumber}</b></div>
                    <div className="flex justify-between"><span>{editingLayout.dateLabel || 'التاريخ'}:</span><span className="font-mono">{samplePreviewInvoice.date}</span></div>
                    {editingLayout.showCustomer && <div className="flex justify-between"><span>{editingLayout.customerLabel || 'العميل'}:</span><b>{samplePreviewInvoice.customerName}</b></div>}
                    {editingLayout.showSalesPerson && <div className="flex justify-between"><span>{editingLayout.salesPersonLabel || 'القائم بالبيع'}:</span><b>{samplePreviewInvoice.cashierName}</b></div>}
                    {editingLayout.showPrinterPerson && <div className="flex justify-between"><span>{editingLayout.printerPersonLabel || 'القائم بالطباعة'}:</span><b>{samplePreviewInvoice.printedBy}</b></div>}
                  </div>

                  <table className="w-full text-[10.5px] border-t border-dashed border-slate-300">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1 text-start">{editingLayout.tableProductLabel || 'الصنف'}</th>
                        <th className="py-1 text-center">{editingLayout.tableQtyLabel || 'ك'}</th>
                        {editingLayout.showUnitPriceCol && <th className="py-1 text-center">{editingLayout.tableUnitPriceLabel || 'السعر'}</th>}
                        {activeCustomProdIndices.map((idx) => (
                          <th key={idx} className="py-1 text-center">{editingLayout.productCustomFieldLabels?.[idx] || `حقل ${idx + 1}`}</th>
                        ))}
                        <th className="py-1 text-end">{editingLayout.tableSubtotalLabel || 'المجموع'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(samplePreviewInvoice.items || []).map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-1 font-bold">
                            {it.name}
                            {editingLayout.showSku && it.sku && <span className="block text-[9px] text-slate-400 font-mono">{it.sku}</span>}
                          </td>
                          <td className="py-1 text-center">{it.qty}</td>
                          {editingLayout.showUnitPriceCol && <td className="py-1 text-center">{formatMoney(it.price)}</td>}
                          {activeCustomProdIndices.map((fi) => <td key={fi} className="py-1 text-center text-slate-400">—</td>)}
                          <td className="py-1 text-end font-bold">{formatMoney(it.qty * it.price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="border-t border-dashed border-slate-300 pt-1.5 space-y-0.5 text-[10.5px]">
                    <div className="flex justify-between"><span>{editingLayout.subTotalLabel || 'المجموع الفرعي'}:</span><span>{formatMoney(samplePreviewInvoice.subtotal)}</span></div>
                    <div className="flex justify-between"><span>{editingLayout.taxLabel || 'الضريبة'}:</span><span>{formatMoney(samplePreviewInvoice.vatAmount)}</span></div>
                    <div className="flex justify-between font-black text-xs border-t pt-1"><span>{editingLayout.totalLabel || 'الإجمالي'}:</span><span className="text-blue-700">{formatMoney(samplePreviewInvoice.total)}</span></div>
                    {editingLayout.showPayments && (
                      <div className="flex justify-between font-bold text-emerald-700"><span>{editingLayout.paidLabel || 'المدفوع'}:</span><span>{formatMoney(samplePreviewInvoice.paidAmount)}</span></div>
                    )}
                  </div>

                  {editingLayout.showQrCode && (
                    <div className="pt-2 border-t border-dashed border-slate-300 flex flex-col items-center gap-1">
                      <QrCodeSvg value={`ELMGHRABI:${samplePreviewInvoice.invoiceNumber}`} size={previewPaper === '58mm' ? 72 : 88} />
                      {editingLayout.showQrCodeLabel && <span className="text-[9px] font-bold text-blue-700">امسح الباركود لفتح كشف الحساب</span>}
                    </div>
                  )}
                  <div className="text-center text-[9.5px] font-bold text-slate-500">{editingLayout.footerText || settings.invoiceFooter}</div>
                </div>
              </div>
              <div className="text-[10px] text-slate-400 text-center">المعاينة مؤقتة ولا تحفظ أي إعدادات. الحفظ فقط من زر التحديث.</div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN PAGE (/invoice-schemes — 2 Tabs: أشكال الفواتير & تسلسل الفواتير)
  // =========================================================================
  const filteredSchemes = schemesList.filter(
    (s) =>
      !schemeSearch.trim() ||
      String(s.name || '').toLowerCase().includes(schemeSearch.toLowerCase()) ||
      String(s.prefix || '').toLowerCase().includes(schemeSearch.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            {t('شكل الفاتورة — إدارة الفواتير والتصميم', 'Invoice Layouts & Schemes')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('تخصيص أشكال الفواتير، إعداد عدد الحقول المخصصة، والاحتفاظ بشكل الفاتورة الحالي ضمن الإعدادات.', 'Customize invoice layouts, field counts, numbering schemes, while preserving current design.')}
          </p>
        </div>
        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200">
          <button onClick={() => setInvTab('layouts')} className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${invTab === 'layouts' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}>
            {t('اشكال الفواتير', 'Invoice Layouts')}
          </button>
          <button onClick={() => setInvTab('schemes')} className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${invTab === 'schemes' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}>
            {t('تسلسل الفواتير', 'Invoice Schemes')}
          </button>
        </div>
      </div>

      {/* TAB 1: أشكال الفواتير */}
      {invTab === 'layouts' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
            <h2 className="font-black text-sm text-slate-900">{t('جميع نماذج الفواتير', 'All Invoice Layouts')} ({layoutsList.length})</h2>
            <button
              type="button"
              onClick={openCreateLayout}
              className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              {t('أضف تصميم فاتورة جديد', 'Add New Invoice Layout')}
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {layoutsList.map((lay) => {
              const designObj = CASH_CLOUD_DESIGNS.find((d) => d.id === lay.design);
              return (
                <div key={lay.id} className={`bg-white rounded-2xl p-5 border shadow-xs space-y-3 flex flex-col justify-between ${lay.isDefault ? 'border-emerald-400 ring-2 ring-emerald-500/15' : 'border-slate-200/80'}`}>
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-black text-sm text-slate-900">{lay.name}</div>
                      {lay.isDefault && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black shrink-0">
                          {t('افتراضي', 'Default')}
                        </span>
                      )}
                    </div>
                    <div className="inline-block px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-extrabold">
                      {designObj?.label || lay.design}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      حقول الصنف المخصصة: <b>{lay.productCustomFieldsCount || 0}</b> • حقول العميل: <b>{lay.contactCustomFieldsCount || 0}</b> • QR: <b>{lay.showQrCode !== false ? 'مفعل' : 'مخفي'}</b>
                    </div>
                    <div className="text-[11px] font-bold text-slate-600">
                      {t('المستخدمة في فروع:', 'Used in branches:')} <span className="text-emerald-700">{lay.usedInBranches || settings.branchName || 'الفرع الرئيسي'}</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => openEditLayout(lay)}
                      className="flex-1 py-1.5 px-2.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> {t('تعديل الشكل', 'Edit Layout')}
                    </button>
                    {!lay.isDefault && (
                      <button
                        type="button"
                        onClick={() => setDefaultLayout(lay)}
                        className="py-1.5 px-2.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold cursor-pointer"
                      >
                        {t('تعيين افتراضي', 'Set Default')}
                      </button>
                    )}
                    {lay.id !== DEFAULT_ELMGHRABI_LAYOUT.id && !lay.isDefault && (
                      <button
                        type="button"
                        onClick={() => removeAddonRecord('invoice_layouts', lay.id)}
                        className="p-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* TAB 2: تسلسل الفواتير (Invoice Schemes) */
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-sm text-slate-900">{t('جميع نماذج ترقيم الفواتير', 'All Invoice Numbering Schemes')}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
                <input value={schemeSearch} onChange={(e) => setSchemeSearch(e.target.value)} placeholder={t('بحث...', 'Search...')} className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingSchemeId(null);
                  setSchemeForm({ name: '', formatType: 'XXXX', numberType: 'sequential', prefix: 'INV-', startNumber: '1', totalDigits: '4', isDefault: false });
                  setSchemeModal(true);
                }}
                className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> {t('إضافة', 'Add')}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 font-extrabold">
                <tr>
                  <th className="px-4 py-3 text-start">{t('الإسم', 'Name')}</th>
                  <th className="px-4 py-3 text-start">{t('الاختصار', 'Prefix')}</th>
                  <th className="px-4 py-3 text-center">Numbering Type</th>
                  <th className="px-4 py-3 text-center">{t('تبدأ من', 'Start From')}</th>
                  <th className="px-4 py-3 text-center">{t('عدد الفواتير', 'Count')}</th>
                  <th className="px-4 py-3 text-center">{t('عدد الأرقام', 'Digits')}</th>
                  <th className="px-4 py-3 text-center">{t('خيار', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSchemes.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-extrabold text-slate-900">
                      {s.name}
                      {s.isDefault && <span className="ms-2 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">افتراضي</span>}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-blue-600">{s.prefix || '—'}</td>
                    <td className="px-4 py-3 text-center font-bold">{s.numberType === 'random' ? 'Aleatory/Random' : 'Sequential'}</td>
                    <td className="px-4 py-3 text-center font-mono">{s.startNumber ?? 1}</td>
                    <td className="px-4 py-3 text-center font-bold">{invoices.length}</td>
                    <td className="px-4 py-3 text-center font-mono">{s.totalDigits || 4}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSchemeId(s.id);
                            setSchemeForm({ ...s, startNumber: String(s.startNumber ?? 1), totalDigits: String(s.totalDigits ?? 4) });
                            setSchemeModal(true);
                          }}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {!s.isDefault && (
                          <button
                            type="button"
                            onClick={async () => {
                              for (const item of schemesList) {
                                await saveAddonRecord('invoice_schemes', { ...item, isDefault: item.id === s.id });
                              }
                              showToast('تم تعيين تسلسل الترقيم كافتراضي');
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold cursor-pointer"
                          >
                            افتراضي
                          </button>
                        )}
                        {!s.isDefault && (
                          <button type="button" onClick={() => removeAddonRecord('invoice_schemes', s.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer">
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

      {/* ADD / EDIT SCHEME MODAL */}
      {schemeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!schemeForm.name.trim()) return;
              const prefixResolved =
                schemeForm.formatType === '2026-XXXX' && !schemeForm.prefix
                  ? `${new Date().getFullYear()}-`
                  : schemeForm.prefix;
              await saveAddonRecord('invoice_schemes', {
                id: editingSchemeId || `sch-${Date.now()}`,
                name: schemeForm.name.trim(),
                formatType: schemeForm.formatType || 'XXXX',
                numberType: schemeForm.numberType,
                prefix: prefixResolved,
                startNumber: Number(schemeForm.startNumber || 0),
                totalDigits: Number(schemeForm.totalDigits || 4),
                isDefault: Boolean(schemeForm.isDefault),
              });
              setSchemeModal(false);
              showToast(t('تم حفظ تسلسل الفاتورة بنجاح', 'Invoice scheme saved'));
            }}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingSchemeId ? 'تعديل نموذج ترقيم' : 'اضافة نموذج جديد'}</h3>
              <button type="button" onClick={() => setSchemeModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'XXXX', label: 'FORMAT: XXXX', sample: `#${schemeForm.prefix || ''}${'0'.repeat(Number(schemeForm.totalDigits || 4))}` },
                { id: '2026-XXXX', label: 'FORMAT: 2026-XXXX', sample: `#2026-${'0'.repeat(Number(schemeForm.totalDigits || 4))}` },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setSchemeForm({ ...schemeForm, formatType: fmt.id, prefix: fmt.id === '2026-XXXX' ? '2026-' : schemeForm.prefix })}
                  className={`p-3 rounded-xl border text-center cursor-pointer ${schemeForm.formatType === fmt.id ? 'border-blue-600 bg-blue-50/70' : 'border-slate-200'}`}
                >
                  <div className="font-black text-slate-900 font-mono">{fmt.label}</div>
                  <div className="text-[11px] text-blue-700 font-mono mt-1">عرض: {fmt.sample}</div>
                </button>
              ))}
            </div>
            <div><label className="block font-bold mb-1">الإسم:*</label><input required value={schemeForm.name} onChange={(e) => setSchemeForm({ ...schemeForm, name: e.target.value })} placeholder="الإسم" className="w-full px-3 py-2 rounded-xl border font-bold" /></div>
            <div>
              <label className="block font-bold mb-1">Numbering Type:*</label>
              <select value={schemeForm.numberType} onChange={(e) => setSchemeForm({ ...schemeForm, numberType: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                <option value="sequential">Sequential</option>
                <option value="random">Aleatory / Random</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="block font-bold mb-1">الاختصار:</label><input value={schemeForm.prefix} onChange={(e) => setSchemeForm({ ...schemeForm, prefix: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border font-mono" /></div>
              {schemeForm.numberType !== 'random' && (
                <div><label className="block font-bold mb-1">تبدأ من:*</label><input type="number" min="0" value={schemeForm.startNumber} onChange={(e) => setSchemeForm({ ...schemeForm, startNumber: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border font-mono" /></div>
              )}
              <div>
                <label className="block font-bold mb-1">عدد الأرقام:*</label>
                <select value={schemeForm.totalDigits} onChange={(e) => setSchemeForm({ ...schemeForm, totalDigits: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border font-mono">
                  {[4, 5, 6, 7, 8, 9, 10].map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" checked={schemeForm.isDefault} onChange={(e) => setSchemeForm({ ...schemeForm, isDefault: e.target.checked })} className="accent-emerald-600" /> تعيين افتراضي</label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSchemeModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
