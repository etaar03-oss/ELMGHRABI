import React, { useState } from 'react';
import { Printer, CheckCircle2, Search, Download, Filter, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal } from '../components/InvoiceReceiptModal';

export function SalesPage({ onSelectTab }) {
  const { invoices, settings, updateInvoiceStatus, formatMoney, t } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const filtered = invoices.filter((inv) => {
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter;
    const matchPay = paymentFilter === 'all' || inv.paymentMethod === paymentFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      (inv.invoiceNumber || '').toLowerCase().includes(q) ||
      (inv.customerName || '').toLowerCase().includes(q);
    return matchStatus && matchPay && matchQ;
  });

  const sumTotal = filtered.reduce((s, i) => s + Number(i.total || 0), 0);
  const sumPaid = filtered.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const sumDue = Math.max(0, sumTotal - sumPaid);

  const exportCsv = () => {
    const header = ['Invoice #', 'Date', 'Customer', 'Branch', 'Status', 'Method', 'Total', 'Paid', 'Due'];
    const rows = filtered.map((i) => [
      i.invoiceNumber,
      i.date,
      `"${i.customerName}"`,
      `"${i.branchName || settings.branchName}"`,
      i.status,
      `"${i.paymentMethod}"`,
      i.total,
      i.paidAmount,
      Math.max(0, Number(i.total) - Number(i.paidAmount || 0)),
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ELMGHRABI-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Exact Cash Cloud /sells Header + Collapsible Filter Card */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-black text-slate-900">{t('كل المبيعات والفواتير', 'All Sales & Invoices')}</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            {t('التصفية', 'Filters')}
          </button>
          <button
            onClick={() => onSelectTab('pos')}
            className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
          >
            {t('+ إضافة مبيعات (الكاشير)', '+ Add Sale (POS)')}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs grid sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('بحث برقم الفاتورة أو اسم العميل...', 'Search invoice # or customer...')}
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-blue-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none"
          >
            <option value="all">{t('حالة الدفع: الكل', 'Payment Status: All')}</option>
            <option value="paid">{t('مدفوعة', 'Paid')}</option>
            <option value="partial">{t('مدفوعة جزئياً', 'Partial')}</option>
            <option value="unpaid">{t('آجل / مستحقة', 'Due / Unpaid')}</option>
            <option value="quotation">{t('عرض سعر', 'Quotation')}</option>
            <option value="returned">{t('مرجع بيع', 'Returned')}</option>
          </select>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none"
          >
            <option value="all">{t('طريقة الدفع: الكل', 'Method: All')}</option>
            <option value="نقدي">{t('نقدي', 'Cash')}</option>
            <option value="بطاقة / شبكة">{t('بطاقة / شبكة', 'Card')}</option>
            <option value="تحويل بنكي">{t('تحويل بنكي', 'Bank Transfer')}</option>
            <option value="آجل">{t('آجل', 'Credit')}</option>
          </select>
        </div>
      )}

      {/* Cash Cloud DataTable Export Toolbar + 10-Column Table with Totals Footer */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-1.5">
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              {t('تصدير CSV / Excel', 'Export CSV / Excel')}
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-blue-600" />
              {t('طباعة الجدول', 'Print Table')}
            </button>
          </div>
          <span className="text-xs font-bold text-slate-400">
            {t(`عرض ${filtered.length} فاتورة`, `Showing ${filtered.length} invoices`)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-center">{t('خيار', 'Action')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة رقم.', 'Invoice #')}</th>
                <th className="px-3 py-3 text-start">{t('اسم العميل', 'Customer')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-center">{t('حالة الدفع', 'Status')}</th>
                <th className="px-3 py-3 text-start">{t('طريقة الدفع', 'Method')}</th>
                <th className="px-3 py-3 text-end">{t('المبلغ', 'Total')}</th>
                <th className="px-3 py-3 text-end">{t('مدفوعات المبيعات', 'Paid')}</th>
                <th className="px-3 py-3 text-end">{t('بيع مستحق', 'Due')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((inv) => {
                const due = Math.max(0, Number(inv.total || 0) - Number(inv.paidAmount || 0));
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                          title={t('طباعة', 'Print')}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        {inv.status !== 'paid' && inv.status !== 'returned' && (
                          <button
                            onClick={() => updateInvoiceStatus(inv, inv.total, 'paid')}
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            title={t('سند قبض / تحصيل', 'Mark Paid')}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {inv.status !== 'returned' && (
                          <button
                            onClick={() => updateInvoiceStatus(inv, 0, 'returned')}
                            className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                            title={t('مرجع مبيعات', 'Return')}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 font-mono">{inv.date}</td>
                    <td className="px-3 py-2.5 font-extrabold text-blue-600">{inv.invoiceNumber}</td>
                    <td className="px-3 py-2.5 font-bold text-slate-800">{inv.customerName}</td>
                    <td className="px-3 py-2.5 text-slate-500">{inv.branchName || settings.branchName}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          inv.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : inv.status === 'partial'
                            ? 'bg-amber-100 text-amber-700'
                            : inv.status === 'quotation'
                            ? 'bg-indigo-100 text-indigo-700'
                            : inv.status === 'returned'
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {inv.status === 'paid'
                          ? t('مدفوعة', 'Paid')
                          : inv.status === 'partial'
                          ? t('جزئي', 'Partial')
                          : inv.status === 'quotation'
                          ? t('عرض سعر', 'Quotation')
                          : inv.status === 'returned'
                          ? t('مرتجع', 'Returned')
                          : t('مستحقة', 'Due')}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{inv.paymentMethod}</td>
                    <td className="px-3 py-2.5 text-end font-black">{formatMoney(inv.total)}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-emerald-700">
                      {formatMoney(inv.paidAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-end font-bold text-rose-600">
                      {formatMoney(due)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {/* Cash Cloud Summary Footer Row (المجموع:) */}
            <tfoot className="bg-slate-100/90 font-black text-slate-900 border-t-2 border-slate-200">
              <tr>
                <td colSpan={7} className="px-4 py-3 text-start">
                  {t('المجموع:', 'Totals:')}
                </td>
                <td className="px-3 py-3 text-end text-blue-700">{formatMoney(sumTotal)}</td>
                <td className="px-3 py-3 text-end text-emerald-700">{formatMoney(sumPaid)}</td>
                <td className="px-3 py-3 text-end text-rose-700">{formatMoney(sumDue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <InvoiceReceiptModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}
