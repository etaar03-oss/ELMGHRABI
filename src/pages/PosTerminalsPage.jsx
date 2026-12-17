import React, { useState, useMemo } from 'react';
import {
  Monitor,
  Plus,
  Edit3,
  Power,
  Trash2,
  X,
  Lock,
  Search,
  Play,
  Printer,
  Building2,
  UserCheck,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

export function PosTerminalsPage({ onSelectTab }) {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    staffMembers,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    showToast,
    t,
  } = useApp();

  const activePlanObj = plans.find((p) => p.id === settings.subscription?.planId);
  const maxPos = Number(settings.subscription?.maxPos ?? activePlanObj?.maxPos ?? 1);
  const isUnlimited = isSuperAdmin || maxPos === 0;

  const canManagePos =
    isSuperAdmin ||
    isCompanyAdmin ||
    hasPermission('settings.business') ||
    hasPermission('branches.create') ||
    hasPermission('pos.create');
  const canDeletePos = isSuperAdmin || isCompanyAdmin || hasPermission('sell.delete');

  const savedPrinters = addonData?.printers || [];
  const branchesList = useMemo(() => {
    const list = [settings.branchName || 'الفرع الرئيسي (BL0001)'];
    (addonData?.branches || []).forEach((b) => {
      if (b?.name && !list.includes(b.name)) list.push(b.name);
    });
    return list;
  }, [settings.branchName, addonData?.branches]);

  const savedTerminals = useMemo(() => {
    const list = Array.isArray(addonData?.pos_terminals) ? addonData.pos_terminals : [];
    if (list.length > 0) return list;
    return [
      {
        id: 'pos-main-1',
        code: 'POS-01',
        name: t('نقطة البيع السريعة الرئيسية (كاشير 1)', 'Main Express POS (Cashier 1)'),
        branch: settings.branchName || 'الفرع الرئيسي (BL0001)',
        paperWidth: settings.thermalPaperWidth || '80mm',
        printerId: savedPrinters.find((p) => p.isDefault)?.id || savedPrinters[0]?.id || '',
        priceGroup: 'default',
        assignedStaffName: '',
        fastCheckout: true,
        active: true,
        isPrimary: true,
      },
    ];
  }, [addonData?.pos_terminals, settings.branchName, settings.thermalPaperWidth, savedPrinters, t]);

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [limitModal, setLimitModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const EMPTY_FORM = {
    code: '',
    name: '',
    branch: branchesList[0] || 'الفرع الرئيسي (BL0001)',
    paperWidth: settings.thermalPaperWidth || '80mm',
    printerId: '',
    priceGroup: 'default',
    assignedStaffName: '',
    fastCheckout: true,
    active: true,
  };
  const [form, setForm] = useState(EMPTY_FORM);

  const activeCount = savedTerminals.filter((pt) => pt.active !== false).length;
  const usedCount = savedTerminals.length;
  const quotaPct = isUnlimited ? 100 : Math.min(100, Math.round((usedCount / Math.max(1, maxPos)) * 100));

  const filtered = savedTerminals.filter((pt) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      String(pt.name || '').toLowerCase().includes(q) ||
      String(pt.code || '').toLowerCase().includes(q) ||
      String(pt.branch || '').toLowerCase().includes(q) ||
      String(pt.assignedStaffName || '').toLowerCase().includes(q)
    );
  });

  const handleOpenAdd = () => {
    if (!isUnlimited && usedCount >= maxPos) {
      setLimitModal(true);
      return;
    }
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      code: `POS-${String(savedTerminals.length + 1).padStart(2, '0')}`,
      name: `نقطة بيع سريعة ${savedTerminals.length + 1}`,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (!(addonData?.pos_terminals || []).length) {
      for (const def of savedTerminals) {
        await saveAddonRecord('pos_terminals', def);
      }
    }
    const id = editingId || `pos-${Date.now()}`;
    await saveAddonRecord('pos_terminals', {
      ...form,
      id,
      code: form.code.trim() || `POS-${String(savedTerminals.length + 1).padStart(2, '0')}`,
      name: form.name.trim(),
      isPrimary: editingId ? Boolean(savedTerminals.find((x) => x.id === editingId)?.isPrimary) : false,
    });
    setModalOpen(false);
    setEditingId(null);
    showToast(
      editingId
        ? t('تم تحديث إعدادات نقطة البيع السريعة بنجاح', 'POS Terminal updated')
        : t('تمت إضافة نقطة بيع سريعة جديدة بنجاح', 'New Express POS Terminal added')
    );
  };

  const handleToggleActive = async (pt) => {
    const turningOn = pt.active === false;
    if (turningOn && !isUnlimited && activeCount >= maxPos) {
      setLimitModal(true);
      return;
    }
    if (!(addonData?.pos_terminals || []).length) {
      for (const def of savedTerminals) await saveAddonRecord('pos_terminals', def);
    }
    await saveAddonRecord('pos_terminals', { ...pt, active: turningOn });
    showToast(turningOn ? t('تم تفعيل نقطة البيع', 'POS Terminal activated') : t('تم إيقاف نقطة البيع', 'POS Terminal deactivated'));
  };

  const handleLaunchPos = (pt) => {
    if (pt.active === false) {
      showToast(t('نقطة البيع هذه غير نشطة — قم بتفعيلها أولاً', 'Activate this POS terminal first'), 'info');
      return;
    }
    try {
      localStorage.setItem('elmghrabi_active_pos_id', pt.id);
    } catch {
      // ignore
    }
    onSelectTab?.('pos');
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Top Header + Plan Quota Progress */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl gradient-brand-rtl text-white flex items-center justify-center shadow-sm">
              <Monitor className="w-5 h-5" />
            </span>
            {t('إدارة وتعدد نقاط البيع السريعة (POS Terminals)', 'Express POS Terminals Management')}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
            <span className="text-slate-500 font-bold">{t('نقاط البيع المستخدمة:', 'POS Terminals Used:')}</span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-black ${
                !isUnlimited && usedCount >= maxPos
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {usedCount} / {isUnlimited ? t('غير محدود', 'Unlimited') : `${maxPos} ${t('نقاط بيع مسموحة لباقتك', 'POS allowed in your plan')}`}
            </span>
            {!isUnlimited && (
              <div className="w-28 h-2 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${usedCount >= maxPos ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            )}
            {!isUnlimited && usedCount >= maxPos && (
              <button
                type="button"
                onClick={() => onSelectTab?.('subscription')}
                className="text-blue-600 font-extrabold underline cursor-pointer"
              >
                {t('ترقية الباقة لزيادة نقاط البيع', 'Upgrade Plan')}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <ExcelToolbar
            compact
            filename={`ELMGHRABI-POS-Terminals-${new Date().toISOString().slice(0, 10)}.xlsx`}
            headers={['الكود', 'اسم نقطة البيع', 'الفرع', 'حجم الورق', 'مجموعة السعر', 'الكاشير المسؤول', 'الحالة']}
            rows={filtered.map((pt) => [
              pt.code,
              pt.name,
              pt.branch,
              pt.paperWidth || '80mm',
              pt.priceGroup === 'wholesale' ? 'جملة' : pt.priceGroup === 'vip' ? 'VIP' : 'قطاعي (افتراضي)',
              pt.assignedStaffName || 'أي كاشير',
              pt.active !== false ? 'نشط' : 'موقف',
            ])}
          />
          {canManagePos && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t('إضافة نقطة بيع سريعة (POS)', 'Add Express POS Terminal')}
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('بحث باسم نقطة البيع أو الكود أو الفرع...', 'Search POS terminal, code or branch...')}
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none focus:border-blue-500"
          />
        </div>
        <div className="text-[11px] font-bold text-slate-500">
          {t('يمكنك تشغيل أكثر من نقطة بيع سريعة وربط كل نقطة بفرع وطابعة مستقلة حسب باقتك.', 'Assign each Express POS to its branch, receipt printer & price group per plan limit.')}
        </div>
      </div>

      {/* Terminals Grid + Table */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((pt) => {
          const printerObj = savedPrinters.find((pr) => pr.id === pt.printerId);
          return (
            <div
              key={pt.id}
              className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition ${
                pt.active === false ? 'border-slate-200 opacity-60' : 'border-slate-200/80 hover:border-blue-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-mono text-[11px] font-black">
                      {pt.code}
                    </span>
                    {pt.isPrimary && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                        {t('رئيسية', 'Primary')}
                      </span>
                    )}
                    {pt.fastCheckout !== false && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-black inline-flex items-center gap-0.5">
                        <Zap className="w-2.5 h-2.5" /> {t('سريعة', 'Express')}
                      </span>
                    )}
                  </div>
                  <h3 className="font-black text-sm text-slate-900 mt-1.5">{pt.name}</h3>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    pt.active !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {pt.active !== false ? t('نشطة', 'Active') : t('متوقفة', 'Inactive')}
                </span>
              </div>

              <div className="space-y-1.5 text-[11px] bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1"><Building2 className="w-3 h-3" /> {t('الفرع:', 'Branch:')}</span>
                  <b className="text-slate-800">{pt.branch}</b>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1"><Printer className="w-3 h-3" /> {t('الطباعة:', 'Printer:')}</span>
                  <b className="text-blue-700">{printerObj ? `${printerObj.name} (${pt.paperWidth || '80mm'})` : `${t('متصفح', 'Browser')} (${pt.paperWidth || '80mm'})`}</b>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1"><UserCheck className="w-3 h-3" /> {t('الكاشير المعين:', 'Cashier:')}</span>
                  <b className="text-slate-700">{pt.assignedStaffName || t('متاحة للجميع', 'Any Staff')}</b>
                </div>
              </div>

              <div className="flex items-center justify-between gap-1.5 pt-1 no-print">
                <button
                  type="button"
                  onClick={() => handleLaunchPos(pt)}
                  className="flex-1 py-2 px-3 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
                >
                  <Play className="w-3.5 h-3.5" />
                  {t('فتح نقطة البيع', 'Open POS')}
                </button>
                {canManagePos && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(pt.id);
                        setForm({ ...EMPTY_FORM, ...pt });
                        setModalOpen(true);
                      }}
                      className="p-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                      title={t('تعديل', 'Edit')}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {!pt.isPrimary && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(pt)}
                          className={`p-2 rounded-xl cursor-pointer ${
                            pt.active === false ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}
                          title={pt.active === false ? t('تنشيط', 'Activate') : t('إيقاف', 'Deactivate')}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        {canDeletePos && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm(t(`حذف نقطة البيع "${pt.name}"؟`, `Delete "${pt.name}"?`))) {
                                await removeAddonRecord('pos_terminals', pt.id);
                              }
                            }}
                            className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            title={t('حذف', 'Delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Express POS Terminal Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSave} className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900">
                {editingId ? t('تعديل نقطة بيع سريعة (POS)', 'Edit POS Terminal') : t('إضافة نقطة بيع سريعة (POS) جديدة', 'Add New Express POS Terminal')}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الكود *', 'Code *')}</label>
                <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
              </div>
              <div className="col-span-2">
                <label className="block font-bold text-slate-600 mb-1">{t('اسم نقطة البيع السريعة *', 'POS Terminal Name *')}</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('مثال: كاشير الدور الأول', 'e.g. Cashier 2')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الفرع / المخزن المرتبط', 'Assigned Branch')}</label>
                <select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('مقاس الطباعة', 'Paper Width')}</label>
                <select value={form.paperWidth} onChange={(e) => setForm({ ...form, paperWidth: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="80mm">Thermal 80mm</option>
                  <option value="58mm">Thermal 58mm</option>
                  <option value="A4">Classic A4</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('طابعة الإيصالات', 'Receipt Printer')}</label>
                <select value={form.printerId} onChange={(e) => setForm({ ...form, printerId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="">{t('طباعة المتصفح الافتراضية', 'Default Browser')}</option>
                  {savedPrinters.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('مجموعة السعر الافتراضية', 'Default Price Group')}</label>
                <select value={form.priceGroup} onChange={(e) => setForm({ ...form, priceGroup: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="default">{t('قطاعي (افتراضي)', 'Default')}</option>
                  <option value="wholesale">{t('جملة (-10%)', 'Wholesale')}</option>
                  <option value="vip">VIP (-15%)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('تعيين كاشير مسؤول (اختياري)', 'Assigned Cashier (Optional)')}</label>
              <select value={form.assignedStaffName} onChange={(e) => setForm({ ...form, assignedStaffName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="">{t('متاحة لجميع الكاشيرية', 'Available to All Staff')}</option>
                {(staffMembers || []).map((st) => (
                  <option key={st.id} value={st.name || st.username || st.email}>
                    {st.name || st.username || st.email}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.fastCheckout !== false}
                onChange={(e) => setForm({ ...form, fastCheckout: e.target.checked })}
                className="accent-emerald-600"
              />
              {t('تفعيل وضع الدفع السريع في نقطة البيع', 'Enable Express Fast Checkout mode')}
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t('حفظ نقطة البيع', 'Save POS Terminal')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Plan Quota Reached Modal (Exact Cash Cloud Multi-POS Upgrade Prompt) */}
      {limitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="font-black text-lg text-slate-900">
              {t('تم الوصول للحد الأقصى لنقاط البيع (POS) في باقتك', 'Max Express POS Terminals Reached')}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t(
                `باقتك الحالية تسمح بتشغيل (${maxPos}) نقطة بيع سريعة (POS) فقط. قم بترقية الباقة أو تواصل مع المدير العام لفتح تعدد نقاط البيع في الباقة.`,
                `Your current plan allows ${maxPos} Express POS terminal(s). Upgrade your plan to add more POS terminals.`
              )}
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button type="button" onClick={() => setLimitModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer">
                {t('إغلاق', 'Close')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLimitModal(false);
                  onSelectTab?.('subscription');
                }}
                className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                {t('ترقية الباقة الآن', 'Upgrade Plan')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
