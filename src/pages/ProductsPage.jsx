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
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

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
  costPrice: '',
  salePrice: '',
  stock: '',
  active: true,
};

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
            </div>
          )}
        </div>

        {/* Card 3: Product Type & Pricing Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="max-w-xs">
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('نوع الصنف:*', 'Product Type:*')}</label>
            <select value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="ثابت">{t('ثابت (Single)', 'Single')}</option>
              <option value="متغير">{t('متغير (Variable)', 'Variable')}</option>
              <option value="مختلط">{t('مختلط (Combo)', 'Combo')}</option>
            </select>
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
                          onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MoreVertical className="w-3 h-3" />
                          {t('خيارات', 'Actions')}
                        </button>
                        {openMenuId === p.id && (
                          <div className="absolute start-3 top-9 z-40 w-48 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 text-start text-xs font-bold">
                            <button onClick={() => { setOpenMenuId(null); onSelectTab?.('barcode-labels'); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><Tag className="w-3.5 h-3.5 text-blue-600" />{t('الملصقات', 'Labels')}</button>
                            <button onClick={() => { setOpenMenuId(null); setViewProd(p); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><Eye className="w-3.5 h-3.5 text-emerald-600" />{t('فحص', 'View')}</button>
                            {canEdit && (
                              <button onClick={() => { setOpenMenuId(null); setForm({ ...EMPTY_PRODUCT_FORM, ...p }); setSubView('create'); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><Pencil className="w-3.5 h-3.5 text-indigo-600" />{t('تعديل', 'Edit')}</button>
                            )}
                            {canEdit && (
                              <button onClick={() => { setOpenMenuId(null); setOpeningStockProd(p); setOpeningQty(String(p.stock || 0)); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><PackagePlus className="w-3.5 h-3.5 text-purple-600" />{t('اضافة كمية افتتاحية', 'Opening Stock')}</button>
                            )}
                            <button onClick={() => { setOpenMenuId(null); setHistoryProdId(p.id); setSubView('history'); }} className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"><History className="w-3.5 h-3.5 text-amber-600" />{t('كرت الصنف', 'Stock History')}</button>
                            {canCreate && (
                              <button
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
                            {canDelete && (
                              <button onClick={() => { setOpenMenuId(null); removeProduct(p.id); }} className="w-full px-3 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600 border-t border-slate-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" />{t('حذف', 'Delete')}</button>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-extrabold text-slate-900">
                        {p.name}
                        {p.notForSelling && <span className="ms-1.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[10px]">ليس للبيع</span>}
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

          {/* 4 Bulk Bottom Action Buttons */}
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2 no-print">
            {canDelete && (
              <button disabled={selectedIds.length === 0} onClick={handleBulkDelete} className="px-3 py-1.5 rounded-xl border border-rose-300 text-rose-700 bg-white hover:bg-rose-50 text-xs font-extrabold disabled:opacity-40 cursor-pointer">
                {t('احذف المختار', 'Delete Selected')} ({selectedIds.length})
              </button>
            )}
            {canEdit && (
              <button disabled={selectedIds.length === 0} onClick={handleBulkDeactivate} className="px-3 py-1.5 rounded-xl border border-amber-300 text-amber-700 bg-white hover:bg-amber-50 text-xs font-extrabold disabled:opacity-40 cursor-pointer">
                {t('الغاء تفعيل المحدد', 'Deactivate Selected')}
              </button>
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
    </div>
  );
}
