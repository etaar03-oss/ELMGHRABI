import React, { useState, useMemo } from 'react';
import {
  ClipboardCheck,
  Printer,
  FileSpreadsheet,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Users,
  Package,
  Scale,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

export function AuditReconciliationReportPage() {
  const {
    invoices,
    purchases,
    expenses,
    installments,
    products,
    addonData,
    settings,
    user,
    formatMoney,
    t,
  } = useApp();

  const todayStr = new Date().toISOString().slice(0, 10);
  const firstOfMonth = `${todayStr.slice(0, 7)}-01`;

  const [dateFrom, setDateFrom] = useState(firstOfMonth);
  const [dateTo, setDateTo] = useState(todayStr);
  const [activeSection, setActiveSection] = useState('summary'); // summary | staff | ledger | inventory
  const [ledgerType, setLedgerType] = useState('all'); // all | in | out
  const [searchQ, setSearchQ] = useState('');

  const inRange = (d) => {
    const dt = String(d || '').slice(0, 10);
    if (!dt) return true;
    if (dateFrom && dt < dateFrom) return false;
    if (dateTo && dt > dateTo) return false;
    return true;
  };

  // --- Filtered Sources ---
  const filtInvoices = useMemo(
    () => invoices.filter((i) => i.status !== 'returned' && i.status !== 'quotation' && inRange(i.date)),
    [invoices, dateFrom, dateTo]
  );
  const filtPurchases = useMemo(
    () => purchases.filter((p) => inRange(p.date)),
    [purchases, dateFrom, dateTo]
  );
  const filtExpenses = useMemo(
    () => expenses.filter((e) => inRange(e.date)),
    [expenses, dateFrom, dateTo]
  );

  const hrEmployees = addonData?.hr_employees || [];
  const hrAttendance = useMemo(
    () => (addonData?.hr_attendance || []).filter((a) => inRange(a.date)),
    [addonData?.hr_attendance, dateFrom, dateTo]
  );
  const hrAdvances = useMemo(
    () => (addonData?.hr_advances || []).filter((a) => inRange(a.date)),
    [addonData?.hr_advances, dateFrom, dateTo]
  );
  const hrAdjustments = useMemo(
    () => (addonData?.hr_adjustments || []).filter((a) => inRange(a.date)),
    [addonData?.hr_adjustments, dateFrom, dateTo]
  );
  const hrPayroll = useMemo(
    () => (addonData?.hr_payroll || []).filter((p) => inRange(p.paidDate)),
    [addonData?.hr_payroll, dateFrom, dateTo]
  );

  // Installment collections in range
  const installmentReceipts = useMemo(() => {
    const list = [];
    (installments || []).forEach((plan) => {
      (plan.schedule || []).forEach((row) => {
        if (row.status === 'paid' && inRange(row.paidDate || row.dueDate)) {
          list.push({
            date: row.paidDate || row.dueDate,
            customerName: plan.customerName,
            invoiceNumber: plan.invoiceNumber,
            no: row.no,
            amount: Number(row.amount || 0),
          });
        }
      });
    });
    return list;
  }, [installments, dateFrom, dateTo]);

  // --- Totals Calculation ---
  const salesTotalBilled = filtInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const salesCollected = filtInvoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const salesRemainingDue = Math.max(0, salesTotalBilled - salesCollected);
  const installmentsCollected = installmentReceipts.reduce((s, r) => s + r.amount, 0);
  const totalReceiptsIn = Math.round((salesCollected + installmentsCollected) * 100) / 100;

  // Separate HR-generated expenses from general expenses to avoid double counting in cash-out!
  const generalExpensesOnly = filtExpenses.filter(
    (e) =>
      !(e.category || '').includes('سلف ورواتب') &&
      !(e.category || '').includes('رواتب وأجور')
  );
  const purchasesPaid = filtPurchases.reduce((s, p) => s + Number(p.paidAmount ?? p.total ?? 0), 0);
  const generalExpensesTotal = generalExpensesOnly.reduce((s, e) => s + Number(e.amount || 0), 0);
  const salariesDisbursedTotal = hrPayroll.reduce((s, p) => s + Number(p.netPaid || 0), 0);
  const advancesDisbursedTotal = hrAdvances.reduce((s, a) => s + Number(a.amount || 0), 0);

  const totalDisbursementsOut =
    Math.round((purchasesPaid + generalExpensesTotal + salariesDisbursedTotal + advancesDisbursedTotal) * 100) / 100;

  const netCashAudit = Math.round((totalReceiptsIn - totalDisbursementsOut) * 100) / 100;

  // Inventory Valuation (الجرد المخزني)
  const inventoryCostValue = products.reduce(
    (s, p) => s + Math.max(0, Number(p.stock || 0)) * Number(p.costPrice || 0),
    0
  );
  const inventorySaleValue = products.reduce(
    (s, p) => s + Math.max(0, Number(p.stock || 0)) * Number(p.salePrice || 0),
    0
  );
  const totalStockUnits = products.reduce((s, p) => s + Math.max(0, Number(p.stock || 0)), 0);

  // Per-Employee Full Reconciliation Table
  const staffAuditRows = useMemo(() => {
    return hrEmployees.map((emp) => {
      const att = hrAttendance.filter((a) => a.employeeId === emp.id);
      const presentDays = att.filter((a) => a.status === 'present' || a.status === 'late').length;
      const absentDays = att.filter((a) => a.status === 'absent').length;
      const adv = hrAdvances
        .filter((a) => a.employeeId === emp.id)
        .reduce((s, a) => s + Number(a.amount || 0), 0);
      const bonuses = hrAdjustments
        .filter((a) => a.employeeId === emp.id && a.type === 'bonus')
        .reduce((s, a) => s + Number(a.amount || 0), 0);
      const deductions = hrAdjustments
        .filter((a) => a.employeeId === emp.id && a.type === 'deduction')
        .reduce((s, a) => s + Number(a.amount || 0), 0);
      const paidSalary = hrPayroll
        .filter((p) => p.employeeId === emp.id)
        .reduce((s, p) => s + Number(p.netPaid || 0), 0);
      const empSales = filtInvoices
        .filter((inv) => inv.commissionAgent && inv.commissionAgent === emp.name)
        .reduce((s, inv) => s + Number(inv.total || 0), 0);

      return {
        emp,
        presentDays,
        absentDays,
        baseSalary: Number(emp.baseSalary || 0),
        bonuses,
        deductions,
        adv,
        paidSalary,
        totalPaidToEmp: adv + paidSalary,
        empSales,
      };
    });
  }, [hrEmployees, hrAttendance, hrAdvances, hrAdjustments, hrPayroll, filtInvoices]);

  // Unified Chronological Receipts & Disbursements Ledger (دفتر القبض والصرف)
  const unifiedLedger = useMemo(() => {
    const entries = [
      ...filtInvoices
        .filter((i) => Number(i.paidAmount || 0) > 0)
        .map((i) => ({
          id: `in-inv-${i.id}`,
          date: i.date,
          dir: 'in',
          category: 'مقبوضات مبيعات',
          ref: i.invoiceNumber,
          party: i.customerName || 'عميل نقدي',
          method: i.paymentMethod || 'نقدي',
          amount: Number(i.paidAmount || 0),
          note: Number(i.total) > Number(i.paidAmount) ? `متبقي آجل: ${formatMoney(Number(i.total) - Number(i.paidAmount))}` : 'مدفوعة بالكامل',
        })),
      ...installmentReceipts.map((r, idx) => ({
        id: `in-inst-${idx}`,
        date: r.date,
        dir: 'in',
        category: 'تحصيل قسط',
        ref: r.invoiceNumber || `قسط #${r.no}`,
        party: r.customerName,
        method: 'أقساط',
        amount: r.amount,
        note: `قسط رقم ${r.no}`,
      })),
      ...hrPayroll.map((p) => ({
        id: `out-sal-${p.id}`,
        date: p.paidDate,
        dir: 'out',
        category: 'صرف راتب (قبض موظف)',
        ref: p.month,
        party: p.employeeName,
        method: p.method || 'كاش',
        amount: Number(p.netPaid || 0),
        note: `صافي راتب شهر ${p.month}`,
      })),
      ...hrAdvances.map((a) => ({
        id: `out-adv-${a.id}`,
        date: a.date,
        dir: 'out',
        category: 'سلفة موظف',
        ref: a.month,
        party: a.employeeName,
        method: a.method || 'كاش',
        amount: Number(a.amount || 0),
        note: a.note || 'سلفة من الراتب',
      })),
      ...filtPurchases.map((p) => ({
        id: `out-pur-${p.id}`,
        date: p.date,
        dir: 'out',
        category: 'مشتريات موردين',
        ref: p.reference || p.id,
        party: p.supplierName || 'مورد',
        method: p.paymentMethod || 'نقدي',
        amount: Number(p.paidAmount ?? p.total ?? 0),
        note: p.productName || 'فاتورة مشتريات',
      })),
      ...generalExpensesOnly.map((e) => ({
        id: `out-exp-${e.id}`,
        date: e.date,
        dir: 'out',
        category: `مصروف (${e.category || 'عام'})`,
        ref: e.id.slice(-5),
        party: e.description || 'مصروفات',
        method: e.paymentMethod || 'نقدي',
        amount: Number(e.amount || 0),
        note: e.description || '',
      })),
    ];

    return entries
      .filter((e) => {
        if (ledgerType !== 'all' && e.dir !== ledgerType) return false;
        if (searchQ.trim()) {
          const q = searchQ.trim().toLowerCase();
          if (!`${e.category} ${e.ref} ${e.party} ${e.note}`.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [filtInvoices, installmentReceipts, hrPayroll, hrAdvances, filtPurchases, generalExpensesOnly, ledgerType, searchQ, formatMoney]);

  // --- Print Comprehensive A4 Audit Report ---
  const printAuditReport = () => {
    const win = window.open('', '_blank', 'width=900,height=800');
    if (!win) return;
    const staffHtml = staffAuditRows
      .map(
        (r) => `<tr>
          <td>${r.emp.name} (${r.emp.jobTitle || ''})</td>
          <td style="text-align:center">${r.presentDays} / ${r.absentDays}</td>
          <td style="text-align:left">${formatMoney(r.baseSalary)}</td>
          <td style="text-align:left">${formatMoney(r.adv)}</td>
          <td style="text-align:left">${formatMoney(r.paidSalary)}</td>
          <td style="text-align:left;font-weight:bold">${formatMoney(r.totalPaidToEmp)}</td>
        </tr>`
      )
      .join('');
    const ledgerHtml = unifiedLedger
      .slice(0, 80)
      .map(
        (e) => `<tr>
          <td>${e.date}</td>
          <td>${e.dir === 'in' ? 'قبض (+)' : 'صرف (-)'}</td>
          <td>${e.category}</td>
          <td>${e.party}</td>
          <td style="text-align:left;font-weight:bold;color:${e.dir === 'in' ? '#047857' : '#be123c'}">${e.dir === 'in' ? '+' : '-'}${formatMoney(e.amount)}</td>
        </tr>`
      )
      .join('');

    win.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>تقرير الجرد الشامل والقبض والصرف - ${settings.businessName}</title>
      <style>
        body{font-family:Tahoma,Arial,sans-serif;padding:20px;color:#0f172a;font-size:12px}
        h1{margin:0;font-size:20px} .sub{color:#64748b;margin-bottom:14px}
        .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px}
        .kpi{border:1px solid #cbd5e1;border-radius:10px;padding:10px;background:#f8fafc}
        .kpi b{display:block;font-size:15px;margin-top:4px}
        table{width:100%;border-collapse:collapse;margin:10px 0 18px}
        th,td{border:1px solid #cbd5e1;padding:6px;text-align:right;font-size:11px}
        th{background:#f1f5f9}
        h2{font-size:14px;border-bottom:2px solid #0f172a;padding-bottom:4px;margin-top:16px}
      </style></head><body>
      <h1>${settings.businessName || 'المغــــــربي كلاود'} — تقرير الجرد الشامل والموظفين والقبض والصرف</h1>
      <div class="sub">الفترة من: ${dateFrom || 'البداية'} إلى: ${dateTo || todayStr} | القائم بالطباعة: <b>${user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير'}</b> | تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')}</div>
      <div class="grid">
        <div class="kpi">إجمالي المقبوضات (قبض +)<b>${formatMoney(totalReceiptsIn)}</b></div>
        <div class="kpi">إجمالي المصروفات والرواتب (صرف -)<b>${formatMoney(totalDisbursementsOut)}</b></div>
        <div class="kpi">صافي الخزينة (الجرد النقدي)<b>${formatMoney(netCashAudit)}</b></div>
        <div class="kpi">مستحقات لنا عند العملاء (آجل)<b>${formatMoney(salesRemainingDue)}</b></div>
        <div class="kpi">قيمة المخزون بالتكلفة (${totalStockUnits} وحدة)<b>${formatMoney(inventoryCostValue)}</b></div>
        <div class="kpi">إجمالي الرواتب والسلف المصروفة<b>${formatMoney(salariesDisbursedTotal + advancesDisbursedTotal)}</b></div>
      </div>
      <h2>1. تقرير الموظفين والرواتب والسلف والحضور</h2>
      <table><thead><tr><th>الموظف</th><th>حضور/غياب</th><th>الأساسي</th><th>السلف</th><th>الرواتب المصروفة</th><th>إجمالي المنصرف له</th></tr></thead>
      <tbody>${staffHtml || '<tr><td colspan="6" style="text-align:center">لا يوجد موظفون</td></tr>'}</tbody></table>
      <h2>2. دفتر حركة القبض والصرف التفصيلي</h2>
      <table><thead><tr><th>التاريخ</th><th>النوع</th><th>البند</th><th>الجهة / الموظف</th><th>المبلغ</th></tr></thead>
      <tbody>${ledgerHtml || '<tr><td colspan="5" style="text-align:center">لا توجد حركات في هذه الفترة</td></tr>'}</tbody></table>
      <script>window.onload=()=>setTimeout(()=>window.print(),300);</script></body></html>`);
    win.document.close();
  };

  const exportAuditCsv = () => {
    const headers = ['التاريخ', 'النوع', 'البند', 'المرجع', 'الجهة/الموظف', 'الطريقة', 'المبلغ', 'ملاحظة'];
    const rows = unifiedLedger.map((e) => [
      e.date,
      e.dir === 'in' ? 'قبض' : 'صرف',
      `"${e.category}"`,
      `"${e.ref}"`,
      `"${e.party}"`,
      `"${e.method}"`,
      e.dir === 'in' ? e.amount : -e.amount,
      `"${e.note}"`,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ELMGHRABI-Full-Audit-${dateFrom}-to-${dateTo}.csv`;
    a.click();
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header + Date Filters + Print / Export */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl gradient-brand-rtl text-white flex items-center justify-center shadow-sm">
              <ClipboardCheck className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900">
                {t('تقرير الموظفين والقبض والصرف والجرد الشامل', 'Staff, Receipts, Disbursements & Full Audit Report')}
              </h1>
              <p className="text-[11px] text-slate-500 font-bold">
                {t('مربوط لحظياً بالمبيعات، المشتريات، المصاريف، الأقساط، الرواتب، السلف، الحضور، والمخزون لإتمام الجرد الكامل', 'Live-linked across Sales, Purchases, Expenses, Installments, HR Payroll, Advances & Inventory')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
            <span className="font-bold text-slate-400">←</span>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
            <button type="button" onClick={exportAuditCsv} className="hidden" />
            <ExcelToolbar
              compact
              filename={`ELMGHRABI-Full-Audit-${dateFrom}-to-${dateTo}.csv`}
              headers={['التاريخ', 'النوع', 'البند', 'المرجع', 'الجهة/الموظف', 'الطريقة', 'المبلغ', 'ملاحظة']}
              rows={unifiedLedger.map((e) => [
                e.date,
                e.dir === 'in' ? 'قبض' : 'صرف',
                e.category,
                e.ref,
                e.party,
                e.method,
                e.dir === 'in' ? e.amount : -e.amount,
                e.note,
              ])}
            />
            <button type="button" onClick={printAuditReport} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer">
              <Printer className="w-4 h-4" />
              {t('طباعة تقرير الجرد الشامل', 'Print Full Audit')}
            </button>
          </div>
        </div>

        {/* 4 Section Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {[
            { id: 'summary', label: t('ملخص الجرد النقدي والمالي', 'Cash & Audit Summary'), icon: Scale },
            { id: 'staff', label: t('تقرير الموظفين والرواتب والسلف', 'Staff & Payroll Audit'), icon: Users },
            { id: 'ledger', label: t('دفتر القبض والصرف التفصيلي', 'Receipts & Disbursements'), icon: Wallet },
            { id: 'inventory', label: t('الجرد المخزني وتقييم البضاعة', 'Inventory Valuation'), icon: Package },
          ].map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setActiveSection(tb.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  activeSection === tb.id ? 'bg-slate-900 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tb.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6 Top Audit KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 border-t-3 border-t-emerald-500">
          <div className="text-[11px] font-bold text-slate-500">{t('إجمالي القبض (+)', 'Total Receipts (+)')}</div>
          <div className="text-lg font-black text-emerald-700 mt-1">{formatMoney(totalReceiptsIn)}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 border-t-3 border-t-rose-500">
          <div className="text-[11px] font-bold text-slate-500">{t('إجمالي الصرف (-)', 'Total Paid Out (-)')}</div>
          <div className="text-lg font-black text-rose-600 mt-1">{formatMoney(totalDisbursementsOut)}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 border-t-3 border-t-blue-600">
          <div className="text-[11px] font-bold text-slate-500">{t('صافي الخزينة (الجرد)', 'Net Cash Balance')}</div>
          <div className={`text-lg font-black mt-1 ${netCashAudit >= 0 ? 'text-blue-700' : 'text-rose-700'}`}>{formatMoney(netCashAudit)}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 border-t-3 border-t-amber-500">
          <div className="text-[11px] font-bold text-slate-500">{t('آجل عند العملاء', 'Receivables')}</div>
          <div className="text-lg font-black text-amber-700 mt-1">{formatMoney(salesRemainingDue)}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 border-t-3 border-t-indigo-500">
          <div className="text-[11px] font-bold text-slate-500">{t('رواتب وسلف الموظفين', 'Salaries & Advances')}</div>
          <div className="text-lg font-black text-indigo-700 mt-1">{formatMoney(salariesDisbursedTotal + advancesDisbursedTotal)}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 border-t-3 border-t-teal-500">
          <div className="text-[11px] font-bold text-slate-500">{t('قيمة المخزون (تكلفة)', 'Stock Valuation')}</div>
          <div className="text-lg font-black text-teal-700 mt-1">{formatMoney(inventoryCostValue)}</div>
        </div>
      </div>

      {/* SECTION 1: Cash & Financial Audit Summary */}
      {activeSection === 'summary' && (
        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <div className="bg-white rounded-2xl p-5 border border-emerald-200 shadow-xs space-y-2.5">
            <h3 className="font-black text-sm text-emerald-800 flex items-center gap-2 border-b border-emerald-100 pb-2">
              <ArrowDownLeft className="w-4 h-4" /> {t('تفصيل المقبوضات (الداخل للخزينة +)', 'Cash Inflows (Receipts)')}
            </h3>
            <div className="flex justify-between py-1.5 border-b border-slate-50"><span>{t('تحصيل فواتير المبيعات (نقدي/شبكة/مقدم آجل):', 'Sales Invoices Collected:')}</span><b className="text-emerald-700">{formatMoney(salesCollected)}</b></div>
            <div className="flex justify-between py-1.5 border-b border-slate-50"><span>{t('تحصيل الأقساط الشهرية:', 'Installments Collected:')}</span><b className="text-emerald-700">{formatMoney(installmentsCollected)}</b></div>
            <div className="flex justify-between pt-2 text-sm font-black text-emerald-800"><span>{t('إجمالي المقبوضات:', 'Total Inflows:')}</span><span>{formatMoney(totalReceiptsIn)}</span></div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-rose-200 shadow-xs space-y-2.5">
            <h3 className="font-black text-sm text-rose-800 flex items-center gap-2 border-b border-rose-100 pb-2">
              <ArrowUpRight className="w-4 h-4" /> {t('تفصيل المصروفات والصرف (الخارج من الخزينة -)', 'Cash Outflows (Disbursements)')}
            </h3>
            <div className="flex justify-between py-1.5 border-b border-slate-50"><span>{t('رواتب الموظفين المصروفة (القبض):', 'Staff Salaries Paid:')}</span><b className="text-rose-600">{formatMoney(salariesDisbursedTotal)}</b></div>
            <div className="flex justify-between py-1.5 border-b border-slate-50"><span>{t('سلف الموظفين المصروفة:', 'Staff Advances Paid:')}</span><b className="text-rose-600">{formatMoney(advancesDisbursedTotal)}</b></div>
            <div className="flex justify-between py-1.5 border-b border-slate-50"><span>{t('مدفوعات المشتريات والموردين:', 'Purchases Paid:')}</span><b className="text-rose-600">{formatMoney(purchasesPaid)}</b></div>
            <div className="flex justify-between py-1.5 border-b border-slate-50"><span>{t('المصاريف التشغيلية والعمومية:', 'General Expenses:')}</span><b className="text-rose-600">{formatMoney(generalExpensesTotal)}</b></div>
            <div className="flex justify-between pt-2 text-sm font-black text-rose-800"><span>{t('إجمالي الصرف:', 'Total Outflows:')}</span><span>{formatMoney(totalDisbursementsOut)}</span></div>
          </div>
        </div>
      )}

      {/* SECTION 2: Staff, Payroll, Advances & Attendance Reconciliation */}
      {activeSection === 'staff' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs overflow-x-auto text-xs">
          <table className="w-full">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('الموظف', 'Employee')}</th>
                <th className="px-2.5 py-3 text-center">{t('حضور / غياب', 'Att / Abs')}</th>
                <th className="px-2.5 py-3 text-end">{t('الراتب الأساسي', 'Base')}</th>
                <th className="px-2.5 py-3 text-end">{t('حوافز (+)', 'Bonus')}</th>
                <th className="px-2.5 py-3 text-end">{t('خصومات (-)', 'Deduct')}</th>
                <th className="px-2.5 py-3 text-end">{t('سلف مصروفة', 'Advances')}</th>
                <th className="px-2.5 py-3 text-end">{t('رواتب مصروفة', 'Salaries Paid')}</th>
                <th className="px-3 py-3 text-end">{t('إجمالي ما استلمه', 'Total Received')}</th>
                <th className="px-3 py-3 text-end">{t('مبيعاته (مندوب)', 'Sales By Rep')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffAuditRows.length === 0 ? (
                <tr><td colSpan={9} className="p-8 text-center text-slate-400 font-bold">{t('لا يوجد موظفون مسجلون في شؤون الموظفين بعد', 'No HR employees yet')}</td></tr>
              ) : (
                staffAuditRows.map((r) => (
                  <tr key={r.emp.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-black text-slate-900">{r.emp.name} <span className="text-[10px] text-slate-400 font-normal">({r.emp.jobTitle})</span></td>
                    <td className="px-2.5 py-2.5 text-center font-bold"><span className="text-emerald-700">{r.presentDays}</span> / <span className="text-rose-600">{r.absentDays}</span></td>
                    <td className="px-2.5 py-2.5 text-end font-bold">{formatMoney(r.baseSalary)}</td>
                    <td className="px-2.5 py-2.5 text-end text-emerald-700 font-bold">{formatMoney(r.bonuses)}</td>
                    <td className="px-2.5 py-2.5 text-end text-rose-600 font-bold">{formatMoney(r.deductions)}</td>
                    <td className="px-2.5 py-2.5 text-end text-amber-700 font-bold">{formatMoney(r.adv)}</td>
                    <td className="px-2.5 py-2.5 text-end text-blue-700 font-bold">{formatMoney(r.paidSalary)}</td>
                    <td className="px-3 py-2.5 text-end font-black text-indigo-700">{formatMoney(r.totalPaidToEmp)}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-emerald-700">{formatMoney(r.empSales)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* SECTION 3: Unified Receipts & Disbursements Ledger */}
      {activeSection === 'ledger' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {[
                { id: 'all', label: t('الكل (قبض + صرف)', 'All') },
                { id: 'in', label: t('المقبوضات فقط (+)', 'Receipts Only') },
                { id: 'out', label: t('المصروفات والصرف فقط (-)', 'Disbursements Only') },
              ].map((f) => (
                <button key={f.id} type="button" onClick={() => setLedgerType(f.id)} className={`px-3 py-1.5 rounded-xl font-extrabold cursor-pointer ${ledgerType === f.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder={t('بحث بالعميل أو الموظف أو البند...', 'Search ledger...')} className="w-full ps-9 pe-3 py-1.5 rounded-xl border border-slate-200" />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('التاريخ', 'Date')}</th>
                  <th className="px-3 py-2.5 text-center">{t('الحركة', 'Type')}</th>
                  <th className="px-3 py-2.5 text-start">{t('البند', 'Category')}</th>
                  <th className="px-3 py-2.5 text-start">{t('الجهة / الموظف', 'Party')}</th>
                  <th className="px-3 py-2.5 text-center">{t('المرجع', 'Ref')}</th>
                  <th className="px-3 py-2.5 text-end">{t('المبلغ', 'Amount')}</th>
                  <th className="px-3 py-2.5 text-start">{t('ملاحظة', 'Note')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unifiedLedger.length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد حركات قبض أو صرف في هذه الفترة', 'No ledger entries')}</td></tr>
                ) : (
                  unifiedLedger.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono text-slate-500">{e.date}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${e.dir === 'in' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {e.dir === 'in' ? t('قبض (+)', 'IN (+)') : t('صرف (-)', 'OUT (-)')}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-extrabold text-slate-800">{e.category}</td>
                      <td className="px-3 py-2 font-bold text-slate-700">{e.party}</td>
                      <td className="px-3 py-2 text-center font-mono text-slate-500">{e.ref}</td>
                      <td className={`px-3 py-2 text-end font-black ${e.dir === 'in' ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {e.dir === 'in' ? '+' : '-'}{formatMoney(e.amount)}
                      </td>
                      <td className="px-3 py-2 text-slate-500">{e.note}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 4: Inventory Valuation Audit */}
      {activeSection === 'inventory' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-500 font-bold">{t('إجمالي الكميات بالمخزون', 'Total Stock Units')}</div>
              <div className="text-lg font-black text-slate-900">{totalStockUnits}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
              <div className="text-blue-700 font-bold">{t('قيمة البضاعة بسعر التكلفة', 'Value at Cost')}</div>
              <div className="text-lg font-black text-blue-800">{formatMoney(inventoryCostValue)}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-emerald-700 font-bold">{t('القيمة البيعية المتوقعة', 'Value at Sale Price')}</div>
              <div className="text-lg font-black text-emerald-800">{formatMoney(inventorySaleValue)}</div>
            </div>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('الصنف', 'Product')}</th>
                  <th className="px-3 py-2.5 text-center">{t('الباركود / SKU', 'SKU')}</th>
                  <th className="px-3 py-2.5 text-center">{t('الرصيد الحالي', 'Stock')}</th>
                  <th className="px-3 py-2.5 text-end">{t('التكلفة', 'Cost')}</th>
                  <th className="px-3 py-2.5 text-end">{t('البيع', 'Sale')}</th>
                  <th className="px-3 py-2.5 text-end">{t('إجمالي التكلفة', 'Total Cost')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 font-extrabold text-slate-900">{p.name}</td>
                    <td className="px-3 py-2 text-center font-mono text-slate-500">{p.sku || '—'}</td>
                    <td className="px-3 py-2 text-center font-black">{p.stock ?? 0}</td>
                    <td className="px-3 py-2 text-end">{formatMoney(p.costPrice)}</td>
                    <td className="px-3 py-2 text-end">{formatMoney(p.salePrice)}</td>
                    <td className="px-3 py-2 text-end font-black text-blue-700">{formatMoney(Math.max(0, Number(p.stock || 0)) * Number(p.costPrice || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
