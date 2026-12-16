import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Package,
  AlertTriangle,
  Flame,
  ArrowLeftRight,
  CreditCard,
  Users,
  Percent,
  Activity,
  Filter,
  Printer,
  Plus,
  Trash2,
  Eye,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { buildAccountingSnapshot } from '../utils/accountingEngine';

const REPORTS_QUICK_NAV = [
  { id: 'stock-report', label: 'تقرير المخزون' },
  { id: 'stock-adjustment-report', label: 'تقرير الجرد المخزني' },
  { id: 'trending-products', label: 'الاصناف الشائعة' },
  { id: 'items-report', label: 'تقرير حركة الاصناف' },
  { id: 'purchase-payments-report', label: 'تقرير المدفوعات' },
  { id: 'sell-payments-report', label: 'تقرير المقبوضات' },
  { id: 'customer-group-report', label: 'تقرير مجموعات العملاء' },
  { id: 'tax-report', label: 'تقرير وملخص الضريبة' },
  { id: 'activity-log', label: 'سجل نشاطات الموظفين' },
];

export function AdditionalReportsSuitePage({ mode, onSelectTab }) {
  const {
    products,
    invoices,
    purchases,
    expenses,
    contacts,
    checks,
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

  const canManage = hasPermission('account.access') || hasPermission('settings.access') || user?.role === 'superadmin';
  const todayIso = new Date().toISOString().slice(0, 10);
  const yearStartIso = `${new Date().getFullYear()}-01-01`;

  const snapshot = useMemo(
    () => buildAccountingSnapshot({ addonData, invoices, purchases, expenses, products, contacts, checks, settings }),
    [addonData, invoices, purchases, expenses, products, contacts, checks, settings]
  );
  const { accounts } = snapshot;

  const branchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    return Array.from(s);
  }, [settings.branchName, addonData.branches]);

  const categoriesList = useMemo(() => {
    const s = new Set(['عام']);
    products.forEach((p) => p.category && s.add(p.category));
    return Array.from(s);
  }, [products]);

  const brandsList = useMemo(() => {
    const s = new Set();
    products.forEach((p) => p.brand && s.add(p.brand));
    return Array.from(s);
  }, [products]);

  // Shared filter states
  const [showFilters, setShowFilters] = useState(true);
  const [branch, setBranch] = useState('all');
  const [category, setCategory] = useState('all');
  const [brand, setBrand] = useState('all');
  const [dateFrom, setDateFrom] = useState(yearStartIso);
  const [dateTo, setDateTo] = useState(todayIso);
  const [partyFilter, setPartyFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [topCount, setTopCount] = useState(10);
  const [inspectObj, setInspectObj] = useState(null);

  // Tax Report states
  const [taxTab, setTaxTab] = useState('sales'); // 'purchases' | 'assets' | 'sales' | 'expenses' | 'payments'
  const [taxPayModal, setTaxPayModal] = useState(false);
  const [taxPayForm, setTaxPayForm] = useState({
    date: todayIso,
    description: 'سداد ضريبة القيمة المضافة — مصلحة الضرائب',
    paymentMethod: 'تحويل بنكي',
    accountId: accounts[0]?.id || 'acc-cash-main',
    amount: '',
  });

  // Activity Log states
  const [actUser, setActUser] = useState('all');
  const [actSubject, setActSubject] = useState('all');

  const renderQuickNav = () => (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print overflow-x-auto">
      {REPORTS_QUICK_NAV.map((r) => (
        <button
          key={r.id}
          onClick={() => onSelectTab?.(r.id)}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer whitespace-nowrap ${
            mode === r.id ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );

  // =========================================================================
  // 1. /reports/stock-report — تقرير المخزون (4 KPIs + 7 Cols)
  // =========================================================================
  if (mode === 'stock-report') {
    const fProds = products.filter(
      (p) =>
        (branch === 'all' || (p.warehouse || settings.branchName) === branch) &&
        (category === 'all' || (p.category || 'عام') === category) &&
        (brand === 'all' || (p.brand || '') === brand)
    );
    const valCost = fProds.reduce((s, p) => s + (Number(p.stock || 0) < 9000 ? Number(p.stock || 0) * Number(p.costPrice || 0) : 0), 0);
    const valSale = fProds.reduce((s, p) => s + (Number(p.stock || 0) < 9000 ? Number(p.stock || 0) * Number(p.salePrice || 0) : 0), 0);
    const potentialProfit = valSale - valCost;
    const marginPct = valSale > 0 ? ((potentialProfit / valSale) * 100).toFixed(1) : '0.0';
    const sumQty = fProds.reduce((s, p) => s + (Number(p.stock || 0) < 9000 ? Number(p.stock || 0) : 0), 0);

    return (
      <div className="space-y-4">
        {renderQuickNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-600" />
            {t('تقرير المخزون', 'Stock Report')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="تقرير-المخزون"
              sheetName="تقرير المخزون"
              headers={['SKU', 'الصنف', 'المجموعة الرئيسية', 'الفرع', 'سعر الشراء', 'سعر البيع', 'المخزون الحالي']}
              rows={fProds.map((p) => [p.sku, p.name, p.category || 'عام', p.warehouse || settings.branchName, p.costPrice || 0, p.salePrice || 0, p.stock || 0])}
            />
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Printer className="w-3.5 h-3.5" />
              {t('طباعة', 'Print')}
            </button>
          </div>
        </div>

        {/* Collapsible Filters */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-3 gap-3 no-print">
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="all">{t('الفرع: كل الفروع', 'Branch: All')}</option>
            {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="all">{t('اسم المجموعة: كل', 'Category: All')}</option>
            {categoriesList.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={brand} onChange={(e) => setBrand(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="all">{t('الماركة: كل', 'Brand: All')}</option>
            {brandsList.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
            <div className="text-[11px] font-bold text-slate-500">{t('مخزون اخر المدة (بسعر الشراء)', 'Closing Stock (By Purchase Price)')}</div>
            <div className="text-xl font-black text-slate-900 mt-1">{formatMoney(valCost)}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
            <div className="text-[11px] font-bold text-slate-500">{t('مخزون اخر المدة (بسعر البيع)', 'Closing Stock (By Sale Price)')}</div>
            <div className="text-xl font-black text-blue-700 mt-1">{formatMoney(valSale)}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-emerald-200">
            <div className="text-[11px] font-bold text-emerald-700">{t('الربح المحتمل', 'Potential Profit')}</div>
            <div className="text-xl font-black text-emerald-700 mt-1">{formatMoney(potentialProfit)}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-indigo-200">
            <div className="text-[11px] font-bold text-indigo-700">Profit Margin %</div>
            <div className="text-xl font-black text-indigo-700 mt-1">{marginPct}%</div>
          </div>
        </div>

        {/* 7-Column Table */}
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
              {fProds.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 text-center no-print">
                    <button onClick={() => onSelectTab?.('products')} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 text-[11px] font-bold cursor-pointer">{t('كرت الصنف', 'History')}</button>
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
            <tfoot className="bg-slate-100 font-black">
              <tr>
                <td colSpan={6} className="px-4 py-3">{t('المجموع:', 'Total:')}</td>
                <td className="px-4 py-3 text-center text-blue-700">{sumQty}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. /reports/stock-adjustment-report — تقرير الجرد المخزني
  // =========================================================================
  if (mode === 'stock-adjustment-report') {
    const adjs = (addonData.stock_adjustments || []).filter(
      (a) =>
        (branch === 'all' || a.branch === branch) &&
        (!dateFrom || (a.date || '') >= dateFrom) &&
        (!dateTo || (a.date || '') <= dateTo)
    );
    const sumNormal = adjs.filter((a) => a.adjType === 'عادي').reduce((s, a) => s + Number(a.total || 0), 0);
    const sumAbnormal = adjs.filter((a) => a.adjType !== 'عادي').reduce((s, a) => s + Number(a.total || 0), 0);
    const sumRecovered = adjs.reduce((s, a) => s + Number(a.recoveredAmount || 0), 0);

    return (
      <div className="space-y-4">
        {renderQuickNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            {t('تقرير الجرد المخزني', 'Stock Adjustment Report')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <select value={branch} onChange={(e) => setBranch(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
              <option value="all">{t('كل الفروع', 'All Branches')}</option>
              {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold" />
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold" />
            <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"><Printer className="w-3.5 h-3.5 inline me-1" />{t('طباعة', 'Print')}</button>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80"><div className="text-xs font-bold text-slate-500">{t('المجموع الطبيعي:', 'Total Normal:')}</div><div className="text-xl font-black text-amber-700 mt-1">{formatMoney(sumNormal)}</div></div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80"><div className="text-xs font-bold text-slate-500">{t('المجموع الغير طبيعي:', 'Total Abnormal:')}</div><div className="text-xl font-black text-rose-700 mt-1">{formatMoney(sumAbnormal)}</div></div>
          <div className="bg-white rounded-2xl p-4 border border-emerald-200"><div className="text-xs font-bold text-emerald-700">{t('الإجمالي المسترد (مكاسب | مخاسر):', 'Total Recovered:')}</div><div className="text-xl font-black text-emerald-700 mt-1">{formatMoney(sumRecovered)}</div></div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-black text-xs text-slate-700">{t('عمليات الجرد: المخزون التالف', 'Stock Adjustments Log')}</div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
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
              {adjs.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد عمليات جرد تالف في الفترة المحددة', 'No adjustments in period')}</td></tr>
              ) : (
                adjs.map((a) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2.5 font-mono">{a.date}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{a.refNo}</td>
                    <td className="px-3 py-2.5">{a.branch}</td>
                    <td className="px-3 py-2.5 text-center font-bold">{a.adjType}</td>
                    <td className="px-3 py-2.5 text-end font-black text-rose-700">{formatMoney(a.total)}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-emerald-700">{formatMoney(a.recoveredAmount)}</td>
                    <td className="px-3 py-2.5">{a.reason || '—'}</td>
                    <td className="px-3 py-2.5 text-center">{a.createdBy}</td>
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
  // 3. /reports/trending-products — الاصناف الشائعة (Dynamic Bar Chart)
  // =========================================================================
  if (mode === 'trending-products') {
    const qtyByProd = {};
    invoices
      .filter((i) => (branch === 'all' || (i.branch || settings.branchName) === branch) && (!dateFrom || (i.date || '') >= dateFrom) && (!dateTo || (i.date || '') <= dateTo))
      .forEach((inv) => {
        (inv.items || []).forEach((it) => {
          const k = it.name || 'صنف';
          qtyByProd[k] = (qtyByProd[k] || 0) + Number(it.qty || 1);
        });
      });
    const ranked = Object.entries(qtyByProd)
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, Number(topCount || 10));
    const maxQty = Math.max(1, ...ranked.map((r) => r.qty));

    return (
      <div className="space-y-4">
        {renderQuickNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            {t('الاصناف الشائعة', 'Trending Products')}
          </h1>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print">
            <Printer className="w-3.5 h-3.5 inline me-1" />{t('طباعة', 'Print')}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-4 gap-3 no-print">
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="all">{t('الفرع: الكل', 'Branch: All')}</option>
            {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          <input type="number" min="3" max="30" value={topCount} onChange={(e) => setTopCount(Number(e.target.value || 10))} placeholder={t('عدد الأصناف', 'Limit')} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-center" />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <div className="font-black text-sm text-slate-900">{t('الاصناف الأكثر شعبية (حسب إجمالي الوحدات المباعة)', 'Most Popular Products (Total Units Sold)')}</div>
          {ranked.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs font-bold">{t('لا توجد مبيعات في الفترة المحددة لعرض الرسم البياني', 'No sales data for chart')}</div>
          ) : (
            <div className="space-y-3">
              {ranked.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span className="text-slate-800">{i + 1}. {r.name}</span>
                    <span className="text-blue-700">{r.qty} {t('وحدة', 'units')}</span>
                  </div>
                  <div className="h-3.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full gradient-brand-rtl rounded-full transition-all duration-500" style={{ width: `${Math.max(8, (r.qty / maxQty) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. /reports/items-report — تقرير حركة الاصناف (15 Columns)
  // =========================================================================
  if (mode === 'items-report') {
    const prodMap = {};
    products.forEach((p) => { prodMap[p.id] = p; });
    const rows = [];
    invoices
      .filter((i) => (branch === 'all' || (i.branch || settings.branchName) === branch) && (!dateFrom || (i.date || '') >= dateFrom) && (!dateTo || (i.date || '') <= dateTo))
      .forEach((inv) => {
        (inv.items || []).forEach((it) => {
          const p = prodMap[it.productId] || {};
          const qty = Number(it.qty || 1);
          const sellPrice = Number(it.price || p.salePrice || 0);
          rows.push({
            name: it.name || p.name || 'صنف',
            sku: p.sku || '—',
            costPrice: Number(it.costPrice ?? p.costPrice ?? 0),
            sellDate: inv.date || todayIso,
            invoiceNo: inv.invoiceNumber || inv.id,
            customer: inv.customerName || 'عميل نقدي',
            branch: inv.branch || settings.branchName || 'الفرع الرئيسي',
            qty,
            sellPrice,
            subtotal: qty * sellPrice,
          });
        });
      });

    return (
      <div className="space-y-4">
        {renderQuickNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-blue-600" />
            {t('تقرير حركة الاصناف', 'Items Report')}
          </h1>
          <ExcelToolbar
            fileName="تقرير-حركة-الاصناف"
            sheetName="حركة الأصناف"
            headers={['صنف', 'SKU الباركود', 'سعر الشراء', 'تاريخ البيع', 'البيع', 'زبون', 'الفرع', 'كمية المبيعات', 'سعر البيع', 'المجموع']}
            rows={rows.map((r) => [r.name, r.sku, r.costPrice, r.sellDate, r.invoiceNo, r.customer, r.branch, r.qty, r.sellPrice, r.subtotal])}
          />
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('صنف', 'Product')}</th>
                <th className="px-3 py-3 text-start">SKU</th>
                <th className="px-3 py-3 text-end">{t('سعر الشراء', 'Cost')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ البيع', 'Sell Date')}</th>
                <th className="px-3 py-3 text-start">{t('البيع', 'Invoice')}</th>
                <th className="px-3 py-3 text-start">{t('زبون', 'Customer')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-center">{t('كمية المبيعات', 'Qty')}</th>
                <th className="px-3 py-3 text-end">{t('سعر البيع', 'Sell Price')}</th>
                <th className="px-3 py-3 text-end">{t('المجموع', 'Subtotal')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-extrabold">{r.name}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-500">{r.sku}</td>
                  <td className="px-3 py-2.5 text-end">{formatMoney(r.costPrice)}</td>
                  <td className="px-3 py-2.5 font-mono">{r.sellDate}</td>
                  <td className="px-3 py-2.5 font-mono text-blue-600">{r.invoiceNo}</td>
                  <td className="px-3 py-2.5">{r.customer}</td>
                  <td className="px-3 py-2.5">{r.branch}</td>
                  <td className="px-3 py-2.5 text-center font-black">{r.qty}</td>
                  <td className="px-3 py-2.5 text-end font-bold">{formatMoney(r.sellPrice)}</td>
                  <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(r.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5 & 6. /reports/purchase-payment-report & /reports/sell-payment-report
  // =========================================================================
  if (mode === 'purchase-payments-report' || mode === 'sell-payments-report') {
    const isSell = mode === 'sell-payments-report';
    const items = isSell
      ? invoices.filter((i) => Number(i.paidAmount || 0) > 0).map((i) => ({
          id: i.id,
          ref: `SP-${i.invoiceNumber || i.id.slice(-4)}`,
          date: i.date || todayIso,
          amount: Number(i.paidAmount || 0),
          party: i.customerName || 'عميل نقدي',
          group: 'عام',
          method: i.paymentMethod || 'نقدي',
          docRef: i.invoiceNumber || i.id,
        }))
      : purchases.filter((p) => Number(p.paidAmount ?? p.total ?? 0) > 0).map((p) => ({
          id: p.id,
          ref: `PP-${p.refNumber || p.id.slice(-4)}`,
          date: p.date || todayIso,
          amount: Number(p.paidAmount ?? p.total ?? 0),
          party: p.supplierName || 'مورد',
          group: '—',
          method: p.paymentMethod || 'نقدي',
          docRef: p.refNumber || p.id,
        }));

    const filtered = items.filter((x) => (!dateFrom || x.date >= dateFrom) && (!dateTo || x.date <= dateTo) && (methodFilter === 'all' || x.method === methodFilter));
    const sumAmt = filtered.reduce((s, x) => s + x.amount, 0);

    return (
      <div className="space-y-4">
        {renderQuickNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            {isSell ? t('تقرير المقبوضات', 'Sell Payment Report') : t('تقرير المدفوعات', 'Purchase Payment Report')}
          </h1>
          <ExcelToolbar
            fileName={isSell ? 'تقرير-المقبوضات' : 'تقرير-المدفوعات'}
            sheetName={isSell ? 'المقبوضات' : 'المدفوعات'}
            headers={['الرقم المرجعي', 'المدفوعة على', 'المبلغ المدفوع', isSell ? 'زبون' : 'المورد', 'طريقة الدفع', isSell ? 'المبيعات' : 'شراء']}
            rows={filtered.map((x) => [x.ref, x.date, x.amount, x.party, x.method, x.docRef])}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-3 gap-3 no-print">
          <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="all">{t('طريقة الدفع: الكل', 'Method: All')}</option>
            <option value="نقدي">نقدي</option>
            <option value="تحويل بنكي">تحويل بنكي</option>
            <option value="بطاقة / شبكة">بطاقة / شبكة</option>
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                <th className="px-3 py-3 text-start">{t('المدفوعة على', 'Paid On')}</th>
                <th className="px-3 py-3 text-end">{t('المبلغ المدفوع', 'Amount')}</th>
                <th className="px-3 py-3 text-start">{isSell ? t('زبون', 'Customer') : t('المورد', 'Supplier')}</th>
                <th className="px-3 py-3 text-center">{t('طريقة الدفع', 'Method')}</th>
                <th className="px-3 py-3 text-start">{isSell ? t('المبيعات', 'Sale') : t('شراء', 'Purchase')}</th>
                <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((x) => (
                <tr key={x.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{x.ref}</td>
                  <td className="px-3 py-2.5 font-mono">{x.date}</td>
                  <td className={`px-3 py-2.5 text-end font-black ${isSell ? 'text-emerald-700' : 'text-rose-700'}`}>{formatMoney(x.amount)}</td>
                  <td className="px-3 py-2.5 font-extrabold">{x.party}</td>
                  <td className="px-3 py-2.5 text-center">{x.method}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-600">{x.docRef}</td>
                  <td className="px-3 py-2.5 text-center no-print">
                    <button onClick={() => setInspectObj(x)} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold cursor-pointer"><Eye className="w-3 h-3 inline me-1" />{t('فحص', 'View')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-black">
              <tr>
                <td colSpan={2} className="px-3 py-3">{t('المجموع:', 'Total:')}</td>
                <td className="px-3 py-3 text-end text-blue-700">{formatMoney(sumAmt)}</td>
                <td colSpan={4} />
              </tr>
            </tfoot>
          </table>
        </div>

        {inspectObj && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-sm">{t('تفاصيل الدفعة', 'Payment Details')}</h3>
                <button onClick={() => setInspectObj(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="text-xs space-y-1.5 bg-slate-50 p-4 rounded-xl">
                <div className="flex justify-between"><span>المرجع:</span><span className="font-mono font-bold">{inspectObj.ref}</span></div>
                <div className="flex justify-between"><span>التاريخ:</span><span className="font-mono">{inspectObj.date}</span></div>
                <div className="flex justify-between"><span>الجهة:</span><span className="font-extrabold">{inspectObj.party}</span></div>
                <div className="flex justify-between"><span>المبلغ:</span><span className="font-black text-emerald-700">{formatMoney(inspectObj.amount)}</span></div>
                <div className="flex justify-between"><span>طريقة الدفع:</span><span>{inspectObj.method}</span></div>
              </div>
              <button onClick={() => setInspectObj(null)} className="w-full py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 7. /reports/customer-group — تقرير مجموعات العملاء
  // =========================================================================
  if (mode === 'customer-group-report') {
    const groupMap = {};
    invoices
      .filter((i) => (!dateFrom || (i.date || '') >= dateFrom) && (!dateTo || (i.date || '') <= dateTo))
      .forEach((inv) => {
        const cust = contacts.find((c) => c.name === inv.customerName);
        const grp = cust?.group || 'عملاء عامون';
        groupMap[grp] = (groupMap[grp] || 0) + Number(inv.total || 0);
      });
    const rows = Object.entries(groupMap).map(([grp, total]) => ({ grp, total }));

    return (
      <div className="space-y-4">
        {renderQuickNav()}
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600" />
          {t('تقرير مجموعات العملاء', 'Customer Groups Report')}
        </h1>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-start">{t('مجموعة العملاء', 'Customer Group')}</th>
                <th className="px-4 py-3 text-end">{t('اجمالي المبيعات', 'Total Sales')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{r.grp}</td>
                  <td className="px-4 py-3 text-end font-black text-emerald-700">{formatMoney(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 8. /reports/tax-report — تقرير وملخص الضريبة (ALL 5 Exact Cash Cloud Tabs!)
  // =========================================================================
  if (mode === 'tax-report') {
    const taxPayments = addonData.tax_payments || [];
    const salesTax = invoices.reduce((s, i) => s + Number(i.vatAmount || 0), 0);
    const purchTax = purchases.reduce((s, p) => s + Number(p.vatAmount || 0), 0);
    const paidTax = taxPayments.reduce((s, tp) => s + Number(tp.amount || 0), 0);
    const netTaxDue = salesTax - purchTax - paidTax;

    const handleSaveTaxPayment = async (e) => {
      e.preventDefault();
      if (!canManage) return showToast(t('ليس لديك صلاحية', 'No permission'), 'error');
      const amt = Number(taxPayForm.amount || 0);
      if (amt <= 0) return;
      await saveAddonRecord('tax_payments', {
        id: `taxpay-${Date.now()}`,
        ...taxPayForm,
        amount: amt,
        createdBy: user?.name || 'admin',
      });
      setTaxPayModal(false);
      setTaxPayForm({ ...taxPayForm, amount: '' });
      showToast(t('تم تسجيل مدفوعة الضريبة بنجاح', 'Tax payment recorded'));
    };

    const getAccName = (id) => accounts.find((a) => a.id === id)?.name || '—';

    return (
      <div className="space-y-4">
        {renderQuickNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Percent className="w-5 h-5 text-emerald-600" />
              {t('تقرير وملخص الضريبة', 'Tax Report')}
            </h1>
            <p className="text-xs text-slate-500">{t('تفاصيل الضريبة للفترة المحددة', 'Tax details for the selected period')}</p>
          </div>
          <div className="flex items-center gap-2 no-print">
            {canManage && (
              <button onClick={() => setTaxPayModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">
                <Plus className="w-3.5 h-3.5" />
                {t('إضافة مدفوعة ضريبة', 'Add Tax Payment')}
              </button>
            )}
            <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Printer className="w-3.5 h-3.5 inline me-1" />{t('طباعة', 'Print')}
            </button>
          </div>
        </div>

        {/* Summary KPI Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-slate-500">{t('الإجمالي (الإدخال - الإخراج - المصاريف - مدفوعات الضريبة)', 'Overall (Input - Output - Expense - Tax Payments)')}</div>
            <div className="text-sm font-black text-slate-700 mt-1">
              {t('الضرائب المحصلة - الضرائب المدفوعة - مدفوعات الضريبة:', 'Collected - Paid - Tax Payments:')}
            </div>
          </div>
          <div className={`text-2xl font-black ${netTaxDue >= 0 ? 'text-blue-700' : 'text-emerald-700'}`}>
            {formatMoney(netTaxDue)}
          </div>
        </div>

        {/* 5 Exact Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print">
          {[
            { id: 'purchases', label: 'ضريبة (المشتريات)' },
            { id: 'assets', label: 'ضريبة شراء أصول' },
            { id: 'sales', label: 'ضريبة (المبيعات)' },
            { id: 'expenses', label: 'ضريبة النفقات' },
            { id: 'payments', label: 'مدفوعات الضريبة' },
          ].map((tb) => (
            <button
              key={tb.id}
              onClick={() => setTaxTab(tb.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                taxTab === tb.id ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          {taxTab === 'sales' && (
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                  <th className="px-3 py-3 text-start">{t('الفاتورة رقم.', 'Invoice #')}</th>
                  <th className="px-3 py-3 text-start">{t('زبون', 'Customer')}</th>
                  <th className="px-3 py-3 text-end">{t('المبلغ', 'Total')}</th>
                  <th className="px-3 py-3 text-end">{t('قيمة الضريبة', 'Tax')}</th>
                  <th className="px-3 py-3 text-center">{t('طريقة الدفع', 'Method')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((i) => (
                  <tr key={i.id}>
                    <td className="px-3 py-2.5 font-mono">{i.date}</td>
                    <td className="px-3 py-2.5 font-mono text-blue-600">{i.invoiceNumber}</td>
                    <td className="px-3 py-2.5 font-bold">{i.customerName || 'عميل نقدي'}</td>
                    <td className="px-3 py-2.5 text-end font-bold">{formatMoney(i.total)}</td>
                    <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(i.vatAmount || 0)}</td>
                    <td className="px-3 py-2.5 text-center">{i.paymentMethod || 'نقدي'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {taxTab === 'purchases' && (
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                  <th className="px-3 py-3 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                  <th className="px-3 py-3 text-start">{t('المورد', 'Supplier')}</th>
                  <th className="px-3 py-3 text-end">{t('المبلغ', 'Total')}</th>
                  <th className="px-3 py-3 text-end">{t('الضريبة', 'Tax')}</th>
                  <th className="px-3 py-3 text-center">{t('طريقة الدفع', 'Method')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchases.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2.5 font-mono">{p.date}</td>
                    <td className="px-3 py-2.5 font-mono text-blue-600">{p.refNumber}</td>
                    <td className="px-3 py-2.5 font-bold">{p.supplierName}</td>
                    <td className="px-3 py-2.5 text-end font-bold">{formatMoney(p.total)}</td>
                    <td className="px-3 py-2.5 text-end font-black text-rose-700">{formatMoney(p.vatAmount || 0)}</td>
                    <td className="px-3 py-2.5 text-center">{p.paymentMethod || 'نقدي'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {taxTab === 'payments' && (
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                  <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                  <th className="px-3 py-3 text-start">{t('الوصف / جهة الدفع', 'Description')}</th>
                  <th className="px-3 py-3 text-center">{t('طريقة الدفع', 'Method')}</th>
                  <th className="px-3 py-3 text-start">{t('الحساب المرتبط بالمبلغ', 'Account')}</th>
                  <th className="px-3 py-3 text-end">{t('المبلغ المدفوع', 'Paid')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {taxPayments.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد مدفوعات ضريبة مسجلة', 'No tax payments yet')}</td></tr>
                ) : (
                  taxPayments.map((tp) => (
                    <tr key={tp.id}>
                      <td className="px-3 py-2.5 text-center no-print">
                        {canManage && <button onClick={() => removeAddonRecord('tax_payments', tp.id)} className="p-1 rounded bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>}
                      </td>
                      <td className="px-3 py-2.5 font-mono">{tp.date}</td>
                      <td className="px-3 py-2.5 font-bold">{tp.description}</td>
                      <td className="px-3 py-2.5 text-center">{tp.paymentMethod}</td>
                      <td className="px-3 py-2.5 font-bold text-blue-700">{getAccName(tp.accountId)}</td>
                      <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(tp.amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {(taxTab === 'assets' || taxTab === 'expenses') && (
            <div className="p-8 text-center text-slate-400 text-xs font-bold">
              {taxTab === 'expenses'
                ? t(`إجمالي المصروفات المسجلة: ${formatMoney(expenses.reduce((s, e) => s + Number(e.amount || 0), 0))} — لا توجد ضرائب مضافة عليها`, 'No tax on expenses')
                : t('لا توجد مشتريات أصول ثابتة خاضعة للضريبة في الفترة المحددة', 'No asset purchase taxes in period')}
            </div>
          )}
        </div>

        {/* Add Tax Payment Modal */}
        {taxPayModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{t('إضافة مدفوعة ضريبة', 'Add Tax Payment')}</h3>
                <button onClick={() => setTaxPayModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveTaxPayment} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('تاريخ:*', 'Date:*')}</label>
                  <input type="date" required value={taxPayForm.date} onChange={(e) => setTaxPayForm({ ...taxPayForm, date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الوصف / جهة الدفع:', 'Description:')}</label>
                  <input value={taxPayForm.description} onChange={(e) => setTaxPayForm({ ...taxPayForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('طريقة الدفع:*', 'Payment Method:*')}</label>
                  <select value={taxPayForm.paymentMethod} onChange={(e) => setTaxPayForm({ ...taxPayForm, paymentMethod: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                    <option value="تحويل بنكي">تحويل بنكي</option>
                    <option value="نقدي">نقدي</option>
                    <option value="شيك">شيك</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الحساب المرتبط بالمبلغ:*', 'Linked Account:*')}</label>
                  <select value={taxPayForm.accountId} onChange={(e) => setTaxPayForm({ ...taxPayForm, accountId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                    {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('المبلغ المدفوع:*', 'Amount:*')}</label>
                  <input type="number" required min="0.01" step="0.01" value={taxPayForm.amount} onChange={(e) => setTaxPayForm({ ...taxPayForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold" />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setTaxPayModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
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
  // 9. /reports/activity-log — سجل نشاطات الموظفين (5 Exact Columns + Printable)
  // =========================================================================
  const logs = useMemo(() => {
    const list = [];
    invoices.forEach((i) =>
      list.push({
        date: i.date || todayIso,
        subject: 'فاتورة مبيعات',
        action: 'إضافة',
        by: i.cashier || i.createdBy || 'الكاشير',
        note: `فاتورة رقم ${i.invoiceNumber} — العميل: ${i.customerName || 'نقدي'} — الإجمالي: ${formatMoney(i.total)}`,
      })
    );
    purchases.forEach((p) =>
      list.push({
        date: p.date || todayIso,
        subject: 'فاتورة مشتريات',
        action: 'إضافة',
        by: p.createdBy || 'المشتريات',
        note: `مرجع ${p.refNumber || p.id} — المورد: ${p.supplierName} — الإجمالي: ${formatMoney(p.total)}`,
      })
    );
    expenses.forEach((e) =>
      list.push({
        date: e.date || todayIso,
        subject: 'مصروف',
        action: 'إضافة',
        by: e.createdBy || 'الإدارة',
        note: `${e.category}: ${e.title || ''} — ${formatMoney(e.amount)}`,
      })
    );
    (addonData.vouchers || []).forEach((v) =>
      list.push({
        date: v.date || todayIso,
        subject: 'سند مالي',
        action: 'إضافة',
        by: v.createdBy || 'الإدارة',
        note: `${v.voucherNo} — ${v.partyName} — ${formatMoney(v.amount)}`,
      })
    );
    return list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [invoices, purchases, expenses, addonData.vouchers, todayIso, formatMoney]);

  const actUsers = Array.from(new Set(logs.map((l) => l.by)));
  const actSubjects = Array.from(new Set(logs.map((l) => l.subject)));
  const filteredLogs = logs.filter(
    (l) =>
      (actUser === 'all' || l.by === actUser) &&
      (actSubject === 'all' || l.subject === actSubject) &&
      (!dateFrom || l.date >= dateFrom) &&
      (!dateTo || l.date <= dateTo)
  );

  return (
    <div className="space-y-4">
      {renderQuickNav()}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-600" />
          {t('سجل نشاطات الموظفين', 'Activity Log')}
        </h1>
        <div className="flex items-center gap-2 no-print">
          <ExcelToolbar
            fileName="سجل-نشاطات-الموظفين"
            sheetName="سجل النشاطات"
            headers={['تاريخ', 'نوع الموضوع', 'خيار', 'بواسطة', 'ملاحظة']}
            rows={filteredLogs.map((l) => [l.date, l.subject, l.action, l.by, l.note])}
          />
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            <Printer className="w-3.5 h-3.5" />
            {t('طباعة السجل', 'Print Log')}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-4 gap-3 no-print">
        <select value={actUser} onChange={(e) => setActUser(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
          <option value="all">{t('بواسطة: الكل', 'By: All')}</option>
          {actUsers.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <select value={actSubject} onChange={(e) => setActSubject(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
          <option value="all">{t('نوع الموضوع: الكل', 'Subject: All')}</option>
          {actSubjects.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
              <th className="px-3 py-3 text-start">{t('نوع الموضوع', 'Subject Type')}</th>
              <th className="px-3 py-3 text-center">{t('خيار', 'Action')}</th>
              <th className="px-3 py-3 text-start">{t('بواسطة', 'By')}</th>
              <th className="px-3 py-3 text-start">{t('ملاحظة', 'Note')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLogs.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد نشاطات مسجلة في الفترة المحددة', 'No activity logs')}</td></tr>
            ) : (
              filteredLogs.map((l, i) => (
                <tr key={i} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap">{l.date}</td>
                  <td className="px-3 py-2.5 font-extrabold text-slate-800">{l.subject}</td>
                  <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">{l.action}</span></td>
                  <td className="px-3 py-2.5 font-bold text-slate-700">{l.by}</td>
                  <td className="px-3 py-2.5 text-slate-600">{l.note}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
