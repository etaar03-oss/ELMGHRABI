import React, { useState, useMemo } from 'react';
import {
  Building2,
  Printer,
  Plus,
  Edit3,
  Settings,
  Power,
  Trash2,
  X,
  ChevronDown,
  ChevronRight,
  Lock,
  CheckCircle2,
  Search,
  Info,
  Users,
  Package,
  ArrowRightLeft,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { printThermalHtml } from '../components/InvoiceReceiptModal';
import { buildAccountingSnapshot } from '../utils/accountingEngine';

const DEFAULT_PAYMENT_OPTS = [
  { key: 'cash', label: 'نقدا', enabled: true, accountId: 'acc-cash-main' },
  { key: 'card', label: 'بطاقة', enabled: true, accountId: 'acc-bank-main' },
  { key: 'cheque', label: 'شيك بنكي', enabled: true, accountId: 'acc-cheques-main' },
  { key: 'bank_transfer', label: 'تحويل بنكي', enabled: true, accountId: 'acc-bank-main' },
  { key: 'other', label: 'دفع مخصص', enabled: false, accountId: '' },
];

export function BranchesAndPrintersPage({ mode, onSelectTab }) {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    saveProduct,
    updateStaffAccount,
    staffMembers,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    canResetTools,
    hasPermission,
    resetBranchData,
    verifyResetPassword,
    invoices,
    purchases,
    expenses,
    products,
    contacts,
    checks,
    formatMoney,
    showToast,
    t,
  } = useApp();

  // Check Super Admin Plan + Per-Account Individual Module Permissions & Custom Branch Quota
  const activePlanObj = plans.find((p) => p.id === settings.subscription?.planId);
  const effectiveAllowedModules =
    settings.subscription?.allowedModules ?? activePlanObj?.allowedModules;
  const maxBranches = Number(settings.subscription?.maxBranches ?? activePlanObj?.maxBranches ?? 1);
  const isModuleAllowed = (modId) => {
    if (isSuperAdmin) return true;
    const trialInfo = settings.subscription?.moduleTrials?.[modId];
    if (trialInfo?.expiresAt && new Date(trialInfo.expiresAt).getTime() > Date.now()) return true;
    if (!effectiveAllowedModules) return false;
    return effectiveAllowedModules.includes(modId);
  };

  const branchesAllowed = isModuleAllowed('multi_branches');
  const printersAllowed = isModuleAllowed('multi_printers');

  const canCreateBranch = isSuperAdmin || hasPermission('branches.create') || hasPermission('settings.access');
  const canEditBranch = isSuperAdmin || hasPermission('branches.update') || hasPermission('settings.access');
  const canCreatePrinter = isSuperAdmin || hasPermission('printers.create') || hasPermission('settings.access');
  const canEditPrinter = isSuperAdmin || hasPermission('printers.update') || hasPermission('settings.access');
  const canDeletePrinter = isSuperAdmin || hasPermission('printers.delete') || hasPermission('settings.access');

  const snapshot = useMemo(
    () => buildAccountingSnapshot({ addonData, invoices, purchases, expenses, products, contacts, checks, settings }),
    [addonData, invoices, purchases, expenses, products, contacts, checks, settings]
  );
  const { accounts } = snapshot;

  const savedPrinters = addonData.printers || [];
  const savedBranches = useMemo(() => {
    const list = addonData.branches || [];
    if (list.length > 0) return list;
    return [
      {
        id: 'BL0001',
        locationId: 'BL0001',
        name: settings.branchName || 'الفرع الرئيسي',
        landmark: settings.address || 'المقر الرئيسي',
        city: 'الحي الرئيسي',
        zipCode: '11511',
        state: 'القاهرة',
        country: settings.country || 'مصر',
        mobile: settings.phone || '',
        email: settings.email || '',
        priceGroup: 'سعر البيع الافتراضي',
        invoiceSchemePos: 'الافتراضي',
        invoiceSchemeSale: 'الافتراضي',
        invoiceLayoutPos: 'Slim Thermal 80mm',
        invoiceLayoutSale: 'Classic A4',
        autoPrint: 'لا',
        printerType: 'الطباعة القائمة على المتصفح',
        printerId: '',
        paymentOptions: DEFAULT_PAYMENT_OPTS,
        active: true,
        isPrimary: true,
      },
    ];
  }, [addonData.branches, settings]);

  // =========================================================================
  // BRANCHES STATES & DISTRIBUTION
  // =========================================================================
  const priceGroups = addonData.price_groups || [];
  const invoiceSchemes = addonData.invoice_schemes || [];
  const invoiceLayouts = addonData.invoice_layouts || [];
  const branchStaffMap = useMemo(() => {
    const m = {};
    (addonData.branch_staff_map || []).forEach((r) => {
      if (r.staffId) m[r.staffId] = r.branchName;
    });
    return m;
  }, [addonData.branch_staff_map]);

  const [bTab, setBTab] = useState('list'); // 'list' | 'distribution'
  const [bSearch, setBSearch] = useState('');
  const [distSearch, setDistSearch] = useState('');
  const [bModal, setBModal] = useState(false);
  const [bLimitModal, setBLimitModal] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState(null);
  const [bExtraOpen, setBExtraOpen] = useState(false);
  const [bPayOpen, setBPayOpen] = useState(false);
  const [branchSettingsObj, setBranchSettingsObj] = useState(null);
  const isManagerResetAllowed = Boolean(canResetTools);
  const [resetBranchTarget, setResetBranchTarget] = useState(null);
  const [branchResetOpts, setBranchResetOpts] = useState({
    wipeInvoices: true,
    wipePurchases: true,
    wipeExpenses: true,
    wipeShifts: true,
    wipeReturnsAndLogs: true,
    wipeInstallments: true,
    stockAction: 'restore',
  });
  const [branchResetting, setBranchResetting] = useState(false);
  const [branchResetPwd, setBranchResetPwd] = useState('');
  const [branchResetErr, setBranchResetErr] = useState('');

  const EMPTY_BRANCH = {
    name: '',
    city: '',
    zipCode: '',
    state: 'القاهرة',
    country: settings.country || 'مصر',
    locationId: '',
    landmark: '',
    mobile: '',
    altMobile: '',
    email: '',
    website: '',
    invoiceSchemePos: 'الافتراضي',
    invoiceSchemeSale: 'الافتراضي',
    invoiceLayoutPos: 'Slim Thermal 80mm',
    invoiceLayoutSale: 'Classic A4',
    priceGroup: 'سعر البيع الافتراضي',
    customField1: '',
    customField2: '',
    paymentOptions: DEFAULT_PAYMENT_OPTS,
    active: true,
  };
  const [bForm, setBForm] = useState(EMPTY_BRANCH);

  // =========================================================================
  // PRINTERS STATES
  // =========================================================================
  const [pView, setPView] = useState('list'); // 'list' | 'form'
  const [editingPrinterId, setEditingPrinterId] = useState(null);
  const EMPTY_PRINTER = {
    name: '',
    connectionType: 'Network',
    capabilityProfile: 'Default',
    charPerLine: 42,
    ipAddress: '192.168.1.100',
    port: '9100',
    path: 'LPT1',
    paperWidth: '80mm',
    roleLabel: 'كاشير رئيسي',
    isDefault: false,
  };
  const [pForm, setPForm] = useState(EMPTY_PRINTER);

  // Locked module screen helper
  const renderLockedNotice = (title, desc) => (
    <div className="bg-white rounded-3xl border border-amber-200 p-8 max-w-xl mx-auto text-center space-y-4 shadow-xs my-8">
      <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
        <Lock className="w-7 h-7" />
      </div>
      <h2 className="text-lg font-black text-slate-900">{title}</h2>
      <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
      <div className="flex items-center justify-center gap-2 pt-2">
        <button
          onClick={() => onSelectTab?.('subscription')}
          className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
        >
          {t('ترقية الباقة / تفعيل الميزة', 'Upgrade Plan')}
        </button>
      </div>
    </div>
  );

  // =========================================================================
  // SECTION 1: /business-location — فروع (مخازن)
  // =========================================================================
  if (mode === 'branches') {
    if (!branchesAllowed) {
      return renderLockedNotice(
        t('ميزة الفروع والمخازن المتعددة غير مفعلة في باقتك الحالية', 'Multi-Branches Module Not Enabled'),
        t(
          'يمكن لمدير المنصة تفعيل ميزة الفروع المتعددة لهذه الباقة أو لحسابك بشكل فردي من لوحة المدير العام.',
          'The Super Admin can enable Multi-Branches for your plan or individual account.'
        )
      );
    }

    // Sub-view: Branch Invoice & Printer Settings (/business-location/<id>/settings)
    if (branchSettingsObj) {
      const settingsPaymentOpts =
        Array.isArray(branchSettingsObj.paymentOptions) && branchSettingsObj.paymentOptions.length > 0
          ? branchSettingsObj.paymentOptions
          : DEFAULT_PAYMENT_OPTS;

      return (
        <div className="space-y-4 max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBranchSettingsObj(null)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold cursor-pointer hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
                {t('العودة للفروع', 'Back to Branches')}
              </button>
              <h1 className="text-xl font-black text-slate-900">
                {t('إعدادات موقع الشركة', 'Branch Settings')} — {branchSettingsObj.name}
              </h1>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-mono text-xs font-black">
              {branchSettingsObj.locationId || branchSettingsObj.id}
            </span>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!(addonData.branches || []).length) {
                for (const b of savedBranches) {
                  if (b.id !== branchSettingsObj.id) await saveAddonRecord('branches', b);
                }
              }
              await saveAddonRecord('branches', {
                ...branchSettingsObj,
                paymentOptions: settingsPaymentOpts,
              });
              setBranchSettingsObj(null);
              showToast(t('تم تحديث إعدادات الفواتير والطابعة للفرع بنجاح', 'Branch invoice & printer settings updated'));
            }}
            className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5 shadow-xs text-xs"
          >
            <div className="border-b border-slate-100 pb-2.5">
              <div className="font-black text-sm text-slate-900">{t('إعدادات الفاتورة والطابعة والأسعار للفرع', 'Branch Invoice, Price Group & Printer Settings')}</div>
              <p className="text-slate-500 mt-0.5">{t('جميع الإعدادات المتعلقة بالفواتير وطابعة الإيصالات ومجموعة الأسعار وخيارات الدفع لهذا الفرع', 'All invoice, printer, price group & payment settings for this branch')}</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('الطباعة التلقائية للفاتورة بعد الانتهاء:', 'Auto-print invoice after finalizing:')}</label>
                <select
                  value={branchSettingsObj.autoPrint || 'لا'}
                  onChange={(e) => setBranchSettingsObj({ ...branchSettingsObj, autoPrint: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="لا">لا</option>
                  <option value="نعم">نعم</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('نوع طابعة الفواتير:*', 'Receipt Printer Type:*')}</label>
                <select
                  value={branchSettingsObj.printerType || 'الطباعة القائمة على المتصفح'}
                  onChange={(e) => setBranchSettingsObj({ ...branchSettingsObj, printerType: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="الطباعة القائمة على المتصفح">الطباعة القائمة على المتصفح</option>
                  <option value="استخدام طابعة الإيصالات المكونة">استخدام طابعة الإيصالات المكونة</option>
                </select>
              </div>

              {branchSettingsObj.printerType === 'استخدام طابعة الإيصالات المكونة' && (
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">{t('طابعات الايصالات:*', 'Receipt Printer:*')}</label>
                    {savedPrinters.length === 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setBranchSettingsObj(null);
                          onSelectTab?.('printers');
                        }}
                        className="text-blue-600 font-bold underline cursor-pointer"
                      >
                        + {t('إضافة طابعة إيصالات', 'Add Receipt Printer')}
                      </button>
                    )}
                  </div>
                  <select
                    value={branchSettingsObj.printerId || ''}
                    onChange={(e) => setBranchSettingsObj({ ...branchSettingsObj, printerId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                  >
                    <option value="">{t('يرجى الاختيار', 'Please select')}</option>
                    {savedPrinters.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.name} ({pr.connectionType} — {pr.paperWidth || '80mm'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('نظام ترقيم الفواتير لـ POS:', 'Invoice Scheme for POS:')}</label>
                <select
                  value={branchSettingsObj.invoiceSchemePos || 'الافتراضي'}
                  onChange={(e) => setBranchSettingsObj({ ...branchSettingsObj, invoiceSchemePos: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="الافتراضي">الافتراضي</option>
                  {invoiceSchemes.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('نظام ترقيم الفواتير للمبيعات:', 'Invoice Scheme for Sale:')}</label>
                <select
                  value={branchSettingsObj.invoiceSchemeSale || 'الافتراضي'}
                  onChange={(e) => setBranchSettingsObj({ ...branchSettingsObj, invoiceSchemeSale: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="الافتراضي">الافتراضي</option>
                  {invoiceSchemes.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('تصميم الفاتورة لنقاط البيع (POS):*', 'POS Invoice Layout:*')}</label>
                <select
                  value={branchSettingsObj.invoiceLayoutPos || 'Slim Thermal 80mm'}
                  onChange={(e) => setBranchSettingsObj({ ...branchSettingsObj, invoiceLayoutPos: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="Slim Thermal 80mm">Slim Thermal 80mm (افتراضي)</option>
                  <option value="شكل المغربي الحالي (الافتراضي)">شكل المغربي الحالي (الافتراضي)</option>
                  <option value="Thermal 58mm">Thermal 58mm</option>
                  <option value="Classic A4">Classic A4</option>
                  {invoiceLayouts.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('تصميم الفاتورة للمبيعات:*', 'Sale Invoice Layout:*')}</label>
                <select
                  value={branchSettingsObj.invoiceLayoutSale || 'Classic A4'}
                  onChange={(e) => setBranchSettingsObj({ ...branchSettingsObj, invoiceLayoutSale: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="Classic A4">Classic A4 (افتراضي)</option>
                  <option value="شكل المغربي الحالي (الافتراضي)">شكل المغربي الحالي (الافتراضي)</option>
                  <option value="Slim Thermal 80mm">Slim Thermal 80mm</option>
                  <option value="ZATCA QR Layout">ZATCA QR Layout</option>
                  {invoiceLayouts.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">{t('مجموعة أسعار البيع الافتراضية للفرع:', 'Default Selling Price Group:')}</label>
                <select
                  value={branchSettingsObj.priceGroup || 'سعر البيع الافتراضي'}
                  onChange={(e) => setBranchSettingsObj({ ...branchSettingsObj, priceGroup: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="سعر البيع الافتراضي">سعر البيع الافتراضي</option>
                  {priceGroups.map((pg) => <option key={pg.id} value={pg.name}>{pg.name}</option>)}
                </select>
              </div>
            </div>

            {/* Payment Options & Linked Accounting Accounts */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="font-black text-slate-800">{t('خيارات الدفع والحسابات الافتراضية للفرع', 'Branch Payment Options & Default Accounts')}</div>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-start">{t('طريقة الدفع', 'Payment Method')}</th>
                      <th className="px-3 py-2 text-center">{t('تمكين', 'Enable')}</th>
                      <th className="px-3 py-2 text-start">{t('الحساب الافتراضي', 'Default Account')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {settingsPaymentOpts.map((opt, idx) => (
                      <tr key={opt.key}>
                        <td className="px-3 py-2 font-bold text-slate-800">{opt.label}</td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={opt.enabled !== false}
                            onChange={(e) => {
                              const next = settingsPaymentOpts.map((item, i) =>
                                i === idx ? { ...item, enabled: e.target.checked } : item
                              );
                              setBranchSettingsObj({ ...branchSettingsObj, paymentOptions: next });
                            }}
                            className="w-4 h-4 accent-emerald-600"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <select
                            value={opt.accountId || ''}
                            onChange={(e) => {
                              const next = settingsPaymentOpts.map((item, i) =>
                                i === idx ? { ...item, accountId: e.target.value } : item
                              );
                              setBranchSettingsObj({ ...branchSettingsObj, paymentOptions: next });
                            }}
                            className="w-full px-2 py-1 rounded-lg border border-slate-200 font-bold"
                          >
                            <option value="">{t('غير ذلك', 'None')}</option>
                            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setBranchSettingsObj(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">
                {t('إلغاء', 'Cancel')}
              </button>
              <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                {t('تحديث', 'Update')}
              </button>
            </div>
          </form>
        </div>
      );
    }

    const filteredBranches = savedBranches.filter((b) => {
      if (!bSearch.trim()) return true;
      const q = bSearch.trim().toLowerCase();
      return (
        String(b.name || '').toLowerCase().includes(q) ||
        String(b.locationId || b.id || '').toLowerCase().includes(q) ||
        String(b.state || b.city || '').toLowerCase().includes(q)
      );
    });

    const handleOpenAddBranch = () => {
      if (!branchesAllowed) {
        setBLimitModal(true);
        return;
      }
      if (!isSuperAdmin && maxBranches > 0 && savedBranches.length >= maxBranches) {
        setBLimitModal(true);
        return;
      }
      setEditingBranchId(null);
      setBForm({
        ...EMPTY_BRANCH,
        locationId: `BL${String(savedBranches.length + 1).padStart(4, '0')}`,
      });
      setBExtraOpen(false);
      setBPayOpen(false);
      setBModal(true);
    };

    const handleSaveBranch = async (e) => {
      e.preventDefault();
      if (!bForm.name.trim()) return;
      if (!(addonData.branches || []).length) {
        for (const b of savedBranches) await saveAddonRecord('branches', b);
      }
      const id = editingBranchId || bForm.locationId || `BL${String(Date.now()).slice(-4)}`;
      await saveAddonRecord('branches', {
        ...bForm,
        id,
        locationId: bForm.locationId || id,
        name: bForm.name.trim(),
      });
      setBModal(false);
      setEditingBranchId(null);
      showToast(editingBranchId ? t('تم تحديث بيانات الفرع بنجاح', 'Branch updated') : t('تم إضافة الفرع الجديد بنجاح', 'Branch added'));
    };

    const handleAssignStaffBranch = async (st, branchName) => {
      await saveAddonRecord('branch_staff_map', {
        id: `bsmap-${st.id}`,
        staffId: st.id,
        staffName: st.name || st.email,
        branchName,
      });
      if (updateStaffAccount) {
        await updateStaffAccount(st.id, {
          branch: branchName,
          accessAllBranches: false,
          allowedBranches: [branchName],
        }).catch(() => {});
      }
      showToast(t(`تم تعيين الموظف "${st.name || st.email}" على فرع "${branchName}"`, 'Staff assigned to branch'));
    };

    const usedCount = savedBranches.length;
    const quotaPct = isSuperAdmin ? 100 : Math.min(100, Math.round((usedCount / Math.max(1, maxBranches)) * 100));

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-600" />
              {t('فروع (مخازن) وتوزيعها', 'Business Locations & Distribution')}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
              <span className="text-slate-500">
                {t('الفروع المستخدمة:', 'Branches Used:')}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full font-black ${!isSuperAdmin && maxBranches > 0 && usedCount >= maxBranches ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                {usedCount} / {isSuperAdmin || maxBranches === 0 ? 'غير محدود' : `${maxBranches} فروع مسموحة لباقتك`}
              </span>
              {!isSuperAdmin && maxBranches > 0 && (
                <div className="w-24 h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div className={`h-full rounded-full ${usedCount >= maxBranches ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${quotaPct}%` }} />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {/* View Tabs: القائمة | توزيع الفروع */}
            <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-2xs text-xs font-extrabold">
              <button
                type="button"
                onClick={() => setBTab('list')}
                className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition ${bTab === 'list' ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                {t('قائمة الفروع', 'Branches List')} ({savedBranches.length})
              </button>
              <button
                type="button"
                onClick={() => setBTab('distribution')}
                className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition ${bTab === 'distribution' ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                {t('توزيع الفروع (الموظفين / الأصناف / الطابعات)', 'Branch Distribution')}
              </button>
            </div>

            {canCreateBranch && (
              <button onClick={handleOpenAddBranch} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer shadow-sm">
                <Plus className="w-4 h-4" />
                {t('إضافة فرع', 'Add Branch')}
              </button>
            )}
          </div>
        </div>

        {/* SUB-TAB 1: EXACT 12-COLUMN CASH CLOUD BRANCHES TABLE */}
        {bTab === 'list' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 no-print">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                <input value={bSearch} onChange={(e) => setBSearch(e.target.value)} placeholder={t('بحث باسم الفرع...', 'Search branch...')} className="ps-8 pe-3 py-2 rounded-xl border border-slate-200 bg-white text-xs w-56 outline-none" />
              </div>
              <ExcelToolbar
                compact
                fileName="الفروع-والمخازن"
                sheetName="الفروع"
                headers={['معرف الموقع', 'الإسم', 'العنوان', 'الحي', 'الرمز البريدي', 'المدينة', 'الدولة', 'مجموعة السعر', 'تصميم الفاتورة', 'تنسيق POS', 'تخطيط البيع']}
                rows={filteredBranches.map((b) => [b.locationId || b.id, b.name, b.landmark || '', b.city || '', b.zipCode || '', b.state || '', b.country || '', b.priceGroup || '', b.invoiceSchemePos || '', b.invoiceLayoutPos || '', b.invoiceLayoutSale || ''])}
                templateHeaders={['الإسم', 'الحي', 'الرمز البريدي', 'المدينة', 'الدولة', 'العنوان']}
                templateSampleRow={['فرع المعادي', 'المعادي', '11431', 'القاهرة', 'مصر', 'شارع 9']}
                onImportRows={async (parsed) => {
                  let count = 0;
                  for (const row of parsed) {
                    if (!isSuperAdmin && maxBranches > 0 && savedBranches.length + count >= maxBranches) break;
                    const nm = String(row['الإسم'] || row['الاسم'] || row._cols?.[0] || '').trim();
                    if (!nm) continue;
                    const code = `BL${String(savedBranches.length + count + 1).padStart(4, '0')}`;
                    await saveAddonRecord('branches', {
                      ...EMPTY_BRANCH,
                      id: code,
                      locationId: code,
                      name: nm,
                      city: String(row['الحي'] || row._cols?.[1] || 'الحي'),
                      zipCode: String(row['الرمز البريدي'] || row._cols?.[2] || '11511'),
                      state: String(row['المدينة'] || row._cols?.[3] || 'القاهرة'),
                      country: String(row['الدولة'] || row._cols?.[4] || 'مصر'),
                      landmark: String(row['العنوان'] || row._cols?.[5] || ''),
                    });
                    count++;
                  }
                  return count;
                }}
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                    <th className="px-3 py-3 text-start">{t('الإسم', 'Name')}</th>
                    <th className="px-3 py-3 text-center">{t('معرف الموقع', 'Location ID')}</th>
                    <th className="px-3 py-3 text-start">{t('العنوان', 'Landmark')}</th>
                    <th className="px-3 py-3 text-start">{t('الحي', 'City')}</th>
                    <th className="px-3 py-3 text-center">{t('الرمز البريدي', 'Zip')}</th>
                    <th className="px-3 py-3 text-start">{t('المدينة', 'State')}</th>
                    <th className="px-3 py-3 text-start">{t('الدولة', 'Country')}</th>
                    <th className="px-3 py-3 text-start">{t('مجموعة السعر', 'Price Group')}</th>
                    <th className="px-3 py-3 text-start">{t('تصميم الفاتورة', 'Invoice Scheme')}</th>
                    <th className="px-3 py-3 text-start">{t('تنسيق POS', 'POS Layout')}</th>
                    <th className="px-3 py-3 text-start">{t('تخطيط البيع', 'Sale Layout')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBranches.map((b) => (
                    <tr key={b.id} className={`hover:bg-slate-50/70 ${b.active === false ? 'opacity-50' : ''}`}>
                      <td className="px-3 py-2.5 text-center no-print">
                        <div className="inline-flex items-center gap-1">
                          {canEditBranch && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBranchId(b.id);
                                  setBForm({ ...EMPTY_BRANCH, ...b });
                                  setBModal(true);
                                }}
                                className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />{t('تعديل', 'Edit')}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setBranchSettingsObj({
                                    ...EMPTY_BRANCH,
                                    ...b,
                                    paymentOptions:
                                      Array.isArray(b.paymentOptions) && b.paymentOptions.length > 0
                                        ? b.paymentOptions
                                        : DEFAULT_PAYMENT_OPTS,
                                  });
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Settings className="w-3 h-3" />{t('إعدادات', 'Settings')}
                              </button>
                              {!b.isPrimary && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await saveAddonRecord('branches', { ...b, active: b.active === false });
                                    showToast(b.active === false ? t('تم تنشيط الفرع', 'Branch activated') : t('تم إلغاء تنشيط الفرع', 'Branch deactivated'));
                                  }}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                    b.active === false ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                  }`}
                                >
                                  <Power className="w-3 h-3" />
                                  {b.active === false ? t('تنشيط', 'Activate') : t('إلغاء تنشيط', 'Deactivate')}
                                </button>
                              )}
                            </>
                          )}
                          {isManagerResetAllowed && (
                            <button
                              type="button"
                              onClick={() => setResetBranchTarget(b)}
                              className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title={t('تصفير بيانات هذا الفرع وحذف العمليات التجريبية', 'Reset Branch Demo Data')}
                            >
                              <RotateCcw className="w-3 h-3" />{t('تصفير', 'Reset')}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-extrabold text-slate-900">{b.name}</td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold text-blue-600">{b.locationId || b.id}</td>
                      <td className="px-3 py-2.5 text-slate-600">{b.landmark || '—'}</td>
                      <td className="px-3 py-2.5 text-slate-600">{b.city || '—'}</td>
                      <td className="px-3 py-2.5 text-center font-mono text-slate-500">{b.zipCode || '—'}</td>
                      <td className="px-3 py-2.5 text-slate-600">{b.state || '—'}</td>
                      <td className="px-3 py-2.5 text-slate-600">{b.country || '—'}</td>
                      <td className="px-3 py-2.5 text-slate-600">{b.priceGroup || 'سعر البيع الافتراضي'}</td>
                      <td className="px-3 py-2.5 text-slate-700 font-bold">{b.invoiceSchemePos || 'الافتراضي'}</td>
                      <td className="px-3 py-2.5 font-bold text-emerald-700">{b.invoiceLayoutPos || 'الافتراضي'}</td>
                      <td className="px-3 py-2.5 font-bold text-blue-700">{b.invoiceLayoutSale || 'الافتراضي'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: BRANCH DISTRIBUTION (الموظفين / الأصناف / الطابعات ومجموعات الأسعار) */}
        {bTab === 'distribution' && (
          <div className="space-y-5 text-xs">
            {/* Branch Summary Distribution Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedBranches.map((br) => {
                const brProducts = products.filter((p) => (p.warehouse || settings.branchName) === br.name);
                const brStockQty = brProducts.reduce((s, p) => s + Number(p.stock || 0), 0);
                const brStaff = (staffMembers || []).filter(
                  (st) => (branchStaffMap[st.id] || st.branch || savedBranches[0]?.name) === br.name
                );
                const assignedPrinter = savedPrinters.find((pr) => pr.id === br.printerId);
                return (
                  <div key={br.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div>
                        <span className="font-mono text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                          {br.locationId || br.id}
                        </span>
                        <h3 className="font-black text-sm text-slate-900 mt-1">{br.name}</h3>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${br.active === false ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {br.active === false ? 'معطل' : 'نشط'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-slate-50 p-2.5 text-center">
                        <div className="font-black text-base text-slate-900">{brProducts.length}</div>
                        <div className="text-[10px] text-slate-500">أصناف ({brStockQty} قطعة)</div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2.5 text-center">
                        <div className="font-black text-base text-blue-700">{brStaff.length}</div>
                        <div className="text-[10px] text-slate-500">موظفين مخصصين</div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">مجموعة السعر للفرع:</label>
                        <select
                          value={br.priceGroup || 'سعر البيع الافتراضي'}
                          onChange={async (e) => {
                            await saveAddonRecord('branches', { ...br, priceGroup: e.target.value });
                            showToast(`تم تحديث مجموعة السعر لفرع ${br.name}`);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-bold"
                        >
                          <option value="سعر البيع الافتراضي">سعر البيع الافتراضي</option>
                          {priceGroups.map((pg) => <option key={pg.id} value={pg.name}>{pg.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">طابعة الإيصالات المخصصة:</label>
                        <select
                          value={br.printerId || ''}
                          onChange={async (e) => {
                            await saveAddonRecord('branches', {
                              ...br,
                              printerId: e.target.value,
                              printerType: e.target.value ? 'استخدام طابعة الإيصالات المكونة' : 'الطباعة القائمة على المتصفح',
                            });
                            showToast(`تم ربط الطابعة بفرع ${br.name}`);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-bold"
                        >
                          <option value="">طباعة المتصفح الافتراضية</option>
                          {savedPrinters.map((pr) => <option key={pr.id} value={pr.id}>{pr.name} ({pr.paperWidth || '80mm'})</option>)}
                        </select>
                        {assignedPrinter && (
                          <div className="text-[10px] text-emerald-700 font-bold mt-0.5">✓ الطابعة: {assignedPrinter.name}</div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Staff-to-Branch Assignment Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-black text-sm text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  {t('توزيع الموظفين والحسابات على الفروع', 'Assign Staff to Branches')}
                </h2>
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 text-start">الموظف</th>
                      <th className="px-3 py-2.5 text-start">الصلاحية / الدور</th>
                      <th className="px-3 py-2.5 text-start">الفرع المخصص للعمل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(staffMembers || []).length === 0 ? (
                      <tr><td colSpan={3} className="p-6 text-center text-slate-400 font-bold">لا يوجد موظفون مضافون بعد — أضف الموظفين من قسم المستخدمين لتوزيعهم على الفروع</td></tr>
                    ) : (
                      (staffMembers || []).map((st) => {
                        const currBr = branchStaffMap[st.id] || st.branch || savedBranches[0]?.name || '';
                        return (
                          <tr key={st.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5 font-extrabold text-slate-900">{st.name || st.email}</td>
                            <td className="px-3 py-2.5 font-bold text-slate-500">{st.role || 'كاشير / موظف'}</td>
                            <td className="px-3 py-2.5">
                              <select
                                value={currBr}
                                onChange={(e) => handleAssignStaffBranch(st, e.target.value)}
                                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold text-blue-700"
                              >
                                {savedBranches.map((br) => (
                                  <option key={br.id} value={br.name}>{br.name} ({br.locationId || br.id})</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Product Stock Distribution Across Branches */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-black text-sm text-slate-900 flex items-center gap-2">
                    <Package className="w-4 h-4 text-emerald-600" />
                    {t('توزيع الأصناف والمخزون على الفروع', 'Distribute Products Across Branches')}
                  </h2>
                  <p className="text-[11px] text-slate-400">حدّد الفرع / المخزن الأساسي لكل صنف أو انقل كميات محددة بين الفروع.</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    value={distSearch}
                    onChange={(e) => setDistSearch(e.target.value)}
                    placeholder="بحث باسم الصنف أو SKU..."
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                  {onSelectTab && (
                    <button
                      type="button"
                      onClick={() => onSelectTab('stock-transfers')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      نقل مخزني بين الفروع
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-80 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="px-3 py-2.5 text-start">الصنف</th>
                      <th className="px-3 py-2.5 text-center">SKU</th>
                      <th className="px-3 py-2.5 text-center">الرصيد الحالي</th>
                      <th className="px-3 py-2.5 text-start">الفرع / المخزن الموزع عليه</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products
                      .filter((p) => !distSearch.trim() || p.name.toLowerCase().includes(distSearch.toLowerCase()) || String(p.sku || '').toLowerCase().includes(distSearch.toLowerCase()))
                      .slice(0, 40)
                      .map((prod) => (
                        <tr key={prod.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-extrabold text-slate-900">{prod.name}</td>
                          <td className="px-3 py-2 text-center font-mono text-slate-500">{prod.sku || '—'}</td>
                          <td className="px-3 py-2 text-center font-black text-emerald-700">{prod.stock}</td>
                          <td className="px-3 py-2">
                            <select
                              value={prod.warehouse || savedBranches[0]?.name || ''}
                              onChange={async (e) => {
                                await saveProduct({ ...prod, warehouse: e.target.value });
                                showToast(`تم توزيع "${prod.name}" على فرع "${e.target.value}"`);
                              }}
                              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                            >
                              {savedBranches.map((br) => (
                                <option key={br.id} value={br.name}>{br.name}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Exact Cash Cloud Branch Limit Modal */}
        {bLimitModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-slate-900">{t('تم الوصول إلى الحد الأقصى للمواقع المحدودة', 'Max Branch Limit Reached')}</h3>
              <p className="text-xs text-slate-600">
                {t(
                  `باقتك الحالية تسمح بعدد (${maxBranches}) فرع كحد أقصى. يرجى ترقية الباقة أو التواصل مع المدير العام لزيادة عدد الفروع.`,
                  `Your plan allows up to ${maxBranches} branches. Please upgrade your plan.`
                )}
              </p>
              <div className="flex justify-center gap-2">
                <button onClick={() => setBLimitModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                <button onClick={() => { setBLimitModal(false); onSelectTab?.('subscription'); }} className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('ترقية الباقة', 'Upgrade Plan')}</button>
              </div>
            </div>
          </div>
        )}

        {/* Exact Add / Edit Branch Modal */}
        {bModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="font-black text-base text-slate-900">
                  {editingBranchId ? t('تغيير الموقع التجاري للشركة', 'Edit Business Location') : t('إضافة موقع تجاري (فرع / مخزن) جديد', 'Add Business Location')}
                </h3>
                <button onClick={() => setBModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              <form onSubmit={handleSaveBranch} className="space-y-4 text-xs">
                {/* Primary Visible Fields */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">{t('اسم الفرع:*', 'Branch Name:*')}</label>
                    <input required placeholder={t('اسم الفرع', 'Branch Name')} value={bForm.name} onChange={(e) => setBForm({ ...bForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{t('الحي:*', 'City:*')}</label>
                    <input required placeholder={t('الحي', 'City')} value={bForm.city} onChange={(e) => setBForm({ ...bForm, city: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{t('الرمز البريدي:*', 'Zip Code:*')}</label>
                    <input required placeholder={t('الرمز البريدي', 'Zip Code')} value={bForm.zipCode} onChange={(e) => setBForm({ ...bForm, zipCode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{t('المدينة:*', 'State:*')}</label>
                    <input required placeholder={t('المدينة', 'State')} value={bForm.state} onChange={(e) => setBForm({ ...bForm, state: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{t('الدولة:*', 'Country:*')}</label>
                    <input required placeholder={t('الدولة', 'Country')} value={bForm.country} onChange={(e) => setBForm({ ...bForm, country: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                </div>

                {/* Collapsible خيارات إضافية */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <button type="button" onClick={() => setBExtraOpen((p) => !p)} className="w-full px-4 py-2.5 bg-slate-50 font-black text-slate-800 flex justify-between cursor-pointer">
                    <span>{t('خيارات إضافية', 'Additional Options')}</span>
                    <ChevronDown className={`w-4 h-4 ${bExtraOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {bExtraOpen && (
                    <div className="p-4 grid sm:grid-cols-2 gap-3">
                      <input placeholder={t('معرف الموقع (BL0002)', 'Location ID')} value={bForm.locationId} onChange={(e) => setBForm({ ...bForm, locationId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                      <input placeholder={t('العنوان / المعلم', 'Landmark')} value={bForm.landmark} onChange={(e) => setBForm({ ...bForm, landmark: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                      <input placeholder={t('الموبايل', 'Mobile')} value={bForm.mobile} onChange={(e) => setBForm({ ...bForm, mobile: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                      <input placeholder={t('رقم موبايل بديل', 'Alternate Number')} value={bForm.altMobile} onChange={(e) => setBForm({ ...bForm, altMobile: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                      <input type="email" placeholder={t('الايميل', 'Email')} value={bForm.email} onChange={(e) => setBForm({ ...bForm, email: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                      <input placeholder={t('موقع الكتروني', 'Website')} value={bForm.website} onChange={(e) => setBForm({ ...bForm, website: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                      <select value={bForm.priceGroup || 'سعر البيع الافتراضي'} onChange={(e) => setBForm({ ...bForm, priceGroup: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                        <option value="سعر البيع الافتراضي">مجموعة السعر: الافتراضي</option>
                        {priceGroups.map((pg) => <option key={pg.id} value={pg.name}>مجموعة السعر: {pg.name}</option>)}
                      </select>
                      <select value={bForm.invoiceSchemePos || 'الافتراضي'} onChange={(e) => setBForm({ ...bForm, invoiceSchemePos: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                        <option value="الافتراضي">تصميم الفاتورة: الافتراضي</option>
                        {invoiceSchemes.map((sc) => <option key={sc.id} value={sc.name}>تصميم الفاتورة: {sc.name}</option>)}
                      </select>
                      <select value={bForm.invoiceLayoutPos} onChange={(e) => setBForm({ ...bForm, invoiceLayoutPos: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                        <option value="Slim Thermal 80mm">تنسيق POS: Slim Thermal 80mm</option>
                        <option value="شكل المغربي الحالي (الافتراضي)">تنسيق POS: شكل المغربي الحالي</option>
                        <option value="Thermal 58mm">تنسيق POS: Thermal 58mm</option>
                        <option value="Classic A4">تنسيق POS: Classic A4</option>
                        {invoiceLayouts.map((l) => <option key={l.id} value={l.name}>تنسيق POS: {l.name}</option>)}
                      </select>
                      <select value={bForm.invoiceLayoutSale} onChange={(e) => setBForm({ ...bForm, invoiceLayoutSale: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                        <option value="Classic A4">تخطيط البيع: Classic A4</option>
                        <option value="شكل المغربي الحالي (الافتراضي)">تخطيط البيع: شكل المغربي الحالي</option>
                        <option value="Slim Thermal 80mm">تخطيط البيع: Slim Thermal 80mm</option>
                        {invoiceLayouts.map((l) => <option key={l.id} value={l.name}>تخطيط البيع: {l.name}</option>)}
                      </select>
                    </div>
                  )}
                </div>

                {/* Collapsible خيارات الدفع */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <button type="button" onClick={() => setBPayOpen((p) => !p)} className="w-full px-4 py-2.5 bg-slate-50 font-black text-slate-800 flex justify-between cursor-pointer">
                    <span>{t('خيارات الدفع والحسابات الافتراضية (عرض المزيد)', 'Payment Options & Default Accounts')}</span>
                    <ChevronDown className={`w-4 h-4 ${bPayOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {bPayOpen && (
                    <div className="p-3 overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 text-slate-500">
                          <tr>
                            <th className="px-3 py-2 text-start">{t('طريقة الدفع', 'Method')}</th>
                            <th className="px-3 py-2 text-center">{t('ممكن', 'Enabled')}</th>
                            <th className="px-3 py-2 text-start">{t('الحساب الافتراضي', 'Default Account')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(bForm.paymentOptions || DEFAULT_PAYMENT_OPTS).map((po, idx) => (
                            <tr key={po.key}>
                              <td className="px-3 py-2 font-bold">{po.label}</td>
                              <td className="px-3 py-2 text-center">
                                <input
                                  type="checkbox"
                                  checked={po.enabled}
                                  onChange={(e) => {
                                    const next = [...(bForm.paymentOptions || DEFAULT_PAYMENT_OPTS)];
                                    next[idx] = { ...next[idx], enabled: e.target.checked };
                                    setBForm({ ...bForm, paymentOptions: next });
                                  }}
                                  className="accent-emerald-600"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <select
                                  value={po.accountId || ''}
                                  onChange={(e) => {
                                    const next = [...(bForm.paymentOptions || DEFAULT_PAYMENT_OPTS)];
                                    next[idx] = { ...next[idx], accountId: e.target.value };
                                    setBForm({ ...bForm, paymentOptions: next });
                                  }}
                                  className="w-full px-2 py-1 rounded-lg border border-slate-200 font-bold"
                                >
                                  <option value="">{t('غير ذلك', 'None')}</option>
                                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setBModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">{t('إغلاق', 'Close')}</button>
                  <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">{t('حفظ', 'Save')}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MANAGER BRANCH DATA RESET MODAL */}
        {isManagerResetAllowed && resetBranchTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 no-print">
            <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-t-4 border-t-rose-600 space-y-4 text-xs">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                <h3 className="font-black text-base text-rose-700 flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4" />
                  {t('تصفير بيانات الفرع:', 'Reset Branch Data:')} {resetBranchTarget.name}
                </h3>
                <button type="button" onClick={() => setResetBranchTarget(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <p className="text-[11px] text-slate-600 font-bold">
                {t('حدد السجلات التجريبية التي تريد حذفها وتصفيرها من هذا الفرع نهائياً:', 'Select what test/demo data to clear for this branch:')}
              </p>
              <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-rose-50/50 border border-rose-200">
                {[
                  ['wipeInvoices', t('كل الفواتير والمبيعات', 'Invoices & Sales')],
                  ['wipePurchases', t('كل المشتريات', 'Purchases')],
                  ['wipeExpenses', t('كل المصاريف', 'Expenses')],
                  ['wipeShifts', t('كل الشيفتات', 'Shifts')],
                  ['wipeInstallments', t('عقود التقسيط', 'Installments')],
                  ['wipeReturnsAndLogs', t('المرتجعات والحجوزات والصيانة', 'Returns / Bookings / Repairs')],
                ].map(([k, lbl]) => (
                  <label key={k} className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={Boolean(branchResetOpts[k])} onChange={(e) => setBranchResetOpts((p) => ({ ...p, [k]: e.target.checked }))} className="accent-rose-600" />
                    {lbl}
                  </label>
                ))}
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('أرصدة كميات المخزون في هذا الفرع:', 'Stock Quantities Handling:')}</label>
                <select value={branchResetOpts.stockAction} onChange={(e) => setBranchResetOpts((p) => ({ ...p, stockAction: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="restore">{t('استعادة الكميات من العمليات التجريبية المحذوفة', 'Restore stock from deleted test transactions')}</option>
                  <option value="zero">{t('تصفير كميات أصناف هذا الفرع إلى 0', 'Zero all stock in this branch to 0')}</option>
                  <option value="keep">{t('ترك الكميات الحالية كما هي', 'Keep stock unchanged')}</option>
                </select>
              </div>
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 space-y-1">
                <label className="block font-bold text-rose-800">{t('أدخل كلمة مرور المدير للتأكيد:', 'Enter Manager Password:')}</label>
                <input
                  type="password"
                  value={branchResetPwd}
                  onChange={(e) => { setBranchResetPwd(e.target.value); setBranchResetErr(''); }}
                  placeholder={t('كلمة المرور...', 'Password...')}
                  className="w-full px-3 py-1.5 rounded-lg border border-rose-300 bg-white font-bold"
                />
                {branchResetErr && <div className="text-[11px] font-black text-rose-700">{branchResetErr}</div>}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setResetBranchTarget(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
                <button
                  type="button"
                  disabled={branchResetting}
                  onClick={async () => {
                    setBranchResetErr('');
                    setBranchResetting(true);
                    try {
                      const check = await verifyResetPassword(branchResetPwd);
                      if (!check.ok) {
                        setBranchResetErr(check.error);
                        return;
                      }
                      await resetBranchData(resetBranchTarget.name, branchResetOpts);
                      setBranchResetPwd('');
                      setResetBranchTarget(null);
                    } finally {
                      setBranchResetting(false);
                    }
                  }}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {branchResetting ? t('جاري التصفير...', 'Resetting...') : t('تأكيد تصفير الفرع', 'Confirm Branch Reset')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // SECTION 2: /printers & /printers/create — طابعات الإيصالات المتعددة
  // =========================================================================
  if (!printersAllowed) {
    return renderLockedNotice(
      t('ميزة الطابعات المتعددة غير مفعلة في باقتك الحالية', 'Multi-Printers Module Not Enabled'),
      t(
        'يمكن لمدير المنصة تفعيل ميزة الطابعات المتعددة (طابعات الكاشير والمطبخ والشبكة) لهذه الباقة أو لحسابك بشكل فردي من لوحة المدير العام.',
        'The Super Admin can enable Multi-Printers for your plan or individual account.'
      )
    );
  }

  const handleTestPrint = (pr) => {
    const sampleInvoice = {
      invoiceNumber: 'TEST-PRINTER-01',
      date: new Date().toISOString().slice(0, 10),
      customerName: `اختبار طابعة: ${pr.name}`,
      paymentMethod: pr.connectionType,
      status: 'paid',
      subtotal: 100,
      discount: 0,
      shipping: 0,
      vatAmount: 0,
      total: 100,
      paidAmount: 100,
      items: [
        { name: `طابعة ${pr.name} (${pr.roleLabel || 'كاشير'})`, qty: 1, price: 100 },
      ],
    };
    printThermalHtml({
      invoice: sampleInvoice,
      settings,
      paperWidth: pr.paperWidth || '80mm',
      formatMoney,
    });
  };

  if (pView === 'form') {
    return (
      <div className="space-y-4 max-w-3xl">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Printer className="w-5 h-5 text-blue-600" />
            {editingPrinterId ? t('تعديل طابعة إيصالات', 'Edit Printer') : t('أضف طابعة', 'Add Printer')}
          </h1>
          <button onClick={() => setPView('list')} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold cursor-pointer">
            <ChevronRight className="w-4 h-4" />
            {t('العودة لقائمة الطابعات', 'Back to Printers')}
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!pForm.name.trim()) return;
            await saveAddonRecord('printers', {
              id: editingPrinterId || `prt-${Date.now()}`,
              ...pForm,
              name: pForm.name.trim(),
              charPerLine: Number(pForm.charPerLine || 42),
            });
            setPView('list');
            setEditingPrinterId(null);
            showToast(t('تم حفظ إعدادات الطابعة بنجاح', 'Printer saved'));
          }}
          className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-xs text-xs"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">{t('اسم الطابعة:*', 'Printer Name:*')}</label>
              <input
                required
                placeholder={t('اسم وصفي قصير للتعرف على الطابعة (مثال: طابعة الكاشير 1 / طابعة المطبخ)', 'Short descriptive name')}
                value={pForm.name}
                onChange={(e) => setPForm({ ...pForm, name: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('نوع الاتصال:*', 'Connection Type:*')}</label>
              <select
                value={pForm.connectionType}
                onChange={(e) => setPForm({ ...pForm, connectionType: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
              >
                <option value="Network">Network</option>
                <option value="Windows">Windows</option>
                <option value="Linux">Linux</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <span>{t('القدرة:*', 'Capability Profile:*')}</span>
                <Info className="w-3.5 h-3.5 text-blue-500" />
              </label>
              <select
                value={pForm.capabilityProfile}
                onChange={(e) => setPForm({ ...pForm, capabilityProfile: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
              >
                <option value="Default">Default</option>
                <option value="Simple">Simple</option>
                <option value="Star Branded">Star Branded</option>
                <option value="Espon Tep">Espon Tep</option>
                <option value="P822D">P822D</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('الأحرف في كل سطر:*', 'Characters per line:*')}</label>
              <input
                type="number"
                required
                min="24"
                max="80"
                value={pForm.charPerLine}
                onChange={(e) => setPForm({ ...pForm, charPerLine: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('مقاس الورق:', 'Paper Width:')}</label>
              <select
                value={pForm.paperWidth}
                onChange={(e) => setPForm({ ...pForm, paperWidth: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
              >
                <option value="80mm">حراري 80mm</option>
                <option value="58mm">حراري 58mm</option>
                <option value="A4">ورق A4 قياسي</option>
              </select>
            </div>

            {/* Conditional Fields: Network vs Windows/Linux */}
            {pForm.connectionType === 'Network' ? (
              <>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t('عنوان IP:*', 'IP Address:*')}</label>
                  <input
                    required
                    placeholder="192.168.1.100"
                    value={pForm.ipAddress}
                    onChange={(e) => setPForm({ ...pForm, ipAddress: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t('المنفذ:*', 'Port:*')}</label>
                  <input
                    required
                    placeholder="9100"
                    value={pForm.port}
                    onChange={(e) => setPForm({ ...pForm, port: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">{t('تعمل معظم الطابعات على منفذ 9100', 'Most printers work on port 9100')}</p>
                </div>
              </>
            ) : (
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">{t('المسار:*', 'Path:*')}</label>
                <input
                  required
                  placeholder={pForm.connectionType === 'Windows' ? 'LPT1 / COM1 / smb://PC/XPrinter' : '/dev/usb/lp1'}
                  value={pForm.path}
                  onChange={(e) => setPForm({ ...pForm, path: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  {pForm.connectionType === 'Windows'
                    ? 'نوع الاتصال Windows: ستكون ملفات الجهاز على غرار LPT1 (parallel) / COM1 (serial) أو اسم الطابعة المشتركة.'
                    : 'نوع الاتصال Linux: ملف جهاز الطابعة سيكون مثل /dev/lp0 أو /dev/usb/lp1 أو /dev/ttyUSB0.'}
                </p>
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('وظيفة الطابعة (التوجيه):', 'Printer Role:')}</label>
              <select
                value={pForm.roleLabel}
                onChange={(e) => setPForm({ ...pForm, roleLabel: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
              >
                <option value="كاشير رئيسي">كاشير رئيسي (فواتير العملاء)</option>
                <option value="طابعة المطبخ">طابعة المطبخ (أوردرات المطبخ)</option>
                <option value="طابعة البار / العصائر">طابعة البار / المشروبات</option>
                <option value="طابعة المخزن / التجهيز">طابعة المخزن / التجهيز</option>
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 font-bold text-emerald-700 cursor-pointer">
                <input type="checkbox" checked={!!pForm.isDefault} onChange={(e) => setPForm({ ...pForm, isDefault: e.target.checked })} className="w-4 h-4 accent-emerald-600" />
                {t('تعيين كطابعة افتراضية للكاشير', 'Set as default POS printer')}
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setPView('list')} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
            <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer">{t('حفظ', 'Save')}</button>
          </div>
        </form>
      </div>
    );
  }

  // Printers List Page (/printers)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Printer className="w-5 h-5 text-blue-600" />
            {t('الطابعات (طابعات الإيصالات المتعددة)', 'Receipt Printers')}
          </h1>
          <p className="text-xs text-slate-500">{t('إدارة الطابعات الخاصة بك (كاشير، مطبخ، مخزن، شبكة LAN/USB)', 'Manage all your receipt printers')}</p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <ExcelToolbar
            fileName="طابعات-الايصالات"
            sheetName="الطابعات"
            headers={['اسم الطابعة', 'نوع الاتصال', 'القدرة', 'الأحرف/سطر', 'عنوان IP', 'المنفذ', 'المسار']}
            rows={savedPrinters.map((pr) => [pr.name, pr.connectionType, pr.capabilityProfile, pr.charPerLine, pr.ipAddress || '—', pr.port || '—', pr.path || '—'])}
          />
          {canCreatePrinter && (
            <button
              onClick={() => {
                setEditingPrinterId(null);
                setPForm(EMPTY_PRINTER);
                setPView('form');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              {t('إضافة', 'Add')}
            </button>
          )}
        </div>
      </div>

      {/* Exact 8-Column Printers Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3 py-3 text-start">{t('اسم الطابعة', 'Printer Name')}</th>
              <th className="px-3 py-3 text-center">{t('نوع الاتصال', 'Connection Type')}</th>
              <th className="px-3 py-3 text-center">{t('القدرة', 'Capability')}</th>
              <th className="px-3 py-3 text-center">{t('الأحرف في كل سطر', 'Chars/Line')}</th>
              <th className="px-3 py-3 text-center">{t('عنوان IP', 'IP Address')}</th>
              <th className="px-3 py-3 text-center">{t('المنفذ', 'Port')}</th>
              <th className="px-3 py-3 text-start">{t('المسار', 'Path')}</th>
              <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {savedPrinters.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-400 font-bold">
                  {t('لا توجد بيانات متاحة في الجدول — اضغط «إضافة» لتعريف أول طابعة إيصالات', 'No printers configured yet')}
                </td>
              </tr>
            ) : (
              savedPrinters.map((pr) => (
                <tr key={pr.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5">
                    <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <span>{pr.name}</span>
                      {pr.isDefault && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-black inline-flex items-center gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" />افتراضي
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500">{pr.roleLabel || 'كاشير'} — {pr.paperWidth || '80mm'}</div>
                  </td>
                  <td className="px-3 py-2.5 text-center font-bold text-blue-700">{pr.connectionType}</td>
                  <td className="px-3 py-2.5 text-center">{pr.capabilityProfile}</td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold">{pr.charPerLine}</td>
                  <td className="px-3 py-2.5 text-center font-mono text-slate-600">{pr.connectionType === 'Network' ? pr.ipAddress : '—'}</td>
                  <td className="px-3 py-2.5 text-center font-mono text-slate-600">{pr.connectionType === 'Network' ? pr.port : '—'}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-500">{pr.connectionType !== 'Network' ? pr.path : '—'}</td>
                  <td className="px-3 py-2.5 text-center no-print">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => handleTestPrint(pr)}
                        className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />{t('اختبار', 'Test')}
                      </button>
                      {canEditPrinter && (
                        <button
                          onClick={() => {
                            setEditingPrinterId(pr.id);
                            setPForm({ ...EMPTY_PRINTER, ...pr });
                            setPView('form');
                          }}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDeletePrinter && (
                        <button
                          onClick={() => removeAddonRecord('printers', pr.id)}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
