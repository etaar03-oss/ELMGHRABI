import React, { useState, useMemo } from 'react';
import {
  Hotel,
  BedDouble,
  DollarSign,
  CalendarCheck2,
  Calendar,
  Sparkles,
  Ban,
  Ticket,
  BarChart3,
  Wifi,
  Settings,
  Plus,
  Trash2,
  Edit3,
  Printer,
  X,
  ArrowRightLeft,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { BulkPricingModal } from '../components/BulkPricingModal';

const HMS_TABS = [
  { id: 'dashboard', label: 'لوحة المتابعة', icon: Hotel },
  { id: 'rooms', label: 'غرفة او جناح', icon: BedDouble },
  { id: 'pricing', label: 'أسعار', icon: DollarSign },
  { id: 'bookings', label: 'الحجوزات', icon: CalendarCheck2 },
  { id: 'calendar', label: 'التقويم', icon: Calendar },
  { id: 'extras', label: 'إضافات', icon: Sparkles },
  { id: 'unavailables', label: 'غير متاح', icon: Ban },
  { id: 'coupons', label: 'القسائم', icon: Ticket },
  { id: 'reports', label: 'التقارير', icon: BarChart3 },
  { id: 'amenities', label: 'مرافق', icon: Wifi },
  { id: 'settings', label: 'إعدادات', icon: Settings },
];

export function HotelsTourismPage() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    contacts,
    createInvoice,
    settings,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const todayIso = new Date().toISOString().slice(0, 10);
  const [tab, setTab] = useState('dashboard');
  const [dashGuestTab, setDashGuestTab] = useState('arrivals'); // 'arrivals' | 'departures' | 'staying'

  // Granular Cash Cloud HMS Permissions (13 permissions)
  const SUB_HMS_PERMS = [
    'hms.rooms', 'hms.pricing', 'hms.unavailables', 'hms.extras', 'hms.coupons',
    'hms.booking_add', 'hms.booking_edit', 'hms.booking_delete', 'hms.amenities',
    'hms.settings', 'hms.payment_add', 'hms.payment_edit', 'hms.payment_delete',
  ];
  const hasAnyGranularHms = typeof hasPermission === 'function' && SUB_HMS_PERMS.some((p) => hasPermission(p));
  const canHms = (permId) =>
    isSuperAdmin ||
    isCompanyAdmin ||
    hasPermission?.(permId) ||
    (!hasAnyGranularHms && (hasPermission?.('hms.access') || hasPermission?.('module.hotels')));

  // Live collections from Firebase
  const rooms = addonData.hms_rooms || [];
  const bookings = addonData.hms_bookings || [];
  const extras = addonData.hms_extras || [];
  const unavailables = addonData.hms_unavailables || [];
  const coupons = addonData.hms_coupons || [];
  const amenities = addonData.hms_amenities || [];
  const customers = contacts.filter((c) => c.type === 'customer' || c.type === 'both');

  // Modals
  const [roomModal, setRoomModal] = useState(false);
  const [bulkRoomPricingOpen, setBulkRoomPricingOpen] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [roomForm, setRoomForm] = useState({
    typeName: '',
    roomNumbers: '101, 102',
    maxAdults: '2',
    maxChildren: '1',
    maxOccupancy: '3',
    pricePerNight: '1200',
    amenitiesText: 'Wi-Fi, تكييف, شاشة ذكية',
    description: '',
  });

  const [bookingModal, setBookingModal] = useState(false);
  const [editingBookingId, setEditingBookingId] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    bookingType: 'إقامة فندقية',
    tripDestination: '',
    passportNo: '',
    customerName: '',
    status: 'مؤكدة',
    checkIn: todayIso,
    checkOut: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    roomType: '',
    roomNumber: '101',
    adults: '2',
    children: '0',
    roomPrice: '1200',
    extraPrice: '0',
    couponCode: '',
    discount: '0',
    paidAmount: '0',
    paymentMethod: 'نقدي',
  });

  const [simpleModal, setSimpleModal] = useState(null); // 'extra' | 'unavailable' | 'coupon' | 'amenity' | null
  const [sForm, setSForm] = useState({ name: '', value: '', dateFrom: todayIso, dateTo: todayIso, note: '' });

  // Dashboard KPI Calculations
  const todayBooked = bookings.filter((b) => b.status === 'مؤكدة' && b.checkIn <= todayIso && b.checkOut >= todayIso).length;
  const todayPending = bookings.filter((b) => b.status === 'قيد الانتظار').length;
  const totalRoomUnits = rooms.reduce((s, r) => s + Math.max(1, String(r.roomNumbers || '1').split(',').filter(Boolean).length), 0);
  const availableToday = Math.max(0, totalRoomUnits - todayBooked);
  const arrivalsToday = bookings.filter((b) => b.checkIn === todayIso);
  const departuresToday = bookings.filter((b) => b.checkOut === todayIso);
  const totalRevenue = bookings.filter((b) => b.status !== 'ملغاة').reduce((s, b) => s + Number(b.total || 0), 0);
  const totalCollected = bookings.filter((b) => b.status !== 'ملغاة').reduce((s, b) => s + Number(b.paidAmount || 0), 0);

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    if (!roomForm.typeName.trim()) return;
    await saveAddonRecord('hms_rooms', {
      id: editingRoomId || `hmsr-${Date.now()}`,
      ...roomForm,
      maxAdults: Number(roomForm.maxAdults || 2),
      maxChildren: Number(roomForm.maxChildren || 0),
      maxOccupancy: Number(roomForm.maxOccupancy || 2),
      pricePerNight: Number(roomForm.pricePerNight || 0),
      createdAt: todayIso,
    });
    setRoomModal(false);
    setEditingRoomId(null);
    showToast(t('تم حفظ الغرفة / الجناح بنجاح', 'Room saved'));
  };

  const calcNights = (inDate, outDate) => {
    const d1 = new Date(inDate);
    const d2 = new Date(outDate);
    const diff = Math.round((d2 - d1) / 86400000);
    return Math.max(1, isNaN(diff) ? 1 : diff);
  };

  const handleSaveBooking = async (e) => {
    e.preventDefault();
    if (!bookingForm.customerName.trim()) return;
    const nights = calcNights(bookingForm.checkIn, bookingForm.checkOut);
    const total = Math.max(0, nights * Number(bookingForm.roomPrice || 0) + Number(bookingForm.extraPrice || 0) - Number(bookingForm.discount || 0));
    const paid = Number(bookingForm.paidAmount || 0);
    const existingBk = editingBookingId ? bookings.find((b) => b.id === editingBookingId) : null;
    await saveAddonRecord('hms_bookings', {
      id: editingBookingId || `hmsb-${Date.now()}`,
      bookingId: existingBk?.bookingId || `HMS-${String(Date.now()).slice(-5)}`,
      ...bookingForm,
      nights,
      total,
      paidAmount: paid,
      dueAmount: Math.max(0, total - paid),
      paymentStatus: paid >= total && total > 0 ? 'مدفوع' : paid > 0 ? 'جزئي' : 'مستحق',
      createdAt: existingBk?.createdAt || todayIso,
      createdBy: existingBk?.createdBy || user?.name || 'admin',
    });
    setBookingModal(false);
    setEditingBookingId(null);
    showToast(editingBookingId ? t('تم تحديث بيانات الحجز السياحي/الفندقي بنجاح', 'Booking updated') : t('تم تسجيل الحجز السياحي/الفندقي بنجاح', 'Booking saved'));
  };

  const handleConvertBookingToInvoice = async (b) => {
    await createInvoice({
      invoiceNumber: `HMS-INV-${String(Date.now()).slice(-5)}`,
      date: todayIso,
      customerName: b.customerName,
      branch: settings.branchName || 'الفرع الرئيسي',
      total: Number(b.total || 0),
      paidAmount: Number(b.paidAmount || 0),
      paymentMethod: b.paymentMethod || 'نقدي',
      status: Number(b.paidAmount || 0) >= Number(b.total || 0) ? 'paid' : 'partial',
      notes: `حجز فندقي ${b.bookingId} — ${b.roomType} (${b.roomNumber}) من ${b.checkIn} إلى ${b.checkOut}`,
      cashier: user?.name || 'admin',
      items: [{ name: `إقامة فندقية: ${b.roomType || 'غرفة'} (${b.nights || 1} ليلة)`, qty: b.nights || 1, price: Number(b.roomPrice || b.total || 0) }],
    });
    await saveAddonRecord('hms_bookings', { ...b, invoiced: true });
    showToast(t('تم تحويل الحجز الفندقي إلى فاتورة مبيعات فعلية بنجاح', 'Booking converted to invoice'));
  };

  return (
    <div className="space-y-4">
      {/* Top Horizontal Cash Cloud HMS Nav */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-2.5 shadow-xs no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Hotel className="w-5 h-5 text-blue-600" />
            {t('إدارة السياحة والفنادق والحجوزات (HMS)', 'Hotels & Tourism Management (HMS)')}
          </h1>
          <div className="flex items-center gap-2">
            {canHms('hms.booking_add') && (
              <button
                onClick={() => {
                  setEditingBookingId(null);
                  setBookingForm({
                    bookingType: 'إقامة فندقية',
                    tripDestination: '',
                    passportNo: '',
                    customerName: '',
                    status: 'مؤكدة',
                    checkIn: todayIso,
                    checkOut: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
                    roomType: rooms[0]?.typeName || 'غرفة فندقية',
                    roomNumber: '101',
                    adults: '2',
                    children: '0',
                    roomPrice: String(rooms[0]?.pricePerNight || 1200),
                    extraPrice: '0',
                    couponCode: '',
                    discount: '0',
                    paidAmount: '0',
                    paymentMethod: 'نقدي',
                  });
                  setBookingModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
              >
                <Plus className="w-4 h-4" />{t('إضافة حجز جديد', 'Add Booking')}
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2">
          {HMS_TABS.filter((tb) => {
            if (tb.id === 'rooms' && !canHms('hms.rooms')) return false;
            if (tb.id === 'pricing' && !canHms('hms.pricing')) return false;
            if (tb.id === 'unavailables' && !canHms('hms.unavailables')) return false;
            if (tb.id === 'extras' && !canHms('hms.extras')) return false;
            if (tb.id === 'coupons' && !canHms('hms.coupons')) return false;
            if (tb.id === 'amenities' && !canHms('hms.amenities')) return false;
            if (tb.id === 'settings' && !canHms('hms.settings')) return false;
            return true;
          }).map((tb) => (
            <button
              key={tb.id}
              onClick={() => setTab(tb.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition ${
                tab === tb.id ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <tb.icon className="w-3.5 h-3.5" />
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80"><div className="text-xs font-bold text-slate-500">الغرف او الاجنحة المحجوزة اليوم</div><div className="text-2xl font-black text-blue-700 mt-1">{todayBooked}</div></div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80"><div className="text-xs font-bold text-slate-500">الغرف او الاجنحة المعلقة اليوم</div><div className="text-2xl font-black text-amber-600 mt-1">{todayPending}</div></div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80"><div className="text-xs font-bold text-slate-500">الغرف او الاجنحة المتاحة اليوم</div><div className="text-2xl font-black text-emerald-700 mt-1">{availableToday}</div></div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80"><div className="text-xs font-bold text-slate-500">إجمالي إيرادات الحجوزات</div><div className="text-xl font-black text-slate-900 mt-1">{formatMoney(totalRevenue)}</div></div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              {[
                { id: 'arrivals', label: `الوافدين اليوم (${arrivalsToday.length})` },
                { id: 'departures', label: `المغادرون اليوم (${departuresToday.length})` },
                { id: 'staying', label: `كل الحجوزات (${bookings.length})` },
              ].map((tItem) => (
                <button key={tItem.id} onClick={() => setDashGuestTab(tItem.id)} className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${dashGuestTab === tItem.id ? 'gradient-brand-rtl text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {tItem.label}
                </button>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-start">معرف الحجز</th>
                    <th className="px-3 py-2.5 text-start">النزيل / العميل</th>
                    <th className="px-3 py-2.5 text-start">الغرفة / الجناح</th>
                    <th className="px-3 py-2.5 text-center">الدخول — المغادرة</th>
                    <th className="px-3 py-2.5 text-center">الحالة</th>
                    <th className="px-3 py-2.5 text-end">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(dashGuestTab === 'arrivals' ? arrivalsToday : dashGuestTab === 'departures' ? departuresToday : bookings).map((b) => (
                    <tr key={b.id}>
                      <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{b.bookingId}</td>
                      <td className="px-3 py-2.5 font-extrabold">{b.customerName}</td>
                      <td className="px-3 py-2.5">{b.roomType} ({b.roomNumber})</td>
                      <td className="px-3 py-2.5 text-center font-mono">{b.checkIn} → {b.checkOut}</td>
                      <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">{b.status}</span></td>
                      <td className="px-3 py-2.5 text-end font-black">{formatMoney(b.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. ROOMS & PRICING */}
      {(tab === 'rooms' || tab === 'pricing') && (
        <div className="space-y-3">
          <div className="flex flex-wrap justify-end gap-2 no-print">
            {(canHms('hms.pricing') || canHms('hms.rooms')) && (
              <button
                type="button"
                onClick={() => setBulkRoomPricingOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
              >
                <Tag className="w-4 h-4" />{t('تسعير جماعي للغرف', 'Bulk Room Pricing')}
              </button>
            )}
            <button onClick={() => { setEditingRoomId(null); setRoomModal(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Plus className="w-4 h-4" />{t('إضافة غرفة او جناح', 'Add Room / Suite')}
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">نوع الاقامة او الخدمة المقدمة</th>
                  <th className="px-3 py-3 text-start">أرقام الغرف / الأجنحة</th>
                  <th className="px-3 py-3 text-center">البالغين</th>
                  <th className="px-3 py-3 text-center">الأطفال</th>
                  <th className="px-3 py-3 text-center">أقصى إشغال</th>
                  <th className="px-3 py-3 text-end">السعر / الليلة</th>
                  <th className="px-3 py-3 text-center">خيار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rooms.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد غرف أو أجنحة مضافة بعد</td></tr>
                ) : (
                  rooms.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2.5 font-extrabold text-slate-900">{r.typeName}</td>
                      <td className="px-3 py-2.5 font-mono text-blue-600">{r.roomNumbers}</td>
                      <td className="px-3 py-2.5 text-center font-bold">{r.maxAdults}</td>
                      <td className="px-3 py-2.5 text-center font-bold">{r.maxChildren}</td>
                      <td className="px-3 py-2.5 text-center font-bold">{r.maxOccupancy}</td>
                      <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(r.pricePerNight)}</td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="inline-flex gap-1">
                          <button onClick={() => { setEditingRoomId(r.id); setRoomForm({ ...r }); setRoomModal(true); }} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button onClick={() => removeAddonRecord('hms_rooms', r.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. BOOKINGS & CALENDAR */}
      {(tab === 'bookings' || tab === 'calendar') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <div className="p-3 border-b border-slate-100 flex justify-between items-center no-print">
            <span className="font-black text-xs text-slate-800">{tab === 'calendar' ? 'جدول وتقويم الحجوزات الفندقية' : 'جميع الحجوزات الفندقية'}</span>
            <ExcelToolbar fileName="حجوزات-الفنادق" sheetName="الحجوزات" headers={['معرف الحجز', 'الإقامة', 'العميل', 'الدخول', 'المغادرة', 'الحالة', 'المبلغ الإجمالي', 'المدفوع', 'المستحق']} rows={bookings.map((b) => [b.bookingId, `${b.roomType} (${b.roomNumber})`, b.customerName, b.checkIn, b.checkOut, b.status, b.total, b.paidAmount, b.dueAmount])} />
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-start">معرف الحجز</th>
                <th className="px-3 py-3 text-start">الإقامة</th>
                <th className="px-3 py-3 text-start">العميل</th>
                <th className="px-3 py-3 text-center">التاريخ</th>
                <th className="px-3 py-3 text-center">الحالة</th>
                <th className="px-3 py-3 text-center">حالة الدفع</th>
                <th className="px-3 py-3 text-end">المبلغ الإجمالي</th>
                <th className="px-3 py-3 text-end">المدفوع</th>
                <th className="px-3 py-3 text-end">المستحق</th>
                <th className="px-3 py-3 text-center no-print">خيار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد حجوزات فندقية مسجلة</td></tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{b.bookingId}</td>
                    <td className="px-3 py-2.5 font-bold">
                      {b.roomType} (#{b.roomNumber})
                      {b.tripDestination && <div className="text-[10px] text-indigo-600 font-bold">{b.bookingType}: {b.tripDestination}</div>}
                    </td>
                    <td className="px-3 py-2.5 font-extrabold">{b.customerName}</td>
                    <td className="px-3 py-2.5 text-center font-mono">{b.checkIn} → {b.checkOut}</td>
                    <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">{b.status}</span></td>
                    <td className="px-3 py-2.5 text-center"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">{b.paymentStatus}</span></td>
                    <td className="px-3 py-2.5 text-end font-black">{formatMoney(b.total)}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-emerald-700">{formatMoney(b.paidAmount)}</td>
                    <td className="px-3 py-2.5 text-end font-bold text-rose-600">{formatMoney(b.dueAmount)}</td>
                    <td className="px-3 py-2.5 text-center no-print">
                      <div className="inline-flex gap-1">
                        {canHms('hms.booking_edit') && (
                          <button
                            onClick={() => {
                              setEditingBookingId(b.id);
                              setBookingForm({
                                bookingType: b.bookingType || 'إقامة فندقية',
                                tripDestination: b.tripDestination || '',
                                passportNo: b.passportNo || '',
                                customerName: b.customerName || '',
                                status: b.status || 'مؤكدة',
                                checkIn: b.checkIn || todayIso,
                                checkOut: b.checkOut || todayIso,
                                roomType: b.roomType || '',
                                roomNumber: b.roomNumber || '101',
                                adults: String(b.adults || '2'),
                                children: String(b.children || '0'),
                                roomPrice: String(b.roomPrice || 0),
                                extraPrice: String(b.extraPrice || 0),
                                couponCode: b.couponCode || '',
                                discount: String(b.discount || 0),
                                paidAmount: String(b.paidAmount || 0),
                                paymentMethod: b.paymentMethod || 'نقدي',
                              });
                              setBookingModal(true);
                            }}
                            title="تعديل الحجز / الدفعة"
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {!b.invoiced && canHms('hms.payment_add') && (
                          <button onClick={() => handleConvertBookingToInvoice(b)} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                            <ArrowRightLeft className="w-3 h-3" />فاتورة
                          </button>
                        )}
                        {canHms('hms.booking_delete') && (
                          <button onClick={() => removeAddonRecord('hms_bookings', b.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. EXTRAS / UNAVAILABLES / COUPONS / AMENITIES */}
      {['extras', 'unavailables', 'coupons', 'amenities'].includes(tab) && (() => {
        const colMap = { extras: 'hms_extras', unavailables: 'hms_unavailables', coupons: 'hms_coupons', amenities: 'hms_amenities' };
        const list = tab === 'extras' ? extras : tab === 'unavailables' ? unavailables : tab === 'coupons' ? coupons : amenities;
        return (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button onClick={() => { setSForm({ name: '', value: '', dateFrom: todayIso, dateTo: todayIso, note: '' }); setSimpleModal(tab); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                <Plus className="w-4 h-4" />{t('إضافة جديد', 'Add New')}
              </button>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-start">الاسم / الكود</th>
                    <th className="px-4 py-3 text-center">القيمة / السعر</th>
                    <th className="px-4 py-3 text-start">ملاحظات / الفترة</th>
                    <th className="px-4 py-3 text-center">خيار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {list.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد بيانات مضافة بعد</td></tr>
                  ) : (
                    list.map((it) => (
                      <tr key={it.id}>
                        <td className="px-4 py-3 font-extrabold">{it.name}</td>
                        <td className="px-4 py-3 text-center font-black text-emerald-700">{it.value || '—'}</td>
                        <td className="px-4 py-3 text-slate-500">{it.note || `${it.dateFrom || ''} ${it.dateTo ? `→ ${it.dateTo}` : ''}`}</td>
                        <td className="px-4 py-3 text-center">
                          <button onClick={() => removeAddonRecord(colMap[tab], it.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* 5. REPORTS & SETTINGS */}
      {tab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-black text-sm text-slate-900">تقارير الإشغال والإيرادات الفندقية</h2>
            <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print"><Printer className="w-3.5 h-3.5 inline me-1" />طباعة</button>
          </div>
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100"><div className="font-bold text-blue-700">إجمالي الحجوزات</div><div className="text-2xl font-black text-blue-900 mt-1">{bookings.length}</div></div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100"><div className="font-bold text-emerald-700">إجمالي المحصل</div><div className="text-2xl font-black text-emerald-900 mt-1">{formatMoney(totalCollected)}</div></div>
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-100"><div className="font-bold text-rose-700">المستحق على النزلاء</div><div className="text-2xl font-black text-rose-900 mt-1">{formatMoney(Math.max(0, totalRevenue - totalCollected))}</div></div>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 max-w-xl space-y-3 text-xs">
          <div className="font-black text-sm text-slate-900">إعدادات إدارة السياحة والفنادق (HMS)</div>
          <p className="text-slate-500">يتم ربط جميع الحجوزات الفندقية تلقائياً بسجل فواتير المبيعات والحسابات المالية للفرع الرئيسي.</p>
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 font-bold text-emerald-800">حالة الموديول: مفعل ومتزامن مع قاعدة البيانات السحابية ✓</div>
        </div>
      )}

      {/* Room Modal */}
      {roomModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingRoomId ? 'تعديل غرفة / جناح' : 'إضافة غرفة او جناح جديد'}</h3>
              <button onClick={() => setRoomModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveRoom} className="space-y-3 text-xs">
              <input required placeholder="نوع الاقامة او الخدمة المقدمة (مثال: جناح ملكي / غرفة ديلوكس) *" value={roomForm.typeName} onChange={(e) => setRoomForm({ ...roomForm, typeName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <input placeholder="أرقام الغرف مفصولة بفاصلة (مثال: 101, 102, 103)" value={roomForm.roomNumbers} onChange={(e) => setRoomForm({ ...roomForm, roomNumbers: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              <div className="grid grid-cols-3 gap-2">
                <input type="number" placeholder="البالغين" value={roomForm.maxAdults} onChange={(e) => setRoomForm({ ...roomForm, maxAdults: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-center" />
                <input type="number" placeholder="الأطفال" value={roomForm.maxChildren} onChange={(e) => setRoomForm({ ...roomForm, maxChildren: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-center" />
                <input type="number" placeholder="أقصى إشغال" value={roomForm.maxOccupancy} onChange={(e) => setRoomForm({ ...roomForm, maxOccupancy: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-center" />
              </div>
              <input type="number" required placeholder="سعر الليلة *" value={roomForm.pricePerNight} onChange={(e) => setRoomForm({ ...roomForm, pricePerNight: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
              <textarea rows={2} placeholder="الوصف والمرافق..." value={roomForm.description} onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setRoomModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button><button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {bookingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingBookingId ? 'تعديل الحجز والدفعة' : 'إضافة حجز سياحي / فندقي جديد'}</h3>
              <button onClick={() => setBookingModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveBooking} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <select value={bookingForm.bookingType} onChange={(e) => setBookingForm({ ...bookingForm, bookingType: e.target.value })} className="px-2.5 py-2 rounded-xl border border-slate-200 font-bold bg-indigo-50/40">
                  <option value="إقامة فندقية">إقامة فندقية</option>
                  <option value="باقة سياحية وسفر">باقة سياحية / سفر</option>
                  <option value="حجز طيران / تأشيرة">طيران / تأشيرة</option>
                </select>
                <input placeholder="الوجهة / برنامج الرحلة (اختياري)" value={bookingForm.tripDestination} onChange={(e) => setBookingForm({ ...bookingForm, tripDestination: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                <input placeholder="رقم الجواز / المستند" value={bookingForm.passportNo} onChange={(e) => setBookingForm({ ...bookingForm, passportNo: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input required list="hms-custs" placeholder="اسم النزيل / العميل *" value={bookingForm.customerName} onChange={(e) => setBookingForm({ ...bookingForm, customerName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                <datalist id="hms-custs">{customers.map((c) => <option key={c.id} value={c.name} />)}</datalist>
                <select value={bookingForm.status} onChange={(e) => setBookingForm({ ...bookingForm, status: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="مؤكدة">مؤكدة</option>
                  <option value="قيد الانتظار">قيد الانتظار</option>
                  <option value="ملغاة">ملغاة</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="block font-bold text-slate-500 mb-1">تاريخ الوصول:</label><input type="date" value={bookingForm.checkIn} onChange={(e) => setBookingForm({ ...bookingForm, checkIn: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
                <div><label className="block font-bold text-slate-500 mb-1">تاريخ المغادرة:</label><input type="date" value={bookingForm.checkOut} onChange={(e) => setBookingForm({ ...bookingForm, checkOut: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="نوع الغرفة / الجناح" value={bookingForm.roomType} onChange={(e) => setBookingForm({ ...bookingForm, roomType: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                <input placeholder="رقم الغرفة" value={bookingForm.roomNumber} onChange={(e) => setBookingForm({ ...bookingForm, roomNumber: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="block font-bold text-slate-500 mb-1">سعر الليلة:</label><input type="number" value={bookingForm.roomPrice} onChange={(e) => setBookingForm({ ...bookingForm, roomPrice: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" /></div>
                <div><label className="block font-bold text-slate-500 mb-1">الإضافات:</label><input type="number" value={bookingForm.extraPrice} onChange={(e) => setBookingForm({ ...bookingForm, extraPrice: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" /></div>
                <div><label className="block font-bold text-slate-500 mb-1">الخصم:</label><input type="number" value={bookingForm.discount} onChange={(e) => setBookingForm({ ...bookingForm, discount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" /></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="block font-bold text-slate-500 mb-1">الدفعة المقدمة (اختياري):</label><input type="number" value={bookingForm.paidAmount} onChange={(e) => setBookingForm({ ...bookingForm, paidAmount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" /></div>
                <div>
                  <label className="block font-bold text-slate-500 mb-1">طريقة الدفع:</label>
                  <select value={bookingForm.paymentMethod} onChange={(e) => setBookingForm({ ...bookingForm, paymentMethod: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="نقدي">نقدي</option>
                    <option value="بطاقة / شبكة">بطاقة / شبكة</option>
                    <option value="تحويل بنكي">تحويل بنكي</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setBookingModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button><button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ الحجز</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Simple Modal for Extras / Coupons / Amenities / Unavailables */}
      {simpleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-sm">إضافة سجل جديد</h3>
              <button onClick={() => setSimpleModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="الاسم / الرمز *" value={sForm.name} onChange={(e) => setSForm({ ...sForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <input placeholder="السعر / نسبة الخصم (اختياري)" value={sForm.value} onChange={(e) => setSForm({ ...sForm, value: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <input placeholder="ملاحظة" value={sForm.note} onChange={(e) => setSForm({ ...sForm, note: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <button
              onClick={async () => {
                if (!sForm.name.trim()) return;
                const colMap = { extras: 'hms_extras', unavailables: 'hms_unavailables', coupons: 'hms_coupons', amenities: 'hms_amenities' };
                await saveAddonRecord(colMap[simpleModal], { id: `hmss-${Date.now()}`, ...sForm });
                setSimpleModal(null);
                showToast('تم الحفظ بنجاح');
              }}
              className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer"
            >
              حفظ
            </button>
          </div>
        </div>
      )}

      <BulkPricingModal
        open={bulkRoomPricingOpen}
        onClose={() => setBulkRoomPricingOpen(false)}
        titleAr="التسعير الجماعي للغرف والأجنحة الفندقية"
        titleEn="Bulk Hotel Rooms & Suites Pricing"
        items={rooms || []}
        priceFields={[
          { key: 'pricePerNight', labelAr: 'سعر الليلة', labelEn: 'Price Per Night' },
        ]}
        getName={(r) => r?.typeName || 'غرفة / جناح'}
        getCategory={(r) => (r?.roomNumbers ? `أرقام: ${r.roomNumbers}` : 'فندق')}
        onApplyBatch={async (updatedRooms) => {
          for (const r of updatedRooms) {
            await saveAddonRecord('hms_rooms', { ...r, updatedAt: new Date().toISOString() });
          }
          return updatedRooms.length;
        }}
      />
    </div>
  );
}
