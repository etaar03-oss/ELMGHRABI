import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getBranchScope } from '../utils/branchAccess';
import { getProfitLossAccess } from '../utils/planAccess';

export function ReportsPage() {
  const { invoices, purchases, expenses, products, addonData, settings, plans, user, isSuperAdmin, isCompanyAdmin, hasPermission, formatMoney, t } = useApp();

  const [branchFilter, setBranchFilter] = useState('all');
  const allBranches = useMemo(() => {
    const s = new Set([settings?.branchName || 'الفرع الرئيسي']);
    (addonData?.branches || []).forEach((b) => b?.name && s.add(b.name));
    invoices.forEach((i) => (i.branch || i.branchName) && s.add(i.branch || i.branchName));
    return Array.from(s);
  }, [settings?.branchName, addonData?.branches, invoices]);

  const {
    showBranchFilter,
    canViewAllBranches,
    scopedBranchesList,
    effectiveBranchFilter,
    matchesBranch,
  } = getBranchScope({
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    allBranches,
    requestedBranch: branchFilter,
  });

  const plAccess = useMemo(
    () =>
      getProfitLossAccess({
        settings,
        plans,
        isSuperAdmin,
        isCompanyAdmin,
        hasPermission,
        showBranchFilter,
      }),
    [settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission, showBranchFilter]
  );

  const isTaxExempt = Boolean(settings?.taxExempt) || Number(settings?.vatRate ?? 0) === 0;
  const activeInvoices = invoices.filter(
    (i) => i.status !== 'returned' && i.status !== 'quotation' && i.status !== 'draft' && i.status !== 'proforma' && matchesBranch(i.branch || i.branchName)
  );
  const scopedPurchases = purchases.filter((p) => matchesBranch(p.branch));
  const scopedExpenses = expenses.filter((e) => matchesBranch(e.branch));
  const totalSales = activeInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const totalVat = isTaxExempt ? 0 : activeInvoices.reduce((s, i) => s + Number(i.vatAmount || 0), 0);
  const totalShipping = activeInvoices.reduce((s, i) => s + Number(i.shipping || 0), 0);
  const totalExtraFees = activeInvoices.reduce((s, i) => s + Number(i.serviceFee || i.extraCharges || i.extraService || 0), 0);
  const netSalesBeforeTax = Math.max(0, totalSales - totalVat - totalShipping - totalExtraFees);
  const totalPurchases = scopedPurchases.reduce((s, p) => s + Number(p.total || 0), 0);
  const totalExpenses = scopedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const prodCostById = {};
  const prodCostByName = {};
  products.forEach((p) => {
    prodCostById[p.id] = Number(p.costPrice || 0);
    if (p.name) prodCostByName[String(p.name).trim().toLowerCase()] = Number(p.costPrice || 0);
  });
  const totalCogs = Math.round(
    activeInvoices.reduce((sum, inv) => {
      return (
        sum +
        (inv.items || []).reduce((ls, it) => {
          const itemC = Number(it.costPrice || 0);
          const prodC = Number(prodCostById[it.productId] || prodCostByName[String(it.name || '').trim().toLowerCase()] || 0);
          const uc = itemC > 0 ? itemC : prodC;
          return ls + uc * Number(it.qty || 1);
        }, 0)
      );
    }, 0) * 100
  ) / 100;
  const inventoryCostValue = products.reduce(
    (s, p) => s + (p.stock < 900 ? Number(p.stock) * Number(p.costPrice || 0) : 0),
    0
  );
  const inventoryRetailValue = products.reduce(
    (s, p) => s + (p.stock < 900 ? Number(p.stock) * Number(p.salePrice || 0) : 0),
    0
  );
  const reLeaseRev = plAccess.canRealEstate
    ? (addonData?.realestate_collections || [])
        .filter((c) => matchesBranch(c.branch) && (c.kind === 'rent' || c.kind === 'reservation_deposit'))
        .reduce((s, c) => s + Number(c.amount || 0), 0)
    : 0;
  const reSaleProfit = plAccess.canRealEstate
    ? (addonData?.realestate_contracts || [])
        .filter((c) => matchesBranch(c.branch) && c.contractType === 'sale' && c.status !== 'cancelled')
        .reduce((s, c) => s + (Number(c.totalValue || 0) - Number(c.costBasis || 0)), 0)
    : 0;
  const realEstateNetRevenue = Math.round((reLeaseRev + reSaleProfit) * 100) / 100;

  const solMaintRev = plAccess.canSolar
    ? (addonData?.solar_collections || [])
        .filter((c) => matchesBranch(c.branch) && c.kind === 'maintenance')
        .reduce((s, c) => s + Number(c.amount || 0), 0)
    : 0;
  const solInstallProfit = plAccess.canSolar
    ? (addonData?.solar_projects || [])
        .filter((p) => matchesBranch(p.branch) && p.status !== 'cancelled')
        .reduce((s, p) => s + (Number(p.totalValue || 0) - Number(p.costBasis || 0)), 0)
    : 0;
  const solarNetRevenue = Math.round((solMaintRev + solInstallProfit) * 100) / 100;

  const salonsSvcAndRetail = plAccess.canSalons
    ? (addonData?.salon_checkouts || [])
        .filter((c) => matchesBranch(c.branch))
        .reduce(
          (s, c) =>
            s +
            Number(c.servicesTotal || 0) -
            Number(c.discount || 0) +
            (Number(c.suppliesTotal || 0) - Number(c.suppliesCogs || 0)) -
            Number(c.consumedCost || 0),
          0
        )
    : 0;
  const salonsPkgRev = plAccess.canSalons
    ? (addonData?.salon_collections || [])
        .filter((c) => matchesBranch(c.branch) && (c.kind === 'package' || c.kind === 'appointment_deposit'))
        .reduce((s, c) => s + Number(c.amount || 0), 0)
    : 0;
  const salonsNetRevenue = Math.round((salonsSvcAndRetail + salonsPkgRev) * 100) / 100;

  const grossProfit = Math.round((netSalesBeforeTax - totalCogs) * 100) / 100;
  const estimatedNetProfit = Math.round((grossProfit + totalShipping + realEstateNetRevenue + solarNetRevenue + salonsNetRevenue - totalExpenses) * 100) / 100;

  const exportCsv = () => {
    const header = ['Invoice Number', 'Date', 'Customer', 'Subtotal', 'VAT', 'Total', 'Status'];
    const rows = invoices.map((i) => [
      i.invoiceNumber,
      i.date,
      `"${i.customerName}"`,
      i.subtotal,
      i.vatAmount,
      i.total,
      i.status,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ELMGHRABI-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <p className="text-xs sm:text-sm text-slate-500 font-semibold">
          {t('تقارير الأرباح والخسائر والضرائب وتقييم المخزون الفورية.', 'Live Profit & Loss, VAT, and Inventory Valuation reports.')}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {showBranchFilter ? (
            <select
              value={effectiveBranchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
            >
              {canViewAllBranches && <option value="all">{t('كل الفروع', 'All Branches')}</option>}
              {scopedBranchesList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          ) : (
            <span className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700">
              {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
            </span>
          )}
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            {t('تصدير Excel / CSV', 'Export CSV')}
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand text-white text-xs font-extrabold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {t('طباعة التقرير', 'Print Report')}
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* P&L Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3">
          <h3 className="font-black text-base text-slate-900 border-b border-slate-100 pb-3">
            {t('قائمة الدخل (الأرباح والخسائر)', 'Profit & Loss Summary')}
          </h3>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">{t('إجمالي المبيعات (شامل الضريبة)', 'Gross Sales (incl. VAT)')}</span>
            <span className="font-bold">{formatMoney(totalSales)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">{t('صافي المبيعات قبل الضريبة', 'Net Sales (excl. VAT)')}</span>
            <span className="font-bold">{formatMoney(netSalesBeforeTax)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">{t('تكلفة البضاعة المباعة (COGS)', 'Cost of Goods Sold (COGS)')}</span>
            <span className="font-bold text-rose-600">- {formatMoney(totalCogs)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600 font-bold">{t('مجمل الربح', 'Gross Profit')}</span>
            <span className="font-black text-blue-600">{formatMoney(grossProfit)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">{t('إجمالي المشتريات المسجلة (مرجعي)', 'Total Purchases (Ref)')}</span>
            <span className="font-bold text-indigo-600">{formatMoney(totalPurchases)}</span>
          </div>
          {plAccess.canRealEstate && realEstateNetRevenue !== 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">{t('صافي إيرادات وأرباح العقارات', 'Real Estate Net Revenue')}</span>
              <span className="font-bold text-emerald-700">+ {formatMoney(realEstateNetRevenue)}</span>
            </div>
          )}
          {plAccess.canSolar && solarNetRevenue !== 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">{t('صافي أرباح وإيرادات الطاقة الشمسية', 'Solar Energy Net Revenue')}</span>
              <span className="font-bold text-amber-700">+ {formatMoney(solarNetRevenue)}</span>
            </div>
          )}
          {plAccess.canSalons && salonsNetRevenue !== 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">{t('صافي إيرادات الكوافير ومستلزماته', 'Salon & Beauty Net Revenue')}</span>
              <span className="font-bold text-rose-700">+ {formatMoney(salonsNetRevenue)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">{t('إجمالي المصروفات التشغيلية', 'Operating Expenses')}</span>
            <span className="font-bold text-rose-600">- {formatMoney(totalExpenses)}</span>
          </div>
          <div className="flex justify-between text-base font-black pt-3 border-t border-slate-100">
            <span>{t('صافي الربح التشغيلي التقديري', 'Estimated Operating Profit')}</span>
            <span className={estimatedNetProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
              {formatMoney(estimatedNetProfit)}
            </span>
          </div>
        </div>

        {/* Tax & Inventory Valuation */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-base text-slate-900 border-b border-slate-100 pb-3">
              {t('ملخص الإقرار الضريبي (VAT)', 'VAT Tax Summary')}
            </h3>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">{t('نسبة الضريبة المفعّلة', 'Configured VAT Rate')}</span>
              <span className="font-bold">{isTaxExempt ? t('معفى ضريبة (0%)', 'Tax Exempt (0%)') : `${settings.vatRate}%`}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">{t('ضريبة المخرجات المحصلة على الفواتير', 'Output VAT Collected')}</span>
              <span className="font-black text-blue-600">{formatMoney(totalVat)}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-base text-slate-900 border-b border-slate-100 pb-3">
              {t('تقييم المخزون الحالي', 'Inventory Valuation')}
            </h3>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">{t('قيمة المخزون بسعر التكلفة', 'Stock Value (Cost)')}</span>
              <span className="font-bold">{formatMoney(inventoryCostValue)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">{t('قيمة المخزون بسعر البيع', 'Stock Value (Retail)')}</span>
              <span className="font-black text-emerald-600">{formatMoney(inventoryRetailValue)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
