import React, { useState, useMemo, useEffect } from 'react';
import {
  CheckCircle2,
  Monitor,
  Zap,
  Settings,
  ClipboardList,
  Plus,
  Edit3,
  Trash2,
  X,
  Info,
  Printer,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from './ExcelToolbar';

export const DEFAULT_REPAIR_STATUSES = [
  { id: 'rst-1', name: 'قيد الفحص', color: '#3b82f6', sortOrder: 1, isCompletedStatus: false, smsTemplate: '', emailSubject: '', emailBody: '' },
  { id: 'rst-2', name: 'جاري الصيانة', color: '#f59e0b', sortOrder: 2, isCompletedStatus: false, smsTemplate: '', emailSubject: '', emailBody: '' },
  { id: 'rst-3', name: 'بانتظار قطع غيار', color: '#8b5cf6', sortOrder: 3, isCompletedStatus: false, smsTemplate: '', emailSubject: '', emailBody: '' },
  { id: 'rst-4', name: 'جاهز للتسليم', color: '#06b6d4', sortOrder: 4, isCompletedStatus: false, smsTemplate: '', emailSubject: '', emailBody: '' },
  { id: 'rst-5', name: 'مكتمل', color: '#10b981', sortOrder: 5, isCompletedStatus: true, smsTemplate: '', emailSubject: '', emailBody: '' },
];

export const DEFAULT_REPAIR_GENERAL_CFG = {
  id: 'default',
  defaultStatus: 'قيد الفحص',
  jobSheetPrefix: 'JOB-',
  defaultRepairChecklist: 'فحص الشاشة | فحص البطارية | فحص الشحن | فحص الصوت والمايك',
  productConfiguration: 'شاحن أصلي, بطارية, كفر حماية, سيم كارد',
  problemReportedByCustomer: 'لا يشحن, شاشة مكسورة, لا يعمل, بطء النظام, عطل صوت',
  productCondition: 'سليم ظاهرياً, خدوش خفيفة, كسر بالشاشة, مفكوك مسبقاً',
  repairTcCondition:
    'يلتزم المركز بالصيانة المتفق عليها في الفاتورة، ولا يتحمل مسؤولية البيانات الشخصية غير المنسوخة احتياطياً. يسري الضمان على القطعة المستبدلة فقط لمدة 14 يوماً بشرط عدم تعرض الجهاز للسوائل أو الكسر.',
  jobSheetCustomField1: '',
  jobSheetCustomField2: '',
  jobSheetCustomField3: '',
  jobSheetCustomField4: '',
  jobSheetCustomField5: '',
};

export const DEFAULT_JOBSHEET_PDF_CFG = {
  id: 'default',
  showCustomer: true,
  customerLabel: 'العميل:',
  showClientId: true,
  clientIdLabel: 'معرف العميل:',
  clientTaxLabel: 'الرقم الضريبي للعميل:',
  contactCustomFields: [false, false, false, false],
  showCutoutSection: true,
  labelWidth: '75',
  labelHeight: '50',
  showCustomerNameInLabel: true,
  showCustomerAddressInLabel: false,
  showCustomerPhoneInLabel: true,
  showCustomerAltPhoneInLabel: false,
  showCustomerEmailInLabel: false,
  showSalesPersonInLabel: false,
  showBarcodeInLabel: true,
  showStatusInLabel: true,
  showDueDateInLabel: true,
  showTechnicianInLabel: true,
  showProblemInLabel: true,
  showJobSheetNumber: true,
  showSrNoInLabel: true,
  showBrandInLabel: true,
  showLocationInLabel: true,
  showPasswordInLabel: false,
};

const TEMPLATE_TAGS = [
  '{customer_name}',
  '{job_sheet_no}',
  '{status}',
  '{serial_number}',
  '{delivery_date}',
  '{service_staff}',
  '{brand}',
  '{device}',
  '{device_model}',
  '{business_name}',
];

export function RepairSettingsPanel() {
  const { addonData, saveAddonRecord, removeAddonRecord, showToast, t } = useApp();

  const [subTab, setSubTab] = useState('status'); // 'status' | 'device' | 'models' | 'settings' | 'jobsheet'

  // Persisted collections
  const repairStatuses = useMemo(() => {
    const saved = addonData.repair_statuses || [];
    const list = saved.length > 0 ? saved : DEFAULT_REPAIR_STATUSES;
    return [...list].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
  }, [addonData.repair_statuses]);

  const repairDevices = addonData.repair_devices || [];
  const repairModels = addonData.repair_device_models || [];
  const brandsList = addonData.brands || [];

  // Saved configs
  const savedGeneralCfg = (addonData.repair_config || [])[0] || DEFAULT_REPAIR_GENERAL_CFG;
  const savedPdfCfg = (addonData.repair_jobsheet_pdf_config || [])[0] || DEFAULT_JOBSHEET_PDF_CFG;

  const [generalCfg, setGeneralCfg] = useState(() => ({ ...DEFAULT_REPAIR_GENERAL_CFG, ...savedGeneralCfg }));
  const [pdfCfg, setPdfCfg] = useState(() => ({ ...DEFAULT_JOBSHEET_PDF_CFG, ...savedPdfCfg }));

  useEffect(() => {
    setGeneralCfg({ ...DEFAULT_REPAIR_GENERAL_CFG, ...savedGeneralCfg });
  }, [addonData.repair_config]);

  useEffect(() => {
    setPdfCfg({ ...DEFAULT_JOBSHEET_PDF_CFG, ...savedPdfCfg });
  }, [addonData.repair_jobsheet_pdf_config]);

  // Modal states
  const [statusModal, setStatusModal] = useState(null);
  const [deviceModal, setDeviceModal] = useState(null);
  const [modelModal, setModelModal] = useState(null);

  // Filters for models tab
  const [modelBrandFilter, setModelBrandFilter] = useState('all');
  const [modelDeviceFilter, setModelDeviceFilter] = useState('all');

  const ensureSeedStatuses = async () => {
    if ((addonData.repair_statuses || []).length === 0) {
      for (const s of DEFAULT_REPAIR_STATUSES) {
        await saveAddonRecord('repair_statuses', s);
      }
    }
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!statusModal?.name?.trim()) return;
    await ensureSeedStatuses();
    await saveAddonRecord('repair_statuses', {
      ...statusModal,
      id: statusModal.id || `rst-${Date.now()}`,
      name: statusModal.name.trim(),
      sortOrder: Number(statusModal.sortOrder || 0),
    });
    setStatusModal(null);
    showToast(t('تم حفظ حالة الصيانة بنجاح', 'Repair status saved'));
  };

  const handleSaveDevice = async (e) => {
    e.preventDefault();
    if (!deviceModal?.name?.trim()) return;
    await saveAddonRecord('repair_devices', {
      ...deviceModal,
      id: deviceModal.id || `rdev-${Date.now()}`,
      name: deviceModal.name.trim(),
    });
    setDeviceModal(null);
    showToast(t('تم حفظ الجهاز بنجاح', 'Device saved'));
  };

  const handleSaveModel = async (e) => {
    e.preventDefault();
    if (!modelModal?.name?.trim()) return;
    await saveAddonRecord('repair_device_models', {
      ...modelModal,
      id: modelModal.id || `rmod-${Date.now()}`,
      name: modelModal.name.trim(),
    });
    setModelModal(null);
    showToast(t('تم حفظ موديل الجهاز بنجاح', 'Device model saved'));
  };

  const filteredModels = repairModels.filter((m) => {
    if (modelBrandFilter !== 'all' && m.brand !== modelBrandFilter) return false;
    if (modelDeviceFilter !== 'all' && m.device !== modelDeviceFilter) return false;
    return true;
  });

  const SUB_TABS = [
    { id: 'status', label: t('الحالة', 'Statuses'), icon: CheckCircle2 },
    { id: 'device', label: t('الأجهزة', 'Devices'), icon: Monitor },
    { id: 'models', label: t('موديل الأجهزة', 'Device Models'), icon: Zap },
    { id: 'settings', label: t('اعدادات الصيانة والاصلاح', 'Repair Settings'), icon: Settings },
    { id: 'jobsheet', label: t('إعدادات PDF لطلب الصيانة وملصق', 'Job Sheet PDF & Label'), icon: ClipboardList },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden text-xs">
      {/* Cash Cloud 5 Sub-Tabs Header Bar */}
      <div className="flex flex-wrap border-b border-slate-200 bg-slate-50/70 px-3 pt-2.5 gap-1 no-print">
        {SUB_TABS.map((tb) => {
          const active = subTab === tb.id;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => setSubTab(tb.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-t-xl font-extrabold border-b-2 transition cursor-pointer ${
                active
                  ? 'bg-white text-blue-700 border-blue-600 shadow-2xs'
                  : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <tb.icon className={`w-3.5 h-3.5 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
              <span>{tb.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-5">
        {/* =============================================================== */}
        {/* TAB 1: الحالة (Repair Statuses)                                 */}
        {/* =============================================================== */}
        {subTab === 'status' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black text-slate-900">{t('حالات طلبات الصيانة', 'Repair Statuses')}</h2>
                <span title="حالة جميع طلبات الصيانة" className="text-blue-500 cursor-help">
                  <Info className="w-4 h-4" />
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 no-print">
                <ExcelToolbar
                  compact
                  fileName="حالات-الصيانة"
                  sheetName="الحالات"
                  headers={['اسم الحالة', 'اللون', 'امر ترتيب', 'مكتمل']}
                  rows={repairStatuses.map((s) => [s.name, s.color, s.sortOrder, s.isCompletedStatus ? 'نعم' : 'لا'])}
                />
                <button
                  type="button"
                  onClick={() =>
                    setStatusModal({
                      name: '',
                      color: '#3b82f6',
                      sortOrder: repairStatuses.length + 1,
                      isCompletedStatus: false,
                      smsTemplate: '',
                      emailSubject: '',
                      emailBody: '',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('إضافة', 'Add')}
                </button>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('اسم الحالة', 'Status Name')}</th>
                    <th className="px-4 py-3 text-center">{t('اللون', 'Color')}</th>
                    <th className="px-4 py-3 text-center">{t('امر ترتيب', 'Sort Order')}</th>
                    <th className="px-4 py-3 text-center">{t('علامة مكتمل', 'Completed')}</th>
                    <th className="px-4 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {repairStatuses.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-extrabold text-slate-900 flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full inline-block shrink-0" style={{ backgroundColor: st.color || '#3b82f6' }} />
                        <span>{st.name}</span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono text-slate-600" dir="ltr">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-slate-200 bg-slate-50">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: st.color || '#3b82f6' }} />
                          {st.color || '#3b82f6'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold">{st.sortOrder}</td>
                      <td className="px-4 py-2.5 text-center">
                        {st.isCompletedStatus ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-black">✓ مكتمل</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center no-print">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setStatusModal({ ...st })}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />{t('تعديل', 'Edit')}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await ensureSeedStatuses();
                              await removeAddonRecord('repair_statuses', st.id);
                            }}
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
        )}

        {/* =============================================================== */}
        {/* TAB 2: الأجهزة (Devices)                                        */}
        {/* =============================================================== */}
        {subTab === 'device' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black text-slate-900">{t('الأجهزة', 'Devices')}</h2>
                <span
                  title="الأجهزة الإلكترونية مثل: كمبيوتر محمول، كمبيوتر مكتبي، هاتف محمول"
                  className="text-blue-500 cursor-help"
                >
                  <Info className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-center gap-2 no-print">
                <ExcelToolbar
                  compact
                  fileName="أجهزة-الصيانة"
                  sheetName="الأجهزة"
                  headers={['الجهاز', 'الوصف']}
                  rows={repairDevices.map((d) => [d.name, d.description || ''])}
                />
                <button
                  type="button"
                  onClick={() => setDeviceModal({ name: '', description: '' })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('إضافة', 'Add')}
                </button>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('الجهاز', 'Device')}</th>
                    <th className="px-4 py-3 text-start">{t('الوصف', 'Description')}</th>
                    <th className="px-4 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {repairDevices.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-slate-400 font-bold">
                        {t('لا توجد أجهزة مسجلة — اضغط «+ إضافة» لإضافة جهاز (مثل: هاتف محمول، لابتوب، طابعة)', 'No devices yet — click Add')}
                      </td>
                    </tr>
                  ) : (
                    repairDevices.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-extrabold text-slate-900">{d.name}</td>
                        <td className="px-4 py-2.5 text-slate-600">{d.description || '—'}</td>
                        <td className="px-4 py-2.5 text-center no-print">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDeviceModal({ ...d })}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />{t('تعديل', 'Edit')}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeAddonRecord('repair_devices', d.id)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: موديل الأجهزة (Device Models)                            */}
        {/* =============================================================== */}
        {subTab === 'models' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-black text-slate-900">{t('موديل الأجهزة', 'Device Models')}</h2>
                  <span title="هنا يمكن إضافة طُرز الجهاز مع قائمة التحقق الخاصة بالإصلاح" className="text-blue-500 cursor-help">
                    <Info className="w-4 h-4" />
                  </span>
                </div>
                <select
                  value={modelBrandFilter}
                  onChange={(e) => setModelBrandFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 font-bold text-xs bg-white"
                >
                  <option value="all">{t('الماركة: الكل', 'Brand: All')}</option>
                  {brandsList.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
                </select>
                <select
                  value={modelDeviceFilter}
                  onChange={(e) => setModelDeviceFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 font-bold text-xs bg-white"
                >
                  <option value="all">{t('الجهاز: الكل', 'Device: All')}</option>
                  {repairDevices.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setModelModal({ name: '', brand: '', device: '', repairChecklist: '' })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer shadow-xs no-print"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('إضافة', 'Add')}
              </button>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                    <th className="px-4 py-3 text-start">{t('اسم الموديل', 'Model Name')}</th>
                    <th className="px-4 py-3 text-start">{t('مرجعية الاصلاح', 'Repair Checklist')}</th>
                    <th className="px-4 py-3 text-start">{t('الجهاز', 'Device')}</th>
                    <th className="px-4 py-3 text-start">{t('الماركة', 'Brand')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredModels.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-bold">
                        {t('لا توجد موديلات أجهزة مضافة — اضغط «+ إضافة» لإضافة موديل', 'No device models yet')}
                      </td>
                    </tr>
                  ) : (
                    filteredModels.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 text-center no-print">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setModelModal({ ...m })}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />{t('تعديل', 'Edit')}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeAddonRecord('repair_device_models', m.id)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-extrabold text-slate-900">{m.name}</td>
                        <td className="px-4 py-2.5 text-slate-600">{m.repairChecklist || '—'}</td>
                        <td className="px-4 py-2.5 text-slate-700 font-bold">{m.device || '—'}</td>
                        <td className="px-4 py-2.5 text-blue-700 font-bold">{m.brand || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 4: اعدادات الصيانة والاصلاح (General Repair Settings)      */}
        {/* =============================================================== */}
        {subTab === 'settings' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveAddonRecord('repair_config', { ...generalCfg, id: 'default' });
              showToast(t('تم تحديث إعدادات الصيانة والإصلاح بنجاح!', 'Repair settings updated!'));
            }}
            className="space-y-5"
          >
            {/* Row 1 (3 columns) */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="flex items-center gap-1 font-bold text-slate-700 mb-1.5">
                  <span>{t('حالة طلب الصيانة الافتراضية:', 'Default Job Sheet Status:')}</span>
                  <Info className="w-3.5 h-3.5 text-blue-500" title="الحالة الافتراضية عند إضافة طلب صيانة جديد" />
                </label>
                <select
                  value={generalCfg.defaultStatus || ''}
                  onChange={(e) => setGeneralCfg((p) => ({ ...p, defaultStatus: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold bg-white"
                >
                  <option value="">{t('يرجى الاختيار', 'Please select')}</option>
                  {repairStatuses.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  {t('بادئة رقم طلب الصيانة:', 'Job Sheet Number Prefix:')}
                </label>
                <input
                  value={generalCfg.jobSheetPrefix || ''}
                  onChange={(e) => setGeneralCfg((p) => ({ ...p, jobSheetPrefix: e.target.value }))}
                  placeholder={t('بادئة رقم طلب الصيانة (مثال: JOB-)', 'Job Sheet Prefix')}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 font-bold text-slate-700 mb-1.5">
                  <span>{t('قائمة فحص الإصلاح الافتراضية:', 'Default Repair Checklist:')}</span>
                  <Info className="w-3.5 h-3.5 text-blue-500" title="إضافة قائمة تحقق متعددة منفصلة بعلامة (|) مثال: العنصر 1 | العنصر 2" />
                </label>
                <textarea
                  rows={3}
                  value={generalCfg.defaultRepairChecklist || ''}
                  onChange={(e) => setGeneralCfg((p) => ({ ...p, defaultRepairChecklist: e.target.value }))}
                  placeholder="مثال: فحص الشاشة | فحص البطارية | فحص الشحن"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Row 2 (3 columns) */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="flex items-center gap-1 font-bold text-slate-700 mb-1.5">
                  <span>{t('تكوين المنتج:', 'Product Configuration:')}</span>
                  <Info className="w-3.5 h-3.5 text-blue-500" title="فصل تكوينات المنتج بفاصلة (,) مثال: شاحن, بطارية" />
                </label>
                <textarea
                  rows={4}
                  value={generalCfg.productConfiguration || ''}
                  onChange={(e) => setGeneralCfg((p) => ({ ...p, productConfiguration: e.target.value }))}
                  placeholder="مثال: شاحن, بطارية, كفر"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 font-bold text-slate-700 mb-1.5">
                  <span>{t('المشكلة التي أبلغ عنها العميل:', 'Problem Reported By Customer:')}</span>
                  <Info className="w-3.5 h-3.5 text-blue-500" title="المشكلات الشائعة مفصولة بفاصلة (,)" />
                </label>
                <textarea
                  rows={4}
                  value={generalCfg.problemReportedByCustomer || ''}
                  onChange={(e) => setGeneralCfg((p) => ({ ...p, problemReportedByCustomer: e.target.value }))}
                  placeholder="مثال: لا يشحن, شاشة مكسورة, لا يعمل"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 font-bold text-slate-700 mb-1.5">
                  <span>{t('حالة المنتج:', 'Product Condition:')}</span>
                  <Info className="w-3.5 h-3.5 text-blue-500" title="حالات استلام الجهاز مفصولة بفاصلة (,)" />
                </label>
                <textarea
                  rows={4}
                  value={generalCfg.productCondition || ''}
                  onChange={(e) => setGeneralCfg((p) => ({ ...p, productCondition: e.target.value }))}
                  placeholder="مثال: سليم, خدوش خفيفة, كسر"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Row 3 (Full width Terms & Conditions Editor) */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                {t('شروط وأحكام الإصلاح:', 'Repair Terms & Conditions:')}
              </label>
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600">
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200">Paragraph</span>
                  <button
                    type="button"
                    onClick={() => setGeneralCfg((p) => ({ ...p, repairTcCondition: `${p.repairTcCondition || ''}\n• شرط جديد: ` }))}
                    className="px-2 py-0.5 rounded bg-white border border-slate-200 hover:bg-blue-50 cursor-pointer"
                  >
                    + إدراج بند جديد
                  </button>
                  <button
                    type="button"
                    onClick={() => setGeneralCfg((p) => ({ ...p, repairTcCondition: `${p.repairTcCondition || ''}\n✓ الضمان: يسري الضمان على القطعة المستبدلة فقط.` }))}
                    className="px-2 py-0.5 rounded bg-white border border-slate-200 hover:bg-blue-50 cursor-pointer"
                  >
                    + بند الضمان
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={generalCfg.repairTcCondition || ''}
                  onChange={(e) => setGeneralCfg((p) => ({ ...p, repairTcCondition: e.target.value }))}
                  className="w-full p-3.5 text-xs outline-none leading-relaxed"
                />
              </div>
            </div>

            {/* Row 4: 5 Custom Job Sheet Fields */}
            <div className="pt-4 border-t border-slate-200 grid sm:grid-cols-4 gap-4">
              {[1, 2, 3, 4, 5].map((num) => (
                <div key={num}>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t(`تسمية الحقل المخصص لطلب الصيانة ${num}:`, `Job Sheet Custom Field ${num}:`)}
                  </label>
                  <input
                    value={generalCfg[`jobSheetCustomField${num}`] || ''}
                    onChange={(e) =>
                      setGeneralCfg((p) => ({ ...p, [`jobSheetCustomField${num}`]: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-7 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs shadow-sm cursor-pointer"
              >
                update
              </button>
            </div>
          </form>
        )}

        {/* =============================================================== */}
        {/* TAB 5: إعدادات PDF لطلب الصيانة وملصق (Job Sheet PDF & Label)  */}
        {/* =============================================================== */}
        {subTab === 'jobsheet' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveAddonRecord('repair_jobsheet_pdf_config', { ...pdfCfg, id: 'default' });
              showToast(t('تم حفظ إعدادات PDF وملصق الصيانة بنجاح!', 'Job sheet PDF & label settings saved!'));
            }}
            className="space-y-6"
          >
            {/* Section 1: PDF لطلب الصيانة */}
            <div className="space-y-3">
              <h3 className="font-black text-sm text-slate-900">{t('PDF لطلب الصيانة:', 'Job Sheet PDF:')}</h3>
              <h4 className="font-extrabold text-slate-600">{t('الحقول الخاصة بتفاصيل العميل:', 'Customer Details Fields:')}</h4>
              <div className="grid sm:grid-cols-3 gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80">
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(pdfCfg.showCustomer)}
                      onChange={(e) => setPdfCfg((p) => ({ ...p, showCustomer: e.target.checked }))}
                      className="w-4 h-4 accent-blue-600"
                    />
                    {t('عرض معلومات الزبون', 'Show Customer Information')}
                  </label>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">{t('تسمية الزبون:', 'Customer Label:')}</label>
                    <input
                      value={pdfCfg.customerLabel || ''}
                      onChange={(e) => setPdfCfg((p) => ({ ...p, customerLabel: e.target.value }))}
                      placeholder={t('تسمية الزبون', 'Customer Label')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(pdfCfg.showClientId)}
                      onChange={(e) => setPdfCfg((p) => ({ ...p, showClientId: e.target.checked }))}
                      className="w-4 h-4 accent-blue-600"
                    />
                    {t('عرض معرف العميل', 'Show Client ID')}
                  </label>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">{t('علامة تعريف العميل:', 'Client ID Label:')}</label>
                    <input
                      value={pdfCfg.clientIdLabel || ''}
                      onChange={(e) => setPdfCfg((p) => ({ ...p, clientIdLabel: e.target.value }))}
                      placeholder={t('علامة تعريف العميل', 'Client ID Label')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block font-bold text-slate-600 mb-1">{t('علامة الرقم الضريبي للعميل:', 'Client Tax Number Label:')}</label>
                  <input
                    value={pdfCfg.clientTaxLabel || ''}
                    onChange={(e) => setPdfCfg((p) => ({ ...p, clientTaxLabel: e.target.value }))}
                    placeholder={t('علامة الرقم الضريبي للعميل', 'Client Tax Label')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                  <label className="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(pdfCfg.showCutoutSection)}
                      onChange={(e) => setPdfCfg((p) => ({ ...p, showCutoutSection: e.target.checked }))}
                      className="w-4 h-4 accent-blue-600"
                    />
                    <span>{t('عرض القصّة', 'Show Cut-out Section')}</span>
                    <Info className="w-3.5 h-3.5 text-blue-500" title="إذا تم تمكينه، سيظهر قسم مقطوع في ملف PDF لطلب الصيانة." />
                  </label>
                </div>

                <div className="sm:col-span-3 flex flex-wrap gap-5 pt-2 border-t border-slate-200/80">
                  {[1, 2, 3, 4].map((num, idx) => (
                    <label key={num} className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(pdfCfg.contactCustomFields?.[idx])}
                        onChange={(e) => {
                          const next = [...(pdfCfg.contactCustomFields || [false, false, false, false])];
                          next[idx] = e.target.checked;
                          setPdfCfg((p) => ({ ...p, contactCustomFields: next }));
                        }}
                        className="w-4 h-4 accent-blue-600"
                      />
                      {t(`حقل مخصص ${num}`, `Custom Field ${num}`)}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Section 2: ملصق طلب الصيانة */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <h3 className="font-black text-sm text-slate-900">{t('ملصق طلب الصيانة:', 'Job Sheet Label:')}</h3>
              <div className="grid sm:grid-cols-2 max-w-lg gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t('عرض الملصق(MM):', 'Label Width (MM):')}</label>
                  <input
                    value={pdfCfg.labelWidth || '75'}
                    onChange={(e) => setPdfCfg((p) => ({ ...p, labelWidth: e.target.value }))}
                    placeholder={t('عرض الملصق', 'Label Width')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t('ارتفاع الملصق(MM):', 'Label Height (MM):')}</label>
                  <input
                    value={pdfCfg.labelHeight || '50'}
                    onChange={(e) => setPdfCfg((p) => ({ ...p, labelHeight: e.target.value }))}
                    placeholder={t('ارتفاع الملصق', 'Label Height')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>
              </div>

              {/* 4 Checkbox Columns */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80">
                {/* Col 1: معلومات العميل */}
                <div className="space-y-2">
                  <h4 className="font-black text-slate-800 border-b border-slate-200 pb-1">{t('معلومات العميل:', 'Customer Info:')}</h4>
                  {[
                    { key: 'showCustomerNameInLabel', label: 'اسم العميل' },
                    { key: 'showCustomerAddressInLabel', label: 'عنوان العميل' },
                    { key: 'showCustomerPhoneInLabel', label: 'هاتف العميل' },
                    { key: 'showCustomerAltPhoneInLabel', label: 'الهاتف البديل' },
                    { key: 'showCustomerEmailInLabel', label: 'البريد الإلكتروني للعميل' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(pdfCfg[item.key])}
                        onChange={(e) => setPdfCfg((p) => ({ ...p, [item.key]: e.target.checked }))}
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                {/* Col 2: تفاصيل الملصق */}
                <div className="space-y-2">
                  <h4 className="font-black text-slate-800 border-b border-slate-200 pb-1">{t('تفاصيل الملصق:', 'Label Details:')}</h4>
                  {[
                    { key: 'showSalesPersonInLabel', label: 'مندوب المبيعات' },
                    { key: 'showBarcodeInLabel', label: 'الرمز الشريطي (رقم طلب الصيانة)' },
                    { key: 'showStatusInLabel', label: 'الحالة' },
                    { key: 'showDueDateInLabel', label: 'تاريخ الاستحقاق' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(pdfCfg[item.key])}
                        onChange={(e) => setPdfCfg((p) => ({ ...p, [item.key]: e.target.checked }))}
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                {/* Col 3: معلومات الملصق */}
                <div className="space-y-2">
                  <h4 className="font-black text-slate-800 border-b border-slate-200 pb-1">{t('معلومات الملصق:', 'Label Info:')}</h4>
                  {[
                    { key: 'showTechnicianInLabel', label: 'الفني' },
                    { key: 'showProblemInLabel', label: 'المشكلة' },
                    { key: 'showJobSheetNumber', label: 'رقم طلب الصيانة' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(pdfCfg[item.key])}
                        onChange={(e) => setPdfCfg((p) => ({ ...p, [item.key]: e.target.checked }))}
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                {/* Col 4: معلومات الجهاز */}
                <div className="space-y-2">
                  <h4 className="font-black text-slate-800 border-b border-slate-200 pb-1">{t('معلومات الجهاز:', 'Device Info:')}</h4>
                  {[
                    { key: 'showSrNoInLabel', label: 'رقم IMEI/السيريال' },
                    { key: 'showBrandInLabel', label: 'الماركة التجارية/الموديل' },
                    { key: 'showLocationInLabel', label: 'الفرع' },
                    { key: 'showPasswordInLabel', label: 'كلمة السر' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(pdfCfg[item.key])}
                        onChange={(e) => setPdfCfg((p) => ({ ...p, [item.key]: e.target.checked }))}
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                className="px-7 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs shadow-sm cursor-pointer"
              >
                update
              </button>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                {t(`المقاس الحالي للملصق: ${pdfCfg.labelWidth || 75}mm × ${pdfCfg.labelHeight || 50}mm`, `Label size: ${pdfCfg.labelWidth}x${pdfCfg.labelHeight}mm`)}
              </span>
            </div>
          </form>
        )}
      </div>

      {/* MODAL 1: إضافة / تعديل الحالة */}
      {statusModal && (
        <div className="fixed inset-0 z-[95] bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={handleSaveStatus}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-slate-900">
                {statusModal.id ? t('تعديل الحالة', 'Edit Status') : t('إضافة الحالة', 'Add Status')}
              </h3>
              <button type="button" onClick={() => setStatusModal(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('اسم الحالة:*', 'Status Name:*')}</label>
                <input
                  required
                  value={statusModal.name}
                  onChange={(e) => setStatusModal({ ...statusModal, name: e.target.value })}
                  placeholder={t('اسم الحالة', 'Status Name')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('اللون:', 'Color:')}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={statusModal.color || '#3b82f6'}
                    onChange={(e) => setStatusModal({ ...statusModal, color: e.target.value })}
                    className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer"
                  />
                  <input
                    value={statusModal.color || ''}
                    onChange={(e) => setStatusModal({ ...statusModal, color: e.target.value })}
                    placeholder={t('اللون', '#3b82f6')}
                    dir="ltr"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('امر ترتيب:', 'Sort Order:')}</label>
                <input
                  type="number"
                  value={statusModal.sortOrder ?? 1}
                  onChange={(e) => setStatusModal({ ...statusModal, sortOrder: e.target.value })}
                  placeholder={t('امر ترتيب', 'Sort Order')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 font-extrabold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(statusModal.isCompletedStatus)}
                onChange={(e) => setStatusModal({ ...statusModal, isCompletedStatus: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              {t('وضع علامة على هذه الحالة كمكتملة', 'Mark this status as completed')}
            </label>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('قالب SMS:', 'SMS Template:')}</label>
              <textarea
                rows={3}
                value={statusModal.smsTemplate || ''}
                onChange={(e) => setStatusModal({ ...statusModal, smsTemplate: e.target.value })}
                placeholder={t('قالب SMS', 'SMS Template')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('الموضوع:', 'Email Subject:')}</label>
              <input
                value={statusModal.emailSubject || ''}
                onChange={(e) => setStatusModal({ ...statusModal, emailSubject: e.target.value })}
                placeholder={t('الموضوع', 'Subject')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('الرسالة:', 'Email Body:')}</label>
              <textarea
                rows={4}
                value={statusModal.emailBody || ''}
                onChange={(e) => setStatusModal({ ...statusModal, emailBody: e.target.value })}
                placeholder={t('نص رسالة الإشعار للعميل عند انتقال الطلب لهذه الحالة...', 'Notification email body...')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
              <div className="font-black text-slate-700">{t('العلامات المتاحة (اضغط للإدراج):', 'Available Tags (Click to insert):')}</div>
              <div className="flex flex-wrap gap-1.5" dir="ltr">
                {TEMPLATE_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setStatusModal((p) => ({
                        ...p,
                        smsTemplate: `${p.smsTemplate || ''}${p.smsTemplate ? ' ' : ''}${tag}`,
                      }))
                    }
                    className="px-2 py-0.5 rounded bg-white border border-slate-200 hover:border-blue-400 font-mono text-[11px] text-blue-700 cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setStatusModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">
                {t('إغلاق', 'Close')}
              </button>
              <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                {t('حفظ', 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: إضافة / تعديل الجهاز */}
      {deviceModal && (
        <div className="fixed inset-0 z-[95] bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveDevice} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-black text-sm text-slate-900">
                {deviceModal.id ? t('تعديل جهاز', 'Edit Device') : t('إضافة', 'Add Device')}
              </h3>
              <button type="button" onClick={() => setDeviceModal(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('الجهاز:*', 'Device:*')}</label>
              <input
                required
                value={deviceModal.name}
                onChange={(e) => setDeviceModal({ ...deviceModal, name: e.target.value })}
                placeholder={t('الجهاز (مثال: هاتف محمول / لابتوب)', 'Device Name')}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('الوصف:', 'Description:')}</label>
              <textarea
                rows={3}
                value={deviceModal.description || ''}
                onChange={(e) => setDeviceModal({ ...deviceModal, description: e.target.value })}
                placeholder={t('الوصف', 'Description')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDeviceModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">
                {t('إغلاق', 'Close')}
              </button>
              <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                {t('حفظ', 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: إضافة / تعديل موديل الجهاز */}
      {modelModal && (
        <div className="fixed inset-0 z-[95] bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveModel} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-black text-sm text-slate-900">
                {modelModal.id ? t('تعديل موديل الجهاز', 'Edit Device Model') : t('إضافة موديل الجهاز', 'Add Device Model')}
              </h3>
              <button type="button" onClick={() => setModelModal(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('اسم الموديل:*', 'Model Name:*')}</label>
              <input
                required
                value={modelModal.name}
                onChange={(e) => setModelModal({ ...modelModal, name: e.target.value })}
                placeholder={t('مثال: iPhone 15 Pro / Dell XPS 15', 'Model Name')}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('الماركة:', 'Brand:')}</label>
              <select
                value={modelModal.brand || ''}
                onChange={(e) => setModelModal({ ...modelModal, brand: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
              >
                <option value="">{t('يرجى الاختيار', 'Please select')}</option>
                {brandsList.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{t('الجهاز:', 'Device:')}</label>
              <select
                value={modelModal.device || ''}
                onChange={(e) => setModelModal({ ...modelModal, device: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
              >
                <option value="">{t('يرجى الاختيار', 'Please select')}</option>
                {repairDevices.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1 font-bold text-slate-700 mb-1">
                <span>{t('مرجعية الاصلاح:', 'Repair Checklist:')}</span>
                <Info className="w-3.5 h-3.5 text-blue-500" title="أدخل عناصر فحص الموديل مفصولة بـ |" />
              </label>
              <textarea
                rows={3}
                value={modelModal.repairChecklist || ''}
                onChange={(e) => setModelModal({ ...modelModal, repairChecklist: e.target.value })}
                placeholder="مثال: فحص Face ID | فحص البطارية | فحص الشحن"
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModelModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">
                {t('إغلاق', 'Close')}
              </button>
              <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                {t('حفظ', 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
