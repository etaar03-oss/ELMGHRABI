import React, { useState, useMemo } from 'react';
import {
  ChefHat,
  RefreshCw,
  CheckCircle2,
  Printer,
  Plus,
  Edit3,
  Trash2,
  X,
  SlidersHorizontal,
  UtensilsCrossed,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

export function RestaurantKitchenPage({ mode = 'kitchen' }) {
  const {
    invoices,
    products,
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    settings,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const [refreshTick, setRefreshTick] = useState(0);
  const [kitchenBranch, setKitchenBranch] = useState('all');

  const branchesList = useMemo(() => {
    const list = [settings.branchName || 'الفرع الرئيسي (BL0001)'];
    (addonData?.branches || []).forEach((b) => {
      if (b?.name && !list.includes(b.name)) list.push(b.name);
    });
    return list;
  }, [settings.branchName, addonData?.branches]);

  // =========================================================================
  // 1. KITCHEN DISPLAY SCREEN (/modules/kitchen)
  // =========================================================================
  const kitchenStatuses = useMemo(
    () => (Array.isArray(addonData?.kitchen_orders) ? addonData.kitchen_orders : []),
    [addonData?.kitchen_orders]
  );

  const kitchenTickets = useMemo(() => {
    const statusMap = new Map(kitchenStatuses.map((k) => [k.invoiceId || k.id, k]));
    const todayIso = new Date().toISOString().slice(0, 10);
    // Show POS / Menu / Sales invoices from today (or explicitly sent to kitchen) that are not returned
    const list = [];
    (invoices || []).forEach((inv) => {
      if (inv.status === 'returned' || inv.isReturn || inv.status === 'quotation') return;
      if (kitchenBranch !== 'all' && inv.branch && inv.branch !== kitchenBranch) return;
      const ks = statusMap.get(inv.id);
      const isRecentOrTracked = ks || inv.date === todayIso;
      if (!isRecentOrTracked) return;
      list.push({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber || inv.id,
        date: inv.date || todayIso,
        time: inv.time || '',
        customerName: inv.customerName || 'عميل نقدي',
        tableName: inv.tableName || ks?.tableName || '',
        branch: inv.branch || settings.branchName || 'الفرع الرئيسي',
        items: inv.items || [],
        notes: inv.notes || '',
        cooked: Boolean(ks?.cooked),
        cookedAt: ks?.cookedAt || '',
      });
    });
    return list;
  }, [invoices, kitchenStatuses, kitchenBranch, settings.branchName, refreshTick]);

  const pendingKitchen = kitchenTickets.filter((k) => !k.cooked);
  const cookedKitchen = kitchenTickets.filter((k) => k.cooked);

  const handleMarkCooked = async (ticket, cookedVal) => {
    await saveAddonRecord('kitchen_orders', {
      id: `kord-${ticket.id}`,
      invoiceId: ticket.id,
      invoiceNumber: ticket.invoiceNumber,
      tableName: ticket.tableName || '',
      cooked: cookedVal,
      cookedAt: cookedVal ? new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '',
    });
    showToast(
      cookedVal
        ? t(`تم وضع علامة مطبوخ / جاهز على الطلب ${ticket.invoiceNumber}`, 'Marked as cooked')
        : t(`تمت إعادة الطلب ${ticket.invoiceNumber} لقيد التحضير`, 'Returned to pending')
    );
  };

  // =========================================================================
  // 2. MODIFIERS (/modules/modifiers)
  // =========================================================================
  const modifiers = useMemo(
    () => (Array.isArray(addonData?.pos_modifiers) ? addonData.pos_modifiers : []),
    [addonData?.pos_modifiers]
  );
  const [modModal, setModModal] = useState(false);
  const [editingModId, setEditingModId] = useState(null);
  const [modForm, setModForm] = useState({
    name: '',
    category: 'الكل',
    items: [{ id: 'm1', name: '', price: 0 }],
  });

  // =========================================================================
  // 3. TABLES & SUITES (/modules/tables)
  // =========================================================================
  const tablesList = useMemo(
    () => (Array.isArray(addonData?.booking_resources) ? addonData.booking_resources : []),
    [addonData?.booking_resources]
  );
  const [tableModal, setTableModal] = useState(false);
  const [editingTableId, setEditingTableId] = useState(null);
  const [tableForm, setTableForm] = useState({
    branch: branchesList[0] || 'الفرع الرئيسي (BL0001)',
    type: 'طاولة',
    name: '',
    capacity: '4',
    description: '',
  });

  // =========================================================================
  // RENDER MODE 1: KITCHEN (/modules/kitchen)
  // =========================================================================
  if (mode === 'kitchen') {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-amber-600" />
              {t('شاشة المطبخ (متابعة وتحضير الطلبات)', 'Kitchen Display System')}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('هذه شاشة المطبخ. يمكن الاطلاع على تفاصيل الطلب هنا ويمكن وضع علامة على الطلبات على أنها مطبوخة.', 'View incoming kitchen tickets and mark orders as cooked.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={kitchenBranch} onChange={(e) => setKitchenBranch(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="all">{t('كل الفروع / المطابخ', 'All Branches')}</option>
              {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <span className="px-3 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black">
              {t('تم الطلب:', 'Ordered:')} {pendingKitchen.length}
            </span>
            <span className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black">
              {t('جاهز / مطبوخ:', 'Cooked:')} {cookedKitchen.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setRefreshTick((x) => x + 1);
                showToast(t('تم تحديث شاشة المطبخ', 'Kitchen refreshed'));
              }}
              className="px-3.5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {t('تحديث', 'Refresh')}
            </button>
          </div>
        </div>

        {/* Pending Orders Grid */}
        {pendingKitchen.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
            <ChefHat className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="font-black text-sm text-slate-700">{t('لا توجد طلبات بانتظار الطبخ حالياً', 'No orders waiting to be cooked')}</div>
            <p className="text-xs text-slate-400">
              {t('أي طلب يُصدر من شاشة الكاشير (POS) اليوم سيظهر هنا فوراً للمطبخ.', 'POS orders created today appear here automatically.')}
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingKitchen.map((tk) => (
              <div key={tk.id} className="bg-white rounded-2xl border-2 border-amber-300 shadow-xs overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="bg-amber-500 text-white px-4 py-2.5 flex items-center justify-between text-xs font-black">
                    <span>#{tk.invoiceNumber}</span>
                    <span>{tk.tableName || t('تيك أواي / صالة', 'Takeaway')}</span>
                  </div>
                  <div className="p-4 space-y-2 text-xs">
                    <div className="flex justify-between text-[11px] text-slate-500 font-bold border-b border-slate-100 pb-2">
                      <span>{tk.customerName}</span>
                      <span className="font-mono"><Clock className="w-3 h-3 inline me-1" />{tk.time || tk.date}</span>
                    </div>
                    <ul className="space-y-1.5">
                      {tk.items.map((it, idx) => (
                        <li key={idx} className="flex items-start justify-between gap-2 font-extrabold text-slate-800">
                          <span>
                            {it.name}
                            {it.modifiersText && <span className="block text-[10px] text-amber-700 font-bold">+ {it.modifiersText}</span>}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 font-mono text-slate-900">×{it.qty || 1}</span>
                        </li>
                      ))}
                    </ul>
                    {tk.notes && <div className="p-2 rounded-lg bg-amber-50 text-amber-900 text-[11px] font-bold">ملاحظة: {tk.notes}</div>}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border-t border-slate-100 flex gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => handleMarkCooked(tk, true)}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t('مطبوخ / جاهز', 'Mark as Cooked')}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    title={t('طباعة بون المطبخ', 'Print Kitchen Ticket')}
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Cooked History */}
        {cookedKitchen.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5">
            <h2 className="font-black text-xs text-emerald-800">{t('الطلبات الجاهزة / المطبوخة اليوم', 'Cooked / Ready Orders Today')} ({cookedKitchen.length})</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {cookedKitchen.map((tk) => (
                <div key={tk.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <b className="font-mono text-blue-700">{tk.invoiceNumber}</b> • <span className="font-bold">{tk.tableName || tk.customerName}</span>
                    <span className="text-slate-400 ms-2">({tk.items.map((i) => `${i.name} ×${i.qty}`).join('، ')})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">جاهز {tk.cookedAt}</span>
                    <button type="button" onClick={() => handleMarkCooked(tk, false)} className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer underline">إرجاع للتحضير</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER MODE 2: MODIFIERS (/modules/modifiers)
  // =========================================================================
  if (mode === 'modifiers') {
    const categories = Array.from(new Set(['الكل', ...(products || []).map((p) => p.category).filter(Boolean)]));
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-indigo-600" />
              {t('مجموعة الإضافات - إدارة الإضافات (Modifiers)', 'Product Modifiers Management')}
            </h1>
            <p className="text-xs text-slate-500">{t('إضافات الوجبات والمشروبات (مثل: حجم كبير، إكسترا جبنة، صوصات) وتظهر تلقائياً عند البيع في الكاشير', 'Manage toppings, sizes, and add-ons for POS')}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingModId(null);
              setModForm({ name: '', category: 'الكل', items: [{ id: `mi-${Date.now()}`, name: '', price: 0 }] });
              setModModal(true);
            }}
            className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('إضافة مجموعة إضافات', 'Add Modifier Set')}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 font-extrabold">
              <tr>
                <th className="px-4 py-3 text-start">{t('مجموعة الإضافات', 'Modifier Set')}</th>
                <th className="px-4 py-3 text-start">{t('منتجات إضافية', 'Modifiers & Prices')}</th>
                <th className="px-4 py-3 text-start">{t('مرتبط بمجموعة أصناف', 'Linked Category')}</th>
                <th className="px-4 py-3 text-center">{t('خيار', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {modifiers.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد مجموعات إضافات بعد — اضغط "إضافة مجموعة إضافات"', 'No modifiers yet')}</td></tr>
              ) : (
                modifiers.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{m.name}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(m.items || []).map((it) => (
                          <span key={it.id} className="px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-bold">
                            {it.name} (+{formatMoney(it.price || 0)})
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold text-indigo-700">{m.category || 'الكل'}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingModId(m.id);
                            setModForm({ name: m.name, category: m.category || 'الكل', items: m.items?.length ? m.items : [{ id: '1', name: '', price: 0 }] });
                            setModModal(true);
                          }}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => removeAddonRecord('pos_modifiers', m.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {modModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cleanItems = modForm.items.filter((x) => x.name.trim());
                if (!modForm.name.trim() || cleanItems.length === 0) return;
                await saveAddonRecord('pos_modifiers', {
                  id: editingModId || `pmod-${Date.now()}`,
                  name: modForm.name.trim(),
                  category: modForm.category || 'الكل',
                  items: cleanItems.map((x) => ({ ...x, name: x.name.trim(), price: Number(x.price || 0) })),
                });
                setModModal(false);
                showToast(t('تم حفظ مجموعة الإضافات بنجاح', 'Modifier set saved'));
              }}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{editingModId ? 'تعديل مجموعة إضافات' : 'إضافة مجموعة إضافات'}</h3>
                <button type="button" onClick={() => setModModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div>
                <label className="block font-bold mb-1">اسم مجموعة الإضافات:*</label>
                <input required placeholder="مثال: إضافات البيتزا / حجم القهوة" value={modForm.name} onChange={(e) => setModForm({ ...modForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold" />
              </div>
              <div>
                <label className="block font-bold mb-1">ترتبط بمجموعة الأصناف:</label>
                <select value={modForm.category} onChange={(e) => setModForm({ ...modForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold">منتجات إضافية:</span>
                  <button type="button" onClick={() => setModForm((p) => ({ ...p, items: [...p.items, { id: `mi-${Date.now()}`, name: '', price: 0 }] }))} className="text-blue-600 font-extrabold cursor-pointer">+ إضافة سطر</button>
                </div>
                {modForm.items.map((it, idx) => (
                  <div key={it.id} className="flex gap-2">
                    <input
                      required
                      placeholder="الإضافة (مثال: إكسترا جبنة)"
                      value={it.name}
                      onChange={(e) => {
                        const next = [...modForm.items];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setModForm({ ...modForm, items: next });
                      }}
                      className="flex-1 px-3 py-2 rounded-xl border"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      placeholder="السعر"
                      value={it.price}
                      onChange={(e) => {
                        const next = [...modForm.items];
                        next[idx] = { ...next[idx], price: e.target.value };
                        setModForm({ ...modForm, items: next });
                      }}
                      className="w-24 px-3 py-2 rounded-xl border font-mono text-center"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER MODE 3: TABLES & SUITES (/modules/tables)
  // =========================================================================
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-emerald-600" />
            {t('الطاولات والأجنحة والكبائن (Tables & Suites)', 'Tables & Suites Management')}
          </h1>
          <p className="text-xs text-slate-500">{t('إدارة طاولات المطعم والكافيه أو كراسي وأجنحة الصالون — متزامنة تلقائياً مع الكاشير والمنيو والحجوزات', 'Synced automatically with POS, Bookings, and QR Menu')}</p>
        </div>
        <div className="flex gap-2">
          <ExcelToolbar
            compact
            filename={`ELMGHRABI-Tables-${new Date().toISOString().slice(0, 10)}.xlsx`}
            headers={['الطاولة أو الجناح', 'النوع', 'الفرع', 'السعة', 'الوصف']}
            rows={tablesList.map((tb) => [tb.name, tb.type || 'طاولة', tb.branch, tb.capacity || '4', tb.description || ''])}
          />
          <button
            type="button"
            onClick={() => {
              setEditingTableId(null);
              setTableForm({ branch: branchesList[0] || 'الفرع الرئيسي (BL0001)', type: 'طاولة', name: '', capacity: '4', description: '' });
              setTableModal(true);
            }}
            className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('إضافة طاولة أو جناح', 'Add Table / Suite')}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-600 font-extrabold">
            <tr>
              <th className="px-4 py-3 text-start">{t('الطاولة أو الجناح', 'Table / Suite')}</th>
              <th className="px-4 py-3 text-center">{t('النوع', 'Type')}</th>
              <th className="px-4 py-3 text-start">{t('الفرع', 'Branch')}</th>
              <th className="px-4 py-3 text-center">{t('السعة', 'Seats')}</th>
              <th className="px-4 py-3 text-start">{t('وصف', 'Description')}</th>
              <th className="px-4 py-3 text-center">{t('خيار', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tablesList.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد طاولات أو أجنحة مضافة بعد', 'No tables yet')}</td></tr>
            ) : (
              tablesList.map((tb) => (
                <tr key={tb.id}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{tb.name}</td>
                  <td className="px-4 py-3 text-center"><span className="px-2 py-0.5 rounded-lg bg-slate-100 font-bold">{tb.type || 'طاولة'}</span></td>
                  <td className="px-4 py-3 text-slate-600">{tb.branch}</td>
                  <td className="px-4 py-3 text-center font-mono font-bold">{tb.capacity || '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{tb.description || '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTableId(tb.id);
                          setTableForm({ branch: tb.branch, type: tb.type || 'طاولة', name: tb.name, capacity: tb.capacity || '4', description: tb.description || '' });
                          setTableModal(true);
                        }}
                        className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => removeAddonRecord('booking_resources', tb.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {tableModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!tableForm.name.trim()) return;
              await saveAddonRecord('booking_resources', {
                id: editingTableId || `bres-${Date.now()}`,
                ...tableForm,
                name: tableForm.name.trim(),
              });
              setTableModal(false);
              showToast(t('تم حفظ الطاولة / الجناح بنجاح', 'Table saved'));
            }}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingTableId ? 'تعديل طاولة أو جناح' : 'إضافة طاولة أو جناح'}</h3>
              <button type="button" onClick={() => setTableModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-bold mb-1">الفرع:*</label>
              <select value={tableForm.branch} onChange={(e) => setTableForm({ ...tableForm, branch: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">النوع:</label>
              <select value={tableForm.type} onChange={(e) => setTableForm({ ...tableForm, type: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold">
                <option value="طاولة">طاولة مطعم / كافيه</option>
                <option value="جناح">جناح VIP / عائلات</option>
                <option value="غرفة">غرفة</option>
                <option value="كرسي تجميل">كرسي كوافير / تجميل</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">اسم الطاولة أو الجناح:*</label>
              <input required placeholder="مثال: طاولة 5 / صالة VIP" value={tableForm.name} onChange={(e) => setTableForm({ ...tableForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border font-bold" />
            </div>
            <div>
              <label className="block font-bold mb-1">وصف قصير:</label>
              <input placeholder="اختياري..." value={tableForm.description} onChange={(e) => setTableForm({ ...tableForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setTableModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إغلاق</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
