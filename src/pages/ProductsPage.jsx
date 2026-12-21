import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Filter,
  Eye,
  Tag,
  History,
  Copy,
  PackagePlus,
  ChevronDown,
  ChevronRight,
  Layers,
  Printer,
  MoreVertical,
  FolderTree,
  ArrowRightLeft,
  MapPin,
  ImagePlus,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { resolveProductImage } from '../utils/productImageResolver';
import { BulkPricingModal } from '../components/BulkPricingModal';

export const INVENTORY_QUICK_ROUTES = [
  { id: 'products-create', label: 'اضافة صنف' },
  { id: 'products', label: 'كل الاصناف' },
  { id: 'stock-transfers', label: 'نقل مخزني' },
  { id: 'stock-adjustments', label: 'المخزون التالف' },
  { id: 'barcode-labels', label: 'طباعة الملصقات' },
  { id: 'units', label: 'وحدات الاصناف' },
  { id: 'categories', label: 'مجموعات الاصناف' },
  { id: 'price-update', label: 'تحديث الأسعار' },
  { id: 'price-groups', label: 'مجموعات الأسعار' },
  { id: 'brands', label: 'ماركات الاصناف' },
  { id: 'import-products', label: 'استيراد الاصناف' },
  { id: 'import-opening-stock', label: 'استيراد كميات افتتاحية' },
];

const EMPTY_PRODUCT_FORM = {
  name: '',
  sku: '',
  unit: 'قطعة',
  category: 'عام',
  brand: '',
  warehouse: 'الفرع الرئيسي',
  manageStock: true,
  barcodeType: 'C128',
  minStock: 5,
  prepMinutes: '',
  enableImei: false,
  notForSelling: false,
  description: '',
  productType: 'ثابت',
  variantSpecs: '',
  subUnit: '',
  subUnitQty: '1',
  rack: '',
  row: '',
  position: '',
  batchNo: '',
  manufactureDate: '',
  expiryDate: '',
  costPrice: '',
  salePrice: '',
  stock: '',
  image: '',
  active: true,
};

function compressImageToDataUrl(file, maxSize = 480) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result || ''));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || maxSize) * scale));
        const h = Math.max(1, Math.round((img.height || maxSize) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result || ''));
        ctx.drawImage(img, 0, 0, w, h);
        try {
          const out = canvas.toDataURL('image/webp', 0.8);
          resolve(out && out.startsWith('data:image/webp') ? out : canvas.toDataURL('image/jpeg', 0.78));
        } catch {
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function ProductsPage({ mode = 'products', onSelectTab }) {
  const {
    products,
    saveProduct,
    removeProduct,
    invoices,
    purchases,
    addonData,
    saveAddonRecord,
    settings,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const [bulkPriceModalOpts, setBulkPriceModalOpts] = useState(null);

  const canCreate = hasPermission('product.create');
  const canEdit = hasPermission('product.update');
  const canDelete = hasPermission('product.delete');
  const todayIso = new Date().toISOString().slice(0, 10);

  // Dynamic metadata from Firebase addonData (with sensible defaults)
  const unitsList = useMemo(() => {
    const saved = addonData.units || [];
    return saved.length ? saved : [{ id: 'u1', name: 'قطعة', shortName: 'ق' }, { id: 'u2', name: 'عدد (وحدة)', shortName: 'وحدة' }, { id: 'u3', name: 'كرتونة', shortName: 'كرتون' }, { id: 'u4', name: 'كيلوجرام', shortName: 'كجم' }];
  }, [addonData.units]);

  const categoriesList = useMemo(() => {
    const saved = addonData.categories || [];
    const set = new Set(saved.map((c) => c.name));
    products.forEach((p) => p.category && set.add(p.category));
    if (set.size === 0) set.add('عام');
    return Array.from(set);
  }, [addonData.categories, products]);

  const brandsList = useMemo(() => {
    const saved = addonData.brands || [];
    const set = new Set(saved.map((b) => b.name));
    products.forEach((p) => p.brand && set.add(p.brand));
    return Array.from(set);
  }, [addonData.brands, products]);

  const branchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    products.forEach((p) => p.warehouse && s.add(p.warehouse));
    return Array.from(s);
  }, [settings.branchName, addonData.branches, products]);

  // View state inside ProductsPage
  const [subView, setSubView] = useState(mode === 'products-create' ? 'create' : 'list'); // 'list' | 'create' | 'history'
  const [activeListTab, setActiveListTab] = useState('all'); // 'all' | 'stock-report'
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [fType, setFType] = useState('all');
  const [fCategory, setFCategory] = useState('all');
  const [fUnit, setFUnit] = useState('all');
  const [fBrand, setFBrand] = useState('all');
  const [fBranch, setFBranch] = useState('all');
  const [fNotForSale, setFNotForSale] = useState(false);

  // Selection & Row Dropdown
  const [selectedIds, setSelectedIds] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [openMenuPos, setOpenMenuPos] = useState(null);
  const [bulkTransferModal, setBulkTransferModal] = useState(null);
  const [bulkLocationModal, setBulkLocationModal] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);

  // Create/Edit Product Form
  const [form, setForm] = useState({ ...EMPTY_PRODUCT_FORM, warehouse: settings.branchName || 'الفرع الرئيسي' });
  const [showExtraOpts, setShowExtraOpts] = useState(false);
  const [quickUnitModal, setQuickUnitModal] = useState(false);
  const [quickUnitName, setQuickUnitName] = useState('');
  const [quickUnitShort, setQuickUnitShort] = useState('');
  const [quickCatModal, setQuickCatModal] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');
  const [quickCatCode, setQuickCatCode] = useState('');
  const [quickCatDesc, setQuickCatDesc] = useState('');

  // Inspect / Opening Stock / History states
  const [viewProd, setViewProd] = useState(null);
  const [openingStockProd, setOpeningStockProd] = useState(null);
  const [openingQty, setOpeningQty] = useState('');
  const [historyProdId, setHistoryProdId] = useState(null);

  // Sync subView when mode prop switches between 'products' and 'products-create'
  React.useEffect(() => {
    if (mode === 'products-create') {
      setForm({
        ...EMPTY_PRODUCT_FORM,
        warehouse: settings.branchName || 'الفرع الرئيسي',
        sku: `ELM-${Math.floor(1000 + Math.random() * 9000)}`,
      });
      setSubView('create');
    } else if (subView === 'create' && !form.id) {
      setSubView('list');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const renderNavStrip = () => (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print overflow-x-auto">
      {INVENTORY_QUICK_ROUTES.map((r) => {
        const active = (subView === 'create' && r.id === 'products-create') || (subView !== 'create' && r.id === 'products');
        return (
          <button
            key={r.id}
            onClick={() => {
              if (r.id === 'products-create') {
                setForm({
                  ...EMPTY_PRODUCT_FORM,
                  warehouse: settings.branchName || 'الفرع الرئيسي',
                  sku: `ELM-${Math.floor(1000 + Math.random() * 9000)}`,
                });
                setSubView('create');
              } else if (r.id === 'products') {
                setSubView('list');
              } else {
                onSelectTab?.(r.id);
              }
            }}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer whitespace-nowrap ${
              active ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {r.label}
          </button>
        );
      })}
    </div>
  );

  // =========================================================================
  // VIEW 1: /products/stock-history/<id> — كرت الصنف (Product Stock History)
  // =========================================================================
  if (subView === 'history' && historyProdId) {
    const prod = products.find((p) => p.id === historyProdId);
    if (!prod) {
      setSubView('list');
    } else {
      const movements = [];
      let totalInPurchases = 0;
      let totalOutSales = 0;
      let totalInTransfers = 0;
      let totalOutTransfers = 0;
      let totalDamaged = 0;

      // Sales movements
      invoices.forEach((inv) => {
        if (inv.status === 'returned' || inv.status === 'quotation') return;
        (inv.items || []).forEach((it) => {
          if (it.productId === prod.id || it.name === prod.name) {
            const q = Number(it.qty || 1);
            totalOutSales += q;
            movements.push({
              type: 'مبيعات',
              change: -q,
              date: inv.date || todayIso,
              ref: inv.invoiceNumber || inv.id,
              party: inv.customerName || 'عميل نقدي',
            });
          }
        });
      });

      // Purchase movements
      purchases.forEach((pur) => {
        (pur.items || []).forEach((it) => {
          if (it.productId === prod.id || it.name === prod.name) {
            const q = Number(it.qty || 1);
            totalInPurchases += q;
            movements.push({
              type: 'مشتريات',
              change: q,
              date: pur.date || todayIso,
              ref: pur.refNumber || pur.id,
              party: pur.supplierName || 'مورد',
            });
          }
        });
      });

      // Stock Transfers
      (addonData.stock_transfers || []).forEach((tr) => {
        (tr.items || []).forEach((it) => {
          if (it.productId === prod.id) {
            const q = Number(it.qty || 0);
            totalOutTransfers += q;
            totalInTransfers += q;
            movements.push({
              type: `نقل مخزني (${tr.fromBranch} → ${tr.toBranch})`,
              change: 0,
              date: tr.date || todayIso,
              ref: tr.refNo || tr.id,
              party: tr.status || 'منجز',
            });
          }
        });
      });

      // Stock Adjustments (Damaged)
      (addonData.stock_adjustments || []).forEach((adj) => {
        (adj.items || []).forEach((it) => {
          if (it.productId === prod.id) {
            const q = Number(it.qty || 0);
            totalDamaged += q;
            movements.push({
              type: `مخزون تالف (${adj.adjType || 'عادي'})`,
              change: -q,
              date: adj.date || todayIso,
              ref: adj.refNo || adj.id,
              party: adj.reason || '—',
            });
          }
        });
      });

      movements.sort((a, b) => String(a.date).localeCompare(String(b.date)));
      let runningQty = Number(prod.openingStock || 0);
      const rows = movements.map((m) => {
        runningQty += m.change;
        return { ...m, newQty: runningQty };
      });

      return (
        <div className="space-y-4">
          {renderNavStrip()}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSubView('list')}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold cursor-pointer no-print"
              >
                <ChevronRight className="w-4 h-4" />
                {t('العودة للأصناف', 'Back to Products')}
              </button>
              <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <History className="w-5 h-5 text-blue-600" />
                {t('كرت الصنف', 'Product Stock History')} — {prod.name}
              </h1>
            </div>
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print">
              <Printer className="w-3.5 h-3.5" />
              {t('طباعة الكرت', 'Print')}
            </button>
          </div>

          {/* 3 Summary Columns (Exact Cash Cloud Layout) */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-2">
              <div className="font-black text-sm text-emerald-700 border-b border-emerald-100 pb-1.5">{t('الكميات في (الوارد)', 'Quantities In')}</div>
              <div className="text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-slate-600 font-bold">{t('إجمالي المشتريات:', 'Total Purchases:')}</span><span className="font-black">{totalInPurchases}</span></div>
                <div className="flex justify-between"><span className="text-slate-600 font-bold">{t('الكمية الافتتاحية:', 'Opening Stock:')}</span><span className="font-black">{prod.openingStock || 0}</span></div>
                <div className="flex justify-between"><span className="text-slate-600 font-bold">{t('إجمالي مرجع المبيعات:', 'Sales Return:')}</span><span className="font-black">0</span></div>
                <div className="flex justify-between"><span className="text-slate-600 font-bold">{t('نقل مخزني (في):', 'Stock Transfer (In):')}</span><span className="font-black">{totalInTransfers}</span></div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-rose-200 p-4 space-y-2">
              <div className="font-black text-sm text-rose-700 border-b border-rose-100 pb-1.5">{t('الكميات الخارجة (المنصرف)', 'Quantities Out')}</div>
              <div className="text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-slate-600 font-bold">{t('إجمالي المباع:', 'Total Sold:')}</span><span className="font-black">{totalOutSales}</span></div>
                <div className="flex justify-between"><span className="text-slate-600 font-bold">{t('مكاسب | مخاسر عمليات الجرد / التالف:', 'Stock Adjustments:')}</span><span className="font-black">{totalDamaged}</span></div>
                <div className="flex justify-between"><span className="text-slate-600 font-bold">{t('إجمالي مرجع المشتريات:', 'Purchase Return:')}</span><span className="font-black">0</span></div>
                <div className="flex justify-between"><span className="text-slate-600 font-bold">{t('نقل مخزني (خارج):', 'Stock Transfer (Out):')}</span><span className="font-black">{totalOutTransfers}</span></div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-blue-200 p-4 flex flex-col justify-between">
              <div className="font-black text-sm text-blue-700 border-b border-blue-100 pb-1.5">{t('المجموع', 'Totals')}</div>
              <div className="py-4 text-center">
                <div className="text-xs font-bold text-slate-500">{t('المخزون الحالي', 'Current Stock')}</div>
                <div className="text-3xl font-black text-blue-700 mt-1">
                  {prod.stock} <span className="text-sm font-bold text-slate-500">{prod.unit || 'قطعة'}</span>
                </div>
                <div className="text-[11px] font-mono text-slate-400 mt-1">SKU: {prod.sku}</div>
              </div>
            </div>
          </div>

          {/* Movements Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-start">{t('نوع', 'Type')}</th>
                  <th className="px-4 py-3 text-center">{t('تغيير الكمية', 'Qty Change')}</th>
                  <th className="px-4 py-3 text-center">{t('كمية جديدة', 'New Qty')}</th>
                  <th className="px-4 py-3 text-start">{t('تاريخ', 'Date')}</th>
                  <th className="px-4 py-3 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                  <th className="px-4 py-3 text-start">{t('معلومات العميل/المورد', 'Customer / Supplier')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد حركات مسجلة لهذا الصنف حتى الآن', 'No movements yet')}</td>
                  </tr>
                ) : (
                  rows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-extrabold text-slate-800">{r.type}</td>
                      <td className={`px-4 py-2.5 text-center font-black ${r.change > 0 ? 'text-emerald-700' : r.change < 0 ? 'text-rose-600' : 'text-blue-600'}`}>
                        {r.change > 0 ? `+${r.change}` : r.change}
                      </td>
                      <td className="px-4 py-2.5 text-center font-black text-slate-900">{r.newQty}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-600">{r.date}</td>
                      <td className="px-4 py-2.5 font-mono text-blue-600">{r.ref}</td>
                      <td className="px-4 py-2.5 text-slate-600">{r.party}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
  }

  // =========================================================================
  // VIEW 2: /products/create — اضافة صنف (Exact 1-to-1 Cash Cloud Create Form)
  // =========================================================================
  const handleSubmitProduct = async (afterAction = 'save') => {
    if (form.id && !canEdit) return showToast(t('ليس لديك صلاحية تعديل الأصناف', 'No permission'), 'error');
    if (!form.id && !canCreate) return showToast(t('ليس لديك صلاحية إضافة أصناف', 'No permission'), 'error');
    if (!form.name.trim()) return showToast(t('أدخل اسم الصنف أولاً', 'Enter product name'), 'error');

    const savedObj = {
      ...form,
      id: form.id || `prod-${Date.now()}`,
      name: form.name.trim(),
      sku: form.sku.trim() || `ELM-${Math.floor(1000 + Math.random() * 9000)}`,
      costPrice: Number(form.costPrice || 0),
      salePrice: Number(form.salePrice || 0),
      stock: Number(form.stock || 0),
      minStock: Number(form.minStock || 5),
      openingStock: form.id ? Number(form.openingStock || 0) : Number(form.stock || 0),
    };
    await saveProduct(savedObj);

    if (afterAction === 'add_another') {
      setForm({
        ...EMPTY_PRODUCT_FORM,
        warehouse: settings.branchName || 'الفرع الرئيسي',
        sku: `ELM-${Math.floor(1000 + Math.random() * 9000)}`,
      });
      showToast(t('تم حفظ الصنف — يمكنك إضافة صنف آخر الآن', 'Saved! Ready for next product'));
    } else if (afterAction === 'add_stock') {
      setOpeningStockProd(savedObj);
      setOpeningQty(String(savedObj.stock || 0));
      setSubView('list');
    } else {
      setSubView('list');
    }
  };

  if (subView === 'create') {
    return (
      <div className="space-y-4">
        {renderNavStrip()}

        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-emerald-600" />
            {form.id ? t('تعديل الصنف', 'Edit Product') : t('صنف جديد', 'Add New Product')}
          </h1>
          <button
            onClick={() => setSubView('list')}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700 cursor-pointer"
          >
            {t('عرض كل الأصناف', 'All Products')}
          </button>
        </div>

        {/* Card 1: Core Info */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('اسم الصنف او الخدمة:*', 'Product Name:*')}</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t('أدخل اسم الصنف...', 'Product name...')}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('SKU الباركود:', 'SKU Barcode:')}</label>
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder={t('يُنشأ تلقائياً إن تُرك فارغاً', 'Auto-generated if empty')}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('الوحدة:*', 'Unit:*')}</label>
              <div className="flex gap-1.5">
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  {unitsList.map((u) => (
                    <option key={u.id || u.name} value={u.name}>{u.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setQuickUnitModal(true)}
                  className="px-3 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-black text-sm cursor-pointer"
                  title={t('إضافة وحدة سريعة', 'Quick Add Unit')}
                >
                  +
                </button>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-bold text-slate-700">{t('المجموعة الرئيسية:*', 'Main Category:*')}</label>
                {onSelectTab && (
                  <button
                    type="button"
                    onClick={() => onSelectTab('categories')}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-600 hover:underline cursor-pointer"
                  >
                    <FolderTree className="w-3 h-3" />
                    {t('صفحة المجموعات', 'Manage Categories')}
                  </button>
                )}
              </div>
              <div className="flex gap-1.5">
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none focus:border-blue-500"
                >
                  {categoriesList.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setQuickCatModal(true)}
                  className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-black text-sm cursor-pointer"
                  title={t('إضافة مجموعة سريعة', 'Quick Add Category')}
                >
                  +
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('الماركة:', 'Brand:')}</label>
              <input
                list="prod-brands-list"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder={t('اختياري', 'Optional')}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
              />
              <datalist id="prod-brands-list">
                {brandsList.map((b) => <option key={b} value={b} />)}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('فروع (مخازن):', 'Branch / Warehouse:')}</label>
              <select
                value={form.warehouse}
                onChange={(e) => setForm({ ...form, warehouse: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
              >
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.manageStock !== false}
                onChange={(e) => setForm({ ...form, manageStock: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              {t('إدارة المخزون (تتبع الكمية تلقائياً)', 'Manage Stock')}
            </label>
            {form.manageStock !== false && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-600">{t('الكمية الحالية:', 'Current Qty:')}</label>
                <input
                  type="number"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-28 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                />
              </div>
            )}
          </div>

          {/* Product Image Upload + URL Preview */}
          <div className="pt-3 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-blue-600" />
              {t('صورة المنتج / الصنف:', 'Product Image:')}
            </label>
            <div className="flex flex-wrap items-center gap-4">
              {(() => {
                const previewRes = resolveProductImage(form);
                return (
                  <div className="w-28 h-20 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 relative">
                    <img src={previewRes.src} alt={form.name || 'product'} className="w-full h-full object-cover" />
                    {form.image ? (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, image: '' })}
                        title={t('حذف الصورة', 'Remove Image')}
                        className="absolute top-1 end-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    ) : (
                      <span className="absolute bottom-1 start-1 px-1.5 py-0.5 rounded bg-blue-600/90 text-white text-[9px] font-black">
                        {t('تلقائي من الاسم', 'Auto')}
                      </span>
                    )}
                  </div>
                );
              })()}

              <div className="flex-1 min-w-[220px] space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-extrabold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {imageUploading
                      ? t('جاري ضغط الصورة...', 'Processing...')
                      : form.image
                        ? t('تغيير صورة الصنف', 'Change Product Image')
                        : t('رفع صورة من الجهاز', 'Upload Image')}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          setImageUploading(true);
                          const dataUrl = await compressImageToDataUrl(file, 480);
                          setForm((prev) => ({ ...prev, image: dataUrl }));
                          showToast(t('تم تجهيز صورة الصنف بنجاح', 'Product image attached'));
                        } catch {
                          showToast(t('تعذر قراءة الصورة المختارة', 'Failed to load image'), 'error');
                        } finally {
                          setImageUploading(false);
                        }
                      }}
                    />
                  </label>
                  {form.image && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, image: '' })}
                      className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer"
                    >
                      {t('إزالة الصورة', 'Remove')}
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  value={form.image && form.image.startsWith('data:') ? '' : (form.image || '')}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder={t('أو الصق رابط صورة مباشر (https://...)', 'Or paste image URL (https://...)')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none focus:border-blue-500"
                />
                <p className="text-[11px] text-slate-400">
                  {t('تظهر الصورة تلقائياً في جدول الأصناف والكاشير والمنيو والمتجر الإلكتروني.', 'Image displays automatically in Products, POS, Digital Menu & Online Store.')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Gradient Accordion: خيارات اضافية */}
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => setShowExtraOpts((p) => !p)}
            className="w-full px-5 py-3 gradient-brand-rtl text-white font-black text-xs flex items-center justify-between cursor-pointer"
          >
            <span>{t('خيارات اضافية', 'Additional Options')}</span>
            <ChevronDown className={`w-4 h-4 transition ${showExtraOpts ? 'rotate-180' : ''}`} />
          </button>
          {showExtraOpts && (
            <div className="p-5 grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{t('نوع الباركود:*', 'Barcode Type:*')}</label>
                <select value={form.barcodeType} onChange={(e) => setForm({ ...form, barcodeType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="C128">Code 128 (C128)</option>
                  <option value="C39">Code 39 (C39)</option>
                  <option value="EAN13">EAN-13</option>
                  <option value="EAN8">EAN-8</option>
                  <option value="UPCA">UPC-A</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{t('تنبيه الكمية:', 'Alert Quantity:')}</label>
                <input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{t('وقت التحضير / الخدمة (بالدقائق):', 'Prep Time (mins):')}</label>
                <input type="number" value={form.prepMinutes} onChange={(e) => setForm({ ...form, prepMinutes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
              <div className="sm:col-span-3 flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={!!form.enableImei} onChange={(e) => setForm({ ...form, enableImei: e.target.checked })} className="w-4 h-4 accent-blue-600" />
                  {t('تفعيل IMEI - للمنتجات الالكترونية', 'Enable IMEI / Serial')}
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={!!form.notForSelling} onChange={(e) => setForm({ ...form, notForSelling: e.target.checked })} className="w-4 h-4 accent-rose-600" />
                  {t('ليس للبيع', 'Not for selling')}
                </label>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-bold text-slate-600 mb-1">{t('وصف الصنف:', 'Product Description:')}</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
              {/* Batch, Manufacture Date & Expiry (Food & Pharma Factories) */}
              <div className="sm:col-span-3 grid sm:grid-cols-3 gap-3 bg-emerald-50/50 p-3 rounded-xl border border-emerald-200/70">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{t('رقم التشغيلة / الباتش:', 'Batch / Lot No:')}</label>
                  <input value={form.batchNo || ''} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} placeholder="B-101" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{t('تاريخ الصنع (للأغذية):', 'Manufacture Date:')}</label>
                  <input type="date" value={form.manufactureDate || ''} onChange={(e) => setForm({ ...form, manufactureDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{t('تاريخ انتهاء الصلاحية:', 'Expiry Date:')}</label>
                  <input type="date" value={form.expiryDate || ''} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                </div>
              </div>
              {/* Sub-Units, Racks, Rows & Positions (Building Materials & Hardware) */}
              <div className="sm:col-span-3 grid sm:grid-cols-5 gap-2.5 bg-amber-50/40 p-3 rounded-xl border border-amber-200/70">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{t('الوحدة الفرعية (طن/متر/كرتونة):', 'Sub Unit:')}</label>
                  <input value={form.subUnit || ''} onChange={(e) => setForm({ ...form, subUnit: e.target.value })} placeholder="مثال: طن / متر" className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{t('معامل التحويل:', 'Conversion:')}</label>
                  <input type="number" min="1" step="0.01" value={form.subUnitQty || '1'} onChange={(e) => setForm({ ...form, subUnitQty: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{t('الرف (Rack):', 'Rack:')}</label>
                  <input value={form.rack || ''} onChange={(e) => setForm({ ...form, rack: e.target.value })} placeholder="A-1" className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{t('الصف (Row):', 'Row:')}</label>
                  <input value={form.row || ''} onChange={(e) => setForm({ ...form, row: e.target.value })} placeholder="R-2" className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{t('المكان (Position):', 'Position:')}</label>
                  <input value={form.position || ''} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="P-04" className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Card 3: Product Type & Pricing Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('نوع الصنف:*', 'Product Type:*')}</label>
              <select value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="ثابت">{t('ثابت (Single)', 'Single')}</option>
                <option value="متغير">{t('متغير (Variable — مقاسات/ألوان)', 'Variable')}</option>
                <option value="مختلط">{t('مختلط (Combo)', 'Combo')}</option>
              </select>
            </div>
            {form.productType === 'متغير' && (
              <div>
                <label className="block text-xs font-bold text-indigo-700 mb-1">{t('المقاسات / الألوان / الخامة (للملابس والأثاث):', 'Sizes / Colors / Material:')}</label>
                <input
                  value={form.variantSpecs || ''}
                  onChange={(e) => setForm({ ...form, variantSpecs: e.target.value })}
                  placeholder={t('مثال: S, M, L, XL — أسود / كحلي / خشب زان', 'S, M, L / Black, White...')}
                  className="w-full px-3 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50/40 text-xs font-bold outline-none"
                />
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-emerald-600 text-white">
                <tr>
                  <th className="px-4 py-2.5 text-start">{t('سعر الشراء (التكلفة)', 'Purchase Price')}</th>
                  <th className="px-4 py-2.5 text-start">{t('هامش الربح %', 'Profit Margin %')}</th>
                  <th className="px-4 py-2.5 text-start">{t('سعر البيع الافتراضي', 'Default Selling Price')}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-3">
                    <input
                      type="number"
                      step="0.01"
                      placeholder={t('السعر', 'Price')}
                      value={form.costPrice}
                      onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold"
                    />
                  </td>
                  <td className="p-3 text-center font-black text-emerald-700">
                    {Number(form.costPrice) > 0 && Number(form.salePrice) > 0
                      ? `${(((Number(form.salePrice) - Number(form.costPrice)) / Number(form.costPrice)) * 100).toFixed(1)}%`
                      : '—'}
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      step="0.01"
                      placeholder={t('السعر', 'Price')}
                      value={form.salePrice}
                      onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-blue-700"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Exact 3 Bottom Submit Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleSubmitProduct('add_stock')}
              className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer"
            >
              {t('احفظ وأضف الكمية', 'Save & Add Opening Stock')}
            </button>
            <button
              type="button"
              onClick={() => handleSubmitProduct('add_another')}
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
            >
              {t('حفظ وإضافة آخر', 'Save & Add Another')}
            </button>
            <button
              type="button"
              onClick={() => handleSubmitProduct('save')}
              className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              {t('حفظ', 'Save')}
            </button>
          </div>
        </div>

        {/* Quick Add Unit Modal */}
        {quickUnitModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-sm">{t('إضافة وحدة سريعة', 'Quick Add Unit')}</h3>
                <button onClick={() => setQuickUnitModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <input placeholder={t('اسم الوحدة (مثال: علبة)', 'Unit Name')} value={quickUnitName} onChange={(e) => setQuickUnitName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input placeholder={t('الاسم المختصر', 'Short Name')} value={quickUnitShort} onChange={(e) => setQuickUnitShort(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <button
                type="button"
                onClick={async () => {
                  if (!quickUnitName.trim()) return;
                  await saveAddonRecord('units', { id: `u-${Date.now()}`, name: quickUnitName.trim(), shortName: quickUnitShort.trim() || quickUnitName.trim(), allowDecimal: false });
                  setForm({ ...form, unit: quickUnitName.trim() });
                  setQuickUnitName('');
                  setQuickUnitShort('');
                  setQuickUnitModal(false);
                  showToast(t('تمت إضافة الوحدة', 'Unit added'));
                }}
                className="w-full py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                {t('حفظ الوحدة', 'Save Unit')}
              </button>
            </div>
          </div>
        )}

        {/* Quick Add Main Category Modal */}
        {quickCatModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-sm flex items-center gap-1.5">
                  <FolderTree className="w-4 h-4 text-emerald-600" />
                  {t('إضافة مجموعة رئيسية ونشرها', 'Quick Add Main Category')}
                </h3>
                <button onClick={() => setQuickCatModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم المجموعة الرئيسية *', 'Category Name *')}</label>
                <input
                  placeholder={t('مثال: إلكترونيات، مشروبات، ملابس...', 'e.g. Electronics, Drinks...')}
                  value={quickCatName}
                  onChange={(e) => setQuickCatName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{t('رمز المجموعة (اختياري)', 'Code (Optional)')}</label>
                <input
                  placeholder="CAT-01"
                  value={quickCatCode}
                  onChange={(e) => setQuickCatCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{t('الوصف (اختياري)', 'Description (Optional)')}</label>
                <input
                  placeholder={t('وصف مختصر للمجموعة...', 'Short description...')}
                  value={quickCatDesc}
                  onChange={(e) => setQuickCatDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    if (!quickCatName.trim()) {
                      showToast(t('يرجى كتابة اسم المجموعة', 'Please enter category name'));
                      return;
                    }
                    const catName = quickCatName.trim();
                    await saveAddonRecord('categories', {
                      id: `categories-${Date.now()}`,
                      name: catName,
                      code: quickCatCode.trim(),
                      description: quickCatDesc.trim(),
                      published: true,
                    });
                    setForm({ ...form, category: catName });
                    setQuickCatName('');
                    setQuickCatCode('');
                    setQuickCatDesc('');
                    setQuickCatModal(false);
                    showToast(t(`تم حفظ ونشر المجموعة "${catName}" واختيارها للصنف`, `Category "${catName}" saved & selected`));
                  }}
                  className="flex-1 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
                >
                  {t('حفظ ونشر واختيار', 'Save & Select')}
                </button>
                {onSelectTab && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickCatModal(false);
                      onSelectTab('categories');
                    }}
                    className="px-3 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
                  >
                    {t('صفحة المجموعات', 'All Categories')}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: /products — كل الأصناف (Exact 1-to-1 Cash Cloud Products List)
  // =========================================================================
  const filtered = products.filter((p) => {
    if (fType !== 'all' && (p.productType || 'ثابت') !== fType) return false;
    if (fCategory !== 'all' && (p.category || 'عام') !== fCategory) return false;
    if (fUnit !== 'all' && (p.unit || 'قطعة') !== fUnit) return false;
    if (fBrand !== 'all' && (p.brand || '') !== fBrand) return false;
    if (fBranch !== 'all' && (p.warehouse || settings.branchName) !== fBranch) return false;
    if (fNotForSale && !p.notForSelling) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.name || '').toLowerCase().includes(q) ||
      String(p.sku || '').toLowerCase().includes(q) ||
      String(p.category || '').toLowerCase().includes(q) ||
      String(p.brand || '').toLowerCase().includes(q)
    );
  });

  const totalStockSum = filtered.reduce((s, p) => s + (Number(p.stock || 0) < 9000 ? Number(p.stock || 0) : 0), 0);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const toggleAll = () => {
    setSelectedIds(selectedIds.length === filtered.length ? [] : filtered.map((p) => p.id));
  };

  const handleBulkDelete = async () => {
    if (!canDelete) return showToast(t('ليس لديك صلاحية الحذف', 'No permission'), 'error');
    if (selectedIds.length === 0) return;
    if (!window.confirm(t(`حذف ${selectedIds.length} صنف محدد نهائياً؟`, `Delete ${selectedIds.length} selected products?`))) return;
    for (const id of selectedIds) {
      await removeProduct(id);
    }
    setSelectedIds([]);
  };

  const handleBulkDeactivate = async () => {
    if (!canEdit) return showToast(t('ليس لديك صلاحية التعديل', 'No permission'), 'error');
    if (selectedIds.length === 0) return;
    for (const id of selectedIds) {
      const p = products.find((x) => x.id === id);
      if (p) await saveProduct({ ...p, active: false });
    }
    setSelectedIds([]);
    showToast(t('تم إلغاء تفعيل الأصناف المحددة', 'Selected products deactivated'));
  };

  const openBulkTransferModal = (clickedProd = null) => {
    if (!canEdit) return showToast(t('ليس لديك صلاحية نقل المخزون', 'No permission'), 'error');
    let targetIds = [...selectedIds];
    if (clickedProd) {
      if (targetIds.length === 0) {
        targetIds = [clickedProd.id];
      } else if (!targetIds.includes(clickedProd.id)) {
        targetIds = [clickedProd.id, ...targetIds];
      }
    }
    const targetProducts = products.filter((p) => targetIds.includes(p.id));
    if (targetProducts.length === 0) {
      return showToast(t('اختر صنفاً واحداً على الأقل للنقل', 'Select at least one product to transfer'), 'error');
    }
    const firstFrom = targetProducts[0].warehouse || settings.branchName || 'الفرع الرئيسي';
    const defaultTo = branchesList.find((b) => b !== firstFrom) || branchesList[0] || firstFrom;
    setBulkTransferModal({
      toBranch: defaultTo,
      status: 'منجز',
      shippingCost: '0',
      notes: '',
      items: targetProducts.map((p) => {
        const avail = Number(p.stock || 0);
        return {
          productId: p.id,
          name: p.name,
          sku: p.sku || '',
          unit: p.unit || 'قطعة',
          fromBranch: p.warehouse || settings.branchName || 'الفرع الرئيسي',
          stock: avail,
          costPrice: Number(p.costPrice || 0),
          qty: avail > 0 ? avail : 1,
        };
      }),
    });
  };

  const handleConfirmBulkTransfer = async (e) => {
    e.preventDefault();
    if (!bulkTransferModal) return;
    const { toBranch, status, shippingCost, notes, items } = bulkTransferModal;
    if (!toBranch) return showToast(t('يرجى اختيار الفرع المنقول إليه', 'Select destination branch'), 'error');
    const validItems = items.filter((it) => Number(it.qty) > 0);
    if (validItems.length === 0) {
      return showToast(t('أدخل كمية صحيحة أكبر من صفر للصنف المراد نقله', 'Enter a valid quantity > 0'), 'error');
    }
    for (const it of validItems) {
      if (it.fromBranch === toBranch) {
        return showToast(
          t(`الصنف "${it.name}" موجود بالفعل في فرع "${toBranch}" — اختر فرع وجهة مختلف`, `"${it.name}" is already in "${toBranch}"`),
          'error'
        );
      }
      if (it.stock > 0 && Number(it.qty) > it.stock) {
        return showToast(
          t(`الكمية المنقولة للصنف "${it.name}" تتجاوز المخزون المتاح (${it.stock})`, `Qty exceeds available stock for "${it.name}"`),
          'error'
        );
      }
    }

    // Group stock_transfers records by source branch
    const groupedBySource = {};
    validItems.forEach((it) => {
      if (!groupedBySource[it.fromBranch]) groupedBySource[it.fromBranch] = [];
      groupedBySource[it.fromBranch].push(it);
    });

    const sourceEntries = Object.entries(groupedBySource);
    const totalShipping = Number(shippingCost || 0);
    const perTransferShipping = sourceEntries.length > 0 ? totalShipping / sourceEntries.length : 0;

    for (let i = 0; i < sourceEntries.length; i++) {
      const [fromBranch, grpItems] = sourceEntries[i];
      const subTotal = grpItems.reduce((s, it) => s + Number(it.qty) * Number(it.costPrice || 0), 0);
      await saveAddonRecord('stock_transfers', {
        id: `st-${Date.now()}-${i}`,
        date: todayIso,
        refNo: `ST-${String(Date.now()).slice(-5)}${sourceEntries.length > 1 ? `-${i + 1}` : ''}`,
        status,
        fromBranch,
        toBranch,
        shippingCost: perTransferShipping,
        total: subTotal + perTransferShipping,
        notes: notes || t('نقل إجمالي للمحدد من قائمة الأصناف', 'Bulk transfer from All Products'),
        items: grpItems.map((it) => ({
          productId: it.productId,
          name: it.name,
          qty: Number(it.qty),
          costPrice: Number(it.costPrice || 0),
        })),
      });
    }

    // Update product warehouse / stock balances cleanly
    for (const it of validItems) {
      const orig = products.find((p) => p.id === it.productId);
      if (!orig) continue;
      const moveQty = Number(it.qty);
      const avail = Number(orig.stock || 0);
      if (avail <= 0 || moveQty >= avail) {
        // Full transfer of product's stock to destination branch
        await saveProduct({ ...orig, warehouse: toBranch });
      } else {
        // Partial transfer: deduct from source and credit destination branch copy
        await saveProduct({ ...orig, stock: avail - moveQty });
        const destExisting = products.find(
          (p) =>
            p.id !== orig.id &&
            (p.warehouse || settings.branchName || 'الفرع الرئيسي') === toBranch &&
            ((orig.sku && p.sku === orig.sku) || p.name === orig.name)
        );
        if (destExisting) {
          await saveProduct({ ...destExisting, stock: Number(destExisting.stock || 0) + moveQty });
        } else {
          const { id: _ignoreId, ...rest } = orig;
          await saveProduct({
            ...rest,
            warehouse: toBranch,
            stock: moveQty,
          });
        }
      }
    }

    setBulkTransferModal(null);
    setSelectedIds([]);
    showToast(t(`تم نقل ${validItems.length} صنف إلى "${toBranch}" وتسجيل النقل المخزني بنجاح`, `Transferred ${validItems.length} product(s) to "${toBranch}"`));
  };

  const handleConfirmBulkLocation = async (e) => {
    e.preventDefault();
    if (!bulkLocationModal || selectedIds.length === 0) return;
    const { mode: locMode, branchName } = bulkLocationModal;
    if (!branchName) return;
    for (const id of selectedIds) {
      const p = products.find((x) => x.id === id);
      if (!p) continue;
      if (locMode === 'add') {
        await saveProduct({ ...p, warehouse: branchName });
      } else if ((p.warehouse || settings.branchName || 'الفرع الرئيسي') === branchName) {
        const fallbackBranch = branchesList.find((b) => b !== branchName) || 'غير محدد';
        await saveProduct({ ...p, warehouse: fallbackBranch });
      }
    }
    setBulkLocationModal(null);
    setSelectedIds([]);
    showToast(
      locMode === 'add'
        ? t(`تم إضافة الأصناف المحددة إلى فرع "${branchName}"`, `Added selected products to "${branchName}"`)
        : t(`تمت إزالة الأصناف المحددة من فرع "${branchName}"`, `Removed selected products from "${branchName}"`)
    );
  };

  return (
    <div className="space-y-4">
      {renderNavStrip()}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600" />
            {t('الأصناف', 'Products')}
          </h1>
          <p className="text-xs text-slate-500">{t('إدارة أصنافك ومخزونك والأسعار', 'Manage your products and stock')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <ExcelToolbar
            fileName="كل-الاصناف"
            sheetName="الأصناف"
            headers={['الاسم', 'SKU الباركود', 'المجموعة الرئيسية', 'الماركة', 'الوحدة', 'الفرع', 'سعر الشراء', 'سعر البيع', 'المخزون الحالي']}
            rows={filtered.map((p) => [
              p.name,
              p.sku || '',
              p.category || 'عام',
              p.brand || '',
              p.unit || 'قطعة',
              p.warehouse || settings.branchName || 'الفرع الرئيسي',
              p.costPrice || 0,
              p.salePrice || 0,
              p.stock || 0,
            ])}
            templateSampleRow={['صنف تجريبي', 'SKU-1001', 'عام', '', 'قطعة', 'الفرع الرئيسي', 100, 150, 20]}
            onImportRows={async (parsed) => {
              let c = 0;
              for (const row of parsed) {
                const name = row['الاسم'] || row.name || row._cols?.[0];
                if (!name) continue;
                await saveProduct({
                  name,
                  sku: row['SKU الباركود'] || row['الباركود'] || row.sku || row._cols?.[1] || `ELM-${Date.now().toString().slice(-4)}-${c}`,
                  category: row['المجموعة الرئيسية'] || row['التصنيف'] || row.category || row._cols?.[2] || 'عام',
                  brand: row['الماركة'] || row.brand || row._cols?.[3] || '',
                  unit: row['الوحدة'] || row.unit || row._cols?.[4] || 'قطعة',
                  warehouse: row['الفرع'] || row['المخزن'] || row.warehouse || row._cols?.[5] || settings.branchName || 'الفرع الرئيسي',
                  costPrice: Number(row['سعر الشراء'] || row['سعر التكلفة'] || row.costPrice || row._cols?.[6] || 0),
                  salePrice: Number(row['سعر البيع'] || row.salePrice || row._cols?.[7] || 0),
                  stock: Number(row['المخزون الحالي'] || row['المخزون'] || row.stock || row._cols?.[8] || 0),
                  minStock: 5,
                });
                c++;
              }
              return c;
            }}
          />
          {canEdit && (
            <button
              type="button"
              onClick={() =>
                setBulkPriceModalOpts({
                  initialSelectedIds:
                    selectedIds.length > 0
                      ? selectedIds
                      : filtered.length < products.length
                      ? filtered.map((p) => p.id)
                      : null,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer shadow-xs"
            >
              <Tag className="w-4 h-4" />
              {t('تسعير جماعي', 'Bulk Pricing')}
            </button>
          )}
          {canCreate && (
            <button
              onClick={() => {
                setForm({
                  ...EMPTY_PRODUCT_FORM,
                  warehouse: settings.branchName || 'الفرع الرئيسي',
                  sku: `ELM-${Math.floor(1000 + Math.random() * 9000)}`,
                });
                setSubView('create');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t('إضافة', 'Add')}
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Filter Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button onClick={() => setShowFilters((p) => !p)} className="inline-flex items-center gap-1.5 text-xs font-black text-blue-700 cursor-pointer">
            <Filter className="w-4 h-4" />
            {t('التصفية', 'Filters')}
          </button>
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('بحث بالاسم أو الباركود أو المجموعة...', 'Search name, SKU, category...')}
              className="w-full ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
            />
          </div>
        </div>
        {showFilters && (
          <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100">
            <select value={fType} onChange={(e) => setFType(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('نوع الصنف: الكل', 'Type: All')}</option>
              <option value="ثابت">ثابت</option>
              <option value="متغير">متغير</option>
              <option value="مختلط">مختلط</option>
            </select>
            <select value={fCategory} onChange={(e) => setFCategory(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('المجموعة: الكل', 'Category: All')}</option>
              {categoriesList.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={fUnit} onChange={(e) => setFUnit(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('الوحدة: الكل', 'Unit: All')}</option>
              {unitsList.map((u) => <option key={u.id || u.name} value={u.name}>{u.name}</option>)}
            </select>
            <select value={fBrand} onChange={(e) => setFBrand(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('الماركة: الكل', 'Brand: All')}</option>
              {brandsList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <select value={fBranch} onChange={(e) => setFBranch(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('الفرع: الكل', 'Branch: All')}</option>
              {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 px-2">
              <input type="checkbox" checked={fNotForSale} onChange={(e) => setFNotForSale(e.target.checked)} className="w-4 h-4 accent-blue-600" />
              {t('ليس للبيع', 'Not for selling')}
            </label>
          </div>
        )}
      </div>

      {/* 2 Main Tabs: جميع الاصناف | تقرير المخزون */}
      <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 no-print">
        <button
          onClick={() => setActiveListTab('all')}
          className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
            activeListTab === 'all' ? 'gradient-brand-rtl text-white' : 'text-slate-600'
          }`}
        >
          {t('جميع الاصناف', 'All Products')} ({filtered.length})
        </button>
        <button
          onClick={() => setActiveListTab('stock-report')}
          className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
            activeListTab === 'stock-report' ? 'gradient-brand-rtl text-white' : 'text-slate-600'
          }`}
        >
          {t('تقرير المخزون', 'Stock Report')}
        </button>
      </div>

      {/* TAB 1: ALL PRODUCTS */}
      {activeListTab === 'all' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-visible">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-center w-8 no-print">
                    <input type="checkbox" checked={filtered.length > 0 && selectedIds.length === filtered.length} onChange={toggleAll} className="accent-blue-600" />
                  </th>
                  <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                  <th className="px-3 py-3 text-start">{t('صنف', 'Product')}</th>
                  <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                  <th className="px-3 py-3 text-end">{t('سعر شراء الوحدة', 'Purchase Price')}</th>
                  <th className="px-3 py-3 text-end">{t('سعر البيع', 'Sale Price')}</th>
                  <th className="px-3 py-3 text-center">{t('المخزون الحالي', 'Current Stock')}</th>
                  <th className="px-3 py-3 text-start">{t('المجموعة الرئيسية', 'Category')}</th>
                  <th className="px-3 py-3 text-start">{t('SKU الباركود', 'SKU')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const isLow = Number(p.stock) <= Number(p.minStock || 5) && Number(p.stock) < 900;
                  return (
                    <tr key={p.id} className={`hover:bg-slate-50/70 ${p.active === false ? 'opacity-50' : ''}`}>
                      <td className="px-3 py-2.5 text-center no-print">
                        <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggleSelect(p.id)} className="accent-blue-600" />
                      </td>
                      <td className="px-3 py-2.5 text-center relative no-print">
                        <button
                          type="button"
                          onClick={(e) => {
                            if (openMenuId === p.id) {
                              setOpenMenuId(null);
                              setOpenMenuPos(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const menuWidth = 216;
                            const estimatedH = 315;
                            const spaceBelow = window.innerHeight - rect.bottom;
                            const top = spaceBelow < estimatedH && rect.top > estimatedH
                              ? rect.top - estimatedH
                              : rect.bottom + 4;
                            const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));
                            setOpenMenuPos({ top, left });
                            setOpenMenuId(p.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MoreVertical className="w-3 h-3" />
                          {t('خيارات', 'Actions')}
                        </button>
                        {openMenuId === p.id && (
                          <>
                            <div
                              className="fixed inset-0 z-[80]"
                              onClick={() => {
                                setOpenMenuId(null);
                                setOpenMenuPos(null);
                              }}
                            />
                            <div
                              style={openMenuPos ? { position: 'fixed', top: openMenuPos.top, left: openMenuPos.left } : undefined}
                              className="z-[90] w-54 bg-white rounded-2xl shadow-2xl border border-slate-200 py-1.5 text-start text-xs font-bold"
                            >
                              <button type="button" onClick={() => { setOpenMenuId(null); onSelectTab?.('barcode-labels'); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><Tag className="w-3.5 h-3.5 text-blue-600" />{t('الملصقات', 'Labels')}</button>
                              <button type="button" onClick={() => { setOpenMenuId(null); setViewProd(p); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><Eye className="w-3.5 h-3.5 text-emerald-600" />{t('فحص', 'View')}</button>
                              {canEdit && (
                                <button type="button" onClick={() => { setOpenMenuId(null); setForm({ ...EMPTY_PRODUCT_FORM, ...p }); setSubView('create'); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><Pencil className="w-3.5 h-3.5 text-indigo-600" />{t('تعديل', 'Edit')}</button>
                              )}
                              {canEdit && (
                                <button type="button" onClick={() => { setOpenMenuId(null); setOpeningStockProd(p); setOpeningQty(String(p.stock || 0)); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><PackagePlus className="w-3.5 h-3.5 text-purple-600" />{t('اضافة كمية افتتاحية', 'Opening Stock')}</button>
                              )}
                              <button type="button" onClick={() => { setOpenMenuId(null); setHistoryProdId(p.id); setSubView('history'); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><History className="w-3.5 h-3.5 text-amber-600" />{t('كرت الصنف', 'Stock History')}</button>
                              {canCreate && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    const { id: _ignore, ...copy } = p;
                                    setForm({ ...EMPTY_PRODUCT_FORM, ...copy, name: `${p.name} (نسخة)`, sku: `ELM-${Math.floor(1000 + Math.random() * 9000)}` });
                                    setSubView('create');
                                  }}
                                  className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5 text-teal-600" />
                                  {t('صنف مكرر', 'Duplicate')}
                                </button>
                              )}
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    openBulkTransferModal(p);
                                  }}
                                  className="w-full px-3 py-2 hover:bg-cyan-50 flex items-center justify-between gap-2 text-cyan-700 cursor-pointer border-t border-slate-100"
                                >
                                  <span className="flex items-center gap-2">
                                    <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-600" />
                                    {t('نقل إجمالي للمحدد', 'Transfer Selected Total')}
                                  </span>
                                  {selectedIds.length > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-[10px] font-black">
                                      {selectedIds.includes(p.id) ? selectedIds.length : selectedIds.length + 1}
                                    </span>
                                  )}
                                </button>
                              )}
                              {canDelete && (
                                <button type="button" onClick={() => { setOpenMenuId(null); removeProduct(p.id); }} className="w-full px-3 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600 border-t border-slate-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" />{t('حذف', 'Delete')}</button>
                              )}
                            </div>
                          </>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-extrabold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={resolveProductImage(p).src}
                            alt={p.name}
                            className="w-11 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                          />
                          <div className="min-w-0">
                            <div className="truncate">{p.name}</div>
                            {p.notForSelling && <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[10px]">ليس للبيع</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{p.warehouse || settings.branchName || 'الفرع الرئيسي'}</td>
                      <td className="px-3 py-2.5 text-end text-slate-600">{formatMoney(p.costPrice)}</td>
                      <td className="px-3 py-2.5 text-end font-black text-blue-700">{formatMoney(p.salePrice)}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${isLow ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                          {p.stock >= 999 ? '∞' : `${p.stock} ${p.unit || ''}`}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{p.category || 'عام'}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-500">{p.sku}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bulk Bottom Action Buttons */}
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2 no-print">
            {canDelete && (
              <button type="button" disabled={selectedIds.length === 0} onClick={handleBulkDelete} className="px-3 py-1.5 rounded-xl border border-rose-300 text-rose-700 bg-white hover:bg-rose-50 text-xs font-extrabold disabled:opacity-40 cursor-pointer">
                {t('احذف المختار', 'Delete Selected')} ({selectedIds.length})
              </button>
            )}
            {canEdit && (
              <>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => setBulkLocationModal({ mode: 'add', branchName: branchesList[0] || 'الفرع الرئيسي' })}
                  className="px-3 py-1.5 rounded-xl border border-teal-300 text-teal-700 bg-white hover:bg-teal-50 text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                >
                  {t('أضف الى موقع', 'Add to Location')}
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => setBulkLocationModal({ mode: 'remove', branchName: branchesList[0] || 'الفرع الرئيسي' })}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                >
                  {t('ازالة من موقع', 'Remove from Location')}
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleBulkDeactivate}
                  className="px-3 py-1.5 rounded-xl border border-amber-300 text-amber-700 bg-white hover:bg-amber-50 text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                >
                  {t('الغاء تفعيل المحدد', 'Deactivate Selected')}
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => openBulkTransferModal(null)}
                  className="px-3 py-1.5 rounded-xl border border-cyan-400 text-cyan-800 bg-cyan-50/70 hover:bg-cyan-100 text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  {t('نقل إجمالي للمحدد', 'Transfer Selected Total')} ({selectedIds.length})
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => setBulkPriceModalOpts({ initialSelectedIds: selectedIds })}
                  className="px-3 py-1.5 rounded-xl border border-indigo-400 text-indigo-800 bg-indigo-50/80 hover:bg-indigo-100 text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Tag className="w-3.5 h-3.5" />
                  {t('تسعير جماعي للمحدد', 'Bulk Price Selected')} ({selectedIds.length})
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        /* TAB 2: STOCK REPORT (تقرير المخزون — 7 Cols + Total Footer) */
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                <th className="px-3 py-3 text-start">SKU</th>
                <th className="px-3 py-3 text-start">{t('الصنف', 'Product')}</th>
                <th className="px-3 py-3 text-start">{t('المجموعة الرئيسية', 'Category')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-end">{t('سعر البيع', 'Sale Price')}</th>
                <th className="px-3 py-3 text-center">{t('المخزون الحالي', 'Current Stock')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 text-center no-print">
                    <button
                      onClick={() => { setHistoryProdId(p.id); setSubView('history'); }}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <History className="w-3 h-3" />
                      {t('كرت الصنف', 'Stock History')}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-500">{p.sku}</td>
                  <td className="px-3 py-2.5 font-extrabold text-slate-900">{p.name}</td>
                  <td className="px-3 py-2.5 text-slate-600">{p.category || 'عام'}</td>
                  <td className="px-3 py-2.5 text-slate-600">{p.warehouse || settings.branchName}</td>
                  <td className="px-3 py-2.5 text-end font-black text-blue-700">{formatMoney(p.salePrice)}</td>
                  <td className="px-3 py-2.5 text-center font-black text-emerald-700">{p.stock} {p.unit || ''}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-black border-t border-slate-200">
              <tr>
                <td colSpan={6} className="px-4 py-3">{t('المجموع:', 'Total:')}</td>
                <td className="px-4 py-3 text-center text-blue-700">{totalStockSum}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Inspect Product Modal (فحص) */}
      {viewProd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base text-slate-900">{viewProd.name}</h3>
              <button onClick={() => setViewProd(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="w-full h-44 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center">
              <img src={resolveProductImage(viewProd).src} alt={viewProd.name} className="w-full h-full object-contain" />
            </div>
            <div className="text-xs space-y-2 bg-slate-50 p-4 rounded-2xl">
              <div className="flex justify-between"><span className="text-slate-500 font-bold">SKU:</span><span className="font-mono font-bold">{viewProd.sku}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('المجموعة:', 'Category:')}</span><span className="font-bold">{viewProd.category || 'عام'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('الوحدة:', 'Unit:')}</span><span className="font-bold">{viewProd.unit || 'قطعة'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('الفرع:', 'Branch:')}</span><span className="font-bold">{viewProd.warehouse}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('سعر الشراء:', 'Cost:')}</span><span className="font-black">{formatMoney(viewProd.costPrice)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('سعر البيع:', 'Sale:')}</span><span className="font-black text-blue-700">{formatMoney(viewProd.salePrice)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('المخزون الحالي:', 'Stock:')}</span><span className="font-black text-emerald-700">{viewProd.stock}</span></div>
            </div>
            <button onClick={() => setViewProd(null)} className="w-full py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
          </div>
        </div>
      )}

      {/* Opening Stock Modal (اضافة كمية افتتاحية جديدة) */}
      {openingStockProd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-sm text-slate-900">{t('إضافة / تعديل الكمية الافتتاحية', 'Set Opening Stock')}</h3>
              <button onClick={() => setOpeningStockProd(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-xs font-bold text-slate-600">{openingStockProd.name} ({openingStockProd.sku})</div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('الكمية الجديدة بالمخزن:', 'New Stock Qty:')}</label>
              <input type="number" value={openingQty} onChange={(e) => setOpeningQty(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-black text-center" />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setOpeningStockProd(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
              <button
                onClick={async () => {
                  const q = Number(openingQty || 0);
                  await saveProduct({ ...openingStockProd, stock: q, openingStock: q });
                  setOpeningStockProd(null);
                  showToast(t('تم تحديث الكمية الافتتاحية للصنف', 'Opening stock updated'));
                }}
                className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                {t('حفظ الكمية', 'Save Qty')}
              </button>
            </div>
          </div>
        </div>
      )}

      <BulkPricingModal
        open={Boolean(bulkPriceModalOpts)}
        onClose={() => setBulkPriceModalOpts(null)}
        titleAr="التسعير الجماعي للأصناف بضغطة زر"
        titleEn="One-Click Bulk Product Pricing"
        items={products || []}
        initialSelectedIds={bulkPriceModalOpts?.initialSelectedIds || null}
        priceFields={[
          { key: 'salePrice', labelAr: 'سعر البيع', labelEn: 'Sale Price', baseCostKey: 'costPrice' },
          { key: 'costPrice', labelAr: 'سعر التكلفة / الشراء', labelEn: 'Cost Price', baseCostKey: 'costPrice' },
          { key: 'wholesalePrice', labelAr: 'سعر الجملة', labelEn: 'Wholesale Price', baseCostKey: 'costPrice' },
          { key: 'halfWholesalePrice', labelAr: 'سعر نصف الجملة', labelEn: 'Half-Wholesale Price', baseCostKey: 'costPrice' },
        ]}
        getName={(p) => p?.name || p?.code || 'صنف'}
        getCategory={(p) => p?.category || 'عام'}
        onApplyBatch={async (updatedItems) => {
          for (const item of updatedItems) {
            await saveProduct({ ...item, updatedAt: new Date().toISOString() });
          }
          return updatedItems.length;
        }}
      />

      {/* Bulk Transfer Selected Modal (نقل إجمالي للمحدد) */}
      {bulkTransferModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmBulkTransfer}
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">
                    {t('نقل إجمالي للمحدد (نقل مخزني)', 'Transfer Selected Total Stock')}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {t(`عدد الأصناف المحددة للنقل: ${bulkTransferModal.items.length}`, `Selected products: ${bulkTransferModal.items.length}`)}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setBulkTransferModal(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('الفرع المنقول إليه (الوجهة):*', 'Destination Branch:*')}</label>
                <select
                  required
                  value={bulkTransferModal.toBranch}
                  onChange={(e) => setBulkTransferModal({ ...bulkTransferModal, toBranch: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                >
                  {branchesList.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('حالة النقل:', 'Transfer Status:')}</label>
                <select
                  value={bulkTransferModal.status}
                  onChange={(e) => setBulkTransferModal({ ...bulkTransferModal, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                >
                  <option value="منجز">{t('منجز', 'Completed')}</option>
                  <option value="أثناء النقل">{t('أثناء النقل', 'In Transit')}</option>
                  <option value="قيد الانتظار">{t('قيد الانتظار', 'Pending')}</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('تكلفة النقل المخزني:', 'Shipping Cost:')}</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={bulkTransferModal.shippingCost}
                  onChange={(e) => setBulkTransferModal({ ...bulkTransferModal, shippingCost: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-black text-slate-700">{t('جدول الأصناف المحددة للنقل:', 'Selected Items to Transfer:')}</span>
              <button
                type="button"
                onClick={() =>
                  setBulkTransferModal((prev) => ({
                    ...prev,
                    items: prev.items.map((it) => ({ ...it, qty: it.stock > 0 ? it.stock : 1 })),
                  }))
                }
                className="px-3 py-1.5 rounded-xl bg-cyan-50 text-cyan-700 hover:bg-cyan-100 font-extrabold cursor-pointer"
              >
                {t('تحديد كامل المخزون المتاح للكل', 'Set Full Stock for All')}
              </button>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{t('الصنف', 'Product')}</th>
                    <th className="px-3 py-2.5 text-start">{t('الفرع الحالي (من)', 'From Branch')}</th>
                    <th className="px-3 py-2.5 text-center">{t('المخزون المتاح', 'Available')}</th>
                    <th className="px-3 py-2.5 text-center">{t('الكمية المنقولة', 'Transfer Qty')}</th>
                    <th className="px-3 py-2.5 text-end">{t('الإجمالي', 'Subtotal')}</th>
                    <th className="px-2 py-2.5 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bulkTransferModal.items.map((it, idx) => (
                    <tr key={it.productId}>
                      <td className="px-3 py-2 font-extrabold text-slate-900">
                        {it.name}
                        <div className="text-[10px] text-slate-400 font-mono">{it.sku}</div>
                      </td>
                      <td className="px-3 py-2 font-bold text-slate-600">{it.fromBranch}</td>
                      <td className="px-3 py-2 text-center font-black text-emerald-700">
                        {it.stock} {it.unit}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="number"
                          min="1"
                          max={it.stock > 0 ? it.stock : undefined}
                          value={it.qty}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBulkTransferModal((prev) => ({
                              ...prev,
                              items: prev.items.map((row, rIdx) => (rIdx === idx ? { ...row, qty: val } : row)),
                            }));
                          }}
                          className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-center font-black"
                        />
                      </td>
                      <td className="px-3 py-2 text-end font-bold text-blue-700">
                        {formatMoney(Number(it.qty || 0) * Number(it.costPrice || 0))}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {bulkTransferModal.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setBulkTransferModal((prev) => ({
                                ...prev,
                                items: prev.items.filter((_, rIdx) => rIdx !== idx),
                              }))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('ملاحظات النقل:', 'Transfer Notes:')}</label>
              <input
                value={bulkTransferModal.notes}
                onChange={(e) => setBulkTransferModal({ ...bulkTransferModal, notes: e.target.value })}
                placeholder={t('اختياري — مثال: نقل رصيد كامل إلى الفرع الجديد', 'Optional notes...')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-4 text-xs font-black">
                <span>
                  {t('إجمالي الكمية المنقولة:', 'Total Qty:')}{' '}
                  <span className="text-cyan-700">
                    {bulkTransferModal.items.reduce((s, it) => s + Number(it.qty || 0), 0)}
                  </span>
                </span>
                <span>
                  {t('الإجمالي الكلي:', 'Grand Total:')}{' '}
                  <span className="text-blue-700">
                    {formatMoney(
                      bulkTransferModal.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.costPrice || 0), 0) +
                        Number(bulkTransferModal.shippingCost || 0)
                    )}
                  </span>
                </span>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setBulkTransferModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">
                  {t('إلغاء', 'Cancel')}
                </button>
                <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                  {t('تنفيذ النقل المخزني', 'Execute Transfer')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Location Modal (أضف الى موقع / ازالة من موقع) */}
      {bulkLocationModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleConfirmBulkLocation} className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-teal-600" />
                {bulkLocationModal.mode === 'add'
                  ? t('أضف إلى موقع (فرع)', 'Add Selected to Location')
                  : t('إزالة من موقع (فرع)', 'Remove Selected from Location')}
              </h3>
              <button type="button" onClick={() => setBulkLocationModal(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-slate-600 font-bold">
              {t(`سيتم التطبيق على ${selectedIds.length} صنف محدد`, `Applies to ${selectedIds.length} selected products`)}
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('الفرع / المخزن:', 'Branch / Location:')}</label>
              <select
                value={bulkLocationModal.branchName}
                onChange={(e) => setBulkLocationModal({ ...bulkLocationModal, branchName: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
              >
                {branchesList.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBulkLocationModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">
                {t('إغلاق', 'Close')}
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                {t('حفظ', 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
