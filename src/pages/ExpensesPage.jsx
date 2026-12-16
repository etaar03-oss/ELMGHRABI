import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

export function ExpensesPage() {
  const { expenses, invoices, saveExpense, removeExpense, hasPermission, formatMoney, t } = useApp();
  const canDeleteExpense = hasPermission('expense.delete');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    category: 'إيجار ومرافق',
    description: '',
    amount: '',
    paymentMethod: 'نقدي',
  });

  const totalIn = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const totalOut = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);

  const handleSave = async (e) => {
    e.preventDefault();
    await saveExpense({ ...form, amount: Number(form.amount || 0) });
    setModalOpen(false);
    setForm({ category: 'إيجار ومرافق', description: '', amount: '', paymentMethod: 'نقدي' });
  };

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
          <div className="text-xs font-bold text-slate-500">{t('إجمالي الوارد للخزينة', 'Total Cash In')}</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{formatMoney(totalIn)}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
          <div className="text-xs font-bold text-slate-500">{t('إجمالي المصروفات', 'Total Expenses')}</div>
          <div className="text-2xl font-black text-rose-600 mt-1">{formatMoney(totalOut)}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
          <div className="text-xs font-bold text-slate-500">{t('صافي رصيد الخزينة', 'Net Cash Balance')}</div>
          <div className="text-2xl font-black text-blue-600 mt-1">{formatMoney(totalIn - totalOut)}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ExcelToolbar
          filename={`ELMGHRABI-expenses-${new Date().toISOString().slice(0, 10)}.csv`}
          headers={['التاريخ', 'التصنيف', 'البيان', 'طريقة الدفع', 'المبلغ']}
          rows={expenses.map((e) => [e.date, e.category, e.description, e.paymentMethod, e.amount])}
          templateSampleRow={[new Date().toISOString().slice(0, 10), 'إيجار ومرافق', 'فاتورة كهرباء', 'نقدي', 500]}
          onImportRows={async (parsed) => {
            let count = 0;
            for (const row of parsed) {
              const amount = Number(row['المبلغ'] || row._cols?.[4] || 0);
              if (!amount) continue;
              await saveExpense({
                date: row['التاريخ'] || row._cols?.[0] || new Date().toISOString().slice(0, 10),
                category: row['التصنيف'] || row._cols?.[1] || 'مصروفات عامة',
                description: row['البيان'] || row._cols?.[2] || 'مصروف مستورد',
                paymentMethod: row['طريقة الدفع'] || row._cols?.[3] || 'نقدي',
                amount,
              });
              count++;
            }
            return count;
          }}
        />
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t('تسجيل مصروف جديد', 'Add Expense')}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-3 text-start">{t('التاريخ', 'Date')}</th>
                <th className="px-4 py-3 text-start">{t('البند / التصنيف', 'Category')}</th>
                <th className="px-4 py-3 text-start">{t('البيان', 'Description')}</th>
                <th className="px-4 py-3 text-start">{t('طريقة الدفع', 'Method')}</th>
                <th className="px-4 py-3 text-end">{t('المبلغ', 'Amount')}</th>
                <th className="px-4 py-3 text-center">{t('حذف', 'Delete')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.map((ex) => (
                <tr key={ex.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-500">{ex.date}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">{ex.category}</td>
                  <td className="px-4 py-3 text-slate-600">{ex.description}</td>
                  <td className="px-4 py-3 text-slate-500">{ex.paymentMethod}</td>
                  <td className="px-4 py-3 text-end font-black text-rose-600">{formatMoney(ex.amount)}</td>
                  <td className="px-4 py-3 text-center">
                    {canDeleteExpense && (
                      <button
                        onClick={() => removeExpense(ex.id)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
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
              <h3 className="font-black text-lg text-slate-900">{t('تسجيل مصروف', 'New Expense')}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
              >
                <option value="إيجار ومرافق">إيجار ومرافق</option>
                <option value="رواتب وأجور">رواتب وأجور</option>
                <option value="تسويق وإعلانات">تسويق وإعلانات</option>
                <option value="شحن وتوصيل">شحن وتوصيل</option>
                <option value="صيانة وتشغيل">صيانة وتشغيل</option>
                <option value="مصروفات نثرية">مصروفات نثرية</option>
              </select>
              <input
                required
                placeholder={t('وصف المصروف *', 'Description *')}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  placeholder={t('المبلغ *', 'Amount *')}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
                <select
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                >
                  <option value="نقدي">نقدي</option>
                  <option value="تحويل بنكي">تحويل بنكي</option>
                  <option value="بطاقة">بطاقة</option>
                </select>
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
                  {t('حفظ المصروف', 'Save Expense')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
