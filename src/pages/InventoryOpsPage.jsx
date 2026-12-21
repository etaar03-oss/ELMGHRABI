import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Truck,
  AlertTriangle,
  Barcode,
  Ruler,
  FolderTree,
  DollarSign,
  Tags,
  Award,
  Upload,
  Download,
  Plus,
  Trash2,
  Edit3,
  Printer,
  ChevronDown,
  ChevronRight,
  X,
  Search,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { BulkPricingModal } from '../components/BulkPricingModal';
import { INVENTORY_QUICK_ROUTES } from './ProductsPage';

export function InventoryOpsPage({ mode, onSelectTab }) {
  const {
    products,
    saveProduct,
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    settings,
    user,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const canCreate = hasPermission('product.create');
  const canEdit = hasPermission('product.update');
  const canDelete = hasPermission('product.delete');
  const todayIso = new Date().toISOString().slice(0, 10);

  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [priceSearch, setPriceSearch] = useState('');
  const [priceDrafts, setPriceDrafts] = useState({});
  const [savingInlinePrices, setSavingInlinePrices] = useState(false);

  const branchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي', 'المخزن الفرعي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    return Array.from(s);
  }, [settings.branchName, addonData.branches]);

  const renderNavStrip = () => (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print overflow-x-auto">
      {INVENTORY_QUICK_ROUTES.map((r) => {
        const active = mode === r.id;
        return (
          <button
            key={r.id}
            onClick={() => onSelectTab?.(r.id)}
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
  // Shared States
  // =========================================================================
  // 1. Stock Transfers
  const [trView, setTrView] = useState('list'); // 'list' | 'create'
  const [trForm, setTrForm] = useState({
    date: todayIso,
    refNo: '',
    status: 'منجز',
    fromBranch: branchesList[0] || 'الفرع الرئيسي',
    toBranch: branchesList[1] || 'المخزن الفرعي',
    shippingCost: '0',
    notes: '',
    items: [],
  });
  const [trProdQuery, setTrProdQuery] = useState('');
  const [trExtraOpen, setTrExtraOpen] = useState(true);

  // 2. Stock Adjustments (Damaged)
  const [adjView, setAdjView] = useState('list'); // 'list' | 'create'
  const [adjForm, setAdjForm] = useState({
    branch: branchesList[0] || 'الفرع الرئيسي',
    refNo: '',
    date: todayIso,
    adjType: 'عادي',
    recoveredAmount: '0',
    reason: '',
    items: [],
  });
  const [adjProdQuery, setAdjProdQuery] = useState('');
  const [adjExtraOpen, setAdjExtraOpen] = useState(true);

  // 3. Barcode Labels
  const [labelItems, setLabelItems] = useState([]);
  const [labelSearch, setLabelSearch] = useState('');
  const [labelPreset, setLabelPreset] = useState('40x25mm');
  const [labelOpts, setLabelOpts] = useState({
    showName: true,
    showPrice: true,
    showBusiness: true,
    showDate: false,
    priceType: 'شامل الضريبة',
  });
  const [showLabelPreview, setShowLabelPreview] = useState(false);

  // 4. Units / Categories / Price Groups / Brands Modals
  const [metaModal, setMetaModal] = useState(false);
  const [editingMetaId, setEditingMetaId] = useState(null);
  const [metaForm, setMetaForm] = useState({
    name: '',
    shortName: '',
    allowDecimal: 'لا',
    hasSubUnit: false,
    baseMultiplier: '1',
    baseUnit: '',
    code: '',
    description: '',
    useForRepair: false,
  });

  // 5. Quick Inline Category Publish + Price Update & Imports
  const [quickCatName, setQuickCatName] = useState('');
  const [quickCatCode, setQuickCatCode] = useState('');
  const [quickCatDesc, setQuickCatDesc] = useState('');
  const [showInstructions, setShowInstructions] = useState(false);
  const [importingBusy, setImportingBusy] = useState(false);

  // Helper: Parse uploaded Excel/CSV file using SheetJS
  const parseExcelFile = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
          resolve(rows);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });

  const downloadXlsxTemplate = (filename, sheetName, headers, sampleRow) => {
    const ws = XLSX.utils.aoa_to_sheet([headers, sampleRow]);
    ws['!cols'] = headers.map((h) => ({ wch: Math.max(String(h).length + 6, 16) }));
    const wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${filename}.xlsx`);
  };

  // =========================================================================
  // 1. /stock-transfers — نقل مخزني (List 9 cols + Create view)
  // =========================================================================
  if (mode === 'stock-transfers') {
    const transfers = addonData.stock_transfers || [];
    const matchingProds = trProdQuery.trim()
      ? products.filter((p) => p.name.toLowerCase().includes(trProdQuery.toLowerCase()) || String(p.sku || '').toLowerCase().includes(trProdQuery.toLowerCase())).slice(0, 6)
      : [];
    const trItemsTotal = trForm.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.unitPrice || 0), 0);
    const trGrandTotal = trItemsTotal + Number(trForm.shippingCost || 0);

    if (trView === 'create') {
      return (
        <div className="space-y-4">
          {renderNavStrip()}
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-blue-600" />
              {t('إضافة نقل مخزني', 'Add Stock Transfer')}
            </h1>
            <button onClick={() => setTrView('list')} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold cursor-pointer">
              <ChevronRight className="w-4 h-4" />
              {t('العودة للقائمة', 'Back')}
            </button>
          </div>

          {/* Card 1 */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 grid sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('تاريخ:*', 'Date:*')}</label>
              <input type="date" value={trForm.date} onChange={(e) => setTrForm({ ...trForm, date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('الرقم المرجعي:', 'Ref #:')}</label>
              <input value={trForm.refNo} onChange={(e) => setTrForm({ ...trForm, refNo: e.target.value })} placeholder="ST-2026-01" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('الحالة:*', 'Status:*')}</label>
              <select value={trForm.status} onChange={(e) => setTrForm({ ...trForm, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="في الانتظار">في الانتظار</option>
                <option value="أثناء النقل">أثناء النقل</option>
                <option value="منجز">منجز</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('الفرع (من):*', 'Branch (From):*')}</label>
              <select value={trForm.fromBranch} onChange={(e) => setTrForm({ ...trForm, fromBranch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('الفرع (إلى):*', 'Branch (To):*')}</label>
              <select value={trForm.toBranch} onChange={(e) => setTrForm({ ...trForm, toBranch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>

          {/* Card 2: Product Search & Items Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                value={trProdQuery}
                onChange={(e) => setTrProdQuery(e.target.value)}
                placeholder={t('ابحث عن صنف لإضافته للنقل المخزني...', 'Search product to add...')}
                className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
              />
              {matchingProds.length > 0 && (
                <div className="absolute z-30 start-0 end-0 top-11 bg-white rounded-xl border border-slate-200 shadow-lg divide-y divide-slate-100">
                  {matchingProds.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setTrForm((prev) => ({
                          ...prev,
                          items: [...prev.items, { productId: p.id, name: p.name, qty: 1, unitPrice: Number(p.costPrice || p.salePrice || 0) }],
                        }));
                        setTrProdQuery('');
                      }}
                      className="w-full px-3 py-2 text-start text-xs hover:bg-blue-50 flex justify-between cursor-pointer"
                    >
                      <span className="font-extrabold">{p.name}</span>
                      <span className="text-slate-500 font-mono">{p.sku} (المتاح: {p.stock})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('صنف', 'Product')}</th>
                  <th className="px-3 py-2.5 text-center">{t('الكمية', 'Qty')}</th>
                  <th className="px-3 py-2.5 text-center">{t('سعر الوحدة', 'Unit Price')}</th>
                  <th className="px-3 py-2.5 text-end">{t('المجموع', 'Subtotal')}</th>
                  <th className="px-3 py-2.5 text-center w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trForm.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-extrabold">{it.name}</td>
                    <td className="px-3 py-2 text-center">
                      <input type="number" min="1" value={it.qty} onChange={(e) => {
                        const next = [...trForm.items];
                        next[idx].qty = Number(e.target.value || 1);
                        setTrForm({ ...trForm, items: next });
                      }} className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-center font-bold" />
                    </td>
                    <td className="px-3 py-2 text-center font-mono">{formatMoney(it.unitPrice)}</td>
                    <td className="px-3 py-2 text-end font-black text-blue-700">{formatMoney(it.qty * it.unitPrice)}</td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => setTrForm({ ...trForm, items: trForm.items.filter((_, i) => i !== idx) })} className="text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 font-black">
                <tr>
                  <td colSpan={3} className="px-3 py-2.5">{t('المجموع:', 'Total:')}</td>
                  <td className="px-3 py-2.5 text-end text-blue-700">{formatMoney(trItemsTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Card 3: Extra Options */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <button onClick={() => setTrExtraOpen((p) => !p)} className="w-full px-5 py-3 bg-slate-50 font-black text-xs text-slate-800 flex justify-between cursor-pointer">
              <span>{t('خيارات إضافية', 'Additional Options')}</span>
              <ChevronDown className={`w-4 h-4 ${trExtraOpen ? 'rotate-180' : ''}`} />
            </button>
            {trExtraOpen && (
              <div className="p-5 grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('تكلفة النقل المخزني:', 'Shipping Cost:')}</label>
                  <input type="number" value={trForm.shippingCost} onChange={(e) => setTrForm({ ...trForm, shippingCost: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('ملاحظات إضافية:', 'Notes:')}</label>
                  <input value={trForm.notes} onChange={(e) => setTrForm({ ...trForm, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
              </div>
            )}
            <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <div className="text-sm font-black text-slate-900">{t('الإجمالي:', 'Grand Total:')} <span className="text-blue-700">{formatMoney(trGrandTotal)}</span></div>
              <button
                onClick={async () => {
                  if (trForm.items.length === 0) return showToast(t('أضف صنفاً واحداً على الأقل', 'Add at least 1 product'), 'error');
                  await saveAddonRecord('stock_transfers', {
                    id: `st-${Date.now()}`,
                    ...trForm,
                    refNo: trForm.refNo.trim() || `ST-${String(Date.now()).slice(-5)}`,
                    shippingCost: Number(trForm.shippingCost || 0),
                    total: trGrandTotal,
                    createdBy: user?.name || 'admin',
                  });
                  setTrForm({ date: todayIso, refNo: '', status: 'منجز', fromBranch: branchesList[0], toBranch: branchesList[1] || branchesList[0], shippingCost: '0', notes: '', items: [] });
                  setTrView('list');
                  showToast(t('تم تسجيل النقل المخزني بنجاح', 'Stock transfer saved'));
                }}
                className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                {t('حفظ', 'Save')}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {renderNavStrip()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-600" />
            {t('نقل مخزني', 'Stock Transfers')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="نقل-مخزني"
              sheetName="النقل المخزني"
              headers={['تاريخ', 'الرقم المرجعي', 'الفرع (من)', 'الفرع (إلى)', 'الحالة', 'تكلفة النقل', 'الإجمالي', 'ملاحظات']}
              rows={transfers.map((x) => [x.date, x.refNo, x.fromBranch, x.toBranch, x.status, x.shippingCost || 0, x.total || 0, x.notes || ''])}
            />
            {canCreate && (
              <button onClick={() => setTrView('create')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Plus className="w-4 h-4" />
                {t('إضافة', 'Add')}
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع (من)', 'From')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع (إلى)', 'To')}</th>
                <th className="px-3 py-3 text-center">{t('الحالة', 'Status')}</th>
                <th className="px-3 py-3 text-end">{t('تكلفة النقل المخزني', 'Shipping')}</th>
                <th className="px-3 py-3 text-end">{t('الإجمالي', 'Total')}</th>
                <th className="px-3 py-3 text-start">{t('ملاحظات إضافية', 'Notes')}</th>
                <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transfers.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا توجد عمليات نقل مخزني حتى الآن', 'No stock transfers yet')}</td></tr>
              ) : (
                transfers.map((tr) => (
                  <tr key={tr.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-mono">{tr.date}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{tr.refNo}</td>
                    <td className="px-3 py-2.5 font-bold">{tr.fromBranch}</td>
                    <td className="px-3 py-2.5 font-bold">{tr.toBranch}</td>
                    <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">{tr.status}</span></td>
                    <td className="px-3 py-2.5 text-end">{formatMoney(tr.shippingCost || 0)}</td>
                    <td className="px-3 py-2.5 text-end font-black text-slate-900">{formatMoney(tr.total || 0)}</td>
                    <td className="px-3 py-2.5 text-slate-500">{tr.notes || '—'}</td>
                    <td className="px-3 py-2.5 text-center no-print">
                      {canDelete && (
                        <button onClick={() => removeAddonRecord('stock_transfers', tr.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. /stock-adjustments — المخزون التالف (List 9 cols + Create view)
  // =========================================================================
  if (mode === 'stock-adjustments') {
    const adjustments = addonData.stock_adjustments || [];
    const matchingProds = adjProdQuery.trim()
      ? products.filter((p) => p.name.toLowerCase().includes(adjProdQuery.toLowerCase()) || String(p.sku || '').toLowerCase().includes(adjProdQuery.toLowerCase())).slice(0, 6)
      : [];
    const adjTotal = adjForm.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.unitPrice || 0), 0);

    if (adjView === 'create') {
      return (
        <div className="space-y-4">
          {renderNavStrip()}
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              {t('أضف تالف (تسوية مخزون)', 'Add Stock Adjustment')}
            </h1>
            <button onClick={() => setAdjView('list')} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold cursor-pointer">
              <ChevronRight className="w-4 h-4" />
              {t('العودة للقائمة', 'Back')}
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 grid sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('الفرع:*', 'Branch:*')}</label>
              <select value={adjForm.branch} onChange={(e) => setAdjForm({ ...adjForm, branch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('الرقم المرجعي:', 'Ref #:')}</label>
              <input value={adjForm.refNo} onChange={(e) => setAdjForm({ ...adjForm, refNo: e.target.value })} placeholder="SA-2026-01" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('تاريخ:*', 'Date:*')}</label>
              <input type="date" value={adjForm.date} onChange={(e) => setAdjForm({ ...adjForm, date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('نوع الاتلاف:*', 'Adjustment Type:*')}</label>
              <select value={adjForm.adjType} onChange={(e) => setAdjForm({ ...adjForm, adjType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="عادي">عادي</option>
                <option value="غير عادي">غير عادي</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                value={adjProdQuery}
                onChange={(e) => setAdjProdQuery(e.target.value)}
                placeholder={t('البحث عن الاصناف...', 'Search products...')}
                className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
              />
              {matchingProds.length > 0 && (
                <div className="absolute z-30 start-0 end-0 top-11 bg-white rounded-xl border border-slate-200 shadow-lg divide-y divide-slate-100">
                  {matchingProds.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setAdjForm((prev) => ({
                          ...prev,
                          items: [...prev.items, { productId: p.id, name: p.name, qty: 1, unitPrice: Number(p.costPrice || 0) }],
                        }));
                        setAdjProdQuery('');
                      }}
                      className="w-full px-3 py-2 text-start text-xs hover:bg-amber-50 flex justify-between cursor-pointer"
                    >
                      <span className="font-extrabold">{p.name}</span>
                      <span className="text-slate-500 font-mono">المتاح: {p.stock}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('صنف', 'Product')}</th>
                  <th className="px-3 py-2.5 text-center">{t('الكمية التالفة', 'Qty')}</th>
                  <th className="px-3 py-2.5 text-center">{t('سعر الوحدة', 'Unit Cost')}</th>
                  <th className="px-3 py-2.5 text-end">{t('المجموع', 'Subtotal')}</th>
                  <th className="px-3 py-2.5 text-center w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adjForm.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-extrabold">{it.name}</td>
                    <td className="px-3 py-2 text-center">
                      <input type="number" min="1" value={it.qty} onChange={(e) => {
                        const next = [...adjForm.items];
                        next[idx].qty = Number(e.target.value || 1);
                        setAdjForm({ ...adjForm, items: next });
                      }} className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-center font-bold" />
                    </td>
                    <td className="px-3 py-2 text-center font-mono">{formatMoney(it.unitPrice)}</td>
                    <td className="px-3 py-2 text-end font-black text-rose-700">{formatMoney(it.qty * it.unitPrice)}</td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => setAdjForm({ ...adjForm, items: adjForm.items.filter((_, i) => i !== idx) })} className="text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 font-black">
                <tr>
                  <td colSpan={3} className="px-3 py-2.5">{t('الإجمالي:', 'Total:')}</td>
                  <td className="px-3 py-2.5 text-end text-rose-700">{formatMoney(adjTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <button onClick={() => setAdjExtraOpen((p) => !p)} className="w-full px-5 py-3 bg-slate-50 font-black text-xs text-slate-800 flex justify-between cursor-pointer">
              <span>{t('خيارات إضافية', 'Additional Options')}</span>
              <ChevronDown className={`w-4 h-4 ${adjExtraOpen ? 'rotate-180' : ''}`} />
            </button>
            {adjExtraOpen && (
              <div className="p-5 grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الإجمالي المسترد:', 'Total Amount Recovered:')}</label>
                  <input type="number" value={adjForm.recoveredAmount} onChange={(e) => setAdjForm({ ...adjForm, recoveredAmount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('السبب:', 'Reason:')}</label>
                  <input value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} placeholder={t('انتهاء صلاحية / تلف شحن...', 'Expired / damaged...')} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
              </div>
            )}
            <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <div className="text-sm font-black text-slate-900">{t('الإجمالي:', 'Total:')} <span className="text-rose-700">{formatMoney(adjTotal)}</span></div>
              <button
                onClick={async () => {
                  if (adjForm.items.length === 0) return showToast(t('أضف صنفاً واحداً على الأقل', 'Add at least 1 product'), 'error');
                  // Deduct damaged qty from actual product stock
                  for (const it of adjForm.items) {
                    const p = products.find((x) => x.id === it.productId);
                    if (p) {
                      await saveProduct({ ...p, stock: Math.max(0, Number(p.stock || 0) - Number(it.qty || 0)) });
                    }
                  }
                  await saveAddonRecord('stock_adjustments', {
                    id: `sa-${Date.now()}`,
                    ...adjForm,
                    refNo: adjForm.refNo.trim() || `SA-${String(Date.now()).slice(-5)}`,
                    recoveredAmount: Number(adjForm.recoveredAmount || 0),
                    total: adjTotal,
                    createdBy: user?.name || 'admin',
                  });
                  setAdjForm({ branch: branchesList[0], refNo: '', date: todayIso, adjType: 'عادي', recoveredAmount: '0', reason: '', items: [] });
                  setAdjView('list');
                  showToast(t('تم تسجيل المخزون التالف وخصمه من الرصيد الفعلي', 'Stock adjustment saved & stock deducted'));
                }}
                className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                {t('حفظ', 'Save')}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {renderNavStrip()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            {t('المخزون التالف', 'Stock Adjustments')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="المخزون-التالف"
              sheetName="المخزون التالف"
              headers={['تاريخ', 'الرقم المرجعي', 'الفرع', 'نوع الاتلاف', 'الإجمالي', 'الإجمالي المسترد', 'السبب', 'أضيفت بواسطة']}
              rows={adjustments.map((x) => [x.date, x.refNo, x.branch, x.adjType, x.total || 0, x.recoveredAmount || 0, x.reason || '', x.createdBy || ''])}
            />
            {canCreate && (
              <button onClick={() => setAdjView('create')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Plus className="w-4 h-4" />
                {t('إضافة', 'Add')}
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-center">{t('نوع الاتلاف', 'Type')}</th>
                <th className="px-3 py-3 text-end">{t('الإجمالي', 'Total')}</th>
                <th className="px-3 py-3 text-end">{t('الإجمالي المسترد', 'Recovered')}</th>
                <th className="px-3 py-3 text-start">{t('السبب', 'Reason')}</th>
                <th className="px-3 py-3 text-center">{t('أضيفت بواسطة', 'Added By')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adjustments.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا توجد سجلات مخزون تالف', 'No stock adjustments yet')}</td></tr>
              ) : (
                adjustments.map((adj) => (
                  <tr key={adj.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center no-print">
                      {canDelete && (
                        <button onClick={() => removeAddonRecord('stock_adjustments', adj.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono">{adj.date}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{adj.refNo}</td>
                    <td className="px-3 py-2.5 font-bold">{adj.branch}</td>
                    <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold">{adj.adjType}</span></td>
                    <td className="px-3 py-2.5 text-end font-black text-rose-700">{formatMoney(adj.total || 0)}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-emerald-700">{formatMoney(adj.recoveredAmount || 0)}</td>
                    <td className="px-3 py-2.5 text-slate-600">{adj.reason || '—'}</td>
                    <td className="px-3 py-2.5 text-center text-slate-500">{adj.createdBy || 'admin'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. /labels/show — طباعة الملصقات (Barcode Labels)
  // =========================================================================
  if (mode === 'barcode-labels') {
    const labelMatches = labelSearch.trim()
      ? products.filter((p) => p.name.toLowerCase().includes(labelSearch.toLowerCase()) || String(p.sku || '').toLowerCase().includes(labelSearch.toLowerCase())).slice(0, 6)
      : [];

    return (
      <div className="space-y-4">
        {renderNavStrip()}
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2 no-print">
          <Barcode className="w-5 h-5 text-blue-600" />
          {t('طباعة الملصقات', 'Print Barcode Labels')}
        </h1>

        {/* Section 1: Add Products */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 no-print">
          <div className="font-black text-sm text-slate-800">{t('اضافة اصناف لانشاء ملصق باركود', 'Add products to generate labels')}</div>
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              value={labelSearch}
              onChange={(e) => setLabelSearch(e.target.value)}
              placeholder={t('ابحث باسم الصنف أو الباركود...', 'Search product...')}
              className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
            {labelMatches.length > 0 && (
              <div className="absolute z-30 start-0 end-0 top-11 bg-white rounded-xl border border-slate-200 shadow-lg divide-y divide-slate-100">
                {labelMatches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setLabelItems((prev) => [...prev, { id: p.id, name: p.name, sku: p.sku, salePrice: p.salePrice, count: 4, prodDate: todayIso }]);
                      setLabelSearch('');
                    }}
                    className="w-full px-3 py-2 text-start text-xs hover:bg-blue-50 flex justify-between cursor-pointer"
                  >
                    <span className="font-extrabold">{p.name}</span>
                    <span className="font-mono text-slate-500">{p.sku}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-start">{t('المنتجات', 'Products')}</th>
                <th className="px-3 py-2 text-center">{t('عدد الملصقات', 'No. of Labels')}</th>
                <th className="px-3 py-2 text-center">{t('تاريخ الانتاج', 'Packing Date')}</th>
                <th className="px-3 py-2 text-center w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {labelItems.map((it, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2 font-extrabold">{it.name} <span className="text-slate-400 font-mono">({it.sku})</span></td>
                  <td className="px-3 py-2 text-center">
                    <input type="number" min="1" max="100" value={it.count} onChange={(e) => {
                      const next = [...labelItems];
                      next[idx].count = Number(e.target.value || 1);
                      setLabelItems(next);
                    }} className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-center font-bold" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="date" value={it.prodDate} onChange={(e) => {
                      const next = [...labelItems];
                      next[idx].prodDate = e.target.value;
                      setLabelItems(next);
                    }} className="px-2 py-1 rounded-lg border border-slate-200 text-xs" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button onClick={() => setLabelItems(labelItems.filter((_, i) => i !== idx))} className="text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Section 2 & 3: Label Options & Presets */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 no-print">
          <div className="flex items-center gap-2">
            <span className="font-black text-sm text-slate-800">{t('طباعة مخصصة للملصقات', 'Custom Label Printing')}</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">{t('موصى به', 'Recommended')}</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('إعدادات الباركود / مقاس الملصق:', 'Barcode Sheet Preset:')}</label>
              <select value={labelPreset} onChange={(e) => setLabelPreset(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="40x25mm">ملصق حراري قياسي (4 × 2.5 سم)</option>
                <option value="50x30mm">ملصق حراري متوسط (5 × 3 سم)</option>
                <option value="A4-40">ورقة A4 — 40 ملصق بالورقة</option>
                <option value="A4-20">ورقة A4 — 20 ملصق بالورقة</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-4">
              {[
                ['showName', 'اسم المنتج'],
                ['showPrice', 'سعر المنتج'],
                ['showBusiness', 'اسم الشركة'],
                ['showDate', 'تاريخ التغليف'],
              ].map(([k, lbl]) => (
                <label key={k} className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                  <input type="checkbox" checked={labelOpts[k]} onChange={(e) => setLabelOpts({ ...labelOpts, [k]: e.target.checked })} className="accent-blue-600" />
                  {lbl}
                </label>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowLabelPreview(true)} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold cursor-pointer">
              {t('معاينة الملصقات', 'Preview Labels')}
            </button>
            <button onClick={() => { setShowLabelPreview(true); setTimeout(() => window.print(), 250); }} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Printer className="w-4 h-4" />
              {t('طباعة مباشرة', 'Direct Print')}
            </button>
          </div>
        </div>

        {/* Printable Label Grid */}
        {showLabelPreview && labelItems.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {labelItems.flatMap((it, idx) =>
              Array.from({ length: Number(it.count || 1) }).map((_, copyIdx) => (
                <div key={`${idx}-${copyIdx}`} className="border border-dashed border-slate-300 rounded-xl p-2.5 text-center space-y-1">
                  {labelOpts.showBusiness && <div className="text-[10px] font-black text-slate-600">{settings.businessName || 'المغــــــربي كلاود'}</div>}
                  {labelOpts.showName && <div className="text-xs font-black text-slate-900 truncate">{it.name}</div>}
                  <div className="font-mono text-lg tracking-widest font-black text-slate-900 select-none">||||||||||||</div>
                  <div className="text-[10px] font-mono text-slate-600">{it.sku}</div>
                  {labelOpts.showPrice && <div className="text-xs font-black text-blue-700">{formatMoney(it.salePrice)}</div>}
                  {labelOpts.showDate && <div className="text-[9px] text-slate-400">{it.prodDate}</div>}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 4, 5, 7, 8: METADATA TABLES (units, categories, price-groups, brands)
  // =========================================================================
  if (['units', 'categories', 'price-groups', 'brands'].includes(mode)) {
    const configMap = {
      units: {
        collection: 'units',
        title: 'وحدات الاصناف',
        subtitle: 'إدارة الوحدات الخاصة بك',
        icon: Ruler,
        modalTitle: 'إضافة وحدة',
        cols: ['الإسم', 'اسم مختصر', 'سماح استخدام الكسور', 'خيار'],
      },
      categories: {
        collection: 'categories',
        title: 'مجموعات الاصناف',
        subtitle: 'إدارة مجموعات الاصناف الخاصة بك',
        icon: FolderTree,
        modalTitle: 'إضافة مجموعة أصناف',
        cols: ['اسم المجموعة', 'رمز المجموعة (HSN)', 'عدد الأصناف', 'الوصف', 'الحالة / النشر', 'خيار'],
      },
      'price-groups': {
        collection: 'price_groups',
        title: 'مجموعات الأسعار',
        subtitle: 'إدارة فئات وأسعار البيع المتعددة (جملة / قطاعي / VIP)',
        icon: Tags,
        modalTitle: 'إضافة مجموعة سعر البيع',
        cols: ['اسم', 'الوصف', 'خيار'],
      },
      brands: {
        collection: 'brands',
        title: 'ماركات الاصناف',
        subtitle: 'إدارة الماركات التجارية الخاصة بك',
        icon: Award,
        modalTitle: 'أضف ماركة',
        cols: ['ماركات الاصناف', 'ملاحظة', 'خيار'],
      },
    };
    const cfg = configMap[mode];
    const Icon = cfg.icon;
    const rows = addonData[cfg.collection] || [];

    const handleSaveMeta = async (e) => {
      e.preventDefault();
      if (!metaForm.name.trim()) return;
      await saveAddonRecord(cfg.collection, {
        id: editingMetaId || `${cfg.collection}-${Date.now()}`,
        ...metaForm,
        name: metaForm.name.trim(),
      });
      setMetaModal(false);
      setEditingMetaId(null);
      showToast(t('تم الحفظ بنجاح', 'Saved successfully'));
    };

    const handleQuickPublishCategory = async (e) => {
      e.preventDefault();
      if (!quickCatName.trim()) return;
      const catName = quickCatName.trim();
      await saveAddonRecord('categories', {
        id: `categories-${Date.now()}`,
        name: catName,
        code: quickCatCode.trim(),
        description: quickCatDesc.trim(),
        published: true,
      });
      setQuickCatName('');
      setQuickCatCode('');
      setQuickCatDesc('');
      showToast(t(`تم حفظ ونشر مجموعة "${catName}" في منسدل الأصناف بنجاح`, `Category "${catName}" saved & published`));
    };

    return (
      <div className="space-y-4">
        {renderNavStrip()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Icon className="w-5 h-5 text-blue-600" />
              {cfg.title}
            </h1>
            <p className="text-xs text-slate-500">{cfg.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'categories' && (
              <>
                <ExcelToolbar
                  compact
                  filename={`ELMGHRABI-Categories-${todayIso}.xlsx`}
                  headers={['اسم المجموعة', 'رمز المجموعة', 'الوصف']}
                  rows={rows.map((r) => [r.name, r.code || '', r.description || ''])}
                  templateHeaders={['اسم المجموعة', 'رمز المجموعة', 'الوصف']}
                  templateSampleRow={['مشروبات باردة', 'CAT-01', 'قسم المشروبات والعصائر']}
                  onImportRows={async (parsed) => {
                    let count = 0;
                    for (const r of parsed) {
                      const nm = String(r['اسم المجموعة'] || r._cols?.[0] || '').trim();
                      if (!nm) continue;
                      await saveAddonRecord('categories', {
                        id: `categories-${Date.now()}-${count}`,
                        name: nm,
                        code: String(r['رمز المجموعة'] || r._cols?.[1] || '').trim(),
                        description: String(r['الوصف'] || r._cols?.[2] || '').trim(),
                        published: true,
                      });
                      count++;
                    }
                    return count;
                  }}
                />
                {onSelectTab && (
                  <button
                    type="button"
                    onClick={() => onSelectTab('products-create')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-extrabold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('الذهاب لإضافة صنف', 'Add Product')}
                  </button>
                )}
              </>
            )}
            {canCreate && (
              <button
                onClick={() => {
                  setEditingMetaId(null);
                  setMetaForm({ name: '', shortName: '', allowDecimal: 'لا', hasSubUnit: false, baseMultiplier: '1', baseUnit: '', code: '', description: '', useForRepair: false });
                  setMetaModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('إضافة', 'Add')}
              </button>
            )}
          </div>
        </div>

        {/* Fast Inline Category Publish Form on /categories */}
        {mode === 'categories' && canCreate && (
          <form
            onSubmit={handleQuickPublishCategory}
            className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-xs grid sm:grid-cols-12 gap-3 items-end text-xs"
          >
            <div className="sm:col-span-4">
              <label className="block font-extrabold text-slate-700 mb-1">
                {t('إضافة مجموعة رئيسية جديدة (تظهر فوراً في منسدل الأصناف) *', 'New Main Category Name *')}
              </label>
              <input
                required
                placeholder={t('اكتب اسم المجموعة (مثال: ملابس رجالي، أجهزة كهربائية)...', 'Category name...')}
                value={quickCatName}
                onChange={(e) => setQuickCatName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 font-bold outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-600 mb-1">{t('رمز المجموعة (HSN)', 'Code')}</label>
              <input
                placeholder="CAT-01"
                value={quickCatCode}
                onChange={(e) => setQuickCatCode(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono outline-none"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block font-bold text-slate-600 mb-1">{t('وصف المجموعة (اختياري)', 'Description')}</label>
              <input
                placeholder={t('وصف مختصر...', 'Description...')}
                value={quickCatDesc}
                onChange={(e) => setQuickCatDesc(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-xs cursor-pointer"
              >
                {t('حفظ ونشر', 'Save & Publish')}
              </button>
            </div>
          </form>
        )}

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                {cfg.cols.map((c, i) => (
                  <th key={i} className={`px-4 py-3 ${i === cfg.cols.length - 1 ? 'text-center' : 'text-start'}`}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr><td colSpan={cfg.cols.length} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا توجد سجلات مضافة بعد — اضغط إضافة للبدء', 'No records yet — click Add')}</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-extrabold text-slate-900">{r.name}</td>
                    {mode === 'units' && (
                      <>
                        <td className="px-4 py-3 text-slate-600">{r.shortName || '—'}</td>
                        <td className="px-4 py-3 font-bold">{r.allowDecimal || 'لا'}</td>
                      </>
                    )}
                    {mode === 'categories' && (
                      <>
                        <td className="px-4 py-3 font-mono text-blue-600">{r.code || '—'}</td>
                        <td className="px-4 py-3 font-black text-slate-700">
                          {products.filter((p) => (p.category || 'عام') === r.name).length} صنف
                        </td>
                        <td className="px-4 py-3 text-slate-500">{r.description || '—'}</td>
                        <td className="px-4 py-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                            ✓ منشورة في المنسدل والمتجر
                          </span>
                        </td>
                      </>
                    )}
                    {(mode === 'price-groups' || mode === 'brands') && (
                      <td className="px-4 py-3 text-slate-500">{r.description || '—'}</td>
                    )}
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        {canEdit && (
                          <button onClick={() => { setEditingMetaId(r.id); setMetaForm({ ...metaForm, ...r }); setMetaModal(true); }} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                        )}
                        {canDelete && (
                          <button onClick={() => removeAddonRecord(cfg.collection, r.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {metaModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base text-slate-900">{cfg.modalTitle}</h3>
                <button onClick={() => setMetaModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveMeta} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الاسم:*', 'Name:*')}</label>
                  <input required value={metaForm.name} onChange={(e) => setMetaForm({ ...metaForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                {mode === 'units' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم مختصر:*', 'Short Name:*')}</label>
                      <input required value={metaForm.shortName} onChange={(e) => setMetaForm({ ...metaForm, shortName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">{t('سماح استخدام الكسور:*', 'Allow Decimal:*')}</label>
                      <select value={metaForm.allowDecimal} onChange={(e) => setMetaForm({ ...metaForm, allowDecimal: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                        <option value="لا">لا</option>
                        <option value="نعم">نعم</option>
                      </select>
                    </div>
                  </>
                )}
                {mode === 'categories' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('رمز المجموعة (HSN):', 'Category Code:')}</label>
                    <input value={metaForm.code} onChange={(e) => setMetaForm({ ...metaForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                  </div>
                )}
                {mode !== 'units' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('الوصف / ملاحظة:', 'Description:')}</label>
                    <textarea rows={2} value={metaForm.description} onChange={(e) => setMetaForm({ ...metaForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                )}
                {mode === 'brands' && (
                  <label className="flex items-center gap-2 text-xs font-bold">
                    <input type="checkbox" checked={metaForm.useForRepair} onChange={(e) => setMetaForm({ ...metaForm, useForRepair: e.target.checked })} className="accent-blue-600" />
                    {t('استخدام للإصلاح؟', 'Use for repair?')}
                  </label>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setMetaModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ', 'Save')}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 6. /update-product-price — تحديث الأسعار
  // =========================================================================
  if (mode === 'price-update') {
    const handleExportPrices = () => {
      const headers = ['SKU الباركود', 'اسم الصنف', 'سعر الشراء', 'سعر البيع'];
      const rows = products.map((p) => [p.sku || '', p.name, Number(p.costPrice || 0), Number(p.salePrice || 0)]);
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws['!cols'] = headers.map(() => ({ wch: 22 }));
      const wb = XLSX.utils.book_new();
      wb.Workbook = { Views: [{ RTL: true }] };
      XLSX.utils.book_append_sheet(wb, ws, 'تحديث الأسعار');
      XLSX.writeFile(wb, `أسعار-الأصناف-${todayIso}.xlsx`);
    };

    const handleImportPrices = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImportingBusy(true);
      try {
        const rows = await parseExcelFile(file);
        let updated = 0;
        for (const r of rows) {
          const sku = String(r['SKU الباركود'] || r['SKU'] || r.sku || '').trim();
          const name = String(r['اسم الصنف'] || r.name || '').trim();
          const prod = products.find((p) => (sku && p.sku === sku) || (name && p.name === name));
          if (!prod) continue;
          await saveProduct({
            ...prod,
            costPrice: r['سعر الشراء'] !== '' && r['سعر الشراء'] !== undefined ? Number(r['سعر الشراء']) : prod.costPrice,
            salePrice: r['سعر البيع'] !== '' && r['سعر البيع'] !== undefined ? Number(r['سعر البيع']) : prod.salePrice,
          });
          updated++;
        }
        showToast(t(`تم تحديث أسعار ${updated} صنف بنجاح`, `Updated ${updated} product prices`));
      } catch {
        showToast(t('تعذر قراءة الملف', 'Failed to read file'), 'error');
      } finally {
        setImportingBusy(false);
        e.target.value = '';
      }
    };

    const filteredPriceProducts = (products || []).filter((p) => {
      const q = priceSearch.trim().toLowerCase();
      if (!q) return true;
      return `${p.name || ''} ${p.sku || ''} ${p.category || ''}`.toLowerCase().includes(q);
    });
    const dirtyIds = Object.keys(priceDrafts).filter((id) => {
      const d = priceDrafts[id];
      const orig = (products || []).find((p) => p.id === id);
      if (!d || !orig) return false;
      return (
        (d.costPrice !== undefined && Number(d.costPrice) !== Number(orig.costPrice || 0)) ||
        (d.salePrice !== undefined && Number(d.salePrice) !== Number(orig.salePrice || 0)) ||
        (d.wholesalePrice !== undefined && Number(d.wholesalePrice) !== Number(orig.wholesalePrice || 0))
      );
    });

    const handleSaveInlinePrices = async () => {
      if (dirtyIds.length === 0 || !canEdit) return;
      setSavingInlinePrices(true);
      try {
        for (const id of dirtyIds) {
          const orig = (products || []).find((p) => p.id === id);
          const d = priceDrafts[id];
          if (!orig || !d) continue;
          await saveProduct({
            ...orig,
            ...(d.costPrice !== undefined ? { costPrice: Number(d.costPrice || 0) } : {}),
            ...(d.salePrice !== undefined ? { salePrice: Number(d.salePrice || 0) } : {}),
            ...(d.wholesalePrice !== undefined ? { wholesalePrice: Number(d.wholesalePrice || 0) } : {}),
            updatedAt: new Date().toISOString(),
          });
        }
        setPriceDrafts({});
        showToast(t(`تم حفظ تعديلات الأسعار لـ ${dirtyIds.length} صنف بنجاح`, `Saved price updates for ${dirtyIds.length} products`));
      } finally {
        setSavingInlinePrices(false);
      }
    };

    return (
      <div className="space-y-4">
        {renderNavStrip()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            {t('تحديث الأسعار والتسعير الجماعي', 'Update Product Prices & Bulk Pricing')}
          </h1>
          {canEdit && (
            <button
              type="button"
              onClick={() => setBulkPriceOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer shadow-xs"
            >
              <Tag className="w-4 h-4" />
              {t('تسعير جماعي بضغطة زر (% / مبلغ / تقريب)', 'One-Click Bulk Pricing')}
            </button>
          )}
        </div>

        {/* Instant Bulk Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={priceSearch}
                onChange={(e) => setPriceSearch(e.target.value)}
                placeholder={t('ابحث بالاسم أو الباركود أو الفئة للتعديل المباشر...', 'Search product for inline editing...')}
                className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex items-center gap-2">
              {dirtyIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPriceDrafts({})}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  {t('إلغاء التعديلات', 'Discard')}
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  disabled={dirtyIds.length === 0 || savingInlinePrices}
                  onClick={handleSaveInlinePrices}
                  className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-black cursor-pointer disabled:opacity-40"
                >
                  {savingInlinePrices
                    ? t('جاري الحفظ...', 'Saving...')
                    : t(`حفظ التعديلات المباشرة (${dirtyIds.length})`, `Save Inline Edits (${dirtyIds.length})`)}
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto max-h-[360px]">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 sticky top-0">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('الصنف', 'Product')}</th>
                  <th className="px-3 py-2.5 text-start">{t('الفئة', 'Category')}</th>
                  <th className="px-3 py-2.5 text-center">{t('سعر الشراء / التكلفة', 'Cost Price')}</th>
                  <th className="px-3 py-2.5 text-center">{t('سعر البيع', 'Sale Price')}</th>
                  <th className="px-3 py-2.5 text-center">{t('سعر الجملة', 'Wholesale')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPriceProducts.slice(0, 120).map((p) => {
                  const d = priceDrafts[p.id] || {};
                  const isDirty = dirtyIds.includes(p.id);
                  return (
                    <tr key={p.id} className={isDirty ? 'bg-indigo-50/50' : 'hover:bg-slate-50/60'}>
                      <td className="px-3 py-2 font-bold text-slate-800">{p.name}</td>
                      <td className="px-3 py-2 text-slate-500">{p.category || 'عام'}</td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="number"
                          step="0.01"
                          disabled={!canEdit}
                          value={d.costPrice !== undefined ? d.costPrice : p.costPrice ?? 0}
                          onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id], costPrice: e.target.value } }))}
                          className="w-24 px-2 py-1 rounded-lg border border-slate-200 bg-white text-center font-mono font-bold outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="number"
                          step="0.01"
                          disabled={!canEdit}
                          value={d.salePrice !== undefined ? d.salePrice : p.salePrice ?? 0}
                          onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id], salePrice: e.target.value } }))}
                          className="w-24 px-2 py-1 rounded-lg border border-emerald-300 bg-emerald-50/40 text-center font-mono font-black text-emerald-800 outline-none focus:border-emerald-600"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="number"
                          step="0.01"
                          disabled={!canEdit}
                          value={d.wholesalePrice !== undefined ? d.wholesalePrice : p.wholesalePrice ?? 0}
                          onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id], wholesalePrice: e.target.value } }))}
                          className="w-24 px-2 py-1 rounded-lg border border-slate-200 bg-white text-center font-mono font-bold outline-none focus:border-indigo-500"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
          <div className="font-black text-sm text-slate-800">{t('تصدير ملف الاصناف للتحديث', 'Export & Re-import Product Prices')}</div>
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={handleExportPrices} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">
              <Download className="w-4 h-4" />
              {t('تصدير أسعار الأصناف (.xlsx)', 'Export Product Prices')}
            </button>
            {canEdit && (
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Upload className="w-4 h-4" />
                {importingBusy ? t('جاري التحديث...', 'Updating...') : t('رفع ملف الأسعار المحدث (.xlsx / .csv)', 'Upload Updated Prices')}
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleImportPrices} className="hidden" />
              </label>
            )}
          </div>
          <button onClick={() => setShowInstructions((p) => !p)} className="text-xs font-black text-blue-700 flex items-center gap-1 cursor-pointer">
            <ChevronDown className={`w-4 h-4 ${showInstructions ? 'rotate-180' : ''}`} />
            {t('تعليمات (اضغط للعرض)', 'Instructions (Click to view)')}
          </button>
          {showInstructions && (
            <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1 bg-slate-50 p-4 rounded-xl">
              <li>قم بتصدير أسعار الأصناف الحالية بالضغط على زر «تصدير أسعار الأصناف».</li>
              <li>قم بتعديل عمود «سعر الشراء» و«سعر البيع» في برنامج إكسل.</li>
              <li>لا تقم بتغيير اسم الصنف أو SKU الباركود أو أسماء الأعمدة في الصف الأول.</li>
              <li>احفظ الملف ثم قم برفعه مرة أخرى لتحديث جميع الأسعار تلقائياً.</li>
            </ol>
          )}
        </div>

        <BulkPricingModal
          open={bulkPriceOpen}
          onClose={() => setBulkPriceOpen(false)}
          titleAr="التسعير الجماعي السريع للأصناف"
          titleEn="One-Click Bulk Product Pricing"
          items={products || []}
          priceFields={[
            { key: 'salePrice', labelAr: 'سعر البيع', labelEn: 'Sale Price', baseCostKey: 'costPrice' },
            { key: 'costPrice', labelAr: 'سعر الشراء / التكلفة', labelEn: 'Cost Price', baseCostKey: 'costPrice' },
            { key: 'wholesalePrice', labelAr: 'سعر الجملة', labelEn: 'Wholesale Price', baseCostKey: 'costPrice' },
            { key: 'halfWholesalePrice', labelAr: 'سعر نصف الجملة', labelEn: 'Half-Wholesale Price', baseCostKey: 'costPrice' },
          ]}
          getName={(p) => p?.name || p?.sku || 'صنف'}
          getCategory={(p) => p?.category || 'عام'}
          onApplyBatch={async (updatedItems) => {
            for (const item of updatedItems) {
              await saveProduct({ ...item, updatedAt: new Date().toISOString() });
            }
            return updatedItems.length;
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // 9 & 10. /import-products & /import-opening-stock
  // =========================================================================
  const isOpeningImport = mode === 'import-opening-stock';

  const handleBulkImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportingBusy(true);
    try {
      const rows = await parseExcelFile(file);
      let count = 0;
      if (isOpeningImport) {
        for (const r of rows) {
          const sku = String(r['SKU الباركود'] || r['SKU'] || r.sku || '').trim();
          const qty = Number(r['الكمية'] || r.qty || r.stock || 0);
          const prod = products.find((p) => sku && p.sku === sku);
          if (!prod) continue;
          await saveProduct({ ...prod, stock: qty, openingStock: qty });
          count++;
        }
        showToast(t(`تم تحديث الكمية الافتتاحية لـ ${count} صنف بنجاح`, `Updated opening stock for ${count} products`));
      } else {
        for (const r of rows) {
          const name = String(r['اسم الصنف او الخدمة'] || r['الاسم'] || r.name || '').trim();
          if (!name) continue;
          await saveProduct({
            name,
            sku: String(r['SKU الباركود'] || r['SKU'] || r.sku || `ELM-${Date.now().toString().slice(-4)}-${count}`),
            unit: String(r['الوحدة'] || r.unit || 'قطعة'),
            category: String(r['المجموعة الرئيسية'] || r['التصنيف'] || r.category || 'عام'),
            brand: String(r['الماركة'] || r.brand || ''),
            warehouse: String(r['الفرع'] || settings.branchName || 'الفرع الرئيسي'),
            costPrice: Number(r['سعر الشراء'] || r.costPrice || 0),
            salePrice: Number(r['سعر البيع'] || r.salePrice || 0),
            stock: Number(r['الكمية'] || r['المخزون'] || r.stock || 0),
            minStock: Number(r['تنبيه الكمية'] || 5),
          });
          count++;
        }
        showToast(t(`تم استيراد ${count} صنف جديد إلى المخزون بنجاح`, `Imported ${count} products`));
      }
    } catch {
      showToast(t('تعذر قراءة ملف الإكسل', 'Failed to import file'), 'error');
    } finally {
      setImportingBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      {renderNavStrip()}
      <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
        <Upload className="w-5 h-5 text-blue-600" />
        {isOpeningImport ? t('استيراد كميات افتتاحية', 'Import Opening Stock') : t('استيراد بيانات الاصناف', 'Import Products')}
      </h1>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() =>
              isOpeningImport
                ? downloadXlsxTemplate('قالب-الكميات-الافتتاحية', 'كميات افتتاحية', ['SKU الباركود', 'الفرع', 'الكمية', 'السعر قبل الضريبة', 'رقم المخزن', 'تاريخ الانتهاء'], ['ELM-1001', settings.branchName || 'الفرع الرئيسي', 50, 100, 'WH-1', ''])
                : downloadXlsxTemplate('قالب-استيراد-الاصناف', 'الأصناف', ['اسم الصنف او الخدمة', 'الماركة', 'الوحدة', 'المجموعة الرئيسية', 'SKU الباركود', 'سعر الشراء', 'سعر البيع', 'الكمية', 'تنبيه الكمية'], ['صنف تجريبي', '', 'قطعة', 'عام', 'ELM-1001', 100, 150, 25, 5])
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {t('تنزيل ملف القالب (.xlsx)', 'Download Template')}
          </button>

          {canCreate && (
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Upload className="w-4 h-4" />
              {importingBusy ? t('جاري الاستيراد...', 'Importing...') : t('اختر ملف للاستيراد (.xlsx / .xls / .csv)', 'Choose File to Import')}
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkImport} className="hidden" />
            </label>
          )}
        </div>

        <button onClick={() => setShowInstructions((p) => !p)} className="text-xs font-black text-blue-700 flex items-center gap-1 cursor-pointer">
          <ChevronDown className={`w-4 h-4 ${showInstructions ? 'rotate-180' : ''}`} />
          {t('تعليمات الأعمدة المطلوبة (اضغط للعرض)', 'Column Instructions (Click to view)')}
        </button>

        {showInstructions && (
          <div className="bg-slate-50 rounded-xl p-4 text-xs text-slate-600 space-y-1.5">
            {isOpeningImport ? (
              <>
                <div className="font-black text-slate-800">الأعمدة الـ 6 المطلوبة لقالب الكميات الافتتاحية:</div>
                <div>1. <b>SKU الباركود</b> (مطلوب لمطابقة الصنف) — 2. <b>الفرع</b> — 3. <b>الكمية</b> — 4. <b>السعر قبل الضريبة</b> — 5. <b>رقم المخزن</b> — 6. <b>تاريخ الانتهاء</b></div>
              </>
            ) : (
              <>
                <div className="font-black text-slate-800">الأعمدة الأساسية لقالب استيراد الأصناف:</div>
                <div>1. <b>اسم الصنف او الخدمة</b> (مطلوب) — 2. <b>الماركة</b> — 3. <b>الوحدة</b> — 4. <b>المجموعة الرئيسية</b> — 5. <b>SKU الباركود</b> — 6. <b>سعر الشراء</b> — 7. <b>سعر البيع</b> — 8. <b>الكمية</b> — 9. <b>تنبيه الكمية</b></div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
