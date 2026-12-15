import React, { useState } from 'react';
import {
  Settings,
  Building2,
  FileText,
  Barcode,
  Printer,
  Percent,
  Bell,
  Save,
  Database,
  Download,
  Cloud,
  ChevronDown,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';
import { BusinessSettingsPage } from './BusinessSettingsPage';
import { printThermalHtml } from '../components/InvoiceReceiptModal';

export function SystemSuitePage({ mode }) {
  const {
    settings,
    updateSettings,
    loadSampleData,
    isFirebaseConfigured,
    firebaseProjectId,
    products,
    invoices,
    purchases,
    contacts,
    expenses,
    checks,
    showToast,
    t,
    formatMoney,
  } = useApp();

  // 1. Main Business Settings (Exact 9 Horizontal Pill Tabs)
  const [settingsTab, setSettingsTab] = useState('business');
  const [form, setForm] = useState({
    ...settings,
    defaultProfitPct: settings.defaultProfitPct ?? 25,
    currencyPlacement: settings.currencyPlacement || 'after',
    timezone: settings.timezone || 'Africa/Cairo',
    accountingMethod: settings.accountingMethod || 'FIFO',
    dateFormat: settings.dateFormat || 'dd-mm-yyyy',
    timeFormat: settings.timeFormat || '12',
    skuPrefix: settings.skuPrefix || 'ELM-',
    defaultDiscount: settings.defaultDiscount ?? 0,
    posHideDraft: false,
    posHideHold: false,
    posEnableScale: false,
    sellAllowOverselling: false,
    purchaseEditPrice: true,
    productEnableExpiry: true,
    productEnableBrands: true,
    productEnableWarranty: true,
  });

  // 2. Branches / Locations
  const [branches, setBranches] = useState([
    { id: 'BL0001', name: settings.branchName || 'الفرع الرئيسي', address: 'القاهرة — مدينة نصر', city: 'القاهرة', country: 'مصر', priceGroup: 'السعر الأساسي', layout: 'Slim افتراضي', active: true },
    { id: 'BL0002', name: 'فرع المعادي', address: 'شارع 9 — المعادي', city: 'القاهرة', country: 'مصر', priceGroup: 'سعر الجملة', layout: 'Default', active: true },
  ]);
  const [newBranch, setNewBranch] = useState({ name: '', address: '', city: 'القاهرة', country: 'مصر' });

  // 3. Invoice Schemes & Layouts (2 Tabs)
  const [invTab, setInvTab] = useState('layouts');
  const [schemes, setSchemes] = useState([
    { id: 1, name: 'Default (افتراضي)', prefix: 'ELM-2026-', type: 'Sequential', start: 1001, count: invoices.length, digits: 4, isDefault: true },
    { id: 2, name: 'Thermal POS', prefix: 'POS-', type: 'Sequential', start: 1, count: 12, digits: 5, isDefault: false },
  ]);

  // 4. Barcode Label Settings
  const [barcodeSheets, setBarcodeSheets] = useState([
    { id: 1, name: '20 Labels per Sheet (A4)', desc: 'ورقة A4 — 20 ملصق مقاس 4×1 إنش', isDefault: true },
    { id: 2, name: '30 Labels per Sheet (A4)', desc: 'ورقة A4 — 30 ملصق مقاس 2.6×1 إنش', isDefault: false },
    { id: 3, name: 'Continuous Rolls 50×25mm', desc: 'رول حراري متصل لطابعات XPrinter', isDefault: false },
  ]);
  const [newBarcode, setNewBarcode] = useState({ name: '', desc: '' });

  // 5. Receipt Printers
  const [printers, setPrinters] = useState([
    { id: 1, name: 'XPrinter XP-Q200 Thermal 80mm', conn: 'Network / LAN', cap: 'Default', chars: 42, ip: '192.168.1.100', port: '9100' },
    { id: 2, name: 'Epson TM-T20III Cashier', conn: 'USB', cap: 'Simple', chars: 48, ip: '—', port: 'USB001' },
  ]);
  const [newPrinter, setNewPrinter] = useState({ name: '', conn: 'Network / LAN', chars: 42, ip: '192.168.1.101', port: '9100' });

  // 6. Tax Rates & Tax Groups
  const [taxRates, setTaxRates] = useState([
    { id: 1, name: 'ضريبة القيمة المضافة مصر (VAT)', rate: 14 },
    { id: 2, name: 'ضريبة القيمة المضافة السعودية (ZATCA)', rate: 15 },
    { id: 3, name: 'معفى من الضريبة', rate: 0 },
  ]);
  const [taxGroups, setTaxGroups] = useState([
    { id: 1, name: 'مجموعة ضريبة المبيعات + الخدمة', rate: 26, subs: 'VAT 14% + خدمة 12%' },
  ]);
  const [newTax, setNewTax] = useState({ name: '', rate: 14 });

  // 7. Notification Templates (3 Accordions + Variable Tags)
  const [openAcc, setOpenAcc] = useState('customers');
  const [custSubTab, setCustSubTab] = useState('بيع جديد');
  const [suppSubTab, setSuppSubTab] = useState('طلب جديد');
  const [tplSubject, setTplSubject] = useState('فاتورة جديدة من {business_name} — رقم {invoice_number}');
  const [tplBody, setTplBody] = useState(
    'أهلاً {contact_name}،\nشكراً لتعاملكم مع {business_name}.\nرقم الفاتورة: {invoice_number}\nالإجمالي: {total_amount}\nالمبلغ المدفوع: {paid_amount}\nالمتبقي: {due_amount}'
  );

  const handleSaveMainSettings = async (e) => {
    e.preventDefault();
    await updateSettings({
      ...form,
      vatRate: Number(form.vatRate || 0),
    });
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'ELMGHRABI Cloud',
      settings,
      products,
      invoices,
      purchases,
      contacts,
      expenses,
      checks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ELMGHRABI-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // =========================================================================
  // 1. /business/settings — الإعدادات الرئيسية (Full 9-Tab BusinessSettingsPage)
  // =========================================================================
  if (mode === 'settings') {
    return <BusinessSettingsPage />;
  }

  // =========================================================================
  // 2. /business-location — فروع (مخازن)
  // =========================================================================
  if (mode === 'branches') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-emerald-600" />
          {t('فروع (مخازن) — إدارة فروع المشروع الخاص بك', 'Business Locations & Branches')}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newBranch.name) return;
            setBranches((p) => [...p, { id: `BL000${p.length + 1}`, ...newBranch, priceGroup: 'السعر الأساسي', layout: 'Slim افتراضي', active: true }]);
            setNewBranch({ name: '', address: '', city: 'القاهرة', country: 'مصر' });
            showToast(t('تم إضافة الفرع بنجاح', 'Branch added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-5 gap-2"
        >
          <input required placeholder={t('اسم الفرع *', 'Branch Name *')} value={newBranch.name} onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input placeholder={t('العنوان', 'Address')} value={newBranch.address} onChange={(e) => setNewBranch({ ...newBranch, address: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input placeholder={t('المدينة', 'City')} value={newBranch.city} onChange={(e) => setNewBranch({ ...newBranch, city: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input placeholder={t('الدولة', 'Country')} value={newBranch.country} onChange={(e) => setNewBranch({ ...newBranch, country: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة فرع', 'Add Branch')}</button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 text-center">{t('خيار', 'Action')}</th>
                <th className="px-3 py-3 text-start">{t('الإسم', 'Name')}</th>
                <th className="px-3 py-3 text-center">{t('معرف الموقع', 'Location ID')}</th>
                <th className="px-3 py-3 text-start">{t('العنوان', 'Address')}</th>
                <th className="px-3 py-3 text-start">{t('المدينة / الدولة', 'City / Country')}</th>
                <th className="px-3 py-3 text-start">{t('مجموعة السعر', 'Price Group')}</th>
                <th className="px-3 py-3 text-start">{t('تصميم الفاتورة', 'Invoice Layout')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {branches.map((b) => (
                <tr key={b.id}>
                  <td className="px-3 py-2.5 text-center">
                    <button
                      onClick={() => setBranches((p) => p.map((x) => (x.id === b.id ? { ...x, active: !x.active } : x)))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${b.active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}
                    >
                      {b.active ? t('نشط (إلغاء تنشيط)', 'Active') : t('معطل (تنشيط)', 'Inactive')}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 font-extrabold text-slate-900">{b.name}</td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold text-blue-600">{b.id}</td>
                  <td className="px-3 py-2.5 text-slate-600">{b.address}</td>
                  <td className="px-3 py-2.5 text-slate-500">{b.city} — {b.country}</td>
                  <td className="px-3 py-2.5">{b.priceGroup}</td>
                  <td className="px-3 py-2.5 font-bold text-emerald-700">{b.layout}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. /invoice-schemes — شكل الفاتورة (2 Exact Tabs)
  // =========================================================================
  if (mode === 'invoice-schemes') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            {t('شكل الفاتورة وإدارة تسلسل الفواتير', 'Invoice Layouts & Schemes')}
          </h1>
          <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200">
            <button onClick={() => setInvTab('layouts')} className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${invTab === 'layouts' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}>{t('أشكال الفواتير', 'Invoice Layouts')}</button>
            <button onClick={() => setInvTab('schemes')} className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${invTab === 'schemes' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}>{t('تسلسل الفواتير', 'Invoice Schemes')}</button>
          </div>
        </div>

        {invTab === 'layouts' ? (
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { name: 'Slim Thermal 80mm (افتراضي)', desc: 'تصميم إيصال حراري سريع مع رمز QR', branches: 'الفرع الرئيسي' },
              { name: 'Classic A4 Tax Invoice', desc: 'فاتورة ضريبية قياسية مقاس A4 كاملة التفاصيل', branches: 'فرع المعادي' },
              { name: 'ZATCA Phase 2 QR Layout', desc: 'متوافق مع الفاتورة الإلكترونية ورموز QR', branches: 'كل الفروع' },
            ].map((lay, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-2">
                <div className="font-black text-sm text-slate-900">{lay.name}</div>
                <div className="text-xs text-slate-500">{lay.desc}</div>
                <div className="text-[11px] font-bold text-emerald-700 pt-2 border-t border-slate-100">
                  {t('المستخدمة في:', 'Used in:')} {lay.branches}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('الإسم', 'Name')}</th>
                  <th className="px-4 py-3 text-start">{t('الاختصار', 'Prefix')}</th>
                  <th className="px-4 py-3 text-center">{t('النوع', 'Type')}</th>
                  <th className="px-4 py-3 text-center">{t('تبدأ من', 'Start From')}</th>
                  <th className="px-4 py-3 text-center">{t('عدد الفواتير', 'Count')}</th>
                  <th className="px-4 py-3 text-center">{t('عدد الأرقام', 'Digits')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schemes.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{s.name}</td>
                    <td className="px-4 py-3 font-mono font-bold text-blue-600">{s.prefix}</td>
                    <td className="px-4 py-3 text-center">{s.type}</td>
                    <td className="px-4 py-3 text-center font-mono">{s.start}</td>
                    <td className="px-4 py-3 text-center font-bold">{s.count}</td>
                    <td className="px-4 py-3 text-center">{s.digits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 4. /barcodes — إعدادات الباركود
  // =========================================================================
  if (mode === 'barcodes') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Barcode className="w-5 h-5 text-emerald-600" />
          {t('إدارة إعدادات الباركود الخاص بك', 'Barcode Label Settings')}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newBarcode.name) return;
            setBarcodeSheets((p) => [...p, { id: Date.now(), ...newBarcode, isDefault: false }]);
            setNewBarcode({ name: '', desc: '' });
            showToast(t('تم إضافة إعداد الباركود', 'Barcode sheet added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 flex flex-wrap gap-2"
        >
          <input required placeholder={t('اسم ورقة الملصق *', 'Sticker Sheet Name *')} value={newBarcode.name} onChange={(e) => setNewBarcode({ ...newBarcode, name: e.target.value })} className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input placeholder={t('وصف ورقة الملصق', 'Description')} value={newBarcode.desc} onChange={(e) => setNewBarcode({ ...newBarcode, desc: e.target.value })} className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('أضف جديد', 'Add New')}</button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('اسم ورقة الملصق', 'Sheet Name')}</th>
                <th className="px-4 py-3 text-start">{t('وصف ورقة الملصق', 'Description')}</th>
                <th className="px-4 py-3 text-center">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {barcodeSheets.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{b.name}</td>
                  <td className="px-4 py-3 text-slate-500">{b.desc}</td>
                  <td className="px-4 py-3 text-center">
                    {b.isDefault ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[11px]">{t('افتراضي', 'Default')}</span>
                    ) : (
                      <button
                        onClick={() => setBarcodeSheets((p) => p.map((x) => ({ ...x, isDefault: x.id === b.id })))}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold cursor-pointer"
                      >
                        {t('تعيين افتراضي', 'Set Default')}
                      </button>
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

  // =========================================================================
  // 5. /printers — طابعات الإيصالات + ضبط الطباعة الحرارية واختبارها
  // =========================================================================
  if (mode === 'printers') {
    const activePaper = settings.thermalPaperWidth || localStorage.getItem('elmghrabi_paper_width') || '80mm';
    const handleTestThermalPrint = () => {
      printThermalHtml({
        paperWidth: activePaper,
        settings,
        formatMoney,
        invoice: {
          invoiceNumber: 'TEST-80MM-001',
          date: new Date().toISOString().slice(0, 10),
          customerName: 'إيصال اختبار الطابعة الحرارية',
          paymentMethod: 'نقدي',
          items: [
            { name: 'اختبار طباعة عربية ELMGHRABI', qty: 1, price: 100 },
            { name: 'اختبار المقاس والخط الحراري', qty: 2, price: 50 },
          ],
          subtotal: 200,
          discount: 0,
          vatAmount: 28,
          total: 228,
          paidAmount: 228,
        },
      });
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Printer className="w-5 h-5 text-blue-600" />
            {t('إدارة طابعات الإيصالات وضبط الطباعة الحرارية', 'Thermal Printers & Receipt Setup')}
          </h1>
          <button
            type="button"
            onClick={handleTestThermalPrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {t(`طباعة إيصال تجريبي (${activePaper})`, `Test Thermal Print (${activePaper})`)}
          </button>
        </div>

        {/* Thermal Paper Width & Auto-Print Configuration Card */}
        <div className="bg-white rounded-2xl p-5 border border-emerald-200 bg-emerald-50/30 grid sm:grid-cols-3 gap-4 items-center text-xs">
          <div>
            <div className="font-black text-slate-800 mb-1.5">{t('مقاس الورق الحراري الافتراضي:', 'Default Thermal Paper Width:')}</div>
            <div className="flex gap-1.5">
              {['80mm', '58mm', 'A4'].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    localStorage.setItem('elmghrabi_paper_width', w);
                    updateSettings({ thermalPaperWidth: w });
                  }}
                  className={`px-3.5 py-2 rounded-xl font-extrabold cursor-pointer ${
                    activePaper === w ? 'gradient-brand-rtl text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.autoPrintPos)}
              onChange={(e) => updateSettings({ autoPrintPos: e.target.checked })}
              className="rounded text-emerald-600"
            />
            <span>{t('طباعة حرارية تلقائية فور إصدار الفاتورة', 'Auto-Print Receipt on Checkout')}</span>
          </label>
          <div className="text-[11px] text-slate-600 leading-relaxed">
            {t('نصيحة: في نافذة الطباعة اختر طابعتك الحرارية (XPrinter / Epson) واجعل الهوامش (Margins: None) للحصول على طباعة مثالية بدون فراغات.', 'Tip: Set Margins to None in the print dialog for crisp borderless thermal receipts.')}
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newPrinter.name) return;
            setPrinters((p) => [...p, { id: Date.now(), ...newPrinter, cap: 'Default' }]);
            setNewPrinter({ name: '', conn: 'Network / LAN', chars: 42, ip: '192.168.1.102', port: '9100' });
            showToast(t('تمت إضافة الطابعة بنجاح', 'Printer added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 grid sm:grid-cols-5 gap-2"
        >
          <input required placeholder={t('اسم الطابعة *', 'Printer Name *')} value={newPrinter.name} onChange={(e) => setNewPrinter({ ...newPrinter, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <select value={newPrinter.conn} onChange={(e) => setNewPrinter({ ...newPrinter, conn: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            <option value="Network / LAN">Network / LAN</option>
            <option value="USB">USB</option>
            <option value="Bluetooth">Bluetooth</option>
          </select>
          <input placeholder="IP Address" value={newPrinter.ip} onChange={(e) => setNewPrinter({ ...newPrinter, ip: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
          <input placeholder="Port" value={newPrinter.port} onChange={(e) => setNewPrinter({ ...newPrinter, port: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('أضف طابعة', 'Add Printer')}</button>
        </form>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('اسم الطابعة', 'Printer')}</th>
                <th className="px-4 py-3 text-center">{t('نوع الاتصال', 'Connection')}</th>
                <th className="px-4 py-3 text-center">{t('الأحرف في السطر', 'Chars/Line')}</th>
                <th className="px-4 py-3 text-center">{t('عنوان IP', 'IP')}</th>
                <th className="px-4 py-3 text-center">{t('المنفذ', 'Port')}</th>
                <th className="px-4 py-3 text-center">{t('خيار', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {printers.map((pr) => (
                <tr key={pr.id}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{pr.name}</td>
                  <td className="px-4 py-3 text-center">{pr.conn}</td>
                  <td className="px-4 py-3 text-center font-mono">{pr.chars}</td>
                  <td className="px-4 py-3 text-center font-mono text-blue-600">{pr.ip}</td>
                  <td className="px-4 py-3 text-center font-mono">{pr.port}</td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => setPrinters((p) => p.filter((x) => x.id !== pr.id))} className="p-1.5 rounded bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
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
  // 6. /tax-rates — معدلات الضرائب (2 Exact Stacked Tables)
  // =========================================================================
  if (mode === 'tax-rates') {
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Percent className="w-5 h-5 text-emerald-600" />
          {t('إدارة معدلات الضرائب والمجموعات الضريبية', 'Tax Rates & Tax Groups')}
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTax.name) return;
            setTaxRates((p) => [...p, { id: Date.now(), name: newTax.name, rate: Number(newTax.rate || 0) }]);
            setNewTax({ name: '', rate: 14 });
            showToast(t('تم إضافة معدل الضريبة', 'Tax rate added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 flex flex-wrap gap-2"
        >
          <input required placeholder={t('اسم الضريبة *', 'Tax Name *')} value={newTax.name} onChange={(e) => setNewTax({ ...newTax, name: e.target.value })} className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input type="number" placeholder="%" value={newTax.rate} onChange={(e) => setNewTax({ ...newTax, rate: e.target.value })} className="w-28 px-3 py-2 rounded-xl border border-slate-200 text-xs text-center font-bold" />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">+ {t('إضافة ضريبة', 'Add Tax')}</button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 font-black text-sm">{t('معدلات الضرائب', 'Tax Rates')}</div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الاسم', 'Name')}</th>
                <th className="px-4 py-3 text-center">{t('معدل الضريبة %', 'Tax Rate %')}</th>
                <th className="px-4 py-3 text-center">{t('تفعيل كافتراضي', 'Set Active')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {taxRates.map((tr) => (
                <tr key={tr.id}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{tr.name}</td>
                  <td className="px-4 py-3 text-center font-black text-blue-600">{tr.rate}%</td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => updateSettings({ vatRate: tr.rate })} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${Number(settings.vatRate) === tr.rate ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {Number(settings.vatRate) === tr.rate ? t('مفعّل حالياً', 'Active') : t('تفعيل', 'Activate')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 font-black text-sm">{t('المجموعات الضريبية', 'Tax Groups')}</div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('الاسم', 'Name')}</th>
                <th className="px-4 py-3 text-center">{t('المعدل الإجمالي %', 'Rate %')}</th>
                <th className="px-4 py-3 text-start">{t('الضرائب الفرعية', 'Sub-taxes')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {taxGroups.map((tg) => (
                <tr key={tg.id}>
                  <td className="px-4 py-3 font-extrabold text-slate-900">{tg.name}</td>
                  <td className="px-4 py-3 text-center font-black text-indigo-600">{tg.rate}%</td>
                  <td className="px-4 py-3 text-slate-600">{tg.subs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. /notification-templates — نماذج الإشعارات (3 Exact Accordions + Tags)
  // =========================================================================
  const tagVars = ['{business_name}', '{contact_name}', '{invoice_number}', '{total_amount}', '{paid_amount}', '{due_amount}', '{due_date}', '{location_name}', '{location_phone}'];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
        <Bell className="w-5 h-5 text-blue-600" />
        {t('نماذج الإشعارات (العملاء والموردين والأرصدة)', 'Notification Templates')}
      </h1>

      {[
        { id: 'general', title: t('إشعارات عامة (إرسال الأرصدة المالية)', 'General Notifications'), tabs: ['إرسال الأرصدة المالية'], active: 'إرسال الأرصدة المالية', set: () => {} },
        { id: 'customers', title: t('إشعارات للعملاء', 'Customer Notifications'), tabs: ['بيع جديد', 'الدفعة النقدية', 'إشعار مدفوعات', 'حجز جديد', 'عرض أسعار جديد'], active: custSubTab, set: setCustSubTab },
        { id: 'suppliers', title: t('إشعارات للموردين', 'Supplier Notifications'), tabs: ['طلب جديد', 'إجمالي المدفوع', 'الكمية المستلمة', 'عناصر معلقة', 'طلبية الشراء'], active: suppSubTab, set: setSuppSubTab },
      ].map((acc) => (
        <div key={acc.id} className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => setOpenAcc(openAcc === acc.id ? '' : acc.id)}
            className="w-full px-5 py-4 flex items-center justify-between font-black text-sm text-slate-900 cursor-pointer hover:bg-slate-50"
          >
            <span>{acc.title}</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${openAcc === acc.id ? 'rotate-180 text-blue-600' : ''}`} />
          </button>
          {openAcc === acc.id && (
            <div className="p-5 pt-2 border-t border-slate-100 space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {acc.tabs.map((tb) => (
                  <button key={tb} type="button" onClick={() => acc.set(tb)} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${acc.active === tb ? 'gradient-brand-rtl text-white' : 'bg-slate-100 text-slate-600'}`}>{tb}</button>
                ))}
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-500 mb-1.5">{t('العلامات المتاحة (اضغط لإدراجها في الرسالة):', 'Available Tags (click to insert):')}</div>
                <div className="flex flex-wrap gap-1.5" dir="ltr">
                  {tagVars.map((v) => (
                    <button key={v} type="button" onClick={() => setTplBody((p) => `${p} ${v}`)} className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-mono text-[11px] font-bold hover:bg-blue-100 cursor-pointer">
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('الموضوع:', 'Subject:')}</label>
                  <input value={tplSubject} onChange={(e) => setTplSubject(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('نص الرسالة:', 'Message Body:')}</label>
                  <textarea rows={4} value={tplBody} onChange={(e) => setTplBody(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 outline-none focus:border-blue-500" />
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      <button
        onClick={() => showToast(t('تم حفظ نماذج الإشعارات بنجاح', 'Notification templates saved'))}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gradient-brand-rtl text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
      >
        <CheckCircle2 className="w-4 h-4" />
        {t('حفظ جميع النماذج', 'Save Templates')}
      </button>
    </div>
  );
}
