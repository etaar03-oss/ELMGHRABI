import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

export function PurchasesPage() {
  const { purchases, products, contacts, createPurchase, hasPermission, formatMoney, showToast, t } = useApp();
  const canCreatePurchase = hasPermission('purchase.create');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    supplierName: '',
    productId: '',
    qty: 1,
    unitCost: '',
    status: 'paid',
  });

  const suppliers = contacts.filter((c) => c.type === 'supplier' || c.type === 'both');

  const getPurchaseRef = (p) => p.reference || p.refNumber || p.id || '—';
  const getPurchaseProductLabel = (p) =>
    p.productName ||
    (Array.isArray(p.items) && p.items.length > 0
      ? p.items.map((it) => `${it.name || 'صنف'} (×${it.qty || 1})`).join('، ')
      : '—');
  const getPurchaseQty = (p) =>
    p.qty != null
      ? Number(p.qty || 0)
      : Array.isArray(p.items)
      ? p.items.reduce((s, it) => s + Number(it.qty || 1), 0)
      : 0;
  const getPurchaseUnitCost = (p) =>
    p.unitCost != null ? Number(p.unitCost || 0) : Number(p.items?.[0]?.cost ?? p.items?.[0]?.costPrice ?? 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const prod = products.find((p) => p.id === form.productId);
      const qty = Number(form.qty || 1);
      const unitCost = Number(form.unitCost || prod?.costPrice || 0);
      const saved = await createPurchase({
        supplierName: form.supplierName || t('مورد عام', 'General Supplier'),
        productId: form.productId,
        productName: prod ? prod.name : t('صنف مشتريات', 'Purchased Item'),
        qty,
        unitCost,
        total: qty * unitCost,
        status: form.status,
      });
      if (!saved) return;
      setModalOpen(false);
      setForm({ supplierName: '', productId: '', qty: 1, unitCost: '', status: 'paid' });
    } catch (err) {
      showToast(err?.message || t('تعذر حفظ فاتورة المشتريات', 'Failed to save purchase'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-xs sm:text-sm text-slate-500 font-semibold">
          {t('يتم إضافة الكميات المشتراة تلقائياً إلى رصيد المخزون.', 'Purchased quantities are automatically added to inventory stock.')}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <ExcelToolbar
            filename={`ELMGHRABI-purchases-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={['المرجع', 'التاريخ', 'المورد', 'الصنف', 'الكمية', 'التكلفة', 'الإجمالي']}
            rows={purchases.map((p) => [
              getPurchaseRef(p),
              p.date,
              p.supplierName,
              getPurchaseProductLabel(p),
              getPurchaseQty(p),
              getPurchaseUnitCost(p),
              p.total,
            ])}
            templateHeaders={['المورد', 'الصنف', 'الكمية', 'التكلفة']}
            templateSampleRow={['مورد النور', 'صنف تجريبي', 10, 50]}
            onImportRows={async (parsed) => {
              let count = 0;
              for (const row of parsed) {
                const supplierName = row['المورد'] || row._cols?.[0];
                const productName = row['الصنف'] || row._cols?.[1];
                if (!productName) continue;
                const qty = Number(row['الكمية'] || row._cols?.[2] || 1);
                const unitCost = Number(row['التكلفة'] || row._cols?.[3] || 0);
                await createPurchase({
                  supplierName: supplierName || 'مورد عام',
                  productId: '',
                  productName,
                  qty,
                  unitCost,
                  total: qty * unitCost,
                  status: 'paid',
                });
                count++;
              }
              return count;
            }}
          />
          {canCreatePurchase && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t('تسجيل فاتورة مشتريات', 'Record Purchase')}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('المرجع', 'Ref')}</th>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('المورد', 'Supplier')}</th>
                <th className="px-4 py-3 text-start">{t('الصنف', 'Product')}</th>
                <th className="px-4 py-3 text-center">{t('الكمية', 'Qty')}</th>
                <th className="px-4 py-3 text-end">{t('التكلفة', 'Unit Cost')}</th>
                <th className="px-4 py-3 text-end">{t('الإجمالي', 'Total')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchases.map((pur) => (
                <tr key={pur.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-extrabold text-indigo-600">{getPurchaseRef(pur)}</td>
                  <td className="px-4 py-3 text-slate-500">{pur.date}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">{pur.supplierName}</td>
                  <td className="px-4 py-3 text-slate-700">{getPurchaseProductLabel(pur)}</td>
                  <td className="px-4 py-3 text-center font-bold">{getPurchaseQty(pur)}</td>
                  <td className="px-4 py-3 text-end text-slate-600">{formatMoney(getPurchaseUnitCost(pur))}</td>
                  <td className="px-4 py-3 text-end font-black text-slate-900">{formatMoney(pur.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black text-lg text-slate-900">{t('فاتورة مشتريات جديدة', 'New Purchase Order')}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('المورد', 'Supplier')}</label>
                <input
                  list="suppliers-list"
                  required
                  value={form.supplierName}
                  onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
                  placeholder={t('اختر أو اكتب اسم المورد', 'Select or type supplier name')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
                <datalist id="suppliers-list">
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('المنتج *', 'Product *')}</label>
                <select
                  required
                  value={form.productId}
                  onChange={(e) => {
                    const p = products.find((x) => x.id === e.target.value);
                    setForm({ ...form, productId: e.target.value, unitCost: p ? p.costPrice : '' });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">{t('-- اختر المنتج --', '-- Select Product --')}</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('الكمية', 'Qty')}</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.qty}
                    onChange={(e) => setForm({ ...form, qty: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('تكلفة الوحدة', 'Unit Cost')}</label>
                  <input
                    type="number"
                    required
                    value={form.unitCost}
                    onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  {t('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl gradient-brand text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {saving ? t('جاري الحفظ...', 'Saving...') : t('حفظ وتحديث المخزون', 'Save & Update Stock')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
