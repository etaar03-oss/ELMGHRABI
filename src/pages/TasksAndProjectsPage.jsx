import React, { useState } from 'react';
import {
  CheckSquare,
  FolderArchive,
  StickyNote,
  Bell,
  Settings,
  FolderKanban,
  ListTodo,
  BarChart3,
  Tag,
  Plus,
  Trash2,
  Edit3,
  X,
  LayoutGrid,
  List,
  Printer,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';

export function TasksAndProjectsPage({ mode = 'tasks' }) {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    staffMembers,
    contacts,
    user,
    showToast,
    t,
  } = useApp();

  const todayIso = new Date().toISOString().slice(0, 10);
  const employees = [user?.name || 'المدير العام', ...staffMembers.map((s) => s.name)];
  const customers = contacts.filter((c) => c.type === 'customer' || c.type === 'both');

  // =========================================================================
  // 1. إدارة المهام (TM) — /essentials/todo
  // =========================================================================
  const [tmTab, setTmTab] = useState('todo'); // 'todo' | 'documents' | 'memos' | 'reminders' | 'settings'
  const [tmAssignee, setTmAssignee] = useState('all');
  const [tmPriority, setTmPriority] = useState('all');
  const [tmStatus, setTmStatus] = useState('all');
  const [taskModal, setTaskModal] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    task: '',
    assignedTo: employees[0] || 'المدير العام',
    priority: 'متوسطة',
    status: 'جديد',
    startDate: todayIso,
    endDate: todayIso,
    estHours: '2',
    description: '',
  });
  const [docModal, setDocModal] = useState(null); // 'documents' | 'memos' | 'reminders' | null
  const [docForm, setDocForm] = useState({ title: '', content: '', date: todayIso });

  // =========================================================================
  // 2. إدارة المشاريع (PM) — /project/project
  // =========================================================================
  const [pmTab, setPmTab] = useState('projects'); // 'projects' | 'my_tasks' | 'reports' | 'categories' | 'settings'
  const [pmViewMode, setPmViewMode] = useState('list'); // 'list' | 'kanban'
  const [pmStatusFilter, setPmStatusFilter] = useState('all');
  const [projModal, setProjModal] = useState(false);
  const [editingProjId, setEditingProjId] = useState(null);
  const [projForm, setProjForm] = useState({
    name: '',
    description: '',
    customerName: '',
    status: 'في تقدم',
    lead: employees[0] || 'المدير العام',
    startDate: todayIso,
    endDate: '',
    members: employees[0] || '',
    category: 'تطوير وتشغيل',
  });
  const [catName, setCatName] = useState('');

  if (mode === 'tasks') {
    const tasks = (addonData.tm_tasks || []).filter(
      (tk) =>
        (tmAssignee === 'all' || tk.assignedTo === tmAssignee) &&
        (tmPriority === 'all' || tk.priority === tmPriority) &&
        (tmStatus === 'all' || tk.status === tmStatus)
    );
    const docs = addonData.tm_documents || [];
    const memos = addonData.tm_memos || [];
    const reminders = addonData.tm_reminders || [];

    const tmNav = [
      { id: 'todo', label: 'المهام', icon: CheckSquare },
      { id: 'documents', label: 'الأرشيف', icon: FolderArchive },
      { id: 'memos', label: 'ملاحظات', icon: StickyNote },
      { id: 'reminders', label: 'تذكير', icon: Bell },
      { id: 'settings', label: 'إعدادات', icon: Settings },
    ];

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-2.5 shadow-xs no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-emerald-600" />
              {t('إدارة المهام (TM)', 'Tasks & Essentials (TM)')}
            </h1>
            <div className="flex items-center gap-2">
              {tmTab === 'todo' && (
                <>
                  <ExcelToolbar fileName="المهام" sheetName="المهام" headers={['معرف المهمة', 'مهمة', 'الحالة', 'الأولوية', 'تاريخ البدء', 'تاريخ الانتهاء', 'الساعات المقدرة', 'مخصص لـ']} rows={tasks.map((tk) => [tk.taskId, tk.task, tk.status, tk.priority, tk.startDate, tk.endDate, tk.estHours, tk.assignedTo])} />
                  <button
                    onClick={() => {
                      setEditingTaskId(null);
                      setTaskForm({ task: '', assignedTo: employees[0] || '', priority: 'متوسطة', status: 'جديد', startDate: todayIso, endDate: todayIso, estHours: '2', description: '' });
                      setTaskModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />{t('إضافة مهمة', 'Add Task')}
                  </button>
                </>
              )}
              {['documents', 'memos', 'reminders'].includes(tmTab) && (
                <button onClick={() => { setDocForm({ title: '', content: '', date: todayIso }); setDocModal(tmTab); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                  <Plus className="w-4 h-4" />{t('إضافة جديد', 'Add New')}
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2">
            {tmNav.map((tb) => (
              <button key={tb.id} onClick={() => setTmTab(tb.id)} className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${tmTab === tb.id ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                <tb.icon className="w-3.5 h-3.5" />{tb.label}
              </button>
            ))}
          </div>
        </div>

        {tmTab === 'todo' && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3 grid sm:grid-cols-3 gap-3 no-print text-xs">
              <select value={tmAssignee} onChange={(e) => setTmAssignee(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="all">مخصص لـ: الكل</option>
                {employees.map((e, i) => <option key={i} value={e}>{e}</option>)}
              </select>
              <select value={tmPriority} onChange={(e) => setTmPriority(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="all">الأولوية: الكل</option>
                <option value="عالية">عالية</option>
                <option value="متوسطة">متوسطة</option>
                <option value="منخفضة">منخفضة</option>
              </select>
              <select value={tmStatus} onChange={(e) => setTmStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="all">الحالة: الكل</option>
                <option value="جديد">جديد</option>
                <option value="قيد التنفيذ">قيد التنفيذ</option>
                <option value="مكتمل">مكتمل</option>
              </select>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-3 text-start">وأضاف في</th>
                    <th className="px-3 py-3 text-start">معرف المهمة</th>
                    <th className="px-3 py-3 text-start">مهمة</th>
                    <th className="px-3 py-3 text-center">الأولوية</th>
                    <th className="px-3 py-3 text-center">الحالة</th>
                    <th className="px-3 py-3 text-center">تاريخ البدء</th>
                    <th className="px-3 py-3 text-center">تاريخ الانتهاء</th>
                    <th className="px-3 py-3 text-center">الساعات المقدرة</th>
                    <th className="px-3 py-3 text-start">عين من</th>
                    <th className="px-3 py-3 text-start">مخصص لـ</th>
                    <th className="px-3 py-3 text-center no-print">عمل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.length === 0 ? (
                    <tr><td colSpan={11} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد مهام مسجلة بعد</td></tr>
                  ) : (
                    tasks.map((tk) => (
                      <tr key={tk.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 font-mono text-slate-500">{tk.createdAt}</td>
                        <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{tk.taskId}</td>
                        <td className="px-3 py-2.5 font-extrabold text-slate-900">{tk.task}</td>
                        <td className="px-3 py-2.5 text-center"><span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${tk.priority === 'عالية' ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-700'}`}>{tk.priority}</span></td>
                        <td className="px-3 py-2.5 text-center">
                          <select
                            value={tk.status}
                            onChange={async (e) => {
                              await saveAddonRecord('tm_tasks', { ...tk, status: e.target.value });
                              showToast('تم تحديث حالة المهمة');
                            }}
                            className="px-2 py-0.5 rounded-lg border border-slate-200 text-[11px] font-bold bg-emerald-50 text-emerald-800"
                          >
                            <option value="جديد">جديد</option>
                            <option value="قيد التنفيذ">قيد التنفيذ</option>
                            <option value="مكتمل">مكتمل</option>
                          </select>
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono">{tk.startDate}</td>
                        <td className="px-3 py-2.5 text-center font-mono">{tk.endDate}</td>
                        <td className="px-3 py-2.5 text-center font-bold">{tk.estHours}h</td>
                        <td className="px-3 py-2.5 text-slate-600">{tk.assignedBy}</td>
                        <td className="px-3 py-2.5 font-bold text-slate-800">{tk.assignedTo}</td>
                        <td className="px-3 py-2.5 text-center no-print">
                          <div className="inline-flex gap-1">
                            <button onClick={() => { setEditingTaskId(tk.id); setTaskForm({ ...tk }); setTaskModal(true); }} className="p-1 rounded bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                            <button onClick={() => removeAddonRecord('tm_tasks', tk.id)} className="p-1 rounded bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {['documents', 'memos', 'reminders'].includes(tmTab) && (() => {
          const list = tmTab === 'documents' ? docs : tmTab === 'memos' ? memos : reminders;
          const col = tmTab === 'documents' ? 'tm_documents' : tmTab === 'memos' ? 'tm_memos' : 'tm_reminders';
          return (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {list.length === 0 ? (
                <div className="col-span-full bg-white rounded-2xl p-10 text-center text-xs text-slate-400 font-bold border border-slate-200/80">لا توجد عناصر مسجلة في هذا القسم</div>
              ) : (
                list.map((it) => (
                  <div key={it.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-2">
                    <div className="flex justify-between items-start">
                      <div className="font-black text-sm text-slate-900">{it.title}</div>
                      <button onClick={() => removeAddonRecord(col, it.id)} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                    <p className="text-xs text-slate-600">{it.content}</p>
                    <div className="text-[10px] font-mono text-slate-400">{it.date}</div>
                  </div>
                ))
              )}
            </div>
          );
        })()}

        {tmTab === 'settings' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 max-w-xl text-xs space-y-2">
            <div className="font-black text-sm text-slate-900">إعدادات إدارة المهام والأرشيف</div>
            <p className="text-slate-500">جميع المهام والملاحظات والتذكيرات محفوظة سحابياً في قاعدة بيانات منشأتك المعزولة.</p>
          </div>
        )}

        {taskModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">{editingTaskId ? 'تعديل مهمة' : 'إضافة مهمة جديدة'}</h3>
                <button onClick={() => setTaskModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveAddonRecord('tm_tasks', {
                    id: editingTaskId || `tsk-${Date.now()}`,
                    taskId: `TSK-${String(Date.now()).slice(-4)}`,
                    ...taskForm,
                    assignedBy: user?.name || 'admin',
                    createdAt: todayIso,
                  });
                  setTaskModal(false);
                  showToast('تم حفظ المهمة بنجاح');
                }}
                className="space-y-3"
              >
                <input required placeholder="عنوان المهمة *" value={taskForm.task} onChange={(e) => setTaskForm({ ...taskForm, task: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={taskForm.assignedTo} onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    {employees.map((e, i) => <option key={i} value={e}>{e}</option>)}
                  </select>
                  <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="عالية">عالية</option>
                    <option value="متوسطة">متوسطة</option>
                    <option value="منخفضة">منخفضة</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input type="date" value={taskForm.startDate} onChange={(e) => setTaskForm({ ...taskForm, startDate: e.target.value })} className="px-2 py-2 rounded-xl border border-slate-200" />
                  <input type="date" value={taskForm.endDate} onChange={(e) => setTaskForm({ ...taskForm, endDate: e.target.value })} className="px-2 py-2 rounded-xl border border-slate-200" />
                  <input type="number" placeholder="الساعات" value={taskForm.estHours} onChange={(e) => setTaskForm({ ...taskForm, estHours: e.target.value })} className="px-2 py-2 rounded-xl border border-slate-200 text-center" />
                </div>
                <textarea rows={2} placeholder="الوصف..." value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                <div className="flex justify-end gap-2"><button type="button" onClick={() => setTaskModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button><button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button></div>
              </form>
            </div>
          </div>
        )}

        {docModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-black text-base">إضافة عنصر جديد</h3>
                <button onClick={() => setDocModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <input required placeholder="العنوان *" value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <textarea rows={3} placeholder="التفاصيل / المحتوى..." value={docForm.content} onChange={(e) => setDocForm({ ...docForm, content: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <input type="date" value={docForm.date} onChange={(e) => setDocForm({ ...docForm, date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <button
                onClick={async () => {
                  if (!docForm.title.trim()) return;
                  const col = docModal === 'documents' ? 'tm_documents' : docModal === 'memos' ? 'tm_memos' : 'tm_reminders';
                  await saveAddonRecord(col, { id: `tmd-${Date.now()}`, ...docForm });
                  setDocModal(null);
                  showToast('تم الحفظ بنجاح');
                }}
                className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer"
              >
                حفظ
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. إدارة المشاريع (PM) — /project/project
  // =========================================================================
  const projects = (addonData.pm_projects || []).filter((p) => pmStatusFilter === 'all' || p.status === pmStatusFilter);
  const projCategories = addonData.pm_categories || [];
  const pmStatuses = ['لم يبدأ', 'في تقدم', 'في الانتظار', 'منجز', 'ألغيت'];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-2.5 shadow-xs no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-blue-600" />
            {t('إدارة المشاريع (PM)', 'Project Management (PM)')}
          </h1>
          <div className="flex items-center gap-2">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl">
              <button onClick={() => setPmViewMode('list')} className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${pmViewMode === 'list' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'}`}><List className="w-3.5 h-3.5 inline me-1" />عرض المشاريع</button>
              <button onClick={() => setPmViewMode('kanban')} className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${pmViewMode === 'kanban' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'}`}><LayoutGrid className="w-3.5 h-3.5 inline me-1" />عرض التقدم</button>
            </div>
            <button onClick={() => { setEditingProjId(null); setProjModal(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
              <Plus className="w-4 h-4" />{t('مشروع جديد', 'New Project')}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2">
          {[
            { id: 'projects', label: 'مشاريع', icon: FolderKanban },
            { id: 'my_tasks', label: 'مهامي', icon: ListTodo },
            { id: 'reports', label: 'تقارير اضافية', icon: BarChart3 },
            { id: 'categories', label: 'فئات المشروع', icon: Tag },
            { id: 'settings', label: 'الإعدادات', icon: Settings },
          ].map((tb) => (
            <button key={tb.id} onClick={() => setPmTab(tb.id)} className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${pmTab === tb.id ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              <tb.icon className="w-3.5 h-3.5" />{tb.label}
            </button>
          ))}
        </div>
      </div>

      {pmTab === 'projects' && (
        pmViewMode === 'kanban' ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {pmStatuses.slice(0, 4).map((st) => (
              <div key={st} className="bg-slate-50 rounded-2xl border border-slate-200/80 p-3 space-y-2.5">
                <div className="font-black text-xs text-slate-700 flex justify-between">
                  <span>{st}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white text-blue-700">{projects.filter((p) => p.status === st).length}</span>
                </div>
                {projects.filter((p) => p.status === st).map((p) => (
                  <div key={p.id} className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs space-y-1.5 text-xs">
                    <div className="font-black text-slate-900">{p.name}</div>
                    <div className="text-[11px] text-slate-500">{p.customerName || 'مشروع داخلي'} • {p.lead}</div>
                    <div className="text-[10px] font-mono text-blue-600">{p.startDate} → {p.endDate || 'مفتوح'}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <div className="p-3 border-b border-slate-100 flex justify-between items-center no-print">
              <select value={pmStatusFilter} onChange={(e) => setPmStatusFilter(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="all">الحالة: الكل</option>
                {pmStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <ExcelToolbar fileName="المشاريع" sheetName="المشاريع" headers={['اسم المشروع', 'العميل', 'المشرف', 'الفئة', 'تاريخ البدء', 'تاريخ الانتهاء', 'الحالة']} rows={projects.map((p) => [p.name, p.customerName || '', p.lead, p.category, p.startDate, p.endDate || '', p.status])} />
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-start">اسم المشروع</th>
                  <th className="px-4 py-3 text-start">العميل</th>
                  <th className="px-4 py-3 text-start">الإشراف</th>
                  <th className="px-4 py-3 text-start">الفئة</th>
                  <th className="px-4 py-3 text-center">التاريخ</th>
                  <th className="px-4 py-3 text-center">الحالة</th>
                  <th className="px-4 py-3 text-center no-print">خيار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-bold">لا توجد مشاريع مضافة بعد — اضغط «مشروع جديد»</td></tr>
                ) : (
                  projects.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-extrabold text-slate-900">{p.name}</td>
                      <td className="px-4 py-3">{p.customerName || '—'}</td>
                      <td className="px-4 py-3 font-bold text-blue-700">{p.lead}</td>
                      <td className="px-4 py-3">{p.category}</td>
                      <td className="px-4 py-3 text-center font-mono">{p.startDate} → {p.endDate || '—'}</td>
                      <td className="px-4 py-3 text-center">
                        <select value={p.status} onChange={async (e) => { await saveAddonRecord('pm_projects', { ...p, status: e.target.value }); showToast('تم تحديث حالة المشروع'); }} className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-bold bg-blue-50 text-blue-800">
                          {pmStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-center no-print">
                        <div className="inline-flex gap-1">
                          <button onClick={() => { setEditingProjId(p.id); setProjForm({ ...p }); setProjModal(true); }} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button onClick={() => removeAddonRecord('pm_projects', p.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )
      )}

      {pmTab === 'categories' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 max-w-xl">
          <div className="flex gap-2">
            <input placeholder="اسم فئة المشروع الجديدة..." value={catName} onChange={(e) => setCatName(e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <button
              onClick={async () => {
                if (!catName.trim()) return;
                await saveAddonRecord('pm_categories', { id: `pmc-${Date.now()}`, name: catName.trim() });
                setCatName('');
                showToast('تمت إضافة فئة المشروع');
              }}
              className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
            >
              + إضافة
            </button>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {projCategories.map((c) => (
              <div key={c.id} className="py-2 flex justify-between items-center font-bold">
                <span>{c.name}</span>
                <button onClick={() => removeAddonRecord('pm_categories', c.id)} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {(pmTab === 'my_tasks' || pmTab === 'reports' || pmTab === 'settings') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 text-xs">
          <div className="flex justify-between items-center">
            <h2 className="font-black text-sm text-slate-900">{pmTab === 'reports' ? 'ملخص تقارير المشاريع' : pmTab === 'my_tasks' ? 'مهام المشاريع المسندة' : 'إعدادات إدارة المشاريع'}</h2>
            {pmTab === 'reports' && <button onClick={() => window.print()} className="px-4 py-1.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer no-print"><Printer className="w-3.5 h-3.5 inline me-1" />طباعة</button>}
          </div>
          <div className="grid sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-blue-50"><div className="font-bold text-blue-700">إجمالي المشاريع</div><div className="text-xl font-black mt-1">{projects.length}</div></div>
            <div className="p-3.5 rounded-xl bg-amber-50"><div className="font-bold text-amber-700">في تقدم</div><div className="text-xl font-black mt-1">{projects.filter((p) => p.status === 'في تقدم').length}</div></div>
            <div className="p-3.5 rounded-xl bg-emerald-50"><div className="font-bold text-emerald-700">منجز</div><div className="text-xl font-black mt-1">{projects.filter((p) => p.status === 'منجز').length}</div></div>
            <div className="p-3.5 rounded-xl bg-slate-100"><div className="font-bold text-slate-600">مهام الفريق</div><div className="text-xl font-black mt-1">{(addonData.tm_tasks || []).length}</div></div>
          </div>
        </div>
      )}

      {projModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingProjId ? 'تعديل مشروع' : 'مشروع جديد'}</h3>
              <button onClick={() => setProjModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveAddonRecord('pm_projects', { id: editingProjId || `prj-${Date.now()}`, ...projForm });
                setProjModal(false);
                showToast('تم حفظ المشروع بنجاح');
              }}
              className="space-y-3"
            >
              <input required placeholder="اسم المشروع *" value={projForm.name} onChange={(e) => setProjForm({ ...projForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <div className="grid grid-cols-2 gap-2">
                <input list="pm-custs" placeholder="العميل (اختياري)" value={projForm.customerName} onChange={(e) => setProjForm({ ...projForm, customerName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                <datalist id="pm-custs">{customers.map((c) => <option key={c.id} value={c.name} />)}</datalist>
                <select value={projForm.status} onChange={(e) => setProjForm({ ...projForm, status: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {pmStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={projForm.lead} onChange={(e) => setProjForm({ ...projForm, lead: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {employees.map((e, i) => <option key={i} value={e}>{e}</option>)}
                </select>
                <input placeholder="الفئة" value={projForm.category} onChange={(e) => setProjForm({ ...projForm, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={projForm.startDate} onChange={(e) => setProjForm({ ...projForm, startDate: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
                <input type="date" value={projForm.endDate} onChange={(e) => setProjForm({ ...projForm, endDate: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <textarea rows={2} placeholder="الوصف..." value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setProjModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button><button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
