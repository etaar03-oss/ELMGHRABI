import React, { useState, useMemo } from 'react';
import {
  Users,
  Clock,
  Wallet,
  Banknote,
  CalendarOff,
  Award,
  Plus,
  Trash2,
  Printer,
  Download,
  CheckCircle2,
  XCircle,
  LogIn,
  LogOut,
  Search,
  Pencil,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar, downloadExcelCsv } from '../components/ExcelToolbar';
import { hasMultiBranchEntitlement } from '../utils/branchAccess';

export function HrPayrollPage() {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    staffMembers,
    settings,
    plans,
    user,
    isSuperAdmin,
    hasPermission,
    saveExpense,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const [activeTab, setActiveTab] = useState('payroll'); // employees | attendance | advances | adjustments | payroll | leaves
  const todayStr = new Date().toISOString().slice(0, 10);
  const currentMonth = todayStr.slice(0, 7);

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [attendanceDate, setAttendanceDate] = useState(todayStr);
  const [searchQ, setSearchQ] = useState('');

  // Persisted HR records in Firebase under addonData.hr_*
  const hrEmployees = addonData?.hr_employees || [];
  const attendanceLogs = addonData?.hr_attendance || [];
  const advances = addonData?.hr_advances || [];
  const adjustments = addonData?.hr_adjustments || [];
  const payrollPayments = addonData?.hr_payroll || [];
  const leaves = addonData?.hr_leaves || [];

  // Merge staffMembers that don't yet have an HR profile? Keep hrEmployees primary + quick import from staffMembers
  const employees = hrEmployees;

  // --- Modals & Forms ---
  const [showEmpModal, setShowEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({
    name: '',
    jobTitle: '',
    department: 'المبيعات',
    phone: '',
    nationalId: '',
    hireDate: todayStr,
    baseSalary: '',
    shiftStart: '09:00',
    shiftEnd: '17:00',
    status: 'active',
  });

  const [advForm, setAdvForm] = useState({
    employeeId: '',
    amount: '',
    date: todayStr,
    month: currentMonth,
    method: 'الخزينة الرئيسية (كاش)',
    note: '',
    recordAsExpense: true,
  });

  const [adjForm, setAdjForm] = useState({
    employeeId: '',
    type: 'bonus', // 'bonus' | 'deduction'
    amount: '',
    date: todayStr,
    month: currentMonth,
    reason: '',
  });

  const [leaveForm, setLeaveForm] = useState({
    employeeId: '',
    leaveType: 'إجازة سنوية',
    fromDate: todayStr,
    toDate: todayStr,
    paid: true,
    status: 'approved',
    note: '',
  });

  const [payslipPreview, setPayslipPreview] = useState(null);
  const [branchFilter, setBranchFilter] = useState('all');

  const hasMultiBranchInPlan = hasMultiBranchEntitlement({ settings, plans, isSuperAdmin });

  const branchesList = useMemo(() => {
    const mainNm = String(settings?.branchName || 'الفرع الرئيسي').trim();
    if (!hasMultiBranchInPlan) {
      return [user?.branch || mainNm || 'الفرع الرئيسي'];
    }
    const list = [];
    const seen = new Set();
    const saved = Array.isArray(addonData?.branches) ? addonData.branches : [];
    if (saved.length > 0) {
      saved.forEach((b) => {
        const nm = String(b?.name || '').trim();
        if (nm && b?.active !== false && !seen.has(nm)) {
          seen.add(nm);
          list.push(nm);
        }
      });
    }
    if (list.length === 0 && mainNm) {
      list.push(mainNm);
    }
    return list;
  }, [hasMultiBranchInPlan, addonData?.branches, settings?.branchName, user?.branch]);

  const hasMultipleBranches = Boolean(hasMultiBranchInPlan && branchesList.length > 1);

  // --- Employee CRUD ---
  const openNewEmpModal = () => {
    setEditingEmp(null);
    setEmpForm({
      name: '',
      jobTitle: '',
      department: 'المبيعات',
      branch: branchesList[0] || '',
      phone: '',
      nationalId: '',
      hireDate: todayStr,
      baseSalary: '',
      shiftStart: '09:00',
      shiftEnd: '17:00',
      status: 'active',
    });
    setShowEmpModal(true);
  };

  const openEditEmpModal = (emp) => {
    setEditingEmp(emp);
    setEmpForm({
      name: emp.name || '',
      jobTitle: emp.jobTitle || '',
      department: emp.department || 'المبيعات',
      branch: emp.branch || branchesList[0] || '',
      phone: emp.phone || '',
      nationalId: emp.nationalId || '',
      hireDate: emp.hireDate || todayStr,
      baseSalary: String(emp.baseSalary || ''),
      shiftStart: emp.shiftStart || '09:00',
      shiftEnd: emp.shiftEnd || '17:00',
      status: emp.status || 'active',
    });
    setShowEmpModal(true);
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    if (!empForm.name.trim()) return;
    const resolvedBranch = hasMultipleBranches
      ? empForm.branch || branchesList[0] || ''
      : branchesList[0] || empForm.branch || '';
    const payload = {
      id: editingEmp?.id || `emp-${Date.now()}`,
      ...empForm,
      branch: resolvedBranch,
      baseSalary: Number(empForm.baseSalary || 0),
    };
    await saveAddonRecord('hr_employees', payload);
    setShowEmpModal(false);
    showToast(editingEmp ? t('تم تحديث بيانات الموظف', 'Employee updated') : t('تمت إضافة الموظف بنجاح', 'Employee added'));
  };

  const importFromStaffAccounts = async () => {
    if (!staffMembers || staffMembers.length === 0) {
      showToast(t('لا توجد حسابات موظفين إضافية للاستيراد', 'No staff accounts to import'), 'info');
      return;
    }
    let count = 0;
    for (const st of staffMembers) {
      const exists = employees.some(
        (e) => (e.name || '').trim() === (st.name || '').trim() || (st.email && e.email === st.email)
      );
      if (!exists) {
        const staffBranch =
          (Array.isArray(st.allowedBranches) && st.allowedBranches[0]) ||
          st.branch ||
          branchesList[0] ||
          '';
        await saveAddonRecord('hr_employees', {
          id: `emp-${st.id || Date.now()}-${count}`,
          name: st.name || st.email,
          email: st.email || '',
          jobTitle: st.roleName || 'موظف',
          department: 'التشغيل',
          branch: staffBranch,
          phone: '',
          hireDate: todayStr,
          baseSalary: 5000,
          shiftStart: '09:00',
          shiftEnd: '17:00',
          status: 'active',
        });
        count++;
      }
    }
    showToast(
      count > 0
        ? t(`تم استيراد ${count} موظف بنجاح`, `Imported ${count} staff members`)
        : t('جميع الموظفين مضافون مسبقاً', 'All staff already imported')
    );
  };

  // --- Attendance Actions (Check-In / Check-Out / Absent / Late / Leave) ---
  const nowHHMM = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const calcHoursDiff = (startStr, endStr) => {
    if (!startStr || !endStr) return 0;
    const [sh, sm] = startStr.split(':').map(Number);
    const [eh, em] = endStr.split(':').map(Number);
    const diffMin = eh * 60 + em - (sh * 60 + sm);
    return diffMin > 0 ? Math.round((diffMin / 60) * 10) / 10 : 0;
  };

  const getAttendanceFor = (empId, date) =>
    attendanceLogs.find((a) => a.employeeId === empId && a.date === date);

  const markAttendance = async (emp, patch) => {
    const existing = getAttendanceFor(emp.id, attendanceDate);
    const checkIn = patch.checkIn !== undefined ? patch.checkIn : existing?.checkIn || '';
    const checkOut = patch.checkOut !== undefined ? patch.checkOut : existing?.checkOut || '';
    const hours = checkIn && checkOut ? calcHoursDiff(checkIn, checkOut) : existing?.hours || 0;
    const record = {
      id: existing?.id || `att-${emp.id}-${attendanceDate}`,
      employeeId: emp.id,
      employeeName: emp.name,
      date: attendanceDate,
      month: attendanceDate.slice(0, 7),
      status: patch.status || existing?.status || 'present',
      checkIn,
      checkOut,
      hours,
      note: patch.note !== undefined ? patch.note : existing?.note || '',
    };
    await saveAddonRecord('hr_attendance', record);
  };

  // --- Advances CRUD ---
  const handleAddAdvance = async (e) => {
    e.preventDefault();
    const emp = employees.find((x) => x.id === advForm.employeeId);
    if (!emp || !Number(advForm.amount)) {
      showToast(t('اختر الموظف وأدخل مبلغ السلفة', 'Select employee and amount'), 'info');
      return;
    }
    const payload = {
      id: `adv-${Date.now()}`,
      employeeId: emp.id,
      employeeName: emp.name,
      amount: Number(advForm.amount),
      date: advForm.date,
      month: advForm.month,
      method: advForm.method,
      note: advForm.note,
      status: 'pending_deduction',
    };
    await saveAddonRecord('hr_advances', payload);
    if (advForm.recordAsExpense) {
      await saveExpense({
        category: 'سلف ورواتب الموظفين',
        description: `سلفة للموظف: ${emp.name}${advForm.note ? ` — ${advForm.note}` : ''}`,
        amount: Number(advForm.amount),
        date: advForm.date,
        paymentMethod: advForm.method,
      });
    }
    setAdvForm((p) => ({ ...p, amount: '', note: '' }));
    showToast(t(`تم صرف سلفة بقيمة ${formatMoney(payload.amount)} للموظف ${emp.name}`, 'Advance recorded'));
  };

  // --- Bonuses & Deductions CRUD ---
  const handleAddAdjustment = async (e) => {
    e.preventDefault();
    const emp = employees.find((x) => x.id === adjForm.employeeId);
    if (!emp || !Number(adjForm.amount)) {
      showToast(t('اختر الموظف وأدخل القيمة', 'Select employee and amount'), 'info');
      return;
    }
    await saveAddonRecord('hr_adjustments', {
      id: `adj-${Date.now()}`,
      employeeId: emp.id,
      employeeName: emp.name,
      type: adjForm.type,
      amount: Number(adjForm.amount),
      date: adjForm.date,
      month: adjForm.month,
      reason: adjForm.reason || (adjForm.type === 'bonus' ? 'حافز أداء' : 'خصم إداري'),
    });
    setAdjForm((p) => ({ ...p, amount: '', reason: '' }));
    showToast(adjForm.type === 'bonus' ? t('تمت إضافة الحافز بنجاح', 'Bonus added') : t('تم تسجيل الخصم بنجاح', 'Deduction added'));
  };

  // --- Leaves CRUD ---
  const handleAddLeave = async (e) => {
    e.preventDefault();
    const emp = employees.find((x) => x.id === leaveForm.employeeId);
    if (!emp) {
      showToast(t('اختر الموظف أولاً', 'Select employee first'), 'info');
      return;
    }
    const d1 = new Date(leaveForm.fromDate);
    const d2 = new Date(leaveForm.toDate);
    const days = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
    await saveAddonRecord('hr_leaves', {
      id: `lv-${Date.now()}`,
      employeeId: emp.id,
      employeeName: emp.name,
      ...leaveForm,
      days,
    });
    setLeaveForm((p) => ({ ...p, note: '' }));
    showToast(t('تم تسجيل الإجازة بنجاح', 'Leave saved'));
  };

  // --- Monthly Payroll Calculation per Employee ---
  const payrollRows = useMemo(() => {
    return employees.map((emp) => {
      const base = Number(emp.baseSalary || 0);
      const dailyRate = base / 30;
      const empAtt = attendanceLogs.filter(
        (a) => a.employeeId === emp.id && (a.month === selectedMonth || (a.date || '').startsWith(selectedMonth))
      );
      const presentDays = empAtt.filter((a) => a.status === 'present' || a.status === 'late').length;
      const absentDays = empAtt.filter((a) => a.status === 'absent').length;
      const lateDays = empAtt.filter((a) => a.status === 'late').length;
      const leaveDays = empAtt.filter((a) => a.status === 'leave').length;
      const totalHours = Math.round(empAtt.reduce((s, a) => s + Number(a.hours || 0), 0) * 10) / 10;

      const absenceDeduction = Math.round(absentDays * dailyRate * 100) / 100;

      const empAdvances = advances
        .filter((a) => a.employeeId === emp.id && (a.month === selectedMonth || (a.date || '').startsWith(selectedMonth)))
        .reduce((s, a) => s + Number(a.amount || 0), 0);

      const empBonuses = adjustments
        .filter((a) => a.employeeId === emp.id && a.type === 'bonus' && (a.month === selectedMonth || (a.date || '').startsWith(selectedMonth)))
        .reduce((s, a) => s + Number(a.amount || 0), 0);

      const empDeductions = adjustments
        .filter((a) => a.employeeId === emp.id && a.type === 'deduction' && (a.month === selectedMonth || (a.date || '').startsWith(selectedMonth)))
        .reduce((s, a) => s + Number(a.amount || 0), 0);

      const netSalary = Math.max(
        0,
        Math.round((base + empBonuses - absenceDeduction - empDeductions - empAdvances) * 100) / 100
      );

      const paidRec = payrollPayments.find(
        (p) => p.employeeId === emp.id && p.month === selectedMonth
      );

      return {
        emp,
        base,
        presentDays,
        absentDays,
        lateDays,
        leaveDays,
        totalHours,
        absenceDeduction,
        empBonuses,
        empDeductions,
        empAdvances,
        netSalary,
        paidRec,
      };
    });
  }, [employees, attendanceLogs, advances, adjustments, payrollPayments, selectedMonth]);

  const handlePaySalary = async (row) => {
    const rec = {
      id: `pay-${row.emp.id}-${selectedMonth}`,
      employeeId: row.emp.id,
      employeeName: row.emp.name,
      month: selectedMonth,
      baseSalary: row.base,
      bonuses: row.empBonuses,
      absenceDeduction: row.absenceDeduction,
      deductions: row.empDeductions,
      advances: row.empAdvances,
      netPaid: row.netSalary,
      paidDate: todayStr,
      method: 'الخزينة الرئيسية (كاش)',
    };
    await saveAddonRecord('hr_payroll', rec);
    await saveExpense({
      category: 'رواتب وأجور الموظفين',
      description: `صرف راتب شهر ${selectedMonth} — ${row.emp.name}`,
      amount: row.netSalary,
      date: todayStr,
      paymentMethod: 'نقدي',
    });
    showToast(t(`تم صرف راتب ${row.emp.name} (${formatMoney(row.netSalary)}) وتسجيله في المصاريف`, 'Salary disbursed!'));
    setPayslipPreview(row);
  };

  // --- Print Payslip (A5 / Thermal friendly) ---
  const printPayslip = (row) => {
    const win = window.open('', '_blank', 'width=520,height=680');
    if (!win) return;
    win.document.write(`
      <!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>قسيمة راتب - ${row.emp.name} - ${selectedMonth}</title>
      <style>
        body { font-family: Tahoma, Arial, sans-serif; padding: 20px; color: #0f172a; background: #fff; }
        .box { border: 2px solid #0f172a; border-radius: 14px; padding: 20px; max-width: 440px; margin: auto; }
        .center { text-align: center; }
        h2 { margin: 0 0 4px; font-size: 18px; }
        .sub { font-size: 12px; color: #64748b; margin-bottom: 14px; }
        .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #cbd5e1; font-size: 13px; }
        .net { background: #ecfdf5; border: 2px solid #059669; border-radius: 10px; padding: 10px 14px; margin-top: 12px; display: flex; justify-content: space-between; font-size: 16px; font-weight: 900; color: #065f46; }
        .sigs { display: flex; justify-content: space-between; margin-top: 32px; font-size: 12px; color: #475569; }
      </style></head><body>
      <div class="box">
        <div class="center">
          <h2>${settings.businessName || 'المغــــــربي كلاود'}</h2>
          <div class="sub">قسيمة قبض راتب شهري — شهر ${selectedMonth}</div>
        </div>
        <div class="row"><span>اسم الموظف:</span><b>${row.emp.name}</b></div>
        <div class="row"><span>الوظيفة / القسم:</span><b>${row.emp.jobTitle || '—'} (${row.emp.department || '—'})</b></div>
        <div class="row"><span>أيام الحضور / الغياب:</span><b>${row.presentDays} حضور / ${row.absentDays} غياب</b></div>
        <div class="row"><span>الراتب الأساسي:</span><b>${formatMoney(row.base)}</b></div>
        <div class="row"><span>الحوافز والإضافي (+):</span><b style="color:#059669">+ ${formatMoney(row.empBonuses)}</b></div>
        <div class="row"><span>خصم الغياب (-):</span><b style="color:#e11d48">- ${formatMoney(row.absenceDeduction)}</b></div>
        <div class="row"><span>الخصومات والجزاءات (-):</span><b style="color:#e11d48">- ${formatMoney(row.empDeductions)}</b></div>
        <div class="row"><span>السلف المسحوبة (-):</span><b style="color:#d97706">- ${formatMoney(row.empAdvances)}</b></div>
        <div class="net"><span>صافي الراتب المستحق (القبض):</span><span>${formatMoney(row.netSalary)}</span></div>
        <div class="row"><span>القائم بالطباعة:</span><b>${user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير'}</b></div>
        <div class="sigs">
          <div>توقيع المستلم: .................</div>
          <div>اعتماد المدير: .................</div>
        </div>
      </div>
      <script>window.onload = () => setTimeout(() => window.print(), 300);</script>
      </body></html>
    `);
    win.document.close();
  };

  const exportPayrollCsv = () => {
    const headers = ['الموظف', 'الوظيفة', 'الراتب الأساسي', 'أيام الحضور', 'أيام الغياب', 'خصم الغياب', 'الحوافز', 'الخصومات', 'السلف', 'صافي القبض', 'الحالة'];
    const rows = payrollRows.map((r) => [
      r.emp.name,
      r.emp.jobTitle || '',
      r.base,
      r.presentDays,
      r.absentDays,
      r.absenceDeduction,
      r.empBonuses,
      r.empDeductions,
      r.empAdvances,
      r.netSalary,
      r.paidRec ? 'تم القبض' : 'مستحق',
    ]);
    downloadExcelCsv({ headers, rows, filename: `ELMGHRABI-Payroll-${selectedMonth}.xlsx`, sheetName: 'كشف الرواتب' });
  };

  // --- Top KPIs ---
  const todayPresentCount = attendanceLogs.filter(
    (a) => a.date === todayStr && (a.status === 'present' || a.status === 'late')
  ).length;
  const todayAbsentCount = attendanceLogs.filter(
    (a) => a.date === todayStr && a.status === 'absent'
  ).length;
  const monthAdvancesTotal = advances
    .filter((a) => a.month === selectedMonth || (a.date || '').startsWith(selectedMonth))
    .reduce((s, a) => s + Number(a.amount || 0), 0);
  const totalNetPayroll = payrollRows.reduce((s, r) => s + r.netSalary, 0);
  const totalDisbursedPayroll = payrollRows
    .filter((r) => Boolean(r.paidRec))
    .reduce((s, r) => s + Number(r.paidRec.netPaid || r.netSalary), 0);

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl gradient-brand-rtl text-white flex items-center justify-center shadow-sm">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900">
                {t('شؤون الموظفين والرواتب (HR & Payroll)', 'HR, Attendance & Payroll')}
              </h1>
              <p className="text-[11px] text-slate-500 font-bold">
                {t('إدارة كاملة للموظفين، الرواتب، القبض، السلف، الحوافز والخصومات، الحضور والانصراف، والغياب والإجازات', 'Complete staff management, salaries, advances, attendance & leaves')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
              <span className="font-bold text-slate-500">{t('الشهر:', 'Month:')}</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent font-mono font-extrabold text-slate-800 outline-none"
              />
            </div>
            <button
              type="button"
              onClick={openNewEmpModal}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t('إضافة موظف جديد', 'Add Employee')}
            </button>
          </div>
        </div>

        {/* 6 Main Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {[
            { id: 'payroll', label: t('كشف الرواتب والقبض', 'Payroll & Disbursement'), icon: Banknote },
            { id: 'attendance', label: t('الحضور والانصراف والغياب', 'Attendance & Absence'), icon: Clock },
            { id: 'advances', label: t('السلف والقروض', 'Advances'), icon: Wallet },
            { id: 'adjustments', label: t('الحوافز والخصومات', 'Bonuses & Deductions'), icon: Award },
            { id: 'employees', label: t('ملفات الموظفين', 'Employees'), icon: Users },
            { id: 'leaves', label: t('الإجازات', 'Leaves'), icon: CalendarOff },
          ].map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setActiveTab(tb.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                  activeTab === tb.id
                    ? 'gradient-brand-rtl text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tb.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5 Live KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 border-t-3 border-t-blue-500 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500">{t('إجمالي الموظفين', 'Total Employees')}</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{employees.length}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 border-t-3 border-t-emerald-500 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500">{t('حضور / غياب اليوم', "Today's Attendance")}</div>
          <div className="text-lg font-black mt-1">
            <span className="text-emerald-700">{todayPresentCount} {t('حضور', 'In')}</span>
            <span className="text-slate-300 mx-1.5">/</span>
            <span className="text-rose-600">{todayAbsentCount} {t('غياب', 'Abs')}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 border-t-3 border-t-amber-500 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500">{t('سلف الشهر', 'Month Advances')}</div>
          <div className="text-xl font-black text-amber-700 mt-1">{formatMoney(monthAdvancesTotal)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 border-t-3 border-t-indigo-500 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500">{t('صافي الرواتب المستحقة', 'Net Payroll Due')}</div>
          <div className="text-xl font-black text-indigo-700 mt-1">{formatMoney(totalNetPayroll)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 border-t-3 border-t-teal-500 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500">{t('الرواتب المصروفة (القبض)', 'Disbursed')}</div>
          <div className="text-xl font-black text-emerald-700 mt-1">{formatMoney(totalDisbursedPayroll)}</div>
        </div>
      </div>

      {/* =====================================================================
          TAB 1: كشف الرواتب والقبض الشهري (Payroll & Payslip Printing)
         ===================================================================== */}
      {activeTab === 'payroll' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-black text-base text-slate-900">
                {t(`كشف رواتب وقبض شهر ${selectedMonth}`, `Monthly Payroll — ${selectedMonth}`)}
              </h2>
              <p className="text-[11px] text-slate-500">
                {t('يتم احتساب خصم الغياب، السلف المسحوبة، الحوافز، والخصومات تلقائياً لكل موظف.', 'Automatically computes absences, advances, bonuses & deductions.')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={exportPayrollCsv} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold flex items-center gap-1 cursor-pointer">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Excel / CSV
              </button>
              <button type="button" onClick={() => window.print()} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold flex items-center gap-1 cursor-pointer">
                <Printer className="w-3.5 h-3.5 text-blue-600" /> {t('طباعة الكشف', 'Print')}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('الموظف', 'Employee')}</th>
                  <th className="px-2.5 py-3 text-end">{t('الراتب الأساسي', 'Base Salary')}</th>
                  <th className="px-2.5 py-3 text-center">{t('حضور / غياب', 'Att / Abs')}</th>
                  <th className="px-2.5 py-3 text-end">{t('خصم غياب (-)', 'Absence (-)')}</th>
                  <th className="px-2.5 py-3 text-end">{t('حوافز (+)', 'Bonus (+)')}</th>
                  <th className="px-2.5 py-3 text-end">{t('خصومات (-)', 'Deduct (-)')}</th>
                  <th className="px-2.5 py-3 text-end">{t('سلف (-)', 'Advance (-)')}</th>
                  <th className="px-3 py-3 text-end">{t('صافي القبض', 'Net Salary')}</th>
                  <th className="px-2.5 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-3 py-3 text-center">{t('إجراء', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payrollRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-slate-400 font-bold">
                      {t('لا يوجد موظفون بعد — اضغط (+ إضافة موظف جديد) بالأعلى للبدء', 'No employees yet — click (+ Add Employee) above')}
                    </td>
                  </tr>
                ) : (
                  payrollRows.map((row) => (
                    <tr key={row.emp.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5">
                        <div className="font-black text-slate-900">{row.emp.name}</div>
                        <div className="text-[10px] text-slate-400">{row.emp.jobTitle || 'موظف'} • {row.emp.department}</div>
                      </td>
                      <td className="px-2.5 py-2.5 text-end font-bold">{formatMoney(row.base)}</td>
                      <td className="px-2.5 py-2.5 text-center font-bold">
                        <span className="text-emerald-700">{row.presentDays}</span> / <span className="text-rose-600">{row.absentDays}</span>
                      </td>
                      <td className="px-2.5 py-2.5 text-end text-rose-600 font-bold">-{formatMoney(row.absenceDeduction)}</td>
                      <td className="px-2.5 py-2.5 text-end text-emerald-700 font-bold">+{formatMoney(row.empBonuses)}</td>
                      <td className="px-2.5 py-2.5 text-end text-rose-600 font-bold">-{formatMoney(row.empDeductions)}</td>
                      <td className="px-2.5 py-2.5 text-end text-amber-700 font-bold">-{formatMoney(row.empAdvances)}</td>
                      <td className="px-3 py-2.5 text-end font-black text-blue-700 text-sm">{formatMoney(row.netSalary)}</td>
                      <td className="px-2.5 py-2.5 text-center">
                        {row.paidRec ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[10px]">
                            {t('تم القبض ✓', 'Paid ✓')}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[10px]">
                            {t('مستحق', 'Pending')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-1">
                          {!row.paidRec && (
                            <button
                              type="button"
                              onClick={() => handlePaySalary(row)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] cursor-pointer"
                            >
                              {t('صرف القبض', 'Pay')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => printPayslip(row)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                            title={t('طباعة قسيمة راتب', 'Print Payslip')}
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {payrollRows.length > 0 && (
                <tfoot className="bg-slate-100 font-black border-t-2 border-slate-200">
                  <tr>
                    <td colSpan={7} className="px-3 py-3 text-start">{t('إجمالي صافي الرواتب المستحقة:', 'Total Net Payroll:')}</td>
                    <td className="px-3 py-3 text-end text-blue-700 text-sm">{formatMoney(totalNetPayroll)}</td>
                    <td colSpan={2} className="px-3 py-3 text-center text-emerald-700">
                      {t('المصروف:', 'Paid:')} {formatMoney(totalDisbursedPayroll)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: الحضور والانصراف والغياب (Daily Attendance Check-In / Check-Out)
         ===================================================================== */}
      {activeTab === 'attendance' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-black text-base text-slate-900">{t('سجل الحضور والانصراف والغياب اليومي', 'Daily Attendance & Check-In/Out')}</h2>
              <p className="text-[11px] text-slate-500">{t('سجّل حضور وانصراف كل موظف بضغطة زر أو حدد الغياب والتأخير والإجازات.', 'Record check-in, check-out, absence & late status.')}</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="font-bold text-slate-600">{t('تاريخ اليوم:', 'Date:')}</label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('الموظف', 'Employee')}</th>
                  <th className="px-2.5 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-2.5 py-3 text-center">{t('وقت الحضور', 'Check-In')}</th>
                  <th className="px-2.5 py-3 text-center">{t('وقت الانصراف', 'Check-Out')}</th>
                  <th className="px-2.5 py-3 text-center">{t('ساعات العمل', 'Hours')}</th>
                  <th className="px-3 py-3 text-center">{t('تسجيل سريع', 'Quick Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                      {t('أضف الموظفين أولاً من زر (+ إضافة موظف جديد) لتسجيل حضورهم وانصرافهم', 'Add employees first')}
                    </td>
                  </tr>
                ) : (
                  employees.map((emp) => {
                    const rec = getAttendanceFor(emp.id, attendanceDate);
                    return (
                      <tr key={emp.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5">
                          <div className="font-black text-slate-900">{emp.name}</div>
                          <div className="text-[10px] text-slate-400">{emp.jobTitle} • شيفت {emp.shiftStart} - {emp.shiftEnd}</div>
                        </td>
                        <td className="px-2.5 py-2.5 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                              rec?.status === 'present'
                                ? 'bg-emerald-100 text-emerald-700'
                                : rec?.status === 'late'
                                ? 'bg-amber-100 text-amber-800'
                                : rec?.status === 'absent'
                                ? 'bg-rose-100 text-rose-700'
                                : rec?.status === 'leave'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {rec?.status === 'present'
                              ? t('حاضر', 'Present')
                              : rec?.status === 'late'
                              ? t('متأخر', 'Late')
                              : rec?.status === 'absent'
                              ? t('غائب', 'Absent')
                              : rec?.status === 'leave'
                              ? t('إجازة', 'Leave')
                              : t('لم يُسجّل', 'Not Marked')}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 text-center">
                          <input
                            type="time"
                            value={rec?.checkIn || ''}
                            onChange={(e) => markAttendance(emp, { status: rec?.status === 'late' ? 'late' : 'present', checkIn: e.target.value })}
                            className="px-2 py-1 rounded-lg border border-slate-200 font-mono"
                          />
                        </td>
                        <td className="px-2.5 py-2.5 text-center">
                          <input
                            type="time"
                            value={rec?.checkOut || ''}
                            onChange={(e) => markAttendance(emp, { checkOut: e.target.value })}
                            className="px-2 py-1 rounded-lg border border-slate-200 font-mono"
                          />
                        </td>
                        <td className="px-2.5 py-2.5 text-center font-black text-blue-700">
                          {rec?.hours ? `${rec.hours} ${t('ساعة', 'h')}` : '—'}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-center gap-1 flex-wrap">
                            <button
                              type="button"
                              onClick={() => markAttendance(emp, { status: 'present', checkIn: rec?.checkIn || nowHHMM() })}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <LogIn className="w-3 h-3" /> {t('حضور', 'In')}
                            </button>
                            <button
                              type="button"
                              onClick={() => markAttendance(emp, { status: rec?.status || 'present', checkOut: nowHHMM() })}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <LogOut className="w-3 h-3" /> {t('انصراف', 'Out')}
                            </button>
                            <button
                              type="button"
                              onClick={() => markAttendance(emp, { status: 'late', checkIn: rec?.checkIn || nowHHMM() })}
                              className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold cursor-pointer"
                            >
                              {t('تأخير', 'Late')}
                            </button>
                            <button
                              type="button"
                              onClick={() => markAttendance(emp, { status: 'absent', checkIn: '', checkOut: '' })}
                              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold cursor-pointer"
                            >
                              {t('غياب', 'Absent')}
                            </button>
                            <button
                              type="button"
                              onClick={() => markAttendance(emp, { status: 'leave', checkIn: '', checkOut: '' })}
                              className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold cursor-pointer"
                            >
                              {t('إجازة', 'Leave')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: السلف والقروض (Advances)
         ===================================================================== */}
      {activeTab === 'advances' && (
        <div className="grid lg:grid-cols-12 gap-4 items-start text-xs">
          <form onSubmit={handleAddAdvance} className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-2">
              {t('صرف سلفة جديدة لموظف', 'Record Staff Advance')}
            </h3>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('الموظف *', 'Employee *')}</label>
              <select required value={advForm.employeeId} onChange={(e) => setAdvForm((p) => ({ ...p, employeeId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="">{t('— اختر الموظف —', '— Select —')}</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('مبلغ السلفة *', 'Amount *')}</label>
                <input required type="number" min="1" step="any" value={advForm.amount} onChange={(e) => setAdvForm((p) => ({ ...p, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-amber-700" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('يُخصم من راتب شهر', 'Deduct Month')}</label>
                <input type="month" value={advForm.month} onChange={(e) => setAdvForm((p) => ({ ...p, month: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('ملاحظة / سبب السلفة', 'Note')}</label>
              <input value={advForm.note} onChange={(e) => setAdvForm((p) => ({ ...p, note: e.target.value }))} placeholder={t('مثلاً: سلفة منتصف الشهر...', 'Note...')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={advForm.recordAsExpense} onChange={(e) => setAdvForm((p) => ({ ...p, recordAsExpense: e.target.checked }))} className="accent-emerald-600" />
              <span>{t('تسجيلها تلقائياً في المصاريف', 'Auto-record in Expenses')}</span>
            </label>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold cursor-pointer">
              {t('تأكيد صرف السلفة', 'Save Advance')}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900">{t('سجل السلف المسحوبة', 'Advances History')} ({advances.length})</h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{t('الموظف', 'Employee')}</th>
                    <th className="px-3 py-2.5 text-center">{t('التاريخ', 'Date')}</th>
                    <th className="px-3 py-2.5 text-center">{t('شهر الخصم', 'Month')}</th>
                    <th className="px-3 py-2.5 text-end">{t('المبلغ', 'Amount')}</th>
                    <th className="px-3 py-2.5 text-start">{t('الملاحظة', 'Note')}</th>
                    <th className="px-2 py-2.5 text-center">×</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {advances.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-400 font-bold">{t('لا توجد سلف مسجلة', 'No advances yet')}</td></tr>
                  ) : (
                    advances.map((a) => (
                      <tr key={a.id}>
                        <td className="px-3 py-2.5 font-extrabold text-slate-900">{a.employeeName}</td>
                        <td className="px-3 py-2.5 text-center font-mono">{a.date}</td>
                        <td className="px-3 py-2.5 text-center font-mono font-bold text-indigo-700">{a.month}</td>
                        <td className="px-3 py-2.5 text-end font-black text-amber-700">{formatMoney(a.amount)}</td>
                        <td className="px-3 py-2.5 text-slate-500">{a.note || '—'}</td>
                        <td className="px-2 py-2.5 text-center">
                          <button type="button" onClick={() => removeAddonRecord('hr_advances', a.id)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: الحوافز والخصومات والجزاءات (Bonuses & Deductions)
         ===================================================================== */}
      {activeTab === 'adjustments' && (
        <div className="grid lg:grid-cols-12 gap-4 items-start text-xs">
          <form onSubmit={handleAddAdjustment} className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-2">
              {t('إضافة حافز / مكافأة أو خصم / جزاء', 'Add Bonus or Deduction')}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjForm((p) => ({ ...p, type: 'bonus' }))}
                className={`py-2 rounded-xl font-extrabold border cursor-pointer ${
                  adjForm.type === 'bonus' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                + {t('حافز / إضافي', 'Bonus')}
              </button>
              <button
                type="button"
                onClick={() => setAdjForm((p) => ({ ...p, type: 'deduction' }))}
                className={`py-2 rounded-xl font-extrabold border cursor-pointer ${
                  adjForm.type === 'deduction' ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                - {t('خصم / جزاء', 'Deduction')}
              </button>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('الموظف *', 'Employee *')}</label>
              <select required value={adjForm.employeeId} onChange={(e) => setAdjForm((p) => ({ ...p, employeeId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="">{t('— اختر الموظف —', '— Select —')}</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('القيمة *', 'Amount *')}</label>
                <input required type="number" min="1" step="any" value={adjForm.amount} onChange={(e) => setAdjForm((p) => ({ ...p, amount: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الشهر', 'Month')}</label>
                <input type="month" value={adjForm.month} onChange={(e) => setAdjForm((p) => ({ ...p, month: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('السبب', 'Reason')}</label>
              <input value={adjForm.reason} onChange={(e) => setAdjForm((p) => ({ ...p, reason: e.target.value }))} placeholder={t('مثلاً: تحقيق التارجت / تأخير...', 'Reason...')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold cursor-pointer">
              {t('حفظ في كشف الراتب', 'Save to Payroll')}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900">{t('سجل الحوافز والخصومات', 'Bonuses & Deductions Log')}</h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{t('الموظف', 'Employee')}</th>
                    <th className="px-3 py-2.5 text-center">{t('النوع', 'Type')}</th>
                    <th className="px-3 py-2.5 text-center">{t('الشهر', 'Month')}</th>
                    <th className="px-3 py-2.5 text-end">{t('القيمة', 'Amount')}</th>
                    <th className="px-3 py-2.5 text-start">{t('السبب', 'Reason')}</th>
                    <th className="px-2 py-2.5 text-center">×</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {adjustments.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-400 font-bold">{t('لا توجد حوافز أو خصومات بعد', 'No records yet')}</td></tr>
                  ) : (
                    adjustments.map((adj) => (
                      <tr key={adj.id}>
                        <td className="px-3 py-2.5 font-extrabold">{adj.employeeName}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${adj.type === 'bonus' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                            {adj.type === 'bonus' ? t('حافز (+)', 'Bonus') : t('خصم (-)', 'Deduction')}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono">{adj.month}</td>
                        <td className={`px-3 py-2.5 text-end font-black ${adj.type === 'bonus' ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {adj.type === 'bonus' ? '+' : '-'}{formatMoney(adj.amount)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-500">{adj.reason}</td>
                        <td className="px-2 py-2.5 text-center">
                          <button type="button" onClick={() => removeAddonRecord('hr_adjustments', adj.id)} className="text-rose-500 p-1 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: ملفات الموظفين (Employees Directory)
         ===================================================================== */}
      {activeTab === 'employees' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder={t('بحث باسم الموظف أو الوظيفة...', 'Search employees...')} className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200" />
              </div>
              {hasMultipleBranches && (
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 bg-white"
                >
                  <option value="all">{t('كل الفروع', 'All Branches')}</option>
                  {branchesList.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ExcelToolbar
                compact
                filename={`ELMGHRABI-employees-${todayStr}.csv`}
                headers={['الاسم', 'الوظيفة', 'القسم', 'الهاتف', 'الراتب الأساسي', 'بداية الشيفت', 'نهاية الشيفت']}
                rows={employees.map((e) => [e.name, e.jobTitle || '', e.department || '', e.phone || '', e.baseSalary || 0, e.shiftStart || '09:00', e.shiftEnd || '17:00'])}
                templateSampleRow={['أحمد محمد', 'كاشير', 'المبيعات', '01012345678', 5000, '09:00', '17:00']}
                onImportRows={async (parsed) => {
                  let count = 0;
                  for (const row of parsed) {
                    const name = row['الاسم'] || row._cols?.[0];
                    if (!name) continue;
                    await saveAddonRecord('hr_employees', {
                      id: `emp-${Date.now()}-${count}`,
                      name,
                      jobTitle: row['الوظيفة'] || row._cols?.[1] || 'موظف',
                      department: row['القسم'] || row._cols?.[2] || 'عام',
                      phone: row['الهاتف'] || row._cols?.[3] || '',
                      baseSalary: Number(row['الراتب الأساسي'] || row._cols?.[4] || 0),
                      shiftStart: row['بداية الشيفت'] || row._cols?.[5] || '09:00',
                      shiftEnd: row['نهاية الشيفت'] || row._cols?.[6] || '17:00',
                      hireDate: todayStr,
                      status: 'active',
                    });
                    count++;
                  }
                  return count;
                }}
              />
              <button type="button" onClick={importFromStaffAccounts} className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold cursor-pointer">
                {t('استيراد من حسابات المستخدمين', 'Import from System Users')}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-3 text-start">{t('الاسم', 'Name')}</th>
                  <th className="px-3 py-3 text-start">{t('الوظيفة / القسم', 'Job / Dept')}</th>
                  {hasMultipleBranches && <th className="px-3 py-3 text-center">{t('الفرع', 'Branch')}</th>}
                  <th className="px-3 py-3 text-start">{t('الهاتف', 'Phone')}</th>
                  <th className="px-3 py-3 text-center">{t('مواعيد العمل', 'Shift')}</th>
                  <th className="px-3 py-3 text-end">{t('الراتب الأساسي', 'Base Salary')}</th>
                  <th className="px-3 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-3 py-3 text-center">{t('إجراءات', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees
                  .filter((e) => {
                    const matchQ =
                      !searchQ.trim() ||
                      `${e.name} ${e.jobTitle} ${e.department} ${e.branch || ''}`.toLowerCase().includes(searchQ.trim().toLowerCase());
                    const matchBranch =
                      !hasMultipleBranches || branchFilter === 'all' || (e.branch || branchesList[0]) === branchFilter;
                    return matchQ && matchBranch;
                  })
                  .map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-black text-slate-900">{emp.name}</td>
                      <td className="px-3 py-2.5 text-slate-600 font-bold">{emp.jobTitle || '—'} ({emp.department})</td>
                      {hasMultipleBranches && (
                        <td className="px-3 py-2.5 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-black">
                            {emp.branch || branchesList[0]}
                          </span>
                        </td>
                      )}
                      <td className="px-3 py-2.5 font-mono text-slate-500">{emp.phone || '—'}</td>
                      <td className="px-3 py-2.5 text-center font-mono">{emp.shiftStart} - {emp.shiftEnd}</td>
                      <td className="px-3 py-2.5 text-end font-black text-emerald-700">{formatMoney(emp.baseSalary)}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${emp.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {emp.status === 'active' ? t('نشط', 'Active') : t('موقوف', 'Inactive')}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-1">
                          {hasPermission('user.update') && (
                            <button type="button" onClick={() => openEditEmpModal(emp)} className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {hasPermission('user.delete') && (
                            <button type="button" onClick={() => removeAddonRecord('hr_employees', emp.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                {employees.length === 0 && (
                  <tr><td colSpan={hasMultipleBranches ? 8 : 7} className="p-8 text-center text-slate-400 font-bold">{t('لا يوجد موظفون مضافون بعد', 'No employees yet')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 6: الإجازات (Leaves & Vacations)
         ===================================================================== */}
      {activeTab === 'leaves' && (
        <div className="grid lg:grid-cols-12 gap-4 items-start text-xs">
          <form onSubmit={handleAddLeave} className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-2">{t('تسجيل إجازة لموظف', 'Record Employee Leave')}</h3>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('الموظف *', 'Employee *')}</label>
              <select required value={leaveForm.employeeId} onChange={(e) => setLeaveForm((p) => ({ ...p, employeeId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="">{t('— اختر الموظف —', '— Select —')}</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{t('نوع الإجازة', 'Leave Type')}</label>
              <select value={leaveForm.leaveType} onChange={(e) => setLeaveForm((p) => ({ ...p, leaveType: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                <option value="إجازة سنوية">إجازة سنوية</option>
                <option value="إجازة مرضية">إجازة مرضية</option>
                <option value="إجازة عارضة">إجازة عارضة</option>
                <option value="إجازة بدون راتب">إجازة بدون راتب</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('من تاريخ', 'From')}</label>
                <input type="date" value={leaveForm.fromDate} onChange={(e) => setLeaveForm((p) => ({ ...p, fromDate: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('إلى تاريخ', 'To')}</label>
                <input type="date" value={leaveForm.toDate} onChange={(e) => setLeaveForm((p) => ({ ...p, toDate: e.target.value }))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
            </div>
            <input value={leaveForm.note} onChange={(e) => setLeaveForm((p) => ({ ...p, note: e.target.value }))} placeholder={t('ملاحظة...', 'Note...')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold cursor-pointer">
              {t('حفظ الإجازة', 'Save Leave')}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="font-black text-sm text-slate-900">{t('سجل الإجازات', 'Leaves Log')}</h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{t('الموظف', 'Employee')}</th>
                    <th className="px-3 py-2.5 text-start">{t('النوع', 'Type')}</th>
                    <th className="px-3 py-2.5 text-center">{t('من - إلى', 'Period')}</th>
                    <th className="px-3 py-2.5 text-center">{t('الأيام', 'Days')}</th>
                    <th className="px-2 py-2.5 text-center">×</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaves.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-slate-400 font-bold">{t('لا توجد إجازات مسجلة', 'No leaves recorded')}</td></tr>
                  ) : (
                    leaves.map((lv) => (
                      <tr key={lv.id}>
                        <td className="px-3 py-2.5 font-extrabold">{lv.employeeName}</td>
                        <td className="px-3 py-2.5 font-bold text-blue-700">{lv.leaveType}</td>
                        <td className="px-3 py-2.5 text-center font-mono">{lv.fromDate} → {lv.toDate}</td>
                        <td className="px-3 py-2.5 text-center font-black">{lv.days}</td>
                        <td className="px-2 py-2.5 text-center">
                          <button type="button" onClick={() => removeAddonRecord('hr_leaves', lv.id)} className="text-rose-500 p-1 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT EMPLOYEE MODAL */}
      {showEmpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveEmployee} className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900">
                {editingEmp ? t('تعديل بيانات الموظف', 'Edit Employee') : t('إضافة موظف جديد للرواتب والحضور', 'Add New Employee')}
              </h3>
              <button type="button" onClick={() => setShowEmpModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('اسم الموظف *', 'Full Name *')}</label>
                <input required value={empForm.name} onChange={(e) => setEmpForm((p) => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الراتب الشهري الأساسي *', 'Base Monthly Salary *')}</label>
                <input required type="number" min="0" step="any" value={empForm.baseSalary} onChange={(e) => setEmpForm((p) => ({ ...p, baseSalary: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-black text-emerald-700" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('المسمى الوظيفي', 'Job Title')}</label>
                <input value={empForm.jobTitle} onChange={(e) => setEmpForm((p) => ({ ...p, jobTitle: e.target.value }))} placeholder={t('كاشير / محاسب / سائق / فني...', 'Cashier / Driver...')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('القسم', 'Department')}</label>
                <input value={empForm.department} onChange={(e) => setEmpForm((p) => ({ ...p, department: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              {hasMultipleBranches && (
                <div className="sm:col-span-2">
                  <label className="block font-bold text-blue-700 mb-1">
                    {t('الفرع التابع له الموظف *', 'Employee Branch *')}
                  </label>
                  <select
                    required
                    value={empForm.branch || branchesList[0] || ''}
                    onChange={(e) => setEmpForm((p) => ({ ...p, branch: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-blue-300 bg-blue-50/40 font-black text-slate-800 outline-none focus:border-blue-500"
                  >
                    {Array.from(new Set([...branchesList, ...(empForm.branch ? [empForm.branch] : [])])).map((bName) => (
                      <option key={bName} value={bName}>
                        {bName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('رقم الهاتف', 'Phone')}</label>
                <input value={empForm.phone} onChange={(e) => setEmpForm((p) => ({ ...p, phone: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('تاريخ التعيين', 'Hire Date')}</label>
                <input type="date" value={empForm.hireDate} onChange={(e) => setEmpForm((p) => ({ ...p, hireDate: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('بداية الشيفت', 'Shift Start')}</label>
                <input type="time" value={empForm.shiftStart} onChange={(e) => setEmpForm((p) => ({ ...p, shiftStart: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('نهاية الشيفت', 'Shift End')}</label>
                <input type="time" value={empForm.shiftEnd} onChange={(e) => setEmpForm((p) => ({ ...p, shiftEnd: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShowEmpModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer">{t('حفظ الموظف', 'Save Employee')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
