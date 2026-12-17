import React, { useState, useMemo } from 'react';
import {
  Receipt,
  CreditCard,
  Plus,
  Filter,
  Search,
  Eye,
  Edit3,
  Trash2,
  Printer,
  X,
  CheckCircle2,
  RotateCcw,
  Building2,
  Settings,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { buildAccountingSnapshot } from '../utils/accountingEngine';

const ACCOUNTING_QUICK_ROUTES = [
  { id: 'accounts-chart', label: 'قائمة الحسابات' },
  { id: 'profit-loss', label: 'الدخل (الربح / الخسارة)' },
  { id: 'trading-report', label: 'تقرير المتاجرة' },
  { id: 'trial-balance', label: 'ميزان المراجعة' },
  { id: 'cash-flow', label: 'التدفق النقدي' },
  { id: 'balance-sheet', label: 'المركز المالي' },
  { id: 'vouchers', label: 'السندات' },
  { id: 'account-movements', label: 'حركة الحسابات' },
  { id: 'cheques', label: 'الشيكات' },
  { id: 'equity-partners', label: 'الشركاء' },
];

const DEFAULT_BANKS = [
  { id: 'bnk-nbe', name: 'البنك الأهلي المصري', shortName: 'NBE', country: 'مصر', sortOrder: 1, active: true },
  { id: 'bnk-cib', name: 'البنك التجاري الدولي', shortName: 'CIB', country: 'مصر', sortOrder: 2, active: true },
  { id: 'bnk-misr', name: 'بنك مصر', shortName: 'BM', country: 'مصر', sortOrder: 3, active: true },
  { id: 'bnk-qnb', name: 'بنك قطر الوطني', shortName: 'QNB', country: 'مصر', sortOrder: 4, active: true },
];

export function VouchersAndChequesPage({ mode, onSelectTab }) {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    invoices,
    purchases,
    expenses,
    products,
    contacts,
    checks,
    saveCheck,
    removeCheck,
    settings,
    user,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const canManage = hasPermission('account.edit_tx') || hasPermission('cheques.update') || hasPermission('account.enable') || hasPermission('settings.business');
  const todayIso = new Date().toISOString().slice(0, 10);

  const snapshot = useMemo(
    () =>
      buildAccountingSnapshot({
        addonData,
        invoices,
        purchases,
        expenses,
        products,
        contacts,
        checks,
        settings,
      }),
    [addonData, invoices, purchases, expenses, products, contacts, checks, settings]
  );
  const { accounts } = snapshot;
  const savedVouchers = addonData.vouchers || [];

  const renderAccountingNavStrip = () => (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print overflow-x-auto">
      {ACCOUNTING_QUICK_ROUTES.map((r) => {
        const active = mode === r.id || (mode === 'checks' && r.id === 'cheques');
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
  // VOUCHERS STATE (/vouchers)
  // =========================================================================
  const [vTab, setVTab] = useState('receipt'); // 'receipt' | 'supplier' | 'expense'
  const [vSearch, setVSearch] = useState('');
  const [vFrom, setVFrom] = useState('');
  const [vTo, setVTo] = useState('');
  const [vShowAdv, setVShowAdv] = useState(false);
  const [vMethodFilter, setVMethodFilter] = useState('all');
  const [vAccountFilter, setVAccountFilter] = useState('all');

  const [vModalKind, setVModalKind] = useState(null); // 'receipt' | 'supplier' | 'expense' | null
  const [editingVId, setEditingVId] = useState(null);
  const [vForm, setVForm] = useState({
    partyName: '',
    phone: '',
    category: 'مصروفات عامة',
    invoiceRef: '',
    amount: '',
    date: todayIso,
    paymentMethod: 'نقدي',
    accountId: 'acc-cash-main',
    note: '',
  });
  const [viewVoucher, setViewVoucher] = useState(null);

  // =========================================================================
  // CHEQUES STATE (/cheques)
  // =========================================================================
  const [cTab, setCTab] = useState('all'); // 'all' | 'incoming' | 'outgoing' | 'due' | 'returned' | 'cleared' | 'ledger' | 'banks' | 'settings'
  const [cSearch, setCSearch] = useState('');
  const [cShowFilter, setCShowFilter] = useState(false);
  const [cBankFilter, setCBankFilter] = useState('all');
  const [cAccFilter, setCAccFilter] = useState('all');
  const [cDueFrom, setCDueFrom] = useState('');
  const [cDueTo, setCDueTo] = useState('');

  const [chequeModal, setChequeModal] = useState(false);
  const [editingCheckId, setEditingCheckId] = useState(null);
  const [chkForm, setChkForm] = useState({
    checkNumber: '',
    type: 'incoming',
    partyName: '',
    bank: 'البنك الأهلي المصري',
    dueDate: todayIso,
    amount: '',
    status: 'pending',
    source: 'مبيعات / عميل',
    invoiceRef: '',
    accountId: 'acc-cheques-main',
    projectTitle: '',
    note: '',
  });

  const savedBanks = (addonData.cheque_banks || []).length ? addonData.cheque_banks : DEFAULT_BANKS;
  const [bankModal, setBankModal] = useState(false);
  const [editingBankId, setEditingBankId] = useState(null);
  const [bankForm, setBankForm] = useState({ name: '', shortName: '', country: 'مصر', sortOrder: 1, active: true });

  const savedChequeSettings = (addonData.cheque_settings || [])[0] || {
    id: 'cheque-settings-main',
    requireNumber: false,
    requireDueDate: false,
    requireBank: false,
    enableEndorsement: false,
    defaultIncomingAccountId: 'acc-cheques-main',
    defaultOutgoingAccountId: 'acc-bank-main',
    alertDaysBeforeDue: 7,
  };
  const [cSettings, setCSettings] = useState(savedChequeSettings);

  // =========================================================================
  // PAGE 1: /vouchers — السندات
  // =========================================================================
  if (mode === 'vouchers') {
    const customers = contacts.filter((c) => c.type === 'customer' || c.type === 'both');
    const suppliers = contacts.filter((c) => c.type === 'supplier' || c.type === 'both');

    const countReceipt = savedVouchers.filter((v) => v.kind === 'receipt').length;
    const countSupplier = savedVouchers.filter((v) => v.kind === 'supplier').length;
    const countExpense = savedVouchers.filter((v) => v.kind === 'expense').length;

    const filteredVouchers = savedVouchers.filter((v) => {
      if (v.kind !== vTab) return false;
      if (vFrom && (v.date || '') < vFrom) return false;
      if (vTo && (v.date || '') > vTo) return false;
      if (vMethodFilter !== 'all' && v.paymentMethod !== vMethodFilter) return false;
      if (vAccountFilter !== 'all' && v.accountId !== vAccountFilter) return false;
      if (vSearch.trim()) {
        const q = vSearch.trim().toLowerCase();
        return (
          String(v.voucherNo || '').toLowerCase().includes(q) ||
          String(v.partyName || '').toLowerCase().includes(q) ||
          String(v.invoiceRef || '').toLowerCase().includes(q) ||
          String(v.category || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sumVouchers = filteredVouchers.reduce((s, v) => s + Number(v.amount || 0), 0);
    const byMethod = {};
    filteredVouchers.forEach((v) => {
      const m = v.paymentMethod || 'نقدي';
      byMethod[m] = (byMethod[m] || 0) + Number(v.amount || 0);
    });

    const openVoucherModal = (kind, existing = null) => {
      setVModalKind(kind);
      if (existing) {
        setEditingVId(existing.id);
        setVForm({
          partyName: existing.partyName || '',
          phone: existing.phone || '',
          category: existing.category || 'مصروفات عامة',
          invoiceRef: existing.invoiceRef || '',
          amount: String(existing.amount || ''),
          date: existing.date || todayIso,
          paymentMethod: existing.paymentMethod || 'نقدي',
          accountId: existing.accountId || accounts[0]?.id || 'acc-cash-main',
          note: existing.note || '',
        });
      } else {
        setEditingVId(null);
        setVForm({
          partyName: '',
          phone: '',
          category: 'مصروفات عامة',
          invoiceRef: '',
          amount: '',
          date: todayIso,
          paymentMethod: 'نقدي',
          accountId: accounts[0]?.id || 'acc-cash-main',
          note: '',
        });
      }
    };

    const handleSaveVoucher = async (e) => {
      e.preventDefault();
      if (!canManage) return showToast(t('ليس لديك صلاحية إضافة أو تعديل السندات', 'No permission'), 'error');
      const amt = Number(vForm.amount || 0);
      if (amt <= 0 || !vForm.partyName.trim()) return;
      const prefix = vModalKind === 'receipt' ? 'SP' : vModalKind === 'supplier' ? 'PP' : 'EP';
      const yr = new Date().getFullYear();
      const seq = String(savedVouchers.length + 1).padStart(4, '0');
      const existing = editingVId ? savedVouchers.find((x) => x.id === editingVId) : null;

      const rec = {
        id: editingVId || `vch-${Date.now()}`,
        voucherNo: existing?.voucherNo || `${prefix}${yr}/${seq}`,
        kind: vModalKind,
        partyName: vForm.partyName.trim(),
        phone: vForm.phone.trim(),
        category: vModalKind === 'expense' ? vForm.category : vModalKind === 'receipt' ? 'دفعة عميل' : 'دفعة مورد',
        invoiceRef: vForm.invoiceRef.trim() || '—',
        amount: amt,
        date: vForm.date || todayIso,
        paymentMethod: vForm.paymentMethod || 'نقدي',
        accountId: vForm.accountId || accounts[0]?.id || 'acc-cash-main',
        note: vForm.note.trim(),
        createdBy: existing?.createdBy || user?.name || 'admin',
        branch: settings.branchName || 'الفرع الرئيسي',
      };
      await saveAddonRecord('vouchers', rec);
      setVModalKind(null);
      setEditingVId(null);
      setVTab(vModalKind);
      showToast(t('تم حفظ السند وربطه بالحساب المالي بنجاح', 'Voucher saved and linked to account'));
    };

    const handleDeleteVoucher = async (v) => {
      if (!canManage) return showToast(t('ليس لديك صلاحية الحذف', 'No permission'), 'error');
      if (!window.confirm(t(`حذف السند ${v.voucherNo}؟`, `Delete voucher ${v.voucherNo}?`))) return;
      await removeAddonRecord('vouchers', v.id);
      showToast(t('تم حذف السند', 'Voucher deleted'));
    };

    const getAccountName = (id) => accounts.find((a) => a.id === id)?.name || 'غير مرتبط';

    return (
      <div className="space-y-4">
        {renderAccountingNavStrip()}

        {/* Header + 3 Top Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-blue-600" />
              {t('السندات', 'Vouchers')}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('عرض وإدارة جميع سندات القبض والصرف الموجودة في النظام.', 'View and manage all receipt and payment vouchers.')}
            </p>
          </div>
          {canManage && (
            <div className="flex flex-wrap items-center gap-2 no-print">
              <button
                onClick={() => openVoucherModal('receipt')}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('إضافة سند قبض – دفعات عملاء', 'Add Customer Receipt')}
              </button>
              <button
                onClick={() => openVoucherModal('supplier')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('إضافة سند صرف – دفعات موردين', 'Add Supplier Payment')}
              </button>
              <button
                onClick={() => openVoucherModal('expense')}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('إضافة سند صرف – مصروفات', 'Add Expense Voucher')}
              </button>
            </div>
          )}
        </div>

        {/* 3 Summary / Tab Cards */}
        <div className="grid sm:grid-cols-3 gap-3 no-print">
          {[
            { id: 'receipt', label: 'سندات القبض', count: countReceipt, color: 'emerald' },
            { id: 'supplier', label: 'سندات الصرف – المشتريات', count: countSupplier, color: 'blue' },
            { id: 'expense', label: 'سندات الصرف – المصروفات', count: countExpense, color: 'amber' },
          ].map((card) => {
            const active = vTab === card.id;
            return (
              <button
                key={card.id}
                onClick={() => setVTab(card.id)}
                className={`p-4 rounded-2xl border text-start transition cursor-pointer flex items-center justify-between ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                    : 'bg-white text-slate-800 border-slate-200/80 hover:border-blue-300'
                }`}
              >
                <span className="font-black text-sm">{card.label}</span>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-black ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {card.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filter Toolbar + Collapsible Panel */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-3 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setVShowAdv((p) => !p)}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5" />
              {t('التصفية', 'Filters')}
            </button>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                value={vSearch}
                onChange={(e) => setVSearch(e.target.value)}
                placeholder={t('بحث برقم السند أو الفاتورة أو الاسم...', 'Search voucher #, invoice, name...')}
                className="w-full ps-8 pe-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
              />
            </div>
            <input type="date" value={vFrom} onChange={(e) => setVFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
            <input type="date" value={vTo} onChange={(e) => setVTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
            <button
              onClick={() => {
                setVSearch('');
                setVFrom('');
                setVTo('');
                setVMethodFilter('all');
                setVAccountFilter('all');
              }}
              className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-extrabold cursor-pointer"
            >
              {t('مسح التصفية', 'Clear')}
            </button>
            <ExcelToolbar
              fileName={`السندات-${vTab}`}
              sheetName="السندات"
              headers={['رقم السند', 'التاريخ', 'الجهة / الاسم', 'الفاتورة / المرجع', 'المبلغ المدفوع', 'طريقة الدفع', 'الحساب المرتبط به']}
              rows={filteredVouchers.map((v) => [
                v.voucherNo,
                v.date,
                v.partyName,
                v.invoiceRef,
                v.amount,
                v.paymentMethod,
                getAccountName(v.accountId),
              ])}
            />
          </div>
          {vShowAdv && (
            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('طريقة الدفع', 'Payment Method')}</label>
                <select value={vMethodFilter} onChange={(e) => setVMethodFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="all">{t('كل', 'All')}</option>
                  <option value="نقدي">نقدي</option>
                  <option value="تحويل بنكي">تحويل بنكي</option>
                  <option value="بطاقة / شبكة">بطاقة / شبكة</option>
                  <option value="شيك">شيك</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('الحساب المرتبط به', 'Linked Account')}</label>
                <select value={vAccountFilter} onChange={(e) => setVAccountFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="all">{t('كل', 'All')}</option>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Vouchers Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-center">#</th>
                <th className="px-3 py-3 text-start">{t('رقم السند', 'Voucher #')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                {vTab === 'expense' && <th className="px-3 py-3 text-start">{t('فئة المصروف', 'Category')}</th>}
                <th className="px-3 py-3 text-start">
                  {vTab === 'receipt' ? t('العميل', 'Customer') : vTab === 'supplier' ? t('المورد', 'Supplier') : t('المستفيد / الوصف', 'Beneficiary')}
                </th>
                <th className="px-3 py-3 text-start">{t('نوع العملية', 'Operation')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة / المرجع', 'Invoice / Ref')}</th>
                <th className="px-3 py-3 text-end">{t('المبلغ المدفوع', 'Paid Amount')}</th>
                <th className="px-3 py-3 text-center">{t('طريقة الدفع', 'Method')}</th>
                <th className="px-3 py-3 text-start">{t('الحساب المرتبط به', 'Account')}</th>
                <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVouchers.length === 0 ? (
                <tr>
                  <td colSpan={vTab === 'expense' ? 11 : 10} className="px-4 py-10 text-center text-slate-400 font-bold">
                    {t('لا توجد سندات مسجلة في هذا القسم حتى الآن', 'No vouchers recorded yet')}
                  </td>
                </tr>
              ) : (
                filteredVouchers.map((v, idx) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center text-slate-400 font-bold">{idx + 1}</td>
                    <td className="px-3 py-2.5 font-mono font-black text-blue-700">{v.voucherNo}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">{v.date}</td>
                    {vTab === 'expense' && <td className="px-3 py-2.5 text-slate-600 font-bold">{v.category}</td>}
                    <td className="px-3 py-2.5 font-extrabold text-slate-900">{v.partyName}</td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {v.kind === 'receipt' ? 'سند قبض' : v.kind === 'supplier' ? 'سند صرف مشتريات' : 'سند صرف مصروفات'}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">{v.invoiceRef || '—'}</td>
                    <td className={`px-3 py-2.5 text-end font-black ${v.kind === 'receipt' ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {formatMoney(v.amount)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">{v.paymentMethod}</span>
                    </td>
                    <td className="px-3 py-2.5 font-bold text-blue-700">{getAccountName(v.accountId)}</td>
                    <td className="px-3 py-2.5 text-center no-print">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setViewVoucher(v)}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          title={t('فحص وطباعة', 'View & Print')}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canManage && (
                          <>
                            <button
                              onClick={() => openVoucherModal(v.kind, v)}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                              title={t('تعديل', 'Edit')}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteVoucher(v)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title={t('حذف', 'Delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 font-black">
                {t('عدد السندات:', 'Count:')} {filteredVouchers.length}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-black">
                {t('المجموع:', 'Total:')} {formatMoney(sumVouchers)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600">
              {Object.entries(byMethod).map(([m, val]) => (
                <span key={m} className="px-2 py-0.5 rounded bg-white border border-slate-200">
                  {m}: {formatMoney(val)}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Create / Edit Voucher Modal */}
        {vModalKind && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900">
                  {vModalKind === 'receipt'
                    ? t('دفعات العملاء - سند قبض', 'Customer Receipt Voucher')
                    : vModalKind === 'supplier'
                    ? t('دفعات الموردين - سند صرف', 'Supplier Payment Voucher')
                    : t('إضافة سند صرف – مصروفات', 'Add Expense Voucher')}
                </h3>
                <button onClick={() => setVModalKind(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveVoucher} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {vModalKind === 'receipt' ? t('اسم العميل:*', 'Customer:*') : vModalKind === 'supplier' ? t('اسم المورد:*', 'Supplier:*') : t('المستفيد / سبب الصرف:*', 'Beneficiary / Reason:*')}
                  </label>
                  <input
                    required
                    list="voucher-party-list"
                    value={vForm.partyName}
                    onChange={(e) => setVForm({ ...vForm, partyName: e.target.value })}
                    placeholder={t('اكتب للاختيار أو أدخل الاسم...', 'Type or select...')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <datalist id="voucher-party-list">
                    {(vModalKind === 'receipt' ? customers : vModalKind === 'supplier' ? suppliers : []).map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </div>

                {vModalKind === 'expense' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('فئة المصروف:', 'Expense Category:')}</label>
                    <select value={vForm.category} onChange={(e) => setVForm({ ...vForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                      <option value="مصروفات عامة">مصروفات عامة</option>
                      <option value="إيجار ومرافق">إيجار ومرافق</option>
                      <option value="رواتب وأجور">رواتب وأجور</option>
                      <option value="صيانة وتشغيل">صيانة وتشغيل</option>
                      <option value="تسويق وإعلانات">تسويق وإعلانات</option>
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('المبلغ المدفوع:*', 'Amount:*')}</label>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      value={vForm.amount}
                      onChange={(e) => setVForm({ ...vForm, amount: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('تاريخ:*', 'Date:*')}</label>
                    <input
                      type="date"
                      required
                      value={vForm.date}
                      onChange={(e) => setVForm({ ...vForm, date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('طريقة الدفع:*', 'Payment Method:*')}</label>
                    <select value={vForm.paymentMethod} onChange={(e) => setVForm({ ...vForm, paymentMethod: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                      <option value="نقدي">نقدي</option>
                      <option value="تحويل بنكي">تحويل بنكي</option>
                      <option value="بطاقة / شبكة">بطاقة / شبكة</option>
                      <option value="شيك">شيك</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('الحساب المرتبط به:*', 'Linked Account:*')}</label>
                    <select value={vForm.accountId} onChange={(e) => setVForm({ ...vForm, accountId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                      {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('رقم الفاتورة / المرجع', 'Invoice / Ref')}</label>
                    <input value={vForm.invoiceRef} onChange={(e) => setVForm({ ...vForm, invoiceRef: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('رقم الموبايل (اختياري)', 'Phone')}</label>
                    <input value={vForm.phone} onChange={(e) => setVForm({ ...vForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('ملاحظة الدفع', 'Payment Note')}</label>
                  <textarea rows={2} value={vForm.note} onChange={(e) => setVForm({ ...vForm, note: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setVModalKind(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ السند', 'Save Voucher')}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* View / Print Voucher Modal (فحص) */}
        {viewVoucher && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                <div>
                  <div className="text-xs font-bold text-slate-500">{settings.businessName || 'المغــــــربي كلاود'}</div>
                  <h3 className="font-black text-base text-slate-900">
                    {viewVoucher.kind === 'receipt' ? 'سند قبض — Receipt Voucher' : 'سند صرف — Payment Voucher'}
                  </h3>
                </div>
                <button onClick={() => setViewVoucher(null)} className="p-1 cursor-pointer no-print"><X className="w-4 h-4" /></button>
              </div>
              <div className="space-y-2 text-xs bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('الرقم المرجعي:', 'Ref #:')}</span><span className="font-mono font-black text-blue-700">{viewVoucher.voucherNo}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('بتاريخ:', 'Date:')}</span><span className="font-mono font-bold">{viewVoucher.date}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{viewVoucher.kind === 'receipt' ? t('استلمنا من السيد /:', 'Received from:') : t('صرفنا إلى السيد /:', 'Paid to:')}</span><span className="font-black text-slate-900">{viewVoucher.partyName}</span></div>
                {viewVoucher.phone && <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('الموبايل:', 'Phone:')}</span><span className="font-mono">{viewVoucher.phone}</span></div>}
                <div className="flex justify-between border-t border-slate-200 pt-2"><span className="text-slate-500 font-bold">{t('مبلغ وقدره:', 'Amount:')}</span><span className="text-base font-black text-emerald-700">{formatMoney(viewVoucher.amount)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('طريقة الدفع:', 'Method:')}</span><span className="font-bold">{viewVoucher.paymentMethod}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('الحساب المالي:', 'Account:')}</span><span className="font-bold">{getAccountName(viewVoucher.accountId)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('اسم المستخدم:', 'Created By:')}</span><span className="font-bold">{viewVoucher.createdBy}</span></div>
                {viewVoucher.note && <div className="pt-2 border-t border-slate-200 text-slate-600">{viewVoucher.note}</div>}
              </div>
              <div className="flex justify-end gap-2 no-print">
                <button onClick={() => setViewVoucher(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                <button onClick={() => window.print()} className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
                  <Printer className="w-3.5 h-3.5" />
                  {t('طباعة السند', 'Print Voucher')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // PAGE 2: /cheques — مركز الشيكات (All 9 Exact Cash Cloud Pill Tabs)
  // =========================================================================
  const todayMs = new Date(todayIso).getTime();
  const dayMs = 86400000;

  const kpiCounts = {
    incomingPending: checks.filter((c) => c.type === 'incoming' && c.status === 'pending').length,
    outgoingPending: checks.filter((c) => c.type === 'outgoing' && c.status === 'pending').length,
    dueToday: checks.filter((c) => c.status === 'pending' && c.dueDate === todayIso).length,
    within7: checks.filter((c) => {
      if (c.status !== 'pending' || !c.dueDate) return false;
      const diff = (new Date(c.dueDate).getTime() - todayMs) / dayMs;
      return diff >= 0 && diff <= 7;
    }).length,
    within30: checks.filter((c) => {
      if (c.status !== 'pending' || !c.dueDate) return false;
      const diff = (new Date(c.dueDate).getTime() - todayMs) / dayMs;
      return diff >= 0 && diff <= 30;
    }).length,
    overdue: checks.filter((c) => c.status === 'pending' && c.dueDate && c.dueDate < todayIso).length,
    cleared: checks.filter((c) => c.status === 'cleared' || c.status === 'collected').length,
    returned: checks.filter((c) => c.status === 'returned' || c.status === 'bounced').length,
  };

  const chequeTabs = [
    { id: 'all', label: 'الشيكات' },
    { id: 'incoming', label: 'الواردة' },
    { id: 'outgoing', label: 'الصادرة' },
    { id: 'due', label: 'المستحقة' },
    { id: 'returned', label: 'المرتجعة' },
    { id: 'cleared', label: 'المحصّلة' },
    { id: 'ledger', label: 'دفتر الشيكات' },
    { id: 'banks', label: 'البنوك' },
    { id: 'settings', label: 'الإعدادات' },
  ];

  const filteredChecks = checks.filter((c) => {
    if (cTab === 'incoming' && c.type !== 'incoming') return false;
    if (cTab === 'outgoing' && c.type !== 'outgoing') return false;
    if (cTab === 'due' && !(c.status === 'pending' && c.dueDate && c.dueDate <= todayIso)) return false;
    if (cTab === 'returned' && c.status !== 'returned' && c.status !== 'bounced') return false;
    if (cTab === 'cleared' && c.status !== 'cleared' && c.status !== 'collected') return false;
    if (cBankFilter !== 'all' && c.bank !== cBankFilter) return false;
    if (cAccFilter !== 'all' && c.accountId !== cAccFilter) return false;
    if (cDueFrom && (c.dueDate || '') < cDueFrom) return false;
    if (cDueTo && (c.dueDate || '') > cDueTo) return false;
    if (cSearch.trim()) {
      const q = cSearch.trim().toLowerCase();
      return (
        String(c.checkNumber || '').toLowerCase().includes(q) ||
        String(c.bank || '').toLowerCase().includes(q) ||
        String(c.partyName || '').toLowerCase().includes(q) ||
        String(c.invoiceRef || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSaveCheque = async (e) => {
    e.preventDefault();
    if (!canManage) return showToast(t('ليس لديك صلاحية', 'No permission'), 'error');
    const amt = Number(chkForm.amount || 0);
    if (amt <= 0) return;
    await saveCheck({
      id: editingCheckId || `chk-${Date.now()}`,
      ...chkForm,
      amount: amt,
      createdAt: todayIso,
    });
    setChequeModal(false);
    setEditingCheckId(null);
    showToast(t('تم حفظ بيانات الشيك بنجاح', 'Cheque saved'));
  };

  const handleUpdateCheckStatus = async (chk, nextStatus) => {
    if (!canManage) return showToast(t('ليس لديك صلاحية', 'No permission'), 'error');
    await saveCheck({ ...chk, status: nextStatus });
    showToast(
      nextStatus === 'cleared'
        ? t('تم تحصيل الشيك بنجاح', 'Cheque cleared')
        : t('تم تسجيل الشيك كمرتجع', 'Cheque marked returned')
    );
  };

  const handleSaveBank = async (e) => {
    e.preventDefault();
    if (!canManage) return showToast(t('ليس لديك صلاحية', 'No permission'), 'error');
    if (!(addonData.cheque_banks || []).length) {
      for (const b of DEFAULT_BANKS) await saveAddonRecord('cheque_banks', b);
    }
    await saveAddonRecord('cheque_banks', {
      id: editingBankId || `bnk-${Date.now()}`,
      ...bankForm,
      sortOrder: Number(bankForm.sortOrder || 1),
    });
    setBankModal(false);
    setEditingBankId(null);
    showToast(t('تم حفظ البنك بنجاح', 'Bank saved'));
  };

  const handleSaveChequeSettings = async (e) => {
    e.preventDefault();
    if (!canManage) return showToast(t('ليس لديك صلاحية', 'No permission'), 'error');
    await saveAddonRecord('cheque_settings', { ...cSettings, id: 'cheque-settings-main' });
    showToast(t('تم حفظ إعدادات الشيكات بنجاح', 'Cheque settings saved'));
  };

  const getAccName = (id) => accounts.find((a) => a.id === id)?.name || '—';

  return (
    <div className="space-y-4">
      {renderAccountingNavStrip()}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600" />
            {t('مركز الشيكات', 'Cheques Center')}
          </h1>
          <p className="text-xs text-slate-500">{t('إدارة الشيكات الواردة والصادرة والمستحقة والبنوك', 'Manage incoming, outgoing, due cheques & banks')}</p>
        </div>
        {canManage && cTab !== 'banks' && cTab !== 'settings' && (
          <button
            onClick={() => {
              setEditingCheckId(null);
              setChkForm({
                checkNumber: `CHK-${String(Date.now()).slice(-5)}`,
                type: 'incoming',
                partyName: '',
                bank: savedBanks[0]?.name || 'البنك الأهلي المصري',
                dueDate: todayIso,
                amount: '',
                status: 'pending',
                source: 'مبيعات / عميل',
                invoiceRef: '',
                accountId: cSettings.defaultIncomingAccountId || 'acc-cheques-main',
                projectTitle: '',
                note: '',
              });
              setChequeModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print"
          >
            <Plus className="w-4 h-4" />
            {t('إضافة شيك جديد', 'Add Cheque')}
          </button>
        )}
      </div>

      {/* 9 Horizontal Pill Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print">
        {chequeTabs.map((tb) => (
          <button
            key={tb.id}
            onClick={() => setCTab(tb.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
              cTab === tb.id ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* TABS 1-6: CHEQUES LIST */}
      {['all', 'incoming', 'outgoing', 'due', 'returned', 'cleared'].includes(cTab) && (
        <>
          {/* 8 KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'واردة قيد التحصيل', val: kpiCounts.incomingPending, target: 'incoming', cls: 'text-blue-700' },
              { label: 'صادرة غير مصروفة', val: kpiCounts.outgoingPending, target: 'outgoing', cls: 'text-indigo-700' },
              { label: 'مستحق اليوم', val: kpiCounts.dueToday, target: 'due', cls: 'text-amber-700' },
              { label: 'خلال 7 أيام', val: kpiCounts.within7, target: 'all', cls: 'text-cyan-700' },
              { label: 'خلال 30 يوم', val: kpiCounts.within30, target: 'all', cls: 'text-slate-700' },
              { label: 'متأخر', val: kpiCounts.overdue, target: 'due', cls: 'text-rose-700' },
              { label: 'محصّلة', val: kpiCounts.cleared, target: 'cleared', cls: 'text-emerald-700' },
              { label: 'مرتجع', val: kpiCounts.returned, target: 'returned', cls: 'text-rose-600' },
            ].map((k, idx) => (
              <button
                key={idx}
                onClick={() => setCTab(k.target)}
                className="bg-white rounded-2xl p-3.5 border border-slate-200/80 hover:border-blue-300 text-start cursor-pointer transition"
              >
                <div className="text-[11px] font-bold text-slate-500">{k.label}</div>
                <div className={`text-xl font-black mt-1 ${k.cls}`}>{k.val}</div>
              </button>
            ))}
          </div>

          {/* Search & Collapsible Filter */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-3 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <button
                  onClick={() => setCShowFilter((p) => !p)}
                  className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Filter className="w-3.5 h-3.5" />
                  {t('التصفية (اختياري)', 'Filter (Optional)')}
                </button>
                <input
                  value={cSearch}
                  onChange={(e) => setCSearch(e.target.value)}
                  placeholder={t('رقم شيك، بنك، عميل، مرجع...', 'Cheque #, bank, customer, ref...')}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs w-64 outline-none"
                />
              </div>
              <ExcelToolbar
                fileName={`الشيكات-${cTab}`}
                sheetName="الشيكات"
                headers={['رقم الشيك', 'اسم البنك', 'النوع', 'المبلغ', 'تاريخ الاستحقاق', 'العميل / المورد', 'مصدر العملية', 'المرجع', 'الحساب', 'الحالة']}
                rows={filteredChecks.map((c) => [
                  c.checkNumber,
                  c.bank,
                  c.type === 'incoming' ? 'وارد' : 'صادر',
                  c.amount,
                  c.dueDate,
                  c.partyName,
                  c.source || '',
                  c.invoiceRef || '',
                  getAccName(c.accountId),
                  c.status,
                ])}
              />
            </div>
            {cShowFilter && (
              <div className="grid sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
                <select value={cBankFilter} onChange={(e) => setCBankFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="all">{t('كل البنوك', 'All Banks')}</option>
                  {savedBanks.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
                </select>
                <select value={cAccFilter} onChange={(e) => setCAccFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="all">{t('كل الحسابات', 'All Accounts')}</option>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
                <input type="date" value={cDueFrom} onChange={(e) => setCDueFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
                <input type="date" value={cDueTo} onChange={(e) => setCDueTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
              </div>
            )}
          </div>

          {/* 12-Column Cheques Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('رقم الشيك', 'Cheque #')}</th>
                  <th className="px-3 py-3 text-start">{t('اسم البنك', 'Bank')}</th>
                  <th className="px-3 py-3 text-center">{t('النوع', 'Type')}</th>
                  <th className="px-3 py-3 text-end">{t('المبلغ المدفوع', 'Amount')}</th>
                  <th className="px-3 py-3 text-center">{t('تاريخ الاستحقاق', 'Due Date')}</th>
                  <th className="px-3 py-3 text-start">{t('العميل / المورد', 'Party')}</th>
                  <th className="px-3 py-3 text-start">{t('مصدر العملية', 'Source')}</th>
                  <th className="px-3 py-3 text-start">{t('رقم الفاتورة / المرجع', 'Ref')}</th>
                  <th className="px-3 py-3 text-start">{t('الحساب المرتبط بالمبلغ', 'Account')}</th>
                  <th className="px-3 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-3 py-3 text-start">{t('عنوان المشروع', 'Project')}</th>
                  <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredChecks.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا توجد شيكات مطابقة', 'No cheques found')}</td>
                  </tr>
                ) : (
                  filteredChecks.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-mono font-black text-blue-700">{c.checkNumber}</td>
                      <td className="px-3 py-2.5 font-bold text-slate-700">{c.bank}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${c.type === 'incoming' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                          {c.type === 'incoming' ? t('وارد', 'Incoming') : t('صادر', 'Outgoing')}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-end font-black text-slate-900">{formatMoney(c.amount)}</td>
                      <td className="px-3 py-2.5 text-center font-mono text-slate-600">{c.dueDate}</td>
                      <td className="px-3 py-2.5 font-extrabold text-slate-900">{c.partyName}</td>
                      <td className="px-3 py-2.5 text-slate-500">{c.source || '—'}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-600">{c.invoiceRef || '—'}</td>
                      <td className="px-3 py-2.5 font-bold text-blue-700">{getAccName(c.accountId)}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                            c.status === 'cleared' || c.status === 'collected'
                              ? 'bg-emerald-100 text-emerald-800'
                              : c.status === 'returned' || c.status === 'bounced'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {c.status === 'cleared' || c.status === 'collected'
                            ? t('محصّل', 'Cleared')
                            : c.status === 'returned' || c.status === 'bounced'
                            ? t('مرتجع', 'Returned')
                            : t('قيد التحصيل', 'Pending')}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">{c.projectTitle || '—'}</td>
                      <td className="px-3 py-2.5 text-center no-print">
                        {canManage && (
                          <div className="inline-flex items-center gap-1">
                            {c.status === 'pending' && (
                              <>
                                <button onClick={() => handleUpdateCheckStatus(c, 'cleared')} className="p-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer" title={t('تحصيل', 'Clear')}>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => handleUpdateCheckStatus(c, 'returned')} className="p-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer" title={t('مرتجع', 'Return')}>
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => {
                                if (!window.confirm(t('حذف هذا الشيك؟', 'Delete cheque?'))) return;
                                removeCheck(c.id);
                              }}
                              className="p-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title={t('حذف', 'Delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 7: CHEQUE LEDGER (دفتر الشيكات — 10 Columns) */}
      {cTab === 'ledger' && (
        <div className="space-y-3">
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 text-xs font-bold text-blue-800 flex items-center gap-2">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>{t('لن يتم إنشاء قيود محاسبية جديدة من هذه الصفحة — هذا عرض تحليلي لدفتر حركة الشيكات.', 'Analytical cheque ledger — no new accounting entries created here.')}</span>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                  <th className="px-3 py-3 text-start">{t('رقم الشيك', 'Cheque #')}</th>
                  <th className="px-3 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-3 py-3 text-start">{t('الحساب المصدر', 'Source Account')}</th>
                  <th className="px-3 py-3 text-start">{t('الحساب المستلم', 'Dest Account')}</th>
                  <th className="px-3 py-3 text-end">{t('مدين', 'Debit')}</th>
                  <th className="px-3 py-3 text-end">{t('دائن', 'Credit')}</th>
                  <th className="px-3 py-3 text-start">{t('رقم الفاتورة / المرجع', 'Ref')}</th>
                  <th className="px-3 py-3 text-start">{t('مصدر العملية', 'Source')}</th>
                  <th className="px-3 py-3 text-start">{t('ملاحظات', 'Notes')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {checks.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2.5 font-mono">{c.dueDate}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{c.checkNumber}</td>
                    <td className="px-3 py-2.5 text-center font-bold">{c.status}</td>
                    <td className="px-3 py-2.5">{c.type === 'incoming' ? c.partyName : getAccName(c.accountId)}</td>
                    <td className="px-3 py-2.5">{c.type === 'incoming' ? getAccName(c.accountId) : c.partyName}</td>
                    <td className="px-3 py-2.5 text-end font-black text-emerald-700">{c.type === 'incoming' ? formatMoney(c.amount) : '—'}</td>
                    <td className="px-3 py-2.5 text-end font-black text-rose-700">{c.type === 'outgoing' ? formatMoney(c.amount) : '—'}</td>
                    <td className="px-3 py-2.5 font-mono">{c.invoiceRef || '—'}</td>
                    <td className="px-3 py-2.5">{c.source || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-500">{c.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 8: BANKS (البنوك — 6 Columns + Add Bank Modal) */}
      {cTab === 'banks' && (
        <div className="space-y-3">
          <div className="flex justify-end no-print">
            {canManage && (
              <button
                onClick={() => {
                  setEditingBankId(null);
                  setBankForm({ name: '', shortName: '', country: 'مصر', sortOrder: savedBanks.length + 1, active: true });
                  setBankModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                {t('إضافة بنك', 'Add Bank')}
              </button>
            )}
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-start">{t('اسم البنك', 'Bank Name')}</th>
                  <th className="px-4 py-3 text-center">{t('الاختصار', 'Short')}</th>
                  <th className="px-4 py-3 text-center">{t('الدولة', 'Country')}</th>
                  <th className="px-4 py-3 text-center">{t('ترتيب العرض', 'Order')}</th>
                  <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-4 py-3 text-center">{t('خيار', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {savedBanks.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{b.name}</td>
                    <td className="px-4 py-3 text-center font-mono font-bold text-blue-700">{b.shortName || '—'}</td>
                    <td className="px-4 py-3 text-center">{b.country || 'مصر'}</td>
                    <td className="px-4 py-3 text-center font-bold">{b.sortOrder || 1}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${b.active !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {b.active !== false ? t('نشط', 'Active') : t('معطل', 'Inactive')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {canManage && (
                        <button
                          onClick={() => {
                            setEditingBankId(b.id);
                            setBankForm({ name: b.name, shortName: b.shortName || '', country: b.country || 'مصر', sortOrder: b.sortOrder || 1, active: b.active !== false });
                            setBankModal(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold cursor-pointer"
                        >
                          {t('تعديل', 'Edit')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 9: CHEQUE SETTINGS (الإعدادات) */}
      {cTab === 'settings' && (
        <form onSubmit={handleSaveChequeSettings} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 max-w-2xl">
          <div className="flex items-center gap-2 font-black text-sm text-slate-900 border-b border-slate-100 pb-3">
            <Settings className="w-4 h-4 text-blue-600" />
            {t('إعدادات مركز الشيكات', 'Cheques Settings')}
          </div>
          <p className="text-xs text-slate-500">{t('كل الحقول اختيارية افتراضيًا ولا تؤثر على الدفعات القديمة.', 'All fields are optional by default.')}</p>
          <div className="space-y-2.5 text-xs font-bold text-slate-700">
            {[
              ['requireNumber', 'إلزام رقم الشيك'],
              ['requireDueDate', 'إلزام تاريخ الاستحقاق'],
              ['requireBank', 'إلزام البنك'],
              ['enableEndorsement', 'تفعيل تجيير الشيك (استخدام شيك وارد لسداد دفعة مورد)'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!cSettings[key]}
                  onChange={(e) => setCSettings({ ...cSettings, [key]: e.target.checked })}
                  className="w-4 h-4 rounded accent-blue-600"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('الحساب الافتراضي للشيكات الواردة', 'Default Incoming Account')}</label>
              <select value={cSettings.defaultIncomingAccountId || ''} onChange={(e) => setCSettings({ ...cSettings, defaultIncomingAccountId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">{t('الحساب الافتراضي للشيكات الصادرة', 'Default Outgoing Account')}</label>
              <select value={cSettings.defaultOutgoingAccountId || ''} onChange={(e) => setCSettings({ ...cSettings, defaultOutgoingAccountId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">{t('أيام التنبيه قبل الاستحقاق', 'Alert Days Before Due')}</label>
            <input type="number" min="1" max="60" value={cSettings.alertDaysBeforeDue || 7} onChange={(e) => setCSettings({ ...cSettings, alertDaysBeforeDue: Number(e.target.value) })} className="w-32 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ الإعدادات', 'Save Settings')}</button>
          </div>
        </form>
      )}

      {/* Add Cheque Modal */}
      {chequeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900">{t('إضافة شيك جديد', 'Add New Cheque')}</h3>
              <button onClick={() => setChequeModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveCheque} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('رقم الشيك:*', 'Cheque #:*')}</label>
                  <input required value={chkForm.checkNumber} onChange={(e) => setChkForm({ ...chkForm, checkNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('النوع:*', 'Type:*')}</label>
                  <select value={chkForm.type} onChange={(e) => setChkForm({ ...chkForm, type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                    <option value="incoming">{t('وارد (من عميل)', 'Incoming')}</option>
                    <option value="outgoing">{t('صادر (لمورد)', 'Outgoing')}</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('العميل / المورد:*', 'Party:*')}</label>
                  <input required value={chkForm.partyName} onChange={(e) => setChkForm({ ...chkForm, partyName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم البنك:', 'Bank:')}</label>
                  <select value={chkForm.bank} onChange={(e) => setChkForm({ ...chkForm, bank: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                    {savedBanks.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('المبلغ:*', 'Amount:*')}</label>
                  <input type="number" required min="0.01" step="0.01" value={chkForm.amount} onChange={(e) => setChkForm({ ...chkForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('تاريخ الاستحقاق:*', 'Due Date:*')}</label>
                  <input type="date" required value={chkForm.dueDate} onChange={(e) => setChkForm({ ...chkForm, dueDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الحساب المرتبط:', 'Linked Account:')}</label>
                  <select value={chkForm.accountId} onChange={(e) => setChkForm({ ...chkForm, accountId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                    {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('رقم الفاتورة / المرجع', 'Ref')}</label>
                  <input value={chkForm.invoiceRef} onChange={(e) => setChkForm({ ...chkForm, invoiceRef: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setChequeModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ الشيك', 'Save Cheque')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Bank Modal */}
      {bankModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900">{editingBankId ? t('تعديل بنك', 'Edit Bank') : t('إضافة بنك', 'Add Bank')}</h3>
              <button onClick={() => setBankModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveBank} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم البنك:*', 'Bank Name:*')}</label>
                <input required value={bankForm.name} onChange={(e) => setBankForm({ ...bankForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الاختصار', 'Short')}</label>
                  <input value={bankForm.shortName} onChange={(e) => setBankForm({ ...bankForm, shortName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الدولة', 'Country')}</label>
                  <input value={bankForm.country} onChange={(e) => setBankForm({ ...bankForm, country: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-bold">
                <input type="checkbox" checked={bankForm.active} onChange={(e) => setBankForm({ ...bankForm, active: e.target.checked })} className="w-4 h-4 accent-blue-600" />
                {t('نشط', 'Active')}
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setBankModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ', 'Save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
