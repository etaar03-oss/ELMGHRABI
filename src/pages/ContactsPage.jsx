import React, { useState } from 'react';
import { Plus, Trash2, Pencil, MessageCircle, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

const EMPTY_FORM = {
  id: '',
  type: 'customer',
  name: '',
  phone: '',
  email: '',
  address: '',
  taxNumber: '',
  city: '',
  balance: 0,
};

export function ContactsPage({ initialTab = 'customer' }) {
  const { contacts, saveContact, removeContact, hasPermission, formatMoney, t } = useApp();
  const [tab, setTab] = useState(initialTab);
  React.useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const canEditContact = hasPermission(tab === 'supplier' ? 'supplier.update' : 'customer.update');
  const canDeleteContact = hasPermission(tab === 'supplier' ? 'supplier.delete' : 'customer.delete');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const list = contacts.filter((c) => {
    if (c.type !== tab) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${c.name || ''} ${c.phone || ''} ${c.city || ''} ${c.address || ''} ${c.taxNumber || ''}`
      .toLowerCase()
      .includes(q);
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, type: tab });
    setModalOpen(true);
  };

  const openEditModal = (contact) => {
    setEditingId(contact.id);
    setForm({
      id: contact.id,
      type: contact.type || tab,
      name: contact.name || '',
      phone: contact.phone || '',
      email: contact.email || '',
      address: contact.address || '',
      taxNumber: contact.taxNumber || '',
      city: contact.city || '',
      balance: contact.balance ?? 0,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      type: form.type || tab,
      balance: Number(form.balance || 0),
    };
    if (!editingId) delete payload.id;
    await saveContact(payload);
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM, type: tab });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setTab('customer')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
              tab === 'customer' ? 'gradient-brand text-white' : 'text-slate-600'
            }`}
          >
            {t('العملاء', 'Customers')} ({contacts.filter((c) => c.type === 'customer').length})
          </button>
          <button
            onClick={() => setTab('supplier')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
              tab === 'supplier' ? 'gradient-brand text-white' : 'text-slate-600'
            }`}
          >
            {t('الموردين', 'Suppliers')} ({contacts.filter((c) => c.type === 'supplier').length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 flex-1 sm:flex-initial justify-end">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('بحث بالاسم أو الهاتف أو المدينة...', 'Search name, phone, city...')}
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-white text-xs outline-none focus:border-blue-500"
            />
          </div>
          <ExcelToolbar
            compact
            filename={`ELMGHRABI-${tab}s-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={['الاسم', 'الهاتف', 'البريد', 'المدينة', 'العنوان', 'الرقم الضريبي', 'الرصيد']}
            rows={list.map((c) => [c.name, c.phone || '', c.email || '', c.city || '', c.address || '', c.taxNumber || '', c.balance || 0])}
            templateSampleRow={['شركة الأمل', '01012345678', 'info@example.com', 'القاهرة', 'مدينة نصر', '', 0]}
            onImportRows={async (parsed) => {
              let count = 0;
              for (const row of parsed) {
                const name = row['الاسم'] || row.name || row._cols?.[0];
                if (!name) continue;
                await saveContact({
                  type: tab,
                  name,
                  phone: row['الهاتف'] || row.phone || row._cols?.[1] || '',
                  email: row['البريد'] || row.email || row._cols?.[2] || '',
                  city: row['المدينة'] || row.city || row._cols?.[3] || '',
                  address: row['العنوان'] || row.address || row._cols?.[4] || '',
                  taxNumber: row['الرقم الضريبي'] || row.taxNumber || row._cols?.[5] || '',
                  balance: Number(row['الرصيد'] || row.balance || row._cols?.[6] || 0),
                });
                count++;
              }
              return count;
            }}
          />
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {tab === 'customer' ? t('إضافة عميل', 'Add Customer') : t('إضافة مورد', 'Add Supplier')}
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-slate-200/80 text-center text-xs font-bold text-slate-400">
          {tab === 'customer'
            ? t('لا يوجد عملاء مسجلون بعد — اضغط (+ إضافة عميل) للبدء', 'No customers yet')
            : t('لا يوجد موردون مسجلون بعد — اضغط (+ إضافة مورد) للبدء', 'No suppliers yet')}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-slate-900">{c.name}</h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {c.city || c.address || t('غير محدد', 'N/A')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {canEditContact && (
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        title={tab === 'customer' ? t('تعديل العميل', 'Edit Customer') : t('تعديل المورد', 'Edit Supplier')}
                        className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    {canDeleteContact && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(t(`هل تريد حذف (${c.name})؟`, `Delete ${c.name}?`))) {
                            removeContact(c.id);
                          }
                        }}
                        title={t('حذف', 'Delete')}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <div>{t('الهاتف:', 'Phone:')} <span className="font-mono font-bold">{c.phone || '—'}</span></div>
                  {c.email && <div>{t('البريد:', 'Email:')} {c.email}</div>}
                  {c.address && <div>{t('العنوان:', 'Address:')} {c.address}</div>}
                  {c.taxNumber && <div>{t('الرقم الضريبي:', 'Tax ID:')} <span className="font-mono">{c.taxNumber}</span></div>}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-400 font-bold">{t('الرصيد', 'Balance')}</div>
                  <div className={`text-sm font-black ${Number(c.balance || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {formatMoney(c.balance)}
                  </div>
                </div>
                {c.phone && (
                  <a
                    href={`https://wa.me/${String(c.phone).replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black text-lg text-slate-900">
                {editingId
                  ? form.type === 'customer'
                    ? t('تعديل بيانات العميل', 'Edit Customer')
                    : t('تعديل بيانات المورد', 'Edit Supplier')
                  : tab === 'customer'
                  ? t('إضافة عميل جديد', 'New Customer')
                  : t('إضافة مورد جديد', 'New Supplier')}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('النوع', 'Type')}</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold outline-none focus:border-blue-500"
                >
                  <option value="customer">{t('عميل', 'Customer')}</option>
                  <option value="supplier">{t('مورد', 'Supplier')}</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الاسم الكامل / الشركة *', 'Full Name / Company *')}</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('رقم الهاتف / واتساب *', 'Phone *')}</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('البريد الإلكتروني', 'Email')}</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('المدينة', 'City')}</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{t('الرقم الضريبي', 'Tax ID')}</label>
                  <input
                    value={form.taxNumber}
                    onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('العنوان التفصيلي', 'Address')}</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الرصيد الحالي / الافتتاحي', 'Balance')}</label>
                <input
                  type="number"
                  step="any"
                  value={form.balance}
                  onChange={(e) => setForm({ ...form, balance: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-black outline-none focus:border-blue-500"
                />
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
                  className="px-5 py-2 rounded-xl gradient-brand text-white text-xs font-extrabold cursor-pointer"
                >
                  {editingId ? t('حفظ التعديلات', 'Save Changes') : t('حفظ', 'Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
