import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  FileText,
  RotateCcw,
  Truck,
  Tag,
  Upload,
  Download,
  BarChart3,
  Plus,
  Trash2,
  Printer,
  Filter,
  ChevronDown,
  X,
  CheckCircle2,
  ArrowRightLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { SHIPPING_STATUSES, getResolvedShippingStatus, hasActiveShipment } from '../utils/shippingStatus';

const SALES_OPS_NAV = [
  { id: 'sales-create', label: 'اضافة مبيعات' },
  { id: 'sales', label: 'كل المبيعات' },
  { id: 'quotations', label: 'عروض الاسعار' },
  { id: 'sell-return', label: 'مرجع المبيعات' },
  { id: 'shipments', label: 'الشحن والتوصيل' },
  { id: 'discounts', label: 'خصومات ترويجية' },
  { id: 'import-sales', label: 'استيراد المبيعات' },
  { id: 'product-sell-report', label: 'تقرير المبيعات مفصل' },
];

export function SalesOpsSuitePage({ mode, onSelectTab }) {
  const {
    invoices,
    updateInvoice,
    saveInvoice,
    returnInvoice,
    products,
    saveProduct,
    purchases,
    contacts,
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    settings,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const isManagerView = Boolean(isSuperAdmin || isCompanyAdmin);
  const canCrossShiftLookup =
    isManagerView || hasPermission('sell.search_any_shift_return') || hasPermission('sell.returns_all');

  const canCreate = hasPermission('sell.create') || hasPermission('pos.create');
  const canEdit = hasPermission('sell.update');
  const canDelete = hasPermission('sell.delete');
  const todayIso = new Date().toISOString().slice(0, 10);
  const yearStartIso = `${new Date().getFullYear()}-01-01`;

  const branchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    return Array.from(s);
  }, [settings.branchName, addonData.branches]);

  const customers = contacts.filter((c) => c.type === 'customer' || c.type === 'both');

  // Shared filters
  const [showFilters, setShowFilters] = useState(true);
  const [branch, setBranch] = useState('all');
  const [customerFilter, setCustomerFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState(yearStartIso);
  const [dateTo, setDateTo] = useState(todayIso);
  const [shipStatusFilter, setShipStatusFilter] = useState('all');
  const [payStatusFilter, setPayStatusFilter] = useState('all');

  // Quotation modal
  const [qModal, setQModal] = useState(false);
  const [qForm, setQForm] = useState({ customerName: '', phone: '', branch: branchesList[0], qty: '1', total: '', note: '' });

  // Sell return modal
  const [retModal, setRetModal] = useState(false);
  const [retInvSearch, setRetInvSearch] = useState('');
  const [retForm, setRetForm] = useState({ invoiceId: '', amount: '', reason: '' });

  // Discount modal & selection
  const [discModal, setDiscModal] = useState(false);
  const [selectedDiscIds, setSelectedDiscIds] = useState([]);
  const [discForm, setDiscForm] = useState({
    name: '',
    productName: '',
    brand: '',
    category: '',
    branch: branchesList[0],
    priority: '1',
    discountType: 'نسبة مئوية',
    amount: '10',
    startsAt: todayIso,
    endsAt: '',
    priceGroup: 'سعر البيع الافتراضي',
    applyCustomerGroups: false,
    active: true,
  });

  // Import sales
  const [showInst, setShowInst] = useState(false);
  const [importing, setImporting] = useState(false);

  // Detailed Product Sell Report (5 tabs)
  const [psrTab, setPsrTab] = useState('detailed'); // 'detailed' | 'with_purchase' | 'grouped' | 'by_category' | 'by_brand'
  const [psrSearch, setPsrSearch] = useState('');

  const renderNav = () => (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print overflow-x-auto">
      {SALES_OPS_NAV.map((r) => (
        <button
          key={r.id}
          onClick={() => onSelectTab?.(r.id)}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer whitespace-nowrap ${
            mode === r.id ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );

  // =========================================================================
  // 1. /sells/quotations — عروض الاسعار
  // =========================================================================
  if (mode === 'quotations') {
    const quotations = (addonData.quotations || []).filter(
      (q) =>
        (branch === 'all' || q.branch === branch) &&
        (customerFilter === 'all' || q.customerName === customerFilter) &&
        (!dateFrom || (q.date || '') >= dateFrom) &&
        (!dateTo || (q.date || '') <= dateTo)
    );

    const handleConvertToSale = async (q) => {
      if (!canCreate) return showToast(t('ليس لديك صلاحية إنشاء مبيعات', 'No permission'), 'error');
      await saveInvoice({
        invoiceNumber: `INV-${String(Date.now()).slice(-6)}`,
        date: todayIso,
        customerName: q.customerName || 'عميل نقدي',
        branch: q.branch || settings.branchName || 'الفرع الرئيسي',
        total: Number(q.total || 0),
        paidAmount: Number(q.total || 0),
        paymentMethod: 'نقدي',
        status: 'paid',
        notes: `محول من عرض سعر ${q.refNo}`,
        cashier: user?.name || 'admin',
        items: [{ name: q.note || `عرض سعر ${q.refNo}`, qty: Number(q.qty || 1), price: Number(q.total || 0) }],
      });
      await saveAddonRecord('quotations', { ...q, converted: true });
      showToast(t('تم تحويل عرض السعر إلى فاتورة مبيعات فعلية بنجاح', 'Quotation converted to invoice'));
    };

    return (
      <div className="space-y-4">
        {renderNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            {t('عروض الاسعار', 'Quotations')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="عروض-الاسعار"
              sheetName="عروض الأسعار"
              headers={['تاريخ', 'الرقم المرجعي', 'اسم العميل', 'رقم الاتصال', 'الفرع', 'الكمية', 'الإجمالي', 'أضيفت بواسطة']}
              rows={quotations.map((q) => [q.date, q.refNo, q.customerName, q.phone || '', q.branch, q.qty || 1, q.total || 0, q.createdBy || ''])}
            />
            <button onClick={() => window.print()} className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"><Printer className="w-3.5 h-3.5 inline me-1" />{t('طباعة', 'Print')}</button>
            {canCreate && (
              <button onClick={() => setQModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Plus className="w-4 h-4" />{t('إضافة عرض سعر', 'Add Quotation')}
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-4 gap-3 no-print">
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="all">{t('الفرع: الكل', 'Branch: All')}</option>
            {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={customerFilter} onChange={(e) => setCustomerFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="all">{t('زبون: الكل', 'Customer: All')}</option>
            {customers.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الرقم المرجعي', 'Ref #')}</th>
                <th className="px-3 py-3 text-start">{t('اسم العميل', 'Customer')}</th>
                <th className="px-3 py-3 text-start">{t('رقم الاتصال', 'Phone')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-center">{t('الكمية', 'Qty')}</th>
                <th className="px-3 py-3 text-end">{t('الإجمالي', 'Total')}</th>
                <th className="px-3 py-3 text-center">{t('أضيفت بواسطة', 'Added By')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotations.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا توجد عروض أسعار مسجلة', 'No quotations yet')}</td></tr>
              ) : (
                quotations.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center no-print">
                      <div className="inline-flex items-center gap-1">
                        {!q.converted && canCreate && (
                          <button onClick={() => handleConvertToSale(q)} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer" title={t('تحويل لفاتورة بيع', 'Convert to Sale')}>
                            <ArrowRightLeft className="w-3 h-3" />{t('تحويل لبيع', 'Convert')}
                          </button>
                        )}
                        {canDelete && (
                          <button onClick={() => removeAddonRecord('quotations', q.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono">{q.date}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{q.refNo}</td>
                    <td className="px-3 py-2.5 font-extrabold">{q.customerName}</td>
                    <td className="px-3 py-2.5 font-mono">{q.phone || '—'}</td>
                    <td className="px-3 py-2.5">{q.branch}</td>
                    <td className="px-3 py-2.5 text-center font-bold">{q.qty || 1}</td>
                    <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(q.total || 0)}</td>
                    <td className="px-3 py-2.5 text-center">{q.createdBy || 'admin'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {qModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{t('إضافة عرض سعر جديد', 'Add Quotation')}</h3>
                <button onClick={() => setQModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveAddonRecord('quotations', {
                    id: `qt-${Date.now()}`,
                    refNo: `QT-${String(Date.now()).slice(-5)}`,
                    date: todayIso,
                    ...qForm,
                    qty: Number(qForm.qty || 1),
                    total: Number(qForm.total || 0),
                    createdBy: user?.name || 'admin',
                  });
                  setQModal(false);
                  setQForm({ customerName: '', phone: '', branch: branchesList[0], qty: '1', total: '', note: '' });
                  showToast(t('تم حفظ عرض السعر', 'Quotation saved'));
                }}
                className="space-y-3"
              >
                <input required list="qt-custs" placeholder={t('اسم العميل *', 'Customer Name *')} value={qForm.customerName} onChange={(e) => setQForm({ ...qForm, customerName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <datalist id="qt-custs">{customers.map((c) => <option key={c.id} value={c.name} />)}</datalist>
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder={t('رقم الهاتف', 'Phone')} value={qForm.phone} onChange={(e) => setQForm({ ...qForm, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                  <input type="number" required placeholder={t('الإجمالي *', 'Total *')} value={qForm.total} onChange={(e) => setQForm({ ...qForm, total: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
                </div>
                <input placeholder={t('تفاصيل / ملاحظات العرض', 'Quotation details')} value={qForm.note} onChange={(e) => setQForm({ ...qForm, note: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setQModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ العرض', 'Save')}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. /sell-return — مرجع المبيعات
  // =========================================================================
  if (mode === 'sell-return') {
    const returns = (addonData.sell_returns || []).filter(
      (r) => (branch === 'all' || r.branch === branch) && (!dateFrom || (r.date || '') >= dateFrom) && (!dateTo || (r.date || '') <= dateTo)
    );
    const sumRet = returns.reduce((s, r) => s + Number(r.amount || 0), 0);

    return (
      <div className="space-y-4">
        {renderNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-rose-600" />
            {t('مرجع المبيعات', 'Sales Return')}
          </h1>
          <div className="flex items-center gap-2 no-print">
            <ExcelToolbar
              fileName="مرجع-المبيعات"
              sheetName="مرجع المبيعات"
              headers={['تاريخ', 'رقم المرتجع', 'المبيعات الأصل', 'اسم العميل', 'الفرع', 'الفاتورة من (المستخدم)', 'المرتجع من (المستخدم)', 'شيفت المرتجع', 'السبب', 'المبلغ']}
              rows={returns.map((r) => [
                r.date,
                r.returnNo,
                r.origInvoiceNo,
                r.customerName,
                r.branch,
                r.cashierName || '—',
                r.returnedByName || '—',
                r.returnedInShiftNo || r.shiftNo || '—',
                r.reason || '—',
                r.amount,
              ])}
            />
            {(canCreate || canCrossShiftLookup) && (
              <button onClick={() => setRetModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Plus className="w-4 h-4" />{t('إضافة مرتجع مبيعات', 'Add Sales Return')}
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة رقم.', 'Return #')}</th>
                <th className="px-3 py-3 text-start">{t('المبيعات الاصل', 'Parent Sale')}</th>
                <th className="px-3 py-3 text-start">{t('اسم العميل', 'Customer')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة من', 'Sold By')}</th>
                <th className="px-3 py-3 text-start">{t('المرتجع من', 'Returned By')}</th>
                <th className="px-3 py-3 text-end">{t('المبلغ', 'Amount')}</th>
                <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {returns.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا توجد مرتجعات مبيعات مسجلة', 'No sales returns yet')}</td></tr>
              ) : (
                returns.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2.5 font-mono">{r.date}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-rose-700">{r.returnNo}</td>
                    <td className="px-3 py-2.5 font-mono text-blue-600">
                      {r.origInvoiceNo}
                      {r.origDate && <div className="text-[10px] text-slate-400">{r.origDate}</div>}
                    </td>
                    <td className="px-3 py-2.5 font-extrabold">{r.customerName}</td>
                    <td className="px-3 py-2.5">{r.branch}</td>
                    <td className="px-3 py-2.5">
                      <span className="font-bold text-slate-800">{r.cashierName || '—'}</span>
                      {r.shiftNo && <div className="text-[10px] font-mono text-slate-400">{r.shiftNo}</div>}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-bold text-rose-700">{r.returnedByName || '—'}</span>
                      {(r.returnedInShiftNo || r.reason) && (
                        <div className="text-[10px] text-slate-500">
                          {[r.returnedInShiftNo, r.reason].filter(Boolean).join(' • ')}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-end font-black text-rose-700">{formatMoney(r.amount)}</td>
                    <td className="px-3 py-2.5 text-center no-print">
                      {canDelete && <button onClick={() => removeAddonRecord('sell_returns', r.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-slate-100 font-black">
              <tr>
                <td colSpan={7} className="px-3 py-3">{t('المجموع:', 'Total:')}</td>
                <td className="px-3 py-3 text-end text-rose-700">{formatMoney(sumRet)}</td>
                <td className="no-print" />
              </tr>
            </tfoot>
          </table>
        </div>

        {retModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{t('تسجيل مرتجع مبيعات', 'Record Sales Return')}</h3>
                <button onClick={() => setRetModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const inv = invoices.find((i) => i.id === retForm.invoiceId);
                  if (!inv) return;
                  await returnInvoice(inv, {
                    reason: retForm.reason,
                    amount: Number(retForm.amount || inv.returnedAmount || inv.total || 0),
                  });
                  setRetModal(false);
                  setRetForm({ invoiceId: '', amount: '', reason: '' });
                }}
                className="space-y-3"
              >
                <input
                  value={retInvSearch}
                  onChange={(e) => setRetInvSearch(e.target.value)}
                  placeholder={t('ابحث برقم الفاتورة (حتى من شيفت سابق)...', 'Search invoice # (across any shift)...')}
                  className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/40 text-xs font-bold outline-none focus:border-blue-500"
                />
                <select required value={retForm.invoiceId} onChange={(e) => {
                  const inv = invoices.find((x) => x.id === e.target.value);
                  setRetForm({ ...retForm, invoiceId: e.target.value, amount: inv ? String(inv.total) : '' });
                }} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="">{t('اختر الفاتورة الأصلية *', 'Select Original Invoice *')}</option>
                  {invoices
                    .filter((i) => {
                      if (i.status === 'returned' || i.status === 'quotation') return false;
                      const rq = retInvSearch.trim().toLowerCase();
                      if (rq) {
                        return (
                          canCrossShiftLookup &&
                          ((i.invoiceNumber || '').toLowerCase().includes(rq) ||
                            (i.customerName || '').toLowerCase().includes(rq))
                        );
                      }
                      if (isManagerView) return true;
                      const myUid = user?.uid;
                      return (myUid && i.cashierUid === myUid) || (user?.displayName && i.cashierName === user.displayName);
                    })
                    .map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.invoiceNumber} — {i.customerName || 'نقدي'} — {i.cashierName || '—'} {i.shiftNo ? `(${i.shiftNo})` : ''} ({formatMoney(i.total)})
                      </option>
                    ))}
                </select>
                <input type="number" required placeholder={t('مبلغ المرتجع *', 'Return Amount *')} value={retForm.amount} onChange={(e) => setRetForm({ ...retForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
                <input placeholder={t('سبب الإرجاع', 'Reason')} value={retForm.reason} onChange={(e) => setRetForm({ ...retForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setRetModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                  <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ المرتجع', 'Save Return')}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. /shipments — الشحن والتوصيل (Live Shipping Status Manager)
  // =========================================================================
  if (mode === 'shipments') {
    const shipStatuses = SHIPPING_STATUSES.map((s) => s.id);
    const shipInvoices = invoices.filter((i) => {
      if (!hasActiveShipment(i)) return false;
      const sStatus = getResolvedShippingStatus(i);
      const pStatus = Number(i.paidAmount || 0) >= Number(i.total || 0) ? 'مدفوع' : Number(i.paidAmount || 0) > 0 ? 'جزئي' : 'مستحق الدفع';
      if (branch !== 'all' && (i.branch || settings.branchName) !== branch) return false;
      if (shipStatusFilter !== 'all' && sStatus !== shipStatusFilter) return false;
      if (payStatusFilter !== 'all' && pStatus !== payStatusFilter) return false;
      if (dateFrom && (i.date || '') < dateFrom) return false;
      if (dateTo && (i.date || '') > dateTo) return false;
      return true;
    });

    return (
      <div className="space-y-4">
        {renderNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-600" />
            {t('الشحن والتوصيل', 'Shipments')}
          </h1>
          <ExcelToolbar
            fileName="الشحن-والتوصيل"
            sheetName="الشحن والتوصيل"
            headers={['تاريخ', 'الفاتورة رقم', 'اسم العميل', 'الفرع', 'حالة الشحن والتوصيل', 'حالة الدفع']}
            rows={shipInvoices.map((i) => [i.date, i.invoiceNumber, i.customerName || 'نقدي', i.branch || settings.branchName, getResolvedShippingStatus(i), i.status])}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-4 gap-3 no-print">
          <select value={shipStatusFilter} onChange={(e) => setShipStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="all">{t('حالة الشحن: الكل', 'Shipping: All')}</option>
            {shipStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={payStatusFilter} onChange={(e) => setPayStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="all">{t('حالة الدفع: الكل', 'Payment: All')}</option>
            <option value="مدفوع">مدفوع</option>
            <option value="جزئي">جزئي</option>
            <option value="مستحق الدفع">مستحق الدفع</option>
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة رقم.', 'Invoice #')}</th>
                <th className="px-3 py-3 text-start">{t('اسم العميل', 'Customer')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-start">{t('مندوب التوصيل', 'Delivery Person')}</th>
                <th className="px-3 py-3 text-center">{t('حالة الشحن والتوصيل', 'Shipping Status')}</th>
                <th className="px-3 py-3 text-center">{t('حالة الدفع', 'Payment Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shipInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-mono">{inv.date}</td>
                  <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                  <td className="px-3 py-2.5 font-extrabold">{inv.customerName || 'عميل نقدي'}</td>
                  <td className="px-3 py-2.5">{inv.branch || settings.branchName}</td>
                  <td className="px-3 py-2.5">{inv.deliveryPerson || '—'}</td>
                  <td className="px-3 py-2.5 text-center">
                    <select
                      value={getResolvedShippingStatus(inv) || 'تم الطلب'}
                      disabled={!canEdit}
                      onChange={async (e) => {
                        await updateInvoice({ ...inv, shippingStatus: e.target.value });
                        showToast(t('تم تحديث حالة الشحن', 'Shipping status updated'));
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold bg-blue-50 text-blue-800 cursor-pointer"
                    >
                      {shipStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${Number(inv.paidAmount || 0) >= Number(inv.total || 0) ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                      {Number(inv.paidAmount || 0) >= Number(inv.total || 0) ? t('مدفوع', 'Paid') : t('مستحق', 'Due')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. /discount — خصومات ترويجية
  // =========================================================================
  if (mode === 'discounts') {
    const discounts = addonData.discounts || [];
    return (
      <div className="space-y-4">
        {renderNav()}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Tag className="w-5 h-5 text-emerald-600" />
            {t('الخصم (خصومات ترويجية)', 'Promotional Discounts')}
          </h1>
          {canCreate && (
            <button onClick={() => setDiscModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Plus className="w-4 h-4" />{t('إضافة', 'Add')}
            </button>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-center w-8">
                  <input type="checkbox" checked={discounts.length > 0 && selectedDiscIds.length === discounts.length} onChange={() => setSelectedDiscIds(selectedDiscIds.length === discounts.length ? [] : discounts.map((d) => d.id))} />
                </th>
                <th className="px-3 py-3 text-start">{t('الإسم', 'Name')}</th>
                <th className="px-3 py-3 text-start">{t('يبدأ في', 'Starts At')}</th>
                <th className="px-3 py-3 text-start">{t('ينتهي عند', 'Ends At')}</th>
                <th className="px-3 py-3 text-center">{t('مبلغ الخصم', 'Discount')}</th>
                <th className="px-3 py-3 text-center">{t('أفضلية', 'Priority')}</th>
                <th className="px-3 py-3 text-start">{t('الاصناف / المجموعة', 'Scope')}</th>
                <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                <th className="px-3 py-3 text-center">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {discounts.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-400 font-bold">{t('لا توجد خصومات ترويجية مضافة', 'No discounts yet')}</td></tr>
              ) : (
                discounts.map((d) => (
                  <tr key={d.id} className={d.active === false ? 'opacity-50' : ''}>
                    <td className="px-3 py-2.5 text-center">
                      <input type="checkbox" checked={selectedDiscIds.includes(d.id)} onChange={() => setSelectedDiscIds((p) => p.includes(d.id) ? p.filter((x) => x !== d.id) : [...p, d.id])} />
                    </td>
                    <td className="px-3 py-2.5 font-extrabold text-slate-900">{d.name}</td>
                    <td className="px-3 py-2.5 font-mono">{d.startsAt || '—'}</td>
                    <td className="px-3 py-2.5 font-mono">{d.endsAt || '—'}</td>
                    <td className="px-3 py-2.5 text-center font-black text-emerald-700">
                      {d.discountType === 'نسبة مئوية' ? `${d.amount}%` : formatMoney(d.amount)}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold">{d.priority || 1}</td>
                    <td className="px-3 py-2.5 text-slate-600">{d.productName || d.category || 'كل الأصناف'}</td>
                    <td className="px-3 py-2.5">{d.branch}</td>
                    <td className="px-3 py-2.5 text-center">
                      {canDelete && <button onClick={() => removeAddonRecord('discounts', d.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200">
            <button
              disabled={selectedDiscIds.length === 0 || !canEdit}
              onClick={async () => {
                for (const id of selectedDiscIds) {
                  const d = discounts.find((x) => x.id === id);
                  if (d) await saveAddonRecord('discounts', { ...d, active: false });
                }
                setSelectedDiscIds([]);
                showToast(t('تم إلغاء تفعيل الخصومات المحددة', 'Selected discounts deactivated'));
              }}
              className="px-3 py-1.5 rounded-xl border border-amber-300 text-amber-700 bg-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
            >
              {t('الغاء تفعيل المحدد', 'Deactivate Selected')}
            </button>
          </div>
        </div>

        {discModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{t('إضافة خصم ترويجي', 'Add Promotional Discount')}</h3>
                <button onClick={() => setDiscModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveAddonRecord('discounts', { id: `dsc-${Date.now()}`, ...discForm, amount: Number(discForm.amount || 0) });
                  setDiscModal(false);
                  showToast(t('تم حفظ الخصم الترويجي', 'Discount saved'));
                }}
                className="space-y-3"
              >
                <input required placeholder={t('اسم الخصم *', 'Discount Name *')} value={discForm.name} onChange={(e) => setDiscForm({ ...discForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={discForm.discountType} onChange={(e) => setDiscForm({ ...discForm, discountType: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                    <option value="نسبة مئوية">نسبة مئوية (%)</option>
                    <option value="ثابت">مبلغ ثابت</option>
                  </select>
                  <input type="number" required placeholder={t('مبلغ الخصم *', 'Amount *')} value={discForm.amount} onChange={(e) => setDiscForm({ ...discForm, amount: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('يبدأ في:', 'Starts At:')}</label>
                    <input type="date" value={discForm.startsAt} onChange={(e) => setDiscForm({ ...discForm, startsAt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('ينتهي عند:', 'Ends At:')}</label>
                    <input type="date" value={discForm.endsAt} onChange={(e) => setDiscForm({ ...discForm, endsAt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={discForm.branch} onChange={(e) => setDiscForm({ ...discForm, branch: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                    {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                  <input placeholder={t('الصنف / المجموعة (اختياري)', 'Product / Category')} value={discForm.productName} onChange={(e) => setDiscForm({ ...discForm, productName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div className="flex gap-5 text-xs font-bold">
                  <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={discForm.applyCustomerGroups} onChange={(e) => setDiscForm({ ...discForm, applyCustomerGroups: e.target.checked })} className="accent-blue-600" />تطبيق على مجموعات العملاء</label>
                  <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={discForm.active} onChange={(e) => setDiscForm({ ...discForm, active: e.target.checked })} className="accent-emerald-600" />نشط</label>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setDiscModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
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
  // 5. /import-sales — استيراد بيانات المبيعات
  // =========================================================================
  if (mode === 'import-sales') {
    const batches = addonData.sales_import_batches || [];
    const handleDownloadTemplate = () => {
      const headers = ['الفاتورة رقم', 'اسم العميل', 'تاريخ البيع', 'اسم الصنف او الخدمة', 'الكمية', 'سعر الوحدة', 'الطلب الكلي'];
      const ws = XLSX.utils.aoa_to_sheet([headers, ['INV-IMP-01', 'عميل تجريبي', todayIso, 'صنف تجريبي', 2, 150, 300]]);
      ws['!cols'] = headers.map(() => ({ wch: 20 }));
      const wb = XLSX.utils.book_new();
      wb.Workbook = { Views: [{ RTL: true }] };
      XLSX.utils.book_append_sheet(wb, ws, 'استيراد المبيعات');
      XLSX.writeFile(wb, 'قالب-استيراد-المبيعات.xlsx');
    };

    const handleUploadSales = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImporting(true);
      try {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        let count = 0;
        for (const r of rows) {
          const total = Number(r['الطلب الكلي'] || Number(r['الكمية'] || 1) * Number(r['سعر الوحدة'] || 0));
          if (total <= 0) continue;
          await saveInvoice({
            invoiceNumber: String(r['الفاتورة رقم'] || `IMP-${Date.now().toString().slice(-5)}-${count}`),
            customerName: String(r['اسم العميل'] || 'عميل مستورد'),
            date: String(r['تاريخ البيع'] || todayIso).slice(0, 10),
            total,
            paidAmount: total,
            paymentMethod: 'نقدي',
            status: 'paid',
            branch: settings.branchName || 'الفرع الرئيسي',
            cashier: user?.name || 'admin',
            items: [{ name: String(r['اسم الصنف او الخدمة'] || 'صنف مستورد'), qty: Number(r['الكمية'] || 1), price: Number(r['سعر الوحدة'] || total) }],
          });
          count++;
        }
        await saveAddonRecord('sales_import_batches', {
          id: `batch-${Date.now()}`,
          batchNo: `BATCH-${String(Date.now()).slice(-4)}`,
          time: new Date().toLocaleString('ar-EG'),
          createdBy: user?.name || 'admin',
          count,
        });
        showToast(t(`تم استيراد ${count} فاتورة مبيعات بنجاح`, `Imported ${count} sales invoices`));
      } catch {
        showToast(t('تعذر قراءة الملف', 'Failed to import sales'), 'error');
      } finally {
        setImporting(false);
        e.target.value = '';
      }
    };

    return (
      <div className="space-y-4">
        {renderNav()}
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Upload className="w-5 h-5 text-blue-600" />
          {t('استيراد بيانات المبيعات', 'Import Sales')}
        </h1>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
          <div className="flex flex-wrap gap-3">
            <button onClick={handleDownloadTemplate} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">
              <Download className="w-4 h-4" />{t('تنزيل ملف القالب (.xlsx)', 'Download Template')}
            </button>
            {canCreate && (
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Upload className="w-4 h-4" />
                {importing ? t('جاري الاستيراد...', 'Importing...') : t('تحميل ومراجعة (.xlsx / .csv)', 'Upload & Import')}
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleUploadSales} className="hidden" />
              </label>
            )}
          </div>
          <button onClick={() => setShowInst((p) => !p)} className="text-xs font-black text-blue-700 flex items-center gap-1 cursor-pointer">
            <ChevronDown className={`w-4 h-4 ${showInst ? 'rotate-180' : ''}`} />
            {t('تعليمات (اضغط للعرض)', 'Instructions')}
          </button>
          {showInst && (
            <div className="bg-slate-50 p-4 rounded-xl text-xs text-slate-600 space-y-1">
              <div>1. حمّل ملف القالب الجاهز بصيغة إكسل.</div>
              <div>2. املأ بيانات الفاتورة (رقم الفاتورة، اسم العميل، التاريخ، اسم الصنف، الكمية، سعر الوحدة، الطلب الكلي).</div>
              <div>3. ارفع الملف ليتم إنشاء الفواتير تلقائياً في سجل المبيعات.</div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-black text-xs text-slate-700">{t('الواردات (سجل دفعات الاستيراد)', 'Import Batches History')}</div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-start">{t('دفعة استيراد', 'Batch')}</th>
                <th className="px-4 py-2.5 text-start">{t('وقت الاستيراد', 'Time')}</th>
                <th className="px-4 py-2.5 text-start">{t('انشأ من قبل', 'Created By')}</th>
                <th className="px-4 py-2.5 text-center">{t('الفواتير', 'Invoices')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-2.5 font-mono font-bold text-blue-700">{b.batchNo}</td>
                  <td className="px-4 py-2.5">{b.time}</td>
                  <td className="px-4 py-2.5">{b.createdBy}</td>
                  <td className="px-4 py-2.5 text-center font-black">{b.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. /reports/product-sell-report — تقرير المبيعات مفصل (ALL 5 Exact Tabs!)
  // =========================================================================
  const prodMap = {};
  products.forEach((p) => { prodMap[p.id] = p; });
  const detailedLines = [];
  invoices
    .filter((i) => (branch === 'all' || (i.branch || settings.branchName) === branch) && (!dateFrom || (i.date || '') >= dateFrom) && (!dateTo || (i.date || '') <= dateTo))
    .forEach((inv) => {
      (inv.items || []).forEach((it) => {
        const p = prodMap[it.productId] || {};
        const name = it.name || p.name || 'صنف';
        if (psrSearch.trim() && !name.toLowerCase().includes(psrSearch.trim().toLowerCase())) return;
        const qty = Number(it.qty || 1);
        const price = Number(it.price || p.salePrice || 0);
        detailedLines.push({
          name,
          sku: p.sku || '—',
          category: p.category || 'عام',
          brand: p.brand || 'بدون ماركة',
          currentStock: p.stock || 0,
          customer: inv.customerName || 'عميل نقدي',
          invoiceNo: inv.invoiceNumber || inv.id,
          date: inv.date || todayIso,
          qty,
          price,
          subtotal: qty * price,
          method: inv.paymentMethod || 'نقدي',
        });
      });
    });

  const groupByKey = (keyFn) => {
    const map = {};
    detailedLines.forEach((l) => {
      const k = keyFn(l);
      if (!map[k]) map[k] = { key: k, sku: l.sku, stock: l.currentStock, qty: 0, total: 0 };
      map[k].qty += l.qty;
      map[k].total += l.subtotal;
    });
    return Object.values(map);
  };

  return (
    <div className="space-y-4">
      {renderNav()}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-600" />
          {t('تقرير المبيعات مفصل', 'Product Sell Report')}
        </h1>
        <div className="flex items-center gap-2 no-print">
          <ExcelToolbar
            fileName="تقرير-المبيعات-مفصل"
            sheetName="المبيعات المفصل"
            headers={['صنف', 'SKU', 'اسم العميل', 'الفاتورة رقم', 'تاريخ', 'الكمية', 'سعر الوحدة', 'المجموع', 'طريقة الدفع']}
            rows={detailedLines.map((l) => [l.name, l.sku, l.customer, l.invoiceNo, l.date, l.qty, l.price, l.subtotal, l.method])}
          />
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"><Printer className="w-3.5 h-3.5 inline me-1" />{t('طباعة', 'Print')}</button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-4 gap-3 no-print">
        <input value={psrSearch} onChange={(e) => setPsrSearch(e.target.value)} placeholder={t('بحث عن صنف...', 'Search product...')} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        <select value={branch} onChange={(e) => setBranch(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
          <option value="all">{t('الفرع: الكل', 'Branch: All')}</option>
          {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
      </div>

      {/* 5 Exact Cash Cloud Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap gap-1 no-print">
        {[
          { id: 'detailed', label: 'مفصلة' },
          { id: 'with_purchase', label: 'مفصل (مع الشراء)' },
          { id: 'grouped', label: 'تقرير مجمع' },
          { id: 'by_category', label: 'فرز حسب المجموعة' },
          { id: 'by_brand', label: 'حسب الماركة' },
        ].map((tb) => (
          <button
            key={tb.id}
            onClick={() => setPsrTab(tb.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
              psrTab === tb.id ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        {psrTab === 'detailed' || psrTab === 'with_purchase' ? (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">{t('صنف', 'Product')}</th>
                <th className="px-3 py-3 text-start">SKU</th>
                <th className="px-3 py-3 text-start">{t('اسم العميل', 'Customer')}</th>
                <th className="px-3 py-3 text-start">{t('الفاتورة رقم.', 'Invoice #')}</th>
                <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                <th className="px-3 py-3 text-center">{t('الكمية', 'Qty')}</th>
                <th className="px-3 py-3 text-end">{t('سعر الوحدة', 'Unit Price')}</th>
                <th className="px-3 py-3 text-end">{t('المجموع', 'Subtotal')}</th>
                <th className="px-3 py-3 text-center">{t('طريقة الدفع', 'Method')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {detailedLines.map((l, i) => (
                <tr key={i} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-extrabold">{l.name}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-500">{l.sku}</td>
                  <td className="px-3 py-2.5">{l.customer}</td>
                  <td className="px-3 py-2.5 font-mono text-blue-600">{l.invoiceNo}</td>
                  <td className="px-3 py-2.5 font-mono">{l.date}</td>
                  <td className="px-3 py-2.5 text-center font-black">{l.qty}</td>
                  <td className="px-3 py-2.5 text-end">{formatMoney(l.price)}</td>
                  <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(l.subtotal)}</td>
                  <td className="px-3 py-2.5 text-center">{l.method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-start">
                  {psrTab === 'grouped' ? t('صنف', 'Product') : psrTab === 'by_category' ? t('اسم المجموعة', 'Category') : t('الماركة', 'Brand')}
                </th>
                <th className="px-4 py-3 text-center">{t('المخزون الحالي', 'Current Stock')}</th>
                <th className="px-4 py-3 text-center">{t('مجموع الوحدات المباعة', 'Total Units Sold')}</th>
                <th className="px-4 py-3 text-end">{t('المجموع', 'Total')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groupByKey((l) => (psrTab === 'grouped' ? l.name : psrTab === 'by_category' ? l.category : l.brand)).map((r, i) => (
                <tr key={i}>
                  <td className="px-4 py-2.5 font-extrabold">{r.key}</td>
                  <td className="px-4 py-2.5 text-center font-bold">{r.stock}</td>
                  <td className="px-4 py-2.5 text-center font-black text-blue-700">{r.qty}</td>
                  <td className="px-4 py-2.5 text-end font-black text-emerald-700">{formatMoney(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
