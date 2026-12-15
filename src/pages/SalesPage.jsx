import React, { useState } from 'react';
import { Printer, CheckCircle2, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal } from '../components/InvoiceReceiptModal';

export function SalesPage({ onSelectTab }) {
  const { invoices, updateInvoiceStatus, formatMoney, t } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const filtered = invoices.filter((inv) => {
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('بحث برقم الفاتورة أو العميل...', 'Search invoice # or customer...')}
              className="w-full ps-10 pe-4 py-2 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500"
            />
          </div>
          {['all', 'paid', 'partial', 'unpaid'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                statusFilter === st
                  ? 'gradient-brand text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {st === 'all'
                ? t('الكل', 'All')
                : st === 'paid'
                ? t('مدفوعة', 'Paid')
                : st === 'partial'
                ? t('جزئي', 'Partial')
                : t('آجل', 'Unpaid')}
            </button>
          ))}
        </div>
        <button
          onClick={() => onSelectTab('pos')}
          className="px-4 py-2.5 rounded-xl gradient-brand text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
        >
          {t('+ فاتورة جديدة (POS)', '+ New POS Invoice')}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('رقم الفاتورة', 'Invoice #')}</th>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('العميل', 'Customer')}</th>
                <th className="px-4 py-3 text-end">{t('الإجمالي', 'Total')}</th>
                <th className="px-4 py-3 text-end">{t('المدفوع', 'Paid')}</th>
                <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                <th className="px-4 py-3 text-center">{t('إجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-extrabold text-blue-600">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3 text-slate-500">{inv.date}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">{inv.customerName}</td>
                  <td className="px-4 py-3 text-end font-black">{formatMoney(inv.total)}</td>
                  <td className="px-4 py-3 text-end text-emerald-700 font-bold">{formatMoney(inv.paidAmount)}</td>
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
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => setSelectedInvoice(inv)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-bold cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        {t('طباعة', 'Print')}
                      </button>
                      {inv.status !== 'paid' && (
                        <button
                          onClick={() => updateInvoiceStatus(inv, inv.total, 'paid')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t('تحصيل', 'Mark Paid')}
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

      <InvoiceReceiptModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}
