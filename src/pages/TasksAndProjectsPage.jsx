import React, { useState } from 'react';
import {
  CheckSquare,
  FolderArchive,
  StickyNote,
  Bell,
  Settings,
  Plus,
  Trash2,
  Edit3,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { ProjectsManagementModule } from '../components/ProjectsManagementModule';

export function TasksAndProjectsPage({ mode = 'tasks' }) {
  if (mode === 'projects') {
    return <ProjectsManagementModule />;
  }
  return <TasksManagementView />;
}

function TasksManagementView() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    staffMembers,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    showToast,
    t,
  } = useApp();

  const todayIso = new Date().toISOString().slice(0, 10);
  const employees = [user?.name || 'المدير العام', ...staffMembers.map((s) => s.name)];

  // Granular Cash Cloud Permissions (To Do's 0/4)
  const hasAnyGranularTodo =
    typeof hasPermission === 'function' &&
    ['todo.add', 'todo.edit', 'todo.delete', 'todo.assign_others'].some((p) => hasPermission(p));
  const canTodo = (p) =>
    isSuperAdmin ||
    isCompanyAdmin ||
    hasPermission?.(p) ||
    (!hasAnyGranularTodo && (hasPermission?.('tasks.access') || hasPermission?.('module.tasks')));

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
    priority: 'متوسط',
    status: 'جديد',
    startDate: todayIso,
    endDate: todayIso,
    estHours: '2',
    description: '',
  });
  const [docModal, setDocModal] = useState(null);
  const [docForm, setDocForm] = useState({ title: '', content: '', date: todayIso });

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
                  {canTodo('todo.add') && (
                    <button
                      onClick={() => {
                        setEditingTaskId(null);
                        setTaskForm({ task: '', assignedTo: employees[0] || '', priority: 'متوسط', status: 'جديد', startDate: todayIso, endDate: todayIso, estHours: '2', description: '' });
                        setTaskModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />{t('إضافة مهمة', 'Add Task')}
                    </button>
                  )}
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
                <option value="عاجل">عاجل</option>
                <option value="مرتفع">مرتفع</option>
                <option value="متوسط">متوسط</option>
                <option value="منخفض">منخفض</option>
              </select>
              <select value={tmStatus} onChange={(e) => setTmStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="all">الحالة: الكل</option>
                <option value="جديد">جديد</option>
                <option value="في تقدم">في تقدم</option>
                <option value="قيد الانتظار">قيد الانتظار</option>
                <option value="منجز">منجز</option>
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
                        <td className="px-3 py-2.5 text-center"><span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${tk.priority === 'عاجل' || tk.priority === 'مرتفع' ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-700'}`}>{tk.priority}</span></td>
                        <td className="px-3 py-2.5 text-center">
                          <select
                            disabled={!canTodo('todo.edit')}
                            value={tk.status}
                            onChange={async (e) => {
                              await saveAddonRecord('tm_tasks', { ...tk, status: e.target.value });
                              showToast('تم تحديث حالة المهمة');
                            }}
                            className="px-2 py-0.5 rounded-lg border border-slate-200 text-[11px] font-bold bg-emerald-50 text-emerald-800"
                          >
                            <option value="جديد">جديد</option>
                            <option value="في تقدم">في تقدم</option>
                            <option value="قيد الانتظار">قيد الانتظار</option>
                            <option value="منجز">منجز</option>
                          </select>
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono">{tk.startDate}</td>
                        <td className="px-3 py-2.5 text-center font-mono">{tk.endDate}</td>
                        <td className="px-3 py-2.5 text-center font-bold">{tk.estHours}h</td>
                        <td className="px-3 py-2.5 text-slate-600">{tk.assignedBy}</td>
                        <td className="px-3 py-2.5 font-bold text-slate-800">{tk.assignedTo}</td>
                        <td className="px-3 py-2.5 text-center no-print">
                          <div className="inline-flex gap-1">
                            {canTodo('todo.edit') && (
                              <button onClick={() => { setEditingTaskId(tk.id); setTaskForm({ ...tk }); setTaskModal(true); }} className="p-1 rounded bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                            )}
                            {canTodo('todo.delete') && (
                              <button onClick={() => removeAddonRecord('tm_tasks', tk.id)} className="p-1 rounded bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                            )}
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
                  <select
                    disabled={!canTodo('todo.assign_others')}
                    value={taskForm.assignedTo}
                    onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  >
                    {employees.map((e, i) => <option key={i} value={e}>{e}</option>)}
                  </select>
                  <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="عاجل">عاجل</option>
                    <option value="مرتفع">مرتفع</option>
                    <option value="متوسط">متوسط</option>
                    <option value="منخفض">منخفض</option>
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
