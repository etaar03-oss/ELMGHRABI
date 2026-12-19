import React, { useState, useEffect } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import {
  ShoppingBag,
  Globe,
  QrCode,
  Users,
  Handshake,
  Plus,
  Copy,
  CheckCircle2,
  MessageCircle,
  Printer,
  ArrowLeftRight,
  Clock,
  FilePlus2,
  UserPlus,
  ExternalLink,
} from 'lucide-react';
import { CURRENCIES } from '../data/seedData';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { useApp } from '../context/AppContext';
import { db } from '../firebase';
import { buildCleanStoreUrl, resolveStoreSlug } from '../utils/cleanRoutes';

export function AddonsCommerceHrCrmPage({ moduleId }) {
  const {
    products,
    settings,
    user,
    addonData,
    updateAddonData,
    createInvoice,
    saveContact,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const storeId = (user?.businessId || user?.uid || 'elmghrabi-main').replace(/[^a-zA-Z0-9_-]/g, '');
  const savedCfgSlug = ((addonData.store_config || [])[0] || {}).storeSlug;
  const storeSlug = resolveStoreSlug(
    { ...(addonData.ecommerce || {}), storeSlug: savedCfgSlug },
    settings,
    storeId
  );
  const liveStoreUrl = buildCleanStoreUrl(storeSlug);

  const syncPublicStore = async (customEcom) => {
    const cfg = customEcom || addonData.ecommerce || {};
    const hidden = new Set(cfg.hiddenIds || []);
    const currObj = CURRENCIES.find((c) => c.code === settings.currency) || CURRENCIES[0];
    const activeSlug = resolveStoreSlug({ ...cfg, storeSlug: savedCfgSlug }, settings, storeId);
    const payload = {
      storeId,
      storeSlug: activeSlug,
      storeName: cfg.storeName || settings.businessName || 'متجر المغربي',
      address: settings.address || '',
      whatsapp: cfg.whatsapp || settings.phone || '01124158545',
      deliveryFee: Number(cfg.deliveryFee ?? 45),
      currency: settings.currency || 'EGP',
      currencySymbol: currObj?.symbol || 'ج.م',
      updatedAt: new Date().toISOString(),
      products: (products || [])
        .filter((p) => p.active !== false && !p.notForSelling && !hidden.has(p.id))
        .map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku || '',
          category: p.category || 'عام',
          salePrice: Number(p.salePrice || 0),
          stock: Number(p.stock || 0),
          description: p.description || '',
          image: p.image || p.imageUrl || '',
        })),
    };
    try {
      const serialized = JSON.stringify(payload);
      localStorage.setItem(`elmghrabi_public_store_${storeId}`, serialized);
      localStorage.setItem(`elmghrabi_public_store_slug_${activeSlug}`, serialized);
      if (db) {
        const cleanDoc = JSON.parse(serialized);
        await Promise.all([
          setDoc(doc(db, 'publicCustomerPortals', `store_${storeId}`), cleanDoc),
          setDoc(doc(db, 'publicCustomerPortals', `slug_${activeSlug}`), cleanDoc),
        ]);
      }
    } catch {
      // ignore offline sync errors
    }
  };

  useEffect(() => {
    if (moduleId === 'ecommerce') {
      syncPublicStore();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleId, products.length, addonData.ecommerce]);

  const [subTab, setSubTab] = useState(0);

  // =========================================================================
  // 1. E-COMMERCE STORE (المتجر الإلكتروني — 4 Full Tabs)
  // =========================================================================
  const ecom = addonData.ecommerce || {
    storeName: settings.businessName,
    deliveryFee: 45,
    whatsapp: '01124158545',
    online: true,
    hiddenIds: [],
    orders: [
      { id: 'ORD-501', date: '2026-12-15', customer: 'أ. طارق منصور', phone: '01098765432', item: 'طابعة فواتير حرارية 80mm', qty: 1, total: 2145, status: 'جديد' },
      { id: 'ORD-502', date: '2026-12-14', customer: 'م. هاني السيد', phone: '01124158545', item: 'قارئ باركود لاسلكي 2D', qty: 2, total: 2845, status: 'تم الشحن' },
    ],
  };

  // 2. MULTI-CURRENCY
  const mc = addonData.multiCurrency || {
    rates: CURRENCIES.map((c) => ({ ...c, active: true })),
  };
  const [convAmt, setConvAmt] = useState(100);
  const [convFrom, setConvFrom] = useState('USD');
  const [convTo, setConvTo] = useState('EGP');

  // 3. E-MENU
  const emenu = addonData.emenu || {
    tables: ['طاولة 1', 'طاولة 2', 'طاولة 3', 'طاولة 4'],
    soldOutIds: [],
  };
  const [newTable, setNewTable] = useState('');

  // 4. HR & PAYROLL
  const hr = addonData.hr || {
    attendance: [
      { id: 1, name: 'أحمد سامي', date: new Date().toISOString().slice(0, 10), checkIn: '09:02 ص', checkOut: '05:00 م', status: 'حاضر' },
      { id: 2, name: 'سارة محمد', date: new Date().toISOString().slice(0, 10), checkIn: '08:55 ص', checkOut: '—', status: 'مناوب حالياً' },
    ],
    leaves: [
      { id: 1, name: 'أحمد سامي', type: 'إجازة اعتيادية', days: 2, from: '2026-12-20', status: 'معلق' },
    ],
    payroll: [
      { id: 1, name: 'أحمد سامي', role: 'كاشير مبيعات', base: 6500, bonus: 450, deduct: 0, status: 'paid' },
      { id: 2, name: 'سارة محمد', role: 'محاسب مالي', base: 9500, bonus: 300, deduct: 150, status: 'pending' },
    ],
    tasks: [
      { id: 1, title: 'جرد مخزن المعادي الشهري', assignee: 'أحمد سامي', due: '2026-12-22', done: false },
    ],
  };
  const [newTask, setNewTask] = useState('');

  // 5. CRM
  const crm = addonData.crm || {
    leads: [
      { id: 1, name: 'شركة الرواد للتجارة', phone: '201124158545', source: 'واتساب', stage: 'مهتم', value: 18500 },
      { id: 2, name: 'مطاعم النخيل', phone: '201012345678', source: 'فيسبوك', stage: 'تم التواصل', value: 9200 },
    ],
    followups: [
      { id: 1, lead: 'شركة الرواد للتجارة', date: '2026-12-16', note: 'إرسال عرض سعر لـ 3 نقاط بيع', done: false },
    ],
    campaigns: [
      { id: 1, name: 'عرض نهاية السنة 2026', channel: 'واتساب', sent: 140, status: 'مكتملة' },
    ],
  };
  const [newLead, setNewLead] = useState({ name: '', phone: '', value: '', source: 'واتساب' });
  const [newFollowup, setNewFollowup] = useState({ lead: '', date: new Date().toISOString().slice(0, 10), note: '' });
  const [newCampaign, setNewCampaign] = useState({ name: '', channel: 'واتساب', sent: '50' });

  // ======================== RENDER 1: E-COMMERCE ========================
  if (moduleId === 'ecommerce') {
    const storeUrl = liveStoreUrl;
    const convertOrderToInvoice = async (ord) => {
      await createInvoice({
        customerName: ord.customer,
        items: [{ productId: 'ecom', name: ord.item, qty: ord.qty, price: Math.round(ord.total / ord.qty) }],
        subtotal: ord.total,
        discount: 0,
        vatAmount: 0,
        total: ord.total,
        paidAmount: ord.total,
        paymentMethod: 'متجر إلكتروني',
        status: 'paid',
      });
      updateAddonData('ecommerce', {
        ...ecom,
        orders: ecom.orders.map((o) => (o.id === ord.id ? { ...o, status: 'مكتمل (تمت الفوترة)' } : o)),
      });
    };

    return (
      <div className="space-y-5">
        <div className="rounded-2xl gradient-brand-rtl p-5 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black flex items-center gap-2">
              <ShoppingBag className="w-6 h-6" /> {t('المتجر الإلكتروني (متجر المغربي)', 'ELMGHRABI E-Commerce')}
            </h1>
            <p className="text-xs text-blue-100 mt-1">{t('إدارة المتجر، المنتجات المعروضة، الطلبات الواردة، والتحويل المباشر لفواتير.', 'Manage storefront, products, online orders, and invoice conversion.')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => syncPublicStore(ecom)}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold flex items-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" /> {t('فتح المتجر العام', 'Open Public Store')}
            </a>
            <button
              onClick={async () => {
                await syncPublicStore(ecom);
                navigator.clipboard?.writeText(storeUrl);
                showToast(t('تم مزامنة المتجر ونسخ الرابط العام بنجاح!', 'Store synced & public URL copied!'));
              }}
              className="px-4 py-2 rounded-xl bg-white text-blue-700 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-4 h-4" /> {t('نسخ رابط المتجر', 'Copy URL')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[t('الطلبات الواردة', 'Online Orders'), t('منتجات المتجر', 'Store Products'), t('إعدادات المتجر', 'Store Settings'), t('معاينة المتجر الحي', 'Live Preview')].map((lb, idx) => (
            <button key={idx} onClick={() => setSubTab(idx)} className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${subTab === idx ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{lb}</button>
          ))}
        </div>

        {subTab === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">#</th>
                  <th className="px-4 py-3 text-start">{t('العميل', 'Customer')}</th>
                  <th className="px-4 py-3 text-start">{t('الطلب', 'Item')}</th>
                  <th className="px-4 py-3 text-end">{t('الإجمالي', 'Total')}</th>
                  <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-4 py-3 text-center">{t('إجراء', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ecom.orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="px-4 py-3 font-mono font-bold text-blue-600">{ord.id}</td>
                    <td className="px-4 py-3 font-bold">{ord.customer} <div className="text-[10px] text-slate-400 font-mono">{ord.phone}</div></td>
                    <td className="px-4 py-3">{ord.item} × {ord.qty}</td>
                    <td className="px-4 py-3 text-end font-black">{formatMoney(ord.total)}</td>
                    <td className="px-4 py-3 text-center"><span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">{ord.status}</span></td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => convertOrderToInvoice(ord)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">
                        <FilePlus2 className="w-3.5 h-3.5" /> {t('تحويل لفاتورة', 'To Invoice')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 1 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {products.map((p) => {
              const hidden = (ecom.hiddenIds || []).includes(p.id);
              return (
                <div key={p.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                  <div className="font-extrabold text-xs text-slate-900 line-clamp-2">{p.name}</div>
                  <div className="font-black text-blue-600 text-sm">{formatMoney(p.salePrice)}</div>
                  <button
                    onClick={() => {
                      const next = hidden ? ecom.hiddenIds.filter((x) => x !== p.id) : [...(ecom.hiddenIds || []), p.id];
                      updateAddonData('ecommerce', { ...ecom, hiddenIds: next });
                      showToast(hidden ? t('تم إظهار الصنف بالمتجر', 'Product visible') : t('تم إخفاء الصنف من المتجر', 'Product hidden'));
                    }}
                    className={`w-full py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${hidden ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700'}`}
                  >
                    {hidden ? t('مخفي (اضغط للإظهار)', 'Hidden') : t('معروض في المتجر ✓', 'Visible Online ✓')}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {subTab === 2 && (
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 max-w-xl space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('اسم المتجر الإلكتروني', 'Store Name')}</label>
              <input value={ecom.storeName} onChange={(e) => updateAddonData('ecommerce', { ...ecom, storeName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('رسوم التوصيل الافتراضية', 'Delivery Fee')}</label>
                <input type="number" value={ecom.deliveryFee} onChange={(e) => updateAddonData('ecommerce', { ...ecom, deliveryFee: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('رقم واتساب الطلبات', 'Orders WhatsApp')}</label>
                <input value={ecom.whatsapp} onChange={(e) => updateAddonData('ecommerce', { ...ecom, whatsapp: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
              </div>
            </div>
          </div>
        )}

        {subTab === 3 && (
          <div className="bg-white rounded-3xl border-4 border-slate-900 p-5 max-w-2xl mx-auto space-y-4 shadow-xl">
            <div className="text-center border-b border-slate-100 pb-3">
              <div className="font-black text-lg text-emerald-700">{ecom.storeName}</div>
              <div className="text-xs text-slate-400">{t('اطلب مباشرة عبر واتساب:', 'Order via WhatsApp:')} {ecom.whatsapp}</div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {products.filter((p) => !(ecom.hiddenIds || []).includes(p.id)).slice(0, 4).map((p) => (
                <div key={p.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-xs text-slate-900">{p.name}</div>
                    <div className="font-black text-blue-600 text-xs mt-1">{formatMoney(p.salePrice)}</div>
                  </div>
                  <button
                    onClick={() => {
                      const newOrd = { id: `ORD-${500 + ecom.orders.length + 1}`, date: new Date().toISOString().slice(0, 10), customer: 'عميل متجر تجريبي', phone: ecom.whatsapp, item: p.name, qty: 1, total: Number(p.salePrice) + Number(ecom.deliveryFee || 0), status: 'جديد' };
                      updateAddonData('ecommerce', { ...ecom, orders: [newOrd, ...ecom.orders] });
                      showToast(t('تم تسجيل طلب تجريبي في تبويب الطلبات الواردة!', 'Test order added!'));
                    }}
                    className="px-3 py-1.5 rounded-xl gradient-brand-rtl text-white text-[11px] font-extrabold cursor-pointer shrink-0"
                  >
                    {t('اطلب الآن', 'Order')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ======================== RENDER 2: MULTI-CURRENCY ========================
  if (moduleId === 'multi-currency') {
    const fromObj = mc.rates.find((r) => r.code === convFrom) || mc.rates[0];
    const toObj = mc.rates.find((r) => r.code === convTo) || mc.rates[1];
    const converted = Math.round(((Number(convAmt || 0) / fromObj.rateFromUsd) * toObj.rateFromUsd) * 100) / 100;

    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Globe className="w-5 h-5 text-blue-600" /> {t('إدارة العملات المتعددة ومحوّل أسعار الصرف', 'Multi-Currency & Exchange Rates')}</h1>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 grid sm:grid-cols-4 gap-3 items-end text-xs">
          <div>
            <label className="block font-bold text-slate-500 mb-1">{t('المبلغ', 'Amount')}</label>
            <input type="number" value={convAmt} onChange={(e) => setConvAmt(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
          </div>
          <div>
            <label className="block font-bold text-slate-500 mb-1">{t('من عملة', 'From')}</label>
            <select value={convFrom} onChange={(e) => setConvFrom(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
              {mc.rates.map((r) => <option key={r.code} value={r.code}>{r.nameAr} ({r.code})</option>)}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-500 mb-1">{t('إلى عملة', 'To')}</label>
            <select value={convTo} onChange={(e) => setConvTo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
              {mc.rates.map((r) => <option key={r.code} value={r.code}>{r.nameAr} ({r.code})</option>)}
            </select>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <div className="text-[10px] font-bold text-emerald-700">{t('النتيجة الفورية', 'Converted')}</div>
            <div className="text-base font-black text-emerald-800">{converted.toLocaleString()} {toObj.symbol}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('العملة', 'Currency')}</th>
                <th className="px-4 py-3 text-center">{t('الكود', 'Code')}</th>
                <th className="px-4 py-3 text-center">{t('سعر الصرف مقابل 1$', 'Rate per $1')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mc.rates.map((c, idx) => (
                <tr key={c.code}>
                  <td className="px-4 py-2.5 font-extrabold text-slate-900">{c.nameAr} ({c.symbol})</td>
                  <td className="px-4 py-2.5 text-center font-mono font-bold text-blue-600">{c.code}</td>
                  <td className="px-4 py-2.5 text-center">
                    <input
                      type="number"
                      step="0.01"
                      value={c.rateFromUsd}
                      onChange={(e) => {
                        const next = mc.rates.map((x, i) => (i === idx ? { ...x, rateFromUsd: Number(e.target.value) || 1 } : x));
                        updateAddonData('multiCurrency', { ...mc, rates: next });
                      }}
                      className="w-24 px-2 py-1 rounded-lg border border-slate-200 text-center font-mono font-black"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ======================== RENDER 3: E-MENU ========================
  if (moduleId === 'emenu') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><QrCode className="w-5 h-5 text-emerald-600" /> {t('المنيو والكتالوج الإلكتروني (QR Menu)', 'Digital QR Menu')}</h1>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print"><Printer className="w-4 h-4 inline me-1" /> {t('طباعة باركود الطاولات', 'Print Table QRs')}</button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTable.trim()) return;
            updateAddonData('emenu', { ...emenu, tables: [...emenu.tables, newTable.trim()] });
            setNewTable('');
            showToast(t('تمت إضافة الطاولة وتوليد QR الخاص بها', 'Table QR added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 flex gap-2 no-print"
        >
          <input value={newTable} onChange={(e) => setNewTable(e.target.value)} placeholder={t('اسم الطاولة أو القسم الجديد (مثال: طاولة 5)...', 'New table name...')} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة طاولة', 'Add Table')}</button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {emenu.tables.map((tb, i) => (
            <div key={i} className="bg-white rounded-2xl p-4 border border-slate-200/80 text-center space-y-2">
              <div className="font-black text-sm text-emerald-700">{settings.businessName}</div>
              <div className="flex justify-center"><QrCodeSvg value={`${typeof window !== 'undefined' ? window.location.origin + (window.location.pathname.startsWith('/ELMGHRABI') ? '/ELMGHRABI/' : '/') : 'https://elmghrabi-cloud.web.app/'}?table=${i + 1}`} size={108} /></div>
              <div className="font-extrabold text-xs text-slate-800">{tb}</div>
              <div className="text-[10px] text-slate-400">{t('امسح لتصفح المنيو', 'Scan for Menu')}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ======================== RENDER 4: HR & PAYROLL ========================
  if (moduleId === 'hr') {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Users className="w-5 h-5 text-blue-600" /> {t('الموارد البشرية والرواتب (HR & Payroll)', 'HR & Payroll Suite')}</h1>
        <div className="flex flex-wrap gap-1.5">
          {[t('الحضور والانصراف', 'Attendance'), t('كشوف الرواتب', 'Payroll'), t('طلبات الإجازات', 'Leaves'), t('المهام اليومية', 'Tasks')].map((lb, idx) => (
            <button key={idx} onClick={() => setSubTab(idx)} className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${subTab === idx ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{lb}</button>
          ))}
        </div>

        {subTab === 0 && (
          <div className="space-y-3">
            <button
              onClick={() => {
                const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
                updateAddonData('hr', {
                  ...hr,
                  attendance: [{ id: Date.now(), name: 'مصطفى المغربي', date: new Date().toISOString().slice(0, 10), checkIn: nowTime, checkOut: '—', status: 'حاضر الآن' }, ...hr.attendance],
                });
                showToast(t('تم تسجيل بصمة الحضور بنجاح!', 'Attendance checked in!'));
              }}
              className="px-4 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Clock className="w-4 h-4" /> {t('تسجيل بصمة حضور فورية الآن', 'Quick Check-In Now')}
            </button>
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('الموظف', 'Employee')}</th>
                    <th className="px-4 py-3 text-center">{t('التاريخ', 'Date')}</th>
                    <th className="px-4 py-3 text-center">{t('الحضور', 'Check In')}</th>
                    <th className="px-4 py-3 text-center">{t('الانصراف', 'Check Out')}</th>
                    <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hr.attendance.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-extrabold">{a.name}</td>
                      <td className="px-4 py-3 text-center font-mono text-slate-500">{a.date}</td>
                      <td className="px-4 py-3 text-center font-bold text-emerald-700">{a.checkIn}</td>
                      <td className="px-4 py-3 text-center">{a.checkOut}</td>
                      <td className="px-4 py-3 text-center"><span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">{a.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 1 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('الموظف', 'Employee')}</th>
                  <th className="px-4 py-3 text-end">{t('الأساسي', 'Base')}</th>
                  <th className="px-4 py-3 text-end">{t('حوافز', 'Bonus')}</th>
                  <th className="px-4 py-3 text-end">{t('خصومات', 'Deductions')}</th>
                  <th className="px-4 py-3 text-end">{t('صافي الراتب', 'Net Salary')}</th>
                  <th className="px-4 py-3 text-center">{t('الصرف', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hr.payroll.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-extrabold">{p.name} <div className="text-[10px] text-slate-400">{p.role}</div></td>
                    <td className="px-4 py-3 text-end">{formatMoney(p.base)}</td>
                    <td className="px-4 py-3 text-end text-emerald-700">+{formatMoney(p.bonus)}</td>
                    <td className="px-4 py-3 text-end text-rose-600">-{formatMoney(p.deduct)}</td>
                    <td className="px-4 py-3 text-end font-black text-blue-700">{formatMoney(p.base + p.bonus - p.deduct)}</td>
                    <td className="px-4 py-3 text-center">
                      {p.status === 'paid' ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-extrabold">تم الصرف</span>
                      ) : (
                        <button
                          onClick={() => {
                            updateAddonData('hr', { ...hr, payroll: hr.payroll.map((x) => (x.id === p.id ? { ...x, status: 'paid' } : x)) });
                            showToast(t('تم صرف الراتب بنجاح', 'Salary paid'));
                          }}
                          className="px-3 py-1 rounded-lg bg-blue-600 text-white font-bold cursor-pointer"
                        >
                          {t('صرف الآن', 'Pay')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 2 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
            {hr.leaves.map((lv) => (
              <div key={lv.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-black text-slate-900">{lv.name} — {lv.type}</div>
                  <div className="text-slate-500">{lv.days} أيام بدءاً من {lv.from}</div>
                </div>
                <button
                  onClick={() => {
                    updateAddonData('hr', { ...hr, leaves: hr.leaves.map((x) => (x.id === lv.id ? { ...x, status: 'موافق عليه' } : x)) });
                    showToast(t('تمت الموافقة على الإجازة', 'Leave approved'));
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${lv.status === 'موافق عليه' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-600 text-white'}`}
                >
                  {lv.status === 'موافق عليه' ? '✓ تمت الموافقة' : 'موافقة على الإجازة'}
                </button>
              </div>
            ))}
          </div>
        )}

        {subTab === 3 && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTask.trim()) return;
                updateAddonData('hr', { ...hr, tasks: [{ id: Date.now(), title: newTask, assignee: 'فريق العمل', due: new Date().toISOString().slice(0, 10), done: false }, ...hr.tasks] });
                setNewTask('');
              }}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 flex gap-2"
            >
              <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder={t('أضف مهمة جديدة للموظفين...', 'New staff task...')} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة', 'Add')}</button>
            </form>
            <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
              {hr.tasks.map((tk) => (
                <label key={tk.id} className="p-4 flex items-center justify-between gap-2 text-xs cursor-pointer">
                  <span className="flex items-center gap-2 font-bold">
                    <input type="checkbox" checked={tk.done} onChange={() => updateAddonData('hr', { ...hr, tasks: hr.tasks.map((x) => (x.id === tk.id ? { ...x, done: !x.done } : x)) })} className="rounded text-emerald-600" />
                    <span className={tk.done ? 'line-through text-slate-400' : 'text-slate-800'}>{tk.title}</span>
                  </span>
                  <span className="text-slate-400 font-mono">{tk.due}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ======================== RENDER 5: CRM (4 Full Tabs) ========================
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2"><Handshake className="w-5 h-5 text-emerald-600" /> {t('إدارة علاقات العملاء (CRM)', 'CRM Pipeline & Follow-ups')}</h1>
        <ExcelToolbar
          compact
          filename={`ELMGHRABI-CRM-Leads-${new Date().toISOString().slice(0, 10)}.xlsx`}
          headers={['الاسم', 'الموبايل', 'المصدر', 'القيمة المتوقعة', 'المرحلة']}
          rows={crm.leads.map((l) => [l.name, l.phone, l.source, l.value, l.stage])}
        />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-white rounded-2xl p-3.5 border"><div className="text-slate-500 font-bold">العملاء المحتملون</div><div className="text-lg font-black mt-0.5">{crm.leads.length}</div></div>
        <div className="bg-white rounded-2xl p-3.5 border"><div className="text-slate-500 font-bold">قيمة الفرص البيعية</div><div className="text-lg font-black text-blue-700 mt-0.5">{formatMoney(crm.leads.reduce((s, l) => s + Number(l.value || 0), 0))}</div></div>
        <div className="bg-white rounded-2xl p-3.5 border"><div className="text-slate-500 font-bold">صفقات مغلقة بنجاح</div><div className="text-lg font-black text-emerald-700 mt-0.5">{crm.leads.filter((l) => l.stage === 'مغلق ناجح').length}</div></div>
        <div className="bg-white rounded-2xl p-3.5 border"><div className="text-slate-500 font-bold">الحملات التسويقية</div><div className="text-lg font-black text-indigo-700 mt-0.5">{crm.campaigns.length}</div></div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[t('العملاء المحتملون (Leads)', 'Leads'), t('المتابعات والمكالمات', 'Follow-ups'), t('الحملات التسويقية', 'Campaigns')].map((lb, idx) => (
          <button key={idx} onClick={() => setSubTab(idx)} className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${subTab === idx ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{lb}</button>
        ))}
      </div>

      {subTab === 0 && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newLead.name) return;
              updateAddonData('crm', { ...crm, leads: [{ id: Date.now(), ...newLead, stage: 'جديد', value: Number(newLead.value || 0) }, ...crm.leads] });
              setNewLead({ name: '', phone: '', value: '', source: 'واتساب' });
              showToast(t('تمت إضافة العميل المحتمل', 'Lead added'));
            }}
            className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-4 gap-2"
          >
            <input required placeholder={t('اسم العميل المحتمل *', 'Lead Name *')} value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <input placeholder={t('الهاتف / واتساب', 'Phone')} value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <input type="number" placeholder={t('قيمة الصفقة المتوقعة', 'Deal Value')} value={newLead.value} onChange={(e) => setNewLead({ ...newLead, value: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"><Plus className="w-3.5 h-3.5 inline me-1" /> {t('إضافة Lead', 'Add Lead')}</button>
          </form>
          <div className="grid md:grid-cols-2 gap-4">
            {crm.leads.map((l) => (
              <div key={l.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="font-black text-sm text-slate-900">{l.name}</div>
                    <div className="text-xs text-slate-500">{l.source} • <b className="text-blue-600">{formatMoney(l.value)}</b></div>
                  </div>
                  <select
                    value={l.stage}
                    onChange={(e) => updateAddonData('crm', { ...crm, leads: crm.leads.map((x) => (x.id === l.id ? { ...x, stage: e.target.value } : x)) })}
                    className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold bg-slate-50"
                  >
                    {['جديد', 'تم التواصل', 'مهتم', 'عرض سعر', 'مغلق ناجح'].map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href={`https://wa.me/${String(l.phone || '201124158545').replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold inline-flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> واتساب</a>
                  <button
                    onClick={async () => {
                      await saveContact({ type: 'customer', name: l.name, phone: l.phone || '01124158545', city: 'القاهرة', balance: 0 });
                      showToast(t('تم تحويله إلى عميل فعلي في جهات الاتصال!', 'Converted to real customer!'));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> {t('تحويل لعميل فعلي', 'Convert to Customer')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 1 && (
        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFollowup.lead || !newFollowup.note) return;
              updateAddonData('crm', { ...crm, followups: [{ id: Date.now(), ...newFollowup, done: false }, ...crm.followups] });
              setNewFollowup({ lead: '', date: new Date().toISOString().slice(0, 10), note: '' });
            }}
            className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-4 gap-2"
          >
            <input required placeholder={t('اسم العميل *', 'Lead *')} value={newFollowup.lead} onChange={(e) => setNewFollowup({ ...newFollowup, lead: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <input type="date" value={newFollowup.date} onChange={(e) => setNewFollowup({ ...newFollowup, date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <input required placeholder={t('ملاحظة المتابعة *', 'Note *')} value={newFollowup.note} onChange={(e) => setNewFollowup({ ...newFollowup, note: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('جدولة متابعة', 'Schedule')}</button>
          </form>
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
            {crm.followups.map((f) => (
              <div key={f.id} className="p-4 flex items-center justify-between text-xs">
                <div><b className="text-slate-900">{f.lead}</b> — {f.note} <span className="text-slate-400 font-mono ms-2">{f.date}</span></div>
                <button onClick={() => updateAddonData('crm', { ...crm, followups: crm.followups.map((x) => (x.id === f.id ? { ...x, done: !x.done } : x)) })} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${f.done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{f.done ? '✓ تم' : 'إنهاء'}</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 2 && (
        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCampaign.name.trim()) return;
              updateAddonData('crm', {
                ...crm,
                campaigns: [{ id: Date.now(), name: newCampaign.name.trim(), channel: newCampaign.channel, sent: Number(newCampaign.sent || 0), status: 'مفعلة' }, ...crm.campaigns],
              });
              setNewCampaign({ name: '', channel: 'واتساب', sent: '50' });
              showToast(t('تم إنشاء الحملة التسويقية بنجاح', 'Campaign created'));
            }}
            className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-4 gap-2"
          >
            <input required placeholder={t('اسم الحملة التسويقية *', 'Campaign Name *')} value={newCampaign.name} onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <select value={newCampaign.channel} onChange={(e) => setNewCampaign({ ...newCampaign, channel: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              <option value="واتساب">واتساب</option>
              <option value="بريد إلكتروني">بريد إلكتروني</option>
              <option value="فيسبوك / سوشيال">فيسبوك / سوشيال</option>
              <option value="رسائل SMS">رسائل SMS</option>
            </select>
            <input type="number" placeholder={t('العدد المستهدف', 'Reach')} value={newCampaign.sent} onChange={(e) => setNewCampaign({ ...newCampaign, sent: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إطلاق حملة جديدة', 'Add Campaign')}</button>
          </form>
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
            {crm.campaigns.map((cp) => (
              <div key={cp.id} className="p-4 flex items-center justify-between text-xs">
                <div><div className="font-black text-slate-900">{cp.name}</div><div className="text-slate-500">{cp.channel} • {cp.sent} مستلم</div></div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-extrabold">{cp.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
