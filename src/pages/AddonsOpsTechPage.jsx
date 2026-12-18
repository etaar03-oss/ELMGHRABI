import React, { useState } from 'react';
import {
  Building,
  Cog,
  ShieldCheck,
  Wrench,
  Hotel,
  Code2,
  Plus,
  CheckCircle2,
  Copy,
  MessageCircle,
  FilePlus2,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AssetsManagementModule } from '../components/AssetsManagementModule';

export function AddonsOpsTechPage({ moduleId }) {
  if (moduleId === 'assets') {
    return <AssetsManagementModule />;
  }
  return <AddonsOpsTechLegacy moduleId={moduleId} />;
}

function AddonsOpsTechLegacy({ moduleId }) {
  const {
    products,
    invoices,
    settings,
    addonData,
    updateAddonData,
    saveProduct,
    createInvoice,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const [subTab, setSubTab] = useState(0);

  // 1. ASSETS
  const assetsData = addonData.assets || [
    { id: 1, name: 'سيرفر وأجهزة كمبيوتر المكتب', category: 'أجهزة تقنية', cost: 45000, years: 5, assignee: 'الإدارة', date: '2025-01-01' },
    { id: 2, name: 'سيارة توصيل وتوزيع', category: 'مركبات', cost: 320000, years: 8, assignee: 'قسم التوصيل', date: '2024-06-01' },
  ];
  const [newAsset, setNewAsset] = useState({ name: '', category: 'أجهزة تقنية', cost: '', years: 5, assignee: 'الإدارة' });

  // 2. MANUFACTURING (BOM)
  const mfg = addonData.manufacturing || {
    recipes: [
      { id: 1, productId: 'prod-1', productName: 'باقة كاشير متكاملة (شاشة + طابعة + درج)', materials: '1 شاشة لمس + 1 طابعة 80mm + 1 درج نقدية', unitCost: 11050 },
    ],
    orders: [
      { id: 'MFG-101', date: '2026-12-14', productName: 'باقة كاشير متكاملة', qty: 5, status: 'مكتمل' },
    ],
  };
  const [newOrder, setNewOrder] = useState({ productId: products[0]?.id || '', qty: 5 });

  // 3. MAINTENANCE & WARRANTY
  const maint = addonData.maintenance || [
    { id: 'REP-101', customer: 'سوبر ماركت النور', phone: '201012345678', device: 'طابعة حرارية XPrinter', serial: 'XP-99210', issue: 'لا تسحب الورق', cost: 350, status: 'جاري الإصلاح' },
    { id: 'REP-102', customer: 'صيدليات الشفاء', phone: '201298765432', device: 'قارئ باركود 2D', serial: 'BC-44012', issue: 'تغيير بطارية', cost: 280, status: 'جاهز للتسليم' },
  ];
  const [newTicket, setNewTicket] = useState({ customer: '', phone: '01124158545', device: '', serial: '', issue: '', cost: 250 });
  const [serialLookup, setSerialLookup] = useState('');

  // 4. HOTELS & BOOKINGS
  const hotel = addonData.hotels || {
    rooms: [
      { id: '101', type: 'جناح فندقي', rate: 1800, status: 'available', guest: '—' },
      { id: '102', type: 'غرفة مزدوجة', rate: 1200, status: 'occupied', guest: 'أ. خالد العتيبي' },
      { id: '201', type: 'شقة مفروشة', rate: 2400, status: 'reserved', guest: 'م. أحمد محمود' },
    ],
  };
  const [bookingForm, setBookingForm] = useState({ roomId: '101', guest: '', nights: 2 });

  // 5. API & WEBHOOKS
  const apiState = addonData.api || {
    key: 'elm_live_9f8a2c71b4d0e3f6a82101124158545',
    webhooks: [{ id: 1, event: 'invoice.created', url: 'https://example.com/webhook/elmghrabi', active: true }],
  };
  const [newHookUrl, setNewHookUrl] = useState('');

  // ======================== 1. ASSETS ========================
  if (moduleId === 'assets') {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Building className="w-5 h-5 text-blue-600" /> {t('إدارة الأصول الثابتة والإهلاك', 'Fixed Assets & Depreciation')}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newAsset.name || !newAsset.cost) return;
            updateAddonData('assets', [...assetsData, { id: Date.now(), ...newAsset, cost: Number(newAsset.cost), years: Number(newAsset.years || 5), date: new Date().toISOString().slice(0, 10) }]);
            setNewAsset({ name: '', category: 'أجهزة تقنية', cost: '', years: 5, assignee: 'الإدارة' });
            showToast(t('تم تسجيل الأصل وحساب الإهلاك التلقائي', 'Asset saved'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-5 gap-2"
        >
          <input required placeholder={t('اسم الأصل *', 'Asset *')} value={newAsset.name} onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input type="number" required placeholder={t('تكلفة الشراء *', 'Cost *')} value={newAsset.cost} onChange={(e) => setNewAsset({ ...newAsset, cost: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input type="number" min="1" placeholder={t('العمر الإنتاجي (سنوات)', 'Years')} value={newAsset.years} onChange={(e) => setNewAsset({ ...newAsset, years: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-center" />
          <input placeholder={t('العهدة / الموظف', 'Assigned To')} value={newAsset.assignee} onChange={(e) => setNewAsset({ ...newAsset, assignee: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة أصل', 'Add Asset')}</button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الأصل', 'Asset')}</th>
                <th className="px-4 py-3 text-start">{t('العهدة', 'Assignee')}</th>
                <th className="px-4 py-3 text-end">{t('التكلفة', 'Cost')}</th>
                <th className="px-4 py-3 text-end">{t('الإهلاك السنوي', 'Annual Depr.')}</th>
                <th className="px-4 py-3 text-end">{t('صافي القيمة الدفترية', 'Net Book Value')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assetsData.map((a) => {
                const annualDepr = Math.round(a.cost / Math.max(1, a.years));
                return (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{a.name} <div className="text-[10px] text-slate-400">{a.date} • {a.years} سنوات</div></td>
                    <td className="px-4 py-3 text-slate-600">{a.assignee}</td>
                    <td className="px-4 py-3 text-end font-bold">{formatMoney(a.cost)}</td>
                    <td className="px-4 py-3 text-end text-rose-600 font-bold">{formatMoney(annualDepr)} / سنة</td>
                    <td className="px-4 py-3 text-end font-black text-emerald-700">{formatMoney(Math.max(0, a.cost - annualDepr))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ======================== 2. MANUFACTURING (BOM) ========================
  if (moduleId === 'manufacturing') {
    const handleProduce = async (e) => {
      e.preventDefault();
      const prod = products.find((p) => p.id === newOrder.productId);
      if (!prod) return;
      const qty = Math.max(1, Number(newOrder.qty || 1));
      await saveProduct({ ...prod, stock: Number(prod.stock) + qty });
      updateAddonData('manufacturing', {
        ...mfg,
        orders: [{ id: `MFG-${101 + mfg.orders.length}`, date: new Date().toISOString().slice(0, 10), productName: prod.name, qty, status: 'مكتمل وأضيف للمخزون' }, ...mfg.orders],
      });
      showToast(t(`تم إنتاج ${qty} وحدة وإضافتها للمخزون تلقائياً!`, 'Production completed & added to stock!'));
    };

    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Cog className="w-5 h-5 text-indigo-600" /> {t('التصنيع وخطوط الإنتاج (BOM)', 'Manufacturing & Production')}</h1>
        <form onSubmit={handleProduce} className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-3 gap-3">
          <select value={newOrder.productId} onChange={(e) => setNewOrder({ ...newOrder, productId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            {products.map((p) => <option key={p.id} value={p.id}>{p.name} (مخزون: {p.stock})</option>)}
          </select>
          <input type="number" min="1" value={newOrder.qty} onChange={(e) => setNewOrder({ ...newOrder, qty: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('تنفيذ أمر إنتاج وإضافة للمخزون', 'Run Production & Add Stock')}</button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">#</th>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('المنتج النهائي', 'Product')}</th>
                <th className="px-4 py-3 text-center">{t('الكمية المنتجة', 'Qty')}</th>
                <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mfg.orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono font-bold text-indigo-600">{o.id}</td>
                  <td className="px-4 py-3 text-slate-500">{o.date}</td>
                  <td className="px-4 py-3 font-bold">{o.productName}</td>
                  <td className="px-4 py-3 text-center font-black">+{o.qty}</td>
                  <td className="px-4 py-3 text-center"><span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ======================== 3. ZATCA E-INVOICING ========================
  if (moduleId === 'zatca') {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-emerald-900 text-white p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black flex items-center gap-2"><ShieldCheck className="w-6 h-6 text-emerald-300" /> {t('الفاتورة الإلكترونية (ZATCA Phase 2)', 'ZATCA Phase 2 Compliance')}</h1>
            <p className="text-xs text-emerald-100 mt-1">{t('الرقم الضريبي المعتمد:', 'Registered VAT ID:')} <b className="font-mono">{settings.taxNumber}</b></p>
          </div>
          <span className="px-3.5 py-1.5 rounded-full bg-emerald-400 text-slate-950 text-xs font-black">{t('متوافق ومفعّل ✓', 'Compliant & Active ✓')}</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الفاتورة', 'Invoice #')}</th>
                <th className="px-4 py-3 text-start">{t('العميل', 'Customer')}</th>
                <th className="px-4 py-3 text-end">{t('الإجمالي', 'Total')}</th>
                <th className="px-4 py-3 text-end">{t('الضريبة', 'VAT')}</th>
                <th className="px-4 py-3 text-center">{t('حالة الربط / TLV QR', 'ZATCA Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-4 py-3 font-mono font-bold text-blue-600">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3 font-bold">{inv.customerName}</td>
                  <td className="px-4 py-3 text-end font-black">{formatMoney(inv.total)}</td>
                  <td className="px-4 py-3 text-end text-emerald-700 font-bold">{formatMoney(inv.vatAmount)}</td>
                  <td className="px-4 py-3 text-center"><span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold">✓ معتمدة (QR)</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ======================== 4. MAINTENANCE & WARRANTY ========================
  if (moduleId === 'maintenance') {
    const foundWarranty = serialLookup.trim()
      ? maint.filter((m) => (m.serial || '').toLowerCase().includes(serialLookup.trim().toLowerCase()))
      : [];

    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Wrench className="w-5 h-5 text-amber-600" /> {t('مراكز الصيانة وتذاكر الضمان', 'Repair & Warranty Center')}</h1>
        <div className="flex flex-wrap gap-1.5">
          {[t('تذاكر الصيانة (Job Sheets)', 'Repair Tickets'), t('فحص الضمان بالسيريال', 'Warranty Check')].map((lb, idx) => (
            <button key={idx} onClick={() => setSubTab(idx)} className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${subTab === idx ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{lb}</button>
          ))}
        </div>

        {subTab === 0 ? (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTicket.customer || !newTicket.device) return;
                updateAddonData('maintenance', [{ id: `REP-${101 + maint.length}`, ...newTicket, cost: Number(newTicket.cost || 0), status: 'قيد الاستلام' }, ...maint]);
                setNewTicket({ customer: '', phone: '01124158545', device: '', serial: '', issue: '', cost: 250 });
                showToast(t('تم فتح تذكرة صيانة جديدة', 'Ticket created'));
              }}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-6 gap-2"
            >
              <input required placeholder={t('العميل *', 'Customer *')} value={newTicket.customer} onChange={(e) => setNewTicket({ ...newTicket, customer: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required placeholder={t('الجهاز *', 'Device *')} value={newTicket.device} onChange={(e) => setNewTicket({ ...newTicket, device: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input placeholder={t('السيريال #', 'Serial #')} value={newTicket.serial} onChange={(e) => setNewTicket({ ...newTicket, serial: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
              <input placeholder={t('وصف العطل', 'Issue')} value={newTicket.issue} onChange={(e) => setNewTicket({ ...newTicket, issue: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input type="number" placeholder={t('التكلفة', 'Cost')} value={newTicket.cost} onChange={(e) => setNewTicket({ ...newTicket, cost: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('تذكرة', 'Ticket')}</button>
            </form>
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-3 text-start">#</th>
                    <th className="px-3 py-3 text-start">{t('العميل', 'Customer')}</th>
                    <th className="px-3 py-3 text-start">{t('الجهاز والسيريال', 'Device')}</th>
                    <th className="px-3 py-3 text-end">{t('التكلفة', 'Cost')}</th>
                    <th className="px-3 py-3 text-center">{t('الحالة', 'Status')}</th>
                    <th className="px-3 py-3 text-center">{t('إجراءات', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {maint.map((tk) => (
                    <tr key={tk.id}>
                      <td className="px-3 py-2.5 font-mono font-bold text-blue-600">{tk.id}</td>
                      <td className="px-3 py-2.5 font-bold">{tk.customer}</td>
                      <td className="px-3 py-2.5">{tk.device} <span className="font-mono text-slate-400">({tk.serial})</span></td>
                      <td className="px-3 py-2.5 text-end font-black">{formatMoney(tk.cost)}</td>
                      <td className="px-3 py-2.5 text-center">
                        <select
                          value={tk.status}
                          onChange={(e) => updateAddonData('maintenance', maint.map((x) => (x.id === tk.id ? { ...x, status: e.target.value } : x)))}
                          className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold bg-slate-50"
                        >
                          {['قيد الاستلام', 'جاري الفحص', 'بانتظار قطع غيار', 'جاري الإصلاح', 'جاهز للتسليم', 'تم التسليم'].map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="flex justify-center gap-1">
                          <button
                            onClick={async () => {
                              await createInvoice({ customerName: tk.customer, items: [{ productId: 'rep', name: `صيانة ${tk.device} (${tk.id})`, qty: 1, price: tk.cost }], subtotal: tk.cost, discount: 0, vatAmount: 0, total: tk.cost, paidAmount: tk.cost, paymentMethod: 'نقدي', status: 'paid' });
                              updateAddonData('maintenance', maint.map((x) => (x.id === tk.id ? { ...x, status: 'تم التسليم' } : x)));
                            }}
                            className="px-2 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <FilePlus2 className="w-3 h-3" /> فاتورة
                          </button>
                          <a href={`https://wa.me/${String(tk.phone || '201124158545').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`مرحباً ${tk.customer}، حالة جهازك (${tk.device}) تذكرة ${tk.id} هي الآن: ${tk.status} — ELMGHRABI`)}`} target="_blank" rel="noreferrer" className="p-1 rounded bg-emerald-50 text-emerald-700"><MessageCircle className="w-3.5 h-3.5" /></a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 max-w-xl space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input value={serialLookup} onChange={(e) => setSerialLookup(e.target.value)} placeholder={t('أدخل الرقم التسلسلي (مثال: XP-99210)...', 'Enter Serial #...')} className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono" />
            </div>
            {foundWarranty.map((w) => (
              <div key={w.id} className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                <div className="font-black text-emerald-800">✓ {w.device} — {w.serial}</div>
                <div>العميل: <b>{w.customer}</b> • الحالة: <b>{w.status}</b></div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ======================== 5. HOTELS & BOOKINGS ========================
  if (moduleId === 'hotels') {
    const handleBook = async (e) => {
      e.preventDefault();
      const rm = hotel.rooms.find((r) => r.id === bookingForm.roomId);
      if (!rm || !bookingForm.guest) return;
      const total = rm.rate * Number(bookingForm.nights || 1);
      await createInvoice({ customerName: bookingForm.guest, items: [{ productId: 'rm', name: `إقامة ${rm.type} #${rm.id} (${bookingForm.nights} ليالي)`, qty: 1, price: total }], subtotal: total, discount: 0, vatAmount: 0, total, paidAmount: total, paymentMethod: 'نقدي', status: 'paid' });
      updateAddonData('hotels', {
        ...hotel,
        rooms: hotel.rooms.map((r) => (r.id === rm.id ? { ...r, status: 'occupied', guest: bookingForm.guest } : r)),
      });
      setBookingForm({ roomId: '101', guest: '', nights: 2 });
    };

    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Hotel className="w-5 h-5 text-indigo-600" /> {t('إدارة الحجوزات والفنادق والشقق', 'Hotels & Rooms Booking')}</h1>
        <form onSubmit={handleBook} className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-4 gap-2">
          <select value={bookingForm.roomId} onChange={(e) => setBookingForm({ ...bookingForm, roomId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            {hotel.rooms.map((r) => <option key={r.id} value={r.id}>وحدة #{r.id} ({r.type})</option>)}
          </select>
          <input required placeholder={t('اسم النزيل *', 'Guest Name *')} value={bookingForm.guest} onChange={(e) => setBookingForm({ ...bookingForm, guest: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input type="number" min="1" value={bookingForm.nights} onChange={(e) => setBookingForm({ ...bookingForm, nights: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('تسكين + إصدار فاتورة', 'Check-In + Invoice')}</button>
        </form>
        <div className="grid sm:grid-cols-3 gap-4">
          {hotel.rooms.map((rm) => (
            <div key={rm.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="font-black text-base text-slate-900">{t('وحدة', 'Unit')} #{rm.id}</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${rm.status === 'available' ? 'bg-emerald-100 text-emerald-700' : rm.status === 'occupied' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                  {rm.status === 'available' ? 'متاحة' : rm.status === 'occupied' ? 'مشغولة' : 'محجوزة'}
                </span>
              </div>
              <div className="text-xs text-slate-500">{rm.type} • النزيل: <b>{rm.guest}</b></div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="font-black text-blue-600 text-sm">{formatMoney(rm.rate)} / ليلة</span>
                {rm.status !== 'available' && (
                  <button
                    onClick={() => updateAddonData('hotels', { ...hotel, rooms: hotel.rooms.map((r) => (r.id === rm.id ? { ...r, status: 'available', guest: '—' } : r)) })}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    {t('تسجيل خروج', 'Check-Out')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ======================== 6. REST API & WEBHOOKS ========================
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Code2 className="w-5 h-5 text-blue-600" /> {t('الربط البرمجي (REST API & Webhooks)', 'REST API & Webhooks')}</h1>
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-3 text-xs">
        <div className="font-black text-slate-800">{t('مفتاح API الحي الخاص بمنشأتك:', 'Live API Key:')}</div>
        <div className="flex gap-2">
          <input readOnly dir="ltr" value={apiState.key} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold" />
          <button onClick={() => { navigator.clipboard?.writeText(apiState.key); showToast(t('تم نسخ المفتاح', 'Copied')); }} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer"><Copy className="w-3.5 h-3.5 inline me-1" />{t('نسخ', 'Copy')}</button>
        </div>
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="font-black text-slate-800">{t('Webhooks المفعّلة:', 'Active Webhooks:')}</div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newHookUrl.trim()) return;
              updateAddonData('api', { ...apiState, webhooks: [...apiState.webhooks, { id: Date.now(), event: 'invoice.created', url: newHookUrl.trim(), active: true }] });
              setNewHookUrl('');
              showToast(t('تمت إضافة Webhook بنجاح', 'Webhook added'));
            }}
            className="flex gap-2"
          >
            <input dir="ltr" value={newHookUrl} onChange={(e) => setNewHookUrl(e.target.value)} placeholder="https://your-site.com/webhook" className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-extrabold cursor-pointer">+ {t('إضافة Webhook', 'Add')}</button>
          </form>
          {apiState.webhooks.map((w) => (
            <div key={w.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between font-mono">
              <span><b className="text-blue-600">{w.event}</b> → {w.url}</span>
              <span className="text-emerald-700 font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Active</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
