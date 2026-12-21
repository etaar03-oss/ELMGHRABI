import React, { useState, useMemo, useEffect } from 'react';
import {
  Wallet,
  Plus,
  BookOpen,
  ArrowLeftRight,
  ArrowDownToLine,
  Edit3,
  Lock,
  Unlock,
  Printer,
  Filter,
  Search,
  AlertCircle,
  X,
  TrendingUp,
  Scale,
  Activity,
  Landmark,
  FileSpreadsheet,
  ChevronRight,
  Trash2,
  Link2,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import {
  DEFAULT_ACCOUNT_TYPES,
  DEFAULT_ACCOUNTS,
  buildAccountingSnapshot,
} from '../utils/accountingEngine';
import { getBranchScope, sameBranchName } from '../utils/branchAccess';
import { getProfitLossAccess } from '../utils/planAccess';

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

export function AccountingSuitePage({ mode, onSelectTab }) {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    invoices,
    purchases,
    expenses,
    products,
    installments,
    contacts,
    checks,
    settings,
    plans,
    activeBusinessId,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const canManage = hasPermission('account.edit_tx') || hasPermission('account.enable') || hasPermission('settings.business');
  const todayIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const yearStartIso = `${new Date(Date.now() - new Date().getTimezoneOffset() * 60000).getFullYear()}-01-01`;

  // Shared Date/Branch Filter States for Reports
  const [dateFrom, setDateFrom] = useState(yearStartIso);
  const [dateTo, setDateTo] = useState(todayIso);
  const [branchFilter, setBranchFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(true);

  const allBranchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    invoices.forEach((i) => i.branch && s.add(i.branch));
    return Array.from(s);
  }, [settings.branchName, addonData.branches, invoices]);

  const {
    showBranchFilter,
    canViewAllBranches,
    scopedBranchesList: branchesList,
    effectiveBranchFilter,
  } = getBranchScope({
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    allBranches: allBranchesList,
    requestedBranch: branchFilter,
  });

  useEffect(() => {
    setSelectedLedgerAccId(null);
  }, [activeBusinessId, effectiveBranchFilter]);

  // Unified live accounting snapshot (strictly scoped to effectiveBranchFilter)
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
        branchFilter: effectiveBranchFilter,
      }),
    [addonData, invoices, purchases, expenses, products, contacts, checks, settings, effectiveBranchFilter]
  );

  const { accountTypes, accounts, unifiedTxns, unlinkedCount, metrics } = snapshot;

  // Ensure default accounts/types can be initialized strictly inside the active subscriber's workspace & branch
  const ensureDefaultAccountsPersisted = async () => {
    if (!(addonData.accounts || []).length) {
      const targetBranch =
        effectiveBranchFilter !== 'all'
          ? effectiveBranchFilter
          : branchesList[0] || settings.branchName || 'الفرع الرئيسي';
      for (const acc of DEFAULT_ACCOUNTS) {
        await saveAddonRecord('accounts', {
          ...acc,
          branch: targetBranch,
          createdBy: user?.displayName || user?.name || user?.username || 'المدير',
          createdAt: todayIso,
        });
      }
      showToast(t('تم تهيئة الحسابات الافتراضية لهذا الحساب بنجاح', 'Default accounts initialized'));
    }
  };
  const ensureDefaultTypesPersisted = async () => {
    if (!(addonData.account_types || []).length) {
      for (const tp of DEFAULT_ACCOUNT_TYPES) {
        await saveAddonRecord('account_types', tp);
      }
    }
  };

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

  // =========================================================================
  // Shared Navigation Strip across all 10 Accounting Routes
  // =========================================================================
  const renderAccountingNavStrip = () => {
    const visibleRoutes = ACCOUNTING_QUICK_ROUTES.filter((r) => r.id === mode || plAccess.canAccessNavTab(r.id));
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print overflow-x-auto">
        {visibleRoutes.map((r) => {
          const active = mode === r.id;
          return (
            <button
              key={r.id}
              onClick={() => onSelectTab?.(r.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'gradient-brand-rtl text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {r.label}
            </button>
          );
        })}
      </div>
    );
  };

  // =========================================================================
  // Local States for Accounts Chart & Account Book
  // =========================================================================
  const [chartTab, setChartTab] = useState('accounts'); // 'accounts' | 'types'
  const [statusFilter, setStatusFilter] = useState('active'); // 'active' | 'closed' | 'all'
  const [accSearch, setAccSearch] = useState('');
  const [selectedLedgerAccId, setSelectedLedgerAccId] = useState(null);
  const [ledgerFrom, setLedgerFrom] = useState(yearStartIso);
  const [ledgerTo, setLedgerTo] = useState(todayIso);
  const [ledgerType, setLedgerType] = useState('all'); // 'all' | 'debit' | 'credit'

  // Modals: Add/Edit Account, Deposit, Transfer, Account Type
  const [accModal, setAccModal] = useState(false);
  const [editingAccId, setEditingAccId] = useState(null);
  const [accForm, setAccForm] = useState({
    name: '',
    accountNumber: '',
    accountTypeId: 'at-curr-assets',
    openingBalance: '0',
    branch: '',
    note: '',
  });

  const [depositModal, setDepositModal] = useState(false);
  const [depositForm, setDepositForm] = useState({
    accountId: 'acc-cash-main',
    amount: '',
    date: todayIso,
    note: '',
  });

  const [transferModal, setTransferModal] = useState(false);
  const [transferForm, setTransferForm] = useState({
    fromAccountId: 'acc-cash-main',
    toAccountId: 'acc-bank-main',
    amount: '',
    date: todayIso,
    note: '',
  });

  const [typeModal, setTypeModal] = useState(false);
  const [editingTypeId, setEditingTypeId] = useState(null);
  const [typeForm, setTypeForm] = useState({
    name: '',
    primaryType: 'debit',
    parentId: '',
  });

  // P&L states
  const [plTab, setPlTab] = useState('products');
  const [plSearch, setPlSearch] = useState('');
  const [plExplainModal, setPlExplainModal] = useState(null);

  // Cash Flow states
  const [cfAccountId, setCfAccountId] = useState('all');
  const [cfTxnType, setCfTxnType] = useState('all');
  const [cfSearch, setCfSearch] = useState('');

  // Account Movements states
  const [mvAccountId, setMvAccountId] = useState('all');
  const [mvSearch, setMvSearch] = useState('');
  const [linkModalTx, setLinkModalTx] = useState(null);
  const [linkAccountId, setLinkAccountId] = useState('');

  // Branch list resolved at component top via getBranchScope

  // =========================================================================
  // Handlers for Accounts Chart
  // =========================================================================
  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (!canManage) return showToast(t('ليس لديك صلاحية تعديل الحسابات', 'No permission'), 'error');
    if (!accForm.name.trim() || !accForm.accountNumber.trim()) return;
    const existing = editingAccId ? accounts.find((a) => a.id === editingAccId) : null;
    const defaultBranchName =
      effectiveBranchFilter !== 'all'
        ? effectiveBranchFilter
        : branchesList[0] || settings.branchName || 'الفرع الرئيسي';
    const rec = {
      id: editingAccId || `acc-${Date.now()}`,
      name: accForm.name.trim(),
      accountNumber: accForm.accountNumber.trim(),
      accountTypeId: accForm.accountTypeId || 'at-curr-assets',
      openingBalance: Number(accForm.openingBalance || 0),
      branch: (showBranchFilter ? accForm.branch : defaultBranchName) || existing?.branch || defaultBranchName,
      note: accForm.note.trim(),
      status: existing?.status || 'active',
      createdBy: existing?.createdBy || user?.displayName || user?.name || 'admin',
      createdAt: existing?.createdAt || todayIso,
    };
    await saveAddonRecord('accounts', rec);
    setAccModal(false);
    setEditingAccId(null);
    showToast(editingAccId ? t('تم تحديث الحساب المالي بنجاح', 'Account updated') : t('تم إضافة الحساب المالي بنجاح', 'Account created'));
  };

  const handleToggleAccountStatus = async (acc) => {
    if (!canManage) return showToast(t('ليس لديك صلاحية', 'No permission'), 'error');
    await ensureDefaultAccountsPersisted();
    const nextStatus = acc.status === 'closed' ? 'active' : 'closed';
    await saveAddonRecord('accounts', { ...acc, status: nextStatus });
    showToast(nextStatus === 'closed' ? t('تم إغلاق الحساب', 'Account closed') : t('تم إعادة تفعيل الحساب', 'Account reopened'));
  };

  const handleSaveDeposit = async (e) => {
    e.preventDefault();
    if (!canManage) return showToast(t('ليس لديك صلاحية', 'No permission'), 'error');
    const amt = Number(depositForm.amount || 0);
    if (amt <= 0) return showToast(t('أدخل مبلغ إيداع صحيح', 'Invalid amount'), 'error');
    await ensureDefaultAccountsPersisted();
    await saveAddonRecord('account_txns', {
      id: `dep-${Date.now()}`,
      kind: 'deposit',
      accountId: depositForm.accountId,
      amount: amt,
      date: depositForm.date || todayIso,
      note: depositForm.note.trim(),
      refNo: `DEP-${String(Date.now()).slice(-5)}`,
      createdBy: user?.name || 'admin',
      branch: settings.branchName || 'الفرع الرئيسي',
    });
    setDepositModal(false);
    setDepositForm({ accountId: accounts[0]?.id || 'acc-cash-main', amount: '', date: todayIso, note: '' });
    showToast(t('تم تسجيل الإيداع الافتتاحي وتحديث رصيد الحساب', 'Deposit recorded'));
  };

  const handleSaveTransfer = async (e) => {
    e.preventDefault();
    if (!canManage) return showToast(t('ليس لديك صلاحية', 'No permission'), 'error');
    const amt = Number(transferForm.amount || 0);
    if (amt <= 0) return showToast(t('أدخل مبلغ تحويل صحيح', 'Invalid amount'), 'error');
    if (transferForm.fromAccountId === transferForm.toAccountId) {
      return showToast(t('اختر حسابين مختلفين للتحويل', 'Select two different accounts'), 'error');
    }
    await ensureDefaultAccountsPersisted();
    await saveAddonRecord('account_txns', {
      id: `trf-${Date.now()}`,
      kind: 'transfer',
      fromAccountId: transferForm.fromAccountId,
      toAccountId: transferForm.toAccountId,
      amount: amt,
      date: transferForm.date || todayIso,
      note: transferForm.note.trim(),
      refNo: `TRF-${String(Date.now()).slice(-5)}`,
      createdBy: user?.name || 'admin',
      branch: settings.branchName || 'الفرع الرئيسي',
    });
    setTransferModal(false);
    setTransferForm({
      fromAccountId: accounts[0]?.id || 'acc-cash-main',
      toAccountId: accounts[1]?.id || accounts[0]?.id || 'acc-bank-main',
      amount: '',
      date: todayIso,
      note: '',
    });
    showToast(t('تم تنفيذ التحويل بين الحسابات بنجاح', 'Fund transfer completed'));
  };

  const handleSaveAccountType = async (e) => {
    e.preventDefault();
    if (!canManage) return showToast(t('ليس لديك صلاحية', 'No permission'), 'error');
    if (!typeForm.name.trim()) return;
    await ensureDefaultTypesPersisted();
    const rec = {
      id: editingTypeId || `at-${Date.now()}`,
      name: typeForm.name.trim(),
      primaryType: typeForm.primaryType || 'debit',
      parentId: typeForm.parentId || null,
    };
    await saveAddonRecord('account_types', rec);
    setTypeModal(false);
    setEditingTypeId(null);
    showToast(t('تم حفظ نوع الحساب بنجاح', 'Account type saved'));
  };

  const handleDeleteAccountType = async (tp) => {
    if (!canManage) return showToast(t('ليس لديك صلاحية الحذف', 'No permission'), 'error');
    if (tp.isSystem) return showToast(t('لا يمكن حذف التصنيف الأساسي للنظام', 'Cannot delete system type'), 'error');
    if (!window.confirm(t(`حذف نوع الحساب "${tp.name}"؟`, `Delete "${tp.name}"?`))) return;
    await removeAddonRecord('account_types', tp.id);
    showToast(t('تم حذف نوع الحساب', 'Account type deleted'));
  };

  // =========================================================================
  // 1. /account/account/{id} — دفتر الأستاذ (Account Book View)
  // =========================================================================
  if (mode === 'accounts-chart' && selectedLedgerAccId) {
    const ledgerAcc = accounts.find((a) => a.id === selectedLedgerAccId);
    if (!ledgerAcc) {
      setSelectedLedgerAccId(null);
    } else {
      const accTxns = unifiedTxns
        .filter((tx) => tx.accountId === ledgerAcc.id)
        .filter((tx) => (!ledgerFrom || tx.date >= ledgerFrom) && (!ledgerTo || tx.date <= ledgerTo))
        .filter((tx) => (ledgerType === 'all' ? true : ledgerType === 'debit' ? tx.debit > 0 : tx.credit > 0));

      let running = 0;
      const rowsWithBalance = accTxns.map((tx) => {
        if (ledgerAcc.primaryType === 'credit') {
          running += Number(tx.credit || 0) - Number(tx.debit || 0);
        } else {
          running += Number(tx.debit || 0) - Number(tx.credit || 0);
        }
        return { ...tx, runningBalance: Number(running.toFixed(2)) };
      });

      const sumDebit = rowsWithBalance.reduce((s, r) => s + Number(r.debit || 0), 0);
      const sumCredit = rowsWithBalance.reduce((s, r) => s + Number(r.credit || 0), 0);

      return (
        <div className="space-y-4">
          {renderAccountingNavStrip()}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedLedgerAccId(null)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer no-print"
              >
                <ChevronRight className="w-4 h-4" />
                {t('العودة لقائمة الحسابات', 'Back to Accounts')}
              </button>
              <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                {t('دفتر الأستاذ', 'Account Book')} — {ledgerAcc.name}
              </h1>
            </div>
            <div className="flex items-center gap-2 no-print">
              <ExcelToolbar
                fileName={`دفتر-الأستاذ-${ledgerAcc.accountNumber}`}
                sheetName="دفتر الأستاذ"
                headers={['التاريخ', 'الوصف', 'طريقة الدفع', 'تفاصيل الدفع', 'ملاحظة', 'أضيفت بواسطة', 'مدين', 'دائن', 'الرصيد']}
                rows={rowsWithBalance.map((r) => [
                  r.date,
                  r.description,
                  r.paymentMethod,
                  r.paymentDetails,
                  r.note,
                  r.createdBy,
                  r.debit,
                  r.credit,
                  r.runningBalance,
                ])}
              />
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {t('طباعة', 'Print')}
              </button>
            </div>
          </div>

          {/* Account Summary Card */}
          <div className="grid sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
              <div className="text-[11px] font-bold text-slate-500">{t('اسم الحساب', 'Account Name')}</div>
              <div className="text-sm font-black text-slate-900 mt-1">{ledgerAcc.name}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
              <div className="text-[11px] font-bold text-slate-500">{t('نوع الحساب', 'Account Type')}</div>
              <div className="text-sm font-black text-blue-700 mt-1">
                {ledgerAcc.parentTypeName} {ledgerAcc.subTypeName !== '—' ? `— ${ledgerAcc.subTypeName}` : ''}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
              <div className="text-[11px] font-bold text-slate-500">{t('رقم الحساب', 'Account Number')}</div>
              <div className="text-sm font-mono font-black text-slate-800 mt-1">{ledgerAcc.accountNumber}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
              <div className="text-[11px] font-bold text-slate-500">{t('الرصيد الحالي', 'Current Balance')}</div>
              <div className={`text-lg font-black mt-0.5 ${ledgerAcc.balance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {formatMoney(ledgerAcc.balance)}
              </div>
            </div>
          </div>

          {/* Filter Box */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-3 gap-3 no-print">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('من تاريخ', 'From Date')}</label>
              <input type="date" value={ledgerFrom} onChange={(e) => setLedgerFrom(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('إلى تاريخ', 'To Date')}</label>
              <input type="date" value={ledgerTo} onChange={(e) => setLedgerTo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('نوع العملية', 'Transaction Type')}</label>
              <select value={ledgerType} onChange={(e) => setLedgerType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="all">{t('كل', 'All')}</option>
                <option value="debit">{t('مدين', 'Debit')}</option>
                <option value="credit">{t('دائن', 'Credit')}</option>
              </select>
            </div>
          </div>

          {/* 10-Column Account Book Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                  <th className="px-3 py-3 text-start">{t('الوصف', 'Description')}</th>
                  <th className="px-3 py-3 text-start">{t('طريقة الدفع', 'Payment Method')}</th>
                  <th className="px-3 py-3 text-start">{t('تفاصيل الدفع', 'Payment Details')}</th>
                  <th className="px-3 py-3 text-start">{t('ملاحظة', 'Note')}</th>
                  <th className="px-3 py-3 text-center">{t('أضيفت بواسطة', 'Added By')}</th>
                  <th className="px-3 py-3 text-end">{t('مدين', 'Debit')}</th>
                  <th className="px-3 py-3 text-end">{t('دائن', 'Credit')}</th>
                  <th className="px-3 py-3 text-end">{t('الرصيد', 'Balance')}</th>
                  <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rowsWithBalance.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-10 text-center text-slate-400 font-bold">
                      {t('لا توجد حركات مسجلة لهذا الحساب في الفترة المحددة', 'No transactions found for this period')}
                    </td>
                  </tr>
                ) : (
                  rowsWithBalance.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap">{r.date}</td>
                      <td className="px-3 py-2.5 font-bold text-slate-800">{r.description}</td>
                      <td className="px-3 py-2.5 text-slate-600">{r.paymentMethod}</td>
                      <td className="px-3 py-2.5 text-slate-500">{r.paymentDetails}</td>
                      <td className="px-3 py-2.5 text-slate-500">{r.note || '—'}</td>
                      <td className="px-3 py-2.5 text-center text-slate-600">{r.createdBy}</td>
                      <td className="px-3 py-2.5 text-end font-black text-emerald-700">{r.debit > 0 ? formatMoney(r.debit) : '—'}</td>
                      <td className="px-3 py-2.5 text-end font-black text-rose-700">{r.credit > 0 ? formatMoney(r.credit) : '—'}</td>
                      <td className="px-3 py-2.5 text-end font-black text-slate-900">{formatMoney(r.runningBalance)}</td>
                      <td className="px-3 py-2.5 text-center no-print">
                        {r.isManual && r.raw?.id && canManage ? (
                          <button
                            onClick={async () => {
                              if (!window.confirm(t('حذف هذه الحركة اليدوية؟', 'Delete manual transaction?'))) return;
                              await removeAddonRecord('account_txns', r.raw.id);
                              showToast(t('تم حذف الحركة', 'Transaction deleted'));
                            }}
                            className="p-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            title={t('حذف الحركة', 'Delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-black border-t border-slate-200">
                <tr>
                  <td colSpan={6} className="px-3 py-3">{t('المجموع:', 'Total:')}</td>
                  <td className="px-3 py-3 text-end text-emerald-700">{formatMoney(sumDebit)}</td>
                  <td className="px-3 py-3 text-end text-rose-700">{formatMoney(sumCredit)}</td>
                  <td className="px-3 py-3 text-end text-blue-700">{formatMoney(ledgerAcc.balance)}</td>
                  <td className="no-print" />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      );
    }
  }

  // =========================================================================
  // 2. /account/account — عرض قائمة الحسابات (Chart of Accounts + Account Types)
  // =========================================================================
  if (mode === 'accounts-chart') {
    const filteredAccounts = accounts.filter((a) => {
      if (statusFilter === 'active' && a.status === 'closed') return false;
      if (statusFilter === 'closed' && a.status !== 'closed') return false;
      if (accSearch.trim()) {
        const q = accSearch.trim().toLowerCase();
        return (
          String(a.name || '').toLowerCase().includes(q) ||
          String(a.accountNumber || '').toLowerCase().includes(q) ||
          String(a.parentTypeName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    const totalBalances = filteredAccounts.reduce((s, a) => s + Number(a.balance || 0), 0);

    // Organize account types as parent -> children tree
    const parentTypes = accountTypes.filter((tp) => !tp.parentId);
    const orderedTypes = [];
    parentTypes.forEach((pt) => {
      orderedTypes.push({ ...pt, isChild: false });
      accountTypes
        .filter((c) => c.parentId === pt.id)
        .forEach((child) => orderedTypes.push({ ...child, isChild: true }));
    });

    return (
      <div className="space-y-4">
        {renderAccountingNavStrip()}

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-emerald-600" />
              {t('ادارة الحسابات', 'Accounts Management')}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('إدارة هيكل الحسابات المالية والنقدية', 'Manage financial and cash accounts structure')}
            </p>
          </div>
          <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
            <button
              onClick={() => setChartTab('accounts')}
              className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                chartTab === 'accounts' ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t('الحسابات', 'Accounts')}
            </button>
            <button
              onClick={() => setChartTab('types')}
              className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                chartTab === 'types' ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t('انواع الحسابات (الاصول | الالتزامات)', 'Account Types (Assets | Liabilities)')}
            </button>
          </div>
        </div>

        {/* Unlinked Payments Alert Banner */}
        <div
          className={`rounded-2xl border px-4 py-2.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${
            unlinkedCount > 0
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              {t(
                `عدد الدفعات غير المرتبطة بأي حساب = ${unlinkedCount} دفعة`,
                `Unlinked payments = ${unlinkedCount}`
              )}
            </span>
          </div>
          <button
            onClick={() => onSelectTab?.('account-movements')}
            className="px-3 py-1 rounded-lg bg-white/80 hover:bg-white border border-current/20 text-[11px] font-black cursor-pointer"
          >
            {t('عرض التفاصيل', 'View Details')}
          </button>
        </div>

        {chartTab === 'accounts' ? (
          <>
            {/* Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-wrap items-center justify-between gap-2 no-print">
              <div className="flex flex-wrap items-center gap-2">
                {showBranchFilter ? (
                  <select
                    value={effectiveBranchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold text-slate-700 bg-slate-50"
                  >
                    {canViewAllBranches && <option value="all">{t('كل الفروع', 'All Branches')}</option>}
                    {branchesList.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                ) : (
                  <span className="inline-flex items-center px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold text-slate-700 bg-slate-50">
                    {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
                  </span>
                )}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold text-slate-700 bg-slate-50"
                >
                  <option value="active">{t('نشيط', 'Active')}</option>
                  <option value="closed">{t('مغلق', 'Closed')}</option>
                  <option value="all">{t('الكل', 'All')}</option>
                </select>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={accSearch}
                    onChange={(e) => setAccSearch(e.target.value)}
                    placeholder={t('بحث باسم الحساب أو الرقم...', 'Search account...')}
                    className="ps-8 pe-3 py-2 rounded-xl border border-slate-200 text-xs w-56 outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ExcelToolbar
                  fileName="قائمة-الحسابات"
                  sheetName="الحسابات"
                  headers={['اسم الحساب', 'التصنيف', 'نوع الحساب', 'نوع الحساب الفرعي', 'رقم الحساب', 'ملاحظة', 'الرصيد', 'أضيفت بواسطة']}
                  rows={filteredAccounts.map((a) => [
                    a.name,
                    a.primaryType === 'credit' ? 'دائن' : 'مدين',
                    a.parentTypeName,
                    a.subTypeName,
                    a.accountNumber,
                    a.note || '',
                    a.balance,
                    a.createdBy || '',
                  ])}
                />
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {t('طباعة', 'Print')}
                </button>
                {canManage && (
                  <button
                    onClick={() => {
                      setEditingAccId(null);
                      setAccForm({
                        name: '',
                        accountNumber: String(1001 + accounts.length),
                        accountTypeId: 'at-curr-assets',
                        openingBalance: '0',
                        branch: effectiveBranchFilter !== 'all' ? effectiveBranchFilter : (branchesList[0] || settings.branchName || 'الفرع الرئيسي'),
                        note: '',
                      });
                      setAccModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {t('إضافة', 'Add')}
                  </button>
                )}
              </div>
            </div>

            {/* Exact 9-Column Accounts Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-3 text-start">{t('اسم', 'Name')}</th>
                    <th className="px-3 py-3 text-start">{t('نوع الحساب', 'Account Type')}</th>
                    <th className="px-3 py-3 text-start">{t('نوع الحساب الفرعي', 'Sub Type')}</th>
                    <th className="px-3 py-3 text-start">{t('رقم الحساب', 'Account #')}</th>
                    <th className="px-3 py-3 text-start">{t('ملاحظة', 'Note')}</th>
                    <th className="px-3 py-3 text-end">{t('الرصيد', 'Balance')}</th>
                    <th className="px-3 py-3 text-start">{t('تفاصيل الحساب', 'Details')}</th>
                    <th className="px-3 py-3 text-center">{t('أضيفت بواسطة', 'Added By')}</th>
                    <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center">
                        <div className="text-slate-500 font-bold mb-3">
                          {t(
                            'لا توجد حسابات مسجلة لهذا المشترك / الفرع بعد — كل حساب معزول تماماً عن المشتركين الآخرين.',
                            'No accounts registered for this subscriber/branch yet.'
                          )}
                        </div>
                        {canManage && !accSearch.trim() && (
                          <div className="flex flex-wrap items-center justify-center gap-2 no-print">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAccId(null);
                                setAccForm({
                                  name: '',
                                  accountNumber: String(1001 + accounts.length),
                                  accountTypeId: 'at-curr-assets',
                                  openingBalance: '0',
                                  branch: effectiveBranchFilter !== 'all' ? effectiveBranchFilter : (branchesList[0] || settings.branchName || 'الفرع الرئيسي'),
                                  note: '',
                                });
                                setAccModal(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              {t('إضافة حساب جديد', 'Add Account')}
                            </button>
                            {(addonData.accounts || []).length === 0 && (
                              <button
                                type="button"
                                onClick={ensureDefaultAccountsPersisted}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-extrabold cursor-pointer"
                              >
                                <Wallet className="w-3.5 h-3.5" />
                                {t('تهيئة الحسابات الافتراضية لفرعي', 'Initialize Default Accounts')}
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ) : (
                    filteredAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-slate-900">{acc.name}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                              acc.primaryType === 'credit'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {acc.primaryType === 'credit' ? t('دائن', 'Credit') : t('مدين', 'Debit')}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-700 font-bold">{acc.parentTypeName}</td>
                      <td className="px-3 py-3 text-slate-500">{acc.subTypeName}</td>
                      <td className="px-3 py-3 font-mono font-bold text-blue-600">{acc.accountNumber}</td>
                      <td className="px-3 py-3 text-slate-500 max-w-[160px] truncate">{acc.note || '—'}</td>
                      <td className={`px-3 py-3 text-end font-black whitespace-nowrap ${acc.balance >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {formatMoney(acc.balance)}
                      </td>
                      <td className="px-3 py-3 text-[11px] text-slate-500">
                        {acc.status === 'closed' ? (
                          <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-bold">{t('مغلق', 'Closed')}</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">{t('نشيط', 'Active')}</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center text-slate-500">{acc.createdBy || 'النظام'}</td>
                      <td className="px-3 py-3 no-print">
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          {canManage && (
                            <button
                              onClick={() => {
                                setEditingAccId(acc.id);
                                setAccForm({
                                  name: acc.name,
                                  accountNumber: acc.accountNumber,
                                  accountTypeId: acc.accountTypeId || 'at-curr-assets',
                                  openingBalance: String(acc.openingBalance || 0),
                                  branch: acc.branch || (branchesList[0] || settings.branchName || 'الفرع الرئيسي'),
                                  note: acc.note || '',
                                });
                                setAccModal(true);
                              }}
                              className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              {t('تعديل', 'Edit')}
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedLedgerAccId(acc.id)}
                            className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <BookOpen className="w-3 h-3" />
                            {t('دفتر الأستاذ', 'Book')}
                          </button>
                          {canManage && (
                            <>
                              <button
                                onClick={() => {
                                  setDepositForm({ accountId: acc.id, amount: '', date: todayIso, note: '' });
                                  setDepositModal(true);
                                }}
                                className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ArrowDownToLine className="w-3 h-3" />
                                {t('إيداع افتتاحي', 'Deposit')}
                              </button>
                              <button
                                onClick={() => {
                                  const other = accounts.find((x) => x.id !== acc.id)?.id || acc.id;
                                  setTransferForm({
                                    fromAccountId: acc.id,
                                    toAccountId: other,
                                    amount: '',
                                    date: todayIso,
                                    note: '',
                                  });
                                  setTransferModal(true);
                                }}
                                className="px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                {t('تحويل بين الحسابات', 'Transfer')}
                              </button>
                              <button
                                onClick={() => handleToggleAccountStatus(acc)}
                                className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                {acc.status === 'closed' ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                                {acc.status === 'closed' ? t('فتح', 'Reopen') : t('إغلاق', 'Close')}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                    ))
                  )}
                </tbody>
                <tfoot className="bg-slate-100 font-black border-t border-slate-200">
                  <tr>
                    <td colSpan={5} className="px-3 py-3">{t('المجموع:', 'Total:')}</td>
                    <td className={`px-3 py-3 text-end ${totalBalances >= 0 ? 'text-blue-700' : 'text-rose-700'}`}>
                      {formatMoney(totalBalances)}
                    </td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        ) : (
          /* Tab 2: Account Types Hierarchy */
          <div className="space-y-3">
            <div className="flex justify-end no-print">
              {canManage && (
                <button
                  onClick={() => {
                    setEditingTypeId(null);
                    setTypeForm({ name: '', primaryType: 'debit', parentId: '' });
                    setTypeModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {t('إضافة نوع حساب', 'Add Account Type')}
                </button>
              )}
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('اسم', 'Name')}</th>
                    <th className="px-4 py-3 text-center">{t('تصنيف', 'Classification')}</th>
                    <th className="px-4 py-3 text-center">{t('خيار', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orderedTypes.map((tp) => (
                    <tr key={tp.id} className={tp.isChild ? 'bg-white' : 'bg-slate-50/60'}>
                      <td className={`px-4 py-3 ${tp.isChild ? 'ps-10 text-slate-700 font-bold' : 'font-black text-slate-900'}`}>
                        {tp.isChild ? `-- ${tp.name}` : tp.name}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                            tp.primaryType === 'credit'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {tp.primaryType === 'credit' ? t('دائن', 'Credit') : t('مدين', 'Debit')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          {canManage && (
                            <button
                              onClick={() => {
                                setEditingTypeId(tp.id);
                                setTypeForm({
                                  name: tp.name,
                                  primaryType: tp.primaryType,
                                  parentId: tp.parentId || '',
                                });
                                setTypeModal(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold cursor-pointer"
                            >
                              {t('تعديل', 'Edit')}
                            </button>
                          )}
                          {canManage && !tp.isSystem && (
                            <button
                              onClick={() => handleDeleteAccountType(tp)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold cursor-pointer"
                            >
                              {t('حذف', 'Delete')}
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
        )}

        {/* MODAL 1: Add / Edit Account */}
        {accModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900">
                  {editingAccId ? t('تعديل الحساب', 'Edit Account') : t('إضافة حساب جديد', 'Add New Account')}
                </h3>
                <button onClick={() => setAccModal(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveAccount} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم:*', 'Name:*')}</label>
                  <input
                    required
                    value={accForm.name}
                    onChange={(e) => setAccForm({ ...accForm, name: e.target.value })}
                    placeholder={t('مثال: خزينة الفرع الثاني / بنك مصر', 'Account name')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('رقم الحساب:*', 'Account Number:*')}</label>
                  <input
                    required
                    value={accForm.accountNumber}
                    onChange={(e) => setAccForm({ ...accForm, accountNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('نوع الحساب:', 'Account Type:')}</label>
                  <select
                    value={accForm.accountTypeId}
                    onChange={(e) => setAccForm({ ...accForm, accountTypeId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                  >
                    {parentTypes.map((pt) => {
                      const children = accountTypes.filter((c) => c.parentId === pt.id);
                      if (children.length === 0) {
                        return (
                          <option key={pt.id} value={pt.id}>
                            {pt.name}
                          </option>
                        );
                      }
                      return (
                        <optgroup key={pt.id} label={pt.name}>
                          {children.map((ch) => (
                            <option key={ch.id} value={ch.id}>
                              {ch.name}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الرصيد الافتتاحي:', 'Opening Balance:')}</label>
                  <input
                    type="number"
                    step="0.01"
                    value={accForm.openingBalance}
                    onChange={(e) => setAccForm({ ...accForm, openingBalance: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                  />
                </div>
                {showBranchFilter && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('الفرع:', 'Branch:')}</label>
                    <select
                      value={accForm.branch || branchesList[0] || ''}
                      onChange={(e) => setAccForm({ ...accForm, branch: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                    >
                      {branchesList.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('ملاحظة', 'Note')}</label>
                  <textarea
                    rows={2}
                    value={accForm.note}
                    onChange={(e) => setAccForm({ ...accForm, note: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setAccModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer">
                    {t('إغلاق', 'Close')}
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                    {t('حفظ', 'Save')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: Opening / Direct Deposit */}
        {depositModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900">{t('إيداع افتتاحي / نقدي', 'Account Deposit')}</h3>
                <button onClick={() => setDepositModal(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveDeposit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('إيداع في:', 'Deposit To:')}</label>
                  <select
                    value={depositForm.accountId}
                    onChange={(e) => setDepositForm({ ...depositForm, accountId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>{a.name} ({a.accountNumber})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('مبلغ الإيداع:*', 'Amount:*')}</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={depositForm.amount}
                    onChange={(e) => setDepositForm({ ...depositForm, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('تاريخ:*', 'Date:*')}</label>
                  <input
                    type="date"
                    required
                    value={depositForm.date}
                    onChange={(e) => setDepositForm({ ...depositForm, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('ملاحظة', 'Note')}</label>
                  <textarea
                    rows={2}
                    value={depositForm.note}
                    onChange={(e) => setDepositForm({ ...depositForm, note: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setDepositModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer">
                    {t('إغلاق', 'Close')}
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">
                    {t('إرسال', 'Submit')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 3: Fund Transfer */}
        {transferModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900">{t('تحويل بين الحسابات', 'Fund Transfer')}</h3>
                <button onClick={() => setTransferModal(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveTransfer} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('تحويل من:*', 'Transfer From:*')}</label>
                  <select
                    value={transferForm.fromAccountId}
                    onChange={(e) => setTransferForm({ ...transferForm, fromAccountId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('تحويل إلى:*', 'Transfer To:*')}</label>
                  <select
                    value={transferForm.toAccountId}
                    onChange={(e) => setTransferForm({ ...transferForm, toAccountId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('المبلغ المدفوع:*', 'Amount:*')}</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={transferForm.amount}
                    onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('تاريخ:*', 'Date:*')}</label>
                  <input
                    type="date"
                    required
                    value={transferForm.date}
                    onChange={(e) => setTransferForm({ ...transferForm, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('ملاحظة', 'Note')}</label>
                  <textarea
                    rows={2}
                    value={transferForm.note}
                    onChange={(e) => setTransferForm({ ...transferForm, note: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setTransferModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer">
                    {t('إغلاق', 'Close')}
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-extrabold cursor-pointer">
                    {t('إرسال', 'Submit')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 4: Add / Edit Account Type */}
        {typeModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900">
                  {editingTypeId ? t('تعديل نوع الحساب', 'Edit Account Type') : t('إضافة نوع الحساب', 'Add Account Type')}
                </h3>
                <button onClick={() => setTypeModal(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveAccountType} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم:*', 'Name:*')}</label>
                  <input
                    required
                    value={typeForm.name}
                    onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('تصنيف:', 'Primary Type:')}</label>
                  <select
                    value={typeForm.primaryType}
                    onChange={(e) => setTypeForm({ ...typeForm, primaryType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                  >
                    <option value="debit">{t('مدين', 'Debit')}</option>
                    <option value="credit">{t('دائن', 'Credit')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('نوع الحساب الرئيسي:', 'Parent Account Type:')}</label>
                  <select
                    value={typeForm.parentId}
                    onChange={(e) => setTypeForm({ ...typeForm, parentId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                  >
                    <option value="">{t('— رئيسي بدون أب —', '— Top Level —')}</option>
                    {parentTypes.map((pt) => (
                      <option key={pt.id} value={pt.id}>{pt.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setTypeModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer">
                    {t('إغلاق', 'Close')}
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                    {t('حفظ', 'Save')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. /reports/profit-loss — الدخل (الربح / الخسارة) + 8 Breakdown Tabs (دقة محاسبية كاملة)
  // =========================================================================
  if (mode === 'profit-loss') {
    const matchPlBranch = (b) => {
      if (canViewAllBranches && effectiveBranchFilter === 'all') return true;
      return sameBranchName(b, effectiveBranchFilter, settings.branchName || 'الفرع الرئيسي');
    };

    const fInvoices = invoices.filter(
      (i) =>
        i.status !== 'returned' &&
        i.status !== 'quotation' &&
        i.status !== 'draft' &&
        i.status !== 'proforma' &&
        matchPlBranch(i.branch || i.branchName) &&
        (!dateFrom || (i.date || '') >= dateFrom) &&
        (!dateTo || (i.date || '') <= dateTo)
    );
    const fReturnedInvoices = invoices.filter((i) => {
      if (i.status !== 'returned') return false;
      if (!matchPlBranch(i.branch || i.branchName)) return false;
      const retDate = String(i.returnedAt || i.date || '').slice(0, 10);
      if (dateFrom && retDate < dateFrom) return false;
      if (dateTo && retDate > dateTo) return false;
      return true;
    });
    const fPurchases = purchases.filter(
      (p) =>
        p.status !== 'returned' &&
        matchPlBranch(p.branch) &&
        (!dateFrom || (p.date || '') >= dateFrom) &&
        (!dateTo || (p.date || '') <= dateTo)
    );
    const fPurchaseReturns = (addonData.purchase_returns || []).filter(
      (r) =>
        matchPlBranch(r.branch) &&
        (!dateFrom || (r.date || '') >= dateFrom) &&
        (!dateTo || (r.date || '') <= dateTo)
    );
    const fExpenses = expenses.filter(
      (e) =>
        matchPlBranch(e.branch) &&
        (!dateFrom || (e.date || '') >= dateFrom) &&
        (!dateTo || (e.date || '') <= dateTo)
    );
    const fTransfers = (addonData.stock_transfers || []).filter(
      (tr) =>
        ((canViewAllBranches && effectiveBranchFilter === 'all') || matchPlBranch(tr.fromBranch) || matchPlBranch(tr.toBranch)) &&
        (!dateFrom || (tr.date || '') >= dateFrom) &&
        (!dateTo || (tr.date || '') <= dateTo)
    );
    const fAdjustments = (addonData.stock_adjustments || []).filter(
      (adj) =>
        matchPlBranch(adj.branch) &&
        (!dateFrom || (adj.date || '') >= dateFrom) &&
        (!dateTo || (adj.date || '') <= dateTo)
    );

    // Product & latest-purchase cost lookup by id, sku, and normalized name
    const prodById = {};
    const prodBySku = {};
    const prodByName = {};
    products.forEach((p) => {
      prodById[p.id] = p;
      if (p.sku) prodBySku[String(p.sku).trim()] = p;
      if (p.name) prodByName[String(p.name).trim().toLowerCase()] = p;
    });

    const purchCostById = {};
    const purchCostByName = {};
    (purchases || []).forEach((pur) => {
      if (pur.status === 'returned') return;
      if (Array.isArray(pur.items) && pur.items.length) {
        pur.items.forEach((pi) => {
          const c = Number(pi.cost ?? pi.costPrice ?? pi.unitCost ?? 0);
          if (c > 0) {
            if (pi.productId) purchCostById[pi.productId] = c;
            if (pi.name) purchCostByName[String(pi.name).trim().toLowerCase()] = c;
          }
        });
      } else {
        const c = Number(pur.unitCost ?? pur.costPrice ?? 0);
        if (c > 0) {
          if (pur.productId) purchCostById[pur.productId] = c;
          if (pur.productName) purchCostByName[String(pur.productName).trim().toLowerCase()] = c;
        }
      }
    });

    const resolveProd = (it) =>
      prodById[it.productId] ||
      prodBySku[String(it.sku || '').trim()] ||
      prodByName[String(it.name || '').trim().toLowerCase()] ||
      null;

    const resolveItemCost = (it, prod) => {
      const itemCost = Number(it.costPrice || 0);
      if (itemCost > 0) return { cost: itemCost, hasCost: true };
      const prodCost = Number(prod?.costPrice || 0);
      if (prodCost > 0) return { cost: prodCost, hasCost: true };
      const purCost = Number(
        purchCostById[it.productId] ||
          purchCostByName[String(it.name || '').trim().toLowerCase()] ||
          0
      );
      if (purCost > 0) return { cost: purCost, hasCost: true };
      return {
        cost: 0,
        hasCost: it.costPrice === 0 || prod?.costPrice === 0 || Boolean(prod?.isService),
      };
    };

    const isTaxExempt = Boolean(settings?.taxExempt) || Number(settings?.vatRate ?? 0) === 0;

    // Exact Merchandise Revenues (ex-VAT & ex-Shipping; when taxExempt is set, no VAT is calculated or deducted)
    const pSalesInclAll = Math.round(fInvoices.reduce((s, i) => s + Number(i.total || 0), 0) * 100) / 100;
    const pSalesDisc = Math.round(fInvoices.reduce((s, i) => s + Number(i.discount || 0), 0) * 100) / 100;
    const pSalesVat = isTaxExempt ? 0 : Math.round(fInvoices.reduce((s, i) => s + Number(i.vatAmount || 0), 0) * 100) / 100;
    const pSalesShip = Math.round(fInvoices.reduce((s, i) => s + Number(i.shipping || 0), 0) * 100) / 100;
    const pSalesExtraFees = Math.round(
      fInvoices.reduce((s, i) => s + Number(i.serviceFee || i.extraCharges || i.extraService || 0), 0) * 100
    ) / 100;
    const pRoundOff = Math.round(fInvoices.reduce((s, i) => s + Number(i.roundOff || 0), 0) * 100) / 100;

    // Net Merchandise Sales = Total - (VAT if taxable) - Shipping - ExtraFees - RoundOff
    const getInvNetSales = (inv) => {
      const extraFee = Number(inv.serviceFee || inv.extraCharges || inv.extraService || 0);
      if (isTaxExempt) {
        return Math.max(
          0,
          Number(inv.total || 0) -
            Number(inv.shipping || 0) -
            extraFee -
            Number(inv.roundOff || 0)
        );
      }
      if (inv.subtotal != null && inv.items?.length && Number(inv.vatAmount || 0) === 0) {
        return Math.max(0, Number(inv.subtotal || 0) - Number(inv.discount || 0));
      }
      return Math.max(
        0,
        Number(inv.total || 0) -
          Number(inv.vatAmount || 0) -
          Number(inv.shipping || 0) -
          extraFee -
          Number(inv.roundOff || 0)
      );
    };

    const pNetSales = Math.round(fInvoices.reduce((s, i) => s + getInvNetSales(i), 0) * 100) / 100;
    const pGrossSalesBeforeDisc = Math.round((pNetSales + pSalesDisc) * 100) / 100;

    // Sales Returns (shown transparently as memorandum deduction from Gross Billings)
    const pSalesReturnsVal = Math.round(
      fReturnedInvoices.reduce((s, i) => s + getInvNetSales(i), 0) * 100
    ) / 100;
    let pReturnedCogs = 0;
    fReturnedInvoices.forEach((inv) => {
      (inv.items || []).forEach((it) => {
        const prod = resolveProd(it);
        const { cost: uc } = resolveItemCost(it, prod);
        pReturnedCogs += uc * Number(it.qty || 1);
      });
    });
    pReturnedCogs = Math.round(pReturnedCogs * 100) / 100;

    // Purchases & Stock Transfers / Adjustments
    const pPurch = Math.round(fPurchases.reduce((s, p) => s + Number(p.total || 0), 0) * 100) / 100;
    const pPurchShip = Math.round(fPurchases.reduce((s, p) => s + Number(p.shipping || 0), 0) * 100) / 100;
    const pPurchExtra = Math.round(
      fPurchases.reduce((s, p) => s + Number(p.extraExpenses || p.additionalExpenses || 0), 0) * 100
    ) / 100;
    const pPurchaseDiscounts = Math.round(fPurchases.reduce((s, p) => s + Number(p.discount || 0), 0) * 100) / 100;
    const pPurchaseReturns = Math.round(
      fPurchaseReturns.reduce((s, r) => s + Number(r.total || r.amount || 0), 0) * 100
    ) / 100;
    const pExp = Math.round(fExpenses.reduce((s, e) => s + Number(e.amount || 0), 0) * 100) / 100;
    const pTransferCosts = Math.round(
      fTransfers.reduce((s, tr) => s + Number(tr.shippingCost || 0), 0) * 100
    ) / 100;
    const pStockAdjTotalLoss = fAdjustments.reduce((s, a) => s + Number(a.total || 0), 0);
    const pStockAdjRecovered = fAdjustments.reduce((s, a) => s + Number(a.recoveredAmount || 0), 0);
    const pStockAdjNetLoss = Math.round((pStockAdjTotalLoss - pStockAdjRecovered) * 100) / 100;

    // Realized Installment Interest Revenue (strictly gated by subscriber plan & permissions)
    let pInstallmentInterest = 0;
    if (plAccess.canInstallments) {
      (installments || []).forEach((pl) => {
        (pl.schedule || []).forEach((r) => {
          const paidAmt = Number(r.paidAmount || 0);
          const totalRow = Number(r.totalAmount ?? r.amount ?? 0);
          const rowInt = Number(r.interest || 0);
          if (paidAmt <= 0 || totalRow <= 0 || rowInt <= 0) return;
          const pDate = r.paidDate || pl.startDate || '';
          if (dateFrom && pDate && pDate < dateFrom) return;
          if (dateTo && pDate && pDate > dateTo) return;
          if (effectiveBranchFilter !== 'all' && r.branch && !matchPlBranch(r.branch)) return;
          const ratio = Math.min(1, paidAmt / totalRow);
          pInstallmentInterest += rowInt * ratio;
        });
      });
      pInstallmentInterest = Math.round(pInstallmentInterest * 100) / 100;
    }

    // Real Estate Revenues & Net Sale Profits (strictly gated by plan, enabledPages & role permissions)
    const reCollections = plAccess.canRealEstate && Array.isArray(addonData.realestate_collections) ? addonData.realestate_collections : [];
    const reContracts = plAccess.canRealEstate && Array.isArray(addonData.realestate_contracts) ? addonData.realestate_contracts : [];
    const fReCollections = reCollections.filter(
      (rc) =>
        matchPlBranch(rc.branch) &&
        (!dateFrom || (rc.date || '') >= dateFrom) &&
        (!dateTo || (rc.date || '') <= dateTo)
    );
    const fReSaleContracts = reContracts.filter(
      (c) =>
        c.contractType === 'sale' &&
        c.status !== 'cancelled' &&
        matchPlBranch(c.branch) &&
        (!dateFrom || (c.startDate || '') >= dateFrom) &&
        (!dateTo || (c.startDate || '') <= dateTo)
    );
    const pRealEstateLeaseRev = Math.round(
      fReCollections
        .filter((rc) => rc.kind === 'rent' || rc.kind === 'reservation_deposit')
        .reduce((s, rc) => s + Number(rc.amount || 0), 0) * 100
    ) / 100;
    const pRealEstateSaleVal = Math.round(fReSaleContracts.reduce((s, c) => s + Number(c.totalValue || 0), 0) * 100) / 100;
    const pRealEstateSaleCost = Math.round(fReSaleContracts.reduce((s, c) => s + Number(c.costBasis || 0), 0) * 100) / 100;
    const pRealEstateSaleProfit = Math.round((pRealEstateSaleVal - pRealEstateSaleCost) * 100) / 100;
    const pRealEstateExp = plAccess.canRealEstate
      ? Math.round(
          fExpenses
            .filter((e) => e.moduleSource === 'realestate' || String(e.category || '').includes('عقار') || String(e.category || '').includes('عمولات عقارية'))
            .reduce((s, e) => s + Number(e.amount || 0), 0) * 100
        ) / 100
      : 0;

    // Solar Energy Revenues & Net Contract Profits (strictly gated by plan, enabledPages & role permissions)
    const solarCols = plAccess.canSolar && Array.isArray(addonData.solar_collections) ? addonData.solar_collections : [];
    const solarProjs = plAccess.canSolar && Array.isArray(addonData.solar_projects) ? addonData.solar_projects : [];
    const fSolarCols = solarCols.filter(
      (sc) =>
        matchPlBranch(sc.branch) &&
        (!dateFrom || (sc.date || '') >= dateFrom) &&
        (!dateTo || (sc.date || '') <= dateTo)
    );
    const fSolarProjs = solarProjs.filter(
      (sp) =>
        sp.status !== 'cancelled' &&
        matchPlBranch(sp.branch) &&
        (!dateFrom || (sp.startDate || '') >= dateFrom) &&
        (!dateTo || (sp.startDate || '') <= dateTo)
    );
    const pSolarMaintRev = Math.round(
      fSolarCols.filter((sc) => sc.kind === 'maintenance').reduce((s, sc) => s + Number(sc.amount || 0), 0) * 100
    ) / 100;
    const pSolarInstallProfit = Math.round(
      fSolarProjs.reduce((s, sp) => s + (Number(sp.totalValue || 0) - Number(sp.costBasis || 0)), 0) * 100
    ) / 100;
    const pSolarExp = plAccess.canSolar
      ? Math.round(
          fExpenses
            .filter((e) => e.moduleSource === 'solar' || String(e.category || '').includes('طاقة شمسية') || String(e.category || '').includes('تركيبات شمسية'))
            .reduce((s, e) => s + Number(e.amount || 0), 0) * 100
        ) / 100
      : 0;

    // Salons & Beauty Supplies Revenues & Net Margins (strictly gated by plan, enabledPages & role permissions)
    const salonCheckouts = plAccess.canSalons && Array.isArray(addonData.salon_checkouts) ? addonData.salon_checkouts : [];
    const salonCols = plAccess.canSalons && Array.isArray(addonData.salon_collections) ? addonData.salon_collections : [];
    const salonSupLogs = plAccess.canSalons && Array.isArray(addonData.salon_supply_logs) ? addonData.salon_supply_logs : [];
    const fSalonChk = salonCheckouts.filter(
      (c) => matchPlBranch(c.branch) && (!dateFrom || (c.date || '') >= dateFrom) && (!dateTo || (c.date || '') <= dateTo)
    );
    const fSalonCols = salonCols.filter(
      (c) => matchPlBranch(c.branch) && (!dateFrom || (c.date || '') >= dateFrom) && (!dateTo || (c.date || '') <= dateTo)
    );
    const fSalonSupLogs = salonSupLogs.filter(
      (l) => matchPlBranch(l.branch) && (!dateFrom || (l.date || '') >= dateFrom) && (!dateTo || (l.date || '') <= dateTo)
    );
    const pSalonSvcRev = Math.round(
      fSalonChk.reduce((s, c) => s + Number(c.servicesTotal || 0) - Number(c.discount || 0), 0) * 100
    ) / 100;
    const pSalonSuppliesProfit = Math.round(
      fSalonChk.reduce((s, c) => s + (Number(c.suppliesTotal || 0) - Number(c.suppliesCogs || 0)), 0) * 100
    ) / 100;
    const pSalonPkgRev = Math.round(
      fSalonCols
        .filter((c) => c.kind === 'package' || c.kind === 'appointment_deposit')
        .reduce((s, c) => s + Number(c.amount || 0), 0) * 100
    ) / 100;
    const pSalonConsumedCost = Math.round(
      fSalonSupLogs.reduce((s, l) => s + Number(l.totalCost || 0), 0) * 100
    ) / 100;
    const pSalonExp = plAccess.canSalons
      ? Math.round(
          fExpenses
            .filter((e) => e.moduleSource === 'salons' || String(e.category || '').includes('كوافير') || String(e.category || '').includes('صالون'))
            .reduce((s, e) => s + Number(e.amount || 0), 0) * 100
        ) / 100
      : 0;

    // Exact COGS for active sales + uncosted item count transparency
    let pCogs = 0;
    let uncostedItemsCount = 0;

    // Only expose P&L breakdown pages allowed by subscriber plan, enabled module pages & role permissions
    const breakdownTabs = [
      ...(plAccess.canProducts ? [{ id: 'products', label: 'الربح حسب الاصناف' }] : []),
      ...(plAccess.canCategories ? [{ id: 'categories', label: 'الربح حسب المجموعات' }] : []),
      ...(plAccess.canBrands ? [{ id: 'brands', label: 'الربح حسب الماركات' }] : []),
      ...(plAccess.canBranches ? [{ id: 'branches', label: 'الربح حسب الفروع' }] : []),
      ...(plAccess.canInvoices ? [{ id: 'invoices', label: 'الربح حسب الفاتورة' }] : []),
      { id: 'dates', label: 'الربح حسب التاريخ' },
      ...(plAccess.canCustomers ? [{ id: 'customers', label: 'الربح حسب العملاء' }] : []),
      { id: 'weekdays', label: 'الربح حسب ايام الاسبوع' },
      ...(plAccess.canRealEstate ? [{ id: 'realestate', label: 'الربح حسب العقارات' }] : []),
      ...(plAccess.canSolar ? [{ id: 'solar', label: 'الربح حسب الطاقة الشمسية' }] : []),
      ...(plAccess.canSalons ? [{ id: 'salons', label: 'الربح حسب الكوافير ومستلزماته' }] : []),
    ];
    const activePlTab = breakdownTabs.some((tb) => tb.id === plTab)
      ? plTab
      : breakdownTabs[0]?.id || 'dates';

    const weekdayNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const breakdownMap = {}; // key -> { sales, cost, profit }
    const addBreakdown = (key, salesVal, costVal) => {
      const k = key || 'غير محدد';
      if (!breakdownMap[k]) breakdownMap[k] = { sales: 0, cost: 0, profit: 0 };
      breakdownMap[k].sales += Number(salesVal || 0);
      breakdownMap[k].cost += Number(costVal || 0);
      breakdownMap[k].profit += Number(salesVal || 0) - Number(costVal || 0);
    };

    fInvoices.forEach((inv) => {
      const invNetSales = getInvNetSales(inv);
      const items = Array.isArray(inv.items) ? inv.items : [];
      const rawItemsSum = items.reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 1), 0);

      let invCogs = 0;
      const itemEntries = items.map((it) => {
        const qty = Number(it.qty || 1);
        const rawLine = Number(it.price || 0) * qty;
        const prod = resolveProd(it);
        const { cost: uc, hasCost } = resolveItemCost(it, prod);
        if (!hasCost && Number(it.price || 0) > 0) uncostedItemsCount += 1;

        const lineCost = uc * qty;
        invCogs += lineCost;
        // Allocate invoice-level discount proportionally so line sales ALWAYS sum exactly to invNetSales
        const lineSalesNet = rawItemsSum > 0 ? rawLine * (invNetSales / rawItemsSum) : (items.length ? invNetSales / items.length : 0);
        return { it, prod, lineSalesNet, lineCost };
      });

      pCogs += invCogs;

      if (activePlTab === 'products') {
        if (itemEntries.length) {
          itemEntries.forEach(({ it, lineSalesNet, lineCost }) => addBreakdown(it.name || 'صنف', lineSalesNet, lineCost));
        } else {
          addBreakdown(`فاتورة ${inv.invoiceNumber || inv.id}`, invNetSales, 0);
        }
      } else if (activePlTab === 'categories') {
        if (itemEntries.length) {
          itemEntries.forEach(({ prod, lineSalesNet, lineCost }) => addBreakdown(prod?.category || 'عام', lineSalesNet, lineCost));
        } else {
          addBreakdown('عام', invNetSales, 0);
        }
      } else if (activePlTab === 'brands') {
        if (itemEntries.length) {
          itemEntries.forEach(({ prod, lineSalesNet, lineCost }) => addBreakdown(prod?.brand || 'بدون ماركة', lineSalesNet, lineCost));
        } else {
          addBreakdown('بدون ماركة', invNetSales, 0);
        }
      } else if (activePlTab === 'branches') {
        addBreakdown(inv.branch || inv.branchName || settings.branchName || 'الفرع الرئيسي', invNetSales, invCogs);
      } else if (activePlTab === 'invoices') {
        addBreakdown(`${inv.invoiceNumber || inv.id} — ${inv.customerName || 'عميل نقدي'}`, invNetSales, invCogs);
      } else if (activePlTab === 'dates') {
        addBreakdown(inv.date || todayIso, invNetSales, invCogs);
      } else if (activePlTab === 'customers') {
        addBreakdown(inv.customerName || 'عميل نقدي', invNetSales, invCogs);
      } else if (activePlTab === 'weekdays') {
        const d = new Date(inv.date || todayIso);
        addBreakdown(weekdayNames[isNaN(d.getDay()) ? 0 : d.getDay()], invNetSales, invCogs);
      }
    });

    pCogs = Math.round(pCogs * 100) / 100;
    if (activePlTab === 'realestate' && plAccess.canRealEstate) {
      fReSaleContracts.forEach((c) => {
        addBreakdown(`[بيع] ${c.unitTitle || c.contractNo}`, Number(c.totalValue || 0), Number(c.costBasis || 0));
      });
      fReCollections
        .filter((rc) => rc.kind === 'rent' || rc.kind === 'reservation_deposit')
        .forEach((rc) => {
          addBreakdown(`[إيجار/حجز] ${rc.unitTitle || rc.contractNo}`, Number(rc.amount || 0), 0);
        });
    }
    if (activePlTab === 'solar' && plAccess.canSolar) {
      fSolarProjs.forEach((sp) => {
        addBreakdown(`[تركيب] ${sp.title || sp.contractNo}`, Number(sp.totalValue || 0), Number(sp.costBasis || 0));
      });
      fSolarCols
        .filter((sc) => sc.kind === 'maintenance')
        .forEach((sc) => {
          addBreakdown(`[صيانة شمسية] ${sc.projectTitle || sc.contractNo}`, Number(sc.amount || 0), 0);
        });
    }
    if (activePlTab === 'salons' && plAccess.canSalons) {
      fSalonChk.forEach((c) => {
        addBreakdown(
          `[كاشير كوافير] ${c.customerName || c.receiptNo}`,
          Number(c.total || 0),
          Number(c.suppliesCogs || 0) + Number(c.consumedCost || 0)
        );
      });
      fSalonCols
        .filter((c) => c.kind === 'package' || c.kind === 'appointment_deposit')
        .forEach((c) => {
          addBreakdown(`[باقات/حجز كوافير] ${c.title || c.customerName}`, Number(c.amount || 0), 0);
        });
    }
    const pGross = Math.round((pNetSales - pCogs) * 100) / 100;
    const pOtherRevenues = Math.round(
      (pSalesShip + pSalesExtraFees + pInstallmentInterest + pPurchaseDiscounts + pRoundOff + pRealEstateLeaseRev + pRealEstateSaleProfit + pSolarMaintRev + pSolarInstallProfit + pSalonSvcRev + pSalonSuppliesProfit + pSalonPkgRev) * 100
    ) / 100;
    const pOperatingCosts = Math.round(
      (pExp + pPurchShip + pPurchExtra + pTransferCosts + pSalonConsumedCost + Math.max(0, pStockAdjNetLoss)) * 100
    ) / 100;
    const pNet = Math.round((pGross + pOtherRevenues - pOperatingCosts + (pStockAdjNetLoss < 0 ? Math.abs(pStockAdjNetLoss) : 0)) * 100) / 100;
    const pNetMarginPct = pNetSales > 0 ? Math.round((pNet / pNetSales) * 1000) / 10 : 0;
    const pGrossMarginPct = pNetSales > 0 ? Math.round((pGross / pNetSales) * 1000) / 10 : 0;

    const breakdownRows = Object.entries(breakdownMap)
      .map(([label, vals]) => ({
        label,
        sales: Math.round(vals.sales * 100) / 100,
        cost: Math.round(vals.cost * 100) / 100,
        profit: Math.round(vals.profit * 100) / 100,
        marginPct: vals.sales > 0 ? Math.round((vals.profit / vals.sales) * 1000) / 10 : 0,
      }))
      .filter((r) => !plSearch.trim() || r.label.toLowerCase().includes(plSearch.trim().toLowerCase()))
      .sort((a, b) => b.profit - a.profit);
    const breakdownTotalSales = Math.round(breakdownRows.reduce((s, r) => s + r.sales, 0) * 100) / 100;
    const breakdownTotalCost = Math.round(breakdownRows.reduce((s, r) => s + r.cost, 0) * 100) / 100;
    const breakdownTotal = Math.round(breakdownRows.reduce((s, r) => s + r.profit, 0) * 100) / 100;

    return (
      <div className="space-y-4">
        {renderAccountingNavStrip()}

        <div className="flex flex-wrap items-center justify-between gap-2 print:border-b print:border-slate-300 print:pb-3">
          <div>
            <div className="hidden print:flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1">
              <span>{settings?.businessName || 'المغــــــربي كلاود'}</span>
              <span>
                {t('القائم بالطباعة:', 'Printed by:')}{' '}
                {user?.displayName || user?.name || user?.username || settings?.ownerName || 'المدير'}
              </span>
            </div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600 no-print" />
              {t('الدخل (الربح / الخسارة)', 'Profit & Loss Statement')}
            </h1>
            <div className="hidden print:block text-[11px] font-bold text-slate-700 mt-1">
              {dateFrom || dateTo
                ? `الفترة: من ${dateFrom || '—'} إلى ${dateTo || todayIso}`
                : `تاريخ التقرير: ${todayIso}`}
              {effectiveBranchFilter !== 'all' ? ` • الفرع: ${effectiveBranchFilter}` : ''}
            </div>
          </div>
          <div className="flex items-center gap-2 no-print">
            {showBranchFilter ? (
              <select value={effectiveBranchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                {canViewAllBranches && <option value="all">{t('كل الفروع', 'All Branches')}</option>}
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            ) : (
              <span className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700">
                {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
              </span>
            )}
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold" />
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold" />
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Printer className="w-3.5 h-3.5" />
              {t('طباعة', 'Print')}
            </button>
          </div>
        </div>

        {uncostedItemsCount > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5 flex items-center gap-2 text-xs font-bold text-amber-900 no-print">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {t(
                `تنبيه دقة التكلفة: يوجد ${uncostedItemsCount} بند في الفواتير بدون "سعر شراء/تكلفة" مسجل؛ يُحتسب بتكلفة 0 لحين تحديد سعر التكلفة في الأصناف لضمان عدم وضع نسبة وهمية.`,
                `Cost Notice: ${uncostedItemsCount} sold item(s) have no costPrice configured (counted as 0 until set in Products).`
              )}
            </span>
          </div>
        )}

        {/* Top 4-Card Exact P&L Equation Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500">{t('صافي مبيعات البضاعة', 'Net Sales Revenue')}</div>
            <div className="text-xl font-black text-emerald-700 mt-1">{formatMoney(pNetSales)}</div>
            <div className="text-[10px] text-slate-400 font-bold mt-0.5">{t('شامل الفواتير النشطة بعد الخصم', 'Active invoices net of discounts')}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-rose-200 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500">{t('− تكلفة البضاعة المباعة (COGS)', '− Cost of Goods Sold')}</div>
            <div className="text-xl font-black text-rose-700 mt-1">{formatMoney(pCogs)}</div>
            <div className="text-[10px] text-slate-400 font-bold mt-0.5">{t('ثمن الشراء الفعلي للكميات المباعة', 'Actual cost of sold items')}</div>
          </div>
          <div className="bg-blue-50/70 rounded-2xl p-4 border border-blue-200 shadow-xs">
            <div className="text-[11px] font-bold text-blue-700">{t('= مجمل الربح (المكسب من البضاعة)', '= Gross Merchandise Profit')}</div>
            <div className="text-xl font-black text-blue-800 mt-1">{formatMoney(pGross)}</div>
            <div className="text-[10px] text-blue-700/80 font-bold mt-0.5">
              {formatMoney(pNetSales)} − {formatMoney(pCogs)} ({pGrossMarginPct}%)
            </div>
          </div>
          <div className={`rounded-2xl p-4 border shadow-xs ${pNet >= 0 ? 'bg-emerald-50 border-emerald-300' : 'bg-rose-50 border-rose-300'}`}>
            <div className={`text-[11px] font-bold ${pNet >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
              {t('= صافي الربح / الخسارة النهائي', '= Net Profit / Loss')}
            </div>
            <div className={`text-xl font-black mt-1 ${pNet >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
              {formatMoney(pNet)}
            </div>
            <div className="text-[10px] font-bold text-slate-600 mt-0.5">
              +{formatMoney(pOtherRevenues)} {t('إيرادات', 'other')} / −{formatMoney(pOperatingCosts)} {t('مصاريف', 'exp')}
            </div>
          </div>
        </div>

        {/* 2 Side-by-Side Tables */}
        <div className="grid lg:grid-cols-2 gap-4">
          {/* Table 1: Revenues & Gains */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-100 font-black text-sm text-emerald-800 flex items-center justify-between">
              <span>{t('الإيرادات والمكاسب (صافي بدون ضريبة)', 'Revenues & Gains (Net ex-VAT)')}</span>
              <span className="text-xs font-black">{formatMoney(pNetSales + pOtherRevenues)}</span>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {[
                ['صافي مبيعات البضاعة والخدمات (بعد الخصم والمرتجع):', pNetSales, true],
                ['إجمالي الفواتير قبل الخصم (للمعلومية):', pGrossSalesBeforeDisc, false],
                ...(plAccess.canShipments ? [['رسوم شحن وتوصيل المبيعات:', pSalesShip, true]] : []),
                ['رسوم بيعية وإدارية مضافة:', pSalesExtraFees, true],
                ...(plAccess.canInstallments ? [['فوائد التقسيط المحققة (المحصلة فعلياً):', pInstallmentInterest, true]] : []),
                ...(plAccess.canRealEstate
                  ? [
                      ['إيرادات الإيجارات والحجوزات العقارية:', pRealEstateLeaseRev, true],
                      ['صافي أرباح مبيعات العقارات (بعد تكلفة الوحدة):', pRealEstateSaleProfit, true],
                    ]
                  : []),
                ...(plAccess.canSolar
                  ? [
                      ['إيرادات صيانة الطاقة الشمسية:', pSolarMaintRev, true],
                      ['صافي أرباح عقود الطاقة الشمسية (بعد تكلفة المعدات):', pSolarInstallProfit, true],
                    ]
                  : []),
                ...(plAccess.canSalons
                  ? [
                      ['إيرادات خدمات الكوافير والكراسي:', pSalonSvcRev, true],
                      ['صافي ربح مبيعات مستلزمات الكوافير:', pSalonSuppliesProfit, true],
                      ['تحصيلات باقات العرائس وحجوزات الكوافير:', pSalonPkgRev, true],
                    ]
                  : []),
                ...(plAccess.canPurchases
                  ? [
                      ['خصومات مشتريات مكتسبة:', pPurchaseDiscounts, true],
                    ]
                  : []),
                ['فروقات تقريب السعر:', pRoundOff, true],
                ['إجمالي المخزون المسترد من المرتجعات (بالتكلفة):', pReturnedCogs, false],
                ...(plAccess.canPurchases
                  ? [['إجمالي مرجع المشتريات (مسترد من الموردين):', pPurchaseReturns, false]]
                  : []),
                isTaxExempt
                  ? ['الوضع الضريبي (معفى ضريبة 0% — لا تُحسب بالربح والخسارة):', 0, false]
                  : ['ضريبة القيمة المضافة المحصلة (مستبعدة من الربح):', pSalesVat, false],
              ].map(([lbl, val, isCounted], idx) => (
                <div key={idx} className={`px-4 py-2.5 flex items-center justify-between ${isCounted ? '' : 'bg-slate-50/60'}`}>
                  <span className={`font-bold ${isCounted ? 'text-slate-700' : 'text-slate-500'}`}>{lbl}</span>
                  <span className={`font-black ${isCounted ? 'text-emerald-700' : 'text-slate-600'}`}>{formatMoney(val)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Table 2: Costs & Expenses */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-rose-50 border-b border-rose-100 font-black text-sm text-rose-800 flex items-center justify-between">
              <span>{t('التكاليف والمصروفات الفعلية', 'Actual Costs & Operating Expenses')}</span>
              <span className="text-xs font-black">{formatMoney(pCogs + pOperatingCosts)}</span>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {[
                ['تكلفة البضاعة المباعة (COGS — الفواتير النشطة):', pCogs, true],
                ['مجموع المصاريف التشغيلية:', pExp, true],
                ...(plAccess.canRealEstate && pRealEstateExp > 0 ? [['منها مصروفات وعمولات عقارية (مشمولة أعلاه):', pRealEstateExp, false]] : []),
                ...(plAccess.canSolar && pSolarExp > 0 ? [['منها مصروفات الطاقة الشمسية (مشمولة أعلاه):', pSolarExp, false]] : []),
                ...(plAccess.canSalons && pSalonConsumedCost > 0 ? [['تكلفة خامات ومستلزمات الكوافير المستهلكة:', pSalonConsumedCost, true]] : []),
                ...(plAccess.canSalons && pSalonExp > 0 ? [['منها مصروفات وعمولات الكوافير (مشمولة أعلاه):', pSalonExp, false]] : []),
                ...(plAccess.canPurchases
                  ? [
                      ['رسوم شحن وتوصيل المشتريات:', pPurchShip, true],
                      ['نفقات إضافية للمشتريات:', pPurchExtra, true],
                    ]
                  : []),
                ...(plAccess.canStockTransfers ? [['تكاليف النقل المخزني:', pTransferCosts, true]] : []),
                ['صافي خسائر / فروقات الجرد والتالف:', Math.max(0, pStockAdjNetLoss), true],
                ['إجمالي مرجع المبيعات (مخصوم من المبيعات النشطة):', pSalesReturnsVal, false],
                ['خصومات مبيعات مسموح بها (مخصومة للوصول للصافي):', pSalesDisc, false],
                ...(plAccess.canPurchases ? [['إجمالي المشتريات للفترة (مرجعي — المخزون غير المباع أصل):', pPurch, false]] : []),
                ['إجمالي المبيعات شامل الضريبة والشحن (مرجعي):', pSalesInclAll, false],
              ].map(([lbl, val, isCounted], idx) => (
                <div key={idx} className={`px-4 py-2.5 flex items-center justify-between ${isCounted ? '' : 'bg-slate-50/60'}`}>
                  <span className={`font-bold ${isCounted ? 'text-slate-700' : 'text-slate-500'}`}>{lbl}</span>
                  <span className={`font-black ${isCounted ? 'text-rose-700' : 'text-slate-600'}`}>{formatMoney(val)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Summary KPIs with Explain Buttons */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-500">{t('تكلفة البضاعة المباعة (COGS):', 'COGS:')}</div>
              <div className="text-xl font-black text-slate-900 mt-1">{formatMoney(pCogs)}</div>
              <div className="text-[10px] text-slate-400 font-bold mt-0.5">{t('مخزون حالي بالتكلفة:', 'Stock Value:')} {formatMoney(metrics.stockValue)}</div>
            </div>
            <button onClick={() => setPlExplainModal('cogs')} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer no-print">
              <Info className="w-3.5 h-3.5 inline me-1" />
              {t('إيضاحات المخزون', 'Stock Notes')}
            </button>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-blue-200 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-blue-600">{t('مجمل الربح (المبيعات − التكلفة):', 'Gross Profit:')}</div>
              <div className="text-xl font-black text-blue-700 mt-1">{formatMoney(pGross)}</div>
              <div className="text-[10px] text-blue-600/80 font-bold mt-0.5">{t('هامش مجمل الربح:', 'Gross Margin:')} {pGrossMarginPct}%</div>
            </div>
            <button onClick={() => setPlExplainModal('gross')} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold cursor-pointer no-print">
              {t('عرض الإيضاح', 'Explain')}
            </button>
          </div>
          <div className={`rounded-2xl p-4 border flex items-center justify-between ${pNet >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
            <div>
              <div className={`text-xs font-bold ${pNet >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{t('صافي الربح / الخسارة:', 'Net Profit / Loss:')}</div>
              <div className={`text-xl font-black mt-1 ${pNet >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>{formatMoney(pNet)}</div>
              <div className={`text-[10px] font-bold mt-0.5 ${pNet >= 0 ? 'text-emerald-700/80' : 'text-rose-700/80'}`}>
                {t('هامش صافي الربح:', 'Net Margin:')} {pNetMarginPct}%
              </div>
            </div>
            <button onClick={() => setPlExplainModal('net')} className="px-2.5 py-1 rounded-lg bg-white text-slate-700 text-[11px] font-bold cursor-pointer no-print">
              {t('عرض الإيضاح', 'Explain')}
            </button>
          </div>
        </div>

        {/* 8 Breakdown Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3 no-print">
            {breakdownTabs.map((tb) => (
              <button
                key={tb.id}
                onClick={() => setPlTab(tb.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                  activePlTab === tb.id ? 'gradient-brand-rtl text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 no-print">
            <input
              value={plSearch}
              onChange={(e) => setPlSearch(e.target.value)}
              placeholder={t('بحث في الجدول...', 'Search...')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs w-56 outline-none"
            />
            <ExcelToolbar
              fileName={`تقرير-الربح-${activePlTab}`}
              sheetName="الربح"
              headers={['البند', 'صافي المبيعات', 'التكلفة', 'مجمل الربح', 'هامش %']}
              rows={breakdownRows.map((r) => [r.label, r.sales, r.cost, r.profit, `${r.marginPct}%`])}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 text-start">{breakdownTabs.find((b) => b.id === activePlTab)?.label}</th>
                  <th className="px-4 py-2.5 text-end">{t('صافي المبيعات', 'Net Sales')}</th>
                  <th className="px-4 py-2.5 text-end">{t('التكلفة (COGS)', 'Cost')}</th>
                  <th className="px-4 py-2.5 text-end">{t('اجمالي الربح', 'Gross Profit')}</th>
                  <th className="px-4 py-2.5 text-end">{t('الهامش %', 'Margin %')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {breakdownRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400 font-bold">{t('لا توجد بيانات للفترة المحددة', 'No data')}</td>
                  </tr>
                ) : (
                  breakdownRows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-extrabold text-slate-800">{r.label}</td>
                      <td className="px-4 py-2.5 text-end font-bold text-slate-700">{formatMoney(r.sales)}</td>
                      <td className="px-4 py-2.5 text-end font-bold text-rose-600">{formatMoney(r.cost)}</td>
                      <td className={`px-4 py-2.5 text-end font-black ${r.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {formatMoney(r.profit)}
                      </td>
                      <td className="px-4 py-2.5 text-end font-mono font-bold text-slate-600">{r.marginPct}%</td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-black">
                <tr>
                  <td className="px-4 py-2.5">{t('المجموع:', 'Total:')}</td>
                  <td className="px-4 py-2.5 text-end text-slate-800">{formatMoney(breakdownTotalSales)}</td>
                  <td className="px-4 py-2.5 text-end text-rose-700">{formatMoney(breakdownTotalCost)}</td>
                  <td className="px-4 py-2.5 text-end text-blue-700">{formatMoney(breakdownTotal)}</td>
                  <td className="px-4 py-2.5 text-end font-mono text-blue-700">
                    {breakdownTotalSales > 0 ? Math.round((breakdownTotal / breakdownTotalSales) * 1000) / 10 : 0}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Explain Popup */}
        {plExplainModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-sm text-slate-900">{t('الإيضاح المحاسبي', 'Accounting Explanation')}</h3>
                <button onClick={() => setPlExplainModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {plExplainModal === 'cogs' &&
                  `تكلفة البضاعة المباعة الفعلية (${formatMoney(pCogs)}) تُحتسب من سعر التكلفة الحقيقي لكل صنف مباع مضروباً في الكمية للفواتير النشطة فقط (مستبعداً المرتجعات وعروض الأسعار). قيمة المخزون الحالي بالتكلفة = ${formatMoney(metrics.stockValue)}.`}
                {plExplainModal === 'gross' &&
                  (isTaxExempt
                    ? `مجمل الربح = صافي المبيعات (${formatMoney(pNetSales)}) − تكلفة البضاعة المباعة (${formatMoney(pCogs)}) = ${formatMoney(pGross)} (بنسبة هامش ${pGrossMarginPct}%). الحساب مضبوط على "معفى ضريبة (0%)" لذا لا تُحسب أي ضريبة في الربح والخسارة.`
                    : `مجمل الربح = صافي المبيعات قبل الضريبة والشحن (${formatMoney(pNetSales)}) − تكلفة البضاعة المباعة (${formatMoney(pCogs)}) = ${formatMoney(pGross)} (بنسبة هامش ${pGrossMarginPct}%). تم استبعاد ضريبة القيمة المضافة (${formatMoney(pSalesVat)}) لأنها مستحقة للضرائب وليست ربحاً.`)}
                {plExplainModal === 'net' &&
                  `صافي الربح = مجمل الربح (${formatMoney(pGross)}) + الإيرادات التشغيلية الإضافية مثل الشحن والفوائد وخصم المشتريات (${formatMoney(pOtherRevenues)}) − مجموع المصاريف والتكاليف التشغيلية (${formatMoney(pOperatingCosts)}) = ${formatMoney(pNet)}.`}
              </p>
              <button onClick={() => setPlExplainModal(null)} className="w-full py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                {t('حسناً', 'OK')}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 4. /reports/purchase-sell — تقرير المتاجرة (Trading Report)
  // =========================================================================
  if (mode === 'trading-report') {
    const fInv = invoices.filter(
      (i) =>
        i.status !== 'returned' &&
        i.status !== 'quotation' &&
        ((canViewAllBranches && effectiveBranchFilter === 'all') || sameBranchName(i.branch || i.branchName, effectiveBranchFilter, settings.branchName || 'الفرع الرئيسي')) &&
        (!dateFrom || (i.date || '') >= dateFrom) &&
        (!dateTo || (i.date || '') <= dateTo)
    );
    const fPur = purchases.filter(
      (p) =>
        ((canViewAllBranches && effectiveBranchFilter === 'all') || sameBranchName(p.branch, effectiveBranchFilter, settings.branchName || 'الفرع الرئيسي')) &&
        (!dateFrom || (p.date || '') >= dateFrom) &&
        (!dateTo || (p.date || '') <= dateTo)
    );
    const sTotal = fInv.reduce((s, i) => s + Number(i.total || 0), 0);
    const sVat = fInv.reduce((s, i) => s + Number(i.vatAmount || 0), 0);
    const sDue = fInv.reduce((s, i) => s + Math.max(0, Number(i.total || 0) - Number(i.paidAmount || 0)), 0);
    const pTotal = fPur.reduce((s, p) => s + Number(p.total || 0), 0);
    const pDue = fPur.reduce((s, p) => s + Math.max(0, Number(p.total || 0) - Number(p.paidAmount ?? p.total ?? 0)), 0);
    const sellMinusBuy = sTotal - pTotal;
    const netDue = sDue - pDue;

    return (
      <div className="space-y-4">
        {renderAccountingNavStrip()}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black text-slate-900">{t('تقرير المتاجرة', 'Trading Report (Purchase & Sale)')}</h1>
            <p className="text-xs text-slate-500">{t('تفاصيل المشتريات والمبيعات للفترة المحددة', 'Purchase and sales summary for the selected period')}</p>
          </div>
          <div className="flex items-center gap-2 no-print">
            {showBranchFilter ? (
              <select value={effectiveBranchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                {canViewAllBranches && <option value="all">{t('كل الفروع', 'All Branches')}</option>}
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            ) : (
              <span className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700">
                {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
              </span>
            )}
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold" />
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold" />
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Printer className="w-3.5 h-3.5" />
              {t('طباعة', 'Print')}
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-blue-50 border-b border-blue-100 font-black text-sm text-blue-800">{t('المشتريات', 'Purchases')}</div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="px-4 py-3 flex justify-between"><span className="font-bold text-slate-600">{t('إجمالي المشتريات:', 'Total Purchases:')}</span><span className="font-black text-slate-900">{formatMoney(pTotal)}</span></div>
              <div className="px-4 py-3 flex justify-between"><span className="font-bold text-slate-600">{t('المشتريات (شامل الضريبة):', 'Purchases (Incl. Tax):')}</span><span className="font-black text-slate-900">{formatMoney(pTotal)}</span></div>
              <div className="px-4 py-3 flex justify-between"><span className="font-bold text-slate-600">{t('مرجع المشتريات (شامل الضريبة):', 'Purchase Return:')}</span><span className="font-black text-slate-500">{formatMoney(0)}</span></div>
              <div className="px-4 py-3 flex justify-between"><span className="font-bold text-slate-600">{t('ديون الموردين:', 'Supplier Due:')}</span><span className="font-black text-rose-600">{formatMoney(pDue)}</span></div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-100 font-black text-sm text-emerald-800">{t('المبيعات', 'Sales')}</div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="px-4 py-3 flex justify-between"><span className="font-bold text-slate-600">{t('اجمالي المبيعات:', 'Total Sales:')}</span><span className="font-black text-slate-900">{formatMoney(sTotal - sVat)}</span></div>
              <div className="px-4 py-3 flex justify-between"><span className="font-bold text-slate-600">{t('المبيعات (شامل الضريبة):', 'Sales (Incl. Tax):')}</span><span className="font-black text-emerald-700">{formatMoney(sTotal)}</span></div>
              <div className="px-4 py-3 flex justify-between"><span className="font-bold text-slate-600">{t('مرجع المبيعات (شامل الضريبة):', 'Sales Return:')}</span><span className="font-black text-slate-500">{formatMoney(0)}</span></div>
              <div className="px-4 py-3 flex justify-between"><span className="font-bold text-slate-600">{t('ديون العملاء:', 'Customer Due:')}</span><span className="font-black text-amber-600">{formatMoney(sDue)}</span></div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2 shadow-xs">
          <div className="text-xs font-extrabold text-slate-500">
            {t('شاملة ((البيع - مرجع المبيعات) - (شراء - مرجع مشتريات))', 'Overall ((Sale - Sale Return) - (Purchase - Purchase Return))')}
          </div>
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-50 flex items-center justify-between">
              <span className="text-sm font-black text-slate-700">{t('بيع - شراء:', 'Sale - Purchase:')}</span>
              <span className={`text-xl font-black ${sellMinusBuy >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{formatMoney(sellMinusBuy)}</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 flex items-center justify-between">
              <span className="text-sm font-black text-slate-700">{t('المبلغ المستحق:', 'Net Due Amount:')}</span>
              <span className="text-xl font-black text-blue-700">{formatMoney(netDue)}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. /account/trial-balance — ميزان المراجعة (Trial Balance)
  // =========================================================================
  if (mode === 'trial-balance') {
    const tbRows = [
      { label: 'الدائنون (الموردين)', debit: 0, credit: metrics.totalSupplierDue },
      { label: 'ذمم دائنة أخري (موردو أصول ثابتة)', debit: 0, credit: 0 },
      { label: 'ايراد مقدم (مدفوع مقدماً من العملاء)', debit: 0, credit: 0 },
      { label: 'مصروفات مستحقة الدفع', debit: 0, credit: 0 },
      { label: 'المدينون (العملاء)', debit: metrics.totalCustomerDue, credit: 0 },
      { label: 'مخزون اخر المدة', debit: metrics.stockValue, credit: 0 },
      { label: 'مصروف مقدم (مدفوع مقدماً للموردين)', debit: 0, credit: 0 },
      { label: 'أصول ثابتة تراكمي (تلقائي)', debit: 0, credit: 0 },
      { label: 'رأس المال الافتتاحي', debit: 0, credit: metrics.partnersCapital },
      { label: 'صافى الربح', debit: metrics.netProfit < 0 ? Math.abs(metrics.netProfit) : 0, credit: metrics.netProfit >= 0 ? metrics.netProfit : 0 },
      { label: 'أرباح | خسائر رأسمالية (بيع أصول)', debit: 0, credit: 0 },
      ...accounts.map((a) => ({
        label: `${a.name} (${a.accountNumber})`,
        debit: a.primaryType === 'debit' ? Math.max(0, a.balance) : Math.max(0, -a.balance),
        credit: a.primaryType === 'credit' ? Math.max(0, a.balance) : Math.max(0, -a.balance),
      })),
    ];

    const sumDebit = tbRows.reduce((s, r) => s + Number(r.debit || 0), 0);
    const sumCredit = tbRows.reduce((s, r) => s + Number(r.credit || 0), 0);

    return (
      <div className="space-y-4">
        {renderAccountingNavStrip()}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Scale className="w-5 h-5 text-indigo-600" />
            {t('ميزان المراجعة', 'Trial Balance')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="ميزان-المراجعة"
              sheetName="ميزان المراجعة"
              headers={['ميزان المراجعة', 'مدين', 'دائن']}
              rows={tbRows.map((r) => [r.label, r.debit, r.credit])}
            />
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Printer className="w-3.5 h-3.5" />
              {t('طباعة', 'Print')}
            </button>
          </div>
        </div>

        {/* Collapsible Filter */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-wrap items-center gap-3 no-print">
          <Filter className="w-4 h-4 text-slate-400" />
          {showBranchFilter ? (
            <select value={effectiveBranchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold">
              {canViewAllBranches && <option value="all">{t('كل الفروع', 'All Branches')}</option>}
              {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          ) : (
            <span className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
              {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
            </span>
          )}
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold" />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-center font-black text-sm text-slate-800">
            {settings.businessName || 'المغــــــربي كلاود'} — {t('ميزان المراجعة', 'Trial Balance')} — {dateTo}
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-4 py-3 text-start">{t('ميزان المراجعة', 'Account / Item')}</th>
                <th className="px-4 py-3 text-end">{t('مدين', 'Debit')}</th>
                <th className="px-4 py-3 text-end">{t('دائن', 'Credit')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tbRows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-bold text-slate-800">{r.label}</td>
                  <td className="px-4 py-2.5 text-end font-black text-emerald-700">{r.debit > 0 ? formatMoney(r.debit) : formatMoney(0)}</td>
                  <td className="px-4 py-2.5 text-end font-black text-rose-700">{r.credit > 0 ? formatMoney(r.credit) : formatMoney(0)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-black border-t border-slate-200">
              <tr>
                <td className="px-4 py-3">{t('المجموع', 'Total')}</td>
                <td className="px-4 py-3 text-end text-emerald-800">{formatMoney(sumDebit)}</td>
                <td className="px-4 py-3 text-end text-rose-800">{formatMoney(sumCredit)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. /account/cash-flow — التدفق النقدي (Cash Flow — 9 Columns)
  // =========================================================================
  if (mode === 'cash-flow') {
    const cfFiltered = unifiedTxns.filter((tx) => {
      if (cfAccountId !== 'all' && tx.accountId !== cfAccountId) return false;
      if (!(canViewAllBranches && effectiveBranchFilter === 'all') && !sameBranchName(tx.branch, effectiveBranchFilter, settings.branchName || 'الفرع الرئيسي')) return false;
      if (dateFrom && (tx.date || '') < dateFrom) return false;
      if (dateTo && (tx.date || '') > dateTo) return false;
      if (cfTxnType === 'debit' && tx.debit <= 0) return false;
      if (cfTxnType === 'credit' && tx.credit <= 0) return false;
      if (cfSearch.trim()) {
        const q = cfSearch.trim().toLowerCase();
        return (
          String(tx.description || '').toLowerCase().includes(q) ||
          String(tx.accountName || '').toLowerCase().includes(q) ||
          String(tx.refNo || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    const accRunning = {};
    let totalRunning = 0;
    const cfRows = cfFiltered.map((tx) => {
      const delta = Number(tx.debit || 0) - Number(tx.credit || 0);
      accRunning[tx.accountId] = (accRunning[tx.accountId] || 0) + delta;
      totalRunning += delta;
      return {
        ...tx,
        accountBalanceAfter: Number((accRunning[tx.accountId] || 0).toFixed(2)),
        totalBalanceAfter: Number(totalRunning.toFixed(2)),
      };
    });

    const cfDebit = cfRows.reduce((s, r) => s + Number(r.debit || 0), 0);
    const cfCredit = cfRows.reduce((s, r) => s + Number(r.credit || 0), 0);

    return (
      <div className="space-y-4">
        {renderAccountingNavStrip()}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            {t('التدفق النقدي', 'Cash Flow')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="التدفق-النقدي"
              sheetName="التدفق النقدي"
              headers={['تاريخ', 'الحساب المرتبط بالمبلغ', 'الوصف', 'طريقة الدفع', 'تفاصيل الدفع', 'مدين', 'دائن', 'رصيد الحساب', 'إجمالي الرصيد']}
              rows={cfRows.map((r) => [
                r.date,
                r.accountName,
                r.description,
                r.paymentMethod,
                r.paymentDetails,
                r.debit,
                r.credit,
                r.accountBalanceAfter,
                r.totalBalanceAfter,
              ])}
            />
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Printer className="w-3.5 h-3.5" />
              {t('طباعة', 'Print')}
            </button>
          </div>
        </div>

        {/* Filter Box */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-5 gap-3 no-print">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('الحساب المرتبط بالمبلغ:', 'Account:')}</label>
            <select value={cfAccountId} onChange={(e) => setCfAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('كل', 'All')}</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('الفرع:', 'Branch:')}</label>
            {showBranchFilter ? (
              <select value={effectiveBranchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                {canViewAllBranches && <option value="all">{t('كل الفروع', 'All Branches')}</option>}
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            ) : (
              <div className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
                {effectiveBranchFilter}
              </div>
            )}
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('من تاريخ:', 'From:')}</label>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('إلى تاريخ:', 'To:')}</label>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('نوع العملية:', 'Type:')}</label>
            <select value={cfTxnType} onChange={(e) => setCfTxnType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('كل', 'All')}</option>
              <option value="debit">{t('مدين', 'Debit')}</option>
              <option value="credit">{t('دائن', 'Credit')}</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <div className="p-3 border-b border-slate-100 no-print">
            <input
              value={cfSearch}
              onChange={(e) => setCfSearch(e.target.value)}
              placeholder={t('بحث بالوصف أو الحساب أو الرقم المرجعي...', 'Search cash flow...')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs w-72 outline-none"
            />
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الحساب المرتبط بالمبلغ', 'Account')}</th>
                <th className="px-3 py-3 text-start">{t('الوصف', 'Description')}</th>
                <th className="px-3 py-3 text-start">{t('طريقة الدفع', 'Method')}</th>
                <th className="px-3 py-3 text-start">{t('تفاصيل الدفع', 'Details')}</th>
                <th className="px-3 py-3 text-end">{t('مدين', 'Debit')}</th>
                <th className="px-3 py-3 text-end">{t('دائن', 'Credit')}</th>
                <th className="px-3 py-3 text-end">{t('رصيد الحساب', 'Account Bal.')}</th>
                <th className="px-3 py-3 text-end">{t('إجمالي الرصيد', 'Total Bal.')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cfRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد تدفقات نقدية في الفترة المحددة', 'No cash flow entries')}</td>
                </tr>
              ) : (
                cfRows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap">{r.date}</td>
                    <td className="px-3 py-2.5 font-extrabold text-blue-700">{r.accountName}</td>
                    <td className="px-3 py-2.5 text-slate-800 font-bold">{r.description}</td>
                    <td className="px-3 py-2.5 text-slate-600">{r.paymentMethod}</td>
                    <td className="px-3 py-2.5 text-slate-500">{r.paymentDetails}</td>
                    <td className="px-3 py-2.5 text-end font-black text-emerald-700">{r.debit > 0 ? formatMoney(r.debit) : '—'}</td>
                    <td className="px-3 py-2.5 text-end font-black text-rose-700">{r.credit > 0 ? formatMoney(r.credit) : '—'}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-slate-700">{formatMoney(r.accountBalanceAfter)}</td>
                    <td className="px-3 py-2.5 text-end font-black text-slate-900">{formatMoney(r.totalBalanceAfter)}</td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-slate-100 font-black border-t border-slate-200">
              <tr>
                <td colSpan={5} className="px-3 py-3">{t('المجموع:', 'Total:')}</td>
                <td className="px-3 py-3 text-end text-emerald-700">{formatMoney(cfDebit)}</td>
                <td className="px-3 py-3 text-end text-rose-700">{formatMoney(cfCredit)}</td>
                <td colSpan={2} className="px-3 py-3 text-end text-blue-700">{formatMoney(totalRunning)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. /account/balance-sheet — المركز المالي (Balance Sheet — 2-Column)
  // =========================================================================
  if (mode === 'balance-sheet') {
    const assetAccounts = accounts.filter((a) => a.primaryType === 'debit');
    const liabEquityAccounts = accounts.filter((a) => a.primaryType === 'credit');
    const totalAssetAccounts = assetAccounts.reduce((s, a) => s + Number(a.balance || 0), 0);
    const totalLiabAccounts = liabEquityAccounts.reduce((s, a) => s + Number(a.balance || 0), 0);

    const totalAssets = metrics.totalCustomerDue + metrics.stockValue + totalAssetAccounts;
    const totalLiabilitiesAndEquity =
      metrics.totalSupplierDue +
      metrics.totalSalesVat +
      totalLiabAccounts +
      metrics.partnersCapital +
      metrics.netProfit;

    return (
      <div className="space-y-4">
        {renderAccountingNavStrip()}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Landmark className="w-5 h-5 text-emerald-600" />
            {t('المركز المالي', 'Balance Sheet')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            {showBranchFilter ? (
              <select value={effectiveBranchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                {canViewAllBranches && <option value="all">{t('كل الفروع', 'All Branches')}</option>}
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            ) : (
              <span className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700">
                {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
              </span>
            )}
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold" />
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Printer className="w-3.5 h-3.5" />
              {t('طباعة', 'Print')}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-center font-black text-sm text-slate-800">
            {settings.businessName || 'المغــــــربي كلاود'} — {t('المركز المالي', 'Balance Sheet')} — {dateTo}
          </div>

          <div className="grid lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200">
            {/* Column 1: Assets */}
            <div className="p-4 space-y-3">
              <h2 className="font-black text-sm text-emerald-700 border-b border-emerald-100 pb-2">{t('الأصول', 'Assets')}</h2>
              <div className="space-y-1.5 text-xs">
                <div className="font-black text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg">{t('أصول متداولة تراكمية (تلقائي):', 'Current Assets (Auto):')}</div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('المدينون (العملاء)', 'Customer Receivables')}</span><span className="font-black">{formatMoney(metrics.totalCustomerDue)}</span></div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('مخزون اخر المدة بعد الجرد', 'Closing Stock')}</span><span className="font-black">{formatMoney(metrics.stockValue)}</span></div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('مصروف مقدم (مدفوع مقدماً للموردين)', 'Prepaid Expenses')}</span><span className="font-black">{formatMoney(0)}</span></div>

                <div className="font-black text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg mt-3">{t('حسابات أصول متداولة | ثابتة مضافة:', 'Added Asset Accounts:')}</div>
                {assetAccounts.map((a) => (
                  <div key={a.id} className="px-3 py-1.5 flex justify-between">
                    <span className="text-slate-700 font-bold">{a.name} ({a.accountNumber})</span>
                    <span className="font-black text-emerald-700">{formatMoney(a.balance)}</span>
                  </div>
                ))}

                <div className="font-black text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg mt-3">{t('أصول ثابتة تراكمي (تلقائي):', 'Fixed Assets (Auto):')}</div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('الأصول الثابتة المسجلة', 'Registered Fixed Assets')}</span><span className="font-black">{formatMoney(0)}</span></div>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm font-black text-emerald-800">
                <span>{t('إجمالي الأصول:', 'Total Assets:')}</span>
                <span>{formatMoney(totalAssets)}</span>
              </div>
            </div>

            {/* Column 2: Liabilities & Equity */}
            <div className="p-4 space-y-3">
              <h2 className="font-black text-sm text-blue-700 border-b border-blue-100 pb-2">{t('الالتزامات وحقوق الملكية', 'Liabilities & Equity')}</h2>
              <div className="space-y-1.5 text-xs">
                <div className="font-black text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg">{t('التزامات متداولة تراكمية (تلقائي):', 'Current Liabilities (Auto):')}</div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('الدائنون (الموردين)', 'Supplier Payables')}</span><span className="font-black">{formatMoney(metrics.totalSupplierDue)}</span></div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('مصروفات مستحقة الدفع', 'Accrued Expenses')}</span><span className="font-black">{formatMoney(0)}</span></div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('ايراد مقدم (مدفوع مقدماً من العملاء)', 'Unearned Revenue')}</span><span className="font-black">{formatMoney(0)}</span></div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('ضريبة مستحقة (تراكمي)', 'Tax Payable')}</span><span className="font-black">{formatMoney(metrics.totalSalesVat)}</span></div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('ذمم دائنة أخري (موردو أصول ثابتة)', 'Other Payables')}</span><span className="font-black">{formatMoney(0)}</span></div>

                <div className="font-black text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg mt-3">{t('حسابات التزامات | حقوق ملكية مضافة:', 'Added Liability / Equity Accounts:')}</div>
                {liabEquityAccounts.length === 0 ? (
                  <div className="px-3 py-1.5 text-slate-400">{t('لا توجد حسابات التزامات مضافة', 'No added liability accounts')}</div>
                ) : (
                  liabEquityAccounts.map((a) => (
                    <div key={a.id} className="px-3 py-1.5 flex justify-between">
                      <span className="text-slate-700 font-bold">{a.name} ({a.accountNumber})</span>
                      <span className="font-black text-blue-700">{formatMoney(a.balance)}</span>
                    </div>
                  ))
                )}

                <div className="font-black text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg mt-3">{t('حقوق ملكية مرحلة (تلقائي):', 'Retained Equity (Auto):')}</div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('رأس المال الافتتاحي', 'Opening Capital')}</span><span className="font-black">{formatMoney(metrics.partnersCapital)}</span></div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('صافى الربح', 'Net Profit')}</span><span className={`font-black ${metrics.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{formatMoney(metrics.netProfit)}</span></div>
                <div className="px-3 py-1.5 flex justify-between"><span>{t('أرباح | خسائر رأسمالية (بيع أصول)', 'Capital Gains/Losses')}</span><span className="font-black">{formatMoney(0)}</span></div>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm font-black text-blue-800">
                <span>{t('إجمالي الالتزامات وحقوق الملكية:', 'Total Liabilities & Equity:')}</span>
                <span>{formatMoney(totalLiabilitiesAndEquity)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 8. /account/payment-account-report — حركة الحسابات (Account Movements — 8 Cols)
  // =========================================================================
  const mvRows = unifiedTxns.filter((tx) => {
    if (mvAccountId !== 'all' && tx.accountId !== mvAccountId) return false;
    if (dateFrom && (tx.date || '') < dateFrom) return false;
    if (dateTo && (tx.date || '') > dateTo) return false;
    if (mvSearch.trim()) {
      const q = mvSearch.trim().toLowerCase();
      return (
        String(tx.refNo || '').toLowerCase().includes(q) ||
        String(tx.invoiceRef || '').toLowerCase().includes(q) ||
        String(tx.description || '').toLowerCase().includes(q) ||
        String(tx.accountName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSaveLinkAccount = async (e) => {
    e.preventDefault();
    if (!linkModalTx || !linkAccountId) return;
    await saveAddonRecord('payment_account_links', {
      id: linkModalTx.refKey,
      refKey: linkModalTx.refKey,
      accountId: linkAccountId,
      updatedAt: todayIso,
      updatedBy: user?.name || 'admin',
    });
    setLinkModalTx(null);
    showToast(t('تم ربط الحركة بالحساب المالي بنجاح', 'Payment linked to account'));
  };

  return (
    <div className="space-y-4">
      {renderAccountingNavStrip()}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-blue-600" />
          {t('حركة الحسابات', 'Payment Account Report')}
        </h1>
        <div className="flex items-center gap-2 no-print">
          <ExcelToolbar
            fileName="حركة-الحسابات"
            sheetName="حركة الحسابات"
            headers={['تاريخ', 'رقم مرجع الدفع', 'رقم/مرجع الفاتورة', 'المبلغ المدفوع', 'نوع الدفع', 'الحساب المرتبط بالمبلغ', 'الوصف']}
            rows={mvRows.map((r) => [
              r.date,
              r.refNo,
              r.invoiceRef,
              r.amount,
              r.paymentMethod,
              r.accountName,
              r.description,
            ])}
          />
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            <Printer className="w-3.5 h-3.5" />
            {t('طباعة', 'Print')}
          </button>
        </div>
      </div>

      {/* Collapsible Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 no-print">
        <button
          onClick={() => setShowFilters((p) => !p)}
          className="text-xs font-black text-slate-700 flex items-center gap-1.5 cursor-pointer"
        >
          <Filter className="w-4 h-4 text-blue-600" />
          {t('التصفية', 'Filter')}
        </button>
        {showFilters && (
          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('الحساب المرتبط بالمبلغ:', 'Account:')}</label>
              <select value={mvAccountId} onChange={(e) => setMvAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="all">{t('الكل', 'All')}</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('من تاريخ:', 'From:')}</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('إلى تاريخ:', 'To:')}</label>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('بحث:', 'Search:')}</label>
              <input value={mvSearch} onChange={(e) => setMvSearch(e.target.value)} placeholder={t('رقم المرجع أو الفاتورة...', 'Ref or invoice...')} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            </div>
          </div>
        )}
      </div>

      {/* Exact 8-Column Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
              <th className="px-3 py-3 text-start">{t('رقم مرجع الدفع', 'Payment Ref')}</th>
              <th className="px-3 py-3 text-start">{t('رقم/مرجع الفاتورة', 'Invoice Ref')}</th>
              <th className="px-3 py-3 text-end">{t('المبلغ المدفوع', 'Amount')}</th>
              <th className="px-3 py-3 text-start">{t('نوع الدفع', 'Payment Type')}</th>
              <th className="px-3 py-3 text-start">{t('الحساب المرتبط بالمبلغ', 'Account')}</th>
              <th className="px-3 py-3 text-start">{t('الوصف', 'Description')}</th>
              <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {mvRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400 font-bold">{t('لا توجد حركات مطابقة', 'No movements found')}</td>
              </tr>
            ) : (
              mvRows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap">{r.date}</td>
                  <td className="px-3 py-2.5 font-mono font-bold text-blue-600">{r.refNo}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-700">{r.invoiceRef}</td>
                  <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(r.amount)}</td>
                  <td className="px-3 py-2.5 text-slate-600">{r.paymentMethod}</td>
                  <td className="px-3 py-2.5 font-extrabold text-slate-900">{r.accountName}</td>
                  <td className="px-3 py-2.5 text-slate-600">{r.description}</td>
                  <td className="px-3 py-2.5 text-center no-print">
                    {canManage && !r.isManual ? (
                      <button
                        onClick={() => {
                          setLinkModalTx(r);
                          setLinkAccountId(r.accountId || accounts[0]?.id || 'acc-cash-main');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Link2 className="w-3 h-3" />
                        {t('ربط بحساب', 'Link Account')}
                      </button>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Link Payment to Account Modal */}
      {linkModalTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-sm text-slate-900">{t('ربط الدفعة بحساب مالي', 'Link Payment to Account')}</h3>
              <button onClick={() => setLinkModalTx(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
              <div className="font-bold">{linkModalTx.description}</div>
              <div className="mt-1 font-black text-emerald-700">{t('المبلغ:', 'Amount:')} {formatMoney(linkModalTx.amount)}</div>
            </div>
            <form onSubmit={handleSaveLinkAccount} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{t('اختر الحساب:', 'Select Account:')}</label>
                <select value={linkAccountId} onChange={(e) => setLinkAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.accountNumber})</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setLinkModalTx(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ الربط', 'Save Link')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
