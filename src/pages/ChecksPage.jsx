import React, { useState } from 'react';
import { Plus, CheckCircle2, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ChecksPage() {
  const { checks, saveCheck, removeCheck, formatMoney, t } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    checkNumber: '',
    type: 'incoming',
    partyName: '',
    bank: '',
    dueDate: new Date().toISOString().slice(0, 10),
    amount: '',
    status: 'pending',
  });

  const handleSave = async (e) => {
    e.preventDefault();
    await saveCheck({ ...form, amount: Number(form.amount || 0) });
    setModalOpen(false);
    setForm({
      checkNumber: '',
      type: 'incoming',
      partyName: '',
      bank: '',
      dueDate: new Date().toISOString().slice(0, 10),
      amount: '',
      status: 'pending',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-xs sm:text-sm text-slate-500 font-semibold">
          {t('متابعة الشيكات الواردة والصادرة وتواريخ الاستحقاق.', 'Track incoming & outgoing checks and due dates.')}
        </p>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t('إضافة شيك جديد', 'Add Check')}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('رقم الشيك', 'Check #')}</th>
                <th className="px-4 py-3 text-center">{t('النوع', 'Type')}</th>
                <th className="px-4 py-3 text-start">{t('الجهة', 'Party')}</th>
                <th className="px-4 py-3 text-start">{t('البنك', 'Bank')}</th>
                <th className="px-4 py-3 text-start">{t('تاريخ الاستحقاق', 'Due Date')}</th>
                <th className="px-4 py-3 text-end">{t('المبلغ', 'Amount')}</th>
                <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                <th className="px-4 py-3 text-center">{t('إجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {checks.map((chk) => (
                <tr key={chk.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-slate-800">{chk.checkNumber}</td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                        chk.type === 'incoming'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {chk.type === 'incoming' ? t('وارد', 'Incoming') : t('صادر', 'Outgoing')}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-800">{chk.partyName}</td>
                  <td className="px-4 py-3 text-slate-500">{chk.bank}</td>
                  <td className="px-4 py-3 text-slate-600">{chk.dueDate}</td>
                  <td className="px-4 py-3 text-end font-black">{formatMoney(chk.amount)}</td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                        chk.status === 'cleared'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {chk.status === 'cleared' ? t('محصل / مصروف', 'Cleared') : t('معلق', 'Pending')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1.5">
                      {chk.status !== 'cleared' && (
                        <button
                          onClick={() => saveCheck({ ...chk, status: 'cleared' })}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          title={t('تحصيل الشيك', 'Mark Cleared')}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => removeCheck(chk.id)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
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
              <h3 className="font-black text-lg text-slate-900">{t('إضافة شيك', 'New Check')}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder={t('رقم الشيك *', 'Check # *')}
                  value={form.checkNumber}
                  onChange={(e) => setForm({ ...form, checkNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                />
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                >
                  <option value="incoming">{t('شيك وارد', 'Incoming')}</option>
                  <option value="outgoing">{t('شيك صادر', 'Outgoing')}</option>
                </select>
              </div>
              <input
                required
                placeholder={t('اسم العميل / المورد *', 'Party Name *')}
                value={form.partyName}
                onChange={(e) => setForm({ ...form, partyName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
              />
              <input
                required
                placeholder={t('اسم البنك *', 'Bank Name *')}
                value={form.bank}
                onChange={(e) => setForm({ ...form, bank: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                />
                <input
                  type="number"
                  required
                  placeholder={t('المبلغ *', 'Amount *')}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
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
                  {t('حفظ الشيك', 'Save Check')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
