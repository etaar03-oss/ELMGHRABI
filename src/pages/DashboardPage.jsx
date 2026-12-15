import React from 'react';
import {
  TrendingUp,
  ShoppingBag,
  Wallet,
  AlertTriangle,
  ArrowUpRight,
  ShoppingCart,
  PackagePlus,
  FilePlus2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function DashboardPage({ onSelectTab }) {
  const { products, invoices, purchases, expenses, contacts, formatMoney, t } = useApp();

  const totalSales = invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0);
  const totalCollected = invoices.reduce((sum, inv) => sum + Number(inv.paidAmount || 0), 0);
  const totalPurchases = purchases.reduce((sum, p) => sum + Number(p.total || 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const netCashflow = totalCollected - totalExpenses;
  const lowStockProducts = products.filter(
    (p) => Number(p.stock) <= Number(p.minStock || 5) && Number(p.stock) < 900
  );

  const kpis = [
    {
      label: t('إجمالي المبيعات', 'Total Sales'),
      value: formatMoney(totalSales),
      sub: `${invoices.length} ${t('فاتورة مبيعات', 'invoices')}`,
      icon: TrendingUp,
      accent: 'from-blue-600 to-blue-500',
    },
    {
      label: t('إجمالي المشتريات', 'Total Purchases'),
      value: formatMoney(totalPurchases),
      sub: `${purchases.length} ${t('أمر شراء', 'purchase orders')}`,
      icon: ShoppingBag,
      accent: 'from-indigo-600 to-violet-500',
    },
    {
      label: t('صافي الخزينة (المحصل - المصروفات)', 'Net Treasury'),
      value: formatMoney(netCashflow),
      sub: `${t('المصروفات:', 'Expenses:')} ${formatMoney(totalExpenses)}`,
      icon: Wallet,
      accent: 'from-emerald-600 to-teal-500',
    },
    {
      label: t('تنبيهات نواقص المخزون', 'Low Stock Alerts'),
      value: `${lowStockProducts.length} ${t('صنف', 'items')}`,
      sub: `${products.length} ${t('إجمالي الأصناف', 'total products')}`,
      icon: AlertTriangle,
      accent: lowStockProducts.length > 0 ? 'from-amber-500 to-orange-500' : 'from-slate-600 to-slate-500',
    },
  ];

  const chartData = [
    { label: t('المبيعات', 'Sales'), value: totalSales, color: '#1d63ed' },
    { label: t('المحصل', 'Collected'), value: totalCollected, color: '#00b87c' },
    { label: t('المشتريات', 'Purchases'), value: totalPurchases, color: '#6366f1' },
    { label: t('المصروفات', 'Expenses'), value: totalExpenses, color: '#f43f5e' },
  ];
  const maxVal = Math.max(...chartData.map((d) => d.value), 1);

  return (
    <div className="space-y-6">
      {/* Quick Actions Banner */}
      <div className="rounded-3xl gradient-brand p-5 sm:p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg shadow-blue-500/15">
        <div>
          <h2 className="text-xl sm:text-2xl font-black">
            {t('مرحباً بك في لوحة تحكم ELMGHRABI', 'Welcome to ELMGHRABI Dashboard')}
          </h2>
          <p className="text-blue-100 text-xs sm:text-sm mt-1">
            {t(
              'نظرة شاملة وفورية على المبيعات، المخزون، الخزينة، وحسابات العملاء والموردين.',
              'Real-time overview of sales, inventory, treasury, and contacts.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onSelectTab('pos')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-blue-700 font-extrabold text-xs shadow-sm hover:bg-blue-50 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            {t('فاتورة كاشير جديدة', 'New POS Sale')}
          </button>
          <button
            onClick={() => onSelectTab('products')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs cursor-pointer"
          >
            <PackagePlus className="w-4 h-4" />
            {t('إضافة منتج', 'Add Product')}
          </button>
          <button
            onClick={() => onSelectTab('reports')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            {t('التقارير المالية', 'Reports')}
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => (
          <div key={idx} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-500">{kpi.label}</div>
                <div className="text-2xl font-black text-slate-900 mt-2">{kpi.value}</div>
                <div className="text-[11px] font-semibold text-slate-400 mt-1">{kpi.sub}</div>
              </div>
              <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${kpi.accent} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                <kpi.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts + Low Stock Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Financial Summary Bar Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
              {t('ملخص التدفقات المالية', 'Financial Overview')}
            </h3>
            <button
              onClick={() => onSelectTab('reports')}
              className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {t('عرض التفاصيل', 'Details')}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-4">
            {chartData.map((bar, idx) => {
              const pct = Math.max(4, Math.round((bar.value / maxVal) * 100));
              return (
                <div key={idx}>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-700">{bar.label}</span>
                    <span className="text-slate-900">{formatMoney(bar.value)}</span>
                  </div>
                  <div className="h-3.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: bar.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Low Stock & Quick Stats */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                {t('أصناف قاربت على النفاد', 'Low Stock Items')}
              </h3>
              <button
                onClick={() => onSelectTab('products')}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                {t('إدارة المخزون', 'Manage')}
              </button>
            </div>
            {lowStockProducts.length === 0 ? (
              <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-4 font-bold">
                {t('جميع المنتجات متوفرة بكميات آمنة في المخزون!', 'All products are well stocked!')}
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockProducts.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 border border-amber-200/70"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-800 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500">{p.sku} • {p.warehouse}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-black shrink-0">
                      {p.stock} {t('قطعة', 'left')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-600">
              <Users className="w-4 h-4 text-blue-600" />
              {t('العملاء والموردين المسجلين:', 'Registered Contacts:')}
            </span>
            <span className="font-black text-slate-900">{contacts.length}</span>
          </div>
        </div>
      </div>

      {/* Recent Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
            {t('أحدث فواتير المبيعات', 'Recent Sales Invoices')}
          </h3>
          <button
            onClick={() => onSelectTab('sales')}
            className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
          >
            {t('عرض كل الفواتير', 'View All')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('رقم الفاتورة', 'Invoice #')}</th>
                <th className="px-4 py-3 text-start">{t('العميل', 'Customer')}</th>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('طريقة الدفع', 'Payment')}</th>
                <th className="px-4 py-3 text-end">{t('الإجمالي', 'Total')}</th>
                <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.slice(0, 6).map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-extrabold text-blue-600">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">{inv.customerName}</td>
                  <td className="px-4 py-3 text-slate-500">{inv.date}</td>
                  <td className="px-4 py-3 text-slate-600">{inv.paymentMethod}</td>
                  <td className="px-4 py-3 text-end font-black text-slate-900">{formatMoney(inv.total)}</td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                        inv.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-700'
                          : inv.status === 'partial'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {inv.status === 'paid'
                        ? t('مدفوعة', 'Paid')
                        : inv.status === 'partial'
                        ? t('جزئي', 'Partial')
                        : t('آجل', 'Unpaid')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
