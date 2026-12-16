import React, { useState, useMemo } from 'react';
import {
  PieChart,
  Users,
  Wallet,
  TrendingUp,
  FileText,
  Scale,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Printer,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

export function EquityPartnersPage() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    invoices,
    purchases,
    expenses,
    settings,
    isCompanyAdmin,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const [tab, setTab] = useState('overview'); // overview | partners | capital | profits | statement | equity | settings
  const [selectedPartnerId, setSelectedPartnerId] = useState('all');

  const partners = addonData?.equity_partners || [];
  const transactions = addonData?.equity_transactions || [];
  const savedCfg = (addonData?.equity_settings || [])[0]?.config || {};

  const [eqSettings, setEqSettings] = useState({
    cycle: savedCfg.cycle || 'monthly',
    autoDeductDrawings: savedCfg.autoDeductDrawings ?? true,
    reservePct: savedCfg.reservePct ?? 0,
  });

  // Partner Modal
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [pForm, setPForm] = useState({
    name: '',
    phone: '',
    role: 'شريك مؤسس',
    share: '',
    openingCapital: '',
    joinDate: new Date().toISOString().slice(0, 10),
  });

  // Capital / Drawing Transaction Form
  const [txForm, setTxForm] = useState({
    partnerId: '',
    type: 'capital_in', // capital_in | drawing | profit_share
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    method: 'الخزينة الرئيسية (كاش)',
    note: '',
  });

  // Live Net Profit from company operations
  const totalSales = invoices
    .filter((i) => i.status !== 'returned' && i.status !== 'quotation')
    .reduce((s, i) => s + Number(i.total || 0), 0);
  const totalPurchases = purchases.reduce((s, p) => s + Number(p.total || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const estimatedNetProfit = Math.max(0, Math.round((totalSales - totalPurchases - totalExpenses) * 100) / 100);
  const distributableProfit = Math.round(
    estimatedNetProfit * (1 - Math.min(50, Math.max(0, Number(eqSettings.reservePct || 0))) / 100) * 100
  ) / 100;

  // Enriched partner balances
  const partnerSummaries = useMemo(() => {
    return partners.map((pt) => {
      const pTx = transactions.filter((tr) => tr.partnerId === pt.id);
      const capitalAdded = pTx
        .filter((tr) => tr.type === 'capital_in')
        .reduce((s, tr) => s + Number(tr.amount || 0), 0);
      const drawings = pTx
        .filter((tr) => tr.type === 'drawing')
        .reduce((s, tr) => s + Number(tr.amount || 0), 0);
      const distributedProfits = pTx
        .filter((tr) => tr.type === 'profit_share')
        .reduce((s, tr) => s + Number(tr.amount || 0), 0);
      const opening = Number(pt.openingCapital || 0);
      const totalCapital = opening + capitalAdded;
      const estimatedProfitShare = Math.round(((distributableProfit * Number(pt.share || 0)) / 100) * 100) / 100;
      const netEquity = Math.round((totalCapital + distributedProfits - drawings) * 100) / 100;
      return {
        ...pt,
        opening,
        capitalAdded,
        totalCapital,
        drawings,
        distributedProfits,
        estimatedProfitShare,
        netEquity,
      };
    });
  }, [partners, transactions, distributableProfit]);

  const totalShare = partnerSummaries.reduce((s, p) => s + Number(p.share || 0), 0);
  const totalCapitalAll = partnerSummaries.reduce((s, p) => s + p.totalCapital, 0);
  const totalDrawingsAll = partnerSummaries.reduce((s, p) => s + p.drawings, 0);
  const totalNetEquityAll = partnerSummaries.reduce((s, p) => s + p.netEquity, 0);

  const openAddPartner = () => {
    setEditingPartner(null);
    setPForm({
      name: '',
      phone: '',
      role: 'شريك مؤسس',
      share: String(Math.max(0, 100 - totalShare)),
      openingCapital: '',
      joinDate: new Date().toISOString().slice(0, 10),
    });
    setShowPartnerModal(true);
  };

  const openEditPartner = (pt) => {
    setEditingPartner(pt);
    setPForm({
      name: pt.name || '',
      phone: pt.phone || '',
      role: pt.role || 'شريك مؤسس',
      share: String(pt.share ?? ''),
      openingCapital: String(pt.openingCapital ?? ''),
      joinDate: pt.joinDate || new Date().toISOString().slice(0, 10),
    });
    setShowPartnerModal(true);
  };

  const handleSavePartner = async (e) => {
    e.preventDefault();
    if (!pForm.name.trim()) return;
    await saveAddonRecord('equity_partners', {
      id: editingPartner?.id || `pt-${Date.now()}`,
      name: pForm.name.trim(),
      phone: pForm.phone.trim(),
      role: pForm.role,
      share: Number(pForm.share || 0),
      openingCapital: Number(pForm.openingCapital || 0),
      joinDate: pForm.joinDate,
    });
    setShowPartnerModal(false);
    showToast(editingPartner ? t('تم تحديث بيانات الشريك', 'Partner updated') : t('تمت إضافة الشريك بنجاح', 'Partner added'));
  };

  const handleSaveTx = async (e) => {
    e.preventDefault();
    const pt = partners.find((p) => p.id === txForm.partnerId);
    if (!pt || !Number(txForm.amount)) {
      showToast(t('اختر الشريك وأدخل المبلغ', 'Select partner and amount'), 'info');
      return;
    }
    await saveAddonRecord('equity_transactions', {
      id: `eqtx-${Date.now()}`,
      partnerId: pt.id,
      partnerName: pt.name,
      type: txForm.type,
      amount: Number(txForm.amount),
      date: txForm.date,
      method: txForm.method,
      note: txForm.note || (txForm.type === 'capital_in' ? 'إيداع رأس مال' : 'مسحوبات شخصية'),
    });
    setTxForm((p) => ({ ...p, amount: '', note: '' }));
    showToast(t('تم تسجيل الحركة المالية للشريك بنجاح', 'Partner transaction recorded'));
  };

  const handleDistributeProfits = async () => {
    if (partnerSummaries.length === 0 || distributableProfit <= 0) {
      showToast(t('لا يوجد صافي ربح قابل للتوزيع أو لم تتم إضافة شركاء', 'No distributable profit or partners'), 'info');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    for (const ps of partnerSummaries) {
      if (ps.estimatedProfitShare > 0) {
        await saveAddonRecord('equity_transactions', {
          id: `eqprof-${ps.id}-${Date.now()}`,
          partnerId: ps.id,
          partnerName: ps.name,
          type: 'profit_share',
          amount: ps.estimatedProfitShare,
          date: today,
          method: 'ترحيل أرباح',
          note: `توزيع حصة أرباح (${ps.share}%)`,
        });
      }
    }
    showToast(t('تم ترحيل وتوزيع حصص الأرباح على حسابات جميع الشركاء بنجاح!', 'Profits distributed to all partners!'));
  };

  const statementTx = useMemo(() => {
    return transactions
      .filter((tr) => selectedPartnerId === 'all' || tr.partnerId === selectedPartnerId)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [transactions, selectedPartnerId]);

  const printEquityStatement = () => {
    const win = window.open('', '_blank', 'width=850,height=720');
    if (!win) return;
    const rows = partnerSummaries
      .map(
        (p) => `<tr>
          <td>${p.name} (${p.role})</td>
          <td style="text-align:center">${p.share}%</td>
          <td style="text-align:left">${formatMoney(p.totalCapital)}</td>
          <td style="text-align:left">${formatMoney(p.distributedProfits)}</td>
          <td style="text-align:left">${formatMoney(p.drawings)}</td>
          <td style="text-align:left;font-weight:bold">${formatMoney(p.netEquity)}</td>
        </tr>`
      )
      .join('');
    win.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>تقرير حقوق الملكية والشركاء - ${settings.businessName}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;padding:20px;font-size:12px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #cbd5e1;padding:7px;text-align:right}th{background:#f1f5f9}</style>
      </head><body>
      <h2>${settings.businessName || 'المغــــــربي كلاود'} — مركز الشركاء وحقوق الملكية</h2>
      <div>تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')} | إجمالي نسب الشركاء: ${totalShare}%</div>
      <table><thead><tr><th>الشريك</th><th>النسبة</th><th>رأس المال</th><th>الأرباح المرحلة</th><th>المسحوبات</th><th>صافي حقوق الملكية</th></tr></thead>
      <tbody>${rows}</tbody></table>
      <script>window.onload=()=>setTimeout(()=>window.print(),300);</script></body></html>`);
    win.document.close();
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header + 7 Exact Cash Cloud Sub-tabs */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-indigo-600" />
            {t('مركز الشركاء وحقوق الملكية', 'Equity Partners Center')}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <ExcelToolbar
              compact
              filename={`ELMGHRABI-Partners-${new Date().toISOString().slice(0, 10)}.xlsx`}
              headers={['الشريك', 'الصفة', 'النسبة %', 'رأس المال', 'الأرباح المرحلة', 'المسحوبات', 'صافي حقوق الملكية']}
              rows={partnerSummaries.map((p) => [
                p.name,
                p.role,
                p.share,
                p.totalCapital,
                p.distributedProfits,
                p.drawings,
                p.netEquity,
              ])}
            />
            <button type="button" onClick={printEquityStatement} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> {t('طباعة', 'Print')}
            </button>
            <button type="button" onClick={openAddPartner} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer">
              <Plus className="w-4 h-4" /> {t('إضافة شريك', 'Add Partner')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {[
            { id: 'overview', label: t('لوحة عامة', 'Overview'), icon: PieChart },
            { id: 'partners', label: t('الشركاء', 'Partners'), icon: Users },
            { id: 'capital', label: t('رأس المال والمسحوبات', 'Capital & Drawings'), icon: Wallet },
            { id: 'profits', label: t('الأرباح', 'Profits'), icon: TrendingUp },
            { id: 'statement', label: t('كشف الحساب', 'Statement'), icon: FileText },
            { id: 'equity', label: t('حقوق الملكية', 'Equity'), icon: Scale },
            { id: 'settings', label: t('الإعدادات', 'Settings'), icon: Settings },
          ].map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTab(tb.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  tab === tb.id ? 'gradient-brand-rtl text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tb.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Share Balance Alert */}
      <div
        className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold flex items-center justify-between ${
          Math.abs(totalShare - 100) < 0.01
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}
      >
        <span>
          {t(
            `إجمالي نسب الشركاء: ${totalShare.toFixed(2)}% ${
              Math.abs(totalShare - 100) < 0.01 ? '(مكتمل ومتوازن ✓)' : '(يرجى ضبط النسب لتصل إلى 100%)'
            }`,
            `Total Equity Shares: ${totalShare.toFixed(2)}%`
          )}
        </span>
      </div>

      {/* 5 Exact KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { l: t('عدد الشركاء', 'Partners'), v: partnerSummaries.length, c: 'text-slate-900' },
          { l: t('إجمالي رأس المال', 'Total Capital'), v: formatMoney(totalCapitalAll), c: 'text-blue-700' },
          { l: t('إجمالي المسحوبات الشخصية', 'Personal Drawings'), v: formatMoney(totalDrawingsAll), c: 'text-rose-600' },
          { l: t('صافي ربح الفترة', 'Period Net Profit'), v: formatMoney(estimatedNetProfit), c: 'text-emerald-700' },
          { l: t('صافي حقوق الملكية', 'Net Equity'), v: formatMoney(totalNetEquityAll), c: 'text-indigo-700' },
        ].map((k, idx) => (
          <div key={idx} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500">{k.l}</div>
            <div className={`text-lg font-black mt-1 ${k.c}`}>{k.v}</div>
          </div>
        ))}
      </div>

      {/* TAB 1: Overview */}
      {tab === 'overview' && (
        <div className="grid md:grid-cols-2 gap-4">
          {partnerSummaries.length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-2xl p-10 border border-slate-200 text-center text-xs font-bold text-slate-400">
              {t('لم تتم إضافة شركاء بعد — اضغط (+ إضافة شريك) بالأعلى لتسجيل الشركاء وحصصهم', 'No partners added yet')}
            </div>
          ) : (
            partnerSummaries.map((pt) => (
              <div key={pt.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-2 text-xs">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <div>
                    <span className="font-black text-base text-slate-900">{pt.name}</span>
                    <span className="text-[11px] text-slate-400 ms-2">({pt.role})</span>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 font-black">{pt.share}%</span>
                </div>
                <div className="flex justify-between"><span>{t('إجمالي رأس المال:', 'Total Capital:')}</span><b>{formatMoney(pt.totalCapital)}</b></div>
                <div className="flex justify-between"><span>{t('الأرباح المرحلة:', 'Distributed Profits:')}</span><b className="text-emerald-700">{formatMoney(pt.distributedProfits)}</b></div>
                <div className="flex justify-between"><span>{t('المسحوبات الشخصية:', 'Personal Drawings:')}</span><b className="text-rose-600">{formatMoney(pt.drawings)}</b></div>
                <div className="flex justify-between pt-2 border-t border-slate-100 text-sm">
                  <span className="font-bold">{t('الحصة التقديرية من ربح الفترة:', 'Est. Profit Share:')}</span>
                  <b className="text-emerald-700">{formatMoney(pt.estimatedProfitShare)}</b>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="font-black">{t('صافي حقوق الملكية:', 'Net Equity:')}</span>
                  <b className="text-indigo-700">{formatMoney(pt.netEquity)}</b>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: Partners Management */}
      {tab === 'partners' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto text-xs">
          <table className="w-full">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-4 py-3 text-start">{t('اسم الشريك', 'Partner Name')}</th>
                <th className="px-4 py-3 text-start">{t('الصفة', 'Role')}</th>
                <th className="px-4 py-3 text-center">{t('الهاتف', 'Phone')}</th>
                <th className="px-4 py-3 text-center">{t('نسبة الملكية', 'Share %')}</th>
                <th className="px-4 py-3 text-end">{t('رأس المال الافتتاحي', 'Opening Capital')}</th>
                <th className="px-4 py-3 text-center">{t('إجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {partnerSummaries.map((pt) => (
                <tr key={pt.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-black text-slate-900">{pt.name}</td>
                  <td className="px-4 py-3 text-slate-600 font-bold">{pt.role}</td>
                  <td className="px-4 py-3 text-center font-mono text-slate-500">{pt.phone || '—'}</td>
                  <td className="px-4 py-3 text-center"><span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-black">{pt.share}%</span></td>
                  <td className="px-4 py-3 text-end font-black text-blue-700">{formatMoney(pt.opening)}</td>
                  <td className="px-4 py-3">
                    {isCompanyAdmin && (
                      <div className="flex justify-center gap-1.5">
                        <button type="button" onClick={() => openEditPartner(pt)} className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => removeAddonRecord('equity_partners', pt.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {partnerSummaries.length === 0 && (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400 font-bold">{t('لا يوجد شركاء بعد', 'No partners yet')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: Capital & Drawings */}
      {tab === 'capital' && (
        <div className="grid lg:grid-cols-12 gap-4 items-start text-xs">
          <form onSubmit={handleSaveTx} className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-2">{t('تسجيل حركة رأس مال أو مسحوبات', 'Record Capital / Drawing')}</h3>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setTxForm((p) => ({ ...p, type: 'capital_in' }))} className={`py-2 rounded-xl font-extrabold border cursor-pointer ${txForm.type === 'capital_in' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                + {t('إيداع رأس مال', 'Capital In')}
              </button>
              <button type="button" onClick={() => setTxForm((p) => ({ ...p, type: 'drawing' }))} className={`py-2 rounded-xl font-extrabold border cursor-pointer ${txForm.type === 'drawing' ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                - {t('مسحوبات شخصية', 'Drawing')}
              </button>
            </div>
            <select required value={txForm.partnerId} onChange={(e) => setTxForm((p) => ({ ...p, partnerId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
              <option value="">{t('— اختر الشريك —', '— Select Partner —')}</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2.5">
              <input required type="number" min="1" step="any" value={txForm.amount} onChange={(e) => setTxForm((p) => ({ ...p, amount: e.target.value }))} placeholder={t('المبلغ *', 'Amount *')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
              <input type="date" value={txForm.date} onChange={(e) => setTxForm((p) => ({ ...p, date: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-mono" />
            </div>
            <input value={txForm.note} onChange={(e) => setTxForm((p) => ({ ...p, note: e.target.value }))} placeholder={t('البيان / الملاحظة...', 'Note...')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <button type="submit" className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">{t('حفظ الحركة', 'Save Transaction')}</button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('التاريخ', 'Date')}</th>
                  <th className="px-3 py-2.5 text-start">{t('الشريك', 'Partner')}</th>
                  <th className="px-3 py-2.5 text-center">{t('النوع', 'Type')}</th>
                  <th className="px-3 py-2.5 text-end">{t('المبلغ', 'Amount')}</th>
                  <th className="px-3 py-2.5 text-start">{t('البيان', 'Note')}</th>
                  <th className="px-2 py-2.5 text-center">×</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tr) => (
                  <tr key={tr.id}>
                    <td className="px-3 py-2 font-mono text-slate-500">{tr.date}</td>
                    <td className="px-3 py-2 font-extrabold">{tr.partnerName}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${tr.type === 'drawing' ? 'bg-rose-100 text-rose-700' : tr.type === 'profit_share' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {tr.type === 'drawing' ? t('مسحوبات (-)', 'Drawing') : tr.type === 'profit_share' ? t('أرباح (+)', 'Profit') : t('رأس مال (+)', 'Capital')}
                      </span>
                    </td>
                    <td className={`px-3 py-2 text-end font-black ${tr.type === 'drawing' ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {tr.type === 'drawing' ? '-' : '+'}{formatMoney(tr.amount)}
                    </td>
                    <td className="px-3 py-2 text-slate-500">{tr.note}</td>
                    <td className="px-2 py-2 text-center">
                      <button type="button" onClick={() => removeAddonRecord('equity_transactions', tr.id)} className="text-rose-500 p-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr><td colSpan={6} className="p-6 text-center text-slate-400 font-bold">{t('لا توجد حركات مسجلة بعد', 'No transactions yet')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Profits Distribution */}
      {tab === 'profits' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-black text-base text-slate-900">{t('توزيع الأرباح على الشركاء', 'Profit Distribution')}</h3>
              <p className="text-slate-500">{t(`صافي الربح القابل للتوزيع: ${formatMoney(distributableProfit)} (بعد خصم الاحتياطي ${eqSettings.reservePct}%)`, `Distributable profit: ${formatMoney(distributableProfit)}`)}</p>
            </div>
            <button type="button" onClick={handleDistributeProfits} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
              <CheckCircle2 className="w-4 h-4" />
              {t('ترحيل وتوزيع الأرباح الآن', 'Post & Distribute Profits Now')}
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {partnerSummaries.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex justify-between font-black text-sm"><span>{p.name}</span><span className="text-indigo-700">{p.share}%</span></div>
                <div className="flex justify-between"><span>{t('الحصة المستحقة:', 'Profit Share:')}</span><b className="text-emerald-700">{formatMoney(p.estimatedProfitShare)}</b></div>
                <div className="flex justify-between"><span>{t('مسحوبات الفترة:', 'Drawings:')}</span><b className="text-rose-600">-{formatMoney(p.drawings)}</b></div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200 font-black">
                  <span>{t('الصافي المستحق للصرف:', 'Net Payable:')}</span>
                  <span className="text-blue-700">{formatMoney(Math.max(0, p.estimatedProfitShare - (eqSettings.autoDeductDrawings ? p.drawings : 0)))}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: Partner Statement */}
      {tab === 'statement' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select value={selectedPartnerId} onChange={(e) => setSelectedPartnerId(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
              <option value="all">{t('كشف حساب جميع الشركاء', 'All Partners Statement')}</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button type="button" onClick={printEquityStatement} className="px-4 py-2 rounded-xl bg-slate-900 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> {t('طباعة كشف الحساب', 'Print Statement')}
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('التاريخ', 'Date')}</th>
                  <th className="px-3 py-2.5 text-start">{t('الشريك', 'Partner')}</th>
                  <th className="px-3 py-2.5 text-start">{t('البيان', 'Description')}</th>
                  <th className="px-3 py-2.5 text-end">{t('له (دائن +)', 'Credit (+)')}</th>
                  <th className="px-3 py-2.5 text-end">{t('عليه (مدين -)', 'Debit (-)')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {statementTx.map((tr) => (
                  <tr key={tr.id}>
                    <td className="px-3 py-2 font-mono">{tr.date}</td>
                    <td className="px-3 py-2 font-extrabold">{tr.partnerName}</td>
                    <td className="px-3 py-2">{tr.note}</td>
                    <td className="px-3 py-2 text-end font-black text-emerald-700">{tr.type !== 'drawing' ? formatMoney(tr.amount) : '—'}</td>
                    <td className="px-3 py-2 text-end font-black text-rose-600">{tr.type === 'drawing' ? formatMoney(tr.amount) : '—'}</td>
                  </tr>
                ))}
                {statementTx.length === 0 && (
                  <tr><td colSpan={5} className="p-6 text-center text-slate-400 font-bold">{t('لا توجد حركات في كشف الحساب', 'No entries')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: Formal Statement of Owner's Equity */}
      {tab === 'equity' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs overflow-x-auto text-xs">
          <table className="w-full">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-3 py-3 text-start">{t('الشريك', 'Partner')}</th>
                <th className="px-3 py-3 text-center">{t('النسبة', 'Share')}</th>
                <th className="px-3 py-3 text-end">{t('رأس المال الافتتاحي', 'Opening')}</th>
                <th className="px-3 py-3 text-end">{t('إضافات رأس المال (+)', 'Additions')}</th>
                <th className="px-3 py-3 text-end">{t('الأرباح المرحلة (+)', 'Profits')}</th>
                <th className="px-3 py-3 text-end">{t('المسحوبات (-)', 'Drawings')}</th>
                <th className="px-3 py-3 text-end">{t('صافي حقوق الملكية', 'Net Equity')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {partnerSummaries.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2.5 font-black">{p.name}</td>
                  <td className="px-3 py-2.5 text-center font-bold">{p.share}%</td>
                  <td className="px-3 py-2.5 text-end">{formatMoney(p.opening)}</td>
                  <td className="px-3 py-2.5 text-end text-emerald-700">{formatMoney(p.capitalAdded)}</td>
                  <td className="px-3 py-2.5 text-end text-blue-700">{formatMoney(p.distributedProfits)}</td>
                  <td className="px-3 py-2.5 text-end text-rose-600">-{formatMoney(p.drawings)}</td>
                  <td className="px-3 py-2.5 text-end font-black text-indigo-700">{formatMoney(p.netEquity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 7: Settings */}
      {tab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await saveAddonRecord('equity_settings', { id: 'default', config: eqSettings });
            showToast(t('تم حفظ إعدادات مركز الشركاء', 'Equity settings saved'));
          }}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs max-w-xl"
        >
          <h3 className="font-black text-sm text-slate-900">{t('إعدادات توزيع الأرباح وحقوق الملكية', 'Equity & Profit Policy')}</h3>
          <div>
            <label className="block font-bold text-slate-600 mb-1">{t('دورية توزيع الأرباح', 'Distribution Cycle')}</label>
            <select value={eqSettings.cycle} onChange={(e) => setEqSettings((p) => ({ ...p, cycle: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
              <option value="monthly">{t('شهري', 'Monthly')}</option>
              <option value="quarterly">{t('ربع سنوي', 'Quarterly')}</option>
              <option value="yearly">{t('سنوي', 'Yearly')}</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">{t('نسبة الاحتياطي القانوني / التوسع قبل التوزيع (%)', 'Reserve Before Distribution (%)')}</label>
            <input type="number" min="0" max="50" value={eqSettings.reservePct} onChange={(e) => setEqSettings((p) => ({ ...p, reservePct: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
          </div>
          <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={eqSettings.autoDeductDrawings} onChange={(e) => setEqSettings((p) => ({ ...p, autoDeductDrawings: e.target.checked }))} className="accent-emerald-600" />
            <span>{t('خصم المسحوبات الشخصية تلقائياً من حصة الأرباح عند الصرف', 'Auto-deduct personal drawings from payable profit share')}</span>
          </label>
          <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">{t('حفظ الإعدادات', 'Save')}</button>
        </form>
      )}

      {/* ADD / EDIT PARTNER MODAL */}
      {showPartnerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSavePartner} className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900">{editingPartner ? t('تعديل بيانات الشريك', 'Edit Partner') : t('إضافة شريك جديد', 'Add New Partner')}</h3>
              <button type="button" onClick={() => setShowPartnerModal(false)} className="text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <input required value={pForm.name} onChange={(e) => setPForm((p) => ({ ...p, name: e.target.value }))} placeholder={t('اسم الشريك *', 'Partner Name *')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            <div className="grid grid-cols-2 gap-2.5">
              <input required type="number" min="0" max="100" step="any" value={pForm.share} onChange={(e) => setPForm((p) => ({ ...p, share: e.target.value }))} placeholder={t('نسبة الملكية % *', 'Share % *')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-indigo-700" />
              <input type="number" min="0" step="any" value={pForm.openingCapital} onChange={(e) => setPForm((p) => ({ ...p, openingCapital: e.target.value }))} placeholder={t('رأس المال الافتتاحي', 'Opening Capital')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input value={pForm.role} onChange={(e) => setPForm((p) => ({ ...p, role: e.target.value }))} placeholder={t('الصفة (مؤسس/ممول)', 'Role')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <input value={pForm.phone} onChange={(e) => setPForm((p) => ({ ...p, phone: e.target.value }))} placeholder={t('الهاتف', 'Phone')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowPartnerModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">{t('حفظ الشريك', 'Save Partner')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
