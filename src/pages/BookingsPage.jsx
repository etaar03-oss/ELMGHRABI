import React, { useState, useMemo, useEffect } from 'react';
import {
  CalendarCheck2,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Receipt,
  Settings,
  Plus,
  Trash2,
  Printer,
  Download,
  Search,
  ChevronRight,
  ChevronLeft,
  UserPlus,
  X,
  ArrowRightLeft,
  Sliders,
  MessageCircle,
  MapPin,
  BedDouble,
  Users,
  Edit3,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InvoiceReceiptModal } from '../components/InvoiceReceiptModal';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { getBranchScope } from '../utils/branchAccess';

const BOOKING_STATUSES = [
  { id: 'new', ar: 'جديد', en: 'New', color: 'bg-sky-100 text-sky-700 border-sky-200', dot: '#0ea5e9' },
  { id: 'pending', ar: 'بانتظار التأكيد', en: 'Pending', color: 'bg-amber-100 text-amber-800 border-amber-200', dot: '#f59e0b' },
  { id: 'waiting', ar: 'قيد الانتظار', en: 'Waiting', color: 'bg-orange-100 text-orange-800 border-orange-200', dot: '#f97316' },
  { id: 'confirmed', ar: 'مؤكد', en: 'Confirmed', color: 'bg-blue-100 text-blue-700 border-blue-200', dot: '#1d8cf8' },
  { id: 'booked', ar: 'حجز', en: 'Booked', color: 'bg-cyan-100 text-cyan-800 border-cyan-200', dot: '#06b6d4' },
  { id: 'completed', ar: 'منجز', en: 'Completed', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: '#10b981' },
  { id: 'cancelled', ar: 'ألغيت', en: 'Cancelled', color: 'bg-rose-100 text-rose-700 border-rose-200', dot: '#ef4444' },
  { id: 'invoiced', ar: 'تم تحويله لفاتورة', en: 'Invoiced', color: 'bg-indigo-100 text-indigo-700 border-indigo-200', dot: '#6366f1' },
];

const DEFAULT_BOOKING_SETTINGS = {
  linkToSalesOrders: true,
  autoCreateSalesOrder: true,
  allowConvertToInvoice: true,
  preventDuplicateInvoice: true,
  showOrdersTab: true,
  showInvoicesTab: true,
  defaultBookingStatus: 'confirmed',
  defaultOrderStatus: 'ordered',
  printFooterText: 'شكراً لحجزكم معنا — نتشرف بخدمتكم دائماً.',
  menuLabel: 'حجوزات',
  menuOrder: 65,
  menuIcon: 'calendar-check',
  menuGradient: true,
  menuColorStart: '#05b874',
  menuColorEnd: '#0ea5e9',
};

const HOURS_SLOTS = Array.from({ length: 16 }, (_, i) => i + 8); // 08:00 -> 23:00

export function BookingsPage() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    contacts,
    products,
    staffMembers,
    settings,
    plans,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    saveContact,
    createInvoice,
    invoices,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const customers = useMemo(() => contacts.filter((c) => c.type === 'customer'), [contacts]);
  const branches = useMemo(() => {
    if (Array.isArray(settings?.branches) && settings.branches.length > 0) {
      return settings.branches.map((b) => (typeof b === 'string' ? b : b.name || 'الفرع الرئيسي (BL0001)'));
    }
    return [settings?.branchName || 'الفرع الرئيسي (BL0001)'];
  }, [settings]);

  // Persisted booking records, resources (tables/suites/rooms), & service staff from Firebase
  const rawRecords = addonData?.bookings || [];
  const savedConfigRecord = rawRecords.find((r) => r.id === 'bookings-module-settings');
  const allBookings = useMemo(
    () => rawRecords.filter((r) => r.id !== 'bookings-module-settings'),
    [rawRecords]
  );

  const savedBookingResources = useMemo(() => addonData?.booking_resources || [], [addonData?.booking_resources]);
  const hotelRooms = useMemo(() => addonData?.hms_rooms || [], [addonData?.hms_rooms]);
  const allResources = useMemo(() => {
    const combined = [...savedBookingResources];
    hotelRooms.forEach((rm) => {
      const label = rm.name || `غرفة ${rm.roomNumber || rm.id}`;
      if (!combined.some((x) => x.name === label)) {
        combined.push({
          id: `hms-${rm.id}`,
          type: rm.roomType?.includes('جناح') ? 'جناح' : 'غرفة',
          name: label,
          branch: rm.branch || branches[0] || 'الفرع الرئيسي (BL0001)',
          capacity: rm.capacity || '2',
          description: rm.floor ? `الدور ${rm.floor}` : 'مرتبط من الفنادق',
          fromHotels: true,
        });
      }
    });
    return combined;
  }, [savedBookingResources, hotelRooms, branches]);

  const savedBookingStaff = useMemo(() => addonData?.booking_staff || [], [addonData?.booking_staff]);
  const allServiceStaff = useMemo(() => {
    const map = new Map();
    savedBookingStaff.forEach((s) => {
      if (s?.name) map.set(s.name, s);
    });
    (staffMembers || []).forEach((st) => {
      const nm = st.name || st.email;
      if (nm && !map.has(nm)) {
        map.set(nm, {
          id: `sys-${st.id}`,
          name: nm,
          role: st.role || 'طاقم خدمة',
          phone: st.phone || '',
          branch: st.branch || branches[0] || '',
          fromUsers: true,
        });
      }
    });
    return Array.from(map.values());
  }, [savedBookingStaff, staffMembers, branches]);

  const [modSettings, setModSettings] = useState(DEFAULT_BOOKING_SETTINGS);
  useEffect(() => {
    if (savedConfigRecord?.config) {
      setModSettings({ ...DEFAULT_BOOKING_SETTINGS, ...savedConfigRecord.config });
    }
  }, [savedConfigRecord]);

  const [showSidebarStyle, setShowSidebarStyle] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | bookings | orders | invoices | settings
  const [branchFilter, setBranchFilter] = useState('all');
  const [calView, setCalView] = useState('month'); // month | week | day | list
  const [calCursor, setCalCursor] = useState(new Date());
  const [pageSize, setPageSize] = useState(25);

  // Filters for Bookings / Orders / Invoices tabs
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCustomer, setFilterCustomer] = useState('all');
  const [filterPhone, setFilterPhone] = useState('');
  const [filterHasOrder, setFilterHasOrder] = useState('all');
  const [filterHasInvoice, setFilterHasInvoice] = useState('all');
  const [searchQ, setSearchQ] = useState('');

  // Orders & Invoices tab filters
  const [ordFrom, setOrdFrom] = useState('');
  const [ordTo, setOrdTo] = useState('');
  const [ordSearch, setOrdSearch] = useState('');
  const [invFrom, setInvFrom] = useState('');
  const [invTo, setInvTo] = useState('');
  const [invSearch, setInvSearch] = useState('');

  // Add / Edit Booking Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [showNoteBox, setShowNoteBox] = useState(false);

  const nowIsoLocal = (addHours = 0) => {
    const d = new Date(Date.now() + addHours * 3600 * 1000);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };

  const [formBranch, setFormBranch] = useState(branches[0] || 'الفرع الرئيسي (BL0001)');
  const [formCustomerId, setFormCustomerId] = useState('walk-in');
  const [formTable, setFormTable] = useState('');
  const [formCorrespondent, setFormCorrespondent] = useState('');
  const [formStatus, setFormStatus] = useState('confirmed');
  const [formStart, setFormStart] = useState(() => nowIsoLocal(0));
  const [formEnd, setFormEnd] = useState(() => nowIsoLocal(2));
  const [formNote, setFormNote] = useState('');
  const [formSendNotify, setFormSendNotify] = useState(true);
  const [formItems, setFormItems] = useState([{ productId: '', name: '', qty: 1, price: 0 }]);

  // Quick Add Customer, Resource (Table/Suite/Room) & Service Staff Modals
  const [showQuickCustomer, setShowQuickCustomer] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');

  const [showQuickResource, setShowQuickResource] = useState(false);
  const [resForm, setResForm] = useState({ type: 'طاولة', name: '', branch: branches[0] || '', capacity: '4', description: '' });
  const [resTypeFilter, setResTypeFilter] = useState('all');

  const [showQuickStaff, setShowQuickStaff] = useState(false);
  const [staffForm, setStaffForm] = useState({ name: '', role: 'كابتن صالة / استقبال', phone: '', branch: branches[0] || '' });

  // Quick Booking Detail Popover Modal (when clicking a booking on Calendar or Today's list)
  const [inspectBooking, setInspectBooking] = useState(null);
  const [receiptInvoice, setReceiptInvoice] = useState(null);

  const {
    showBranchFilter,
    canViewAllBranches,
    scopedBranchesList,
    effectiveBranchFilter,
    matchesBranch,
  } = getBranchScope({
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    allBranches: branches,
    requestedBranch: branchFilter,
  });

  const canViewAllBookings = isSuperAdmin || isCompanyAdmin || hasPermission?.('bookings.view_all') || !hasPermission?.('bookings.view_own');
  const bookings = useMemo(() => {
    let list =
      canViewAllBranches && effectiveBranchFilter === 'all'
        ? allBookings
        : allBookings.filter((b) => matchesBranch(b.branch));
    if (!canViewAllBookings && user) {
      const myName = String(user.displayName || user.username || user.name || '').trim().toLowerCase();
      list = list.filter((b) => !b.correspondent || String(b.correspondent).trim().toLowerCase() === myName || b.createdByUid === user.uid);
    }
    return list;
  }, [allBookings, effectiveBranchFilter, canViewAllBranches, canViewAllBookings, user]);

  const openNewBookingModal = (presetDateStr = null, presetHour = null, presetTableName = '') => {
    setEditingBooking(null);
    setFormBranch(branchFilter !== 'all' ? branchFilter : branches[0] || 'الفرع الرئيسي (BL0001)');
    setFormCustomerId('walk-in');
    setFormTable(presetTableName || '');
    setFormCorrespondent('');
    setFormStatus(modSettings.defaultBookingStatus || 'confirmed');
    if (presetDateStr) {
      const hStart = presetHour != null ? String(presetHour).padStart(2, '0') : '12';
      const hEnd = presetHour != null ? String(Math.min(23, presetHour + 2)).padStart(2, '0') : '14';
      setFormStart(`${presetDateStr}T${hStart}:00`);
      setFormEnd(`${presetDateStr}T${hEnd}:00`);
    } else {
      setFormStart(nowIsoLocal(0));
      setFormEnd(nowIsoLocal(2));
    }
    setFormNote('');
    setShowNoteBox(false);
    setFormSendNotify(true);
    setFormItems([{ productId: '', name: '', qty: 1, price: 0 }]);
    setShowAddModal(true);
  };

  const openEditBookingModal = (bk) => {
    setInspectBooking(null);
    setEditingBooking(bk);
    setFormBranch(bk.branch || branches[0]);
    setFormCustomerId(bk.customerId || 'walk-in');
    setFormTable(bk.tableName || '');
    setFormCorrespondent(bk.correspondent || '');
    setFormStatus(bk.status || 'confirmed');
    setFormStart(bk.startTime || nowIsoLocal(0));
    setFormEnd(bk.endTime || nowIsoLocal(2));
    setFormNote(bk.note || '');
    setShowNoteBox(Boolean(bk.note));
    setFormSendNotify(Boolean(bk.sendNotify));
    setFormItems(
      bk.items && bk.items.length > 0
        ? bk.items
        : [{ productId: '', name: '', qty: 1, price: 0 }]
    );
    setShowAddModal(true);
  };

  const handleQuickAddCustomer = async (e) => {
    e.preventDefault();
    if (!qcName.trim()) return;
    const saved = await saveContact({
      type: 'customer',
      name: qcName.trim(),
      phone: qcPhone.trim(),
      balance: 0,
    });
    if (saved?.id) setFormCustomerId(saved.id);
    setQcName('');
    setQcPhone('');
    setShowQuickCustomer(false);
  };

  const formTotal = formItems.reduce((s, r) => s + Number(r.qty || 0) * Number(r.price || 0), 0);

  const handleSaveBooking = async (e) => {
    e.preventDefault();
    const validItems = formItems.filter((i) => (i.name || '').trim() !== '');
    if (validItems.length === 0) {
      showToast(t('يرجى إضافة صنف أو خدمة واحدة على الأقل (أصناف الطلبية إجباري)', 'Please add at least one item/service'), 'info');
      return;
    }
    const cust = customers.find((c) => c.id === formCustomerId);
    const id = editingBooking?.id || `bk-${Date.now()}`;
    const bookingNo = editingBooking?.bookingNo || `BK-${String(allBookings.length + 1001)}`;
    const shouldCreateOrder = modSettings.linkToSalesOrders && modSettings.autoCreateSalesOrder && validItems.length > 0;
    const orderNo = editingBooking?.orderNo || (shouldCreateOrder ? `SO-${String(allBookings.length + 2001)}` : '');

    const payload = {
      id,
      bookingNo,
      orderNo,
      orderStatus: editingBooking?.orderStatus || (orderNo ? modSettings.defaultOrderStatus : ''),
      invoiceId: editingBooking?.invoiceId || '',
      invoiceNo: editingBooking?.invoiceNo || '',
      invoicePaymentStatus: editingBooking?.invoicePaymentStatus || '',
      source: 'bookings_module',
      branch: formBranch,
      customerId: formCustomerId,
      customerName: cust ? cust.name : t('عميل نقدي', 'Walk-In Customer'),
      customerPhone: cust?.phone || '',
      tableName: formTable.trim() || t('طاولة / جناح عام', 'General Table / Suite'),
      correspondent: formCorrespondent,
      status: formStatus,
      startTime: formStart,
      endTime: formEnd,
      date: formStart.slice(0, 10),
      note: formNote,
      sendNotify: formSendNotify,
      items: validItems.map((i) => ({
        productId: i.productId || '',
        name: i.name,
        qty: Number(i.qty || 1),
        price: Number(i.price || 0),
      })),
      total: formTotal,
      createdAt: editingBooking?.createdAt || new Date().toISOString().slice(0, 10),
    };

    await saveAddonRecord('bookings', payload);
    setShowAddModal(false);
    showToast(
      editingBooking
        ? t(`تم تحديث الحجز ${bookingNo}`, `Booking ${bookingNo} updated`)
        : t(`تم حفظ الحجز ${bookingNo}${orderNo ? ` وإنشاء الطلبية ${orderNo}` : ''} بنجاح`, `Booking ${bookingNo} saved`)
    );
  };

  const handleInlineStatusChange = async (bk, nextStatus) => {
    const updated = { ...bk, status: nextStatus };
    await saveAddonRecord('bookings', updated);
    if (inspectBooking?.id === bk.id) setInspectBooking(updated);
  };

  const handleOrderStatusChange = async (bk, nextOrderStatus) => {
    await saveAddonRecord('bookings', { ...bk, orderStatus: nextOrderStatus });
  };

  const handleConvertToInvoice = async (bk) => {
    if (!modSettings.allowConvertToInvoice) {
      showToast(t('تحويل الحجز لفاتورة معطل من إعدادات الموديول', 'Convert to invoice is disabled in settings'), 'info');
      return;
    }
    if (modSettings.preventDuplicateInvoice && bk.invoiceNo) {
      showToast(t(`تم تحويل هذا الحجز مسبقاً إلى فاتورة رقم ${bk.invoiceNo}`, `Already converted to ${bk.invoiceNo}`), 'info');
      return;
    }
    try {
      const createdInv = await createInvoice({
        date: new Date().toISOString().slice(0, 10),
        customerId: bk.customerId || 'walk-in',
        customerName: bk.customerName || t('عميل نقدي', 'Walk-In Customer'),
        customerPhone: bk.customerPhone || '',
        branchName: bk.branch || settings.branchName || 'الفرع الرئيسي (BL0001)',
        source: 'bookings_module',
        bookingNo: bk.bookingNo || '',
        orderNo: bk.orderNo || '',
        items: (bk.items || []).map((i) => ({
          productId: i.productId || `srv-${Date.now()}`,
          name: i.name || 'خدمة حجز',
          qty: Number(i.qty || 1),
          price: Number(i.price || 0),
        })),
        subtotal: Number(bk.total || 0),
        discount: 0,
        vatAmount: 0,
        total: Number(bk.total || 0),
        paidAmount: Number(bk.total || 0),
        paymentMethod: 'نقدي',
        sellNote: `${t('محوّل من حجز رقم', 'Converted from Booking')} ${bk.bookingNo || ''} — ${modSettings.printFooterText || ''}`,
        status: 'paid',
      });

      await saveAddonRecord('bookings', {
        ...bk,
        status: 'invoiced',
        orderStatus: 'completed',
        invoiceId: createdInv.id,
        invoiceNo: createdInv.invoiceNumber,
        invoicePaymentStatus: 'paid',
      });
      setInspectBooking(null);
      setReceiptInvoice(createdInv);
      showToast(
        t(
          `تم تحويل الحجز وحفظ الفاتورة ${createdInv.invoiceNumber} في المبيعات وتبويب الفواتير بنجاح!`,
          `Converted & saved invoice ${createdInv.invoiceNumber}!`
        )
      );
    } catch (err) {
      console.error('Convert booking to invoice error:', err);
      showToast(
        t(`تعذر حفظ الفاتورة: ${err?.message || 'حاول مرة أخرى'}`, `Failed to save invoice`),
        'error'
      );
    }
  };

  const printBookingSlip = (bk) => {
    const win = window.open('', '_blank', 'width=440,height=640');
    if (!win) return;
    const rowsHtml = (bk.items || [])
      .map(
        (i) =>
          `<tr><td style="padding:4px 0;text-align:right">${i.name}</td><td style="text-align:center">${i.qty}</td><td style="text-align:left">${formatMoney(
            Number(i.qty) * Number(i.price)
          )}</td></tr>`
      )
      .join('');
    win.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" /><title>${bk.bookingNo}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;padding:16px;font-size:12px;color:#000}.c{text-align:center}.r{display:flex;justify-content:space-between;margin:3px 0}.d{border-top:1px dashed #000;margin:8px 0}table{width:100%;border-collapse:collapse}th{border-bottom:1px solid #000;padding:4px 0}</style>
      </head><body>
      <div class="c"><h3 style="margin:0">${settings.businessName || 'المغــــــربي كلاود'}</h3><div>إيصال حجز رقم ${bk.bookingNo}</div></div>
      <div class="d"></div>
      <div class="r"><span>العميل:</span><b>${bk.customerName}</b></div>
      ${bk.customerPhone ? `<div class="r"><span>الموبايل:</span><b>${bk.customerPhone}</b></div>` : ''}
      <div class="r"><span>الطاولة / الجناح:</span><b>${bk.tableName}</b></div>
      <div class="r"><span>يبدأ:</span><b>${(bk.startTime || '').replace('T', ' ')}</b></div>
      <div class="r"><span>ينتهي:</span><b>${(bk.endTime || '').replace('T', ' ')}</b></div>
      <div class="r"><span>الفرع:</span><span>${bk.branch}</span></div>
      <div class="r"><span>القائم بالطباعة:</span><b>${user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير'}</b></div>
      ${bk.orderNo ? `<div class="r"><span>رقم الطلبية:</span><b>${bk.orderNo}</b></div>` : ''}
      <div class="d"></div>
      <table><thead><tr><th style="text-align:right">الصنف / الخدمة</th><th>ك</th><th style="text-align:left">المجموع</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <div class="d"></div>
      <div class="r" style="font-size:14px;font-weight:900"><span>الإجمالي:</span><span>${formatMoney(bk.total)}</span></div>
      ${bk.note ? `<div style="margin-top:6px">ملاحظة: ${bk.note}</div>` : ''}
      <div class="d"></div>
      <div class="c" style="font-size:11px">${modSettings.printFooterText || ''}</div>
      <script>window.onload=()=>setTimeout(()=>window.print(),300);</script></body></html>`);
    win.document.close();
  };

  const shareBookingWhatsApp = (bk) => {
    const phoneClean = (bk.customerPhone || '').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(
      `تأكيد حجز من ${settings.businessName || 'المغــــــربي كلاود'}\n` +
        `رقم الحجز: ${bk.bookingNo}\n` +
        `العميل: ${bk.customerName}\n` +
        `الطاولة / الجناح: ${bk.tableName}\n` +
        `يبدأ: ${(bk.startTime || '').replace('T', ' ')}\n` +
        `ينتهي: ${(bk.endTime || '').replace('T', ' ')}\n` +
        `الإجمالي: ${formatMoney(bk.total)}`
    );
    window.open(
      phoneClean ? `https://wa.me/${phoneClean}?text=${msg}` : `https://wa.me/?text=${msg}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await saveAddonRecord('bookings', {
      id: 'bookings-module-settings',
      config: modSettings,
    });
    showToast(t('تم حفظ إعدادات موديول الحجوزات بنجاح', 'Bookings settings saved'));
  };

  // --- 8 KPIs ---
  const todayStr = new Date().toISOString().slice(0, 10);
  const nowObj = new Date();
  const weekAgo = new Date(nowObj.getTime() - 7 * 86400000).toISOString().slice(0, 10);
  const monthPrefix = todayStr.slice(0, 7);

  const kpis = useMemo(() => {
    const todayList = bookings.filter((b) => (b.date || '').slice(0, 10) === todayStr);
    const weekList = bookings.filter((b) => (b.date || '') >= weekAgo && (b.date || '') <= todayStr);
    const monthList = bookings.filter((b) => (b.date || '').startsWith(monthPrefix));
    const pendingList = bookings.filter((b) => b.status === 'pending' || b.status === 'waiting');
    const confirmedList = bookings.filter((b) => b.status === 'confirmed' || b.status === 'booked');
    const cancelledList = bookings.filter((b) => b.status === 'cancelled');
    const ordersList = bookings.filter((b) => Boolean(b.orderNo));
    const invoicesList = bookings.filter((b) => Boolean(b.invoiceNo));
    return {
      todayCount: todayList.length,
      todayList,
      weekCount: weekList.length,
      monthCount: monthList.length,
      pendingCount: pendingList.length,
      confirmedCount: confirmedList.length,
      cancelledCount: cancelledList.length,
      ordersCount: ordersList.length,
      ordersAmount: ordersList.reduce((s, b) => s + Number(b.total || 0), 0),
      invoicesCount: invoicesList.length,
      invoicesAmount: invoicesList.reduce((s, b) => s + Number(b.total || 0), 0),
    };
  }, [bookings, todayStr, weekAgo, monthPrefix]);

  // Filtered Lists for Tabs 2, 3, 4
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (dateFrom && (b.date || '') < dateFrom) return false;
      if (dateTo && (b.date || '') > dateTo) return false;
      if (filterStatus !== 'all' && b.status !== filterStatus) return false;
      if (filterCustomer !== 'all' && b.customerId !== filterCustomer) return false;
      if (filterPhone.trim() && !(b.customerPhone || '').includes(filterPhone.trim())) return false;
      if (filterHasOrder === 'yes' && !b.orderNo) return false;
      if (filterHasOrder === 'no' && b.orderNo) return false;
      if (filterHasInvoice === 'yes' && !b.invoiceNo) return false;
      if (filterHasInvoice === 'no' && b.invoiceNo) return false;
      if (searchQ.trim()) {
        const q = searchQ.trim().toLowerCase();
        const hay = `${b.bookingNo} ${b.orderNo} ${b.invoiceNo} ${b.customerName} ${b.customerPhone} ${b.tableName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, dateFrom, dateTo, filterStatus, filterCustomer, filterPhone, filterHasOrder, filterHasInvoice, searchQ]);

  const filteredOrders = useMemo(() => {
    return bookings.filter((b) => {
      if (!b.orderNo) return false;
      if (ordFrom && (b.date || '') < ordFrom) return false;
      if (ordTo && (b.date || '') > ordTo) return false;
      if (ordSearch.trim()) {
        const q = ordSearch.trim().toLowerCase();
        if (!`${b.orderNo} ${b.bookingNo} ${b.customerName} ${b.customerPhone}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [bookings, ordFrom, ordTo, ordSearch]);

  const filteredInvoices = useMemo(() => {
    // Combine bookings with invoiceNo + actual saved invoices from bookings_module (deduplicated)
    const map = new Map();
    bookings
      .filter((b) => Boolean(b.invoiceNo))
      .forEach((b) => {
        map.set(b.invoiceNo, {
          id: b.id,
          invoiceNo: b.invoiceNo,
          bookingNo: b.bookingNo || '—',
          orderNo: b.orderNo || '—',
          customerId: b.customerId || 'walk-in',
          customerName: b.customerName,
          customerPhone: b.customerPhone || '',
          date: b.date,
          total: b.total,
          items: b.items || [],
        });
      });
    (invoices || [])
      .filter((inv) => inv.source === 'bookings_module' || Boolean(inv.bookingNo))
      .forEach((inv) => {
        if (!map.has(inv.invoiceNumber)) {
          map.set(inv.invoiceNumber, {
            id: inv.id,
            invoiceNo: inv.invoiceNumber,
            bookingNo: inv.bookingNo || '—',
            orderNo: inv.orderNo || '—',
            customerId: inv.customerId || 'walk-in',
            customerName: inv.customerName,
            customerPhone: inv.customerPhone || '',
            date: inv.date,
            total: inv.total,
            items: inv.items || [],
          });
        }
      });

    return Array.from(map.values()).filter((b) => {
      if (invFrom && (b.date || '') < invFrom) return false;
      if (invTo && (b.date || '') > invTo) return false;
      if (invSearch.trim()) {
        const q = invSearch.trim().toLowerCase();
        if (!`${b.invoiceNo} ${b.bookingNo} ${b.orderNo} ${b.customerName} ${b.customerPhone}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [bookings, invoices, invFrom, invTo, invSearch]);

  const exportCsv = (rows, headers, filename) => {
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  };

  // --- Calendar Navigation (Month / Week / Day) ---
  const stepCalendar = (dir) => {
    const d = new Date(calCursor);
    if (calView === 'month') d.setMonth(d.getMonth() + dir);
    else if (calView === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setCalCursor(d);
  };

  const calYear = calCursor.getFullYear();
  const calMonth = calCursor.getMonth();
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const calendarDays = useMemo(() => {
    const arr = [];
    for (let i = 0; i < firstDayOfMonth; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      arr.push({ day: d, iso, items: bookings.filter((b) => (b.date || '').slice(0, 10) === iso) });
    }
    return arr;
  }, [calYear, calMonth, firstDayOfMonth, daysInMonth, bookings]);

  const weekDays = useMemo(() => {
    const start = new Date(calCursor);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getTime() + i * 86400000);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return {
        iso,
        label: d.toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short' }),
        items: bookings.filter((b) => (b.date || '').slice(0, 10) === iso),
      };
    });
  }, [calCursor, bookings]);

  const cursorIso = `${calCursor.getFullYear()}-${String(calCursor.getMonth() + 1).padStart(2, '0')}-${String(
    calCursor.getDate()
  ).padStart(2, '0')}`;

  const calTitle =
    calView === 'month'
      ? calCursor.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })
      : calView === 'week'
      ? `${weekDays[0]?.label} — ${weekDays[6]?.label}`
      : calCursor.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const getStatusMeta = (id) => BOOKING_STATUSES.find((s) => s.id === id) || BOOKING_STATUSES[0];

  const tabs = [
    { id: 'dashboard', label: t('لوحة عامة', 'Dashboard'), icon: CalendarCheck2 },
    { id: 'bookings', label: t('الحجوزات', 'Bookings'), icon: Calendar },
    ...(modSettings.showOrdersTab ? [{ id: 'orders', label: t('الطلبيات', 'Orders'), icon: FileText }] : []),
    ...(modSettings.showInvoicesTab ? [{ id: 'invoices', label: t('الفواتير', 'Invoices'), icon: Receipt }] : []),
    { id: 'resources', label: t('الطاولات والأجنحة والغرف والطاقم', 'Tables, Suites, Rooms & Staff'), icon: BedDouble },
    { id: 'settings', label: t('الإعدادات', 'Settings'), icon: Settings },
  ];

  return (
    <div className="space-y-4 pb-8">
      {/* Cash Cloud Style Top Page Heading + Centered White Elevated Pill Tab Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
            {modSettings.menuLabel || t('حجوزات', 'Bookings')}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            {showBranchFilter ? (
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs shadow-2xs">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                <select
                  value={effectiveBranchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="bg-transparent font-extrabold text-slate-700 outline-none cursor-pointer"
                >
                  {canViewAllBranches && <option value="all">{t('كل الفروع', 'All Branches')}</option>}
                  {scopedBranchesList.map((b, i) => (
                    <option key={i} value={b}>{b}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-extrabold text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                <span>{effectiveBranchFilter}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => openNewBookingModal()}
              className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer hover:opacity-95"
            >
              <Plus className="w-4 h-4" />
              {t('إضافة حجز جديد', 'Add New Booking')}
            </button>
          </div>
        </div>

        {/* Exact Cash Cloud 5-Tab Pill Strip */}
        <div className="bg-slate-100/90 border border-slate-200/80 rounded-2xl p-1.5 flex flex-wrap items-center justify-center gap-1.5 shadow-2xs">
          {tabs.map((tb) => {
            const Icon = tb.icon;
            const active = activeTab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setActiveTab(tb.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200/70'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                }`}
              >
                {tb.id !== 'dashboard' && tb.id !== 'invoices' && <Icon className="w-3.5 h-3.5" />}
                {tb.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          TAB 1: لوحة عامة (8 KPIs + Today's Bookings + Full Month/Week/Day/List Calendar)
         ===================================================================== */}
      {activeTab === 'dashboard' && (
        <div className="space-y-4">
          <div className="text-sm font-black text-slate-900">{t('لوحة عامة', 'Overview')}</div>

          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2.5">
            {[
              { label: t('حجوزات اليوم', "Today's Bookings"), val: kpis.todayCount, border: 'border-t-slate-400', badgeBg: 'bg-slate-100 text-slate-600', text: 'text-slate-900', icon: Calendar },
              { label: t('حجوزات هذا الأسبوع', 'This Week'), val: kpis.weekCount, border: 'border-t-sky-500', badgeBg: 'bg-sky-50 text-sky-600', text: 'text-slate-900', icon: Calendar },
              { label: t('حجوزات هذا الشهر', 'This Month'), val: kpis.monthCount, border: 'border-t-teal-400', badgeBg: 'bg-teal-50 text-teal-600', text: 'text-slate-900', icon: CalendarCheck2 },
              { label: t('بانتظار التأكيد', 'Pending'), val: kpis.pendingCount, border: 'border-t-amber-500', badgeBg: 'bg-amber-50 text-amber-600', text: 'text-slate-900', icon: Clock },
              { label: t('حجوزات مؤكدة', 'Confirmed'), val: kpis.confirmedCount, border: 'border-t-emerald-500', badgeBg: 'bg-emerald-50 text-emerald-600', text: 'text-slate-900', icon: CheckCircle2 },
              { label: t('حجوزات ملغاة', 'Cancelled'), val: kpis.cancelledCount, border: 'border-t-rose-500', badgeBg: 'bg-rose-50 text-rose-600', text: 'text-slate-900', icon: XCircle },
              { label: t('طلبيات من الحجوزات', 'Orders'), val: kpis.ordersCount, sub: Number(kpis.ordersAmount || 0).toFixed(2), border: 'border-t-slate-500', badgeBg: 'bg-slate-100 text-slate-600', text: 'text-slate-900', icon: FileText },
              { label: t('فواتير من الحجوزات', 'Invoices'), val: kpis.invoicesCount, sub: Number(kpis.invoicesAmount || 0).toFixed(2), border: 'border-t-indigo-400', badgeBg: 'bg-slate-100 text-slate-500', text: 'text-slate-900', icon: Receipt },
            ].map((k, idx) => {
              const Icon = k.icon;
              return (
                <div key={idx} className={`bg-white rounded-xl p-3 border border-slate-200/80 border-t-3 ${k.border} shadow-xs flex items-center justify-between gap-2`}>
                  <div className="min-w-0">
                    <div className={`text-lg font-black ${k.text}`}>{k.val}</div>
                    <div className="text-[10px] font-bold text-slate-500 truncate">{k.label}</div>
                    {k.sub !== undefined && <div className="text-[10px] font-mono font-bold text-slate-600">{k.sub}</div>}
                  </div>
                  <span className={`w-8 h-8 rounded-lg ${k.badgeBg} flex items-center justify-center shrink-0`}>
                    <Icon className="w-4 h-4" />
                  </span>
                </div>
              );
            })}
          </div>

          {/* Today's Bookings */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <CalendarCheck2 className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="font-black text-sm text-slate-900">{t('حجوزات اليوم', "Today's Bookings")}</h2>
                  <p className="text-[11px] text-slate-400">{t('حجوزات اليوم المعروضة حسب الفرع المحدد.', 'Bookings scheduled for today.')}</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold font-mono">{todayStr}</span>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{t('زبون', 'Customer')}</th>
                    <th className="px-3 py-2.5 text-center">{t('يبدأ الحجز', 'Starts')}</th>
                    <th className="px-3 py-2.5 text-center">{t('ينتهي الحجز', 'Ends')}</th>
                    <th className="px-3 py-2.5 text-start">{t('الطاولة او الجناح', 'Table / Suite')}</th>
                    <th className="px-3 py-2.5 text-start">{t('فرع', 'Branch')}</th>
                    <th className="px-3 py-2.5 text-start">{t('طاقم الخدمة', 'Staff')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {kpis.todayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400 font-bold">
                        {t('لا توجد بيانات متاحة في الجدول', 'No data available in table')}
                      </td>
                    </tr>
                  ) : (
                    kpis.todayList.map((b) => (
                      <tr key={b.id} onClick={() => setInspectBooking(b)} className="hover:bg-slate-50 cursor-pointer">
                        <td className="px-3 py-2.5 font-extrabold text-slate-900">{b.customerName}</td>
                        <td className="px-3 py-2.5 text-center font-mono">{(b.startTime || '').replace('T', ' ')}</td>
                        <td className="px-3 py-2.5 text-center font-mono">{(b.endTime || '').replace('T', ' ')}</td>
                        <td className="px-3 py-2.5 font-bold text-slate-700">{b.tableName}</td>
                        <td className="px-3 py-2.5 text-slate-600">{b.branch}</td>
                        <td className="px-3 py-2.5 text-slate-600">{b.correspondent || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
              <span>ⓘ {t('مؤشرات خفيفة مع تخزين مؤقت. لا يتم تحديثها تلقائياً بشكل مستمر.', 'Lightweight cached metrics.')}</span>
              <span>عرض {kpis.todayList.length > 0 ? 1 : 0} إلى {kpis.todayList.length} من {kpis.todayList.length} إدخالات</span>
            </div>
          </div>

          {/* Interactive Calendar (Month / Week / Day / List) + Status Legend */}
          <div className="grid lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-9 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div className="text-center font-black text-base text-slate-900">{t('تقويم الحجوزات', 'Bookings Calendar')}</div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  {[
                    { id: 'list', label: t('قائمة', 'List') },
                    { id: 'day', label: t('يوم', 'Day') },
                    { id: 'week', label: t('أسبوع', 'Week') },
                    { id: 'month', label: t('شهر', 'Month') },
                  ].map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setCalView(v.id)}
                      className={`px-3 py-1 rounded-lg cursor-pointer ${
                        calView === v.id ? 'bg-white text-blue-700 shadow-xs font-extrabold' : 'text-slate-600'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <h3 className="font-black text-sm sm:text-base text-slate-900">{calTitle}</h3>

                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setCalCursor(new Date())} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer">
                    {t('اليوم', 'Today')}
                  </button>
                  <button type="button" onClick={() => stepCalendar(-1)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => stepCalendar(1)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* LIST VIEW */}
              {calView === 'list' && (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {bookings.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400 font-bold">{t('لا توجد حجوزات في التقويم بعد', 'No bookings yet')}</div>
                  ) : (
                    bookings.map((b) => {
                      const sm = getStatusMeta(b.status);
                      return (
                        <div key={b.id} onClick={() => setInspectBooking(b)} className="p-3 hover:bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer">
                          <div className="flex items-center gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ background: sm.dot }} />
                            <span className="font-black text-slate-900">{b.bookingNo}</span>
                            <span className="font-bold text-slate-700">{b.customerName}</span>
                            <span className="text-slate-400">({b.tableName})</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-slate-500">{(b.startTime || '').replace('T', ' ')}</span>
                            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${sm.color}`}>
                              {t(sm.ar, sm.en)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* WEEK VIEW */}
              {calView === 'week' && (
                <div className="grid grid-cols-1 sm:grid-cols-7 gap-2 text-xs">
                  {weekDays.map((wd) => (
                    <div
                      key={wd.iso}
                      onDoubleClick={() => openNewBookingModal(wd.iso)}
                      className={`min-h-[180px] p-2 rounded-xl border space-y-1.5 cursor-pointer ${
                        wd.iso === todayStr ? 'bg-emerald-50/50 border-emerald-300' : 'bg-slate-50/50 border-slate-200'
                      }`}
                    >
                      <div className={`text-[11px] font-black pb-1 border-b border-slate-200 text-center ${wd.iso === todayStr ? 'text-emerald-700' : 'text-slate-700'}`}>
                        {wd.label}
                      </div>
                      {wd.items.length === 0 ? (
                        <div className="text-[10px] text-slate-300 text-center pt-6">—</div>
                      ) : (
                        wd.items.map((bk) => {
                          const sm = getStatusMeta(bk.status);
                          return (
                            <button
                              key={bk.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInspectBooking(bk);
                              }}
                              style={{ backgroundColor: sm.dot }}
                              className="w-full text-start p-1.5 rounded-lg text-white text-[10px] font-bold space-y-0.5 cursor-pointer"
                            >
                              <div className="truncate font-black">{bk.customerName}</div>
                              <div className="opacity-90 font-mono">{(bk.startTime || '').slice(11, 16)} • {bk.tableName}</div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* DAY VIEW (Hourly Timeline 08:00 - 23:00) */}
              {calView === 'day' && (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs max-h-[460px] overflow-y-auto">
                  {HOURS_SLOTS.map((hr) => {
                    const hrStr = `${String(hr).padStart(2, '0')}:00`;
                    const slotBookings = bookings.filter(
                      (b) => (b.date || '').slice(0, 10) === cursorIso && Number((b.startTime || '').slice(11, 13)) === hr
                    );
                    return (
                      <div
                        key={hr}
                        onDoubleClick={() => openNewBookingModal(cursorIso, hr)}
                        className="flex items-stretch hover:bg-slate-50/80 cursor-pointer"
                      >
                        <div className="w-16 py-3 px-2 bg-slate-50 border-e border-slate-200 text-center font-mono font-bold text-slate-500 shrink-0">
                          {hrStr}
                        </div>
                        <div className="flex-1 p-2 flex flex-wrap gap-2 items-center">
                          {slotBookings.length === 0 ? (
                            <span className="text-[10px] text-slate-300">{t('انقر مرتين للحجز في هذه الساعة', 'Double-click to book')}</span>
                          ) : (
                            slotBookings.map((bk) => {
                              const sm = getStatusMeta(bk.status);
                              return (
                                <button
                                  key={bk.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setInspectBooking(bk);
                                  }}
                                  style={{ backgroundColor: sm.dot }}
                                  className="px-3 py-1.5 rounded-lg text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-xs"
                                >
                                  <span>{bk.customerName}</span>
                                  <span className="opacity-90 text-[10px]">({bk.tableName})</span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* MONTH VIEW */}
              {calView === 'month' && (
                <div className="grid grid-cols-7 gap-1 text-xs">
                  {['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((dayName) => (
                    <div key={dayName} className="py-2 text-center font-extrabold text-slate-500 bg-slate-50 rounded-lg">
                      {dayName}
                    </div>
                  ))}
                  {calendarDays.map((cell, idx) =>
                    cell === null ? (
                      <div key={`empty-${idx}`} className="min-h-[78px] bg-slate-50/40 rounded-lg" />
                    ) : (
                      <div
                        key={cell.iso}
                        onDoubleClick={() => openNewBookingModal(cell.iso)}
                        title={t('انقر مرتين لإضافة حجز في هذا اليوم', 'Double-click to add booking')}
                        className={`min-h-[78px] p-1.5 rounded-lg border transition cursor-pointer ${
                          cell.iso === todayStr
                            ? 'bg-emerald-50/60 border-emerald-300'
                            : 'bg-white border-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <div className={`text-[11px] font-black mb-1 ${cell.iso === todayStr ? 'text-emerald-700' : 'text-slate-600'}`}>
                          {cell.day}
                        </div>
                        <div className="space-y-1">
                          {cell.items.slice(0, 3).map((bk) => {
                            const sm = getStatusMeta(bk.status);
                            return (
                              <button
                                key={bk.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setInspectBooking(bk);
                                }}
                                style={{ backgroundColor: sm.dot }}
                                className="w-full text-start px-1.5 py-0.5 rounded text-[10px] font-bold text-white truncate block cursor-pointer"
                              >
                                {bk.customerName}
                              </button>
                            );
                          })}
                          {cell.items.length > 3 && (
                            <div className="text-[10px] text-slate-500 font-bold">+{cell.items.length - 3}</div>
                          )}
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Status Legend (Exact Cash Cloud Full-Width Stacked Pills) */}
            <div className="lg:col-span-3 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3 text-xs">
              <h3 className="font-black text-sm text-slate-900 text-center pb-1">{t('دليل الحالات', 'Status Legend')}</h3>
              <div className="space-y-2">
                {[
                  { label: t('بانتظار التأكيد', 'Pending'), bg: '#f59e0b' },
                  { label: t('مؤكد', 'Confirmed'), bg: '#1d8cf8' },
                  { label: t('منجز', 'Completed'), bg: '#10b981' },
                  { label: t('ألغيت', 'Cancelled'), bg: '#ef4444' },
                  { label: t('تم تحويله لفاتورة', 'Invoiced'), bg: '#6366f1' },
                ].map((st, i) => (
                  <div
                    key={i}
                    style={{ backgroundColor: st.bg }}
                    className="w-full py-2 px-3 rounded-xl text-white font-extrabold text-xs text-center shadow-2xs"
                  >
                    {st.label}
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px] text-slate-500 text-center leading-relaxed">
                <p>{t('انقر على أي حجز لعرض التفاصيل أو تغيير الحالة', 'Click any booking for details or status change')}</p>
                <p>{t('انقر مرتين على أي يوم لإضافة حجز جديد', 'Double-click any day to add booking')}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: الحجوزات (7 Filters + 10 Columns)
         ===================================================================== */}
      {activeTab === 'bookings' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-base text-slate-900">{t('قائمة الحجوزات', 'Bookings List')} ({filteredBookings.length})</h2>
            <div className="flex flex-wrap items-center gap-2">
              <ExcelToolbar
                compact
                filename={`ELMGHRABI-Bookings-${todayStr}.csv`}
                headers={['رقم الحجز', 'العميل', 'الموبايل', 'يبدأ الحجز', 'الطاولة/الجناح', 'المجموع', 'الحالة']}
                rows={filteredBookings.map((b) => [
                  b.bookingNo,
                  b.customerName,
                  b.customerPhone || '',
                  (b.startTime || '').replace('T', ' '),
                  b.tableName || '',
                  b.total || 0,
                  getStatusMeta(b.status).ar,
                ])}
                templateHeaders={['العميل', 'الموبايل', 'الطاولة/الجناح', 'تاريخ البداية', 'المجموع']}
                templateSampleRow={['عميل حجز', '01012345678', 'طاولة 1', `${todayStr} 14:00`, 300]}
                onImportRows={async (parsed) => {
                  let count = 0;
                  for (const row of parsed) {
                    const custName = row['العميل'] || row._cols?.[0];
                    if (!custName) continue;
                    const dt = (row['تاريخ البداية'] || row._cols?.[3] || `${todayStr}T12:00`).replace(' ', 'T');
                    const totalVal = Number(row['المجموع'] || row._cols?.[4] || 0);
                    await saveAddonRecord('bookings', {
                      id: `bk-${Date.now()}-${count}`,
                      bookingNo: `BK-${String(allBookings.length + 1001 + count)}`,
                      source: 'bookings_module',
                      branch: branches[0] || 'الفرع الرئيسي (BL0001)',
                      customerId: 'walk-in',
                      customerName: custName,
                      customerPhone: row['الموبايل'] || row._cols?.[1] || '',
                      tableName: row['الطاولة/الجناح'] || row._cols?.[2] || 'عام',
                      status: modSettings.defaultBookingStatus || 'confirmed',
                      startTime: dt,
                      endTime: dt,
                      date: dt.slice(0, 10),
                      items: [{ name: 'حجز مستورد', qty: 1, price: totalVal }],
                      total: totalVal,
                      createdAt: todayStr,
                    });
                    count++;
                  }
                  return count;
                }}
              />
              <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold flex items-center gap-1 cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> {t('طباعة', 'Print')}
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block font-bold text-slate-500 mb-1">{t('من', 'From')}</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono" />
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">{t('إلى', 'To')}</label>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono" />
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">{t('حالة الحجز', 'Status')}</label>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">
                <option value="all">{t('الكل', 'All')}</option>
                {BOOKING_STATUSES.map((s) => <option key={s.id} value={s.id}>{t(s.ar, s.en)}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">{t('زبون', 'Customer')}</label>
              <select value={filterCustomer} onChange={(e) => setFilterCustomer(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">
                <option value="all">{t('الكل', 'All')}</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">{t('الموبايل', 'Mobile')}</label>
              <input value={filterPhone} onChange={(e) => setFilterPhone(e.target.value)} placeholder="01xxxxxxxxx" className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono" />
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">{t('طلبية؟', 'Order?')}</label>
              <select value={filterHasOrder} onChange={(e) => setFilterHasOrder(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">
                <option value="all">{t('الكل', 'All')}</option>
                <option value="yes">{t('نعم', 'Yes')}</option>
                <option value="no">{t('لا', 'No')}</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">{t('فاتورة؟', 'Invoice?')}</label>
              <select value={filterHasInvoice} onChange={(e) => setFilterHasInvoice(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">
                <option value="all">{t('الكل', 'All')}</option>
                <option value="yes">{t('نعم', 'Yes')}</option>
                <option value="no">{t('لا', 'No')}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder={t('بحث ...', 'Search ...')} className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
              <span>{t('عرض', 'Show')}</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value === 'all' ? 10000 : Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={500}>500</option>
                <option value="all">{t('الكل', 'All')}</option>
              </select>
              <span>{t('صف', 'rows')}</span>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-2.5 py-3 text-start">{t('رقم الحجز', 'Booking #')}</th>
                  <th className="px-2.5 py-3 text-start">{t('زبون', 'Customer')}</th>
                  <th className="px-2.5 py-3 text-start">{t('الموبايل', 'Mobile')}</th>
                  <th className="px-2.5 py-3 text-center">{t('يبدأ الحجز', 'Starts')}</th>
                  <th className="px-2.5 py-3 text-center">{t('الأصناف', 'Items')}</th>
                  <th className="px-2.5 py-3 text-end">{t('المجموع', 'Total')}</th>
                  <th className="px-2.5 py-3 text-center">{t('تغيير حالة الحجز', 'Status')}</th>
                  <th className="px-2.5 py-3 text-center">{t('الطلبية', 'Order #')}</th>
                  <th className="px-2.5 py-3 text-center">{t('الفاتورة', 'Invoice')}</th>
                  <th className="px-2.5 py-3 text-center">{t('خيار', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.length === 0 ? (
                  <tr><td colSpan={10} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد حجوزات مطابقة', 'No matching bookings')}</td></tr>
                ) : (
                  filteredBookings.slice(0, pageSize).map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="px-2.5 py-2.5 font-mono font-black text-emerald-700">{b.bookingNo}</td>
                      <td className="px-2.5 py-2.5 font-extrabold text-slate-900">{b.customerName}</td>
                      <td className="px-2.5 py-2.5 font-mono text-slate-500">{b.customerPhone || '—'}</td>
                      <td className="px-2.5 py-2.5 text-center font-mono">{(b.startTime || '').replace('T', ' ')}</td>
                      <td className="px-2.5 py-2.5 text-center font-bold">{b.items?.length || 0}</td>
                      <td className="px-2.5 py-2.5 text-end font-black text-blue-700">{formatMoney(b.total)}</td>
                      <td className="px-2.5 py-2.5 text-center">
                        <select
                          value={b.status}
                          onChange={(e) => handleInlineStatusChange(b, e.target.value)}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer ${getStatusMeta(b.status).color}`}
                        >
                          {BOOKING_STATUSES.map((s) => <option key={s.id} value={s.id}>{t(s.ar, s.en)}</option>)}
                        </select>
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono font-bold text-slate-600">{b.orderNo || '—'}</td>
                      <td className="px-2.5 py-2.5 text-center">
                        {b.invoiceNo ? (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-mono font-extrabold text-[10px]">{b.invoiceNo}</span>
                        ) : (
                          <span className="text-slate-400">{t('غير مفوتر', 'Not Invoiced')}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5">
                        <div className="flex items-center justify-center gap-1">
                          {modSettings.allowConvertToInvoice && (!b.invoiceNo || !modSettings.preventDuplicateInvoice) && (
                            <button type="button" onClick={() => handleConvertToInvoice(b)} className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold text-[10px] flex items-center gap-1 cursor-pointer">
                              <ArrowRightLeft className="w-3 h-3" /> {t('لفاتورة', 'Invoice')}
                            </button>
                          )}
                          <button type="button" onClick={() => printBookingSlip(b)} title={t('طباعة إيصال الحجز', 'Print Slip')} className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer">
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => shareBookingWhatsApp(b)} title="WhatsApp" className="p-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer">
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                          {hasPermission('sell.update') && (
                            <button type="button" onClick={() => openEditBookingModal(b)} className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[10px] cursor-pointer">
                              {t('تعديل', 'Edit')}
                            </button>
                          )}
                          {hasPermission('sell.delete') && (
                            <button type="button" onClick={() => removeAddonRecord('bookings', b.id)} className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer">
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
      )}

      {/* =====================================================================
          TAB 3: الطلبيات (11 Columns + Date & Search Filters)
         ===================================================================== */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-black text-base text-slate-900">{t('طلبيات الحجوزات', 'Bookings Orders')} ({filteredOrders.length})</h2>
              <p className="text-[11px] text-slate-400">يعرض فقط الطلبيات المرتبطة بالحجوزات (source = bookings_module).</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" value={ordFrom} onChange={(e) => setOrdFrom(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
              <input type="date" value={ordTo} onChange={(e) => setOrdTo(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
              <input value={ordSearch} onChange={(e) => setOrdSearch(e.target.value)} placeholder={t('بحث...', 'Search...')} className="px-3 py-1.5 rounded-lg border border-slate-200" />
            </div>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-2.5 py-2.5 text-start">{t('رقم الطلبية', 'Order #')}</th>
                  <th className="px-2.5 py-2.5 text-start">{t('رقم الحجز', 'Booking #')}</th>
                  <th className="px-2.5 py-2.5 text-start">{t('زبون', 'Customer')}</th>
                  <th className="px-2.5 py-2.5 text-start">{t('الموبايل', 'Mobile')}</th>
                  <th className="px-2.5 py-2.5 text-center">{t('يبدأ الحجز', 'Starts')}</th>
                  <th className="px-2.5 py-2.5 text-center">{t('تاريخ', 'Date')}</th>
                  <th className="px-2.5 py-2.5 text-end">{t('المجموع', 'Total')}</th>
                  <th className="px-2.5 py-2.5 text-center">{t('حالة الطلبية', 'Order Status')}</th>
                  <th className="px-2.5 py-2.5 text-center">{t('حالة الحجز', 'Booking Status')}</th>
                  <th className="px-2.5 py-2.5 text-center">{t('الفاتورة', 'Invoice')}</th>
                  <th className="px-2.5 py-2.5 text-center">{t('خيار', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.length === 0 ? (
                  <tr><td colSpan={11} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد طلبيات مرتبطة بحجوزات', 'No booking orders')}</td></tr>
                ) : (
                  filteredOrders.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="px-2.5 py-2.5 font-mono font-black text-blue-700">{b.orderNo}</td>
                      <td className="px-2.5 py-2.5 font-mono font-bold text-emerald-700">{b.bookingNo}</td>
                      <td className="px-2.5 py-2.5 font-extrabold">{b.customerName}</td>
                      <td className="px-2.5 py-2.5 font-mono text-slate-500">{b.customerPhone || '—'}</td>
                      <td className="px-2.5 py-2.5 text-center font-mono">{(b.startTime || '').replace('T', ' ')}</td>
                      <td className="px-2.5 py-2.5 text-center font-mono">{b.createdAt}</td>
                      <td className="px-2.5 py-2.5 text-end font-black">{formatMoney(b.total)}</td>
                      <td className="px-2.5 py-2.5 text-center">
                        <select
                          value={b.orderStatus || 'ordered'}
                          onChange={(e) => handleOrderStatusChange(b, e.target.value)}
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 font-bold text-[11px]"
                        >
                          <option value="ordered">Ordered</option>
                          <option value="partial">Partial</option>
                          <option value="completed">Completed</option>
                        </select>
                      </td>
                      <td className="px-2.5 py-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${getStatusMeta(b.status).color}`}>
                          {t(getStatusMeta(b.status).ar, getStatusMeta(b.status).en)}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono">{b.invoiceNo || '—'}</td>
                      <td className="px-2.5 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {!b.invoiceNo && modSettings.allowConvertToInvoice && (
                            <button type="button" onClick={() => handleConvertToInvoice(b)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-extrabold text-[10px] cursor-pointer">
                              {t('تحويل لفاتورة', 'Invoice')}
                            </button>
                          )}
                          <button type="button" onClick={() => printBookingSlip(b)} className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer">
                            <Printer className="w-3.5 h-3.5" />
                          </button>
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

      {/* =====================================================================
          TAB 4: الفواتير (9 Columns + Date & Search Filters)
         ===================================================================== */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-black text-base text-slate-900">{t('فواتير الحجوزات', 'Bookings Invoices')} ({filteredInvoices.length})</h2>
              <p className="text-[11px] text-slate-400">يعرض فقط الفواتير الناتجة من حجوزات هذا الموديول.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" value={invFrom} onChange={(e) => setInvFrom(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
              <input type="date" value={invTo} onChange={(e) => setInvTo(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono" />
              <input value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder={t('بحث...', 'Search...')} className="px-3 py-1.5 rounded-lg border border-slate-200" />
            </div>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-2.5 py-2.5 text-start">{t('الفاتورة رقم.', 'Invoice No.')}</th>
                  <th className="px-2.5 py-2.5 text-start">{t('رقم الحجز', 'Booking #')}</th>
                  <th className="px-2.5 py-2.5 text-start">{t('رقم الطلبية', 'Order #')}</th>
                  <th className="px-2.5 py-2.5 text-start">{t('زبون', 'Customer')}</th>
                  <th className="px-2.5 py-2.5 text-start">{t('الموبايل', 'Mobile')}</th>
                  <th className="px-2.5 py-2.5 text-center">{t('تاريخ', 'Date')}</th>
                  <th className="px-2.5 py-2.5 text-end">{t('المجموع', 'Total')}</th>
                  <th className="px-2.5 py-2.5 text-center">{t('حالة الدفع', 'Payment')}</th>
                  <th className="px-2.5 py-2.5 text-center">{t('خيار', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.length === 0 ? (
                  <tr><td colSpan={9} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد فواتير محوّلة من الحجوزات بعد', 'No booking invoices yet')}</td></tr>
                ) : (
                  filteredInvoices.map((b) => {
                    const matchedInv = invoices.find((inv) => inv.invoiceNumber === b.invoiceNo);
                    return (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="px-2.5 py-2.5 font-mono font-black text-indigo-700">{b.invoiceNo}</td>
                        <td className="px-2.5 py-2.5 font-mono text-emerald-700 font-bold">{b.bookingNo}</td>
                        <td className="px-2.5 py-2.5 font-mono text-slate-500">{b.orderNo || '—'}</td>
                        <td className="px-2.5 py-2.5 font-extrabold">{b.customerName}</td>
                        <td className="px-2.5 py-2.5 font-mono text-slate-500">{b.customerPhone || '—'}</td>
                        <td className="px-2.5 py-2.5 text-center font-mono">{b.date}</td>
                        <td className="px-2.5 py-2.5 text-end font-black">{formatMoney(b.total)}</td>
                        <td className="px-2.5 py-2.5 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[10px]">
                            {t('مدفوعة', 'Paid')}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setReceiptInvoice(
                                matchedInv || {
                                  invoiceNumber: b.invoiceNo,
                                  date: b.date,
                                  customerId: b.customerId,
                                  customerName: b.customerName,
                                  customerPhone: b.customerPhone,
                                  items: b.items || [],
                                  subtotal: b.total,
                                  total: b.total,
                                  paidAmount: b.total,
                                  paymentMethod: 'نقدي',
                                }
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Printer className="w-3 h-3" /> {t('طباعة', 'Print')}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5 (Resources): الطاولات والأجنحة والغرف وطاقم الخدمة
         ===================================================================== */}
      {activeTab === 'resources' && (
        <div className="space-y-6 text-xs">
          {/* Section 1: Tables, Suites & Rooms */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-black text-base text-slate-900 flex items-center gap-2">
                  <BedDouble className="w-5 h-5 text-blue-600" />
                  {t('إدارة الطاولات والأجنحة والغرف', 'Tables, Suites & Rooms Management')} ({allResources.length})
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {t('أضف الطاولات أو الأجنحة أو الغرف أو القاعات لتظهر تلقائياً في شاشة إضافة الحجز واللوحة.', 'Add tables, suites, or rooms to select during booking.')}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['all', 'طاولة', 'جناح', 'غرفة', 'قاعة', 'كرسي تجميل'].map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setResTypeFilter(tp)}
                    className={`px-3 py-1 rounded-full font-extrabold cursor-pointer transition ${
                      resTypeFilter === tp ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tp === 'all' ? t('الكل', 'All') : tp}
                  </button>
                ))}
              </div>
            </div>

            {/* Inline Quick-Add Table / Suite / Room Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!resForm.name.trim()) return;
                await saveAddonRecord('booking_resources', {
                  id: `bres-${Date.now()}`,
                  type: resForm.type || 'طاولة',
                  name: resForm.name.trim(),
                  branch: resForm.branch || branches[0] || 'الفرع الرئيسي (BL0001)',
                  capacity: resForm.capacity || '2',
                  description: resForm.description.trim(),
                });
                setResForm({ type: resForm.type, name: '', branch: resForm.branch || branches[0] || '', capacity: '4', description: '' });
                showToast(t('تمت إضافة وحفظ المكان بنجاح', 'Table/Suite/Room saved'));
              }}
              className="grid sm:grid-cols-12 gap-2.5 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 items-end"
            >
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">{t('النوع *', 'Type *')}</label>
                <select
                  value={resForm.type}
                  onChange={(e) => setResForm({ ...resForm, type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                >
                  <option value="طاولة">طاولة</option>
                  <option value="جناح">جناح</option>
                  <option value="غرفة">غرفة</option>
                  <option value="قاعة">قاعة / كابينة</option>
                  <option value="كرسي تجميل">كرسي كوافير / تجميل</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-600 mb-1">{t('الاسم أو الرقم *', 'Name / # *')}</label>
                <input
                  required
                  placeholder={t('مثال: طاولة 5 / جناح VIP / غرفة 101', 'Table 5 / Suite VIP / Room 101')}
                  value={resForm.name}
                  onChange={(e) => setResForm({ ...resForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">{t('الفرع', 'Branch')}</label>
                <select
                  value={resForm.branch || branches[0] || ''}
                  onChange={(e) => setResForm({ ...resForm, branch: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                >
                  {branches.map((b, i) => <option key={i} value={b}>{b}</option>)}
                </select>
              </div>
              <div className="sm:col-span-1">
                <label className="block font-bold text-slate-600 mb-1">{t('السعة', 'Seats')}</label>
                <input
                  type="number"
                  min="1"
                  value={resForm.capacity}
                  onChange={(e) => setResForm({ ...resForm, capacity: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-center font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">{t('ملاحظة / موقع', 'Notes')}</label>
                <input
                  placeholder={t('الدور الأول / مطل...', 'Floor 1 / View...')}
                  value={resForm.description}
                  onChange={(e) => setResForm({ ...resForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer">
                  + {t('حفظ وإضافة', 'Save & Add')}
                </button>
              </div>
            </form>

            {/* Tables / Suites / Rooms Grid */}
            {allResources.filter((r) => resTypeFilter === 'all' || r.type === resTypeFilter).length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-8 text-center text-slate-400 font-bold">
                {t('لا توجد طاولات أو أجنحة أو غرف مضافة بعد — أضف أول عنصر من الأعلى', 'No tables, suites, or rooms added yet.')}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {allResources
                  .filter((r) => resTypeFilter === 'all' || r.type === resTypeFilter)
                  .map((res) => {
                    const busyToday = kpis.todayList.some(
                      (b) => b.tableName === res.name && b.status !== 'cancelled' && b.status !== 'completed'
                    );
                    return (
                      <div key={res.id} className={`rounded-2xl border p-4 space-y-2.5 transition ${busyToday ? 'bg-amber-50/50 border-amber-200' : 'bg-white border-slate-200/80 shadow-2xs'}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-black">{res.type}</span>
                            <h3 className="font-black text-sm text-slate-900 mt-1">{res.name}</h3>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${busyToday ? 'bg-amber-200 text-amber-900' : 'bg-emerald-100 text-emerald-700'}`}>
                            {busyToday ? t('محجوز اليوم', 'Booked Today') : t('متاح', 'Available')}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 space-y-0.5">
                          <div>{t('الفرع:', 'Branch:')} <span className="font-bold text-slate-700">{res.branch}</span></div>
                          <div>{t('السعة:', 'Capacity:')} <span className="font-bold text-slate-700">{res.capacity || 2} أفراد</span></div>
                          {res.description && <div className="text-slate-400 truncate">{res.description}</div>}
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => openNewBookingModal(null, null, res.name)}
                            className="flex-1 py-1.5 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-black cursor-pointer"
                          >
                            + {t('احجز الآن', 'Book Now')}
                          </button>
                          {!res.fromHotels && (
                            <button
                              type="button"
                              onClick={() => removeAddonRecord('booking_resources', res.id)}
                              className="p-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title={t('حذف', 'Delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Section 2: Service Staff & Correspondents */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-black text-base text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                {t('إدارة طاقم الخدمة والمراسلة', 'Service Staff & Correspondents')} ({allServiceStaff.length})
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {t('أضف أفراد طاقم الخدمة (نادل / كابتن صالة / استقبال / خدمة غرف) لاختيارهم عند الحجز.', 'Add service crew members to assign on bookings.')}
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!staffForm.name.trim()) return;
                await saveAddonRecord('booking_staff', {
                  id: `bstaff-${Date.now()}`,
                  name: staffForm.name.trim(),
                  role: staffForm.role.trim() || 'طاقم خدمة',
                  phone: staffForm.phone.trim(),
                  branch: staffForm.branch || branches[0] || '',
                });
                setStaffForm({ name: '', role: staffForm.role, phone: '', branch: staffForm.branch || branches[0] || '' });
                showToast(t('تمت إضافة فرد طاقم الخدمة بنجاح', 'Staff member saved'));
              }}
              className="grid sm:grid-cols-12 gap-2.5 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 items-end"
            >
              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-600 mb-1">{t('اسم الموظف / الكابتن *', 'Staff Name *')}</label>
                <input
                  required
                  placeholder={t('مثال: أحمد محمد...', 'Staff name...')}
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-600 mb-1">{t('الدور / التخصص', 'Role')}</label>
                <input
                  placeholder={t('كابتن صالة / استقبال / مشرف جناح', 'Role...')}
                  value={staffForm.role}
                  onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">{t('الموبايل', 'Phone')}</label>
                <input
                  placeholder="01xxxxxxxxx"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">{t('الفرع', 'Branch')}</label>
                <select
                  value={staffForm.branch || branches[0] || ''}
                  onChange={(e) => setStaffForm({ ...staffForm, branch: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                >
                  {branches.map((b, i) => <option key={i} value={b}>{b}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black cursor-pointer">
                  + {t('حفظ الطاقم', 'Add Staff')}
                </button>
              </div>
            </form>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{t('الاسم', 'Name')}</th>
                    <th className="px-3 py-2.5 text-start">{t('الوظيفة / التخصص', 'Role')}</th>
                    <th className="px-3 py-2.5 text-start">{t('الموبايل', 'Phone')}</th>
                    <th className="px-3 py-2.5 text-start">{t('الفرع', 'Branch')}</th>
                    <th className="px-3 py-2.5 text-center">{t('خيار', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allServiceStaff.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-slate-400 font-bold">{t('لا يوجد طاقم خدمة مضاف بعد', 'No service staff yet')}</td></tr>
                  ) : (
                    allServiceStaff.map((st) => (
                      <tr key={st.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-black text-slate-900">{st.name}</td>
                        <td className="px-3 py-2.5 font-bold text-blue-700">{st.role}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-500">{st.phone || '—'}</td>
                        <td className="px-3 py-2.5 text-slate-600">{st.branch || '—'}</td>
                        <td className="px-3 py-2.5 text-center">
                          {st.fromUsers ? (
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">من الموظفين</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => removeAddonRecord('booking_staff', st.id)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: الإعدادات (2-Column Cash Cloud Layout matching /bookings)
         ===================================================================== */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5 text-xs">
          <h2 className="font-black text-base text-slate-900 border-b border-slate-100 pb-3">
            {t('الإعدادات', 'Settings')}
          </h2>

          <div className="grid md:grid-cols-12 gap-6 items-start">
            {/* RIGHT COLUMN (RTL start): 6 Checkboxes stacked */}
            <div className="md:col-span-6 space-y-2.5">
              {[
                { key: 'linkToSalesOrders', label: t('تفعيل ربط الحجز بالطلبيات', 'Link bookings to sales orders') },
                { key: 'autoCreateSalesOrder', label: t('إنشاء طلبية تلقائياً عند حفظ الحجز (عند وجود أصناف)', 'Auto-create sales order on booking save') },
                { key: 'allowConvertToInvoice', label: t('السماح بتحويل الحجز/الطلبية لفاتورة', 'Allow converting booking/order to invoice') },
                { key: 'preventDuplicateInvoice', label: t('منع تحويل الطلبية لفاتورة أكثر من مرة', 'Prevent duplicate invoice conversion') },
                { key: 'showOrdersTab', label: t('إظهار تبويب الطلبيات', 'Show Orders tab') },
                { key: 'showInvoicesTab', label: t('إظهار تبويب الفواتير', 'Show Invoices tab') },
              ].map((chk) => (
                <label key={chk.key} className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-slate-50 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(modSettings[chk.key])}
                    onChange={(e) => setModSettings((p) => ({ ...p, [chk.key]: e.target.checked }))}
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span>{chk.label}</span>
                </label>
              ))}
            </div>

            {/* LEFT COLUMN: Defaults & Footer Print Text */}
            <div className="md:col-span-6 space-y-4">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1.5">{t('حالة الحجز الافتراضية', 'Default Booking Status')}</label>
                <select value={modSettings.defaultBookingStatus} onChange={(e) => setModSettings((p) => ({ ...p, defaultBookingStatus: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold">
                  <option value="new">{t('جديد', 'New')}</option>
                  <option value="pending">{t('بانتظار التأكيد', 'Pending')}</option>
                  <option value="confirmed">{t('مؤكد', 'Confirmed')}</option>
                  <option value="booked">{t('حجز', 'Booked')}</option>
                </select>
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1.5">{t('حالة الطلبية الافتراضية', 'Default Order Status')}</label>
                <select value={modSettings.defaultOrderStatus} onChange={(e) => setModSettings((p) => ({ ...p, defaultOrderStatus: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold">
                  <option value="ordered">ordered</option>
                  <option value="partial">partial</option>
                  <option value="completed">completed</option>
                </select>
              </div>
              <div>
                <label className="block font-extrabold text-slate-700 mb-1.5">{t('نص الطباعة (تذييل)', 'Print Footer Text')}</label>
                <textarea rows={3} value={modSettings.printFooterText} onChange={(e) => setModSettings((p) => ({ ...p, printFooterText: e.target.value }))} className="w-full p-2.5 rounded-xl border border-slate-200" />
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <button type="button" onClick={() => setShowSidebarStyle((v) => !v)} className="w-full px-4 py-3.5 bg-slate-50/70 flex items-center justify-between text-start cursor-pointer">
              <div>
                <div className="font-extrabold text-slate-800 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-600" />
                  {t('أيقونة وترتيب القائمة الجانبية', 'Sidebar Icon & Ordering')}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {t('تحكم بشكل أيقونة «حجوزات» في القائمة وترتيبها.', 'Control icon & ordering of Bookings in sidebar.')}
                </div>
              </div>
              <span className="text-slate-400">{showSidebarStyle ? '▲' : '▼'}</span>
            </button>
            {showSidebarStyle && (
              <div className="p-4 grid sm:grid-cols-4 gap-3 bg-white border-t border-slate-100">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('اسم القائمة', 'Menu Label')}</label>
                  <input value={modSettings.menuLabel} onChange={(e) => setModSettings((p) => ({ ...p, menuLabel: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('ترتيب الظهور (65)', 'Order')}</label>
                  <input type="number" value={modSettings.menuOrder} onChange={(e) => setModSettings((p) => ({ ...p, menuOrder: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('لون البداية', 'Start Color')}</label>
                  <input type="color" value={modSettings.menuColorStart} onChange={(e) => setModSettings((p) => ({ ...p, menuColorStart: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 cursor-pointer" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('لون النهاية', 'End Color')}</label>
                  <input type="color" value={modSettings.menuColorEnd} onChange={(e) => setModSettings((p) => ({ ...p, menuColorEnd: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 cursor-pointer" />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <span className="text-[11px] text-slate-400">
              {t('إعدادات خاصة بموديول الحجوزات فقط. لا تؤثر على متجر كلاود أو الكاشير.', 'Settings apply only to Bookings module.')}
            </span>
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer shadow-sm">
              {t('حفظ', 'Save')}
            </button>
          </div>
        </form>
      )}

      {/* QUICK BOOKING DETAIL & STATUS ACTION MODAL */}
      {inspectBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">
                  {inspectBooking.bookingNo} — {inspectBooking.customerName}
                </h3>
                <div className="text-[11px] text-slate-500">
                  {inspectBooking.tableName} • {(inspectBooking.startTime || '').replace('T', ' ')}
                </div>
              </div>
              <button type="button" onClick={() => setInspectBooking(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="font-bold text-slate-600">{t('تغيير الحالة السريع:', 'Quick Status Change:')}</div>
              <div className="flex flex-wrap gap-1.5">
                {BOOKING_STATUSES.slice(0, 7).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleInlineStatusChange(inspectBooking, st.id)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer ${
                      inspectBooking.status === st.id ? 'ring-2 ring-slate-900 ' + st.color : st.color
                    }`}
                  >
                    {t(st.ar, st.en)}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              {(inspectBooking.items || []).map((it, i) => (
                <div key={i} className="flex justify-between font-bold">
                  <span>{it.name} × {it.qty}</span>
                  <span>{formatMoney(Number(it.qty) * Number(it.price))}</span>
                </div>
              ))}
              <div className="flex justify-between pt-1.5 border-t border-slate-200 font-black text-sm text-blue-700">
                <span>{t('الإجمالي:', 'Total:')}</span>
                <span>{formatMoney(inspectBooking.total)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-end pt-1">
              <button type="button" onClick={() => printBookingSlip(inspectBooking)} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> {t('طباعة', 'Print')}
              </button>
              <button type="button" onClick={() => shareBookingWhatsApp(inspectBooking)} className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-extrabold inline-flex items-center gap-1 cursor-pointer">
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </button>
              <button type="button" onClick={() => openEditBookingModal(inspectBooking)} className="px-3.5 py-2 rounded-xl bg-blue-600 text-white font-extrabold cursor-pointer">
                {t('تعديل', 'Edit')}
              </button>
              {modSettings.allowConvertToInvoice && (!inspectBooking.invoiceNo || !modSettings.preventDuplicateInvoice) && (
                <button type="button" onClick={() => handleConvertToInvoice(inspectBooking)} className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                  <ArrowRightLeft className="w-3.5 h-3.5" /> {t('تحويل لفاتورة', 'To Invoice')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: إضافة حجز جديد */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveBooking} className="bg-white rounded-2xl w-full max-w-3xl p-5 space-y-4 shadow-2xl text-xs my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <CalendarCheck2 className="w-5 h-5 text-emerald-600" />
                {editingBooking ? t(`تعديل الحجز ${editingBooking.bookingNo}`, 'Edit Booking') : t('إضافة حجز جديد', 'Add New Booking')}
              </h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="font-black text-slate-800">{t('بيانات الحجز', 'Booking Details')}</div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('الفرع', 'Branch')}</label>
                  <select value={formBranch} onChange={(e) => setFormBranch(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                    {branches.map((b, i) => <option key={i} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('زبون:*', 'Customer:*')}</label>
                  <div className="flex">
                    <select value={formCustomerId} onChange={(e) => setFormCustomerId(e.target.value)} className="w-full px-2.5 py-2 rounded-s-xl border border-slate-200 bg-white font-bold">
                      <option value="walk-in">{t('عميل نقدي', 'Walk-In')}</option>
                      {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <button type="button" onClick={() => setShowQuickCustomer(true)} className="px-2.5 bg-blue-600 text-white rounded-e-xl cursor-pointer"><UserPlus className="w-4 h-4" /></button>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('الطاولة او الجناح أو الغرفة', 'Table / Suite / Room')}</label>
                  <div className="flex">
                    <select
                      value={formTable}
                      onChange={(e) => setFormTable(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-s-xl border border-slate-200 bg-white font-bold"
                    >
                      <option value="">{t('— اختر الطاولة / الجناح / الغرفة —', '— Select Table/Suite/Room —')}</option>
                      {allResources.map((r) => (
                        <option key={r.id} value={r.name}>
                          [{r.type}] {r.name} {r.capacity ? `(${r.capacity} أفراد)` : ''}
                        </option>
                      ))}
                      {formTable && !allResources.some((r) => r.name === formTable) && (
                        <option value={formTable}>{formTable}</option>
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowQuickResource(true)}
                      className="px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-e-xl cursor-pointer font-black"
                      title={t('إضافة طاولة أو جناح أو غرفة', 'Add Table / Suite / Room')}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('اختر المراسلة (طاقم الخدمة)', 'Staff')}</label>
                  <div className="flex">
                    <select value={formCorrespondent} onChange={(e) => setFormCorrespondent(e.target.value)} className="w-full px-2.5 py-2 rounded-s-xl border border-slate-200 bg-white font-bold">
                      <option value="">{t('— غير محدد —', '— None —')}</option>
                      {allServiceStaff.map((st) => (
                        <option key={st.id} value={st.name}>
                          {st.name} {st.role ? `— ${st.role}` : ''}
                        </option>
                      ))}
                      {formCorrespondent && !allServiceStaff.some((s) => s.name === formCorrespondent) && (
                        <option value={formCorrespondent}>{formCorrespondent}</option>
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowQuickStaff(true)}
                      className="px-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-e-xl cursor-pointer font-black"
                      title={t('إضافة فرد طاقم خدمة', 'Quick Add Staff')}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('تغيير حالة الحجز', 'Booking Status')}</label>
                  <select value={formStatus} onChange={(e) => setFormStatus(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                    {BOOKING_STATUSES.slice(0, 6).map((s) => <option key={s.id} value={s.id}>{t(s.ar, s.en)}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">{t('وقت البدء:*', 'Start:*')}</label>
                    <input required type="datetime-local" value={formStart} onChange={(e) => setFormStart(e.target.value)} className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-white font-mono text-[11px]" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">{t('وقت الانتهاء:*', 'End:*')}</label>
                    <input required type="datetime-local" value={formEnd} onChange={(e) => setFormEnd(e.target.value)} className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-white font-mono text-[11px]" />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button type="button" onClick={() => setShowNoteBox((v) => !v)} className="text-blue-600 font-extrabold hover:underline cursor-pointer">
                  {showNoteBox ? t('إخفاء ملاحظة العميل', 'Hide Note') : t('+ ملاحظة العميل', '+ Customer Note')}
                </button>
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={formSendNotify} onChange={(e) => setFormSendNotify(e.target.checked)} className="accent-emerald-600" />
                  <span>{t('إرسال إخطار عبر البريد الإلكتروني / الرسائل القصيرة إلى العميل', 'Send Email / SMS notification')}</span>
                </label>
              </div>
              {showNoteBox && (
                <textarea rows={2} value={formNote} onChange={(e) => setFormNote(e.target.value)} placeholder={t('أضف ملاحظة العميل...', 'Note...')} className="w-full p-2.5 rounded-xl border border-slate-200 bg-white" />
              )}
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-black text-slate-900">{t('أصناف الطلبية', 'Order Items')}</span>{' '}
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-extrabold">{t('إجباري', 'Required')}</span>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {t('عند الحفظ تُنشأ طلبية مركزية مرتبطة بالحجز (بدون خصم مخزون حتى التحويل لفاتورة).', 'Creates a linked sales order without deducting stock until invoiced.')}
                  </p>
                </div>
                <button type="button" onClick={() => setFormItems((p) => [...p, { productId: '', name: '', qty: 1, price: 0 }])} className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold cursor-pointer">
                  + {t('إضافة صنف', 'Add Item')}
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-2.5 py-2 text-start">{t('اسم الصنف او الخدمة', 'Item / Service')}</th>
                      <th className="px-2.5 py-2 text-center w-24">{t('الكمية', 'Qty')}</th>
                      <th className="px-2.5 py-2 text-center w-28">{t('سعر الوحدة', 'Unit Price')}</th>
                      <th className="px-2.5 py-2 text-end w-28">{t('المجموع', 'Total')}</th>
                      <th className="px-2 py-2 text-center w-10">×</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {formItems.map((row, idx) => (
                      <tr key={idx}>
                        <td className="p-2">
                          <input
                            list={`booking-prod-list-${idx}`}
                            value={row.name}
                            onChange={(e) => {
                              const val = e.target.value;
                              const match = products.find((p) => p.name === val);
                              setFormItems((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? {
                                        ...r,
                                        name: val,
                                        productId: match?.id || r.productId,
                                        price: match ? Number(match.salePrice || 0) : r.price,
                                      }
                                    : r
                                )
                              );
                            }}
                            placeholder={t('اختر منتج أو اكتب اسم الخدمة...', 'Select product or service...')}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                          />
                          <datalist id={`booking-prod-list-${idx}`}>
                            {products.map((p) => <option key={p.id} value={p.name} />)}
                          </datalist>
                        </td>
                        <td className="p-2">
                          <input type="number" min="1" value={row.qty} onChange={(e) => setFormItems((prev) => prev.map((r, i) => (i === idx ? { ...r, qty: Number(e.target.value) } : r)))} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-center font-bold" />
                        </td>
                        <td className="p-2">
                          <input type="number" min="0" step="any" value={row.price} onChange={(e) => setFormItems((prev) => prev.map((r, i) => (i === idx ? { ...r, price: Number(e.target.value) } : r)))} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-center font-bold" />
                        </td>
                        <td className="p-2 text-end font-black text-blue-700">{formatMoney(Number(row.qty || 0) * Number(row.price || 0))}</td>
                        <td className="p-2 text-center">
                          {formItems.length > 1 && (
                            <button type="button" onClick={() => setFormItems((p) => p.filter((_, i) => i !== idx))} className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"><X className="w-4 h-4" /></button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end items-center gap-2 font-black text-sm">
                <span className="text-slate-500">{t('المجموع:', 'Total:')}</span>
                <span className="text-emerald-700">{formatMoney(formTotal)}</span>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2 border-t border-slate-100">
              <button type="submit" className="px-8 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold cursor-pointer shadow-sm">
                {t('حفظ', 'Save')}
              </button>
              <button type="button" onClick={() => setShowAddModal(false)} className="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer">
                {t('إغلاق', 'Close')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Add Customer Modal */}
      {showQuickCustomer && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleQuickAddCustomer} className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-3 shadow-2xl text-xs">
            <h4 className="font-black text-sm text-slate-900">{t('إضافة عميل سريع', 'Quick Add Customer')}</h4>
            <input required value={qcName} onChange={(e) => setQcName(e.target.value)} placeholder={t('اسم العميل *', 'Name *')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            <input value={qcPhone} onChange={(e) => setQcPhone(e.target.value)} placeholder={t('رقم الموبايل', 'Phone')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowQuickCustomer(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">{t('حفظ', 'Save')}</button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Add Table / Suite / Room Modal */}
      {showQuickResource && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!resForm.name.trim()) return;
              const nm = resForm.name.trim();
              await saveAddonRecord('booking_resources', {
                id: `bres-${Date.now()}`,
                type: resForm.type || 'طاولة',
                name: nm,
                branch: resForm.branch || formBranch || branches[0] || '',
                capacity: resForm.capacity || '2',
                description: resForm.description.trim(),
              });
              setFormTable(nm);
              setResForm({ type: resForm.type, name: '', branch: branches[0] || '', capacity: '4', description: '' });
              setShowQuickResource(false);
              showToast(t(`تمت إضافة "${nm}" واختياره للحجز`, `Added "${nm}"`));
            }}
            className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-3 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-black text-sm text-slate-900">{t('إضافة طاولة / جناح / غرفة', 'Add Table / Suite / Room')}</h4>
              <button type="button" onClick={() => setShowQuickResource(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={resForm.type} onChange={(e) => setResForm({ ...resForm, type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="طاولة">طاولة</option>
                <option value="جناح">جناح</option>
                <option value="غرفة">غرفة</option>
                <option value="قاعة">قاعة / كابينة</option>
              </select>
              <input type="number" min="1" placeholder="السعة" value={resForm.capacity} onChange={(e) => setResForm({ ...resForm, capacity: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold text-center" />
            </div>
            <input required value={resForm.name} onChange={(e) => setResForm({ ...resForm, name: e.target.value })} placeholder={t('الاسم / الرقم (مثال: طاولة 3 أو جناح VIP) *', 'Name / Number *')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            <input value={resForm.description} onChange={(e) => setResForm({ ...resForm, description: e.target.value })} placeholder={t('وصف / ملاحظة (اختياري)', 'Notes')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowQuickResource(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">{t('حفظ واختيار', 'Save & Select')}</button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Add Service Staff Modal */}
      {showQuickStaff && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!staffForm.name.trim()) return;
              const nm = staffForm.name.trim();
              await saveAddonRecord('booking_staff', {
                id: `bstaff-${Date.now()}`,
                name: nm,
                role: staffForm.role.trim() || 'طاقم خدمة',
                phone: staffForm.phone.trim(),
                branch: staffForm.branch || formBranch || branches[0] || '',
              });
              setFormCorrespondent(nm);
              setStaffForm({ name: '', role: 'كابتن صالة / استقبال', phone: '', branch: branches[0] || '' });
              setShowQuickStaff(false);
              showToast(t(`تمت إضافة "${nm}" لطاقم الخدمة واختياره`, `Added "${nm}"`));
            }}
            className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-3 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-black text-sm text-slate-900">{t('إضافة فرد طاقم خدمة', 'Quick Add Service Staff')}</h4>
              <button type="button" onClick={() => setShowQuickStaff(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input required value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} placeholder={t('اسم الموظف / الكابتن *', 'Name *')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            <input value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} placeholder={t('الدور (كابتن صالة / استقبال / خدمة غرف)', 'Role')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            <input value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} placeholder={t('رقم الموبايل', 'Phone')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowQuickStaff(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-extrabold cursor-pointer">{t('حفظ واختيار', 'Save & Select')}</button>
            </div>
          </form>
        </div>
      )}

      <InvoiceReceiptModal invoice={receiptInvoice} onClose={() => setReceiptInvoice(null)} />
    </div>
  );
}
