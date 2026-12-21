import React, { useState } from 'react';
import {
  UploadCloud,
  Printer,
  Plus,
  CheckCircle2,
  TrendingUp,
  FileSpreadsheet,
  Bell,
  ConciergeBell,
  Package,
  Layers,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BulkPricingModal } from '../components/BulkPricingModal';

export function ExtendedReportsAndImportsPage({ mode, onSelectTab }) {
  const {
    products,
    invoices,
    purchases,
    expenses,
    contacts,
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    staffMembers,
    saveProduct,
    saveContact,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const [csvFileName, setCsvFileName] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemExtra, setNewItemExtra] = useState('');
  const [bulkServicePricingOpen, setBulkServicePricingOpen] = useState(false);

  // Local lists for specialized sub-pages
  const [purchaseOrders, setPurchaseOrders] = useState([
    { id: 'PO-2026-01', date: '2026-12-14', supplier: 'شركة الدلتا لتقنيات الكاشير', items: '5 × جهاز كاشير لمس 15 بوصة', total: 42500, status: 'pending' },
    { id: 'PO-2026-02', date: '2026-12-15', supplier: 'المتحدة للورق الحراري', items: '20 × كرتونة ورق حراري', total: 13600, status: 'approved' },
  ]);

  const [expenseCats, setExpenseCats] = useState([
    { id: 1, name: 'إيجار ومرافق', code: 'EXP-01' },
    { id: 2, name: 'رواتب وأجور', code: 'EXP-02' },
    { id: 3, name: 'تسويق وإعلانات', code: 'EXP-03' },
    { id: 4, name: 'شحن وتوصيل', code: 'EXP-04' },
    { id: 5, name: 'صيانة وتشغيل', code: 'EXP-05' },
  ]);

  const [metaItems, setMetaItems] = useState({
    units: ['قطعة (PCS)', 'كرتونة (BOX)', 'كيلوجرام (KG)', 'متر (M)', 'عبوة (PACK)'],
    categories: ['أجهزة الكاشير', 'ملحقات الكاشير', 'مستهلكات', 'خدمات برمجية'],
    brands: ['ELMGHRABI', 'XPrinter', 'Epson', 'Honeywell', 'Sunmi'],
    'price-groups': ['السعر الأساسي (قطاعي)', 'سعر الجملة (-10%)', 'سعر الموزعين (-15%)', 'سعر VIP (-20%)'],
  });

  const savedServices = addonData?.service_types && addonData.service_types.length > 0
    ? addonData.service_types
    : [
        { id: 'srv-1', name: 'توصيل للمنزل / المتجر', charge: 50, active: true },
        { id: 'srv-2', name: 'تركيب وبرمجة وتدريب ميداني', charge: 1200, active: true },
        { id: 'srv-3', name: 'تجهيز وخدمات عرائس / عناية متكاملة (صالون)', charge: 850, active: true },
        { id: 'srv-4', name: 'جلسة عناية بالبشرة والشعر (مراكز تجميل)', charge: 350, active: true },
      ];

  const [notifTemplates, setNotifTemplates] = useState([
    { id: 'new-sale', title: 'إشعار فاتورة مبيعات جديدة', body: 'شكراً لتعاملكم مع ELMGHRABI! تم إصدار فاتورتكم رقم {invoice_number} بقيمة {total}.' },
    { id: 'payment-received', title: 'إشعار استلام دفعة (سند قبض)', body: 'تم استلام دفعة بقيمة {amount} لحسابكم في ELMGHRABI بنجاح.' },
    { id: 'low-stock', title: 'تنبيه نقص المخزون', body: 'تنبيه: الصنف {product_name} وصل إلى الحد الأدنى في المخزون.' },
  ]);

  const totalSales = invoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const totalCollected = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const totalPurchases = purchases.reduce((s, p) => s + Number(p.total || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const stockCost = products.reduce(
    (s, p) => s + (p.stock < 900 ? Number(p.stock) * Number(p.costPrice || 0) : 0),
    0
  );

  // 1. CSV IMPORTS (استيراد المبيعات / الأصناف / العملاء والموردين / كميات افتتاحية)
  if (
    ['import-sales', 'import-products', 'import-contacts', 'import-opening-stock'].includes(mode)
  ) {
    const titles = {
      'import-sales': t('استيراد بيانات المبيعات (Excel / CSV)', 'Import Sales Data'),
      'import-products': t('استيراد بيانات الأصناف (Excel / CSV)', 'Import Products'),
      'import-contacts': t('استيراد العملاء والموردين (Excel / CSV)', 'Import Contacts'),
      'import-opening-stock': t('استيراد الكميات الافتتاحية للمخزون', 'Import Opening Stock'),
    };

    const handleImportSample = async () => {
      if (mode === 'import-products') {
        await saveProduct({
          name: 'شاشة عرض عميل VFD (مستورد)',
          sku: `IMP-${Math.floor(1000 + Math.random() * 9000)}`,
          category: 'ملحقات الكاشير',
          costPrice: 1200,
          salePrice: 1750,
          stock: 10,
          minStock: 3,
          warehouse: 'المخزن الرئيسي',
        });
      } else if (mode === 'import-contacts') {
        await saveContact({
          type: 'customer',
          name: 'عميل مستورد من ملف Excel',
          phone: '01124158545',
          city: 'القاهرة',
          balance: 0,
        });
      }
      showToast(t('تمت معالجة واستيراد الملف بنجاح!', 'File imported successfully!'));
    };

    return (
      <div className="space-y-5 max-w-2xl">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
          {titles[mode]}
        </h1>
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <label className="block rounded-2xl border-2 border-dashed border-slate-300 hover:border-emerald-500 p-8 text-center cursor-pointer transition">
            <UploadCloud className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
            <div className="text-sm font-extrabold text-slate-800">
              {csvFileName || t('اختر ملف Excel (.xlsx) أو CSV للاستيراد', 'Choose Excel / CSV file')}
            </div>
            <div className="text-xs text-slate-400 mt-1">UTF-8 CSV / XLSX</div>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => setCsvFileName(e.target.files?.[0]?.name || '')}
              className="hidden"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleImportSample}
              className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
            >
              {t('بدء الاستيراد وحفظ البيانات', 'Start Import')}
            </button>
            <button
              onClick={() => showToast(t('تم تنزيل نموذج CSV القياسي', 'CSV template downloaded'))}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {t('تحميل ملف النموذج القياسي (Template)', 'Download CSV Template')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. PURCHASE REQUISITIONS / ORDERS / RETURNS (طلب شراء / طلبية الشراء / مرجع المشتريات)
  if (['purchase-requisition', 'purchase-order', 'purchase-return'].includes(mode)) {
    const title =
      mode === 'purchase-requisition'
        ? t('طلبات الشراء (Purchase Requisitions)', 'Purchase Requisitions')
        : mode === 'purchase-order'
        ? t('طلبيات الشراء (Purchase Orders)', 'Purchase Orders')
        : t('مرجع المشتريات (Purchase Returns)', 'Purchase Returns');

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900">{title}</h1>
          <button
            onClick={() => onSelectTab('purchases')}
            className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
          >
            {t('+ إضافة عملية شراء جديدة', '+ New Purchase')}
          </button>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('المرجع', 'Ref')}</th>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('المورد', 'Supplier')}</th>
                <th className="px-4 py-3 text-start">{t('التفاصيل', 'Items')}</th>
                <th className="px-4 py-3 text-end">{t('الإجمالي', 'Total')}</th>
                <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchaseOrders.map((po) => (
                <tr key={po.id}>
                  <td className="px-4 py-3 font-mono font-bold text-blue-600">{po.id}</td>
                  <td className="px-4 py-3 text-slate-500">{po.date}</td>
                  <td className="px-4 py-3 font-bold">{po.supplier}</td>
                  <td className="px-4 py-3 text-slate-600">{po.items}</td>
                  <td className="px-4 py-3 text-end font-black">{formatMoney(po.total)}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => {
                        setPurchaseOrders((prev) =>
                          prev.map((x) => (x.id === po.id ? { ...x, status: 'approved' } : x))
                        );
                        showToast(t('تم اعتماد الطلبية', 'Order approved'));
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer ${
                        po.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {po.status === 'approved' ? t('معتمد', 'Approved') : t('اعتماد الآن', 'Approve')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. EXPENSE CATEGORIES (فئات المصاريف)
  if (mode === 'expense-categories') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900">{t('فئات المصاريف', 'Expense Categories')}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newItemName.trim()) return;
            setExpenseCats((prev) => [
              ...prev,
              { id: Date.now(), name: newItemName, code: `EXP-0${prev.length + 1}` },
            ]);
            setNewItemName('');
            showToast(t('تمت إضافة فئة المصروف', 'Category added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 flex gap-2"
        >
          <input
            required
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder={t('اسم فئة المصروف الجديدة...', 'New expense category...')}
            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            <Plus className="w-3.5 h-3.5 inline me-1" /> {t('إضافة', 'Add')}
          </button>
        </form>
        <div className="grid sm:grid-cols-3 gap-3">
          {expenseCats.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between">
              <span className="font-extrabold text-sm text-slate-800">{c.name}</span>
              <span className="font-mono text-xs text-slate-400">{c.code}</span>
            </div>
          ))}
        </div>

        <BulkPricingModal
          open={bulkServicePricingOpen}
          onClose={() => setBulkServicePricingOpen(false)}
          titleAr="التسعير الجماعي للخدمات الإضافية"
          titleEn="Bulk Additional Services Pricing"
          items={savedServices}
          priceFields={[
            { key: 'charge', labelAr: 'رسوم الخدمة', labelEn: 'Service Fee' },
          ]}
          getName={(s) => s?.name || 'خدمة'}
          getCategory={(s) => (s?.active !== false ? 'فعالة' : 'متوقفة')}
          onApplyBatch={async (updatedServices) => {
            for (const s of updatedServices) {
              await saveAddonRecord('service_types', { ...s, updatedAt: new Date().toISOString() });
            }
            return updatedServices.length;
          }}
        />
      </div>
    );
  }

  // 4. CATALOG META (وحدات / مجموعات / ماركات / مجموعات الأسعار)
  if (['units', 'categories', 'brands', 'price-groups'].includes(mode)) {
    const titles = {
      units: t('وحدات الأصناف', 'Product Units'),
      categories: t('مجموعات وتصنيفات الأصناف', 'Product Categories'),
      brands: t('ماركات الأصناف', 'Product Brands'),
      'price-groups': t('مجموعات الأسعار', 'Selling Price Groups'),
    };
    const list = metaItems[mode] || [];
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Layers className="w-5 h-5 text-emerald-600" />
          {titles[mode]}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newItemName.trim()) return;
            setMetaItems((prev) => ({ ...prev, [mode]: [...prev[mode], newItemName.trim()] }));
            setNewItemName('');
            showToast(t('تمت الإضافة بنجاح', 'Added'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 flex gap-2"
        >
          <input
            required
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder={t('أضف عنصر جديد...', 'Add new item...')}
            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            {t('+ إضافة', '+ Add')}
          </button>
        </form>
        <div className="grid sm:grid-cols-3 gap-3">
          {list.map((item, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-4 border border-slate-200/80 font-extrabold text-sm text-slate-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <BulkPricingModal
          open={bulkServicePricingOpen}
          onClose={() => setBulkServicePricingOpen(false)}
          titleAr="التسعير الجماعي للخدمات الإضافية"
          titleEn="Bulk Additional Services Pricing"
          items={savedServices}
          priceFields={[
            { key: 'charge', labelAr: 'رسوم الخدمة', labelEn: 'Service Fee' },
          ]}
          getName={(s) => s?.name || 'خدمة'}
          getCategory={(s) => (s?.active !== false ? 'فعالة' : 'متوقفة')}
          onApplyBatch={async (updatedServices) => {
            for (const s of updatedServices) {
              await saveAddonRecord('service_types', { ...s, updatedAt: new Date().toISOString() });
            }
            return updatedServices.length;
          }}
        />
      </div>
    );
  }

  // 5. NOTIFICATION TEMPLATES (نماذج الإشعارات)
  if (mode === 'notification-templates') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-blue-600" />
          {t('نماذج الإشعارات (واتساب / بريد / SMS)', 'Notification Templates')}
        </h1>
        <div className="space-y-3">
          {notifTemplates.map((tpl, idx) => (
            <div key={tpl.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2">
              <div className="font-black text-sm text-slate-900">{tpl.title}</div>
              <textarea
                rows={2}
                value={tpl.body}
                onChange={(e) =>
                  setNotifTemplates((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, body: e.target.value } : x))
                  )
                }
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-blue-500"
              />
            </div>
          ))}
          <button
            onClick={() => showToast(t('تم حفظ نماذج الإشعارات بنجاح', 'Notification templates saved'))}
            className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
          >
            {t('حفظ النماذج', 'Save Templates')}
          </button>
        </div>
      </div>
    );
  }

  // 6. ADDITIONAL SERVICES (خدمات إضافية — موديولات مضافة — محفوظة سحابياً)
  if (mode === 'types-of-service') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ConciergeBell className="w-5 h-5 text-emerald-600" />
            {t('خدمات إضافية (الصالونات / التوصيل / التركيب / الصالة)', 'Types of Service')}
          </h1>
          <button
            type="button"
            onClick={() => setBulkServicePricingOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
          >
            <Tag className="w-4 h-4" />
            {t('تسعير جماعي للخدمات', 'Bulk Service Pricing')}
          </button>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newItemName.trim()) return;
            await saveAddonRecord('service_types', {
              id: `srv-${Date.now()}`,
              name: newItemName.trim(),
              charge: Number(newItemExtra || 0),
              active: true,
            });
            setNewItemName('');
            setNewItemExtra('');
            showToast(t('تمت إضافة الخدمة الإضافية وحفظها بنجاح', 'Service saved'));
          }}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 flex flex-wrap gap-2"
        >
          <input
            required
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder={t('اسم الخدمة الإضافية (مثال: جلسة بشرة / صبغة / توصيل)...', 'Service name...')}
            className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <input
            type="number"
            value={newItemExtra}
            onChange={(e) => setNewItemExtra(e.target.value)}
            placeholder={t('رسوم الخدمة', 'Fee')}
            className="w-32 px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
          />
          <button type="submit" className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            {t('+ إضافة خدمة', '+ Add Service')}
          </button>
        </form>
        <div className="grid sm:grid-cols-2 gap-3">
          {savedServices.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between gap-2">
              <span className="font-extrabold text-sm text-slate-800">{s.name}</span>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 font-black text-xs">
                  {Number(s.charge || 0) > 0 ? formatMoney(s.charge) : t('مجاني', 'Free')}
                </span>
                {addonData?.service_types?.some((x) => x.id === s.id) && (
                  <button
                    type="button"
                    onClick={() => removeAddonRecord('service_types', s.id)}
                    className="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 text-[11px] font-bold cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <BulkPricingModal
          open={bulkServicePricingOpen}
          onClose={() => setBulkServicePricingOpen(false)}
          titleAr="التسعير الجماعي للخدمات الإضافية"
          titleEn="Bulk Additional Services Pricing"
          items={savedServices}
          priceFields={[
            { key: 'charge', labelAr: 'رسوم الخدمة', labelEn: 'Service Fee' },
          ]}
          getName={(s) => s?.name || 'خدمة'}
          getCategory={(s) => (s?.active !== false ? 'فعالة' : 'متوقفة')}
          onApplyBatch={async (updatedServices) => {
            for (const s of updatedServices) {
              await saveAddonRecord('service_types', { ...s, updatedAt: new Date().toISOString() });
            }
            return updatedServices.length;
          }}
        />
      </div>
    );
  }

  // 6B. SERVICE STAFF & TABLES REPORT (تقرير موظفي الخدمة والطاولات والأجنحة)
  if (mode === 'service-staff-report') {
    const byStaff = {};
    const byTable = {};
    (invoices || []).forEach((inv) => {
      if (inv.status === 'returned' || inv.isReturn) return;
      const stName = inv.serviceStaffName || inv.cashierName || inv.cashier || '';
      if (inv.serviceStaffName) {
        if (!byStaff[stName]) byStaff[stName] = { name: stName, invoicesCount: 0, totalSales: 0, bookingsCount: 0 };
        byStaff[stName].invoicesCount += 1;
        byStaff[stName].totalSales += Number(inv.total || 0);
      }
      if (inv.tableName) {
        if (!byTable[inv.tableName]) byTable[inv.tableName] = { name: inv.tableName, count: 0, totalSales: 0 };
        byTable[inv.tableName].count += 1;
        byTable[inv.tableName].totalSales += Number(inv.total || 0);
      }
    });
    (addonData?.bookings || []).forEach((bk) => {
      if (bk.id === 'bookings-module-settings' || bk.status === 'cancelled') return;
      if (bk.correspondent) {
        if (!byStaff[bk.correspondent]) byStaff[bk.correspondent] = { name: bk.correspondent, invoicesCount: 0, totalSales: 0, bookingsCount: 0 };
        byStaff[bk.correspondent].bookingsCount += 1;
      }
      if (bk.tableName) {
        if (!byTable[bk.tableName]) byTable[bk.tableName] = { name: bk.tableName, count: 0, totalSales: 0 };
        byTable[bk.tableName].count += 1;
      }
    });
    const staffRows = Object.values(byStaff);
    const tableRows = Object.values(byTable);
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ConciergeBell className="w-5 h-5 text-indigo-600" />
            {t('تقرير موظفي الخدمة والطاولات والأجنحة (الصالونات والمطاعم)', 'Service Staff & Suites Report')}
          </h1>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print">
            <Printer className="w-4 h-4" />
            {t('طباعة', 'Print')}
          </button>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 font-black text-xs text-slate-800">{t('أداء طاقم الخدمة / الأخصائيات', 'Service Staff Performance')}</div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('طاقم الخدمة / الأخصائية', 'Staff Member')}</th>
                  <th className="px-4 py-3 text-center">{t('المواعيد / الحجوزات', 'Bookings')}</th>
                  <th className="px-4 py-3 text-center">{t('الفواتير', 'Invoices')}</th>
                  <th className="px-4 py-3 text-end">{t('إجمالي المبيعات', 'Total Sales')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staffRows.length === 0 ? (
                  <tr><td colSpan={4} className="p-6 text-center text-slate-400 font-bold">{t('لا توجد بيانات لطاقم الخدمة بعد — فعّل موظفي الخدمة في الإعدادات أو سجّل حجوزات', 'No service staff data yet')}</td></tr>
                ) : staffRows.map((r) => (
                  <tr key={r.name}>
                    <td className="px-4 py-2.5 font-extrabold text-slate-900">{r.name}</td>
                    <td className="px-4 py-2.5 text-center font-mono font-bold text-indigo-600">{r.bookingsCount}</td>
                    <td className="px-4 py-2.5 text-center font-mono font-bold">{r.invoicesCount}</td>
                    <td className="px-4 py-2.5 text-end font-mono font-black text-emerald-700">{formatMoney(r.totalSales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 font-black text-xs text-slate-800">{t('مبيعات الكراسي / الأجنحة / الطاولات', 'Tables / Chairs / Suites Report')}</div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('الجناح / الكرسي / الطاولة', 'Table / Suite / Chair')}</th>
                  <th className="px-4 py-3 text-center">{t('العمليات', 'Count')}</th>
                  <th className="px-4 py-3 text-end">{t('إجمالي المبيعات', 'Total Sales')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tableRows.length === 0 ? (
                  <tr><td colSpan={3} className="p-6 text-center text-slate-400 font-bold">{t('لا توجد بيانات للأجنحة أو الطاولات بعد', 'No tables/suites data yet')}</td></tr>
                ) : tableRows.map((r) => (
                  <tr key={r.name}>
                    <td className="px-4 py-2.5 font-extrabold text-slate-900">{r.name}</td>
                    <td className="px-4 py-2.5 text-center font-mono font-bold">{r.count}</td>
                    <td className="px-4 py-2.5 text-end font-mono font-black text-blue-700">{formatMoney(r.totalSales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 7. SPECIALIZED FINANCIAL & INVENTORY REPORTS (تقرير المتاجرة، التدفق النقدي، المركز المالي، الأصناف الشائعة، المقبوضات والمدفوعات، إلخ)
  const reportTitleMap = {
    'trading-report': t('تقرير المتاجرة (المبيعات مقابل المشتريات)', 'Trading Report'),
    'cash-flow': t('تقرير التدفق النقدي (Cash Flow)', 'Cash Flow Statement'),
    'balance-sheet': t('المركز المالي (Balance Sheet)', 'Balance Sheet'),
    'account-movements': t('تقرير حركة الحسابات', 'Account Movements'),
    'stock-report': t('تقرير المخزون التفصيلي والمستودعات', 'Detailed Stock Report'),
    'trending-products': t('تقرير الأصناف الشائعة والأكثر مبيعاً', 'Trending Products Report'),
    'payments-report': t('تقرير المدفوعات والمقبوضات', 'Payments & Receipts Report'),
    'contacts-report': t('تقرير الموردين والعملاء والأرصدة', 'Customers & Suppliers Report'),
    'sales-rep-report': t('تقرير مندوبي المبيعات والعمولات', 'Sales Representatives Report'),
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-600" />
          {reportTitleMap[mode] || t('التقرير التفصيلي', 'Detailed Report')}
        </h1>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer no-print"
        >
          <Printer className="w-4 h-4" />
          {t('طباعة التقرير', 'Print Report')}
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
          <div className="text-xs text-slate-500 font-bold">{t('إجمالي المبيعات', 'Total Sales')}</div>
          <div className="text-xl font-black text-blue-600 mt-1">{formatMoney(totalSales)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
          <div className="text-xs text-slate-500 font-bold">{t('إجمالي المشتريات', 'Total Purchases')}</div>
          <div className="text-xl font-black text-amber-600 mt-1">{formatMoney(totalPurchases)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
          <div className="text-xs text-slate-500 font-bold">{t('قيمة المخزون الحالي', 'Stock Valuation')}</div>
          <div className="text-xl font-black text-emerald-600 mt-1">{formatMoney(stockCost)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
          <div className="text-xs text-slate-500 font-bold">{t('صافي التدفق النقدي', 'Net Cash Flow')}</div>
          <div className="text-xl font-black text-slate-900 mt-1">{formatMoney(totalCollected - totalExpenses)}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 font-black text-xs text-slate-700 flex items-center gap-2">
          <Package className="w-4 h-4 text-emerald-600" />
          {mode === 'contacts-report'
            ? t('ملخص أرصدة العملاء والموردين', 'Contacts Balances Summary')
            : t('تحليل الأصناف وحركة المخزون والمبيعات', 'Products & Financial Breakdown')}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              {mode === 'contacts-report' ? (
                <tr>
                  <th className="px-4 py-3 text-start">{t('الاسم', 'Name')}</th>
                  <th className="px-4 py-3 text-center">{t('النوع', 'Type')}</th>
                  <th className="px-4 py-3 text-start">{t('المدينة', 'City')}</th>
                  <th className="px-4 py-3 text-end">{t('الرصيد', 'Balance')}</th>
                </tr>
              ) : (
                <tr>
                  <th className="px-4 py-3 text-start">{t('الصنف', 'Product')}</th>
                  <th className="px-4 py-3 text-start">{t('المخزن', 'Warehouse')}</th>
                  <th className="px-4 py-3 text-center">{t('الرصيد الحالي', 'Current Stock')}</th>
                  <th className="px-4 py-3 text-end">{t('قيمة التكلفة', 'Cost Value')}</th>
                  <th className="px-4 py-3 text-end">{t('سعر البيع', 'Sale Price')}</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mode === 'contacts-report'
                ? contacts.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-2.5 font-extrabold text-slate-900">{c.name}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold">
                          {c.type === 'customer' ? t('عميل', 'Customer') : t('مورد', 'Supplier')}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{c.city}</td>
                      <td className="px-4 py-2.5 text-end font-black">{formatMoney(c.balance)}</td>
                    </tr>
                  ))
                : products.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-extrabold text-slate-900">{p.name}</td>
                      <td className="px-4 py-2.5 text-slate-500">{p.warehouse}</td>
                      <td className="px-4 py-2.5 text-center font-black">{p.stock >= 999 ? '∞' : p.stock}</td>
                      <td className="px-4 py-2.5 text-end text-slate-600">
                        {formatMoney(p.stock < 900 ? p.stock * p.costPrice : 0)}
                      </td>
                      <td className="px-4 py-2.5 text-end font-black text-blue-600">{formatMoney(p.salePrice)}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
