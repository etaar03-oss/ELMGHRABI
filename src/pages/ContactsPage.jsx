import React, { useState } from 'react';
import { Plus, Trash2, MessageCircle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ContactsPage() {
  const { contacts, saveContact, removeContact, formatMoney, t } = useApp();
  const [tab, setTab] = useState('customer');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'customer',
    name: '',
    phone: '',
    email: '',
    taxNumber: '',
    city: '',
    balance: 0,
  });

  const list = contacts.filter((c) => c.type === tab);

  const handleSave = async (e) => {
    e.preventDefault();
    await saveContact({ ...form, type: tab, balance: Number(form.balance || 0) });
    setModalOpen(false);
    setForm({ type: tab, name: '', phone: '', email: '', taxNumber: '', city: '', balance: 0 });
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
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {tab === 'customer' ? t('إضافة عميل', 'Add Customer') : t('إضافة مورد', 'Add Supplier')}
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-slate-900">{c.name}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">{c.city || t('غير محدد', 'N/A')}</div>
                </div>
                <button
                  onClick={() => removeContact(c.id)}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-600">
                <div>{t('الهاتف:', 'Phone:')} {c.phone}</div>
                {c.taxNumber && <div>{t('الرقم الضريبي:', 'Tax ID:')} {c.taxNumber}</div>}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-slate-400 font-bold">{t('الرصيد', 'Balance')}</div>
                <div className={`text-sm font-black ${c.balance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black text-lg text-slate-900">
                {tab === 'customer' ? t('إضافة عميل جديد', 'New Customer') : t('إضافة مورد جديد', 'New Supplier')}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <input
                required
                placeholder={t('الاسم الكامل / الشركة *', 'Full Name / Company *')}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
              />
              <input
                required
                placeholder={t('رقم الهاتف / واتساب *', 'Phone / WhatsApp *')}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder={t('المدينة', 'City')}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
                <input
                  placeholder={t('الرقم الضريبي', 'Tax ID')}
                  value={form.taxNumber}
                  onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <input
                type="number"
                placeholder={t('الرصيد الافتتاحي', 'Opening Balance')}
                value={form.balance}
                onChange={(e) => setForm({ ...form, balance: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
              />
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
                  {t('حفظ', 'Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
