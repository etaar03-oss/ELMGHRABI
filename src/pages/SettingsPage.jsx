import React, { useState } from 'react';
import { Save, Database, Download, Cloud, Trash2 } from 'lucide-react';
import { CURRENCIES } from '../data/seedData';
import { useApp } from '../context/AppContext';
import {
  saveRuntimeFirebaseConfig,
  clearRuntimeFirebaseConfig,
} from '../firebase';

export function SettingsPage() {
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
    t,
  } = useApp();

  const [form, setForm] = useState({ ...settings });
  const [fbJson, setFbJson] = useState('');
  const [fbError, setFbError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    await updateSettings({ ...form, vatRate: Number(form.vatRate || 0) });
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

  const handleSaveFirebase = (e) => {
    e.preventDefault();
    setFbError('');
    try {
      const parsed = JSON.parse(fbJson);
      if (!parsed.apiKey || !parsed.projectId) {
        setFbError(t('يجب أن يحتوي JSON على apiKey و projectId على الأقل.', 'JSON must contain apiKey and projectId.'));
        return;
      }
      saveRuntimeFirebaseConfig(parsed);
    } catch {
      setFbError(t('صيغة JSON غير صحيحة. الصق كائن firebaseConfig بصيغة JSON صالحة.', 'Invalid JSON format.'));
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Business Settings */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4"
      >
        <h3 className="font-black text-base text-slate-900 border-b border-slate-100 pb-3">
          {t('بيانات المنشأة والفواتير (ELMGHRABI)', 'Business Profile & Invoice Settings')}
        </h3>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم المنشأة', 'Business Name')}</label>
            <input
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">{t('اسم المالك', 'Owner Name')}</label>
            <input
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">{t('العملة', 'Currency')}</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.nameAr} ({c.symbol})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">{t('نسبة ضريبة القيمة المضافة (%)', 'VAT Rate (%)')}</label>
            <input
              type="number"
              min="0"
              max="30"
              value={form.vatRate}
              onChange={(e) => setForm({ ...form, vatRate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">{t('الرقم الضريبي', 'Tax ID')}</label>
            <input
              value={form.taxNumber}
              onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">{t('الفرع الرئيسي', 'Main Branch')}</label>
            <input
              value={form.branchName}
              onChange={(e) => setForm({ ...form, branchName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">{t('العنوان', 'Address')}</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">{t('تذييل الفاتورة', 'Invoice Footer')}</label>
            <input
              value={form.invoiceFooter}
              onChange={(e) => setForm({ ...form, invoiceFooter: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="pt-2 flex flex-wrap gap-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand text-white text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t('حفظ الإعدادات', 'Save Settings')}
          </button>
          <button
            type="button"
            onClick={loadSampleData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <Database className="w-4 h-4" />
            {t('تحميل بيانات تجريبية', 'Load Sample Data')}
          </button>
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {t('نسخة احتياطية JSON', 'Backup JSON')}
          </button>
        </div>
      </form>

      {/* Firebase Dedicated Database Panel */}
      <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
            <Cloud className="w-5 h-5 text-blue-600" />
            {t('ربط قاعدة بيانات Firebase الخاصة بك', 'Dedicated Firebase Connection')}
          </h3>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
              isFirebaseConfigured ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}
          >
            {isFirebaseConfigured ? t('متصل', 'Connected') : t('غير مربوط بعد', 'Not Linked')}
          </span>
        </div>

        {isFirebaseConfigured ? (
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
              {t('التطبيق مربوط حالياً بمشروع Firebase المستقل:', 'Connected to Firebase project:')}{' '}
              <span className="font-mono">{firebaseProjectId}</span>
            </div>
            <button
              onClick={clearRuntimeFirebaseConfig}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t('إزالة الإعدادات المحفوظة بالمتصفح', 'Clear Browser Firebase Config')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveFirebase} className="space-y-3">
            <p className="text-xs text-slate-500 leading-relaxed">
              {t(
                'يمكنك ربط مشروع Firebase الجديد الخاص بـ ELMGHRABI عبر ملف .env أو بلصق كائن إعدادات الويب (JSON) هنا مباشرة:',
                'Connect your dedicated ELMGHRABI Firebase project via .env or paste the Web App config JSON here:'
              )}
            </p>
            {fbError && (
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">{fbError}</div>
            )}
            <textarea
              rows={6}
              value={fbJson}
              onChange={(e) => setFbJson(e.target.value)}
              placeholder={`{\n  "apiKey": "...",\n  "authDomain": "elmghrabi-....firebaseapp.com",\n  "projectId": "elmghrabi-...",\n  "storageBucket": "...",\n  "messagingSenderId": "...",\n  "appId": "..."\n}`}
              dir="ltr"
              className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl gradient-brand text-white text-xs font-extrabold cursor-pointer"
            >
              {t('حفظ وربط قاعدة بيانات Firebase', 'Save & Connect Firebase')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
