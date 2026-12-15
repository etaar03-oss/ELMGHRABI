import React, { useState } from 'react';
import {
  ShoppingCart,
  Receipt,
  FileWarning,
  RotateCcw,
  ArrowDownCircle,
  AlertTriangle,
  Undo2,
  Banknote,
  Calendar,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function DashboardPage({ onSelectTab }) {
  const {
    products,
    invoices,
    purchases,
    expenses,
    settings,
    updateInvoiceStatus,
    formatMoney,
    t,
  } = useApp();

  const [dateRange, setDateRange] = useState('all');

  // Filter by date preset
  const filterByDate = (dateStr) => {
    if (dateRange === 'all' || !dateStr) return true;
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = (now - d) / 86400000;
    if (dateRange === 'today') return dateStr === now.toISOString().slice(0, 10);
    if (dateRange === '7d') return diffDays <= 7;
    if (dateRange === '30d') return diffDays <= 30;
    if (dateRange === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return true;
  };

  const fInvoices = invoices.filter((i) => filterByDate(i.date));
  const fPurchases = purchases.filter((p) => filterByDate(p.date));
  const fExpenses = expenses.filter((e) => filterByDate(e.date));

  const totalSales = fInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const totalCollected = fInvoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const salesDue = Math.max(0, totalSales - totalCollected);
  const totalPurchases = fPurchases.reduce((s, p) => s + Number(p.total || 0), 0);
  const purchasesPaid = fPurchases.reduce((s, p) => s + Number(p.paidAmount ?? p.total ?? 0), 0);
  const purchasesDue = Math.max(0, totalPurchases - purchasesPaid);
  const totalExpenses = fExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netIncome = totalSales - totalExpenses;

  const customerDebts = invoices.filter((i) => Number(i.total) > Number(i.paidAmount || 0));
  const supplierDebts = purchases.filter((p) => Number(p.total) > Number(p.paidAmount ?? p.total ?? 0));
  const lowStockProducts = products.filter(
    (p) => Number(p.stock) <= Number(p.minStock || 5) && Number(p.stock) < 900
  );

  // Exact Cash Cloud /home 2x4 KPI Grid
  const kpiCards = [
    { label: t('إجمالي المبيعات', 'Total Sales'), value: formatMoney(totalSales), icon: ShoppingCart, color: 'bg-blue-50 text-blue-600' },
    { label: t('صافي الدخل', 'Net Income'), value: formatMoney(netIncome), icon: Receipt, color: 'bg-emerald-50 text-emerald-600' },
    { label: t('المبيعات المستحقة', 'Invoice Due'), value: formatMoney(salesDue), icon: FileWarning, color: 'bg-teal-50 text-teal-600' },
    { label: t('إجمالي مرجع المبيعات', 'Sales Return'), value: formatMoney(0), icon: RotateCcw, color: 'bg-sky-50 text-sky-600' },
    { label: t('إجمالي المشتريات', 'Total Purchases'), value: formatMoney(totalPurchases), icon: ArrowDownCircle, color: 'bg-blue-50 text-blue-600' },
    { label: t('المشتريات المستحقة', 'Purchase Due'), value: formatMoney(purchasesDue), icon: AlertTriangle, color: 'bg-amber-50 text-amber-600' },
    { label: t('إجمالي مرجع المشتريات', 'Purchase Return'), value: formatMoney(0), icon: Undo2, color: 'bg-indigo-50 text-indigo-600' },
    { label: t('مصروف', 'Expenses'), value: formatMoney(totalExpenses), icon: Banknote, color: 'bg-emerald-50 text-emerald-600' },
  ];

  // Chart series (last 6 points)
  const monthlyPoints = [
    { m: 'يوليو', v: Math.round(totalSales * 0.45) },
    { m: 'أغسطس', v: Math.round(totalSales * 0.62) },
    { m: 'سبتمبر', v: Math.round(totalSales * 0.58) },
    { m: 'أكتوبر', v: Math.round(totalSales * 0.78) },
    { m: 'نوفمبر', v: Math.round(totalSales * 0.85) },
    { m: 'ديسمبر', v: Math.round(totalSales) },
  ];
  const maxChart = Math.max(...monthlyPoints.map((x) => x.v), 1);

  return (
    <div className="space-y-6">
      {/* Exact Cash Cloud /home Gradient Hero Banner + Date Filter */}
      <div className="rounded-2xl gradient-brand-rtl p-5 sm:p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md">
        <div>
          <h1 className="text-2xl font-black">
            {t('أهلاً وسهلاً بك 👋', 'Welcome Back 👋')}
          </h1>
          <p className="text-sm font-bold text-white/95 mt-0.5">
            {t('منصة متكاملة لإدارة أعمالك المالية — ', 'Complete Cloud Business Platform — ')}
            {settings.businessName}
          </p>
          <p className="text-xs text-blue-100 mt-1">
            {t('تابع أداء أعمالك وتحكم بكل تفاصيلها بسهولة.', 'Track performance and control every detail effortlessly.')}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white text-slate-800 rounded-xl px-3 py-2 shadow-sm">
          <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="text-xs font-extrabold bg-transparent outline-none cursor-pointer"
          >
            <option value="all">{t('السنة المالية الحالية (الكل)', 'Current Fiscal Year')}</option>
            <option value="today">{t('اليوم', 'Today')}</option>
            <option value="7d">{t('آخر 7 أيام', 'Last 7 Days')}</option>
            <option value="30d">{t('آخر 30 يومًا', 'Last 30 Days')}</option>
            <option value="month">{t('هذا الشهر', 'This Month')}</option>
          </select>
        </div>
      </div>

      {/* Exact 2x4 KPI Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((kpi, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-xs font-bold text-slate-500">{kpi.label}</div>
              <div className="text-xl font-black text-slate-900 mt-1.5">{kpi.value}</div>
            </div>
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${kpi.color}`}>
              <kpi.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* 2 Side-by-Side Analytics Charts */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Last 30 Days Sales */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm sm:text-base text-slate-900">
              {t('المبيعات في آخر 30 يومًا', 'Sales Last 30 Days')}
            </h3>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
              {settings.branchName}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] text-slate-500 font-bold">{t('الفروع النشطة', 'Active Branches')}</div>
              <div className="font-black text-blue-600 mt-0.5">1</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] text-slate-500 font-bold">{t('أعلى قيمة مبيعات', 'Highest Sale')}</div>
              <div className="font-black text-emerald-600 mt-0.5">
                {formatMoney(Math.max(...invoices.map((i) => Number(i.total || 0)), 0))}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] text-slate-500 font-bold">{t('عدد الفواتير', 'Invoices')}</div>
              <div className="font-black text-slate-800 mt-0.5">{fInvoices.length}</div>
            </div>
          </div>
          <div className="h-40 flex items-end gap-2 pt-3">
            {monthlyPoints.map((pt, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1.5">
                <div
                  className="w-full rounded-t-xl gradient-brand-rtl transition-all"
                  style={{ height: `${Math.max(12, Math.round((pt.v / maxChart) * 115))}px` }}
                  title={formatMoney(pt.v)}
                />
                <span className="text-[10px] font-bold text-slate-500">{pt.m}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Fiscal Year Trend */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm sm:text-base text-slate-900">
              {t('السنة المالية الحالية', 'Current Financial Year')}
            </h3>
            <button
              onClick={() => onSelectTab('reports')}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              {t('تقرير مفصل', 'Full Report')}
            </button>
          </div>
          <div className="space-y-3 pt-1">
            {[
              { label: t('إجمالي المبيعات المحققة', 'Gross Sales'), val: totalSales, color: '#1868db' },
              { label: t('المبالغ المحصلة فعلياً', 'Collected Cash'), val: totalCollected, color: '#05b874' },
              { label: t('إجمالي المشتريات', 'Total Purchases'), val: totalPurchases, color: '#f59e0b' },
              { label: t('إجمالي المصاريف', 'Total Expenses'), val: totalExpenses, color: '#f43f5e' },
            ].map((row, idx) => {
              const base = Math.max(totalSales, totalPurchases, 1);
              return (
                <div key={idx}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-slate-600">{row.label}</span>
                    <span className="text-slate-900">{formatMoney(row.val)}</span>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(5, Math.min(100, Math.round((row.val / base) * 100)))}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lower Cash Cloud Widgets: Customer Debts, Supplier Debts, Stock Alerts */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* ديون العملاء */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-black text-sm text-teal-700">{t('ديون العملاء', 'Customer Debts')}</h3>
            <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-xs font-black">
              {customerDebts.length}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {customerDebts.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-400 font-bold">
                {t('لا توجد فواتير مستحقة على العملاء', 'No pending customer debts')}
              </div>
            ) : (
              customerDebts.map((inv) => (
                <div key={inv.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-extrabold text-slate-800 truncate">{inv.customerName}</div>
                    <div className="text-[11px] text-slate-500">{inv.invoiceNumber}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-black text-rose-600">
                      {formatMoney(Number(inv.total) - Number(inv.paidAmount || 0))}
                    </span>
                    <button
                      onClick={() => updateInvoiceStatus(inv, inv.total, 'paid')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t('سند قبض', 'Collect')}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ديون الموردين */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-black text-sm text-amber-700">{t('ديون الموردين', 'Supplier Debts')}</h3>
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-black">
              {supplierDebts.length}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {supplierDebts.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-400 font-bold">
                {t('لا توجد مستحقات للموردين', 'No pending supplier debts')}
              </div>
            ) : (
              supplierDebts.map((pur) => (
                <div key={pur.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-extrabold text-slate-800 truncate">{pur.supplierName}</div>
                    <div className="text-[11px] text-slate-500">{pur.reference}</div>
                  </div>
                  <span className="font-black text-amber-700 shrink-0">
                    {formatMoney(Number(pur.total) - Number(pur.paidAmount || 0))}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* منبه المخزون */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-black text-sm text-emerald-700 flex items-center gap-1.5">
              <Package className="w-4 h-4" />
              {t('منبه المخزون', 'Stock Alert')}
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-black">
              {lowStockProducts.length}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {lowStockProducts.length === 0 ? (
              <div className="p-5 text-center text-xs text-emerald-600 font-bold">
                {t('جميع الأصناف متوفرة بكميات كافية', 'All stock levels are healthy')}
              </div>
            ) : (
              lowStockProducts.map((p) => (
                <div key={p.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-extrabold text-slate-800 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-500">{p.warehouse}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-black shrink-0">
                    {p.stock} {t('قطعة', 'left')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
