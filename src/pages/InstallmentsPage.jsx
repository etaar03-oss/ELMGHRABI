import React, { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  Plus,
  MessageCircle,
  Eye,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function InstallmentsPage() {
  const {
    installments,
    contacts,
    invoices,
    saveInstallmentPlan,
    collectInstallmentRow,
    removeInstallmentPlan,
    formatMoney,
    t,
  } = useApp();

  const [tab, setTab] = useState('contracts'); // 'contracts' | 'schedule' | 'create' | 'reports'
  const [selectedContract, setSelectedContract] = useState(null);

  const customers = contacts.filter((c) => c.type === 'customer');
  const [form, setForm] = useState({
    customerId: customers[0]?.id || '',
    invoiceNumber: invoices[0]?.invoiceNumber || '',
    description: '',
    totalAmount: 12000,
    downPayment: 2000,
    interestPct: 10,
    months: 6,
    startDate: new Date().toISOString().slice(0, 10),
  });

  const todayIso = new Date().toISOString().slice(0, 10);

  // Flatten all schedule rows for Due/Overdue tracking
  const allRows = installments.flatMap((plan) =>
    (plan.schedule || []).map((row) => ({
      ...row,
      planId: plan.id,
      customerName: plan.customerName,
      customerPhone: plan.customerPhone,
      invoiceNumber: plan.invoiceNumber,
      isOverdue: row.status !== 'paid' && row.dueDate < todayIso,
    }))
  );

  const totalContractsVal = installments.reduce((s, p) => s + Number(p.financedAmount || 0) + Number(p.downPayment || 0), 0);
  const totalPaidVal =
    installments.reduce((s, p) => s + Number(p.downPayment || 0), 0) +
    allRows.filter((r) => r.status === 'paid').reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalRemainingVal = allRows.filter((r) => r.status !== 'paid').reduce((s, r) => s + Number(r.amount || 0), 0);
  const overdueRows = allRows.filter((r) => r.isOverdue);

  // Preview calculation for New Plan form
  const principal = Math.max(0, Number(form.totalAmount || 0) - Number(form.downPayment || 0));
  const financedPreview = Math.round(principal * (1 + Number(form.interestPct || 0) / 100));
  const monthlyPreview = Math.round((financedPreview / Math.max(1, Number(form.months || 1))) * 100) / 100;

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === form.customerId);
    const months = Math.max(1, Number(form.months) || 6);
    const schedule = Array.from({ length: months }).map((_, idx) => {
      const d = new Date(form.startDate);
      d.setMonth(d.getMonth() + idx + 1);
      return {
        no: idx + 1,
        dueDate: d.toISOString().slice(0, 10),
        amount: monthlyPreview,
        status: 'pending',
        paidDate: '',
      };
    });

    await saveInstallmentPlan({
      customerId: form.customerId,
      customerName: cust ? cust.name : t('عميل تقسيط', 'Installment Customer'),
      customerPhone: cust?.phone || '01124158545',
      invoiceNumber: form.invoiceNumber || `INS-${Date.now().toString().slice(-4)}`,
      description: form.description || t('عقد بيع بالتقسيط', 'Installment Sale Contract'),
      totalAmount: Number(form.totalAmount || 0),
      downPayment: Number(form.downPayment || 0),
      interestPct: Number(form.interestPct || 0),
      financedAmount: financedPreview,
      months,
      monthlyAmount: monthlyPreview,
      startDate: form.startDate,
      schedule,
    });
    setTab('contracts');
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl gradient-brand-rtl p-5 sm:p-6 text-white flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2">
            <CalendarClock className="w-6 h-6" />
            {t('إدارة التقسيط والأقساط', 'Installments Management')}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            {t('تنظيم خطط التقسيط، متابعة الدفعات المجدولة، تنبيهات المتأخرات، والتحصيل الفوري.', 'Manage installment contracts, monthly schedules, overdue alerts, and collections.')}
          </p>
        </div>
        <button
          onClick={() => setTab('create')}
          className="px-4 py-2.5 rounded-xl bg-white text-blue-700 font-extrabold text-xs shadow-sm hover:bg-blue-50 flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t('إنشاء خطة تقسيط جديدة', 'New Installment Plan')}
        </button>
      </div>

      {/* 5 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
          <div className="text-[11px] font-bold text-slate-500">{t('عقود التقسيط', 'Contracts')}</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{installments.length}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
          <div className="text-[11px] font-bold text-slate-500">{t('إجمالي قيمة العقود', 'Total Value')}</div>
          <div className="text-xl font-black text-blue-600 mt-1">{formatMoney(totalContractsVal)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
          <div className="text-[11px] font-bold text-slate-500">{t('المحصّل فعلياً', 'Collected')}</div>
          <div className="text-xl font-black text-emerald-600 mt-1">{formatMoney(totalPaidVal)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
          <div className="text-[11px] font-bold text-slate-500">{t('الأقساط المتبقية', 'Remaining')}</div>
          <div className="text-xl font-black text-amber-600 mt-1">{formatMoney(totalRemainingVal)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-rose-200 bg-rose-50/40">
          <div className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> {t('أقساط متأخرة', 'Overdue')}
          </div>
          <div className="text-2xl font-black text-rose-600 mt-1">{overdueRows.length}</div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'contracts', label: t('عقود وخطط التقسيط', 'Installment Contracts') },
          { id: 'schedule', label: `${t('الدفعات المستحقة والمتأخرة', 'Due & Overdue')} (${allRows.filter((r) => r.status !== 'paid').length})` },
          { id: 'create', label: t('+ إنشاء خطة تقسيط', '+ Create Plan') },
          { id: 'reports', label: t('تقرير التحصيل', 'Collection Report') },
        ].map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              tab === tb.id ? 'gradient-brand-rtl text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Contracts List */}
      {tab === 'contracts' && (
        <div className="grid md:grid-cols-2 gap-4">
          {installments.map((plan) => {
            const paidCount = (plan.schedule || []).filter((r) => r.status === 'paid').length;
            const totalCount = (plan.schedule || []).length || 1;
            const pct = Math.round((paidCount / totalCount) * 100);
            return (
              <div key={plan.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-black text-base text-slate-900">{plan.customerName}</div>
                    <div className="text-xs text-slate-500">{plan.description} • <span className="font-mono text-blue-600">{plan.invoiceNumber}</span></div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${pct === 100 ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                    {paidCount} / {totalCount} {t('قسط مدفوع', 'paid')}
                  </span>
                </div>

                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full gradient-brand-rtl rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 rounded-xl p-2.5">
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold">{t('المقدم', 'Down Pay')}</div>
                    <div className="font-black text-slate-800">{formatMoney(plan.downPayment)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold">{t('القسط الشهري', 'Monthly')}</div>
                    <div className="font-black text-blue-600">{formatMoney(plan.monthlyAmount)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold">{t('الممول', 'Financed')}</div>
                    <div className="font-black text-emerald-700">{formatMoney(plan.financedAmount)}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => setSelectedContract(plan)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {t('عرض جدول الأقساط وتحصيل', 'View Schedule & Collect')}
                  </button>
                  <button
                    onClick={() => removeInstallmentPlan(plan.id)}
                    className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: Due & Overdue Installments Schedule */}
      {tab === 'schedule' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('العميل', 'Customer')}</th>
                <th className="px-4 py-3 text-center">{t('القسط', '#')}</th>
                <th className="px-4 py-3 text-start">{t('تاريخ الاستحقاق', 'Due Date')}</th>
                <th className="px-4 py-3 text-end">{t('قيمة القسط', 'Amount')}</th>
                <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                <th className="px-4 py-3 text-center">{t('تحصيل / تذكير', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allRows.map((row, idx) => (
                <tr key={`${row.planId}-${row.no}-${idx}`} className={row.isOverdue ? 'bg-rose-50/40' : ''}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{row.customerName}</td>
                  <td className="px-4 py-3 text-center font-mono font-bold">#{row.no}</td>
                  <td className="px-4 py-3 font-mono">{row.dueDate}</td>
                  <td className="px-4 py-3 text-end font-black">{formatMoney(row.amount)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${row.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : row.isOverdue ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                      {row.status === 'paid' ? t('مدفوع', 'Paid') : row.isOverdue ? t('متأخر', 'Overdue') : t('مستحق', 'Pending')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1.5">
                      {row.status !== 'paid' && (
                        <>
                          <button
                            onClick={() => collectInstallmentRow(row.planId, row.no)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {t('تحصيل', 'Collect')}
                          </button>
                          <a
                            href={`https://wa.me/${String(row.customerPhone || '201124158545').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`مرحباً ${row.customerName}، تذكير بموعد استحقاق القسط رقم ${row.no} بتاريخ ${row.dueDate} بقيمة ${formatMoney(row.amount)} — ELMGHRABI`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            {t('تذكير', 'Remind')}
                          </a>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: Create New Installment Plan */}
      {tab === 'create' && (
        <form onSubmit={handleCreatePlan} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs max-w-2xl space-y-4 text-xs">
          <h3 className="font-black text-base text-slate-900">{t('إنشاء خطة تقسيط جديدة للعميل', 'Create Customer Installment Plan')}</h3>
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('العميل *', 'Customer *')}</label>
              <select required value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('ربط برقم الفاتورة', 'Linked Invoice #')}</label>
              <input value={form.invoiceNumber} onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-600 mb-1">{t('بيان / وصف العقد', 'Contract Description')}</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={t('مثال: تقسيط جهاز كاشير + طابعة حرارية', 'e.g. POS Hardware Installment')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('إجمالي قيمة البيع *', 'Total Amount *')}</label>
              <input type="number" required value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('الدفعة المقدمة (المقدم)', 'Down Payment')}</label>
              <input type="number" value={form.downPayment} onChange={(e) => setForm({ ...form, downPayment: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('نسبة الفائدة / المرابحة (%)', 'Interest %')}</label>
              <input type="number" value={form.interestPct} onChange={(e) => setForm({ ...form, interestPct: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('عدد الأقساط (شهور)', 'Months')}</label>
              <select value={form.months} onChange={(e) => setForm({ ...form, months: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {[3, 6, 9, 12, 18, 24].map((m) => <option key={m} value={m}>{m} شهور</option>)}
              </select>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-slate-600 font-bold">{t('المبلغ المموّل بعد الفائدة:', 'Total Financed:')} <b>{formatMoney(financedPreview)}</b></div>
              <div className="text-emerald-800 font-black text-base mt-0.5">{t('قيمة القسط الشهري:', 'Monthly Installment:')} {formatMoney(monthlyPreview)}</div>
            </div>
            <button type="submit" className="px-6 py-3 rounded-xl gradient-brand-rtl text-white font-extrabold text-sm shadow-md cursor-pointer">
              {t('إنشاء العقد وجدولة الأقساط', 'Create Contract & Schedule')}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: Collection Report */}
      {tab === 'reports' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-black text-base">{t('تقرير التحصيل والمتأخرات للتقسيط', 'Installments Collection Report')}</h3>
            <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print">
              <Printer className="w-4 h-4 inline me-1" /> {t('طباعة', 'Print')}
            </button>
          </div>
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-emerald-700 font-bold">{t('إجمالي المحصل (مقدم + أقساط)', 'Total Collected')}</div>
              <div className="text-2xl font-black text-emerald-800 mt-1">{formatMoney(totalPaidVal)}</div>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-amber-700 font-bold">{t('إجمالي الأقساط المتبقية', 'Total Remaining')}</div>
              <div className="text-2xl font-black text-amber-800 mt-1">{formatMoney(totalRemainingVal)}</div>
            </div>
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
              <div className="text-rose-700 font-bold">{t('قيمة الأقساط المتأخرة', 'Overdue Amount')}</div>
              <div className="text-2xl font-black text-rose-700 mt-1">
                {formatMoney(overdueRows.reduce((s, r) => s + Number(r.amount || 0), 0))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contract Schedule Modal */}
      {selectedContract && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">{selectedContract.customerName}</h3>
                <div className="text-xs text-slate-500">{selectedContract.description} • {selectedContract.invoiceNumber}</div>
              </div>
              <button onClick={() => setSelectedContract(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 sticky top-0">
                  <tr>
                    <th className="px-3 py-2.5 text-center">#</th>
                    <th className="px-3 py-2.5 text-start">{t('تاريخ الاستحقاق', 'Due Date')}</th>
                    <th className="px-3 py-2.5 text-end">{t('المبلغ', 'Amount')}</th>
                    <th className="px-3 py-2.5 text-center">{t('الحالة', 'Status')}</th>
                    <th className="px-3 py-2.5 text-center">{t('تحصيل', 'Collect')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(installments.find((p) => p.id === selectedContract.id)?.schedule || []).map((row) => (
                    <tr key={row.no}>
                      <td className="px-3 py-2.5 text-center font-mono font-bold">{row.no}</td>
                      <td className="px-3 py-2.5 font-mono">{row.dueDate}</td>
                      <td className="px-3 py-2.5 text-end font-black">{formatMoney(row.amount)}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${row.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                          {row.status === 'paid' ? `${t('مدفوع', 'Paid')} (${row.paidDate})` : t('مستحق', 'Pending')}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {row.status !== 'paid' && (
                          <button
                            onClick={() => collectInstallmentRow(selectedContract.id, row.no)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                          >
                            {t('تحصيل الآن', 'Collect')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
