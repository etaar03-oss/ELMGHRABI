import React, { useState } from 'react';
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

const EMPTY_PRODUCT = {
  name: '',
  sku: '',
  category: 'أجهزة الكاشير',
  costPrice: '',
  salePrice: '',
  stock: '',
  minStock: 5,
  warehouse: 'المخزن الرئيسي',
};

export function ProductsPage() {
  const { products, saveProduct, removeProduct, hasPermission, formatMoney, t } = useApp();
  const canEditProduct = hasPermission('product.update');
  const canDeleteProduct = hasPermission('product.delete');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PRODUCT);

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.sku && p.sku.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q))
    );
  });

  const openNew = () => {
    setForm({ ...EMPTY_PRODUCT, sku: `ELM-${Math.floor(1000 + Math.random() * 9000)}` });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setForm({ ...p });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await saveProduct({
      ...form,
      costPrice: Number(form.costPrice || 0),
      salePrice: Number(form.salePrice || 0),
      stock: Number(form.stock || 0),
      minStock: Number(form.minStock || 0),
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('بحث بالاسم أو الباركود أو التصنيف...', 'Search by name, SKU, or category...')}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExcelToolbar
            filename={`ELMGHRABI-products-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={['الاسم', 'الباركود', 'التصنيف', 'المخزن', 'سعر التكلفة', 'سعر البيع', 'المخزون']}
            rows={filtered.map((p) => [
              p.name,
              p.sku || '',
              p.category || 'عام',
              p.warehouse || 'المخزن الرئيسي',
              p.costPrice || 0,
              p.salePrice || 0,
              p.stock || 0,
            ])}
            templateSampleRow={['صنف تجريبي', 'SKU-1001', 'عام', 'المخزن الرئيسي', 100, 150, 20]}
            onImportRows={async (parsed) => {
              let c = 0;
              for (const row of parsed) {
                const name = row['الاسم'] || row.name || row._cols?.[0];
                if (!name) continue;
                await saveProduct({
                  name,
                  sku: row['الباركود'] || row.sku || row._cols?.[1] || `SKU-${Date.now().toString().slice(-4)}-${c}`,
                  category: row['التصنيف'] || row.category || row._cols?.[2] || 'عام',
                  warehouse: row['المخزن'] || row.warehouse || row._cols?.[3] || 'المخزن الرئيسي',
                  costPrice: Number(row['سعر التكلفة'] || row.costPrice || row._cols?.[4] || 0),
                  salePrice: Number(row['سعر البيع'] || row.salePrice || row._cols?.[5] || 0),
                  stock: Number(row['المخزون'] || row.stock || row._cols?.[6] || 0),
                  minStock: 5,
                });
                c++;
              }
              return c;
            }}
          />
          <button
            onClick={openNew}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl gradient-brand text-white text-sm font-extrabold shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('إضافة منتج جديد', 'Add Product')}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('المنتج', 'Product')}</th>
                <th className="px-4 py-3 text-start">{t('الباركود SKU', 'SKU')}</th>
                <th className="px-4 py-3 text-start">{t('التصنيف', 'Category')}</th>
                <th className="px-4 py-3 text-start">{t('المخزن', 'Warehouse')}</th>
                <th className="px-4 py-3 text-end">{t('التكلفة', 'Cost')}</th>
                <th className="px-4 py-3 text-end">{t('سعر البيع', 'Sale Price')}</th>
                <th className="px-4 py-3 text-center">{t('المخزون', 'Stock')}</th>
                <th className="px-4 py-3 text-center">{t('إجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const isLow = Number(p.stock) <= Number(p.minStock || 5) && Number(p.stock) < 900;
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-extrabold text-slate-900">{p.name}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">{p.sku}</td>
                    <td className="px-4 py-3 text-slate-600">{p.category}</td>
                    <td className="px-4 py-3 text-slate-500">{p.warehouse}</td>
                    <td className="px-4 py-3 text-end text-slate-600">{formatMoney(p.costPrice)}</td>
                    <td className="px-4 py-3 text-end font-black text-blue-600">{formatMoney(p.salePrice)}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                          isLow ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {p.stock >= 999 ? '∞' : p.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        {canEditProduct && (
                          <button
                            onClick={() => openEdit(p)}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDeleteProduct && (
                          <button
                            onClick={() => removeProduct(p.id)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black text-lg text-slate-900">
                {form.id ? t('تعديل المنتج', 'Edit Product') : t('إضافة منتج جديد', 'New Product')}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('اسم المنتج *', 'Product Name *')}</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('الباركود / SKU', 'SKU')}</label>
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('التصنيف', 'Category')}</label>
                <input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('سعر التكلفة', 'Cost Price')}</label>
                <input
                  type="number"
                  required
                  value={form.costPrice}
                  onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('سعر البيع *', 'Sale Price *')}</label>
                <input
                  type="number"
                  required
                  value={form.salePrice}
                  onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('الكمية الحالية', 'Stock Qty')}</label>
                <input
                  type="number"
                  required
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('حد التنبيه', 'Min Stock Alert')}</label>
                <input
                  type="number"
                  value={form.minStock}
                  onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('المخزن / الفرع', 'Warehouse')}</label>
                <input
                  value={form.warehouse}
                  onChange={(e) => setForm({ ...form, warehouse: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  {t('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl gradient-brand text-white text-xs font-extrabold cursor-pointer"
                >
                  {t('حفظ المنتج', 'Save Product')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
