import React, { useState } from 'react';
import {
  ShoppingBag,
  Globe,
  QrCode,
  Users,
  Handshake,
  Building,
  Cog,
  ShieldCheck,
  Wrench,
  Hotel,
  Code2,
  Plus,
  Copy,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { CURRENCIES } from '../data/seedData';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { useApp } from '../context/AppContext';

export function AddonModulesPage({ moduleId }) {
  const { products, invoices, settings, formatMoney, showToast, t } = useApp();

  // Dynamic states for each add-on module
  const [leads, setLeads] = useState([
    { id: 1, name: 'شركة الرواد للتجارة', phone: '201124158545', source: 'واتساب', stage: 'مهتم', value: 18500 },
    { id: 2, name: 'مطاعم النخيل', phone: '201012345678', source: 'فيسبوك', stage: 'تم التواصل', value: 9200 },
  ]);
  const [newLead, setNewLead] = useState({ name: '', phone: '', value: '' });

  const [tickets, setTickets] = useState([
    { id: 'REP-101', customer: 'سوبر ماركت النور', device: 'طابعة حرارية XPrinter', serial: 'XP-99210', issue: 'لا تسحب الورق', status: 'جاري الإصلاح', cost: 350 },
    { id: 'REP-102', customer: 'صيدليات الشفاء', device: 'قارئ باركود 2D', serial: 'BC-44012', issue: 'تغيير بطارية', status: 'جاهز للتسليم', cost: 280 },
  ]);
  const [newTicket, setNewTicket] = useState({ customer: '', device: '', serial: '', issue: '', cost: 200 });

  const [assets, setAssets] = useState([
    { id: 1, name: 'سيرفر وأجهزة كمبيوتر المكتب', cost: 45000, rate: 20, date: '2025-01-01' },
    { id: 2, name: 'سيارة توصيل وتوزيع', cost: 320000, rate: 15, date: '2024-06-01' },
  ]);
  const [newAsset, setNewAsset] = useState({ name: '', cost: '', rate: 15 });

  const [rooms, setRooms] = useState([
    { id: '101', type: 'جناح فندقي', rate: 1800, status: 'available', guest: '—' },
    { id: '102', type: 'غرفة مزدوجة', rate: 1200, status: 'occupied', guest: 'أ. خالد العتيبي' },
    { id: '201', type: 'شقة مفروشة', rate: 2400, status: 'reserved', guest: 'م. أحمد محمود' },
  ]);

  const [payroll, setPayroll] = useState([
    { id: 1, name: 'أحمد سامي', role: 'كاشير مبيعات', salary: 6500, bonus: 450, status: 'paid' },
    { id: 2, name: 'سارة محمد', role: 'محاسب مالي', salary: 9500, bonus: 0, status: 'pending' },
  ]);

  const [apiKey, setApiKey] = useState('elm_live_9f8a2c71b4d0e3f6a82101124158545');

  // 1. E-COMMERCE STORE (المتجر الإلكتروني)
  if (moduleId === 'ecommerce') {
    const storeUrl = 'https://etaar03-oss.github.io/ELMGHRABI/';
    return (
      <div className="space-y-5">
        <div className="rounded-2xl gradient-brand-rtl p-6 text-white flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2"><ShoppingBag className="w-6 h-6" /> {t('المتجر الإلكتروني (متجر المغربي)', 'ELMGHRABI E-Commerce Store')}</h1>
            <p className="text-xs text-blue-100 mt-1">{t('متجرك الإلكتروني المتزامن تلقائياً مع المخزون ونقطة البيع.', 'Online store synced live with your inventory.')}</p>
          </div>
          <button onClick={() => { navigator.clipboard?.writeText(storeUrl); showToast(t('تم نسخ رابط المتجر', 'Store URL copied')); }} className="px-4 py-2 rounded-xl bg-white text-blue-700 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer">
            <Copy className="w-4 h-4" /> {t('نسخ رابط المتجر', 'Copy Store Link')}
          </button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {products.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2">
              <div className="flex justify-between items-center">
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-black">{t('معروض بالمتجر', 'Online')}</span>
                <span className="text-[10px] font-mono text-slate-400">{p.sku}</span>
              </div>
              <div className="font-extrabold text-sm text-slate-900">{p.name}</div>
              <div className="font-black text-blue-600 text-sm">{formatMoney(p.salePrice)}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. MULTI-CURRENCY (العملات المتعددة)
  if (moduleId === 'multi-currency') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Globe className="w-5 h-5 text-blue-600" /> {t('إدارة العملات المتعددة وأسعار الصرف', 'Multi-Currency Exchange Rates')}</h1>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('العملة', 'Currency')}</th>
                <th className="px-4 py-3 text-center">{t('الكود', 'Code')}</th>
                <th className="px-4 py-3 text-center">{t('الرمز', 'Symbol')}</th>
                <th className="px-4 py-3 text-end">{t('سعر الصرف مقابل 1 دولار ($)', 'Rate per 1 USD')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CURRENCIES.map((c) => (
                <tr key={c.code}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{c.nameAr}</td>
                  <td className="px-4 py-3 text-center font-mono font-bold text-blue-600">{c.code}</td>
                  <td className="px-4 py-3 text-center font-bold">{c.symbol}</td>
                  <td className="px-4 py-3 text-end font-mono font-black">{c.rateFromUsd}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. E-MENU / DIGITAL CATALOG (المنيو الإلكتروني)
  if (moduleId === 'emenu') {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><QrCode className="w-5 h-5 text-emerald-600" /> {t('المنيو والكتالوج الإلكتروني (QR Menu)', 'Digital QR Menu & Catalog')}</h1>
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 flex flex-col sm:flex-row items-center gap-6">
          <QrCodeSvg value="https://etaar03-oss.github.io/ELMGHRABI/?menu=1" size={130} />
          <div className="space-y-2 text-center sm:text-start">
            <h2 className="font-black text-lg text-slate-900">{settings.businessName} — {t('الكتالوج التفاعلي', 'Interactive Catalog')}</h2>
            <p className="text-xs text-slate-500">{t('يمكن للعملاء مسح رمز QR لتصفح جميع أصنافك وأسعارك مباشرة من هواتفهم.', 'Customers scan this QR code to browse your live catalog & prices.')}</p>
            <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('طباعة ستاند QR للطاولات', 'Print QR Table Stand')}</button>
          </div>
        </div>
      </div>
    );
  }

  // 4. HR & PAYROLL (الموارد البشرية والرواتب)
  if (moduleId === 'hr') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Users className="w-5 h-5 text-blue-600" /> {t('الموارد البشرية وكشوف الرواتب (HR)', 'HR & Payroll Management')}</h1>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الموظف', 'Employee')}</th>
                <th className="px-4 py-3 text-start">{t('الوظيفة', 'Role')}</th>
                <th className="px-4 py-3 text-end">{t('الراتب الأساسي', 'Base Salary')}</th>
                <th className="px-4 py-3 text-end">{t('حوافز / عمولات', 'Bonus')}</th>
                <th className="px-4 py-3 text-center">{t('الصرف', 'Payroll')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payroll.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 text-slate-500">{p.role}</td>
                  <td className="px-4 py-3 text-end font-bold">{formatMoney(p.salary)}</td>
                  <td className="px-4 py-3 text-end text-emerald-700 font-bold">{formatMoney(p.bonus)}</td>
                  <td className="px-4 py-3 text-center">
                    {p.status === 'paid' ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[11px]">{t('تم الصرف', 'Paid')}</span>
                    ) : (
                      <button onClick={() => { setPayroll((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: 'paid' } : x))); showToast(t('تم صرف الراتب بنجاح', 'Salary paid')); }} className="px-3 py-1 rounded-lg bg-blue-600 text-white font-bold cursor-pointer">{t('صرف الراتب', 'Pay Now')}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 5. CRM (إدارة علاقات العملاء)
  if (moduleId === 'crm') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Handshake className="w-5 h-5 text-emerald-600" /> {t('إدارة علاقات العملاء والعملاء المحتملين (CRM)', 'CRM & Leads Pipeline')}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newLead.name) return;
            setLeads((p) => [{ id: Date.now(), ...newLead, source: 'إدخال مباشر', stage: 'جديد', value: Number(newLead.value || 0) }, ...p]);
            setNewLead({ name: '', phone: '', value: '' });
            showToast(t('تمت إضافة العميل المحتمل', 'Lead added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-4 gap-2"
        >
          <input required placeholder={t('اسم العميل المحتمل *', 'Lead Name *')} value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input placeholder={t('رقم الهاتف / واتساب', 'Phone')} value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input type="number" placeholder={t('القيمة المتوقعة', 'Deal Value')} value={newLead.value} onChange={(e) => setNewLead({ ...newLead, value: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"><Plus className="w-3.5 h-3.5 inline me-1" />{t('إضافة عميل محتمل', 'Add Lead')}</button>
        </form>
        <div className="grid sm:grid-cols-2 gap-4">
          {leads.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between">
              <div>
                <div className="font-black text-sm text-slate-900">{l.name}</div>
                <div className="text-xs text-slate-500">{l.source} • <b className="text-blue-600">{formatMoney(l.value)}</b></div>
              </div>
              <a href={`https://wa.me/${String(l.phone || '201124158545').replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </a>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 6. ASSETS (الأصول والإهلاك)
  if (moduleId === 'assets') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Building className="w-5 h-5 text-blue-600" /> {t('إدارة الأصول الثابتة والإهلاك', 'Fixed Assets & Depreciation')}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newAsset.name) return;
            setAssets((p) => [...p, { id: Date.now(), name: newAsset.name, cost: Number(newAsset.cost || 0), rate: Number(newAsset.rate || 10), date: new Date().toISOString().slice(0, 10) }]);
            setNewAsset({ name: '', cost: '', rate: 15 });
            showToast(t('تم تسجيل الأصل الثابت', 'Asset recorded'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-4 gap-2"
        >
          <input required placeholder={t('اسم الأصل *', 'Asset Name *')} value={newAsset.name} onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input type="number" required placeholder={t('تكلفة الشراء *', 'Cost *')} value={newAsset.cost} onChange={(e) => setNewAsset({ ...newAsset, cost: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input type="number" placeholder={t('نسبة الإهلاك السنوي %', 'Depr %')} value={newAsset.rate} onChange={(e) => setNewAsset({ ...newAsset, rate: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة أصل', 'Add Asset')}</button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الأصل', 'Asset')}</th>
                <th className="px-4 py-3 text-end">{t('التكلفة', 'Cost')}</th>
                <th className="px-4 py-3 text-center">{t('الإهلاك السنوي', 'Annual Depr.')}</th>
                <th className="px-4 py-3 text-end">{t('القيمة الدفترية الصافية', 'Net Book Value')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assets.map((a) => {
                const depr = Math.round((a.cost * a.rate) / 100);
                return (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{a.name}</td>
                    <td className="px-4 py-3 text-end font-bold">{formatMoney(a.cost)}</td>
                    <td className="px-4 py-3 text-center text-rose-600 font-bold">{a.rate}% ({formatMoney(depr)})</td>
                    <td className="px-4 py-3 text-end font-black text-emerald-700">{formatMoney(a.cost - depr)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 7. MAINTENANCE & WARRANTY (مراكز الصيانة والضمان)
  if (moduleId === 'maintenance') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Wrench className="w-5 h-5 text-amber-600" /> {t('مراكز الصيانة وتذاكر الضمان', 'Repair & Warranty Center')}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTicket.customer || !newTicket.device) return;
            setTickets((p) => [{ id: `REP-${101 + p.length}`, ...newTicket, status: 'قيد الفحص' }, ...p]);
            setNewTicket({ customer: '', device: '', serial: '', issue: '', cost: 200 });
            showToast(t('تم فتح تذكرة صيانة جديدة', 'Repair ticket created'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-5 gap-2"
        >
          <input required placeholder={t('العميل *', 'Customer *')} value={newTicket.customer} onChange={(e) => setNewTicket({ ...newTicket, customer: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input required placeholder={t('الجهاز *', 'Device *')} value={newTicket.device} onChange={(e) => setNewTicket({ ...newTicket, device: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input placeholder={t('السيريال #', 'Serial #')} value={newTicket.serial} onChange={(e) => setNewTicket({ ...newTicket, serial: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
          <input placeholder={t('وصف العطل', 'Issue')} value={newTicket.issue} onChange={(e) => setNewTicket({ ...newTicket, issue: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('تذكرة صيانة', 'Add Ticket')}</button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">#</th>
                <th className="px-4 py-3 text-start">{t('العميل', 'Customer')}</th>
                <th className="px-4 py-3 text-start">{t('الجهاز والسيريال', 'Device & Serial')}</th>
                <th className="px-4 py-3 text-start">{t('العطل', 'Issue')}</th>
                <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((tk) => (
                <tr key={tk.id}>
                  <td className="px-4 py-3 font-mono font-bold text-blue-600">{tk.id}</td>
                  <td className="px-4 py-3 font-bold">{tk.customer}</td>
                  <td className="px-4 py-3">{tk.device} <span className="font-mono text-slate-400">({tk.serial})</span></td>
                  <td className="px-4 py-3 text-slate-600">{tk.issue}</td>
                  <td className="px-4 py-3 text-center"><span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">{tk.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 8. HOTELS & BOOKINGS (الفنادق والحجوزات)
  if (moduleId === 'hotels') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Hotel className="w-5 h-5 text-indigo-600" /> {t('إدارة الحجوزات والفنادق والشقق', 'Hotels & Rooms Booking')}</h1>
        <div className="grid sm:grid-cols-3 gap-4">
          {rooms.map((rm) => (
            <div key={rm.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="font-black text-base text-slate-900">{t('غرفة / وحدة', 'Unit')} #{rm.id}</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${rm.status === 'available' ? 'bg-emerald-100 text-emerald-700' : rm.status === 'occupied' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                  {rm.status === 'available' ? 'متاحة' : rm.status === 'occupied' ? 'مشغولة' : 'محجوزة'}
                </span>
              </div>
              <div className="text-xs text-slate-500">{rm.type} • {t('النزيل:', 'Guest:')} <b>{rm.guest}</b></div>
              <div className="font-black text-blue-600 text-sm">{formatMoney(rm.rate)} / {t('ليلة', 'night')}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 9. ZATCA / MANUFACTURING / API
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
        {moduleId === 'zatca' ? <ShieldCheck className="w-5 h-5 text-emerald-600" /> : moduleId === 'api' ? <Code2 className="w-5 h-5 text-blue-600" /> : <Cog className="w-5 h-5 text-indigo-600" />}
        {moduleId === 'zatca'
          ? t('الربط مع الفاتورة الإلكترونية (ZATCA Phase 2)', 'ZATCA E-Invoicing Compliance')
          : moduleId === 'api'
          ? t('الربط البرمجي (REST API & Webhooks)', 'REST API Integration')
          : t('التصنيع وخطوط الإنتاج (BOM)', 'Manufacturing & BOM')}
      </h1>
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 space-y-3 text-xs">
        {moduleId === 'api' ? (
          <>
            <div className="font-bold text-slate-600">{t('مفتاح الربط البرمجي الخاص بمنشأتك (API Key):', 'Your Business API Key:')}</div>
            <div className="flex gap-2">
              <input readOnly dir="ltr" value={apiKey} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold" />
              <button onClick={() => { navigator.clipboard?.writeText(apiKey); showToast(t('تم نسخ مفتاح API', 'API Key copied')); }} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">{t('نسخ', 'Copy')}</button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2.5 text-emerald-700 font-extrabold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            <span>
              {moduleId === 'zatca'
                ? t(`جميع الفواتير (${invoices.length} فاتورة) مزودة برمز QR مشفّر ومتوافق مع متطلبات الفاتورة الإلكترونية.`, `${invoices.length} invoices signed with QR code.`)
                : t('موديول التصنيع ووصفات الإنتاج مفعّل وجاهز لإدارة المواد الخام وخطوط الإنتاج.', 'Manufacturing BOM module is active and ready.')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
