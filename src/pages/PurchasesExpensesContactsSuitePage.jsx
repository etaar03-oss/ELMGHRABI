import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  ShoppingCart,
  FilePlus2,
  ClipboardList,
  RotateCcw,
  BarChart3,
  Banknote,
  FolderKanban,
  Users,
  Upload,
  Download,
  Plus,
  Trash2,
  Printer,
  ChevronDown,
  Search,
  X,
  ArrowRightLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { buildAccountingSnapshot } from '../utils/accountingEngine';

export function PurchasesExpensesContactsSuitePage({ mode, onSelectTab }) {
  const {
    products,
    saveProduct,
    invoices,
    purchases,
    savePurchase,
    expenses,
    saveExpense,
    contacts,
    saveContact,
    checks,
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    settings,
    user,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const canCreatePurchase = hasPermission('purchase.create');
  const canCreateExpense = hasPermission('expense.create');
  const canCreateContact = hasPermission('customer.create') || hasPermission('supplier.create');
  const todayIso = new Date().toISOString().slice(0, 10);
  const yearStartIso = `${new Date().getFullYear()}-01-01`;

  const snapshot = useMemo(
    () => buildAccountingSnapshot({ addonData, invoices, purchases, expenses, products, contacts, checks, settings }),
    [addonData, invoices, purchases, expenses, products, contacts, checks, settings]
  );
  const { accounts } = snapshot;

  const branchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    return Array.from(s);
  }, [settings.branchName, addonData.branches]);

  const suppliers = contacts.filter((c) => c.type === 'supplier' || c.type === 'both');
  const expenseCategories = useMemo(() => {
    const saved = addonData.expense_categories || [];
    return saved.length
      ? saved
      : [
          { id: 'ec1', name: 'إيجار ومرافق', code: 'EXP-01' },
          { id: 'ec2', name: 'رواتب وأجور', code: 'EXP-02' },
          { id: 'ec3', name: 'صيانة وتشغيل', code: 'EXP-03' },
          { id: 'ec4', name: 'تسويق وإعلانات', code: 'EXP-04' },
          { id: 'ec5', name: 'مصروفات عامة', code: 'EXP-05' },
        ];
  }, [addonData.expense_categories]);

  // Shared Date/Branch Filter States
  const [branch, setBranch] = useState('all');
  const [dateFrom, setDateFrom] = useState(yearStartIso);
  const [dateTo, setDateTo] = useState(todayIso);

  // =========================================================================
  // 1. /purchases/create — اضافة مشتريات (Exact Cash Cloud Dynamic Form)
  // =========================================================================
  const [pSupplier, setPSupplier] = useState('');
  const [pDate, setPDate] = useState(todayIso);
  const [pBranch, setPBranch] = useState(branchesList[0] || 'الفرع الرئيسي');
  const [pRef, setPRef] = useState('');
  const [pStatus, setPStatus] = useState('استلم');
  const [pExtraOpen, setPExtraOpen] = useState(false);
  const [pDiscOpen, setPDiscOpen] = useState(false);
  const [pShipOpen, setPShipOpen] = useState(false);
  const [pPayNoteOpen, setPPayNoteOpen] = useState(false);
  const [pProdSearch, setPProdSearch] = useState('');
  const [pItems, setPItems] = useState([]);
  const [pDiscType, setPDiscType] = useState('fixed');
  const [pDiscVal, setPDiscVal] = useState('0');
  const [pTaxPct, setPTaxPct] = useState('0');
  const [pShipping, setPShipping] = useState('0');
  const [pNotes, setPNotes] = useState('');
  const [pPaidAmt, setPPaidAmt] = useState('');
  const [pPayMethod, setPPayMethod] = useState('نقدي');
  const [pAccountId, setPAccountId] = useState(accounts[0]?.id || 'acc-cash-main');
  const [savingPurchase, setSavingPurchase] = useState(false);

  // Requisition / Order / Return / Category / Customer Group Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [reqForm, setReqForm] = useState({ branch: branchesList[0], status: 'في الانتظار', requiredBy: todayIso, supplierName: '', total: '', note: '' });
  const [catForm, setCatForm] = useState({ name: '', code: '', isSub: false, parentName: '' });
  const [cgForm, setCgForm] = useState({ name: '', calcType: 'نسبة مئوية', percentage: '0', priceGroup: '' });

  // Expense Create Form
  const [eBranch, setEBranch] = useState(branchesList[0] || 'الفرع الرئيسي');
  const [eCat, setECat] = useState(expenseCategories[0]?.name || 'مصروفات عامة');
  const [eDate, setEDate] = useState(todayIso);
  const [eTitle, setETitle] = useState('');
  const [eAmount, setEAmount] = useState('');
  const [eExtraOpen, setEExtraOpen] = useState(false);
  const [eRef, setERef] = useState('');
  const [eContact, setEContact] = useState('');
  const [eIsRefund, setEIsRefund] = useState(false);
  const [ePaidAmt, setEPaidAmt] = useState('');
  const [ePayMethod, setEPayMethod] = useState('نقدي');
  const [eAccountId, setEAccountId] = useState(accounts[0]?.id || 'acc-cash-main');
  const [eNote, setENote] = useState('');

  // Import contacts state
  const [showInst, setShowInst] = useState(false);
  const [importing, setImporting] = useState(false);

  // =========================================================================
  // VIEW 1: /purchases/create — اضافة مشتريات
  // =========================================================================
  if (mode === 'purchases-create') {
    const matchedProds = pProdSearch.trim()
      ? products.filter((p) => p.name.toLowerCase().includes(pProdSearch.toLowerCase()) || String(p.sku || '').toLowerCase().includes(pProdSearch.toLowerCase())).slice(0, 6)
      : [];

    const itemsSubtotal = pItems.reduce((s, it) => {
      const line = Number(it.qty || 1) * Number(it.cost || 0);
      return s + line - (line * Number(it.discPct || 0)) / 100;
    }, 0);
    const discountAmount = pDiscType === 'pct' ? (itemsSubtotal * Number(pDiscVal || 0)) / 100 : Number(pDiscVal || 0);
    const taxAmount = ((itemsSubtotal - discountAmount) * Number(pTaxPct || 0)) / 100;
    const grandTotal = Math.max(0, itemsSubtotal - discountAmount + taxAmount + Number(pShipping || 0));
    const paidNum = pPaidAmt === '' ? grandTotal : Number(pPaidAmt || 0);
    const dueNum = Math.max(0, grandTotal - paidNum);

    const handleSavePurchase = async (e) => {
      e.preventDefault();
      if (savingPurchase) return;
      if (!canCreatePurchase) return showToast(t('ليس لديك صلاحية إضافة مشتريات', 'No permission'), 'error');
      if (!pSupplier.trim()) return showToast(t('اختر اسم المورد أولاً', 'Select supplier'), 'error');
      if (pItems.length === 0) return showToast(t('أضف صنفاً واحداً على الأقل', 'Add at least 1 product'), 'error');

      setSavingPurchase(true);
      try {
        const saved = await savePurchase({
          refNumber: pRef.trim() || `PUR-${String(Date.now()).slice(-6)}`,
          supplierName: pSupplier.trim(),
          date: pDate,
          branch: pBranch,
          status: pStatus,
          items: pItems.map((it) => ({
            productId: it.productId,
            name: it.name,
            qty: Number(it.qty || 1),
            cost: Number(it.cost || 0),
            salePrice: Number(it.salePrice || 0),
          })),
          discount: discountAmount,
          vatAmount: taxAmount,
          shipping: Number(pShipping || 0),
          total: Number(grandTotal.toFixed(2)),
          paidAmount: Number(paidNum.toFixed(2)),
          paymentMethod: pPayMethod,
          accountId: pAccountId || accounts[0]?.id || 'acc-cash-main',
          notes: pNotes,
          createdBy: user?.displayName || user?.name || user?.username || 'admin',
        });
        if (!saved) return;
        setPItems([]);
        setPRef('');
        setPPaidAmt('');
        setPNotes('');
        setPDiscVal('0');
        setPTaxPct('0');
        setPShipping('0');
        onSelectTab?.('purchases');
      } catch (err) {
        showToast(
          err?.message || t('حدث خطأ أثناء حفظ فاتورة المشتريات، يرجى المحاولة مرة أخرى', 'Failed to save purchase'),
          'error'
        );
      } finally {
        setSavingPurchase(false);
      }
    };

    return (
      <form onSubmit={handleSavePurchase} className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-blue-600" />
            {t('اضافة مشتريات', 'Add Purchase')}
          </h1>
          <button type="button" onClick={() => onSelectTab?.('purchases')} className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold cursor-pointer">
            {t('كل المشتريات', 'All Purchases')}
          </button>
        </div>

        {/* Card 1 + Collapsible خيارات إضافية */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('المورد:*', 'Supplier:*')}</label>
              <input required list="pur-suppliers" value={pSupplier} onChange={(e) => setPSupplier(e.target.value)} placeholder={t('اختر أو اكتب اسم المورد...', 'Select supplier...')} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
              <datalist id="pur-suppliers">{suppliers.map((s) => <option key={s.id} value={s.name} />)}</datalist>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('تاريخ الشراء:*', 'Purchase Date:*')}</label>
              <input type="date" required value={pDate} onChange={(e) => setPDate(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('الفرع:*', 'Branch:*')}</label>
              <select value={pBranch} onChange={(e) => setPBranch(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-2">
            <button type="button" onClick={() => setPExtraOpen((p) => !p)} className="text-xs font-black text-blue-700 flex items-center gap-1 cursor-pointer">
              <ChevronDown className={`w-4 h-4 transition ${pExtraOpen ? 'rotate-180' : ''}`} />
              {t('خيارات إضافية (الرقم المرجعي وحالة الشراء)', 'Additional Options')}
            </button>
            {pExtraOpen && (
              <div className="grid sm:grid-cols-2 gap-4 mt-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('الرقم المرجعي:', 'Reference No:')}</label>
                  <input value={pRef} onChange={(e) => setPRef(e.target.value)} placeholder={t('يُنشأ تلقائياً إن تُرك فارغاً', 'Auto-generated')} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('حالة الشراء:*', 'Purchase Status:*')}</label>
                  <select value={pStatus} onChange={(e) => setPStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                    <option value="استلم">استلم (يُضاف للمخزون فوراً)</option>
                    <option value="في الانتظار">في الانتظار</option>
                    <option value="تم الطلب">تم الطلب</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Line Items */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 shadow-xs">
          <div className="relative max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              value={pProdSearch}
              onChange={(e) => setPProdSearch(e.target.value)}
              placeholder={t('أدخل اسم الصنف / SKU / مسح الباركود...', 'Search product / SKU / scan barcode...')}
              className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
            />
            {matchedProds.length > 0 && (
              <div className="absolute z-30 start-0 end-0 top-11 bg-white rounded-xl border border-slate-200 shadow-lg divide-y divide-slate-100">
                {matchedProds.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPItems((prev) => [
                        ...prev,
                        { productId: p.id, name: p.name, qty: 1, cost: Number(p.costPrice || 0), discPct: 0, salePrice: Number(p.salePrice || 0) },
                      ]);
                      setPProdSearch('');
                    }}
                    className="w-full px-3 py-2 text-start text-xs hover:bg-blue-50 flex justify-between cursor-pointer"
                  >
                    <span className="font-extrabold">{p.name}</span>
                    <span className="font-mono text-slate-500">{p.sku} — {formatMoney(p.costPrice)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-emerald-600 text-white">
                <tr>
                  <th className="px-3 py-2.5 text-center">#</th>
                  <th className="px-3 py-2.5 text-start">{t('اسم الصنف او الخدمة', 'Product')}</th>
                  <th className="px-3 py-2.5 text-center">{t('كمية المشتريات', 'Qty')}</th>
                  <th className="px-3 py-2.5 text-center">{t('سعر الشراء', 'Unit Cost')}</th>
                  <th className="px-3 py-2.5 text-center">{t('نسبة الخصم %', 'Disc %')}</th>
                  <th className="px-3 py-2.5 text-end">{t('اجمالي', 'Subtotal')}</th>
                  <th className="px-3 py-2.5 text-center">{t('سعر البيع (للوحدة)', 'Sale Price')}</th>
                  <th className="px-3 py-2.5 text-center w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pItems.map((it, idx) => {
                  const sub = Number(it.qty || 1) * Number(it.cost || 0) * (1 - Number(it.discPct || 0) / 100);
                  return (
                    <tr key={idx}>
                      <td className="px-3 py-2 text-center font-bold">{idx + 1}</td>
                      <td className="px-3 py-2 font-extrabold">{it.name}</td>
                      <td className="px-3 py-2 text-center">
                        <input type="number" min="1" value={it.qty} onChange={(e) => { const n = [...pItems]; n[idx].qty = Number(e.target.value || 1); setPItems(n); }} className="w-16 px-2 py-1 rounded border border-slate-200 text-center font-bold" />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input type="number" step="0.01" value={it.cost} onChange={(e) => { const n = [...pItems]; n[idx].cost = Number(e.target.value || 0); setPItems(n); }} className="w-24 px-2 py-1 rounded border border-slate-200 text-center font-mono font-bold" />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input type="number" min="0" max="100" value={it.discPct} onChange={(e) => { const n = [...pItems]; n[idx].discPct = Number(e.target.value || 0); setPItems(n); }} className="w-16 px-2 py-1 rounded border border-slate-200 text-center" />
                      </td>
                      <td className="px-3 py-2 text-end font-black text-emerald-700">{formatMoney(sub)}</td>
                      <td className="px-3 py-2 text-center">
                        <input type="number" step="0.01" value={it.salePrice} onChange={(e) => { const n = [...pItems]; n[idx].salePrice = Number(e.target.value || 0); setPItems(n); }} className="w-24 px-2 py-1 rounded border border-slate-200 text-center font-mono" />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button type="button" onClick={() => setPItems(pItems.filter((_, i) => i !== idx))} className="text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-6 pt-2 text-xs font-black text-slate-800 border-t border-slate-100">
            <span>{t('الكمية:', 'Qty:')} {pItems.reduce((s, it) => s + Number(it.qty || 0), 0)}</span>
            <span>{t('الاجمالى:', 'Subtotal:')} <span className="text-blue-700">{formatMoney(itemsSubtotal)}</span></span>
          </div>
        </div>

        {/* Collapsible Green Bar 1: اضافة خصومات */}
        <div className="bg-white rounded-2xl border border-emerald-200 overflow-hidden">
          <button type="button" onClick={() => setPDiscOpen((p) => !p)} className="w-full px-5 py-2.5 bg-emerald-600 text-white font-black text-xs flex justify-between cursor-pointer">
            <span>{t('اضافة خصومات وضريبة المشتريات', 'Add Purchase Discounts & Tax')}</span>
            <ChevronDown className={`w-4 h-4 ${pDiscOpen ? 'rotate-180' : ''}`} />
          </button>
          {pDiscOpen && (
            <div className="p-4 grid sm:grid-cols-3 gap-3 text-xs">
              <select value={pDiscType} onChange={(e) => setPDiscType(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="fixed">خصم مبلغ ثابت</option>
                <option value="pct">خصم نسبة مئوية (%)</option>
              </select>
              <input type="number" placeholder={t('قيمة الخصم', 'Discount Value')} value={pDiscVal} onChange={(e) => setPDiscVal(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              <input type="number" placeholder={t('ضريبة المشتريات %', 'Purchase Tax %')} value={pTaxPct} onChange={(e) => setPTaxPct(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            </div>
          )}
        </div>

        {/* Collapsible Blue Bar 2: اضافة شحن وتوصيل */}
        <div className="bg-white rounded-2xl border border-blue-200 overflow-hidden">
          <button type="button" onClick={() => setPShipOpen((p) => !p)} className="w-full px-5 py-2.5 bg-blue-600 text-white font-black text-xs flex justify-between cursor-pointer">
            <span>{t('اضافة شحن وتوصيل ونفقات إضافية', 'Add Shipping & Additional Charges')}</span>
            <ChevronDown className={`w-4 h-4 ${pShipOpen ? 'rotate-180' : ''}`} />
          </button>
          {pShipOpen && (
            <div className="p-4 grid sm:grid-cols-2 gap-3 text-xs">
              <input type="number" placeholder={t('(+) تكاليف الشحن الإضافية', 'Additional Shipping Cost')} value={pShipping} onChange={(e) => setPShipping(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              <input placeholder={t('تفاصيل الشحن / ملاحظات إضافية', 'Shipping details / notes')} value={pNotes} onChange={(e) => setPNotes(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200" />
            </div>
          )}
        </div>

        {/* Card 3: بيانات سند الصرف */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="font-black text-sm text-slate-900">{t('بيانات سند الصرف', 'Payment Voucher Details')}</h2>
            <div className="text-sm font-black text-emerald-700">{t('إجمالي الشراء:', 'Purchase Total:')} {formatMoney(grandTotal)}</div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('المبلغ المدفوع:*', 'Paid Amount:*')}</label>
              <input type="number" step="0.01" placeholder={String(grandTotal)} value={pPaidAmt} onChange={(e) => setPPaidAmt(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('طريقة الدفع:*', 'Payment Method:*')}</label>
              <select value={pPayMethod} onChange={(e) => setPPayMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="نقدي">نقدا</option>
                <option value="بطاقة / شبكة">بطاقة</option>
                <option value="تحويل بنكي">تحويل بنكي</option>
                <option value="شيك">شيك بنكي</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('حساب:', 'Account:')}</label>
              <select value={pAccountId} onChange={(e) => setPAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>)}
              </select>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="text-xs font-black text-rose-700">{t('المبلغ المستحق (آجل):', 'Due Amount:')} {formatMoney(dueNum)}</div>
            <button
              type="submit"
              disabled={savingPurchase}
              className="px-7 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer shadow-sm disabled:opacity-60"
            >
              {savingPurchase ? t('جاري الحفظ...', 'Saving...') : t('حفظ المشتريات', 'Save Purchase')}
            </button>
          </div>
        </div>
      </form>
    );
  }

  // =========================================================================
  // VIEW 2: /purchase-requisition & /purchase-order & /purchase-return
  // =========================================================================
  if (['purchase-requisition', 'purchase-order', 'purchase-return'].includes(mode)) {
    const colKey = mode === 'purchase-requisition' ? 'purchase_requisitions' : mode === 'purchase-order' ? 'purchase_orders' : 'purchase_returns';
    const title = mode === 'purchase-requisition' ? 'طلب شراء' : mode === 'purchase-order' ? 'طلبية الشراء' : 'مرجع المشتريات';
    const rows = addonData[colKey] || [];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-blue-600" />
            {title}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName={title}
              sheetName={title}
              headers={['تاريخ', 'الرقم المرجعي', 'الفرع', 'المورد', 'الحالة', 'الإجمالي']}
              rows={rows.map((r) => [r.date, r.refNo, r.branch, r.supplierName || '—', r.status || '—', r.total || 0])}
            />
            {canCreatePurchase && (
              <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Plus className="w-4 h-4" />{t('إضافة', 'Add')}
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                {mode !== 'purchase-requisition' && <th className="px-3 py-3 text-start">{t('المورد', 'Supplier')}</th>}
                <th className="px-3 py-3 text-center">{t('الحالة / المطلوب بتاريخ', 'Status / Due')}</th>
                <th className="px-3 py-3 text-end">{t('الإجمالي', 'Total')}</th>
                <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا توجد سجلات مضافة بعد', 'No records yet')}</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2.5 font-mono">{r.date}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{r.refNo}</td>
                    <td className="px-3 py-2.5">{r.branch}</td>
                    {mode !== 'purchase-requisition' && <td className="px-3 py-2.5 font-extrabold">{r.supplierName || '—'}</td>}
                    <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">{r.status || r.requiredBy}</span></td>
                    <td className="px-3 py-2.5 text-end font-black">{formatMoney(r.total || 0)}</td>
                    <td className="px-3 py-2.5 text-center no-print">
                      <button onClick={() => removeAddonRecord(colKey, r.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{t(`إضافة ${title}`, `Add ${title}`)}</h3>
                <button onClick={() => setModalOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveAddonRecord(colKey, {
                    id: `${colKey}-${Date.now()}`,
                    refNo: `${mode === 'purchase-return' ? 'PR' : 'PO'}-${String(Date.now()).slice(-5)}`,
                    date: todayIso,
                    ...reqForm,
                    total: Number(reqForm.total || 0),
                    createdBy: user?.name || 'admin',
                  });
                  setModalOpen(false);
                  showToast(t('تم الحفظ بنجاح', 'Saved'));
                }}
                className="space-y-3"
              >
                <select value={reqForm.branch} onChange={(e) => setReqForm({ ...reqForm, branch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                {mode !== 'purchase-requisition' && (
                  <input required list="sup-list2" placeholder={t('اسم المورد *', 'Supplier *')} value={reqForm.supplierName} onChange={(e) => setReqForm({ ...reqForm, supplierName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                )}
                <datalist id="sup-list2">{suppliers.map((s) => <option key={s.id} value={s.name} />)}</datalist>
                <input type="number" required placeholder={t('المبلغ الإجمالي *', 'Total Amount *')} value={reqForm.total} onChange={(e) => setReqForm({ ...reqForm, total: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
                <input placeholder={t('ملاحظات / تفاصيل الأصناف', 'Notes')} value={reqForm.note} onChange={(e) => setReqForm({ ...reqForm, note: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ', 'Save')}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: /reports/product-purchase-report — تقرير المشتريات
  // =========================================================================
  if (mode === 'product-purchase-report') {
    const fPur = purchases.filter((p) => (branch === 'all' || (p.branch || settings.branchName) === branch) && (!dateFrom || (p.date || '') >= dateFrom) && (!dateTo || (p.date || '') <= dateTo));
    const sumPur = fPur.reduce((s, p) => s + Number(p.total || 0), 0);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            {t('تقرير المشتريات', 'Product Purchase Report')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="تقرير-المشتريات"
              sheetName="تقرير المشتريات"
              headers={['المورد', 'الرقم المرجعي', 'تاريخ', 'الفرع', 'حالة الدفع', 'المجموع']}
              rows={fPur.map((p) => [p.supplierName, p.refNumber || p.id, p.date, p.branch || settings.branchName, p.status || 'استلم', p.total])}
            />
            <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"><Printer className="w-3.5 h-3.5 inline me-1" />{t('طباعة', 'Print')}</button>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('المورد', 'Supplier')}</th>
                <th className="px-3 py-3 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-end">{t('المجموع', 'Total')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fPur.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2.5 font-extrabold">{p.supplierName}</td>
                  <td className="px-3 py-2.5 font-mono text-blue-600">{p.refNumber || p.id}</td>
                  <td className="px-3 py-2.5 font-mono">{p.date}</td>
                  <td className="px-3 py-2.5">{p.branch || settings.branchName}</td>
                  <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(p.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-black">
              <tr>
                <td colSpan={4} className="px-3 py-3">{t('المجموع:', 'Total:')}</td>
                <td className="px-3 py-3 text-end text-blue-700">{formatMoney(sumPur)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 4: /expenses/create — اضافة مصروف (Exact Cash Cloud Dynamic Form)
  // =========================================================================
  if (mode === 'expenses-create') {
    const amtNum = Number(eAmount || 0);
    const paidNum = ePaidAmt === '' ? amtNum : Number(ePaidAmt || 0);
    const dueNum = Math.max(0, amtNum - paidNum);

    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!canCreateExpense) return showToast(t('ليس لديك صلاحية إضافة مصروف', 'No permission'), 'error');
          if (amtNum <= 0) return;
          await saveExpense({
            title: eTitle.trim() || eCat,
            category: eCat,
            branch: eBranch,
            date: eDate,
            refNo: eRef.trim() || `EXP-${String(Date.now()).slice(-5)}`,
            amount: amtNum,
            paidAmount: paidNum,
            paymentMethod: ePayMethod,
            accountId: eAccountId,
            contactName: eContact,
            isRefund: eIsRefund,
            notes: eNote,
            createdBy: user?.name || 'admin',
          });
          setETitle('');
          setEAmount('');
          setEPaidAmt('');
          showToast(t('تم تسجيل المصروف وربطه بالحساب المالي بنجاح', 'Expense saved & linked to account'));
          onSelectTab?.('expenses');
        }}
        className="space-y-4 max-w-4xl"
      >
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Banknote className="w-5 h-5 text-amber-600" />
            {t('اضافة مصروف', 'Add Expense')}
          </h1>
          <button type="button" onClick={() => onSelectTab?.('expenses')} className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold cursor-pointer">
            {t('قائمة المصاريف', 'Expenses List')}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('الفرع:*', 'Branch:*')}</label>
              <select value={eBranch} onChange={(e) => setEBranch(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('فئة المصروف:', 'Expense Category:')}</label>
              <select value={eCat} onChange={(e) => setECat(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold">
                {expenseCategories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('تاريخ:*', 'Date:*')}</label>
              <input type="date" required value={eDate} onChange={(e) => setEDate(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">{t('سبب الصرف:*', 'Expense Reason:*')}</label>
              <input required value={eTitle} onChange={(e) => setETitle(e.target.value)} placeholder={t('فاتورة كهرباء / إيجار شهري / نثريات...', 'Reason...')} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('المبلغ:*', 'Amount:*')}</label>
              <input type="number" required min="0.01" step="0.01" value={eAmount} onChange={(e) => setEAmount(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold" />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-2">
            <button type="button" onClick={() => setEExtraOpen((p) => !p)} className="text-xs font-black text-blue-700 flex items-center gap-1 cursor-pointer">
              <ChevronDown className={`w-4 h-4 ${eExtraOpen ? 'rotate-180' : ''}`} />
              {t('خيارات اضافية', 'Additional Options')}
            </button>
            {eExtraOpen && (
              <div className="grid sm:grid-cols-3 gap-3 mt-3 text-xs">
                <input placeholder={t('الرقم المرجعي (تلقائي)', 'Ref #')} value={eRef} onChange={(e) => setERef(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                <input placeholder={t('صرف إلى (جهة / مورد)', 'Paid To')} value={eContact} onChange={(e) => setEContact(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200" />
                <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                  <input type="checkbox" checked={eIsRefund} onChange={(e) => setEIsRefund(e.target.checked)} className="accent-blue-600" />
                  {t('هو استرداد', 'Is Refund')}
                </label>
              </div>
            )}
          </div>
        </div>

        {/* بيانات سند الصرف */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <h2 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-2">{t('بيانات سند الصرف', 'Payment Details')}</h2>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('المبلغ المدفوع:*', 'Paid Amount:*')}</label>
              <input type="number" step="0.01" placeholder={String(amtNum)} value={ePaidAmt} onChange={(e) => setEPaidAmt(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('طريقة الدفع:*', 'Payment Method:*')}</label>
              <select value={ePayMethod} onChange={(e) => setEPayMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="نقدي">نقدا</option>
                <option value="تحويل بنكي">تحويل بنكي</option>
                <option value="بطاقة / شبكة">بطاقة</option>
                <option value="شيك">شيك بنكي</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('حساب:', 'Account:')}</label>
              <select value={eAccountId} onChange={(e) => setEAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>)}
              </select>
            </div>
          </div>
          <input placeholder={t('ملاحظة الدفع', 'Payment Note')} value={eNote} onChange={(e) => setENote(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="text-xs font-black text-rose-700">{t('المبلغ المستحق:', 'Amount Due:')} {formatMoney(dueNum)}</div>
            <button type="submit" className="px-7 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ المصروف', 'Save Expense')}</button>
          </div>
        </div>
      </form>
    );
  }

  // =========================================================================
  // VIEW 5: /expense-categories — فئات المصاريف (Dynamic Sub-Category Toggle)
  // =========================================================================
  if (mode === 'expense-categories') {
    const savedCats = addonData.expense_categories || [];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><FolderKanban className="w-5 h-5 text-amber-600" />{t('فئات المصاريف', 'Expense Categories')}</h1>
            <p className="text-xs text-slate-500">{t('إدارة فئات المصاريف الخاصة بك', 'Manage your expense categories')}</p>
          </div>
          {canCreateExpense && (
            <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Plus className="w-4 h-4" />{t('إضافة', 'Add')}
            </button>
          )}
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-start">{t('اسم الفئة', 'Category Name')}</th>
                <th className="px-4 py-3 text-start">{t('رقم الفئة', 'Code')}</th>
                <th className="px-4 py-3 text-center">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenseCategories.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{c.isSub ? `-- ${c.name} (${c.parentName})` : c.name}</td>
                  <td className="px-4 py-3 font-mono text-blue-600">{c.code || '—'}</td>
                  <td className="px-4 py-3 text-center">
                    {savedCats.some((x) => x.id === c.id) && (
                      <button onClick={() => removeAddonRecord('expense_categories', c.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{t('اضافة فئة مصاريف', 'Add Expense Category')}</h3>
                <button onClick={() => setModalOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveAddonRecord('expense_categories', { id: `ec-${Date.now()}`, ...catForm });
                  setModalOpen(false);
                  setCatForm({ name: '', code: '', isSub: false, parentName: '' });
                  showToast(t('تمت إضافة فئة المصروف', 'Expense category added'));
                }}
                className="space-y-3"
              >
                <input required placeholder={t('اسم الفئة:*', 'Category Name:*')} value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input placeholder={t('رقم الفئة:', 'Code:')} value={catForm.code} onChange={(e) => setCatForm({ ...catForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={catForm.isSub} onChange={(e) => setCatForm({ ...catForm, isSub: e.target.checked })} className="accent-blue-600" />
                  {t('إضافتها كمجموعة فرعية', 'Add as sub-category')}
                </label>
                {catForm.isSub && (
                  <select value={catForm.parentName} onChange={(e) => setCatForm({ ...catForm, parentName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                    <option value="">{t('اختر الفئة الرئيسية', 'Select parent category')}</option>
                    {expenseCategories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                )}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ', 'Save')}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 6: /reports/expense-report — تقرير المصاريف
  // =========================================================================
  if (mode === 'expense-report') {
    const fExp = expenses.filter((e) => (branch === 'all' || (e.branch || settings.branchName) === branch) && (!dateFrom || (e.date || '') >= dateFrom) && (!dateTo || (e.date || '') <= dateTo));
    const byCat = {};
    fExp.forEach((e) => {
      const k = e.category || 'مصروفات عامة';
      byCat[k] = (byCat[k] || 0) + Number(e.amount || 0);
    });
    const rows = Object.entries(byCat).map(([cat, total]) => ({ cat, total })).sort((a, b) => b.total - a.total);
    const totalExp = rows.reduce((s, r) => s + r.total, 0);
    const maxVal = Math.max(1, ...rows.map((r) => r.total));

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-amber-600" />{t('تقرير المصاريف', 'Expense Report')}</h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar fileName="تقرير-المصاريف" sheetName="تقرير المصاريف" headers={['فئات المصاريف', 'مجموع المصاريف']} rows={rows.map((r) => [r.cat, r.total])} />
            <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"><Printer className="w-3.5 h-3.5 inline me-1" />{t('طباعة', 'Print')}</button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          {rows.map((r, i) => (
            <div key={i} className="space-y-1">
              <div className="flex justify-between text-xs font-extrabold">
                <span>{r.cat}</span>
                <span className="text-rose-700">{formatMoney(r.total)}</span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.max(8, (r.total / maxVal) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-start">{t('فئات المصاريف', 'Expense Categories')}</th>
                <th className="px-4 py-3 text-end">{t('مجموع المصاريف', 'Total Expense')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, i) => (
                <tr key={i}><td className="px-4 py-2.5 font-extrabold">{r.cat}</td><td className="px-4 py-2.5 text-end font-black text-rose-700">{formatMoney(r.total)}</td></tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-black">
              <tr><td className="px-4 py-3">{t('المجموع:', 'Total:')}</td><td className="px-4 py-3 text-end text-rose-800">{formatMoney(totalExp)}</td></tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 7: /customer-group — مجموعات العملاء
  // =========================================================================
  if (mode === 'customer-groups') {
    const groups = addonData.customer_groups || [];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Users className="w-5 h-5 text-blue-600" />{t('مجموعات العملاء', 'Customer Groups')}</h1>
          {canCreateContact && (
            <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Plus className="w-4 h-4" />{t('إضافة', 'Add')}
            </button>
          )}
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-start">{t('اسم مجموعة العملاء', 'Customer Group Name')}</th>
                <th className="px-4 py-3 text-center">{t('النسبة المئوية للحساب (٪)', 'Calculation Percentage (%)')}</th>
                <th className="px-4 py-3 text-start">{t('مجموعات الأسعار', 'Selling Price Group')}</th>
                <th className="px-4 py-3 text-center">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groups.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا توجد مجموعات عملاء مضافة', 'No customer groups yet')}</td></tr>
              ) : (
                groups.map((g) => (
                  <tr key={g.id}>
                    <td className="px-4 py-3 font-extrabold">{g.name}</td>
                    <td className="px-4 py-3 text-center font-black text-emerald-700">{g.percentage || 0}%</td>
                    <td className="px-4 py-3">{g.priceGroup || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => removeAddonRecord('customer_groups', g.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{t('إضافة مجموعة عملاء', 'Add Customer Group')}</h3>
                <button onClick={() => setModalOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveAddonRecord('customer_groups', { id: `cg-${Date.now()}`, ...cgForm, percentage: Number(cgForm.percentage || 0) });
                  setModalOpen(false);
                  setCgForm({ name: '', calcType: 'نسبة مئوية', percentage: '0', priceGroup: '' });
                  showToast(t('تمت إضافة مجموعة العملاء', 'Customer group added'));
                }}
                className="space-y-3"
              >
                <input required placeholder={t('اسم مجموعة العملاء:*', 'Group Name:*')} value={cgForm.name} onChange={(e) => setCgForm({ ...cgForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <select value={cgForm.calcType} onChange={(e) => setCgForm({ ...cgForm, calcType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="نسبة مئوية">نسبة مئوية</option>
                  <option value="مجموعات الأسعار">مجموعات الأسعار</option>
                </select>
                {cgForm.calcType === 'نسبة مئوية' ? (
                  <input type="number" step="0.5" placeholder={t('النسبة المئوية للحساب (%)', 'Percentage %')} value={cgForm.percentage} onChange={(e) => setCgForm({ ...cgForm, percentage: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
                ) : (
                  <input placeholder={t('اسم مجموعة السعر', 'Price Group Name')} value={cgForm.priceGroup} onChange={(e) => setCgForm({ ...cgForm, priceGroup: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                )}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ', 'Save')}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 8: /reports/customer-supplier — تقرير الموردين والعملاء (7 Cols)
  // =========================================================================
  if (mode === 'contacts-report') {
    const rows = contacts.map((c) => {
      const cPur = purchases.filter((p) => p.supplierName === c.name).reduce((s, p) => s + Number(p.total || 0), 0);
      const cPurPaid = purchases.filter((p) => p.supplierName === c.name).reduce((s, p) => s + Number(p.paidAmount ?? p.total ?? 0), 0);
      const activeCustSales = invoices.filter((i) => i.customerName === c.name && i.status !== 'returned' && i.status !== 'quotation');
      const cSell = activeCustSales.reduce((s, i) => s + Number(i.total || 0), 0);
      const cSellPaid = activeCustSales.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
      const cSellRet = invoices
        .filter((i) => i.customerName === c.name && i.status === 'returned')
        .reduce((s, i) => s + Number(i.returnedAmount || 0), 0);
      const due = (cSell - cSellPaid) - (cPur - cPurPaid);
      return { name: c.name, type: c.type, cPur, cPurRet: 0, cSell, cSellRet, ob: Number(c.balance || 0), due };
    });

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Users className="w-5 h-5 text-blue-600" />{t('تقرير الموردين والعملاء', 'Contacts Report')}</h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar fileName="تقرير-الموردين-والعملاء" sheetName="الموردين والعملاء" headers={['العملاء والموردين', 'إجمالي المشتريات', 'مرجع المشتريات', 'اجمالي المبيعات', 'مرجع المبيعات', 'الرصيد الافتتاحي', 'الدين']} rows={rows.map((r) => [r.name, r.cPur, r.cPurRet, r.cSell, r.cSellRet, r.ob, r.due])} />
            <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"><Printer className="w-3.5 h-3.5 inline me-1" />{t('طباعة', 'Print')}</button>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('العملاء والموردين', 'Contact')}</th>
                <th className="px-3 py-3 text-end">{t('إجمالي المشتريات', 'Total Purchase')}</th>
                <th className="px-3 py-3 text-end">{t('مرجع المشتريات', 'Purchase Return')}</th>
                <th className="px-3 py-3 text-end">{t('اجمالي المبيعات', 'Total Sale')}</th>
                <th className="px-3 py-3 text-end">{t('مرجع المبيعات', 'Sell Return')}</th>
                <th className="px-3 py-3 text-end">{t('الرصيد الافتتاحى', 'Opening Balance')}</th>
                <th className="px-3 py-3 text-end">{t('الدين', 'Due')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="px-3 py-2.5 font-extrabold">{r.name}</td>
                  <td className="px-3 py-2.5 text-end">{formatMoney(r.cPur)}</td>
                  <td className="px-3 py-2.5 text-end">{formatMoney(r.cPurRet)}</td>
                  <td className="px-3 py-2.5 text-end font-bold text-emerald-700">{formatMoney(r.cSell)}</td>
                  <td className="px-3 py-2.5 text-end">{formatMoney(r.cSellRet)}</td>
                  <td className="px-3 py-2.5 text-end">{formatMoney(r.ob)}</td>
                  <td className={`px-3 py-2.5 text-end font-black ${r.due >= 0 ? 'text-blue-700' : 'text-rose-700'}`}>{formatMoney(r.due)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 9: /contacts/import — استيراد العملاء والموردين
  // =========================================================================
  const handleDownloadContactsTpl = () => {
    const headers = ['تصنيف', 'الاسم', 'الموبايل', 'الايميل', 'الرقم الضريبي', 'رصيد افتتاحي', 'العنوان الأول'];
    const ws = XLSX.utils.aoa_to_sheet([headers, ['1', 'عميل تجريبي', '01124158545', 'client@example.com', '', 0, 'القاهرة']]);
    ws['!cols'] = headers.map(() => ({ wch: 20 }));
    const wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };
    XLSX.utils.book_append_sheet(wb, ws, 'العملاء والموردين');
    XLSX.writeFile(wb, 'قالب-استيراد-العملاء-والموردين.xlsx');
  };

  const handleUploadContacts = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
      let c = 0;
      for (const r of rows) {
        const name = String(r['الاسم'] || r.name || '').trim();
        if (!name) continue;
        const rawType = String(r['تصنيف'] || r.type || '1').trim();
        const type = rawType === '2' || rawType.includes('مورد') ? 'supplier' : rawType === '3' ? 'both' : 'customer';
        await saveContact({
          name,
          type,
          phone: String(r['الموبايل'] || r.phone || ''),
          email: String(r['الايميل'] || r.email || ''),
          taxNumber: String(r['الرقم الضريبي'] || ''),
          balance: Number(r['رصيد افتتاحي'] || 0),
          address: String(r['العنوان الأول'] || r.address || ''),
        });
        c++;
      }
      showToast(t(`تم استيراد ${c} جهة اتصال بنجاح`, `Imported ${c} contacts`));
    } catch {
      showToast(t('تعذر قراءة الملف', 'Failed to import contacts'), 'error');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Upload className="w-5 h-5 text-blue-600" />{t('استيراد العملاء والموردين', 'Import Contacts')}</h1>
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <div className="flex flex-wrap gap-3">
          <button onClick={handleDownloadContactsTpl} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">
            <Download className="w-4 h-4" />{t('تنزيل ملف القالب (.xlsx)', 'Download Template')}
          </button>
          {canCreateContact && (
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Upload className="w-4 h-4" />
              {importing ? t('جاري الاستيراد...', 'Importing...') : t('رفع ملف الإكسل (.xlsx / .xls / .csv)', 'Upload Excel File')}
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleUploadContacts} className="hidden" />
            </label>
          )}
        </div>
        <button onClick={() => setShowInst((p) => !p)} className="text-xs font-black text-blue-700 flex items-center gap-1 cursor-pointer">
          <ChevronDown className={`w-4 h-4 ${showInst ? 'rotate-180' : ''}`} />{t('تعليمات الاستيراد (اضغط للعرض)', 'Instructions')}
        </button>
        {showInst && (
          <div className="bg-slate-50 p-4 rounded-xl text-xs text-slate-600 space-y-1">
            <div><b>تصنيف (مطلوب):</b> 1 = عميل، 2 = مورد، 3 = مورد وعميل معاً.</div>
            <div><b>الأعمدة:</b> تصنيف، الاسم (مطلوب)، الموبايل (مطلوب)، الايميل، الرقم الضريبي، رصيد افتتاحي، العنوان الأول.</div>
          </div>
        )}
      </div>
    </div>
  );
}
