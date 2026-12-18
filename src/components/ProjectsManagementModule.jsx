import React, { useState, useMemo } from 'react';
import {
  FolderKanban,
  ListTodo,
  BarChart3,
  Tag,
  Settings,
  Plus,
  Trash2,
  Edit3,
  X,
  LayoutGrid,
  List,
  Printer,
  Clock,
  FileText,
  Receipt,
  TrendingUp,
  Eye,
  ArrowRight,
  Activity,
  MoreVertical,
  PlayCircle,
  Filter,
  Search,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Paperclip,
  RefreshCw,
  CheckCircle2,
  Users,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from './ExcelToolbar';
import { InvoiceReceiptModal } from './InvoiceReceiptModal';

const PM_STATUSES = [
  { id: 'لم يبدأ', key: 'not_started', label: 'لم يبدأ', pill: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400', topBar: 'border-t-slate-400' },
  { id: 'في تقدم', key: 'in_progress', label: 'في تقدم', pill: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-600', topBar: 'border-t-blue-600' },
  { id: 'في الانتظار', key: 'on_hold', label: 'في الانتظار', pill: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', topBar: 'border-t-amber-500' },
  { id: 'ألغيت', key: 'cancelled', label: 'ألغيت', pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500', topBar: 'border-t-rose-500' },
  { id: 'منجز', key: 'completed', label: 'منجز', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-600', topBar: 'border-t-emerald-600' },
];

const PM_PRIORITIES = [
  { id: 'منخفض', label: 'منخفض', pill: 'bg-slate-100 text-slate-700' },
  { id: 'متوسط', label: 'متوسط', pill: 'bg-blue-50 text-blue-700' },
  { id: 'مرتفع', label: 'مرتفع', pill: 'bg-amber-50 text-amber-700' },
  { id: 'عاجل', label: 'عاجل', pill: 'bg-rose-100 text-rose-800' },
];

const EXPENSE_PAYMENT_METHODS = ['نقدا', 'بطاقة', 'شيك بنكي', 'تحويل بنكي', 'دفع مخصص'];

function formatHoursHHMM(totalHours) {
  const mins = Math.max(0, Math.round(Number(totalHours || 0) * 60));
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getStatusMeta(status) {
  return PM_STATUSES.find((s) => s.id === status || s.key === status) || PM_STATUSES[0];
}

function getPriorityMeta(priority) {
  return PM_PRIORITIES.find((p) => p.id === priority) || PM_PRIORITIES[1];
}

function matchesDateFilter(dateStr, filterVal, todayIso) {
  if (!filterVal || filterVal === 'all') return true;
  if (!dateStr) return false;
  const d = String(dateStr).slice(0, 10);
  if (filterVal === 'today') return d === todayIso;
  if (filterVal === 'overdue') return d < todayIso;
  if (filterVal === 'week') {
    const t0 = new Date(todayIso).getTime();
    const t1 = new Date(d).getTime();
    const diffDays = (t1 - t0) / 86400000;
    return diffDays >= 0 && diffDays <= 7;
  }
  return true;
}

export function ProjectsManagementModule() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    staffMembers,
    contacts,
    invoices,
    expenses,
    createInvoice,
    removeInvoice,
    saveExpense,
    removeExpense,
    settings,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const todayIso = new Date().toISOString().slice(0, 10);
  const nowStamp = () => new Date().toLocaleString('en-GB');
  const currentActorName = user?.displayName || user?.name || settings?.ownerName || 'المدير العام';

  const employees = useMemo(() => {
    const list = [settings?.ownerName || user?.displayName || user?.name || 'المدير العام', ...staffMembers.map((s) => s.name)].filter(Boolean);
    return Array.from(new Set(list));
  }, [staffMembers, settings?.ownerName, user]);

  const customers = useMemo(
    () => (contacts || []).filter((c) => c.type === 'customer' || c.type === 'both'),
    [contacts]
  );

  const branchOptions = useMemo(() => {
    const list = [];
    if (settings?.branchName) list.push(settings.branchName);
    (settings?.branches || []).forEach((b) => {
      const nm = typeof b === 'string' ? b : b?.name;
      if (nm) list.push(nm);
    });
    if (list.length === 0) list.push('الفرع الرئيسي');
    return Array.from(new Set(list));
  }, [settings]);

  // Permissions matching Cash Cloud schema
  const hasAnyGranularProj =
    typeof hasPermission === 'function' &&
    ['project.create', 'project.edit', 'project.delete'].some((p) => hasPermission(p));
  const canProj = (p) =>
    isSuperAdmin ||
    isCompanyAdmin ||
    hasPermission?.(p) ||
    (!hasAnyGranularProj && (hasPermission?.('projects.access') || hasPermission?.('module.projects')));

  // Persisted Collections
  const allProjects = useMemo(() => (Array.isArray(addonData.pm_projects) ? addonData.pm_projects : []), [addonData.pm_projects]);
  const allPmTasks = useMemo(() => (Array.isArray(addonData.pm_tasks) ? addonData.pm_tasks : []), [addonData.pm_tasks]);
  const allTimeLogs = useMemo(() => (Array.isArray(addonData.pm_timelogs) ? addonData.pm_timelogs : []), [addonData.pm_timelogs]);
  const allPmDocs = useMemo(() => (Array.isArray(addonData.pm_docs) ? addonData.pm_docs : []), [addonData.pm_docs]);
  const allCategories = useMemo(() => (Array.isArray(addonData.pm_categories) ? addonData.pm_categories : []), [addonData.pm_categories]);
  const allActivities = useMemo(() => (Array.isArray(addonData.pm_activities) ? addonData.pm_activities : []), [addonData.pm_activities]);
  const allTaskComments = useMemo(() => (Array.isArray(addonData.pm_task_comments) ? addonData.pm_task_comments : []), [addonData.pm_task_comments]);

  const savedCustomLabels = (addonData.pm_custom_labels || [])[0] || {
    label1: '',
    label2: '',
    label3: '',
    label4: '',
  };

  // Top-level Navigation State
  const [pmTab, setPmTab] = useState('projects'); // 'projects' | 'my_tasks' | 'reports' | 'categories' | 'settings'
  const [activeProjId, setActiveProjId] = useState(null);
  const [detailTab, setDetailTab] = useState('overview');
  const [showTutorialModal, setShowTutorialModal] = useState(false);

  // Projects List State
  const [pmViewMode, setPmViewMode] = useState('list'); // 'list' | 'kanban'
  const [pmStatusFilter, setPmStatusFilter] = useState('all');
  const [pmEndDateFilter, setPmEndDateFilter] = useState('all');
  const [pmCatFilter, setPmCatFilter] = useState('all');
  const [projFilterOpen, setProjFilterOpen] = useState(true);
  const [openCardMenuId, setOpenCardMenuId] = useState(null);

  // Add / Edit Project Modal
  const [projModal, setProjModal] = useState(false);
  const [editingProjId, setEditingProjId] = useState(null);
  const emptyProjectForm = () => ({
    name: '',
    description: '',
    customerName: '',
    status: 'في تقدم',
    lead: employees[0] || 'المدير العام',
    startDate: todayIso,
    endDate: '',
    members: [employees[0] || 'المدير العام'],
    categories: [],
  });
  const [projForm, setProjForm] = useState(emptyProjectForm);

  // My Tasks / Project Tasks State
  const [taskViewMode, setTaskViewMode] = useState('list'); // 'list' | 'kanban'
  const [taskFilterOpen, setTaskFilterOpen] = useState(true);
  const [taskFilterProject, setTaskFilterProject] = useState('all');
  const [taskFilterAssignee, setTaskFilterAssignee] = useState('all');
  const [taskFilterStatus, setTaskFilterStatus] = useState('all');
  const [taskFilterPriority, setTaskFilterPriority] = useState('all');
  const [taskFilterDue, setTaskFilterDue] = useState('all');
  const [taskSearch, setTaskSearch] = useState('');
  const [openTaskMenuId, setOpenTaskMenuId] = useState(null);

  // Add / Edit Task Modal
  const [taskModal, setTaskModal] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskModalProjectId, setTaskModalProjectId] = useState('');
  const [taskForm, setTaskForm] = useState({
    subject: '',
    description: '',
    startDate: todayIso,
    dueDate: todayIso,
    priority: 'متوسط',
    status: 'لم يبدأ',
    members: [employees[0] || ''],
    custom1: '',
    custom2: '',
    custom3: '',
    custom4: '',
  });

  // Change Status Modal & Inspect Task Modal
  const [statusModalTask, setStatusModalTask] = useState(null);
  const [statusDraft, setStatusDraft] = useState('لم يبدأ');
  const [inspectTask, setInspectTask] = useState(null);
  const [inspectDescDraft, setInspectDescDraft] = useState('');
  const [commentDraft, setCommentDraft] = useState('');
  const [commentFileName, setCommentFileName] = useState('');

  // Time Log Modal
  const [timeLogModal, setTimeLogModal] = useState(false);
  const [editingTimeLogId, setEditingTimeLogId] = useState(null);
  const [timeLogTargetProjId, setTimeLogTargetProjId] = useState('');
  const [timeLogForm, setTimeLogForm] = useState({
    taskId: '',
    taskTitle: '',
    startAt: `${todayIso}T09:00`,
    endAt: `${todayIso}T11:00`,
    userName: employees[0] || '',
    note: '',
  });

  // Documents & Notes Modal
  const [docModal, setDocModal] = useState(false);
  const [editingDocId, setEditingDocId] = useState(null);
  const [inspectDoc, setInspectDoc] = useState(null);
  const [docForm, setDocForm] = useState({
    title: '',
    description: '',
    fileName: '',
    isPrivate: false,
  });

  // Project Invoices Create Page / Receipt Preview
  const [showCreateProjInvoice, setShowCreateProjInvoice] = useState(false);
  const [projInvExtraOpen, setProjInvExtraOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [projInvForm, setProjInvForm] = useState({
    title: 'مستخلص / دفعة مرحلة',
    customerName: '',
    branch: branchOptions[0] || 'الفرع الرئيسي',
    date: todayIso,
    paymentStatus: 'مدفوعة',
    paymentMethod: 'تحويل بنكي',
    paidAmount: '',
    notes: '',
    lines: [{ task: '', rate: '', quantity: '1', taxPct: '0' }],
  });

  // Project Expenses Modal
  const [expModal, setExpModal] = useState(false);
  const [expForm, setExpForm] = useState({
    reason: '',
    branch: branchOptions[0] || 'الفرع الرئيسي',
    date: todayIso,
    amount: '',
    paidAmount: '',
    paymentMethod: 'نقدا',
    accountName: 'الصندوق الرئيسي',
    paymentNote: '',
  });

  // Categories Modal & Search
  const [catModal, setCatModal] = useState(false);
  const [editingCatId, setEditingCatId] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [catSearch, setCatSearch] = useState('');

  // Settings Tab Draft (حقل مخصص 1..4)
  const [labelsDraft, setLabelsDraft] = useState(savedCustomLabels);

  // Reports Subpages
  const [reportSubPage, setReportSubPage] = useState('hub'); // 'hub' | 'employee_timelog' | 'project_timelog'
  const [repUserFilter, setRepUserFilter] = useState('all');
  const [repProjFilter, setRepProjFilter] = useState('all');
  const [repStartDate, setRepStartDate] = useState(`${new Date().getFullYear()}-01-01`);
  const [repEndDate, setRepEndDate] = useState(`${new Date().getFullYear()}-12-31`);

  // Per-project Settings Draft
  const [projSettingsDraft, setProjSettingsDraft] = useState(null);

  // Drag & Drop helper for Kanban boards
  const [dragItem, setDragItem] = useState(null); // { type: 'project' | 'task', record }

  const logActivity = async (projectId, text, type = 'general') => {
    if (!projectId) return;
    await saveAddonRecord('pm_activities', {
      id: `pmact-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      projectId,
      actor: currentActorName,
      text,
      type,
      createdAt: new Date().toISOString(),
      dateLabel: nowStamp(),
    });
  };

  const openProjectDetail = (proj, targetTab = 'overview') => {
    setActiveProjId(proj.id);
    setDetailTab(targetTab);
    setShowCreateProjInvoice(false);
    setOpenCardMenuId(null);
    const s = proj.settings || {};
    setProjSettingsDraft({
      enableTimelog: s.enableTimelog !== false,
      enableNotesDocs: s.enableNotesDocs !== false,
      enableInvoice: s.enableInvoice !== false,
      taskViewDefault: s.taskViewDefault || 'list',
      taskIdPrefix: s.taskIdPrefix ?? '#',
      membersCrudTask: s.membersCrudTask !== false,
      membersCrudTimelog: s.membersCrudTimelog !== false,
      membersCrudNote: s.membersCrudNote !== false,
    });
    if (targetTab === 'tasks' && s.taskViewDefault) {
      setTaskViewMode(s.taskViewDefault);
    }
  };

  const handleOpenProjectModal = (existing = null) => {
    setOpenCardMenuId(null);
    if (existing) {
      setEditingProjId(existing.id);
      setProjForm({
        name: existing.name || '',
        description: existing.description || '',
        customerName: existing.customerName || '',
        status: existing.status || 'في تقدم',
        lead: existing.lead || employees[0] || '',
        startDate: existing.startDate || todayIso,
        endDate: existing.endDate || '',
        members: Array.isArray(existing.members)
          ? existing.members
          : existing.members
          ? String(existing.members).split(',').map((s) => s.trim()).filter(Boolean)
          : [existing.lead || employees[0] || ''],
        categories: Array.isArray(existing.categories)
          ? existing.categories
          : existing.category
          ? [existing.category]
          : [],
      });
    } else {
      setEditingProjId(null);
      setProjForm(emptyProjectForm());
    }
    setProjModal(true);
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!projForm.name.trim()) return;
    const isEdit = Boolean(editingProjId);
    const id = editingProjId || `prj-${Date.now()}`;
    const existing = isEdit ? allProjects.find((p) => p.id === id) : null;
    const payload = {
      ...(existing || {}),
      id,
      name: projForm.name.trim(),
      description: projForm.description || '',
      customerName: projForm.customerName || '',
      status: projForm.status || 'في تقدم',
      lead: projForm.lead || employees[0] || 'المدير العام',
      startDate: projForm.startDate || todayIso,
      endDate: projForm.endDate || '',
      members: projForm.members.length > 0 ? projForm.members : [projForm.lead || employees[0]],
      categories: projForm.categories,
      category: projForm.categories.join('، ') || 'عام',
      settings: existing?.settings || {
        enableTimelog: true,
        enableNotesDocs: true,
        enableInvoice: true,
        taskViewDefault: 'list',
        taskIdPrefix: '#',
        membersCrudTask: true,
        membersCrudTimelog: true,
        membersCrudNote: true,
      },
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    await saveAddonRecord('pm_projects', payload);
    await logActivity(id, isEdit ? `قام ${currentActorName} بتحديث بيانات المشروع (${payload.name})` : `أنشأ ${currentActorName} المشروع "${payload.name}"`);
    setProjModal(false);
    showToast(t('تم حفظ المشروع بنجاح', 'Project saved successfully'));
  };

  const handleDeleteProject = async (proj) => {
    setOpenCardMenuId(null);
    if (!window.confirm(`هل أنت متأكد من حذف المشروع "${proj.name}"؟`)) return;
    await removeAddonRecord('pm_projects', proj.id);
    if (activeProjId === proj.id) setActiveProjId(null);
    showToast('تم حذف المشروع بنجاح', 'info');
  };

  const openTaskModalFor = (projectId, existing = null) => {
    setOpenTaskMenuId(null);
    setTaskModalProjectId(projectId || allProjects[0]?.id || '');
    if (existing) {
      setEditingTaskId(existing.id);
      setTaskForm({
        subject: existing.subject || '',
        description: existing.description || '',
        startDate: existing.startDate || todayIso,
        dueDate: existing.dueDate || todayIso,
        priority: existing.priority || 'متوسط',
        status: existing.status || 'لم يبدأ',
        members: Array.isArray(existing.members)
          ? existing.members
          : existing.assignedTo
          ? [existing.assignedTo]
          : [employees[0] || ''],
        custom1: existing.custom1 || '',
        custom2: existing.custom2 || '',
        custom3: existing.custom3 || '',
        custom4: existing.custom4 || '',
      });
    } else {
      setEditingTaskId(null);
      setTaskForm({
        subject: '',
        description: '',
        startDate: todayIso,
        dueDate: todayIso,
        priority: 'متوسط',
        status: 'لم يبدأ',
        members: [employees[0] || ''],
        custom1: '',
        custom2: '',
        custom3: '',
        custom4: '',
      });
    }
    setTaskModal(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!taskForm.subject.trim()) return;
    const targetProj = allProjects.find((p) => p.id === taskModalProjectId) || inspectedProject;
    if (!targetProj) {
      showToast('يرجى اختيار المشروع أولاً', 'error');
      return;
    }
    const existing = editingTaskId ? allPmTasks.find((tk) => tk.id === editingTaskId) : null;
    const projTasks = allPmTasks.filter((tk) => tk.projectId === targetProj.id);
    const nextCode = existing?.taskCode || `${targetProj.settings?.taskIdPrefix ?? '#'}${projTasks.length + 1}`;
    const membersArr = taskForm.members.length > 0 ? taskForm.members : [employees[0] || currentActorName];
    const payload = {
      ...(existing || {}),
      id: editingTaskId || `pmt-${Date.now()}`,
      projectId: targetProj.id,
      projectName: targetProj.name,
      taskCode: nextCode,
      subject: taskForm.subject.trim(),
      description: taskForm.description || '',
      startDate: taskForm.startDate || todayIso,
      dueDate: taskForm.dueDate || todayIso,
      priority: taskForm.priority || 'متوسط',
      status: taskForm.status || 'لم يبدأ',
      members: membersArr,
      assignedTo: membersArr.join('، '),
      assignedBy: existing?.assignedBy || currentActorName,
      custom1: taskForm.custom1 || '',
      custom2: taskForm.custom2 || '',
      custom3: taskForm.custom3 || '',
      custom4: taskForm.custom4 || '',
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    await saveAddonRecord('pm_tasks', payload);
    await logActivity(
      targetProj.id,
      editingTaskId ? `حدّث ${currentActorName} المهمة ${nextCode}: ${payload.subject}` : `أضاف ${currentActorName} مهمة جديدة ${nextCode}: ${payload.subject}`
    );
    setTaskModal(false);
    showToast(editingTaskId ? 'تم تعديل المهمة' : 'تم إنشاء المهمة بنجاح');
  };

  const handleOpenTimeLogModal = (projectId, presetTask = null, existing = null) => {
    setTimeLogTargetProjId(projectId);
    if (existing) {
      setEditingTimeLogId(existing.id);
      setTimeLogForm({
        taskId: existing.taskId || '',
        taskTitle: existing.taskTitle || '',
        startAt: existing.startAt || `${todayIso}T09:00`,
        endAt: existing.endAt || `${todayIso}T11:00`,
        userName: existing.userName || employees[0] || '',
        note: existing.note || '',
      });
    } else {
      setEditingTimeLogId(null);
      setTimeLogForm({
        taskId: presetTask?.id || '',
        taskTitle: presetTask?.subject || '',
        startAt: `${todayIso}T09:00`,
        endAt: `${todayIso}T11:00`,
        userName: employees[0] || currentActorName,
        note: '',
      });
    }
    setTimeLogModal(true);
  };

  const handleSaveTimeLog = async (e) => {
    e.preventDefault();
    const targetProj = allProjects.find((p) => p.id === timeLogTargetProjId) || inspectedProject;
    if (!targetProj) return;
    const d1 = new Date(timeLogForm.startAt);
    const d2 = new Date(timeLogForm.endAt);
    const diffHrs = Math.max(0.1, Math.round(((d2 - d1) / 3600000) * 100) / 100) || 1;
    const linkedTask = allPmTasks.find((tk) => tk.id === timeLogForm.taskId);
    const taskTitle = linkedTask?.subject || timeLogForm.taskTitle || 'مهمة عامة';
    const id = editingTimeLogId || `pmtl-${Date.now()}`;
    await saveAddonRecord('pm_timelogs', {
      id,
      projectId: targetProj.id,
      projectName: targetProj.name,
      taskId: timeLogForm.taskId || '',
      taskTitle,
      startAt: timeLogForm.startAt,
      endAt: timeLogForm.endAt,
      hours: diffHrs,
      userName: timeLogForm.userName || currentActorName,
      note: timeLogForm.note || '',
      createdAt: new Date().toISOString(),
    });
    await logActivity(targetProj.id, `سجّل ${timeLogForm.userName} (${formatHoursHHMM(diffHrs)} ساعة) على "${taskTitle}"`);
    setTimeLogModal(false);
    showToast(`تم تسجيل ${formatHoursHHMM(diffHrs)} ساعة عمل`);
  };

  // Filtered Projects
  const categoryNamesList = useMemo(() => {
    const names = new Set(allCategories.map((c) => c.name));
    allProjects.forEach((p) => {
      if (Array.isArray(p.categories)) p.categories.forEach((c) => names.add(c));
      else if (p.category) names.add(p.category);
    });
    return Array.from(names).filter(Boolean);
  }, [allCategories, allProjects]);

  const filteredProjects = useMemo(() => {
    return allProjects.filter((p) => {
      if (pmViewMode === 'list' && pmStatusFilter !== 'all' && p.status !== pmStatusFilter) return false;
      if (!matchesDateFilter(p.endDate, pmEndDateFilter, todayIso)) return false;
      if (pmCatFilter !== 'all') {
        const cats = Array.isArray(p.categories) ? p.categories : [p.category];
        if (!cats.includes(pmCatFilter)) return false;
      }
      return true;
    });
  }, [allProjects, pmViewMode, pmStatusFilter, pmEndDateFilter, pmCatFilter, todayIso]);

  // Helper to get inspected Project
  const inspectedProject = activeProjId ? allProjects.find((p) => p.id === activeProjId) : null;

  // =========================================================================
  // TOP CASH CLOUD PM NAVIGATION BAR
  // =========================================================================
  const renderPmNavbar = () => (
    <div className="bg-white rounded-2xl border border-slate-200/80 px-3 sm:px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2 no-print">
      <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={() => {
            setActiveProjId(null);
            setPmTab('projects');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-800 text-xs font-black cursor-pointer"
        >
          <FolderKanban className="w-4 h-4 text-blue-600" />
          <span>إدارة المشاريع (PM)</span>
        </button>

        {[
          { id: 'projects', label: 'مشاريع', icon: FolderKanban },
          { id: 'my_tasks', label: 'مهامي', icon: ListTodo },
          { id: 'reports', label: 'تقارير اضافية', icon: BarChart3 },
          { id: 'categories', label: 'فئات المشروع', icon: Tag },
          { id: 'settings', label: 'الإعدادات', icon: Settings },
        ].map((nav) => {
          const active = !inspectedProject && pmTab === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => {
                setActiveProjId(null);
                setPmTab(nav.id);
                if (nav.id === 'reports') setReportSubPage('hub');
                if (nav.id === 'settings') setLabelsDraft(savedCustomLabels);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                active ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <nav.icon className="w-3.5 h-3.5" />
              <span>{nav.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowTutorialModal(true)}
          className="px-3 py-1.5 rounded-xl text-xs font-extrabold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer transition"
        >
          <PlayCircle className="w-3.5 h-3.5" />
          <span>شرح القسم</span>
        </button>
      </div>

      {!inspectedProject && pmTab === 'projects' && canProj('project.create') && (
        <button
          type="button"
          onClick={() => handleOpenProjectModal(null)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ مشروع جديد</span>
        </button>
      )}
    </div>
  );

  // =========================================================================
  // RENDER PROJECT DETAIL WORKSPACE (/project/project/{id}) — ALL 9 TABS
  // =========================================================================
  const renderProjectDetail = (proj) => {
    const pCfg = proj.settings || {};
    const prefix = pCfg.taskIdPrefix ?? '#';
    const enableTimelog = pCfg.enableTimelog !== false;
    const enableNotesDocs = pCfg.enableNotesDocs !== false;
    const enableInvoice = pCfg.enableInvoice !== false;

    const canMemberTask = isSuperAdmin || isCompanyAdmin || pCfg.membersCrudTask !== false || proj.lead === currentActorName;
    const canMemberTime = isSuperAdmin || isCompanyAdmin || pCfg.membersCrudTimelog !== false || proj.lead === currentActorName;
    const canMemberNote = isSuperAdmin || isCompanyAdmin || pCfg.membersCrudNote !== false || proj.lead === currentActorName;

    const pTasks = allPmTasks.filter((tk) => tk.projectId === proj.id);
    const pTimeLogs = allTimeLogs.filter((tl) => tl.projectId === proj.id);
    const pDocs = allPmDocs.filter((d) => d.projectId === proj.id);
    const pInvoices = (invoices || []).filter((i) => i.projectId === proj.id);
    const pExpenses = (expenses || []).filter((e) => e.projectId === proj.id);
    const pActivities = allActivities
      .filter((a) => a.projectId === proj.id)
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

    const totalHours = pTimeLogs.reduce((s, tl) => s + Number(tl.hours || 0), 0);
    const totalInvRev = pInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
    const totalInvPaid = pInvoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
    const totalInvDue = Math.max(0, totalInvRev - totalInvPaid);
    const totalExpAmt = pExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const netProfit = totalInvRev - totalExpAmt;
    const revPct = totalInvRev + totalExpAmt > 0 ? (totalInvRev / (totalInvRev + totalExpAmt)) * 100 : 0;
    const expPct = totalInvRev + totalExpAmt > 0 ? 100 - revPct : 0;
    const profitMargin = totalInvRev > 0 ? (netProfit / totalInvRev) * 100 : 0;

    const stMeta = getStatusMeta(proj.status);
    const membersArr = Array.isArray(proj.members) ? proj.members : [proj.lead].filter(Boolean);

    const detailNavTabs = [
      { id: 'overview', label: 'نظرة عامة', icon: FolderKanban, visible: true },
      { id: 'activities', label: 'أنشطة', icon: Activity, visible: true },
      { id: 'tasks', label: 'مهمة', icon: ListTodo, visible: true },
      { id: 'time_log', label: 'سجلات الوقت', icon: Clock, visible: enableTimelog },
      { id: 'docs', label: 'المستندات والملاحظات', icon: FileText, visible: enableNotesDocs },
      { id: 'invoices', label: 'الفواتير', icon: Receipt, visible: enableInvoice },
      { id: 'expenses', label: 'المصاريف', icon: Tag, visible: true },
      { id: 'income_vs_expense', label: 'الإيرادات مقابل المصاريف', icon: TrendingUp, visible: true },
      { id: 'settings', label: 'إعدادات', icon: Settings, visible: true },
    ].filter((tb) => tb.visible);

    // Filtered tasks inside this project
    const projFilteredTasks = pTasks.filter((tk) => {
      if (taskFilterAssignee !== 'all') {
        const mems = Array.isArray(tk.members) ? tk.members : [tk.assignedTo];
        if (!mems.includes(taskFilterAssignee) && tk.assignedTo !== taskFilterAssignee) return false;
      }
      if (taskViewMode === 'list' && taskFilterStatus !== 'all' && tk.status !== taskFilterStatus) return false;
      if (taskFilterPriority !== 'all' && tk.priority !== taskFilterPriority) return false;
      if (!matchesDateFilter(tk.dueDate, taskFilterDue, todayIso)) return false;
      if (taskSearch.trim()) {
        const q = taskSearch.trim().toLowerCase();
        if (!`${tk.subject} ${tk.assignedTo} ${tk.taskCode || ''}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const customColList = [1, 2, 3, 4].filter((idx) => Boolean(savedCustomLabels[`label${idx}`]?.trim()));

    const synthActivities =
      pActivities.length > 0
        ? pActivities
        : [
            ...pTasks.map((tk) => ({ id: tk.id, text: `مهمة ${tk.taskCode || prefix}: ${tk.subject} (${tk.status})`, actor: tk.assignedBy || currentActorName, dateLabel: tk.startDate })),
            ...pTimeLogs.map((l) => ({ id: l.id, text: `سجل وقت ${formatHoursHHMM(l.hours)} على ${l.taskTitle}`, actor: l.userName, dateLabel: (l.startAt || '').slice(0, 10) })),
            ...pDocs.map((d) => ({ id: d.id, text: `مستند / ملاحظة: ${d.title}`, actor: d.addedBy, dateLabel: d.date })),
          ];

    const ledgerRows = [
      ...pInvoices.map((iv) => ({
        id: `led-inv-${iv.id}`,
        date: iv.date,
        type: 'إيراد (فاتورة)',
        ref: iv.invoiceNumber,
        desc: iv.projectInvoiceTitle || iv.items?.[0]?.name || proj.name,
        payStatus: Number(iv.paidAmount || 0) >= Number(iv.total || 0) ? 'مدفوعة' : Number(iv.paidAmount || 0) > 0 ? 'جزئي' : 'آجل',
        income: Number(iv.total || 0),
        expense: 0,
      })),
      ...pExpenses.map((ex) => ({
        id: `led-exp-${ex.id}`,
        date: ex.date,
        type: 'مصروف',
        ref: ex.refNo || ex.id.slice(-6).toUpperCase(),
        desc: ex.note || ex.category,
        payStatus: Number(ex.paidAmount ?? ex.amount ?? 0) >= Number(ex.amount || 0) ? 'مدفوعة' : 'مستحق',
        income: 0,
        expense: Number(ex.amount || 0),
      })),
    ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    return (
      <div className="space-y-4">
        {renderPmNavbar()}

        {/* Project Detail Header + 9 Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setActiveProjId(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <ArrowRight className="w-3.5 h-3.5" /> رجوع للمشاريع
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-lg font-black text-slate-900 truncate">{proj.name}</h1>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${stMeta.pill}`}>
                    {stMeta.label}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {proj.customerName || 'مشروع داخلي'} • إشراف: <b className="text-slate-700">{proj.lead}</b> • {proj.startDate || '—'} → {proj.endDate || 'مفتوح'}
                </div>
              </div>
            </div>
            {canProj('project.edit') && (
              <button
                type="button"
                onClick={() => handleOpenProjectModal(proj)}
                className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" /> تعديل المشروع
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2.5">
            {detailNavTabs.map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => {
                  setDetailTab(tb.id);
                  setShowCreateProjInvoice(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  detailTab === tb.id ? 'gradient-brand-rtl text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <tb.icon className="w-3.5 h-3.5" />
                <span>{tb.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 1. نظرة عامة */}
        {detailTab === 'overview' && (
          <div className="grid lg:grid-cols-12 gap-4 text-xs">
            {/* Left Cash Cloud Summary Card */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-[11px] text-slate-400 font-bold">اسم المشروع</div>
                  <h2 className="text-base font-black text-slate-900 mt-0.5">{proj.name}</h2>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${stMeta.pill}`}>
                  {stMeta.label}
                </span>
              </div>

              <div>
                <div className="font-black text-slate-700 mb-1">الوصف / العنوان:</div>
                <p className="text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-3 border border-slate-100">
                  {proj.description || 'لا يوجد وصف تفصيلي مسجل لهذا المشروع'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-400 font-bold">العميل</div>
                  <div className="font-black text-slate-800 mt-0.5">{proj.customerName || 'مشروع داخلي'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-400 font-bold">إشراف (المسؤول)</div>
                  <div className="font-black text-blue-700 mt-0.5">{proj.lead}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-400 font-bold">تاريخ البدء → الانتهاء</div>
                  <div className="font-mono font-bold text-slate-700 mt-0.5">
                    {proj.startDate || '—'} → {proj.endDate || 'مفتوح'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-400 font-bold">الفئة</div>
                  <div className="font-bold text-slate-800 mt-0.5">{proj.category || 'عام'}</div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <div className="font-black text-slate-700 mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600" /> الأعضاء المشاركون ({membersArr.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {membersArr.map((m, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 font-bold text-[11px]">
                      <span className="w-5 h-5 rounded-full gradient-brand-rtl text-white flex items-center justify-center text-[10px] font-black">
                        {String(m).trim().charAt(0)}
                      </span>
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 KPI Stat Cards */}
            <div className="lg:col-span-7 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 content-start">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">المهام غير المكتملة</div>
                <div className="text-2xl font-black text-amber-600 mt-1.5">
                  {pTasks.filter((x) => x.status !== 'منجز').length} <span className="text-xs text-slate-400">/ {pTasks.length}</span>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">المستندات والملاحظات</div>
                <div className="text-2xl font-black text-blue-700 mt-1.5">{pDocs.length}</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">سجل الوقت الإجمالي</div>
                <div className="text-2xl font-black text-indigo-700 mt-1.5 font-mono">{formatHoursHHMM(totalHours)}</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">مدفوعات المبيعات - فاتورة</div>
                <div className="text-xl font-black text-emerald-700 mt-1.5">{formatMoney(totalInvPaid)}</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">المتبقى - فاتورة</div>
                <div className="text-xl font-black text-rose-600 mt-1.5">{formatMoney(totalInvDue)}</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">إجمالي المصاريف</div>
                <div className="text-xl font-black text-slate-800 mt-1.5">{formatMoney(totalExpAmt)}</div>
              </div>
            </div>
          </div>
        )}

        {/* 2. أنشطة */}
        {detailTab === 'activities' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs text-xs space-y-3">
            <h2 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" /> سجل أنشطة المشروع ({synthActivities.length})
            </h2>
            {synthActivities.length === 0 ? (
              <div className="py-10 text-center text-slate-400 font-bold">لا توجد أنشطة مسجلة بعد لهذا المشروع</div>
            ) : (
              <ul className="space-y-2 border-s-2 border-blue-200 ps-4">
                {synthActivities.map((act) => (
                  <li key={act.id} className="relative bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 absolute -start-[21px] top-4 ring-4 ring-white" />
                    <div className="font-bold text-slate-800">{act.text}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {act.actor} • {act.dateLabel}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* 3. مهمة (Tasks Table & Kanban + 4 Filters + Add/Inspect/ChangeStatus) */}
        {detailTab === 'tasks' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 no-print">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTaskViewMode('list')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${taskViewMode === 'list' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'}`}
                  >
                    <List className="w-3.5 h-3.5 inline me-1" /> عرض المشاريع
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaskViewMode('kanban')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${taskViewMode === 'kanban' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'}`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 inline me-1" /> عرض التقدم
                  </button>
                </div>

                {canMemberTask && (
                  <button
                    type="button"
                    onClick={() => openTaskModalFor(proj.id, null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> + إضافة
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2 border-t border-slate-100">
                <select value={taskFilterAssignee} onChange={(e) => setTaskFilterAssignee(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">مخصص ل: كل</option>
                  {employees.map((em, i) => <option key={i} value={em}>{em}</option>)}
                </select>
                {taskViewMode === 'list' && (
                  <select value={taskFilterStatus} onChange={(e) => setTaskFilterStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="all">الحالة: كل</option>
                    {PM_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                )}
                <select value={taskFilterPriority} onChange={(e) => setTaskFilterPriority(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">أفضلية: كل</option>
                  {PM_PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
                <select value={taskFilterDue} onChange={(e) => setTaskFilterDue(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">تاريخ الاستحقاق: كل</option>
                  <option value="overdue">فات الميعاد</option>
                  <option value="today">اليوم</option>
                  <option value="week">أقل من أسبوع واحد</option>
                </select>
              </div>
            </div>

            {taskViewMode === 'kanban' ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {PM_STATUSES.map((st) => {
                  const colTasks = projFilteredTasks.filter((tk) => tk.status === st.id);
                  return (
                    <div
                      key={st.id}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={async () => {
                        if (dragItem?.type === 'task' && dragItem.record.status !== st.id) {
                          await saveAddonRecord('pm_tasks', { ...dragItem.record, status: st.id });
                          await logActivity(proj.id, `نقل ${currentActorName} المهمة ${dragItem.record.taskCode || ''} إلى "${st.label}"`);
                          setDragItem(null);
                          showToast(`تم تغيير الحالة إلى ${st.label}`);
                        }
                      }}
                      className={`bg-slate-50 rounded-2xl border border-slate-200/80 border-t-4 ${st.topBar} p-3 space-y-2.5 min-h-[260px]`}
                    >
                      <div className="flex items-center justify-between text-xs font-black text-slate-800">
                        <span>{st.label}</span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px]">{colTasks.length}</span>
                      </div>
                      {colTasks.map((tk) => {
                        const pr = getPriorityMeta(tk.priority);
                        return (
                          <div
                            key={tk.id}
                            draggable
                            onDragStart={() => setDragItem({ type: 'task', record: tk })}
                            onClick={() => {
                              setInspectTask(tk);
                              setInspectDescDraft(tk.description || '');
                            }}
                            className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs space-y-1.5 text-xs cursor-pointer hover:border-blue-400"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-[10px] font-black text-blue-600">{tk.taskCode || prefix}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${pr.pill}`}>{pr.label}</span>
                            </div>
                            <div className="font-black text-slate-900">{tk.subject}</div>
                            <div className="text-[11px] text-slate-500 flex justify-between">
                              <span>{tk.assignedTo}</span>
                              <span className="font-mono">{tk.dueDate}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
                <div className="p-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                    <input
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                      placeholder="بحث في المهام..."
                      className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <ExcelToolbar
                    filename={`مهام-${proj.name}.xlsx`}
                    headers={['الرمز', 'موضوع', 'مخصص ل', 'أفضلية', 'تاريخ البدء', 'تاريخ الاستحقاق', 'الحالة', 'عين من']}
                    rows={projFilteredTasks.map((tk) => [tk.taskCode || prefix, tk.subject, tk.assignedTo, tk.priority, tk.startDate, tk.dueDate, tk.status, tk.assignedBy || currentActorName])}
                  />
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 text-center">خيار</th>
                      <th className="px-3 py-2.5 text-start">موضوع</th>
                      <th className="px-3 py-2.5 text-start">مخصص ل</th>
                      <th className="px-3 py-2.5 text-center">أفضلية</th>
                      <th className="px-3 py-2.5 text-center">تاريخ البدء</th>
                      <th className="px-3 py-2.5 text-center">تاريخ الاستحقاق</th>
                      <th className="px-3 py-2.5 text-center">الحالة</th>
                      <th className="px-3 py-2.5 text-start">عين من</th>
                      {customColList.map((ci) => (
                        <th key={ci} className="px-3 py-2.5 text-start">{savedCustomLabels[`label${ci}`]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {projFilteredTasks.length === 0 ? (
                      <tr><td colSpan={8 + customColList.length} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد مهام مسجلة — اضغط «+ إضافة»</td></tr>
                    ) : (
                      projFilteredTasks.map((tk) => {
                        const tSt = getStatusMeta(tk.status);
                        const tPr = getPriorityMeta(tk.priority);
                        return (
                          <tr key={tk.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2.5 text-center relative">
                              <button
                                type="button"
                                onClick={() => setOpenTaskMenuId(openTaskMenuId === tk.id ? null : tk.id)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                خيار <ChevronDown className="w-3 h-3" />
                              </button>
                              {openTaskMenuId === tk.id && (
                                <div className="absolute start-3 top-10 w-40 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-30 text-start text-xs font-bold space-y-0.5">
                                  <button type="button" onClick={() => { setOpenTaskMenuId(null); setInspectTask(tk); setInspectDescDraft(tk.description || ''); }} className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-blue-50 text-blue-700 flex items-center gap-1.5 cursor-pointer"><Eye className="w-3.5 h-3.5" /> فحص</button>
                                  <button type="button" onClick={() => { setOpenTaskMenuId(null); setStatusModalTask(tk); setStatusDraft(tk.status); }} className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-amber-50 text-amber-700 flex items-center gap-1.5 cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /> تغيير الوضع</button>
                                  {canMemberTask && (
                                    <button type="button" onClick={() => openTaskModalFor(proj.id, tk)} className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700 flex items-center gap-1.5 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /> تعديل</button>
                                  )}
                                  {canMemberTask && (
                                    <button type="button" onClick={() => { setOpenTaskMenuId(null); removeAddonRecord('pm_tasks', tk.id); showToast('تم حذف المهمة', 'info'); }} className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-rose-50 text-rose-600 flex items-center gap-1.5 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /> حذف</button>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2.5 font-extrabold">
                              <button
                                type="button"
                                onClick={() => { setInspectTask(tk); setInspectDescDraft(tk.description || ''); }}
                                className="text-blue-700 hover:underline text-start cursor-pointer"
                              >
                                <span className="font-mono text-slate-400 me-1">{tk.taskCode || prefix}</span>
                                {tk.subject}
                              </button>
                            </td>
                            <td className="px-3 py-2.5 font-bold">{tk.assignedTo}</td>
                            <td className="px-3 py-2.5 text-center"><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${tPr.pill}`}>{tPr.label}</span></td>
                            <td className="px-3 py-2.5 text-center font-mono">{tk.startDate || '—'}</td>
                            <td className="px-3 py-2.5 text-center font-mono">{tk.dueDate || '—'}</td>
                            <td className="px-3 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => { setStatusModalTask(tk); setStatusDraft(tk.status); }}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border cursor-pointer ${tSt.pill}`}
                              >
                                {tSt.label}
                              </button>
                            </td>
                            <td className="px-3 py-2.5 text-slate-500">{tk.assignedBy || currentActorName}</td>
                            {customColList.map((ci) => (
                              <td key={ci} className="px-3 py-2.5 text-slate-600">{tk[`custom${ci}`] || '—'}</td>
                            ))}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 4. سجلات الوقت */}
        {detailTab === 'time_log' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs text-xs">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <div className="font-black text-sm text-slate-900">سجلات الوقت للمشروع ({formatHoursHHMM(totalHours)})</div>
              <div className="flex items-center gap-2">
                <ExcelToolbar
                  filename={`سجلات-الوقت-${proj.name}.xlsx`}
                  headers={['مهمة', 'وقت تاريخ البدء', 'وقت تاريخ الانتهاء', 'ساعة العمل', 'المستخدم', 'ملاحظة']}
                  rows={pTimeLogs.map((l) => [l.taskTitle, l.startAt, l.endAt, formatHoursHHMM(l.hours), l.userName, l.note || ''])}
                />
                {canMemberTime && (
                  <button
                    type="button"
                    onClick={() => handleOpenTimeLogModal(proj.id, null, null)}
                    className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> + إضافة
                  </button>
                )}
              </div>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 font-bold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 text-center">خيار</th>
                  <th className="px-3 py-2.5 text-start">مهمة</th>
                  <th className="px-3 py-2.5 text-center">وقت تاريخ البدء</th>
                  <th className="px-3 py-2.5 text-center">وقت تاريخ الانتهاء</th>
                  <th className="px-3 py-2.5 text-center">ساعة العمل</th>
                  <th className="px-3 py-2.5 text-start">المستخدم</th>
                  <th className="px-3 py-2.5 text-start">ملاحظة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pTimeLogs.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد سجلات وقت مضافة بعد</td></tr>
                ) : (
                  pTimeLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="px-3 py-2 text-center">
                        <div className="inline-flex gap-1">
                          {canMemberTime && (
                            <button type="button" onClick={() => handleOpenTimeLogModal(proj.id, null, l)} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                          )}
                          {canMemberTime && (
                            <button type="button" onClick={() => removeAddonRecord('pm_timelogs', l.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 font-bold">{l.taskTitle || 'عام'}</td>
                      <td className="px-3 py-2 text-center font-mono">{String(l.startAt || '').replace('T', ' ')}</td>
                      <td className="px-3 py-2 text-center font-mono">{String(l.endAt || '').replace('T', ' ')}</td>
                      <td className="px-3 py-2 text-center font-mono font-black text-indigo-700">{formatHoursHHMM(l.hours)}</td>
                      <td className="px-3 py-2 font-bold">{l.userName}</td>
                      <td className="px-3 py-2 text-slate-500">{l.note || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. المستندات والملاحظات */}
        {detailTab === 'docs' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs text-xs">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <div className="font-black text-sm text-slate-900">المستندات والملاحظات ({pDocs.length})</div>
              <div className="flex items-center gap-2">
                <ExcelToolbar
                  filename={`المستندات-${proj.name}.xlsx`}
                  headers={['عنوان', 'أضيفت بواسطة', 'تاريخ الإنشاء', 'تم التحديث في', 'خاص']}
                  rows={pDocs.map((d) => [d.title, d.addedBy, d.date, d.updatedAt || d.date, d.isPrivate ? 'نعم' : 'لا'])}
                />
                {canMemberNote && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDocId(null);
                      setDocForm({ title: '', description: '', fileName: '', isPrivate: false });
                      setDocModal(true);
                    }}
                    className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> + إضافة
                  </button>
                )}
              </div>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 font-bold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 text-center">خيار</th>
                  <th className="px-3 py-2.5 text-start">عنوان</th>
                  <th className="px-3 py-2.5 text-start">أضيفت بواسطة</th>
                  <th className="px-3 py-2.5 text-center">تاريخ الإنشاء</th>
                  <th className="px-3 py-2.5 text-center">تم التحديث في</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pDocs.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد مستندات أو ملاحظات مسجلة بعد</td></tr>
                ) : (
                  pDocs.map((d) => (
                    <tr key={d.id}>
                      <td className="px-3 py-2 text-center">
                        <div className="inline-flex gap-1">
                          <button type="button" onClick={() => setInspectDoc(d)} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                          {canMemberNote && (
                            <button type="button" onClick={() => { setEditingDocId(d.id); setDocForm({ title: d.title, description: d.description || d.content || '', fileName: d.fileName || '', isPrivate: Boolean(d.isPrivate) }); setDocModal(true); }} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                          )}
                          {canMemberNote && (
                            <button type="button" onClick={() => removeAddonRecord('pm_docs', d.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 font-extrabold text-slate-900">
                        {d.title}
                        {d.isPrivate && <span className="ms-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] inline-flex items-center gap-0.5"><Lock className="w-2.5 h-2.5" /> خاص</span>}
                      </td>
                      <td className="px-3 py-2">{d.addedBy}</td>
                      <td className="px-3 py-2 text-center font-mono">{d.date}</td>
                      <td className="px-3 py-2 text-center font-mono">{d.updatedAt || d.date}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 6. الفواتير (List + /project/invoice/create Full Multi-Line Form) */}
        {detailTab === 'invoices' && (
          showCreateProjInvoice ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cleanLines = projInvForm.lines
                  .filter((ln) => ln.task.trim() && Number(ln.rate || 0) > 0)
                  .map((ln) => {
                    const rate = Number(ln.rate || 0);
                    const qty = Math.max(1, Number(ln.quantity || 1));
                    const taxPct = Number(ln.taxPct || 0);
                    const sub = rate * qty;
                    const vat = (sub * taxPct) / 100;
                    return { name: ln.task.trim(), price: rate, qty, vatPct: taxPct, lineVat: vat, lineTotal: sub + vat };
                  });
                if (cleanLines.length === 0) {
                  showToast('أضف بنداً واحداً على الأقل بسعر صحيح', 'error');
                  return;
                }
                const subTotal = cleanLines.reduce((s, l) => s + l.price * l.qty, 0);
                const vatAmount = cleanLines.reduce((s, l) => s + l.lineVat, 0);
                const grandTotal = Math.round((subTotal + vatAmount) * 100) / 100;
                const paidAmt =
                  projInvForm.paymentStatus === 'مدفوعة'
                    ? grandTotal
                    : projInvForm.paymentStatus === 'غير مدفوعة'
                    ? 0
                    : Math.min(grandTotal, Number(projInvForm.paidAmount || 0));

                const created = await createInvoice({
                  invoiceNumber: `PRJ-INV-${String(Date.now()).slice(-5)}`,
                  date: projInvForm.date || todayIso,
                  projectId: proj.id,
                  projectName: proj.name,
                  projectInvoiceTitle: projInvForm.title,
                  customerName: projInvForm.customerName || proj.customerName || 'عميل نقدي',
                  branch: projInvForm.branch || branchOptions[0],
                  subtotal: subTotal,
                  vatAmount,
                  total: grandTotal,
                  paidAmount: paidAmt,
                  status: paidAmt >= grandTotal ? 'paid' : paidAmt > 0 ? 'partial' : 'unpaid',
                  paymentMethod: projInvForm.paymentMethod || 'تحويل بنكي',
                  notes: projInvForm.notes || '',
                  items: cleanLines.map((l) => ({ name: `${proj.name} — ${l.name}`, qty: l.qty, price: l.price })),
                });
                await logActivity(proj.id, `أصدر ${currentActorName} فاتورة مشروع (${projInvForm.title}) بقيمة ${formatMoney(grandTotal)}`);
                setShowCreateProjInvoice(false);
                if (created) setPreviewInvoice(created);
              }}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-black text-base text-slate-900">إنشاء فاتورة مشروع — {proj.name}</h2>
                <button type="button" onClick={() => setShowCreateProjInvoice(false)} className="px-3 py-1.5 rounded-xl bg-slate-100 font-bold cursor-pointer">رجوع للفواتير</button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold mb-1">عنوان *</label>
                  <input required value={projInvForm.title} onChange={(e) => setProjInvForm({ ...projInvForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block font-bold mb-1">العميل *</label>
                  <select value={projInvForm.customerName} onChange={(e) => setProjInvForm({ ...projInvForm, customerName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="">زبون نقدي</option>
                    {customers.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">عنوان المشروع / الفرع *</label>
                  <select value={projInvForm.branch} onChange={(e) => setProjInvForm({ ...projInvForm, branch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    {branchOptions.map((b, i) => <option key={i} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">تاريخ الفاتورة *</label>
                  <input type="date" required value={projInvForm.date} onChange={(e) => setProjInvForm({ ...projInvForm, date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>

              {/* Line Items Table */}
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                    <tr>
                      <th className="px-3 py-2 text-start">مهمة / البند</th>
                      <th className="px-3 py-2 text-center w-28">سعر</th>
                      <th className="px-3 py-2 text-center w-24">الكمية</th>
                      <th className="px-3 py-2 text-center w-24">الضريبة %</th>
                      <th className="px-3 py-2 text-end w-28">الاجمالى</th>
                      <th className="px-3 py-2 text-center w-12">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {projInvForm.lines.map((ln, idx) => {
                      const rowTotal = Number(ln.rate || 0) * Math.max(1, Number(ln.quantity || 1)) * (1 + Number(ln.taxPct || 0) / 100);
                      return (
                        <tr key={idx}>
                          <td className="p-2"><input required placeholder="اسم المهمة أو المرحلة..." value={ln.task} onChange={(e) => { const next = [...projInvForm.lines]; next[idx].task = e.target.value; setProjInvForm({ ...projInvForm, lines: next }); }} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200" /></td>
                          <td className="p-2"><input required type="number" step="0.01" placeholder="0" value={ln.rate} onChange={(e) => { const next = [...projInvForm.lines]; next[idx].rate = e.target.value; setProjInvForm({ ...projInvForm, lines: next }); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-center font-mono" /></td>
                          <td className="p-2"><input required type="number" min="1" value={ln.quantity} onChange={(e) => { const next = [...projInvForm.lines]; next[idx].quantity = e.target.value; setProjInvForm({ ...projInvForm, lines: next }); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-center font-mono" /></td>
                          <td className="p-2"><input type="number" min="0" value={ln.taxPct} onChange={(e) => { const next = [...projInvForm.lines]; next[idx].taxPct = e.target.value; setProjInvForm({ ...projInvForm, lines: next }); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-center font-mono" /></td>
                          <td className="p-2 text-end font-mono font-black">{formatMoney(rowTotal)}</td>
                          <td className="p-2 text-center">
                            {projInvForm.lines.length > 1 && (
                              <button type="button" onClick={() => setProjInvForm({ ...projInvForm, lines: projInvForm.lines.filter((_, i) => i !== idx) })} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="p-2.5 bg-slate-50 border-t">
                  <button type="button" onClick={() => setProjInvForm({ ...projInvForm, lines: [...projInvForm.lines, { task: '', rate: '', quantity: '1', taxPct: '0' }] })} className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-extrabold cursor-pointer">
                    + أضف صفًا
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-3">
                <button type="button" onClick={() => setProjInvExtraOpen((p) => !p)} className="font-extrabold text-blue-700 inline-flex items-center gap-1 cursor-pointer">
                  خيارات إضافية (حالة السداد والملاحظات) {projInvExtraOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                {projInvExtraOpen && (
                  <div className="grid sm:grid-cols-3 gap-2 mt-3">
                    <select value={projInvForm.paymentStatus} onChange={(e) => setProjInvForm({ ...projInvForm, paymentStatus: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                      <option value="مدفوعة">مدفوعة بالكامل</option>
                      <option value="جزئي">دفع جزئي</option>
                      <option value="غير مدفوعة">آجل (غير مدفوعة)</option>
                    </select>
                    <select value={projInvForm.paymentMethod} onChange={(e) => setProjInvForm({ ...projInvForm, paymentMethod: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                      {EXPENSE_PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                    </select>
                    {projInvForm.paymentStatus === 'جزئي' && (
                      <input type="number" placeholder="المبلغ المدفوع" value={projInvForm.paidAmount} onChange={(e) => setProjInvForm({ ...projInvForm, paidAmount: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                    )}
                    <input placeholder="ملاحظات إضافية..." value={projInvForm.notes} onChange={(e) => setProjInvForm({ ...projInvForm, notes: e.target.value })} className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="text-sm font-black text-slate-900">
                  إجمالي الفاتورة: <span className="text-emerald-700 font-mono">{formatMoney(projInvForm.lines.reduce((s, ln) => s + Number(ln.rate || 0) * Math.max(1, Number(ln.quantity || 1)) * (1 + Number(ln.taxPct || 0) / 100), 0))}</span>
                </div>
                <button type="submit" className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ الفاتورة</button>
              </div>
            </form>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs text-xs">
              <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
                <div className="font-black text-sm text-slate-900">فواتير المشروع ({pInvoices.length})</div>
                <div className="flex items-center gap-2">
                  <ExcelToolbar
                    filename={`فواتير-${proj.name}.xlsx`}
                    headers={['الفاتورة رقم.', 'التاريخ', 'العميل', 'عنوان', 'حالة الدفع', 'المبلغ']}
                    rows={pInvoices.map((iv) => [iv.invoiceNumber, iv.date, iv.customerName, iv.projectInvoiceTitle || proj.name, Number(iv.paidAmount || 0) >= Number(iv.total || 0) ? 'مدفوعة' : 'مستحق', iv.total])}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setProjInvForm({
                        title: 'مستخلص / دفعة مرحلة',
                        customerName: proj.customerName || '',
                        branch: branchOptions[0] || 'الفرع الرئيسي',
                        date: todayIso,
                        paymentStatus: 'مدفوعة',
                        paymentMethod: 'تحويل بنكي',
                        paidAmount: '',
                        notes: '',
                        lines: [{ task: `دفعة مشروع: ${proj.name}`, rate: '', quantity: '1', taxPct: String(settings?.vatRate || 0) }],
                      });
                      setShowCreateProjInvoice(true);
                    }}
                    className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> + إضافة
                  </button>
                </div>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                  <tr>
                    <th className="px-3 py-2.5 text-center">خيار</th>
                    <th className="px-3 py-2.5 text-start">الفاتورة رقم.</th>
                    <th className="px-3 py-2.5 text-center">التاريخ</th>
                    <th className="px-3 py-2.5 text-start">العميل</th>
                    <th className="px-3 py-2.5 text-start">عنوان</th>
                    <th className="px-3 py-2.5 text-center">حالة الدفع</th>
                    <th className="px-3 py-2.5 text-end">المبلغ</th>
                    <th className="px-3 py-2.5 text-center">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pInvoices.length === 0 ? (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد فواتير مسجلة لهذا المشروع</td></tr>
                  ) : (
                    pInvoices.map((iv) => {
                      const paidFull = Number(iv.paidAmount || 0) >= Number(iv.total || 0);
                      return (
                        <tr key={iv.id}>
                          <td className="px-3 py-2 text-center">
                            <div className="inline-flex gap-1">
                              <button type="button" onClick={() => setPreviewInvoice(iv)} className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold cursor-pointer"><Printer className="w-3.5 h-3.5 inline me-0.5" />طباعة</button>
                              {typeof removeInvoice === 'function' && (
                                <button type="button" onClick={() => removeInvoice(iv.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2 font-mono font-bold text-blue-700">{iv.invoiceNumber}</td>
                          <td className="px-3 py-2 text-center font-mono">{iv.date}</td>
                          <td className="px-3 py-2">{iv.customerName || 'عميل نقدي'}</td>
                          <td className="px-3 py-2 font-bold">{iv.projectInvoiceTitle || iv.items?.[0]?.name || proj.name}</td>
                          <td className="px-3 py-2 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${paidFull ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                              {paidFull ? 'مدفوعة' : Number(iv.paidAmount || 0) > 0 ? 'جزئي' : 'آجل'}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-end font-mono font-black">{formatMoney(iv.total)}</td>
                          <td className="px-3 py-2 text-center font-bold text-slate-600">نهائي</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* 7. المصاريف */}
        {detailTab === 'expenses' && (
          <div className="space-y-3 text-xs">
            <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-blue-900">
                فئة المصروف: <span className="font-black">مصاريف مشروع - {proj.name}</span> <span className="text-[11px] text-blue-700">(فئة تلقائية - غير قابلة للتعديل)</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setExpForm({
                    reason: '',
                    branch: branchOptions[0] || 'الفرع الرئيسي',
                    date: todayIso,
                    amount: '',
                    paidAmount: '',
                    paymentMethod: 'نقدا',
                    accountName: 'الصندوق الرئيسي',
                    paymentNote: '',
                  });
                  setExpModal(true);
                }}
                className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> اضافة مصروف
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                  <tr>
                    <th className="px-3 py-2.5 text-center">خيار</th>
                    <th className="px-3 py-2.5 text-center">تاريخ</th>
                    <th className="px-3 py-2.5 text-start">الرقم المرجعي</th>
                    <th className="px-3 py-2.5 text-start">فئة المصروف</th>
                    <th className="px-3 py-2.5 text-start">الفرع</th>
                    <th className="px-3 py-2.5 text-start">صرف بواسطة</th>
                    <th className="px-3 py-2.5 text-center">حالة الدفع</th>
                    <th className="px-3 py-2.5 text-end">المبلغ</th>
                    <th className="px-3 py-2.5 text-start">سبب الصرف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pExpenses.length === 0 ? (
                    <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد مصاريف مسجلة لهذا المشروع</td></tr>
                  ) : (
                    pExpenses.map((ex) => (
                      <tr key={ex.id}>
                        <td className="px-3 py-2 text-center">
                          {typeof removeExpense === 'function' && (
                            <button type="button" onClick={() => removeExpense(ex.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center font-mono">{ex.date}</td>
                        <td className="px-3 py-2 font-mono">{ex.refNo || ex.id.slice(-6).toUpperCase()}</td>
                        <td className="px-3 py-2 font-bold">{ex.category}</td>
                        <td className="px-3 py-2">{ex.branch || 'الفرع الرئيسي'}</td>
                        <td className="px-3 py-2">{ex.cashierName || currentActorName}</td>
                        <td className="px-3 py-2 text-center"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">مدفوعة</span></td>
                        <td className="px-3 py-2 text-end font-mono font-black text-rose-600">{formatMoney(ex.amount)}</td>
                        <td className="px-3 py-2">{ex.note || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. الإيرادات مقابل المصاريف */}
        {detailTab === 'income_vs_expense' && (
          <div className="space-y-4 text-xs">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="font-black text-base text-slate-900">الإيرادات مقابل المصاريف — {proj.name}</h2>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    تاريخ التقرير: <span className="font-mono">{todayIso}</span> • فئة المصروف: <b className="text-slate-700">مصاريف مشروع - {proj.name}</b>
                  </div>
                </div>
                <div className="flex items-center gap-2 no-print">
                  <button type="button" onClick={() => setDetailTab('income_vs_expense')} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer">
                    <RefreshCw className="w-3.5 h-3.5" /> تحديث
                  </button>
                  <button type="button" onClick={() => window.print()} className="px-4 py-1.5 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                    <Printer className="w-3.5 h-3.5" /> طباعة
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80">
                  <div className="font-bold text-emerald-700">إجمالي الإيرادات</div>
                  <div className="text-2xl font-black text-emerald-900 mt-1">{formatMoney(totalInvRev)}</div>
                  <div className="text-[11px] text-emerald-700 mt-1">{pInvoices.length} فاتورة/إيراد · مدفوعات المبيعات: {formatMoney(totalInvPaid)}</div>
                </div>
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80">
                  <div className="font-bold text-rose-700">إجمالي المصاريف</div>
                  <div className="text-2xl font-black text-rose-900 mt-1">{formatMoney(totalExpAmt)}</div>
                  <div className="text-[11px] text-rose-700 mt-1">{pExpenses.length} مصروف · مدفوعات المبيعات: {formatMoney(totalExpAmt)}</div>
                </div>
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200/80">
                  <div className="font-bold text-blue-700">صافي الربح / الخسارة</div>
                  <div className={`text-2xl font-black mt-1 ${netProfit >= 0 ? 'text-blue-900' : 'text-rose-700'}`}>{formatMoney(netProfit)}</div>
                  <div className="text-[11px] text-blue-700 mt-1">هامش الربح: {profitMargin.toFixed(1)}% · {netProfit >= 0 ? 'ربح' : 'خسارة'}</div>
                </div>
              </div>

              {/* Distribution Visual Bar */}
              <div className="bg-slate-50 rounded-2xl border border-slate-100 p-4 space-y-2">
                <div className="flex justify-between items-center font-black text-slate-800">
                  <span>توزيع الإيرادات والمصاريف</span>
                  <span className="font-mono text-[11px]">إيراد ({revPct.toFixed(1)}%) | مصروف ({expPct.toFixed(1)}%)</span>
                </div>
                <div className="h-4 w-full rounded-full bg-slate-200 overflow-hidden flex">
                  <div className="bg-emerald-500 h-full transition-all" style={{ width: `${revPct}%` }} />
                  <div className="bg-rose-500 h-full transition-all" style={{ width: `${expPct}%` }} />
                </div>
              </div>

              {/* Ledger Table */}
              <div className="border border-slate-200 rounded-2xl overflow-x-auto">
                <div className="px-4 py-2.5 bg-slate-50 border-b font-black text-slate-800">دفتر الحركات (إيرادات ومصاريف)</div>
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                    <tr>
                      <th className="px-3 py-2.5 text-center">تاريخ</th>
                      <th className="px-3 py-2.5 text-start">نوع</th>
                      <th className="px-3 py-2.5 text-start">الرقم المرجعي</th>
                      <th className="px-3 py-2.5 text-start">الوصف</th>
                      <th className="px-3 py-2.5 text-center">حالة الدفع</th>
                      <th className="px-3 py-2.5 text-end">إيراد</th>
                      <th className="px-3 py-2.5 text-end">مصروف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgerRows.length === 0 ? (
                      <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد سجلات! أضف فواتير مشروع ومصاريف لعرض المقارنة هنا</td></tr>
                    ) : (
                      ledgerRows.map((row) => (
                        <tr key={row.id}>
                          <td className="px-3 py-2 text-center font-mono">{row.date}</td>
                          <td className="px-3 py-2 font-bold">{row.type}</td>
                          <td className="px-3 py-2 font-mono text-blue-700">{row.ref}</td>
                          <td className="px-3 py-2">{row.desc}</td>
                          <td className="px-3 py-2 text-center font-bold">{row.payStatus}</td>
                          <td className="px-3 py-2 text-end font-mono font-black text-emerald-700">{row.income > 0 ? formatMoney(row.income) : '—'}</td>
                          <td className="px-3 py-2 text-end font-mono font-black text-rose-600">{row.expense > 0 ? formatMoney(row.expense) : '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 9. إعدادات المشروع */}
        {detailTab === 'settings' && projSettingsDraft && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveAddonRecord('pm_projects', { ...proj, settings: projSettingsDraft });
              await logActivity(proj.id, `حدّث ${currentActorName} إعدادات وأذونات المشروع`);
              showToast('تم تحديث إعدادات المشروع بنجاح');
            }}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs max-w-2xl space-y-4 text-xs"
          >
            <h2 className="font-black text-base text-slate-900 border-b border-slate-100 pb-2">إعدادات المشروع — {proj.name}</h2>

            <div className="space-y-2">
              <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                <input type="checkbox" checked={projSettingsDraft.enableTimelog} onChange={(e) => setProjSettingsDraft({ ...projSettingsDraft, enableTimelog: e.target.checked })} />
                تمكين سجل الوقت (Time Log)
              </label>
              <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                <input type="checkbox" checked={projSettingsDraft.enableNotesDocs} onChange={(e) => setProjSettingsDraft({ ...projSettingsDraft, enableNotesDocs: e.target.checked })} />
                تمكين المستند والملاحظة
              </label>
              <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                <input type="checkbox" checked={projSettingsDraft.enableInvoice} onChange={(e) => setProjSettingsDraft({ ...projSettingsDraft, enableInvoice: e.target.checked })} />
                تمكين الفاتورة
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <div className="font-black text-slate-700 mb-1.5">عرض المهام:</div>
                <div className="flex gap-3">
                  <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                    <input type="radio" name="task_view" checked={projSettingsDraft.taskViewDefault === 'list'} onChange={() => setProjSettingsDraft({ ...projSettingsDraft, taskViewDefault: 'list' })} />
                    عرض المشاريع
                  </label>
                  <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                    <input type="radio" name="task_view" checked={projSettingsDraft.taskViewDefault === 'kanban'} onChange={() => setProjSettingsDraft({ ...projSettingsDraft, taskViewDefault: 'kanban' })} />
                    عرض التقدم
                  </label>
                </div>
              </div>
              <div>
                <label className="block font-black text-slate-700 mb-1">بادئة معرف المهمة *</label>
                <input required value={projSettingsDraft.taskIdPrefix} onChange={(e) => setProjSettingsDraft({ ...projSettingsDraft, taskIdPrefix: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="font-black text-slate-800">أذونات الأعضاء:</div>
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={projSettingsDraft.membersCrudTask} onChange={(e) => setProjSettingsDraft({ ...projSettingsDraft, membersCrudTask: e.target.checked })} />
                إضافة مهمة
              </label>
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={projSettingsDraft.membersCrudTimelog} onChange={(e) => setProjSettingsDraft({ ...projSettingsDraft, membersCrudTimelog: e.target.checked })} />
                إضافة سجل وقت
              </label>
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={projSettingsDraft.membersCrudNote} onChange={(e) => setProjSettingsDraft({ ...projSettingsDraft, membersCrudNote: e.target.checked })} />
                إضافة / تحرير / حذف المستند والملاحظة
              </label>
            </div>

            <button type="submit" className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">تحديث</button>
          </form>
        )}
      </div>
    );
  };

  // =========================================================================
  // GLOBAL TASK FILTERS FOR "مهامي" (/project/project-task)
  // =========================================================================
  const myFilteredTasks = useMemo(() => {
    return allPmTasks.filter((tk) => {
      if (taskFilterProject !== 'all' && tk.projectId !== taskFilterProject) return false;
      if (taskFilterAssignee !== 'all') {
        const mems = Array.isArray(tk.members) ? tk.members : [tk.assignedTo];
        if (!mems.includes(taskFilterAssignee) && tk.assignedTo !== taskFilterAssignee) return false;
      }
      if (taskViewMode === 'list' && taskFilterStatus !== 'all' && tk.status !== taskFilterStatus) return false;
      if (taskFilterPriority !== 'all' && tk.priority !== taskFilterPriority) return false;
      if (!matchesDateFilter(tk.dueDate, taskFilterDue, todayIso)) return false;
      if (taskSearch.trim()) {
        const q = taskSearch.trim().toLowerCase();
        if (!`${tk.subject} ${tk.projectName} ${tk.assignedTo} ${tk.taskCode || ''}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allPmTasks, taskFilterProject, taskFilterAssignee, taskViewMode, taskFilterStatus, taskFilterPriority, taskFilterDue, taskSearch, todayIso]);

  const customColGlobal = [1, 2, 3, 4].filter((idx) => Boolean(savedCustomLabels[`label${idx}`]?.trim()));

  // Filtered Time Logs for Reports
  const repFilteredTimeLogs = useMemo(() => {
    return allTimeLogs.filter((l) => {
      if (repUserFilter !== 'all' && l.userName !== repUserFilter) return false;
      if (repProjFilter !== 'all' && l.projectId !== repProjFilter) return false;
      const dt = String(l.startAt || '').slice(0, 10);
      if (repStartDate && dt && dt < repStartDate) return false;
      if (repEndDate && dt && dt > repEndDate) return false;
      return true;
    });
  }, [allTimeLogs, repUserFilter, repProjFilter, repStartDate, repEndDate]);

  return (
    <div className="space-y-4">
      {inspectedProject ? (
        renderProjectDetail(inspectedProject)
      ) : (
        <>
          {renderPmNavbar()}

          {/* =============================================================== */}
          {/* 1. مشاريع (PROJECTS LIST / KANBAN — /project/project)          */}
          {/* =============================================================== */}
          {pmTab === 'projects' && (
            <div className="space-y-4">
              {/* Subheader + KPI Status Strip + View Switcher */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 no-print">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-lg font-black text-slate-900">مشاريع</h1>
                    <p className="text-[11px] font-bold text-slate-500">جميع المشاريع ({filteredProjects.length})</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setPmViewMode('list')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${pmViewMode === 'list' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'}`}
                      >
                        <List className="w-3.5 h-3.5 inline me-1" /> عرض المشاريع
                      </button>
                      <button
                        type="button"
                        onClick={() => setPmViewMode('kanban')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${pmViewMode === 'kanban' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'}`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5 inline me-1" /> عرض التقدم
                      </button>
                    </div>
                  </div>
                </div>

                {/* Status Summary Count Pills */}
                <div className="flex flex-wrap gap-2">
                  {PM_STATUSES.map((st) => {
                    const count = allProjects.filter((p) => p.status === st.id).length;
                    const selected = pmStatusFilter === st.id && pmViewMode === 'list';
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setPmViewMode('list');
                          setPmStatusFilter(selected ? 'all' : st.id);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold cursor-pointer transition ${
                          selected ? 'ring-2 ring-blue-500 ' + st.pill : st.pill
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                        <span>{count}</span>
                        <span>{st.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Filter Strip */}
                <div className="border-t border-slate-100 pt-2.5">
                  <button type="button" onClick={() => setProjFilterOpen((p) => !p)} className="text-xs font-black text-slate-700 inline-flex items-center gap-1 cursor-pointer mb-2">
                    <Filter className="w-3.5 h-3.5 text-blue-600" /> التصفية {projFilterOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  {projFilterOpen && (
                    <div className="grid sm:grid-cols-3 gap-2 text-xs">
                      {pmViewMode === 'list' && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">الحالة:</label>
                          <select value={pmStatusFilter} onChange={(e) => setPmStatusFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                            <option value="all">كل</option>
                            {PM_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                          </select>
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">تاريخ الانتهاء:</label>
                        <select value={pmEndDateFilter} onChange={(e) => setPmEndDateFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                          <option value="all">كل</option>
                          <option value="overdue">فات الميعاد</option>
                          <option value="today">اليوم</option>
                          <option value="week">أقل من أسبوع واحد</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">الفئة:</label>
                        <select value={pmCatFilter} onChange={(e) => setPmCatFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                          <option value="all">كل</option>
                          {categoryNamesList.map((cn, idx) => <option key={idx} value={cn}>{cn}</option>)}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {pmViewMode === 'kanban' ? (
                /* 5-Column Kanban Board */
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {PM_STATUSES.map((st) => {
                    const colProjs = filteredProjects.filter((p) => p.status === st.id);
                    return (
                      <div
                        key={st.id}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={async () => {
                          if (dragItem?.type === 'project' && dragItem.record.status !== st.id) {
                            await saveAddonRecord('pm_projects', { ...dragItem.record, status: st.id });
                            await logActivity(dragItem.record.id, `غيّر ${currentActorName} حالة المشروع إلى "${st.label}"`);
                            setDragItem(null);
                            showToast(`تم نقل المشروع إلى ${st.label}`);
                          }
                        }}
                        className={`bg-slate-50 rounded-2xl border border-slate-200/80 border-t-4 ${st.topBar} p-3 space-y-2.5 min-h-[280px]`}
                      >
                        <div className="font-black text-xs text-slate-800 flex items-center justify-between">
                          <span>{st.label}</span>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-blue-700">{colProjs.length}</span>
                        </div>
                        {colProjs.map((p) => (
                          <div
                            key={p.id}
                            draggable
                            onDragStart={() => setDragItem({ type: 'project', record: p })}
                            onClick={() => openProjectDetail(p, 'overview')}
                            className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs space-y-1.5 text-xs cursor-pointer hover:border-blue-400"
                          >
                            <div className="font-black text-slate-900">{p.name}</div>
                            <div className="text-[11px] text-slate-500">{p.customerName || 'مشروع داخلي'} • {p.lead}</div>
                            <div className="text-[10px] font-mono text-blue-600">{p.startDate || '—'} → {p.endDate || 'مفتوح'}</div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ) : filteredProjects.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-3 shadow-xs">
                  <FolderKanban className="w-10 h-10 text-slate-300 mx-auto" />
                  <div className="text-sm font-black text-slate-600">المشاريع غير موجودة!</div>
                  {canProj('project.create') && (
                    <button type="button" onClick={() => handleOpenProjectModal(null)} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                      + مشروع جديد
                    </button>
                  )}
                </div>
              ) : (
                /* Cash Cloud Project Cards Grid */
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProjects.map((p) => {
                    const st = getStatusMeta(p.status);
                    const members = Array.isArray(p.members) ? p.members : [p.lead].filter(Boolean);
                    const openTasksCount = allPmTasks.filter((tk) => tk.projectId === p.id && tk.status !== 'منجز').length;
                    const menuOpen = openCardMenuId === p.id;

                    return (
                      <div key={p.id} className={`bg-white rounded-2xl border border-slate-200/80 border-t-4 ${st.topBar} p-4 shadow-xs flex flex-col justify-between gap-3 relative`}>
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openProjectDetail(p, 'overview')}
                              className="font-black text-sm text-slate-900 hover:text-blue-700 text-start cursor-pointer"
                            >
                              {p.name}
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${st.pill}`}>{st.label}</span>
                              <button
                                type="button"
                                onClick={() => setOpenCardMenuId(menuOpen ? null : p.id)}
                                className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                                title="خيار"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* 11-Action Cash Cloud Card Dropdown Menu */}
                          {menuOpen && (
                            <div className="absolute end-4 top-12 w-48 bg-white rounded-2xl shadow-2xl border border-slate-200 p-1.5 z-40 text-xs font-bold space-y-0.5">
                              {[
                                { label: 'فحص', icon: Eye, action: () => openProjectDetail(p, 'overview') },
                                ...(canProj('project.edit') ? [{ label: 'تعديل', icon: Edit3, action: () => handleOpenProjectModal(p) }] : []),
                                ...(canProj('project.delete') ? [{ label: 'حذف', icon: Trash2, action: () => handleDeleteProject(p), danger: true }] : []),
                                { label: 'نظرة عامة', icon: FolderKanban, action: () => openProjectDetail(p, 'overview') },
                                { label: 'أنشطة', icon: Activity, action: () => openProjectDetail(p, 'activities') },
                                { label: 'مهمة', icon: ListTodo, action: () => openProjectDetail(p, 'tasks') },
                                { label: 'سجلات الوقت', icon: Clock, action: () => openProjectDetail(p, 'time_log') },
                                { label: 'المستندات والملاحظات', icon: FileText, action: () => openProjectDetail(p, 'docs') },
                                { label: 'الفواتير', icon: Receipt, action: () => openProjectDetail(p, 'invoices') },
                                { label: 'المصاريف', icon: Tag, action: () => openProjectDetail(p, 'expenses') },
                                { label: 'إعدادات', icon: Settings, action: () => openProjectDetail(p, 'settings') },
                              ].map((mi, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={mi.action}
                                  className={`w-full text-start px-2.5 py-1.5 rounded-xl flex items-center gap-2 cursor-pointer ${mi.danger ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700'}`}
                                >
                                  <mi.icon className="w-3.5 h-3.5" />
                                  <span>{mi.label}</span>
                                </button>
                              ))}
                            </div>
                          )}

                          <div className="text-xs text-slate-600 space-y-1">
                            <div>إشراف: <b className="text-blue-700">{p.lead}</b></div>
                            {p.customerName && <div>العميل: <b className="text-slate-800">{p.customerName}</b></div>}
                            <div className="text-[11px] font-mono text-slate-500">
                              {p.startDate || '—'} → {p.endDate || 'مفتوح'}
                            </div>
                            {p.category && (
                              <div className="inline-block px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold">
                                {p.category}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="border-t border-slate-100 pt-2.5 flex items-center justify-between gap-2">
                          <div className="flex -space-x-1.5 space-x-reverse">
                            {members.slice(0, 5).map((m, idx) => (
                              <span
                                key={idx}
                                title={m}
                                className="w-6 h-6 rounded-full gradient-brand-rtl text-white border-2 border-white flex items-center justify-center text-[10px] font-black"
                              >
                                {String(m).trim().charAt(0)}
                              </span>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => openProjectDetail(p, 'tasks')}
                            className="text-[11px] font-extrabold text-blue-700 hover:underline cursor-pointer"
                          >
                            مهام نشطة: {openTasksCount}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* 2. مهامي (MY TASKS — /project/project-task)                     */}
          {/* =============================================================== */}
          {pmTab === 'my_tasks' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 no-print">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h1 className="text-lg font-black text-slate-900">مهامي بالمشاريع ({myFilteredTasks.length})</h1>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                      <button type="button" onClick={() => setTaskViewMode('list')} className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${taskViewMode === 'list' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'}`}>
                        <List className="w-3.5 h-3.5 inline me-1" /> عرض المشاريع
                      </button>
                      <button type="button" onClick={() => setTaskViewMode('kanban')} className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${taskViewMode === 'kanban' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'}`}>
                        <LayoutGrid className="w-3.5 h-3.5 inline me-1" /> عرض التقدم
                      </button>
                    </div>
                    {allProjects.length > 0 && (
                      <button type="button" onClick={() => openTaskModalFor(allProjects[0].id, null)} className="px-3.5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">
                        + إضافة مهمة
                      </button>
                    )}
                  </div>
                </div>

                {/* Collapsible 5-Filter Accordion التصفية */}
                <div className="border-t border-slate-100 pt-2.5">
                  <button type="button" onClick={() => setTaskFilterOpen((p) => !p)} className="text-xs font-black text-slate-700 inline-flex items-center gap-1 cursor-pointer mb-2">
                    <Filter className="w-3.5 h-3.5 text-blue-600" /> التصفية {taskFilterOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  {taskFilterOpen && (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
                      <select value={taskFilterProject} onChange={(e) => setTaskFilterProject(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                        <option value="all">إدارة المشاريع (PM): كل</option>
                        {allProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      <select value={taskFilterAssignee} onChange={(e) => setTaskFilterAssignee(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                        <option value="all">مخصص ل: كل</option>
                        {employees.map((em, i) => <option key={i} value={em}>{em}</option>)}
                      </select>
                      {taskViewMode === 'list' && (
                        <select value={taskFilterStatus} onChange={(e) => setTaskFilterStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                          <option value="all">الحالة: كل</option>
                          {PM_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                      )}
                      <select value={taskFilterPriority} onChange={(e) => setTaskFilterPriority(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                        <option value="all">أفضلية: كل</option>
                        {PM_PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                      </select>
                      <select value={taskFilterDue} onChange={(e) => setTaskFilterDue(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                        <option value="all">تاريخ الاستحقاق: كل</option>
                        <option value="overdue">فات الميعاد</option>
                        <option value="today">اليوم</option>
                        <option value="week">أقل من أسبوع واحد</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {taskViewMode === 'kanban' ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {PM_STATUSES.map((st) => {
                    const colTasks = myFilteredTasks.filter((tk) => tk.status === st.id);
                    return (
                      <div key={st.id} className={`bg-slate-50 rounded-2xl border border-slate-200/80 border-t-4 ${st.topBar} p-3 space-y-2.5 min-h-[260px]`}>
                        <div className="flex items-center justify-between text-xs font-black text-slate-800">
                          <span>{st.label}</span>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px]">{colTasks.length}</span>
                        </div>
                        {colTasks.map((tk) => (
                          <div key={tk.id} onClick={() => { setInspectTask(tk); setInspectDescDraft(tk.description || ''); }} className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs space-y-1 text-xs cursor-pointer hover:border-blue-400">
                            <div className="text-[10px] font-bold text-blue-700">{tk.projectName}</div>
                            <div className="font-black text-slate-900">{tk.taskCode || '#'} {tk.subject}</div>
                            <div className="text-[11px] text-slate-500 flex justify-between">
                              <span>{tk.assignedTo}</span>
                              <span className="font-mono">{tk.dueDate}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
                  <div className="p-3 border-b border-slate-100 flex flex-wrap justify-between gap-2 no-print">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                      <input value={taskSearch} onChange={(e) => setTaskSearch(e.target.value)} placeholder="بحث..." className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
                    </div>
                    <ExcelToolbar
                      filename="مهامي-بالمشاريع.xlsx"
                      headers={['إدارة المشاريع (PM)', 'موضوع', 'مخصص ل', 'أفضلية', 'تاريخ البدء', 'تاريخ الاستحقاق', 'الحالة', 'عين من']}
                      rows={myFilteredTasks.map((tk) => [tk.projectName, tk.subject, tk.assignedTo, tk.priority, tk.startDate, tk.dueDate, tk.status, tk.assignedBy || currentActorName])}
                    />
                  </div>
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                      <tr>
                        <th className="px-3 py-2.5 text-center">خيار</th>
                        <th className="px-3 py-2.5 text-start">إدارة المشاريع (PM)</th>
                        <th className="px-3 py-2.5 text-start">موضوع</th>
                        <th className="px-3 py-2.5 text-start">مخصص ل</th>
                        <th className="px-3 py-2.5 text-center">أفضلية</th>
                        <th className="px-3 py-2.5 text-center">تاريخ البدء</th>
                        <th className="px-3 py-2.5 text-center">تاريخ الاستحقاق</th>
                        <th className="px-3 py-2.5 text-center">الحالة</th>
                        <th className="px-3 py-2.5 text-start">عين من</th>
                        {customColGlobal.map((ci) => <th key={ci} className="px-3 py-2.5 text-start">{savedCustomLabels[`label${ci}`]}</th>)}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myFilteredTasks.length === 0 ? (
                        <tr><td colSpan={9 + customColGlobal.length} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد مهام مطابقة للتصفية الحالية</td></tr>
                      ) : (
                        myFilteredTasks.map((tk) => {
                          const st = getStatusMeta(tk.status);
                          const pr = getPriorityMeta(tk.priority);
                          return (
                            <tr key={tk.id}>
                              <td className="px-3 py-2.5 text-center">
                                <div className="inline-flex gap-1">
                                  <button type="button" onClick={() => { setInspectTask(tk); setInspectDescDraft(tk.description || ''); }} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                                  <button type="button" onClick={() => openTaskModalFor(tk.projectId, tk)} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                                  <button type="button" onClick={() => removeAddonRecord('pm_tasks', tk.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                                </div>
                              </td>
                              <td className="px-3 py-2.5 font-bold text-blue-700">{tk.projectName}</td>
                              <td className="px-3 py-2.5 font-extrabold">{tk.taskCode || '#'} {tk.subject}</td>
                              <td className="px-3 py-2.5">{tk.assignedTo}</td>
                              <td className="px-3 py-2.5 text-center"><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${pr.pill}`}>{pr.label}</span></td>
                              <td className="px-3 py-2.5 text-center font-mono">{tk.startDate}</td>
                              <td className="px-3 py-2.5 text-center font-mono">{tk.dueDate}</td>
                              <td className="px-3 py-2.5 text-center">
                                <button type="button" onClick={() => { setStatusModalTask(tk); setStatusDraft(tk.status); }} className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border cursor-pointer ${st.pill}`}>{st.label}</button>
                              </td>
                              <td className="px-3 py-2.5 text-slate-500">{tk.assignedBy || currentActorName}</td>
                              {customColGlobal.map((ci) => <td key={ci} className="px-3 py-2.5 text-slate-600">{tk[`custom${ci}`] || '—'}</td>)}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* 3. تقارير اضافية (HUB + 2 REPORTS)                              */}
          {/* =============================================================== */}
          {pmTab === 'reports' && (
            reportSubPage === 'hub' ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4 text-xs">
                <h1 className="text-lg font-black text-slate-900">تقارير المشروع</h1>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200 p-5 space-y-3 bg-slate-50/70">
                    <div className="flex items-center gap-2 font-black text-sm text-slate-900">
                      <Clock className="w-5 h-5 text-blue-600" />
                      تقرير سجل الوقت بواسطة الموظف
                    </div>
                    <p className="text-slate-500">عرض إجمالي ساعات العمل المسجلة لكل موظف عبر المشاريع خلال نطاق زمني محدد.</p>
                    <button type="button" onClick={() => setReportSubPage('employee_timelog')} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                      <Eye className="w-3.5 h-3.5" /> فحص
                    </button>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-5 space-y-3 bg-slate-50/70">
                    <div className="flex items-center gap-2 font-black text-sm text-slate-900">
                      <BarChart3 className="w-5 h-5 text-emerald-600" />
                      تقرير سجل الوقت حسب المشروع
                    </div>
                    <p className="text-slate-500">تحليل الساعات المستهلكة ومقارنتها على مستوى كل مشروع.</p>
                    <button type="button" onClick={() => setReportSubPage('project_timelog')} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer">
                      <Eye className="w-3.5 h-3.5" /> فحص
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 no-print">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setReportSubPage('hub')} className="px-3 py-1.5 rounded-xl bg-slate-100 font-extrabold inline-flex items-center gap-1 cursor-pointer">
                        <ArrowRight className="w-3.5 h-3.5" /> رجوع لتقارير المشروع
                      </button>
                      <h1 className="text-base font-black text-slate-900">
                        {reportSubPage === 'employee_timelog' ? 'تقارير اضافية / سجلات الوقت بواسطة الموظف' : 'تقارير اضافية / سجلات الوقت حسب المشروع'}
                      </h1>
                    </div>
                    <div className="flex items-center gap-2">
                      <ExcelToolbar
                        filename={`${reportSubPage}.xlsx`}
                        headers={['الموظف', 'المشروع', 'المهمة', 'من', 'إلى', 'ساعات العمل']}
                        rows={repFilteredTimeLogs.map((l) => [l.userName, l.projectName, l.taskTitle, l.startAt, l.endAt, formatHoursHHMM(l.hours)])}
                      />
                      <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                        <Printer className="w-3.5 h-3.5 inline me-1" /> طباعة
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                    {reportSubPage === 'employee_timelog' && (
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">المستخدم:</label>
                        <select value={repUserFilter} onChange={(e) => setRepUserFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                          <option value="all">الكل</option>
                          {employees.map((em, i) => <option key={i} value={em}>{em}</option>)}
                        </select>
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">إدارة المشاريع (PM):</label>
                      <select value={repProjFilter} onChange={(e) => setRepProjFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                        <option value="all">الكل</option>
                        {allProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">من تاريخ:</label>
                      <input type="date" value={repStartDate} onChange={(e) => setRepStartDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">إلى تاريخ:</label>
                      <input type="date" value={repEndDate} onChange={(e) => setRepEndDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
                  {repFilteredTimeLogs.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 font-black">لا توجد سجلات!</div>
                  ) : (
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                        <tr>
                          <th className="px-4 py-2.5 text-start">{reportSubPage === 'employee_timelog' ? 'الموظف' : 'المشروع'}</th>
                          <th className="px-4 py-2.5 text-start">{reportSubPage === 'employee_timelog' ? 'المشروع' : 'الموظف'}</th>
                          <th className="px-4 py-2.5 text-start">المهمة</th>
                          <th className="px-4 py-2.5 text-center">التاريخ</th>
                          <th className="px-4 py-2.5 text-center">إجمالي الساعات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {repFilteredTimeLogs.map((l) => (
                          <tr key={l.id}>
                            <td className="px-4 py-2.5 font-extrabold text-blue-700">{reportSubPage === 'employee_timelog' ? l.userName : l.projectName}</td>
                            <td className="px-4 py-2.5 font-bold">{reportSubPage === 'employee_timelog' ? l.projectName : l.userName}</td>
                            <td className="px-4 py-2.5">{l.taskTitle || 'عام'}</td>
                            <td className="px-4 py-2.5 text-center font-mono">{String(l.startAt || '').slice(0, 10)}</td>
                            <td className="px-4 py-2.5 text-center font-mono font-black text-indigo-700">{formatHoursHHMM(l.hours)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )
          )}

          {/* =============================================================== */}
          {/* 4. فئات المشروع (/taxonomies?type=project)                     */}
          {/* =============================================================== */}
          {pmTab === 'categories' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden text-xs">
              <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-lg font-black text-slate-900">فئات المشروع</h1>
                  <p className="text-[11px] font-bold text-slate-500">إدارة فئات المشروع ({allCategories.length})</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                    <input value={catSearch} onChange={(e) => setCatSearch(e.target.value)} placeholder="بحث..." className="ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
                  </div>
                  <ExcelToolbar
                    filename="فئات-المشاريع.xlsx"
                    headers={['فئة المشروع', 'الوصف']}
                    rows={allCategories.map((c) => [c.name, c.description || ''])}
                  />
                  <button
                    type="button"
                    onClick={() => { setEditingCatId(null); setCatForm({ name: '', description: '' }); setCatModal(true); }}
                    className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> + إضافة
                  </button>
                </div>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                  <tr>
                    <th className="px-4 py-3 text-start">فئة المشروع</th>
                    <th className="px-4 py-3 text-start">الوصف</th>
                    <th className="px-4 py-3 text-center">خيار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allCategories
                    .filter((c) => !catSearch.trim() || `${c.name} ${c.description || ''}`.toLowerCase().includes(catSearch.trim().toLowerCase()))
                    .map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-extrabold text-slate-900">{c.name}</td>
                        <td className="px-4 py-3 text-slate-600">{c.description || '—'}</td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex gap-1">
                            <button type="button" onClick={() => { setEditingCatId(c.id); setCatForm({ name: c.name, description: c.description || '' }); setCatModal(true); }} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => removeAddonRecord('pm_categories', c.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  {allCategories.length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-400 font-bold">لا توجد فئات مشاريع مضافة بعد — اضغط «+ إضافة»</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* =============================================================== */}
          {/* 5. الإعدادات (/project/settings — مسمى مخصص 1..4)               */}
          {/* =============================================================== */}
          {pmTab === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveAddonRecord('pm_custom_labels', { id: 'pm-labels-default', ...labelsDraft });
                showToast('تم حفظ إعدادات إدارة المشاريع');
              }}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs max-w-2xl space-y-3 text-xs"
            >
              <h1 className="text-lg font-black text-slate-900 border-b border-slate-100 pb-2">الإعدادات</h1>
              <div className="grid sm:grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((num) => (
                  <div key={num}>
                    <label className="block font-bold text-slate-700 mb-1">مسمى مخصص {num}</label>
                    <input
                      value={labelsDraft[`label${num}`] || ''}
                      onChange={(e) => setLabelsDraft({ ...labelsDraft, [`label${num}`]: e.target.value })}
                      placeholder={`مسمى مخصص ${num}`}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                ))}
              </div>
              <button type="submit" className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
            </form>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* MODALS SHARED ACROSS PM MODULE                                   */}
      {/* ================================================================= */}

      {/* Add / Edit Project Modal (إنشاء مشروع) */}
      {projModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs my-auto max-h-[92dvh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900">{editingProjId ? 'تعديل مشروع' : 'إنشاء مشروع'}</h3>
              <button type="button" onClick={() => setProjModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveProject} className="space-y-3">
              <div>
                <label className="block font-bold mb-1">الاسم / Name *</label>
                <input required placeholder="اسم المشروع *" value={projForm.name} onChange={(e) => setProjForm({ ...projForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold mb-1">الوصف:</label>
                <textarea rows={2} placeholder="الوصف التفصيلي للمشروع..." value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div className="grid sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">العميل:</label>
                  <select value={projForm.customerName} onChange={(e) => setProjForm({ ...projForm, customerName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    <option value="">يرجى الاختيار</option>
                    {customers.map((c) => <option key={c.id} value={c.name}>- {c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">الحالة *</label>
                  <select required value={projForm.status} onChange={(e) => setProjForm({ ...projForm, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    {PM_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">اشراف *</label>
                  <select required value={projForm.lead} onChange={(e) => setProjForm({ ...projForm, lead: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    {employees.map((e, i) => <option key={i} value={e}>{e}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">تاريخ البدء:</label>
                  <input type="date" value={projForm.startDate} onChange={(e) => setProjForm({ ...projForm, startDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block font-bold mb-1">تاريخ الانتهاء:</label>
                  <input type="date" value={projForm.endDate} onChange={(e) => setProjForm({ ...projForm, endDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>

              {/* Multi-select Members */}
              <div>
                <label className="block font-bold mb-1">الأعضاء *</label>
                <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                  {employees.map((em, i) => {
                    const checked = projForm.members.includes(em);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          setProjForm({
                            ...projForm,
                            members: checked ? projForm.members.filter((m) => m !== em) : [...projForm.members, em],
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${checked ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
                      >
                        {em}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multi-select Categories */}
              <div>
                <label className="block font-bold mb-1">الفئة:</label>
                <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                  {categoryNamesList.length === 0 ? (
                    <span className="text-slate-400">يمكنك إضافة فئات من تبويب «فئات المشروع»</span>
                  ) : (
                    categoryNamesList.map((cn, idx) => {
                      const checked = projForm.categories.includes(cn);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setProjForm({
                              ...projForm,
                              categories: checked ? projForm.categories.filter((c) => c !== cn) : [...projForm.categories, cn],
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${checked ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
                        >
                          {cn}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setProjModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Task Modal (إنشاء مهمة) */}
      {taskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[92dvh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base">{editingTaskId ? 'تعديل مهمة' : 'إنشاء مهمة'}</h3>
              <button type="button" onClick={() => setTaskModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveTask} className="space-y-3">
              <div>
                <label className="block font-bold mb-1">موضوع *</label>
                <input required placeholder="موضوع المهمة *" value={taskForm.subject} onChange={(e) => setTaskForm({ ...taskForm, subject: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold mb-1">الوصف:</label>
                <textarea rows={2} value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">تاريخ البدء:</label>
                  <input type="date" value={taskForm.startDate} onChange={(e) => setTaskForm({ ...taskForm, startDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block font-bold mb-1">تاريخ الاستحقاق:</label>
                  <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">أفضلية *</label>
                  <select required value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    {PM_PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">الحالة *</label>
                  <select required value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    {PM_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">الأعضاء *</label>
                <div className="flex flex-wrap gap-1.5 p-2 rounded-xl border border-slate-200 bg-slate-50">
                  {employees.map((em, i) => {
                    const checked = taskForm.members.includes(em);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setTaskForm({ ...taskForm, members: checked ? taskForm.members.filter((m) => m !== em) : [...taskForm.members, em] })}
                        className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${checked ? 'gradient-brand-rtl text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
                      >
                        {em}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <div key={num}>
                    <label className="block font-bold text-slate-500 mb-0.5">{savedCustomLabels[`label${num}`] || `حقل مخصص ${num}:`}</label>
                    <input value={taskForm[`custom${num}`]} onChange={(e) => setTaskForm({ ...taskForm, [`custom${num}`]: e.target.value })} className="w-full px-3 py-1.5 rounded-xl border border-slate-200" />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setTaskModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Status Modal (تغيير الوضع) */}
      {statusModalTask && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">تغيير الوضع — {statusModalTask.subject}</h3>
              <button type="button" onClick={() => setStatusModalTask(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-bold mb-1">الحالة *</label>
              <select value={statusDraft} onChange={(e) => setStatusDraft(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {PM_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStatusModalTask(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
              <button
                type="button"
                onClick={async () => {
                  await saveAddonRecord('pm_tasks', { ...statusModalTask, status: statusDraft });
                  await logActivity(statusModalTask.projectId, `غيّر ${currentActorName} وضع المهمة "${statusModalTask.subject}" إلى "${statusDraft}"`);
                  setStatusModalTask(null);
                  showToast('تم تحديث الحالة');
                }}
                className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer"
              >
                تحديث
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Task Detail Modal (/project/project-task/{id}) */}
      {inspectTask && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[92dvh] overflow-y-auto">
            <div className="flex flex-wrap justify-between items-start gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-base text-slate-900">{inspectTask.subject} ({inspectTask.taskCode || '#'})</h3>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">{inspectTask.projectName}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold ${getPriorityMeta(inspectTask.priority).pill}`}>{inspectTask.priority}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold border ${getStatusMeta(inspectTask.status).pill}`}>{inspectTask.status}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => { const tObj = inspectTask; setInspectTask(null); openTaskModalFor(tObj.projectId, tObj); }} className="px-3 py-1 rounded-xl bg-blue-50 text-blue-700 font-extrabold cursor-pointer">تعديل</button>
                <button type="button" onClick={() => setInspectTask(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
            </div>

            {/* Inline Description Edit */}
            <div className="space-y-2">
              <div className="font-black text-slate-800">الوصف</div>
              <textarea rows={2} value={inspectDescDraft} onChange={(e) => setInspectDescDraft(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" placeholder="أضف وصفاً تفصيلياً للمهمة..." />
              <button
                type="button"
                onClick={async () => {
                  const updated = { ...inspectTask, description: inspectDescDraft };
                  await saveAddonRecord('pm_tasks', updated);
                  setInspectTask(updated);
                  showToast('تم تحديث وصف المهمة');
                }}
                className="px-4 py-1.5 rounded-xl bg-slate-900 text-white font-extrabold cursor-pointer"
              >
                تحديث
              </button>
            </div>

            {/* Task Time Logs */}
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <div className="flex justify-between items-center">
                <div className="font-black text-slate-800">سجلات الوقت لهذه المهمة</div>
                <button type="button" onClick={() => handleOpenTimeLogModal(inspectTask.projectId, inspectTask, null)} className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 font-extrabold cursor-pointer">+ إضافة</button>
              </div>
              <div className="overflow-x-auto border rounded-xl">
                <table className="w-full text-[11px]">
                  <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                    <tr><th className="p-2">#</th><th className="p-2">وقت تاريخ البدء</th><th className="p-2">وقت تاريخ الانتهاء</th><th className="p-2">ساعة العمل</th><th className="p-2">المستخدم</th><th className="p-2">ملاحظة</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {allTimeLogs.filter((tl) => tl.taskId === inspectTask.id).map((tl, idx) => (
                      <tr key={tl.id}><td className="p-2">{idx + 1}</td><td className="p-2 font-mono">{String(tl.startAt).replace('T', ' ')}</td><td className="p-2 font-mono">{String(tl.endAt).replace('T', ' ')}</td><td className="p-2 font-mono font-bold">{formatHoursHHMM(tl.hours)}</td><td className="p-2">{tl.userName}</td><td className="p-2">{tl.note || '—'}</td></tr>
                    ))}
                    {allTimeLogs.filter((tl) => tl.taskId === inspectTask.id).length === 0 && (
                      <tr><td colSpan={6} className="p-4 text-center text-slate-400">لا توجد سجلات وقت على هذه المهمة</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Comments & File Upload */}
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <div className="font-black text-slate-800 flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-blue-600" /> أضف تعليق</div>
              <textarea rows={2} value={commentDraft} onChange={(e) => setCommentDraft(e.target.value)} placeholder="تعليق *..." className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>{commentFileName || 'تحميل الملف / تحميل المستند'}</span>
                  <input type="file" className="hidden" onChange={(e) => setCommentFileName(e.target.files?.[0]?.name || '')} />
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    if (!commentDraft.trim() && !commentFileName) return;
                    await saveAddonRecord('pm_task_comments', {
                      id: `pmcm-${Date.now()}`,
                      taskId: inspectTask.id,
                      projectId: inspectTask.projectId,
                      author: currentActorName,
                      text: commentDraft.trim(),
                      fileName: commentFileName,
                      createdAtLabel: nowStamp(),
                    });
                    await logActivity(inspectTask.projectId, `علّق ${currentActorName} على المهمة "${inspectTask.subject}"`);
                    setCommentDraft('');
                    setCommentFileName('');
                    showToast('تم حفظ التعليق');
                  }}
                  className="px-4 py-1.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer"
                >
                  حفظ التعليق
                </button>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {allTaskComments.filter((cm) => cm.taskId === inspectTask.id).map((cm) => (
                  <div key={cm.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex justify-between text-[10px] text-slate-400 font-bold"><span>{cm.author}</span><span>{cm.createdAtLabel}</span></div>
                    <div className="font-bold text-slate-800 mt-0.5">{cm.text}</div>
                    {cm.fileName && <div className="text-[10px] text-blue-700 font-bold mt-0.5">📎 {cm.fileName}</div>}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setInspectTask(null)} className="px-5 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Time Log Modal (إضافة سجل وقت) */}
      {timeLogModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">إضافة سجل وقت</h3>
              <button type="button" onClick={() => setTimeLogModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveTimeLog} className="space-y-3">
              <div>
                <label className="block font-bold mb-1">مهمة:</label>
                <select value={timeLogForm.taskId} onChange={(e) => setTimeLogForm({ ...timeLogForm, taskId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="">عام / بدون مهمة محددة</option>
                  {allPmTasks.filter((tk) => tk.projectId === timeLogTargetProjId).map((tk) => (
                    <option key={tk.id} value={tk.id}>{tk.taskCode || '#'} {tk.subject}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">وقت تاريخ البدء *</label>
                  <input required type="datetime-local" value={timeLogForm.startAt} onChange={(e) => setTimeLogForm({ ...timeLogForm, startAt: e.target.value })} className="w-full px-2 py-2 rounded-xl border border-slate-200 font-mono" />
                </div>
                <div>
                  <label className="block font-bold mb-1">وقت تاريخ الانتهاء *</label>
                  <input required type="datetime-local" value={timeLogForm.endAt} onChange={(e) => setTimeLogForm({ ...timeLogForm, endAt: e.target.value })} className="w-full px-2 py-2 rounded-xl border border-slate-200 font-mono" />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">المستخدم *</label>
                <select required value={timeLogForm.userName} onChange={(e) => setTimeLogForm({ ...timeLogForm, userName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {employees.map((e, i) => <option key={i} value={e}>{e}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">ملاحظة:</label>
                <textarea rows={2} value={timeLogForm.note} onChange={(e) => setTimeLogForm({ ...timeLogForm, note: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setTimeLogModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Note & Document Modal (اضف ملاحظة) */}
      {docModal && inspectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingDocId ? 'تعديل الملاحظة / المستند' : 'اضف ملاحظة'}</h3>
              <button type="button" onClick={() => setDocModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!docForm.title.trim()) return;
                const existing = editingDocId ? allPmDocs.find((d) => d.id === editingDocId) : null;
                await saveAddonRecord('pm_docs', {
                  ...(existing || {}),
                  id: editingDocId || `pmd-${Date.now()}`,
                  projectId: inspectedProject.id,
                  title: docForm.title.trim(),
                  description: docForm.description || '',
                  content: docForm.description || '',
                  fileName: docForm.fileName || '',
                  isPrivate: Boolean(docForm.isPrivate),
                  addedBy: existing?.addedBy || currentActorName,
                  date: existing?.date || todayIso,
                  updatedAt: todayIso,
                });
                await logActivity(inspectedProject.id, `${editingDocId ? 'عدّل' : 'أضاف'} ${currentActorName} مستند/ملاحظة "${docForm.title.trim()}"`);
                setDocModal(false);
                showToast('تم حفظ المستند / الملاحظة');
              }}
              className="space-y-3"
            >
              <div>
                <label className="block font-bold mb-1">عنوان *</label>
                <input required value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold mb-1">الوصف:</label>
                <textarea rows={3} value={docForm.description} onChange={(e) => setDocForm({ ...docForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold mb-1">مستندات:</label>
                <label className="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-600 font-bold cursor-pointer hover:border-blue-400">
                  <Paperclip className="w-4 h-4 text-blue-600" />
                  <span>{docForm.fileName || 'اضغط لرفع مستند أو ملف (PDF / صورة / عقد)'}</span>
                  <input type="file" className="hidden" onChange={(e) => setDocForm({ ...docForm, fileName: e.target.files?.[0]?.name || '' })} />
                </label>
              </div>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input type="checkbox" checked={docForm.isPrivate} onChange={(e) => setDocForm({ ...docForm, isPrivate: e.target.checked })} />
                خاص؟ (مرئي للمشرفين والمدير فقط)
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDocModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Document / Note Modal */}
      {inspectDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-black text-base">{inspectDoc.title}</h3>
              <button type="button" onClick={() => setInspectDoc(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border text-slate-700 whitespace-pre-wrap">{inspectDoc.description || inspectDoc.content || 'لا يوجد نص'}</div>
            {inspectDoc.fileName && <div className="text-blue-700 font-bold">📎 المرفق: {inspectDoc.fileName}</div>}
            <div className="text-[11px] text-slate-400">أضيفت بواسطة: {inspectDoc.addedBy} • {inspectDoc.date}</div>
          </div>
        </div>
      )}

      {/* Add Project Expense Modal (اضافة مصروف) */}
      {expModal && inspectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[92dvh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">اضافة مصروف — {inspectedProject.name}</h3>
              <button type="button" onClick={() => setExpModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const amt = Number(expForm.amount || 0);
                if (amt <= 0) return;
                await saveExpense({
                  id: `pexp-${Date.now()}`,
                  date: expForm.date || todayIso,
                  projectId: inspectedProject.id,
                  category: `مصاريف مشروع - ${inspectedProject.name}`,
                  branch: expForm.branch || branchOptions[0],
                  amount: amt,
                  paidAmount: Number(expForm.paidAmount || amt),
                  paymentMethod: expForm.paymentMethod,
                  note: expForm.reason || inspectedProject.name,
                });
                await logActivity(inspectedProject.id, `سجّل ${currentActorName} مصروف مشروع (${expForm.reason || 'عام'}) بقيمة ${formatMoney(amt)}`);
                setExpModal(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block font-bold mb-1">فئة المصروف (فئة تلقائية - غير قابلة للتعديل):</label>
                <input readOnly value={`مصاريف مشروع - ${inspectedProject.name}`} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 font-bold text-slate-600" />
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">الفرع *</label>
                  <select value={expForm.branch} onChange={(e) => setExpForm({ ...expForm, branch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                    {branchOptions.map((b, i) => <option key={i} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">تاريخ *</label>
                  <input required type="date" value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">سبب الصرف:</label>
                  <input placeholder="البند / سبب الصرف" value={expForm.reason} onChange={(e) => setExpForm({ ...expForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block font-bold mb-1">المبلغ *</label>
                  <input required type="number" step="0.01" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="font-black text-slate-800">إضافة صرف:</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold mb-1">المبلغ المدفوع *</label>
                    <input type="number" step="0.01" placeholder={expForm.amount || '0'} value={expForm.paidAmount} onChange={(e) => setExpForm({ ...expForm, paidAmount: e.target.value })} className="w-full px-3 py-1.5 rounded-xl border border-slate-200 font-mono bg-white" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">طريقة الدفع *</label>
                    <select value={expForm.paymentMethod} onChange={(e) => setExpForm({ ...expForm, paymentMethod: e.target.value })} className="w-full px-3 py-1.5 rounded-xl border border-slate-200 font-bold bg-white">
                      {EXPENSE_PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                    </select>
                  </div>
                </div>
                <input placeholder="ملاحظة الدفع" value={expForm.paymentNote} onChange={(e) => setExpForm({ ...expForm, paymentNote: e.target.value })} className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white" />
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setExpModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Project Category Modal (إضافة فئة مشروع) */}
      {catModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-black text-base">{editingCatId ? 'تعديل فئة المشروع' : 'إضافة'}</h3>
              <button type="button" onClick={() => setCatModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!catForm.name.trim()) return;
                await saveAddonRecord('pm_categories', {
                  id: editingCatId || `pmc-${Date.now()}`,
                  name: catForm.name.trim(),
                  description: catForm.description || '',
                });
                setCatModal(false);
                showToast('تم حفظ فئة المشروع');
              }}
              className="space-y-3"
            >
              <div>
                <label className="block font-bold mb-1">فئة المشروع *</label>
                <input required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold mb-1">الوصف:</label>
                <textarea rows={3} value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCatModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-extrabold cursor-pointer">إغلاق</button>
                <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tutorial Modal (شرح القسم) */}
      {showTutorialModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-5 shadow-2xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-black text-base flex items-center gap-2"><PlayCircle className="w-5 h-5 text-emerald-600" /> شرح قسم إدارة المشاريع (PM)</h3>
              <button type="button" onClick={() => setShowTutorialModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="aspect-video rounded-2xl overflow-hidden bg-slate-900">
              <iframe
                src="https://www.youtube.com/embed/-vvLtRbhnv4"
                title="شرح إدارة المشاريع"
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {/* Print Preview Invoice Receipt Modal */}
      {previewInvoice && (
        <InvoiceReceiptModal
          invoice={previewInvoice}
          onClose={() => setPreviewInvoice(null)}
        />
      )}
    </div>
  );
}
