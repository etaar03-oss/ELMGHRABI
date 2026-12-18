import React, { useState, useMemo } from 'react';
import {
  Wrench,
  ClipboardList,
  Plus,
  Receipt,
  Settings,
  Trash2,
  ArrowRightLeft,
  Printer,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import {
  RepairSettingsPanel,
  DEFAULT_REPAIR_STATUSES,
  DEFAULT_REPAIR_GENERAL_CFG,
  DEFAULT_JOBSHEET_PDF_CFG,
} from '../components/RepairSettingsPanel';

const FALLBACK_STATUSES = ['قيد الفحص', 'جاري الصيانة', 'بانتظار قطع غيار', 'جاهز للتسليم', 'مكتمل'];

export function RepairMaintenancePage({ onSelectTab }) {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    contacts,
    saveInvoice,
    settings,
    user,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const todayIso = new Date().toISOString().slice(0, 10);
  const [tab, setTab] = useState('dashboard'); // 'dashboard' | 'job-sheets' | 'create' | 'invoices' | 'settings'
  const [jobFilterTab, setJobFilterTab] = useState('pending'); // 'pending' | 'completed'

  const jobSheets = addonData.repair_jobs || [];
  const repairStatusObjs = useMemo(() => {
    const saved = addonData.repair_statuses || [];
    const list = saved.length > 0 ? saved : DEFAULT_REPAIR_STATUSES;
    return [...list].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
  }, [addonData.repair_statuses]);
  const REPAIR_STATUSES = repairStatusObjs.map((s) => s.name);
  const completedStatusNames = useMemo(
    () =>
      new Set(
        repairStatusObjs
          .filter((s) => s.isCompletedStatus || s.name === 'مكتمل')
          .map((s) => s.name)
      ),
    [repairStatusObjs]
  );

  const generalCfg = useMemo(
    () => ({ ...DEFAULT_REPAIR_GENERAL_CFG, ...((addonData.repair_config || [])[0] || {}) }),
    [addonData.repair_config]
  );
  const pdfCfg = useMemo(
    () => ({ ...DEFAULT_JOBSHEET_PDF_CFG, ...((addonData.repair_jobsheet_pdf_config || [])[0] || {}) }),
    [addonData.repair_jobsheet_pdf_config]
  );
  const savedDevices = addonData.repair_devices || [];
  const savedModels = addonData.repair_device_models || [];
  const savedBrands = addonData.brands || [];

  const splitChips = (str, sep = ',') =>
    String(str || '')
      .split(sep)
      .map((x) => x.trim())
      .filter(Boolean);

  const customers = contacts.filter((c) => c.type === 'customer' || c.type === 'both');
  const branchesList = useMemo(() => {
    const s = new Set([settings.branchName || 'الفرع الرئيسي']);
    (addonData.branches || []).forEach((b) => b.name && s.add(b.name));
    return Array.from(s);
  }, [settings.branchName, addonData.branches]);

  const [form, setForm] = useState({
    branch: branchesList[0] || 'الفرع الرئيسي',
    customerName: '',
    serviceType: 'صيانة',
    brand: '',
    device: '',
    model: '',
    serialNumber: '',
    password: '',
    status: generalCfg.defaultStatus || REPAIR_STATUSES[0] || 'قيد الفحص',
    dueDate: todayIso,
    estimatedCost: '',
    productConfig: '',
    deviceCondition: '',
    problemReported: '',
    checklistDone: {},
    customFields: {},
  });

  const pendingJobs = jobSheets.filter((j) => !completedStatusNames.has(j.status));
  const completedJobs = jobSheets.filter((j) => completedStatusNames.has(j.status));

  const printJobSheetOrLabel = (job, mode = 'pdf') => {
    const w = window.open('', '_blank', 'width=820,height=720');
    if (!w) return;
    if (mode === 'label') {
      const lw = pdfCfg.labelWidth || 75;
      const lh = pdfCfg.labelHeight || 50;
      w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${job.jobNumber}</title>
      <style>
        @page { size: ${lw}mm ${lh}mm; margin: 2mm; }
        body { font-family: Tahoma, Arial, sans-serif; margin: 0; padding: 3mm; font-size: 10px; color: #111; }
        .box { border: 1px dashed #333; padding: 2.5mm; width: calc(${lw}mm - 8mm); min-height: calc(${lh}mm - 8mm); }
        .title { font-weight: 900; font-size: 12px; border-bottom: 1px solid #ccc; padding-bottom: 2px; margin-bottom: 4px; display:flex; justify-content:space-between; }
        .row { margin: 2px 0; }
        .barcode { margin-top: 5px; padding: 3px; background:#f3f4f6; text-align:center; font-family: monospace; font-weight: 900; letter-spacing: 2px; }
      </style></head><body><div class="box">
        <div class="title"><span>${settings.businessName || 'المغربي كلاود'}</span>${pdfCfg.showJobSheetNumber ? `<span>${job.jobNumber}</span>` : ''}</div>
        ${pdfCfg.showCustomerNameInLabel ? `<div class="row"><b>العميل:</b> ${job.customerName || ''}</div>` : ''}
        ${pdfCfg.showStatusInLabel ? `<div class="row"><b>الحالة:</b> ${job.status || ''}</div>` : ''}
        ${pdfCfg.showDueDateInLabel ? `<div class="row"><b>الاستحقاق:</b> ${job.dueDate || ''}</div>` : ''}
        ${pdfCfg.showBrandInLabel ? `<div class="row"><b>الجهاز:</b> ${[job.brand, job.device, job.model].filter(Boolean).join(' / ')}</div>` : ''}
        ${pdfCfg.showSrNoInLabel ? `<div class="row"><b>S/N:</b> ${job.serialNumber || ''}</div>` : ''}
        ${pdfCfg.showLocationInLabel ? `<div class="row"><b>الفرع:</b> ${job.branch || ''}</div>` : ''}
        <div class="row"><b>القائم بالطباعة:</b> ${user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير'}</div>
        ${pdfCfg.showProblemInLabel && job.problemReported ? `<div class="row"><b>العطل:</b> ${job.problemReported}</div>` : ''}
        ${pdfCfg.showPasswordInLabel && job.password ? `<div class="row"><b>الرمز:</b> ${job.password}</div>` : ''}
        ${pdfCfg.showBarcodeInLabel ? `<div class="barcode">*${job.jobNumber}*</div>` : ''}
      </div><script>setTimeout(()=>window.print(),250)</script></body></html>`);
      w.document.close();
      return;
    }
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${job.jobNumber}</title>
    <style>
      body { font-family: Tahoma, Arial, sans-serif; padding: 24px; color: #111; font-size: 12px; }
      .hdr { display:flex; justify-content:space-between; border-bottom: 2px solid #1868db; padding-bottom: 10px; margin-bottom: 16px; }
      table { width:100%; border-collapse:collapse; margin: 12px 0; }
      th, td { border: 1px solid #cbd5e1; padding: 8px; text-align:right; }
      th { background:#f8fafc; }
      .tc { margin-top: 16px; padding: 10px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; font-size:11px; white-space:pre-line; }
      .cut { margin-top: 22px; border-top: 2px dashed #64748b; padding-top: 10px; display:flex; justify-content:space-between; }
    </style></head><body>
      <div class="hdr">
        <div><h2 style="margin:0">${settings.businessName || 'المغربي كلاود'}</h2><div>${job.branch || ''}</div><div style="font-size:11px;margin-top:2px;"><b>القائم بالطباعة:</b> ${user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير'}</div></div>
        <div><b>رقم طلب الصيانة: ${job.jobNumber}</b><div>التاريخ: ${job.createdAt || todayIso}</div><div>الاستحقاق: ${job.dueDate || '—'}</div></div>
      </div>
      ${pdfCfg.showCustomer ? `<div><b>${pdfCfg.customerLabel || 'العميل:'}</b> ${job.customerName || ''}</div>` : ''}
      <table>
        <tr><th>نوع الخدمة</th><td>${job.serviceType || ''}</td><th>الحالة</th><td>${job.status || ''}</td></tr>
        <tr><th>الماركة / الجهاز / الموديل</th><td>${[job.brand, job.device, job.model].filter(Boolean).join(' / ') || '—'}</td><th>السيريال / IMEI</th><td>${job.serialNumber || '—'}</td></tr>
        <tr><th>حالة الاستلام</th><td>${job.deviceCondition || '—'}</td><th>تكوين المنتج</th><td>${job.productConfig || '—'}</td></tr>
        <tr><th>العطل المبلغ عنه</th><td colspan="3">${job.problemReported || '—'}</td></tr>
        <tr><th>التكلفة المقدرة</th><td colspan="3"><b>${formatMoney(job.estimatedCost || 0)}</b></td></tr>
      </table>
      ${generalCfg.repairTcCondition ? `<div class="tc"><b>شروط وأحكام الإصلاح:</b><br/>${generalCfg.repairTcCondition}</div>` : ''}
      ${pdfCfg.showCutoutSection ? `<div class="cut"><span>إيصال استلام العميل — ${job.jobNumber}</span><span>الجهاز: ${[job.brand, job.device, job.model].filter(Boolean).join(' ')}</span><span>التوقيع: ................</span></div>` : ''}
      <script>setTimeout(()=>window.print(),250)</script>
    </body></html>`);
    w.document.close();
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.serialNumber.trim()) return;
    const prefix = (generalCfg.jobSheetPrefix || 'JOB-').trim();
    await saveAddonRecord('repair_jobs', {
      id: `rep-${Date.now()}`,
      jobNumber: `${prefix}${String(Date.now()).slice(-5)}`,
      ...form,
      estimatedCost: Number(form.estimatedCost || 0),
      createdBy: user?.name || 'admin',
      createdAt: todayIso,
    });
    setForm({
      branch: branchesList[0] || 'الفرع الرئيسي',
      customerName: '',
      serviceType: 'صيانة',
      brand: '',
      device: '',
      model: '',
      serialNumber: '',
      password: '',
      status: generalCfg.defaultStatus || REPAIR_STATUSES[0] || 'قيد الفحص',
      dueDate: todayIso,
      estimatedCost: '',
      productConfig: '',
      deviceCondition: '',
      problemReported: '',
      checklistDone: {},
      customFields: {},
    });
    setTab('job-sheets');
    showToast(t('تم تسجيل طلب الصيانة بنجاح', 'Repair job sheet saved'));
  };

  const handleConvertJobToInvoice = async (job) => {
    const invNum = `REP-INV-${String(Date.now()).slice(-5)}`;
    await saveInvoice({
      invoiceNumber: invNum,
      date: todayIso,
      customerName: job.customerName,
      branch: job.branch || settings.branchName || 'الفرع الرئيسي',
      total: Number(job.estimatedCost || 0),
      paidAmount: Number(job.estimatedCost || 0),
      paymentMethod: 'نقدي',
      status: 'paid',
      notes: `طلب صيانة ${job.jobNumber} — ${job.device} ${job.model} (S/N: ${job.serialNumber})`,
      subType: 'repair',
      repairInfo: {
        jobNumber: job.jobNumber,
        serviceType: job.serviceType || 'صيانة',
        brand: job.brand || '',
        device: job.device || '',
        model: job.model || '',
        serialNumber: job.serialNumber || '',
        status: 'مكتمل',
        dueDate: job.dueDate || todayIso,
        technician: job.technician || user?.name || '',
        defects: job.problemReported || '',
      },
      cashier: user?.name || 'admin',
      items: [{ name: `خدمة ${job.serviceType}: ${job.device || 'جهاز'} (${job.model || ''})`, qty: 1, price: Number(job.estimatedCost || 0) }],
    });
    await saveAddonRecord('repair_jobs', { ...job, invoiceNumber: invNum, status: 'مكتمل' });
    showToast(t('تم إصدار فاتورة الصيانة وربطها بالطلب بنجاح', 'Repair invoice created'));
  };

  return (
    <div className="space-y-4">
      {/* Top Horizontal Cash Cloud Repair Nav */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-2.5 shadow-xs no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-blue-600" />
            {t('إدارة قسم الصيانة والخدمات (Repair)', 'Repair & Maintenance Center')}
          </h1>
          <button onClick={() => setTab('create')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
            <Plus className="w-4 h-4" />{t('إضافة طلب صيانة', 'Add Job Sheet')}
          </button>
        </div>
        <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2">
          {[
            { id: 'dashboard', label: 'إدارة قسم الصيانة', icon: Wrench },
            { id: 'job-sheets', label: 'طلبات الصيانة', icon: ClipboardList },
            { id: 'create', label: 'إضافة طلب صيانة', icon: Plus },
            { id: 'invoices', label: 'قائمة الفواتير', icon: Receipt },
            { id: 'pos-repair', label: 'إضافة فاتورة (POS)', icon: Plus },
            { id: 'brands', label: 'ماركات الاصناف', icon: Wrench },
            { id: 'settings', label: 'إعدادات', icon: Settings },
          ].map((tb) => (
            <button
              key={tb.id}
              onClick={() =>
                tb.id === 'pos-repair' || tb.id === 'brands' ? onSelectTab?.(tb.id) : setTab(tb.id)
              }
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === tb.id ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <tb.icon className="w-3.5 h-3.5" />{tb.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80"><div className="text-xs font-bold text-slate-500">إجمالي طلبات الصيانة</div><div className="text-2xl font-black text-blue-700 mt-1">{jobSheets.length}</div></div>
            <div className="bg-white rounded-2xl p-4 border border-amber-200"><div className="text-xs font-bold text-amber-700">طلبات معلقة / قيد الصيانة</div><div className="text-2xl font-black text-amber-700 mt-1">{pendingJobs.length}</div></div>
            <div className="bg-white rounded-2xl p-4 border border-emerald-200"><div className="text-xs font-bold text-emerald-700">طلبات مكتملة</div><div className="text-2xl font-black text-emerald-700 mt-1">{completedJobs.length}</div></div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80"><div className="text-xs font-bold text-slate-500">إجمالي التكلفة المقدرة</div><div className="text-xl font-black text-slate-900 mt-1">{formatMoney(jobSheets.reduce((s, j) => s + Number(j.estimatedCost || 0), 0))}</div></div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
            <h2 className="font-black text-sm text-slate-900">طلبات الصيانة حسب الحالة</h2>
            <div className="grid sm:grid-cols-5 gap-2.5 text-xs">
              {REPAIR_STATUSES.map((st) => (
                <div key={st} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <div className="font-bold text-slate-600">{st}</div>
                  <div className="text-xl font-black text-blue-700 mt-1">{jobSheets.filter((j) => j.status === st).length}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. JOB SHEETS LIST (Pending / Completed Tabs + 15 Cols) */}
      {(tab === 'job-sheets' || tab === 'invoices') && (() => {
        const list = tab === 'invoices' ? jobSheets.filter((j) => j.invoiceNumber) : jobFilterTab === 'pending' ? pendingJobs : completedJobs;
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 no-print">
              {tab === 'job-sheets' ? (
                <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200">
                  <button onClick={() => setJobFilterTab('pending')} className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${jobFilterTab === 'pending' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}><Clock className="w-3.5 h-3.5 inline me-1" />معلقة ({pendingJobs.length})</button>
                  <button onClick={() => setJobFilterTab('completed')} className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${jobFilterTab === 'completed' ? 'gradient-brand-rtl text-white' : 'text-slate-600'}`}><CheckCircle2 className="w-3.5 h-3.5 inline me-1" />مكتمل ({completedJobs.length})</button>
                </div>
              ) : <div className="font-black text-sm text-slate-800">فواتير الصيانة الصادرة</div>}
              <div className="flex items-center gap-2">
                <ExcelToolbar fileName="طلبات-الصيانة" sheetName="طلبات الصيانة" headers={['رقم الطلب', 'نوع الخدمة', 'تاريخ الاستحقاق', 'العميل', 'الفرع', 'الماركة', 'الجهاز', 'الموديل', 'رقم سري', 'الحالة', 'التكلفة']} rows={list.map((j) => [j.jobNumber, j.serviceType, j.dueDate, j.customerName, j.branch, j.brand, j.device, j.model, j.serialNumber, j.status, j.estimatedCost])} />
                <button onClick={() => window.print()} className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"><Printer className="w-3.5 h-3.5 inline me-1" />طباعة</button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-3 text-center no-print">خيار</th>
                    <th className="px-3 py-3 text-center">نوع الخدمة</th>
                    <th className="px-3 py-3 text-center">تاريخ الاستحقاق</th>
                    <th className="px-3 py-3 text-start">رقم طلب الصيانة</th>
                    <th className="px-3 py-3 text-start">الفاتورة رقم.</th>
                    <th className="px-3 py-3 text-center">الحالة</th>
                    <th className="px-3 py-3 text-start">العميل</th>
                    <th className="px-3 py-3 text-start">الفرع</th>
                    <th className="px-3 py-3 text-start">الماركة / الجهاز / الموديل</th>
                    <th className="px-3 py-3 text-start">رقم سري</th>
                    <th className="px-3 py-3 text-end">التكلفة المقدرة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {list.length === 0 ? (
                    <tr><td colSpan={11} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد طلبات صيانة في هذا القسم</td></tr>
                  ) : (
                    list.map((j) => (
                      <tr key={j.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 text-center no-print">
                          <div className="inline-flex gap-1">
                            {!j.invoiceNumber && (
                              <button type="button" onClick={() => handleConvertJobToInvoice(j)} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"><ArrowRightLeft className="w-3 h-3" />فاتورة</button>
                            )}
                            <button type="button" onClick={() => printJobSheetOrLabel(j, 'pdf')} title="طباعة PDF طلب الصيانة" className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"><Printer className="w-3 h-3" />PDF</button>
                            <button type="button" onClick={() => printJobSheetOrLabel(j, 'label')} title="طباعة ملصق الصيانة" className="px-2 py-1 rounded-lg bg-purple-50 text-purple-700 text-[11px] font-bold cursor-pointer">ملصق</button>
                            <button type="button" onClick={() => removeAddonRecord('repair_jobs', j.id)} className="p-1 rounded bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold">{j.serviceType}</td>
                        <td className="px-3 py-2.5 text-center font-mono">{j.dueDate}</td>
                        <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{j.jobNumber}</td>
                        <td className="px-3 py-2.5 font-mono text-emerald-700">{j.invoiceNumber || '—'}</td>
                        <td className="px-3 py-2.5 text-center">
                          <select value={j.status} onChange={async (e) => { await saveAddonRecord('repair_jobs', { ...j, status: e.target.value }); showToast('تم تحديث حالة الطلب'); }} className="px-2 py-0.5 rounded-lg border border-slate-200 text-[11px] font-bold bg-blue-50 text-blue-800">
                            {REPAIR_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-2.5 font-extrabold">{j.customerName}</td>
                        <td className="px-3 py-2.5">{j.branch}</td>
                        <td className="px-3 py-2.5">{j.brand} {j.device} {j.model}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-600">{j.serialNumber}</td>
                        <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(j.estimatedCost)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* 3. ADD JOB SHEET (/repair/job-sheet/create) */}
      {tab === 'create' && (
        <form onSubmit={handleSaveJob} className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-xs max-w-4xl text-xs">
          <div className="font-black text-base text-slate-900 border-b border-slate-100 pb-2">إضافة طلب صيانة جديد</div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">عنوان المشروع / الفرع:*</label>
              <select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold">
                {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">العميل:*</label>
              <input required list="rep-custs" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="اسم العميل..." className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
              <datalist id="rep-custs">{customers.map((c) => <option key={c.id} value={c.name} />)}</datalist>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">نوع الخدمة:*</label>
              <div className="flex gap-3 pt-2 font-bold">
                {['صيانة', 'تحديث', 'تبديل'].map((st) => (
                  <label key={st} className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="radio" name="serviceType" checked={form.serviceType === st} onChange={() => setForm({ ...form, serviceType: st })} className="accent-blue-600" />
                    {st}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">الماركة:</label>
              <input list="rep-brands" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Apple / Samsung / HP..." className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
              <datalist id="rep-brands">{savedBrands.map((b) => <option key={b.id} value={b.name} />)}</datalist>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">الجهاز:</label>
              <input list="rep-devices" value={form.device} onChange={(e) => setForm({ ...form, device: e.target.value })} placeholder="موبايل / لابتوب / طابعة..." className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
              <datalist id="rep-devices">{savedDevices.map((d) => <option key={d.id} value={d.name} />)}</datalist>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">موديل الجهاز:</label>
              <input list="rep-models" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="iPhone 15 / ThinkPad..." className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
              <datalist id="rep-models">{savedModels.map((m) => <option key={m.id} value={m.name} />)}</datalist>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">رقم سري / السيريال نمبر:*</label>
              <input required value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">كلمة سر الجهاز:</label>
              <input value={form.password || ''} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="اختياري..." className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">الحالة:*</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold">
                {REPAIR_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">تاريخ الاستحقاق / التسليم:</label>
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">التكلفة المقدرة:</label>
              <input type="number" step="0.01" value={form.estimatedCost} onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">تكوين المنتج:</label>
              <input value={form.productConfig || ''} onChange={(e) => setForm({ ...form, productConfig: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
              <div className="flex flex-wrap gap-1 mt-1">
                {splitChips(generalCfg.productConfiguration).map((ch) => (
                  <button key={ch} type="button" onClick={() => setForm((p) => ({ ...p, productConfig: p.productConfig ? `${p.productConfig}, ${ch}` : ch }))} className="px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 text-[10px] font-bold cursor-pointer">+ {ch}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">حالة المنتج عند الاستلام:</label>
              <input value={form.deviceCondition || ''} onChange={(e) => setForm({ ...form, deviceCondition: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
              <div className="flex flex-wrap gap-1 mt-1">
                {splitChips(generalCfg.productCondition).map((ch) => (
                  <button key={ch} type="button" onClick={() => setForm((p) => ({ ...p, deviceCondition: p.deviceCondition ? `${p.deviceCondition}, ${ch}` : ch }))} className="px-2 py-0.5 rounded bg-slate-100 hover:bg-emerald-50 text-[10px] font-bold cursor-pointer">+ {ch}</button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">المشكلة التي أبلغ عنها العميل:</label>
              <input value={form.problemReported} onChange={(e) => setForm({ ...form, problemReported: e.target.value })} placeholder="وصف العطل وحالة الاستلام..." className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
              <div className="flex flex-wrap gap-1 mt-1">
                {splitChips(generalCfg.problemReportedByCustomer).map((ch) => (
                  <button key={ch} type="button" onClick={() => setForm((p) => ({ ...p, problemReported: p.problemReported ? `${p.problemReported}, ${ch}` : ch }))} className="px-2 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold cursor-pointer">+ {ch}</button>
                ))}
              </div>
            </div>
            {[1, 2, 3, 4, 5].map((num) => {
              const lbl = generalCfg[`jobSheetCustomField${num}`];
              if (!lbl) return null;
              return (
                <div key={num}>
                  <label className="block font-bold text-slate-700 mb-1">{lbl}:</label>
                  <input
                    value={form.customFields?.[`f${num}`] || ''}
                    onChange={(e) => setForm((p) => ({ ...p, customFields: { ...(p.customFields || {}), [`f${num}`]: e.target.value } }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              );
            })}
          </div>
          {splitChips(generalCfg.defaultRepairChecklist, '|').length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="font-bold text-slate-700">قائمة فحص الإصلاح الافتراضية:</div>
              <div className="flex flex-wrap gap-4">
                {splitChips(generalCfg.defaultRepairChecklist, '|').map((chk) => (
                  <label key={chk} className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.checklistDone?.[chk])}
                      onChange={(e) => setForm((p) => ({ ...p, checklistDone: { ...(p.checklistDone || {}), [chk]: e.target.checked } }))}
                      className="w-4 h-4 accent-blue-600"
                    />
                    {chk}
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setTab('job-sheets')} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إلغاء</button>
            <button type="submit" className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ طلب الصيانة</button>
          </div>
        </form>
      )}

      {tab === 'settings' && <RepairSettingsPanel />}
    </div>
  );
}
