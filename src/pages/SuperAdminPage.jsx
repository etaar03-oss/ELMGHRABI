import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  Sliders,
  Megaphone,
  Search,
  RefreshCw,
  Ban,
  Save,
  Eye,
  EyeOff,
  Server,
  X,
  PlayCircle,
  MoreVertical,
  Trash2,
  MessageCircle,
  Edit3,
  Share2,
  ExternalLink,
  Copy,
  Database,
  Download,
  Upload,
  RotateCcw,
  Phone,
  Calendar,
  Globe,
  Activity,
  LogIn,
  LogOut,
  Monitor,
  Users,
  Printer,
  KeyRound,
  Gauge,
  MapPin,
  Lock,
  GitBranch,
  Plus,
  ToggleLeft,
  ToggleRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar, downloadExcelCsv } from '../components/ExcelToolbar';
import { MARKETPLACE_MODULES, SUPER_ADMIN_EMAILS } from '../data/seedData';
import { CORE_APP_SECTIONS } from '../data/sectorPresets';
import { REALESTATE_SUBPAGES, SOLAR_SUBPAGES, SALON_SUBPAGES } from '../utils/planAccess';
import { buildCleanPromoUrl } from '../utils/cleanRoutes';
import { DEFAULT_TRIAL_SETTINGS, buildTrialLabels, buildSocialMediaPost, copyTextWithFallback } from '../utils/trialConfig';
import { DEFAULT_QUICK_LINKS, sanitizeQuickLinks } from '../components/QuickLinksStrip';

export function SuperAdminPage({ initialTab = null, onSelectTab = null }) {
  const {
    allTenants,
    subscriptionRequests,
    platformEvents,
    subscriberSessions,
    plans,
    globalAnnouncement,
    tutorialVideos,
    trialSettings,
    quickLinksConfig,
    adminUpdateTenantProfile,
    adminUpdateTenantSubscription,
    adminApproveRequest,
    adminRejectRequest,
    adminDeleteRequest,
    adminSavePlans,
    adminSaveAnnouncement,
    adminSaveTutorials,
    adminSaveTrialSettings,
    adminSaveQuickLinks,
    exportAccountBackup,
    importAccountBackup,
    saveCloudBackupSnapshot,
    listCloudBackupSnapshots,
    deleteCloudBackupSnapshot,
    refreshLiveActivity,
    enterSubscriberAccount,
    adminResetTenantPassword,
    adminAuthApiUrl,
    adminSaveAdminAuthApiUrl,
    fetchTenantWorkMetrics,
    fetchAllTenantsLinkedAccounts,
    adminSaveTenantBranch,
    adminRemoveTenantBranch,
    adminUpdateTenantStaff,
    adminRemoveTenantStaff,
    resetTenantData,
    verifyResetPassword,
    showToast,
    t,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState(() => {
    try {
      const target = localStorage.getItem('elmghrabi_admin_initial_tab');
      if (target) {
        localStorage.removeItem('elmghrabi_admin_initial_tab');
        return target;
      }
    } catch {
      // ignore
    }
    return 'tenants';
  });

  useEffect(() => {
    const onSwitchAdminTab = (e) => {
      if (e?.detail) {
        try {
          localStorage.removeItem('elmghrabi_admin_initial_tab');
        } catch {
          // ignore
        }
        setActiveSubTab(e.detail);
      }
    };
    window.addEventListener('elmghrabi-admin-tab', onSwitchAdminTab);
    return () => window.removeEventListener('elmghrabi-admin-tab', onSwitchAdminTab);
  }, []);
  useEffect(() => {
    if (initialTab) setActiveSubTab(initialTab);
  }, [initialTab]);
  const [actView, setActView] = useState('summary'); // 'summary' | 'sessions' | 'events'
  const [actSearch, setActSearch] = useState('');
  const [actStatusFilter, setActStatusFilter] = useState('all'); // 'all' | 'online' | 'offline'
  const [actTenantFilter, setActTenantFilter] = useState('all');
  const [actDateFrom, setActDateFrom] = useState('');
  const [actDateTo, setActDateTo] = useState('');
  const [liveNowMs, setLiveNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (activeSubTab !== 'activity') return undefined;
    refreshLiveActivity?.();
    const tid = setInterval(() => setLiveNowMs(Date.now()), 5000);
    return () => clearInterval(tid);
  }, [activeSubTab, refreshLiveActivity]);
  const [search, setSearch] = useState('');
  const [editingPlans, setEditingPlans] = useState(() => plans.map((p) => ({ ...p, featuresAr: [...(p.featuresAr || [])] })));
  const [newFeatureInputs, setNewFeatureInputs] = useState({});
  useEffect(() => {
    setEditingPlans(plans.map((p) => ({ ...p, featuresAr: [...(p.featuresAr || [])] })));
  }, [plans]);
  const [announceText, setAnnounceText] = useState(globalAnnouncement || '');
  const [backupTenantId, setBackupTenantId] = useState(() => allTenants[0]?.id || '');
  const [backupSearch, setBackupSearch] = useState('');
  const [adminBackupPreview, setAdminBackupPreview] = useState(null);
  const [adminRestoreMode, setAdminRestoreMode] = useState('merge');
  const [adminBackupBusy, setAdminBackupBusy] = useState(false);
  const [adminCloudSnaps, setAdminCloudSnaps] = useState([]);
  const [adminSnapLabel, setAdminSnapLabel] = useState('');
  const [trialDraft, setTrialDraft] = useState(() => ({
    ...DEFAULT_TRIAL_SETTINGS,
    ...(trialSettings || {}),
  }));
  useEffect(() => {
    setTrialDraft({ ...DEFAULT_TRIAL_SETTINGS, ...(trialSettings || {}) });
  }, [trialSettings]);
  const [quickLinksDraft, setQuickLinksDraft] = useState(() =>
    sanitizeQuickLinks(quickLinksConfig)
  );
  useEffect(() => {
    setQuickLinksDraft(sanitizeQuickLinks(quickLinksConfig));
  }, [quickLinksConfig]);
  const previewTrialLabels = buildTrialLabels(trialDraft);
  const activeTrialDays = Math.max(1, Number(trialSettings?.trialDays || 30));
  const [previewReceipt, setPreviewReceipt] = useState(null);
  const [editingTenantMods, setEditingTenantMods] = useState(null);
  const [suspendingTenant, setSuspendingTenant] = useState(null);
  const [suspendReasonInput, setSuspendReasonInput] = useState('');
  const [editingTutorials, setEditingTutorials] = useState(() => (tutorialVideos || []).map((v) => ({ ...v })));

  // Upgrade Requests Actions, Filters & Floating Portal Menu
  const [reqFilter, setReqFilter] = useState('all');
  const [reqSearch, setReqSearch] = useState('');
  const [openReqMenuId, setOpenReqMenuId] = useState(null);
  const reqTriggerRef = useRef(null);
  const reqMenuRef = useRef(null);
  const [reqMenuPos, setReqMenuPos] = useState({ left: 16, top: 80, openUp: false, maxHeight: 320 });
  const [inspectReq, setInspectReq] = useState(null);
  const [inspectTenant, setInspectTenant] = useState(null);
  const [customApproveReq, setCustomApproveReq] = useState(null);
  const [customPlanId, setCustomPlanId] = useState('');
  const [customDays, setCustomDays] = useState('30');
  const [rejectReqModal, setRejectReqModal] = useState(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [activateTrialModal, setActivateTrialModal] = useState(false);
  const [activateTargetId, setActivateTargetId] = useState('');
  const [activatePlanId, setActivatePlanId] = useState('growth');
  const [activateCycle, setActivateCycle] = useState('monthly');
  const [activateDays, setActivateDays] = useState('30');
  const [activateBranches, setActivateBranches] = useState('3');
  const [activateUsers, setActivateUsers] = useState('5');
  const [activatePos, setActivatePos] = useState('3');
  const [quotaDraft, setQuotaDraft] = useState({ maxUsers: 3, maxBranches: 1, maxPos: 1 });
  const [passwordModalTenant, setPasswordModalTenant] = useState(null);
  const [localPassInput, setLocalPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showDirectPass, setShowDirectPass] = useState(false);
  const [passResetBusy, setPassResetBusy] = useState(false);
  const [passResetResult, setPassResetResult] = useState('');
  const [passResetErr, setPassResetErr] = useState('');
  const [workerUrlDraft, setWorkerUrlDraft] = useState('');
  const [savingWorkerUrl, setSavingWorkerUrl] = useState(false);
  const [showWorkerConfig, setShowWorkerConfig] = useState(false);

  const openPasswordModal = (ten) => {
    setPasswordModalTenant(ten);
    setLocalPassInput('');
    setConfirmPassInput('');
    setShowDirectPass(false);
    setPassResetResult('');
    setPassResetErr('');
    setWorkerUrlDraft(adminAuthApiUrl || 'https://elmghrabi-admin-auth.etaar03.workers.dev');
    setShowWorkerConfig(!adminAuthApiUrl);
  };
  const [scanningWorkMetrics, setScanningWorkMetrics] = useState(false);
  const [resettingTenant, setResettingTenant] = useState(null);
  const [tenantResetOpts, setTenantResetOpts] = useState({ includeStaffAndRoles: false, includeBranches: false });
  const [tenantResetBusy, setTenantResetBusy] = useState(false);
  const [tenantResetPwd, setTenantResetPwd] = useState('');
  const [tenantResetErr, setTenantResetErr] = useState('');
  const [editingTenantProfile, setEditingTenantProfile] = useState(null);
  const [profileDraft, setProfileDraft] = useState({
    businessName: '',
    ownerName: '',
    phone: '',
    email: '',
    address: '',
    country: 'مصر',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const openEditTenantProfile = (ten) => {
    if (!ten) return;
    setEditingTenantProfile(ten);
    setProfileDraft({
      businessName: ten.businessName || '',
      ownerName: ten.ownerName || '',
      phone: ten.phone || '',
      email: ten.email || '',
      address: ten.address || '',
      country: ten.country || 'مصر',
    });
  };

  const calcTenantWorkScore = useCallback(
    (ten) => {
      if (!ten) return { pct: 0, label: 'جديد', barClass: 'bg-slate-400', stats: {} };
      const st = ten.usageStats || {};
      const prodCount = Number(st.productsCount || 0);
      const invCount = Number(st.invoicesCount || 0);
      const custCount = Number(st.contactsCount || 0);
      const purchCount = Number(st.purchasesCount || 0);
      const expCount = Number(st.expensesCount || 0);
      const staffCount = Number(st.staffCount || 0);
      const sessForTen = (subscriberSessions || []).filter((s) => !s.isSuperAdminSession && s.tenantId === ten.id);
      const hasActivity = sessForTen.length > 0 || Boolean(ten.lastLoginAt || ten.lastSeenAt);

      let score = 0;
      if (ten.businessName && ten.phone) score += 10;
      if (prodCount >= 1) score += 10;
      if (prodCount >= 5) score += 10;
      if (custCount >= 1) score += 10;
      if (invCount >= 1) score += 10;
      if (invCount >= 5) score += 10;
      if (purchCount >= 1) score += 10;
      if (expCount >= 1) score += 10;
      if (staffCount >= 1 || Number(st.branchesCount || 1) > 1) score += 10;
      if (hasActivity) score += 10;

      const label = score >= 60 ? 'نشط جداً' : score >= 20 ? 'متوسط' : 'مبتدئ / إعداد';
      const barClass = score >= 60 ? 'bg-emerald-500' : score >= 20 ? 'bg-amber-500' : 'bg-rose-400';
      return {
        pct: score,
        label,
        barClass,
        stats: { prodCount, invCount, custCount, purchCount, expCount, staffCount, updatedAt: st.updatedAt || '' },
      };
    },
    [subscriberSessions]
  );

  const handleScanAllWorkMetrics = async (list) => {
    const targets = (list || allTenants || []).filter((x) => !isSuperAdminTenant(x)).slice(0, 40);
    if (targets.length === 0) return;
    setScanningWorkMetrics(true);
    try {
      await Promise.all(targets.map((ten) => fetchTenantWorkMetrics(ten)));
      showToast(t(`تم فحص نسبة العمل الفعلية لـ ${targets.length} منشأة`, `Scanned ${targets.length} accounts`));
    } finally {
      setScanningWorkMetrics(false);
    }
  };

  // Linked Accounts & Activated Branches Management
  const [linkedAccountsMap, setLinkedAccountsMap] = useState({});
  const [linkedAccountsBusy, setLinkedAccountsBusy] = useState(false);
  const [linkedSearch, setLinkedSearch] = useState('');
  const [linkedStatusFilter, setLinkedStatusFilter] = useState('all'); // 'all' | 'multi' | 'has_staff' | 'suspended_staff' | 'active_paid' | 'trial'
  const [expandedLinkedTenants, setExpandedLinkedTenants] = useState({});
  const [branchModalData, setBranchModalData] = useState(null);
  const [branchFormDraft, setBranchFormDraft] = useState({
    id: '',
    locationId: '',
    name: '',
    city: '',
    landmark: '',
    mobile: '',
    email: '',
    active: true,
  });
  const [savingBranchForm, setSavingBranchForm] = useState(false);

  const refreshLinkedAccounts = useCallback(async () => {
    setLinkedAccountsBusy(true);
    try {
      const data = await fetchAllTenantsLinkedAccounts();
      if (data && typeof data === 'object') {
        setLinkedAccountsMap(data);
      }
    } catch (err) {
      console.error('Failed loading linked accounts', err);
      showToast?.(t('تعذر تحميل الحسابات المرتبطة والفروع', 'Failed to load linked accounts & branches'), 'error');
    } finally {
      setLinkedAccountsBusy(false);
    }
  }, [fetchAllTenantsLinkedAccounts, showToast, t]);

  useEffect(() => {
    if (activeSubTab === 'linked-accounts') {
      refreshLinkedAccounts();
    }
  }, [activeSubTab, refreshLinkedAccounts]);

  const toggleExpandLinkedTenant = (tenantId) => {
    setExpandedLinkedTenants((prev) => ({
      ...prev,
      [tenantId]: prev[tenantId] === false,
    }));
  };

  const openBranchModalForTenant = (tenant, branch = null) => {
    setBranchModalData({ tenant, branch });
    setBranchFormDraft({
      id: branch?.id || '',
      locationId: branch?.locationId || branch?.id || '',
      name: branch?.name || '',
      city: branch?.city || tenant?.country || 'مصر',
      landmark: branch?.landmark || tenant?.address || '',
      mobile: branch?.mobile || tenant?.phone || '',
      email: branch?.email || tenant?.email || '',
      active: branch ? branch.active !== false : true,
    });
  };

  const handleSaveBranchModal = async (e) => {
    e.preventDefault();
    if (!branchModalData?.tenant?.id || !branchFormDraft.name.trim()) return;
    setSavingBranchForm(true);
    try {
      const res = await adminSaveTenantBranch(branchModalData.tenant.id, branchFormDraft);
      if (res?.ok) {
        setLinkedAccountsMap((prev) => ({
          ...prev,
          [branchModalData.tenant.id]: {
            ...(prev[branchModalData.tenant.id] || {
              tenantId: branchModalData.tenant.id,
              staff: [],
              posTerminals: [],
              roles: [],
            }),
            branches: res.branches || [],
            fetchedAt: new Date().toISOString(),
          },
        }));
        setBranchModalData(null);
      }
    } finally {
      setSavingBranchForm(false);
    }
  };

  const handleToggleBranchActive = async (tenant, branch) => {
    const res = await adminSaveTenantBranch(tenant.id, {
      ...branch,
      active: branch.active === false,
    });
    if (res?.ok) {
      setLinkedAccountsMap((prev) => ({
        ...prev,
        [tenant.id]: {
          ...(prev[tenant.id] || { tenantId: tenant.id, staff: [], posTerminals: [], roles: [] }),
          branches: res.branches || [],
          fetchedAt: new Date().toISOString(),
        },
      }));
    }
  };

  const handleDeleteTenantBranch = async (tenant, branch) => {
    const confirmed = window.confirm(
      t(
        `هل تريد حذف الفرع "${branch.name}" من حساب "${tenant.businessName}"؟`,
        `Delete branch "${branch.name}" from "${tenant.businessName}"?`
      )
    );
    if (!confirmed) return;
    const res = await adminRemoveTenantBranch(tenant.id, branch.id);
    if (res?.ok) {
      setLinkedAccountsMap((prev) => ({
        ...prev,
        [tenant.id]: {
          ...(prev[tenant.id] || { tenantId: tenant.id, staff: [], posTerminals: [], roles: [] }),
          branches: res.branches || [],
          fetchedAt: new Date().toISOString(),
        },
      }));
    }
  };

  const handleToggleStaffLogin = async (tenant, staffDoc) => {
    const currentlyEnabled = staffDoc.allowLogin !== false && staffDoc.active !== false;
    const nextEnabled = !currentlyEnabled;
    const res = await adminUpdateTenantStaff(tenant.id, staffDoc, {
      allowLogin: nextEnabled,
      active: nextEnabled,
    });
    if (res?.ok && res.staff) {
      setLinkedAccountsMap((prev) => {
        const cur = prev[tenant.id] || { tenantId: tenant.id, branches: [], staff: [], posTerminals: [], roles: [] };
        return {
          ...prev,
          [tenant.id]: {
            ...cur,
            staff: (cur.staff || []).map((s) =>
              (s.id || s.uid) === (staffDoc.id || staffDoc.uid) ? res.staff : s
            ),
          },
        };
      });
    }
  };

  const handleChangeStaffBranch = async (tenant, staffDoc, nextBranchVal) => {
    const isAll = nextBranchVal === '__ALL__';
    const patch = isAll
      ? { accessAllBranches: true, branch: 'جميع الفروع', allowedBranches: [] }
      : { accessAllBranches: false, branch: nextBranchVal, allowedBranches: [nextBranchVal] };
    const res = await adminUpdateTenantStaff(tenant.id, staffDoc, patch);
    if (res?.ok && res.staff) {
      setLinkedAccountsMap((prev) => {
        const cur = prev[tenant.id] || { tenantId: tenant.id, branches: [], staff: [], posTerminals: [], roles: [] };
        return {
          ...prev,
          [tenant.id]: {
            ...cur,
            staff: (cur.staff || []).map((s) =>
              (s.id || s.uid) === (staffDoc.id || staffDoc.uid) ? res.staff : s
            ),
          },
        };
      });
    }
  };

  const handleDeleteTenantStaff = async (tenant, staffDoc) => {
    const confirmed = window.confirm(
      t(
        `هل تريد حذف الحساب الفرعي "${staffDoc.name || staffDoc.username || staffDoc.email}" نهائياً؟`,
        `Permanently remove linked account "${staffDoc.name || staffDoc.username || staffDoc.email}"?`
      )
    );
    if (!confirmed) return;
    const res = await adminRemoveTenantStaff(tenant.id, staffDoc);
    if (res?.ok) {
      setLinkedAccountsMap((prev) => {
        const cur = prev[tenant.id] || { tenantId: tenant.id, branches: [], staff: [], posTerminals: [], roles: [] };
        return {
          ...prev,
          [tenant.id]: {
            ...cur,
            staff: (cur.staff || []).filter((s) => (s.id || s.uid) !== (staffDoc.id || staffDoc.uid)),
          },
        };
      });
    }
  };

  const handleToggleTenantMultiBranch = async (tenant) => {
    const sub = tenant.subscription || {};
    const planObj = plans.find((p) => p.id === sub.planId);
    const currAllowed = sub.allowedModules ?? planObj?.allowedModules ?? [];
    const hasMulti = currAllowed.includes('multi_branches');
    const nextAllowed = hasMulti
      ? currAllowed.filter((m) => m !== 'multi_branches')
      : [...currAllowed, 'multi_branches'];
    const currentMaxB = Number(sub.maxBranches ?? planObj?.maxBranches ?? 1);
    const nextMaxB = !hasMulti ? Math.max(2, currentMaxB) : 1;
    await adminUpdateTenantSubscription(tenant.id, {
      allowedModules: nextAllowed,
      maxBranches: nextMaxB,
      customQuotasLocked: true,
    });
    showToast?.(
      !hasMulti
        ? t(`تم تفعيل تعدد الفروع لحساب "${tenant.businessName}"`, `Multi-branch enabled for "${tenant.businessName}"`)
        : t(`تم قصر حساب "${tenant.businessName}" على فرع واحد`, `Single-branch enforced for "${tenant.businessName}"`)
    );
  };

  useEffect(() => {
    if (inspectTenant?.id) {
      fetchTenantWorkMetrics(inspectTenant.id).catch(() => {});
    }
  }, [inspectTenant?.id, fetchTenantWorkMetrics]);

  useEffect(() => {
    if (editingTenantMods) {
      const p = plans.find((x) => x.id === editingTenantMods.subscription?.planId);
      setQuotaDraft({
        maxUsers: Number(editingTenantMods.subscription?.maxUsers ?? p?.maxUsers ?? 3),
        maxBranches: Number(editingTenantMods.subscription?.maxBranches ?? p?.maxBranches ?? 1),
        maxPos: Number(editingTenantMods.subscription?.maxPos ?? p?.maxPos ?? 1),
      });
    }
  }, [editingTenantMods, plans]);

  const updateReqMenuPos = useCallback(() => {
    const btn = reqTriggerRef.current;
    if (!btn || !btn.isConnected) {
      setOpenReqMenuId(null);
      return;
    }
    const rect = btn.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) {
      setOpenReqMenuId(null);
      return;
    }
    const menuWidth = 224;
    const pad = 8;
    const spaceBelow = window.innerHeight - rect.bottom - pad;
    const spaceAbove = rect.top - pad;
    const openUp = spaceBelow < 240 && spaceAbove > spaceBelow;
    const isRtl = document.documentElement.dir !== 'ltr';
    let left = isRtl ? rect.right - menuWidth : rect.left;
    left = Math.max(pad, Math.min(left, window.innerWidth - menuWidth - pad));
    const maxHeight = Math.max(160, Math.min(340, openUp ? spaceAbove - 6 : spaceBelow - 6));
    const top = openUp ? Math.max(pad, rect.top - 6) : Math.min(window.innerHeight - pad, rect.bottom + 6);
    setReqMenuPos({ left, top, openUp, maxHeight });
  }, []);

  useLayoutEffect(() => {
    if (!openReqMenuId) return undefined;
    updateReqMenuPos();
    const onScrollOrResize = () => updateReqMenuPos();
    const onPointerDown = (e) => {
      if (reqMenuRef.current?.contains(e.target) || reqTriggerRef.current?.contains(e.target)) return;
      setOpenReqMenuId(null);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpenReqMenuId(null);
    };
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openReqMenuId, updateReqMenuPos]);

  const sendReqWhatsApp = (req) => {
    const cleanPhone = String(req.phone || '').replace(/[^0-9]/g, '');
    const waPhone = cleanPhone.startsWith('0') ? `2${cleanPhone}` : cleanPhone;
    const msg =
      req.status === 'approved'
        ? `مرحباً ${req.businessName}، تمت الموافقة على اشتراككم وتفعيل باقة (${req.approvedPlanName || req.requestedPlanName}) على منصة المغربي كلاود بنجاح!`
        : req.status === 'rejected'
        ? `مرحباً ${req.businessName}، بخصوص طلب الترقية إلى (${req.requestedPlanName}): ${req.rejectReason || 'يرجى مراجعة بيانات الدفع والتواصل معنا.'}`
        : `مرحباً ${req.businessName}، تم استلام طلب الترقية إلى باقة (${req.requestedPlanName}) وجارٍ مراجعته.`;
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const activeCount = allTenants.filter((x) => x.subscription?.status === 'active').length;
  const trialCount = allTenants.filter((x) => x.subscription?.status === 'trial').length;
  const pendingReqs = subscriptionRequests.filter((r) => r.status === 'pending');

  const estimatedMrrUsd = allTenants.reduce((sum, tenant) => {
    if (tenant.subscription?.status !== 'active') return sum;
    const plan = plans.find((p) => p.id === tenant.subscription?.planId);
    return sum + Number(plan?.monthlyUsd || 29);
  }, 0);

  const filteredTenants = allTenants.filter((ten) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      (ten.businessName || '').toLowerCase().includes(q) ||
      (ten.ownerName || '').toLowerCase().includes(q) ||
      (ten.email || '').toLowerCase().includes(q) ||
      (ten.phone || '').toLowerCase().includes(q)
    );
  });

  const isSuperAdminTenant = (ten) => {
    const em = String(ten?.email || '').trim().toLowerCase();
    return Boolean(ten?.isSuperAdmin || (em && SUPER_ADMIN_EMAILS.includes(em)));
  };

  const isPaidActiveTenant = (ten) => {
    const sub = ten?.subscription || {};
    return sub.status === 'active' || Boolean(sub.convertedFromTrial || sub.subscribedVia);
  };

  // Tab 1 strictly displays Trial / Demo-registered customer accounts ONLY (never Super Admin, never active paid plans)
  const trialTenants = filteredTenants.filter((ten) => !isSuperAdminTenant(ten) && !isPaidActiveTenant(ten));
  const allTrialTenants = allTenants.filter((ten) => !isSuperAdminTenant(ten) && !isPaidActiveTenant(ten));

  // Tab 2 combines all subscriptionRequests + any active paid customer tenants not already listed in subscriptionRequests
  const combinedRequests = React.useMemo(() => {
    const base = [...subscriptionRequests];
    allTenants.forEach((ten) => {
      if (isSuperAdminTenant(ten) || !isPaidActiveTenant(ten)) return;
      const alreadyListed = base.some(
        (r) =>
          r.tenantId === ten.id ||
          (ten.email && r.email && r.email.toLowerCase() === ten.email.toLowerCase()) ||
          (ten.businessName && r.businessName && r.businessName === ten.businessName)
      );
      if (!alreadyListed) {
        const sub = ten.subscription || {};
        const pObj = plans.find((p) => p.id === sub.planId);
        const cycle = sub.billingCycle === 'annual' ? 'annual' : 'monthly';
        base.push({
          id: `active-ten-${ten.id}`,
          tenantId: ten.id,
          businessName: ten.businessName || 'منشأة مفعّلة',
          email: ten.email || '',
          phone: ten.phone || '',
          currentPlanId: sub.planId || 'basic',
          currentPlanName: pObj?.nameAr || sub.planName || 'الأساسية',
          requestedPlanId: sub.planId || 'basic',
          requestedPlanName: pObj?.nameAr || sub.planName || 'الأساسية',
          approvedPlanId: sub.planId || 'basic',
          approvedPlanName: pObj?.nameAr || sub.planName || 'الأساسية',
          billingCycle: cycle,
          amountUsd: cycle === 'annual' ? Number(pObj?.annualUsd || 0) : Number(pObj?.monthlyUsd || 0),
          paymentMethod: 'اشتراك مفعّل',
          paymentNote: 'منشأة مشتركة ومفعّلة بالباقة',
          date: sub.startDate || '',
          status: 'approved',
          isSynthesizedTenant: true,
        });
      }
    });
    return base;
  }, [subscriptionRequests, allTenants, plans]);

  const handleExtendDays = async (tenant, days) => {
    const wasNonPaid = !isPaidActiveTenant(tenant);
    const currentEnd = tenant.subscription?.endDate
      ? new Date(tenant.subscription.endDate)
      : new Date();
    const base = currentEnd > new Date() ? currentEnd : new Date();
    const nextEnd = new Date(base.getTime() + days * 86400000).toISOString().slice(0, 10);
    await adminUpdateTenantSubscription(tenant.id, {
      status: 'active',
      endDate: nextEnd,
      billingCycle: days >= 365 ? 'annual' : 'monthly',
      cycleManuallySet: true,
      convertedFromTrial: Boolean(wasNonPaid || tenant.subscription?.convertedFromTrial),
      subscribedVia: tenant.subscription?.subscribedVia || 'admin_panel',
      activatedAt: new Date().toISOString(),
    });
    if (wasNonPaid) {
      setActiveSubTab('requests');
      setReqFilter('all');
    }
  };

  // Resolve exact billing cycle consistently across Tab 1 (Tenants) and Tab 2 (Upgrade Requests)
  const resolveEffectiveCycle = (sub, latestApprovedReq = null) => {
    if (sub?.cycleManuallySet && sub?.billingCycle) return sub.billingCycle;
    if (latestApprovedReq?.billingCycle) return latestApprovedReq.billingCycle;
    if (sub?.startDate && sub?.endDate) {
      const days = Math.round(
        (new Date(`${sub.endDate}T00:00:00`).getTime() - new Date(`${sub.startDate}T00:00:00`).getTime()) / 86400000
      );
      if (Number.isFinite(days) && days > 0) {
        if (days <= 90) return 'monthly';
        if (days >= 300) return 'annual';
      }
    }
    return sub?.billingCycle || 'monthly';
  };

  const handleChangePlan = async (tenant, planId) => {
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return;
    const wasNonPaid = !isPaidActiveTenant(tenant);
    const planModules = Array.isArray(plan.allowedModules) ? plan.allowedModules : [];
    const activeTrialMods = Object.entries(tenant?.subscription?.moduleTrials || {})
      .filter(([, info]) => info?.expiresAt && new Date(info.expiresAt).getTime() > Date.now())
      .map(([modId]) => modId);
    await adminUpdateTenantSubscription(tenant.id, {
      planId: plan.id,
      planName: plan.nameAr,
      planNameEn: plan.nameEn || plan.nameAr,
      maxBranches: Number(plan.maxBranches || 1),
      maxUsers: Number(plan.maxUsers ?? 1),
      maxPos: Number(plan.maxPos || 1),
      allowedModules: planModules,
      enabledModules: Array.from(new Set([...planModules, ...activeTrialMods])),
      restrictedGroups: Array.isArray(plan.restrictedGroups) ? plan.restrictedGroups : [],
      customQuotasLocked: false,
      customModulesLocked: false,
      status: 'active',
      convertedFromTrial: Boolean(wasNonPaid || tenant.subscription?.convertedFromTrial),
      subscribedVia: 'admin_panel',
      activatedAt: new Date().toISOString(),
    });
    if (wasNonPaid) {
      setActiveSubTab('requests');
      setReqFilter('all');
    }
  };

  // Shared plan-activation badge helper used identically in Tab 1 (Tenants) & Tab 2 (Upgrade Requests)
  const renderPlanTypeBadge = (sub, isExpired, hasApprovedReq, activePlanLabel, effectiveCycle) => {
    const isSubActive = sub?.status === 'active' && !isExpired;
    const cycleToShow = effectiveCycle || sub?.billingCycle || 'monthly';
    if (isSubActive) {
      return (
        <div className="inline-flex flex-col items-center gap-0.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black shadow-2xs">
            <CheckCircle2 className="w-3 h-3" />
            {t('خطة مفعّلة باشتراك', 'Paid Subscription')}
          </span>
          <span className="text-[10px] font-extrabold text-emerald-700">
            {activePlanLabel} ({cycleToShow === 'annual' ? t('سنوي', 'Annual') : t('شهري', 'Monthly')})
          </span>
          {(sub.convertedFromTrial || hasApprovedReq) && (
            <span className="px-2 py-0.2 rounded bg-blue-50 text-blue-700 text-[9px] font-black">
              {t('✓ تم التحويل من تجريبي لاشتراك', '✓ Upgraded from Trial')}
            </span>
          )}
        </div>
      );
    }
    if (sub?.status === 'trial') {
      return (
        <div className="inline-flex flex-col items-center gap-0.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-black">
            <Clock className="w-3 h-3" />
            {t('خطة تجريبية', 'Trial Plan')}
          </span>
          <span className="text-[10px] font-bold text-slate-500">
            {t('فترة تجريبية مجانية (بدون اشتراك)', 'Free Trial — Not Subscribed')}
          </span>
        </div>
      );
    }
    if (sub?.status === 'suspended') {
      return (
        <div className="inline-flex flex-col items-center gap-0.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 text-[11px] font-bold">
            {t('حساب موقوف', 'Suspended')}
          </span>
          <span className="text-[10px] font-bold text-slate-400">
            {sub.convertedFromTrial || sub.subscribedVia || hasApprovedReq
              ? t('كان باشتراك', 'Was Subscribed')
              : t('كان خطة تجريبية', 'Was Trial')}
          </span>
        </div>
      );
    }
    return (
      <div className="inline-flex flex-col items-center gap-0.5">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold">
          {t('منتهية الصلاحية', 'Expired')}
        </span>
        <span className="text-[10px] font-bold text-slate-400">
          {sub?.status === 'trial'
            ? t('كانت خطة تجريبية', 'Was Trial Plan')
            : t('كانت مفعّلة باشتراك', 'Was Paid Plan')}
        </span>
      </div>
    );
  };

  const handlePlanField = (idx, field, value) => {
    const isNumeric = ['monthlyUsd', 'annualUsd', 'maxBranches', 'maxUsers', 'maxPos'].includes(field);
    setEditingPlans((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: isNumeric ? Number(value) : value } : p))
    );
  };

  const handleAddPlanFeature = (planIdx) => {
    const text = (newFeatureInputs[planIdx] || '').trim();
    if (!text) return;
    setEditingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx ? { ...p, featuresAr: [...(p.featuresAr || []), text] } : p
      )
    );
    setNewFeatureInputs((prev) => ({ ...prev, [planIdx]: '' }));
  };

  const handleEditPlanFeature = (planIdx, featIdx, value) => {
    setEditingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx
          ? {
              ...p,
              featuresAr: (p.featuresAr || []).map((f, fi) => (fi === featIdx ? value : f)),
            }
          : p
      )
    );
  };

  const handleRemovePlanFeature = (planIdx, featIdx) => {
    setEditingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx
          ? { ...p, featuresAr: (p.featuresAr || []).filter((_, fi) => fi !== featIdx) }
          : p
      )
    );
  };

  const togglePlanModule = (planIdx, modId) => {
    setEditingPlans((prev) =>
      prev.map((p, i) => {
        if (i !== planIdx) return p;
        const curr = p.allowedModules || [];
        const next = curr.includes(modId) ? curr.filter((m) => m !== modId) : [...curr, modId];
        return { ...p, allowedModules: next };
      })
    );
  };

  const setAllPlanModules = (planIdx, enableAll) => {
    setEditingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx
          ? { ...p, allowedModules: enableAll ? MARKETPLACE_MODULES.map((m) => m.id) : [] }
          : p
      )
    );
  };

  const togglePlanSection = (planIdx, secId) => {
    setEditingPlans((prev) =>
      prev.map((p, i) => {
        if (i !== planIdx) return p;
        const curr = Array.isArray(p.restrictedGroups) ? p.restrictedGroups : [];
        const next = curr.includes(secId) ? curr.filter((x) => x !== secId) : [...curr, secId];
        return { ...p, restrictedGroups: next };
      })
    );
  };

  const setAllPlanSections = (planIdx, openAll) => {
    setEditingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx
          ? { ...p, restrictedGroups: openAll ? [] : CORE_APP_SECTIONS.map((s) => s.id) }
          : p
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Super Admin Hero Header */}
      <div className="rounded-2xl bg-gradient-to-l from-slate-900 via-blue-950 to-emerald-950 p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg no-print">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            SUPER ADMIN CONTROL CENTER
          </div>
          <h1 className="text-2xl font-black">
            {t('لوحة تحكم المدير العام — إدارة منصة ELMGHRABI', 'Super Admin Dashboard — ELMGHRABI SaaS')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {t(
              'تحكم كامل بجميع المنشآت المسجلة، الاشتراكات، التفعيل والتجديد، الباقات والأسعار، والإشعارات العامة على Firebase.',
              'Full control over all tenants, subscriptions, activations, plans, pricing, and platform announcements.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={buildCleanPromoUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-md"
          >
            <ExternalLink className="w-4 h-4" />
            {t('فتح الصفحة الترويجية للسوشيال', 'Open Promo Page')}
          </a>
          <button
            onClick={async () => {
              const url = buildCleanPromoUrl();
              await copyTextWithFallback(url);
              showToast?.(t('تم نسخ رابط الصفحة الترويجية للنشر على السوشيال ميديا!', 'Promo URL copied!'));
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black border border-white/20 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            {t('نسخ رابط الإعلان', 'Copy Promo Link')}
          </button>
          <button
            onClick={async () => {
              const url = buildCleanPromoUrl();
              const postText = buildSocialMediaPost({
                promoUrl: url,
                trialLabels: buildTrialLabels(trialSettings),
              });
              await copyTextWithFallback(postText);
              showToast?.(t('تم نسخ بوست السوشيال ميديا مرفقاً بلينك الصفحة الترويجية!', 'Social post + promo link copied!'));
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-md cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            {t('نسخ بوست السوشيال + اللينك', 'Copy Social Post + Link')}
          </button>
        </div>
      </div>

      {/* SaaS KPIs (hidden in print — print shows table only) */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">{t('إجمالي المنشآت المسجلة', 'Total Businesses')}</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{allTenants.length}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">{t('اشتراكات نشطة / تجريبية', 'Active / Trial')}</div>
            <div className="text-2xl font-black text-emerald-600 mt-1">
              {activeCount} <span className="text-sm text-amber-500 font-bold">/ {trialCount}</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">{t('طلبات اشتراك معلقة', 'Pending Requests')}</div>
            <div className="text-2xl font-black text-rose-600 mt-1">{pendingReqs.length}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">{t('الإيراد الشهري المتوقع', 'Estimated MRR')}</div>
            <div className="text-2xl font-black text-blue-600 mt-1">${estimatedMrrUsd}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 no-print">
        {[
          { id: 'tenants', icon: Building2, label: `${t('المنشآت التجريبية فقط', 'Trial Accounts Only')} (${trialTenants.length})` },
          {
            id: 'requests',
            icon: Clock,
            label: `${t('طلبات الترقية والتفعيل وتفعيل الباقات', 'Plan Activation & Upgrade Requests')} (${pendingReqs.length})`,
          },
          { id: 'plans', icon: Sliders, label: t('التحكم في الباقات والأسعار', 'Plans & Pricing') },
          { id: 'trial-settings', icon: Clock, label: t('إعدادات الفترة التجريبية', 'Trial Settings') },
          { id: 'quick-links', icon: ExternalLink, label: t('الروابط السريعة', 'Quick Links') },
          { id: 'activity', icon: Activity, label: t('نشاط المشتركين وساعات الدخول والخروج', 'Subscribers Activity & Hours') },
          {
            id: 'linked-accounts',
            icon: GitBranch,
            label: t('الحسابات المرتبطة والفروع', 'Linked Accounts & Branches'),
          },
          { id: 'backups', icon: Database, label: t('النسخ الاحتياطي والاسترجاع لأي حساب', 'Account Backup & Restore') },
          { id: 'tutorials', icon: PlayCircle, label: t('فيديوهات الشرح (كيف أبدأ؟)', 'Tutorial Videos') },
          { id: 'broadcast', icon: Megaphone, label: t('إشعار عام للمنصة', 'Global Announcement') },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeSubTab === tab.id
                ? 'gradient-brand-rtl text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-400'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB: Linked Accounts & Activated Branches */}
      {activeSubTab === 'linked-accounts' && (() => {
        const customerTenants = allTenants.filter((ten) => !isSuperAdminTenant(ten));
        const tenantLinkedList = customerTenants.map((ten) => {
          const info = linkedAccountsMap[ten.id] || {};
          const rawBranches = Array.isArray(info.branches) ? info.branches : [];
          const branches =
            rawBranches.length > 0
              ? rawBranches
              : [
                  {
                    id: 'BL0001',
                    locationId: 'BL0001',
                    name: ten.branchName || 'الفرع الرئيسي',
                    city: ten.country || 'مصر',
                    landmark: ten.address || 'المقر الرئيسي',
                    mobile: ten.phone || '',
                    email: ten.email || '',
                    active: true,
                    isPrimaryDefault: true,
                  },
                ];
          const staff = Array.isArray(info.staff) ? info.staff : [];
          const posTerminals = Array.isArray(info.posTerminals) ? info.posTerminals : [];
          const roles = Array.isArray(info.roles) ? info.roles : [];
          const sub = ten.subscription || {};
          const planObj = plans.find((p) => p.id === sub.planId);
          const allowedMods = sub.allowedModules ?? planObj?.allowedModules ?? [];
          const multiBranchEnabled = allowedMods.includes('multi_branches') || Number(sub.maxBranches ?? planObj?.maxBranches ?? 1) > 1;
          const activeBranchesCount = branches.filter((b) => b.active !== false).length;
          const activeStaffCount = staff.filter((s) => s.allowLogin !== false && s.active !== false).length;
          const suspendedStaffCount = staff.length - activeStaffCount;
          return {
            ten,
            sub,
            planObj,
            branches,
            staff,
            posTerminals,
            roles,
            multiBranchEnabled,
            activeBranchesCount,
            activeStaffCount,
            suspendedStaffCount,
          };
        });

        const totalBranchesAll = tenantLinkedList.reduce((acc, item) => acc + item.branches.length, 0);
        const totalActiveBranchesAll = tenantLinkedList.reduce((acc, item) => acc + item.activeBranchesCount, 0);
        const totalStaffAll = tenantLinkedList.reduce((acc, item) => acc + item.staff.length, 0);
        const totalActiveStaffAll = tenantLinkedList.reduce((acc, item) => acc + item.activeStaffCount, 0);
        const totalSuspendedStaffAll = tenantLinkedList.reduce((acc, item) => acc + item.suspendedStaffCount, 0);
        const multiBranchBusinessesCount = tenantLinkedList.filter((item) => item.multiBranchEnabled || item.branches.length > 1).length;

        const q = linkedSearch.trim().toLowerCase();
        const filteredLinkedList = tenantLinkedList.filter((item) => {
          const { ten, branches, staff, multiBranchEnabled, suspendedStaffCount } = item;
          if (linkedStatusFilter === 'multi' && !(multiBranchEnabled || branches.length > 1)) return false;
          if (linkedStatusFilter === 'has_staff' && staff.length === 0) return false;
          if (linkedStatusFilter === 'suspended_staff' && suspendedStaffCount === 0) return false;
          if (linkedStatusFilter === 'active_paid' && !isPaidActiveTenant(ten)) return false;
          if (linkedStatusFilter === 'trial' && isPaidActiveTenant(ten)) return false;
          if (!q) return true;
          const parentMatch =
            (ten.businessName || '').toLowerCase().includes(q) ||
            (ten.ownerName || '').toLowerCase().includes(q) ||
            (ten.email || '').toLowerCase().includes(q) ||
            (ten.phone || '').toLowerCase().includes(q) ||
            (ten.branchName || '').toLowerCase().includes(q);
          if (parentMatch) return true;
          const branchMatch = branches.some(
            (b) =>
              (b.name || '').toLowerCase().includes(q) ||
              (b.locationId || b.id || '').toLowerCase().includes(q) ||
              (b.city || '').toLowerCase().includes(q) ||
              (b.mobile || '').toLowerCase().includes(q)
          );
          if (branchMatch) return true;
          return staff.some(
            (s) =>
              (s.name || '').toLowerCase().includes(q) ||
              (s.username || '').toLowerCase().includes(q) ||
              (s.email || '').toLowerCase().includes(q) ||
              (s.authEmail || '').toLowerCase().includes(q) ||
              (s.branch || '').toLowerCase().includes(q)
          );
        });

        const exportLinkedExcel = () => {
          const headers = [
            'المنشأة الأم',
            'المالك',
            'البريد الإلكتروني الرئيسي',
            'حالة الاشتراك',
            'الباقة',
            'تعدد الفروع',
            'حد الفروع',
            'عدد الفروع المفعلة',
            'أسماء الفروع',
            'عدد الحسابات المرتبطة',
            'تفاصيل الحسابات المرتبطة',
          ];
          const rows = filteredLinkedList.map((item) => [
            item.ten.businessName || '',
            item.ten.ownerName || '',
            item.ten.email || '',
            item.ten.subscription?.status || 'trial',
            item.planObj?.nameAr || item.ten.subscription?.planId || '-',
            item.multiBranchEnabled ? 'مفعل' : 'فرع واحد',
            Number(item.sub.maxBranches ?? item.planObj?.maxBranches ?? 1),
            item.activeBranchesCount,
            item.branches.map((b) => `${b.name} (${b.active === false ? 'موقوف' : 'مفعل'})`).join(' | '),
            item.staff.length,
            item.staff
              .map(
                (s) =>
                  `${s.name || s.username} [${s.branch || 'جميع الفروع'} - ${
                    s.allowLogin !== false && s.active !== false ? 'نشط' : 'موقوف'
                  }]`
              )
              .join(' | '),
          ]);
          downloadExcelCsv({
            headers,
            rows,
            filename: 'elmghrabi-linked-accounts-branches.xlsx',
            sheetName: 'الفروع والحسابات المرتبطة',
          });
        };

        return (
          <div className="space-y-4">
            {/* Summary KPI Strip */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print">
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-slate-500">{t('إجمالي الحسابات الأم', 'Parent Businesses')}</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{tenantLinkedList.length}</div>
                  <div className="text-[10px] font-bold text-indigo-600 mt-0.5">
                    {multiBranchBusinessesCount} {t('مفعّل لتعدد الفروع', 'multi-branch enabled')}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-slate-500">{t('إجمالي الفروع المرتبطة', 'Total Linked Branches')}</div>
                  <div className="text-2xl font-black text-emerald-700 mt-1">
                    {totalActiveBranchesAll}{' '}
                    <span className="text-xs font-bold text-slate-400">/ {totalBranchesAll}</span>
                  </div>
                  <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                    {t('مفعلة حالياً من إجمالي الفروع', 'active out of total branches')}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <GitBranch className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-slate-500">{t('الحسابات الفرعية المرتبطة', 'Linked Staff Accounts')}</div>
                  <div className="text-2xl font-black text-indigo-700 mt-1">{totalStaffAll}</div>
                  <div className="text-[10px] font-bold text-emerald-600 mt-0.5">
                    {totalActiveStaffAll} {t('نشط', 'active')} •{' '}
                    <span className="text-rose-600">{totalSuspendedStaffAll} {t('موقوف', 'suspended')}</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-slate-500">{t('نقاط البيع المسجلة', 'Linked POS Terminals')}</div>
                  <div className="text-2xl font-black text-amber-700 mt-1">
                    {tenantLinkedList.reduce((acc, item) => acc + Math.max(1, item.posTerminals.length), 0)}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                    {t('موزعة على فروع المشتركين', 'across subscriber branches')}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Monitor className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Header & Controls Bar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-indigo-600" />
                    {t('إدارة الحسابات المرتبطة والفروع المفعلة للمشتركين', 'Subscriber Linked Accounts & Activated Branches Control')}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {t(
                      'عرض تفصيلي لكل مشترك وفروعه المفعلة وحسابات الموظفين المرتبطة بها مع تحكم مباشر بالتفعيل والإيقاف وتخصيص الفروع وتغيير كلمات المرور والحدود.',
                      'Inspect every subscriber parent business, activated branches, and linked sub-accounts with live controls.'
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <button
                    type="button"
                    disabled={linkedAccountsBusy}
                    onClick={refreshLinkedAccounts}
                    className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${linkedAccountsBusy ? 'animate-spin' : ''}`} />
                    {linkedAccountsBusy ? t('جاري التحديث...', 'Refreshing...') : t('تحديث الفروع والحسابات', 'Refresh All')}
                  </button>
                  <button
                    type="button"
                    onClick={exportLinkedExcel}
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t('تصدير Excel', 'Export Excel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {t('طباعة التقرير', 'Print Report')}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 no-print">
                <div className="relative flex-1 min-w-[230px]">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    value={linkedSearch}
                    onChange={(e) => setLinkedSearch(e.target.value)}
                    placeholder={t('ابحث باسم المنشأة أو الفرع أو اسم الموظف أو البريد أو الكود...', 'Search business, branch, staff, email or code...')}
                    className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: t('الكل', 'All') },
                    { id: 'multi', label: t('متعدد الفروع', 'Multi-Branch') },
                    { id: 'has_staff', label: t('لديه حسابات مرتبطة', 'Has Linked Staff') },
                    { id: 'suspended_staff', label: t('به حسابات موقوفة', 'Has Suspended Staff') },
                    { id: 'active_paid', label: t('مشترك مدفوع', 'Paid Active') },
                    { id: 'trial', label: t('تجريبي', 'Trial') },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setLinkedStatusFilter(f.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition-all ${
                        linkedStatusFilter === f.id
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cards List per Subscriber */}
            {linkedAccountsBusy && Object.keys(linkedAccountsMap).length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-xs font-bold">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
                {t('جاري تحميل الفروع والحسابات المرتبطة من قاعدة البيانات...', 'Loading branches and linked accounts...')}
              </div>
            ) : filteredLinkedList.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400 text-xs font-bold">
                {t('لا توجد حسابات مطابقة للبحث أو التصفية الحالية.', 'No linked accounts match the current search or filter.')}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredLinkedList.map((item) => {
                  const {
                    ten,
                    sub,
                    planObj,
                    branches,
                    staff,
                    multiBranchEnabled,
                    activeBranchesCount,
                    activeStaffCount,
                    suspendedStaffCount,
                  } = item;
                  const isExpanded = expandedLinkedTenants[ten.id] !== false;
                  const maxB = Number(sub.maxBranches ?? planObj?.maxBranches ?? 1);
                  const maxU = Number(sub.maxUsers ?? planObj?.maxUsers ?? 3);
                  const isPaid = isPaidActiveTenant(ten);
                  const isSuspendedTenant = sub.status === 'suspended';

                  return (
                    <div
                      key={ten.id}
                      className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden break-inside-avoid"
                    >
                      {/* Tenant Card Header */}
                      <div className="p-4 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleExpandLinkedTenant(ten.id)}
                            className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center shrink-0 cursor-pointer no-print"
                            title={isExpanded ? t('طي التفاصيل', 'Collapse') : t('عرض التفاصيل', 'Expand')}
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-black text-sm text-slate-900">{ten.businessName || ten.id}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                  isSuspendedTenant
                                    ? 'bg-rose-100 text-rose-700'
                                    : isPaid
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {isSuspendedTenant
                                  ? t('موقوف', 'Suspended')
                                  : isPaid
                                  ? `${t('مفعل', 'Active')} • ${planObj?.nameAr || sub.planId || ''}`
                                  : t('تجريبي', 'Trial')}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                  multiBranchEnabled ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {multiBranchEnabled ? t('تعدد الفروع مفعل', 'Multi-Branch ON') : t('فرع واحد', 'Single Branch')}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1">
                              <span>{t('المالك:', 'Owner:')} <strong className="text-slate-700">{ten.ownerName || '—'}</strong></span>
                              {ten.phone && <span dir="ltr" className="font-mono">{ten.phone}</span>}
                              {ten.email && <span dir="ltr" className="font-mono">{ten.email}</span>}
                              <span className="text-emerald-700 font-bold">
                                {activeBranchesCount}/{branches.length} {t('فروع مفعلة', 'branches active')}
                              </span>
                              <span className="text-indigo-700 font-bold">
                                {activeStaffCount}/{staff.length} {t('حسابات مرتبطة نشطة', 'staff active')}
                                {suspendedStaffCount > 0 && ` (${suspendedStaffCount} موقوف)`}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Parent Tenant Controls */}
                        <div className="flex flex-wrap items-center gap-2 no-print">
                          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 text-[11px]">
                            <span className="text-slate-500 font-bold">{t('حد الفروع:', 'Max Branches:')}</span>
                            <input
                              key={`${ten.id}-mb-${maxB}`}
                              type="number"
                              min="1"
                              defaultValue={maxB}
                              onBlur={(e) => {
                                const nextB = Math.max(1, Number(e.target.value || 1));
                                if (nextB === maxB) return;
                                const currAllowed = sub.allowedModules ?? planObj?.allowedModules ?? [];
                                const nextAllowed =
                                  nextB > 1 && !currAllowed.includes('multi_branches')
                                    ? [...currAllowed, 'multi_branches']
                                    : currAllowed;
                                adminUpdateTenantSubscription(ten.id, {
                                  maxBranches: nextB,
                                  customQuotasLocked: true,
                                  allowedModules: nextAllowed,
                                });
                              }}
                              className="w-12 px-1 py-0.5 rounded-lg border border-slate-200 text-center font-black text-emerald-700 bg-slate-50"
                            />
                            <span className="text-slate-300">|</span>
                            <span className="text-slate-500 font-bold">{t('المستخدمين:', 'Users:')}</span>
                            <input
                              key={`${ten.id}-mu-${maxU}`}
                              type="number"
                              min="0"
                              defaultValue={maxU}
                              onBlur={(e) => {
                                const nextU = Math.max(0, Number(e.target.value ?? 1));
                                if (nextU === maxU) return;
                                adminUpdateTenantSubscription(ten.id, {
                                  maxUsers: nextU,
                                  customQuotasLocked: true,
                                });
                              }}
                              className="w-12 px-1 py-0.5 rounded-lg border border-slate-200 text-center font-black text-indigo-700 bg-slate-50"
                              title={t('0 = غير محدود', '0 = Unlimited')}
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleTenantMultiBranch(ten)}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${
                              multiBranchEnabled
                                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                            }`}
                          >
                            {multiBranchEnabled ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                            {multiBranchEnabled ? t('إلغاء تعدد الفروع', 'Disable Multi') : t('تفعيل تعدد الفروع', 'Enable Multi')}
                          </button>

                          <button
                            type="button"
                            onClick={() => openBranchModalForTenant(ten, null)}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            {t('إضافة فرع', 'Add Branch')}
                          </button>

                          <button
                            type="button"
                            onClick={() => enterSubscriberAccount(ten)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            {t('دخول للحساب', 'Enter Account')}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-4 grid lg:grid-cols-12 gap-4">
                          {/* Branches Column */}
                          <div className="lg:col-span-5 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                                {t('الفروع المرتبطة والمفعلة', 'Activated Branches')} ({branches.length})
                              </h4>
                              <span className="text-[10px] font-bold text-slate-400">
                                {t('المسموح:', 'Limit:')} {maxB === 0 ? '∞' : maxB}
                              </span>
                            </div>

                            <div className="space-y-2">
                              {branches.map((br) => {
                                const isBrActive = br.active !== false;
                                const staffInBranch = staff.filter(
                                  (s) =>
                                    s.accessAllBranches !== false ||
                                    s.branch === br.name ||
                                    (Array.isArray(s.allowedBranches) && s.allowedBranches.includes(br.name))
                                ).length;

                                return (
                                  <div
                                    key={br.id || br.locationId || br.name}
                                    className={`p-3 rounded-xl border transition-all ${
                                      isBrActive
                                        ? 'border-emerald-200/80 bg-emerald-50/30'
                                        : 'border-rose-200 bg-rose-50/40 opacity-85'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="font-black text-xs text-slate-900">{br.name}</span>
                                          <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-600">
                                            {br.locationId || br.id}
                                          </span>
                                          <span
                                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                                              isBrActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                                            }`}
                                          >
                                            {isBrActive ? t('مفعّل', 'Active') : t('موقوف', 'Disabled')}
                                          </span>
                                          {br.isPrimaryDefault && (
                                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[9px] font-bold">
                                              {t('افتراضي', 'Default')}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[10px] text-slate-500 mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5">
                                          {br.city && <span>{br.city}</span>}
                                          {br.landmark && <span>• {br.landmark}</span>}
                                          {br.mobile && <span dir="ltr" className="font-mono">• {br.mobile}</span>}
                                          <span className="text-indigo-700 font-bold">
                                            • {staffInBranch} {t('حساب مرتبط', 'linked')}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0 no-print">
                                        <button
                                          type="button"
                                          onClick={() => handleToggleBranchActive(ten, br)}
                                          className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                                            isBrActive
                                              ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                          }`}
                                          title={isBrActive ? t('إيقاف الفرع', 'Disable branch') : t('تفعيل الفرع', 'Activate branch')}
                                        >
                                          {isBrActive ? t('إيقاف', 'Disable') : t('تفعيل', 'Activate')}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => openBranchModalForTenant(ten, br)}
                                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                          title={t('تعديل الفرع', 'Edit branch')}
                                        >
                                          <Edit3 className="w-3 h-3" />
                                        </button>
                                        {branches.length > 1 && !br.isPrimaryDefault && (
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteTenantBranch(ten, br)}
                                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                            title={t('حذف الفرع', 'Delete branch')}
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Linked Staff / Sub-Accounts Column */}
                          <div className="lg:col-span-7 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                                <Users className="w-3.5 h-3.5 text-indigo-600" />
                                {t('الحسابات الفرعية المرتبطة (الموظفين والكاشير)', 'Linked Sub-Accounts (Staff & Cashiers)')} ({staff.length})
                              </h4>
                              <span className="text-[10px] font-bold text-slate-400">
                                {t('الحد الأقصى:', 'Limit:')} {maxU === 0 ? '∞' : maxU}
                              </span>
                            </div>

                            {staff.length === 0 ? (
                              <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-[11px] font-bold text-slate-400 bg-slate-50/50">
                                {t('لم يقم هذا المشترك بإنشاء حسابات فرعية أو موظفين حتى الآن.', 'No linked sub-accounts created under this subscriber yet.')}
                              </div>
                            ) : (
                              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                                <table className="w-full text-[11px]">
                                  <thead className="bg-slate-50 text-slate-500">
                                    <tr>
                                      <th className="px-3 py-2 text-start">{t('المستخدم / الحساب', 'Account')}</th>
                                      <th className="px-3 py-2 text-start">{t('الدور', 'Role')}</th>
                                      <th className="px-3 py-2 text-start">{t('الفرع المخصص', 'Assigned Branch')}</th>
                                      <th className="px-3 py-2 text-center">{t('حالة الدخول', 'Login Status')}</th>
                                      <th className="px-3 py-2 text-center no-print">{t('التحكم', 'Controls')}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {staff.map((st) => {
                                      const isEnabled = st.allowLogin !== false && st.active !== false;
                                      const authTargetEmail = st.authEmail || st.email || '';
                                      const hasRealAuthUid =
                                        Boolean(st.uid) && !String(st.uid).startsWith('stf-') && Boolean(authTargetEmail);
                                      const selectedBranchValue =
                                        st.accessAllBranches !== false
                                          ? '__ALL__'
                                          : st.branch || (Array.isArray(st.allowedBranches) && st.allowedBranches[0]) || branches[0]?.name || '__ALL__';

                                      return (
                                        <tr key={st.id || st.uid} className={isEnabled ? 'hover:bg-slate-50/70' : 'bg-rose-50/30'}>
                                          <td className="px-3 py-2.5">
                                            <div className="font-black text-slate-900">{st.name || st.username || '—'}</div>
                                            <div className="text-[10px] text-slate-500 font-mono" dir="ltr">
                                              {st.username ? `@${st.username}` : ''}{' '}
                                              {authTargetEmail ? `• ${authTargetEmail}` : ''}
                                            </div>
                                            {st.mobile && (
                                              <div className="text-[10px] text-slate-400 font-mono" dir="ltr">
                                                {st.mobile}
                                              </div>
                                            )}
                                          </td>
                                          <td className="px-3 py-2.5">
                                            <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-[10px]">
                                              {st.roleName || st.roleId || t('موظف', 'Staff')}
                                            </span>
                                          </td>
                                          <td className="px-3 py-2.5">
                                            <select
                                              value={selectedBranchValue}
                                              onChange={(e) => handleChangeStaffBranch(ten, st, e.target.value)}
                                              className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 max-w-[155px]"
                                            >
                                              <option value="__ALL__">{t('جميع الفروع', 'All Branches')}</option>
                                              {branches.map((br) => (
                                                <option key={br.id || br.name} value={br.name}>
                                                  {br.name}
                                                </option>
                                              ))}
                                            </select>
                                          </td>
                                          <td className="px-3 py-2.5 text-center">
                                            <span
                                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                                                isEnabled
                                                  ? 'bg-emerald-100 text-emerald-700'
                                                  : 'bg-rose-100 text-rose-700'
                                              }`}
                                            >
                                              {isEnabled ? t('مفعل للدخول', 'Active') : t('موقوف', 'Suspended')}
                                            </span>
                                          </td>
                                          <td className="px-3 py-2.5 no-print">
                                            <div className="flex items-center justify-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() => handleToggleStaffLogin(ten, st)}
                                                className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                                                  isEnabled
                                                    ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                                }`}
                                                title={isEnabled ? t('إيقاف دخول الحساب', 'Suspend login') : t('تفعيل دخول الحساب', 'Enable login')}
                                              >
                                                {isEnabled ? t('إيقاف', 'Suspend') : t('تفعيل', 'Activate')}
                                              </button>

                                              {hasRealAuthUid && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    openPasswordModal({
                                                      id: st.uid,
                                                      businessName: `${ten.businessName} — ${st.name || st.username}`,
                                                      ownerName: st.name || st.username || '',
                                                      email: authTargetEmail,
                                                      phone: st.mobile || '',
                                                    })
                                                  }
                                                  className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                                                  title={t('تغيير كلمة المرور للحساب الفرعي', 'Change Sub-Account Password')}
                                                >
                                                  <KeyRound className="w-3.5 h-3.5" />
                                                </button>
                                              )}

                                              <button
                                                type="button"
                                                onClick={() => handleDeleteTenantStaff(ten, st)}
                                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                                title={t('حذف الحساب الفرعي', 'Delete Sub-Account')}
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add / Edit Tenant Branch Modal */}
            {branchModalData && (
              <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
                <form
                  onSubmit={handleSaveBranchModal}
                  className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden"
                >
                  <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GitBranch className="w-5 h-5 text-emerald-400" />
                      <div>
                        <h3 className="font-black text-sm">
                          {branchModalData.branch ? t('تعديل بيانات الفرع', 'Edit Branch') : t('إضافة فرع جديد للمشترك', 'Add New Branch')}
                        </h3>
                        <p className="text-[11px] text-slate-300">{branchModalData.tenant?.businessName}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBranchModalData(null)}
                      className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-5 space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">{t('اسم الفرع *', 'Branch Name *')}</label>
                        <input
                          required
                          value={branchFormDraft.name}
                          onChange={(e) => setBranchFormDraft((p) => ({ ...p, name: e.target.value }))}
                          placeholder={t('مثال: فرع القاهرة الجديدة', 'e.g. New Cairo Branch')}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">{t('كود الفرع', 'Branch Code')}</label>
                        <input
                          value={branchFormDraft.locationId}
                          onChange={(e) => setBranchFormDraft((p) => ({ ...p, locationId: e.target.value }))}
                          placeholder="BL0002"
                          dir="ltr"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">{t('المدينة / المحافظة', 'City')}</label>
                        <input
                          value={branchFormDraft.city}
                          onChange={(e) => setBranchFormDraft((p) => ({ ...p, city: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">{t('رقم الموبايل', 'Mobile')}</label>
                        <input
                          value={branchFormDraft.mobile}
                          onChange={(e) => setBranchFormDraft((p) => ({ ...p, mobile: e.target.value }))}
                          dir="ltr"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">{t('العنوان التفصيلي', 'Address / Landmark')}</label>
                        <input
                          value={branchFormDraft.landmark}
                          onChange={(e) => setBranchFormDraft((p) => ({ ...p, landmark: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">{t('البريد الإلكتروني للفرع', 'Branch Email')}</label>
                        <input
                          type="email"
                          value={branchFormDraft.email}
                          onChange={(e) => setBranchFormDraft((p) => ({ ...p, email: e.target.value }))}
                          dir="ltr"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={branchFormDraft.active !== false}
                        onChange={(e) => setBranchFormDraft((p) => ({ ...p, active: e.target.checked }))}
                        className="w-4 h-4 accent-emerald-600 rounded"
                      />
                      <span className="font-black text-slate-800">{t('الفرع مفعّل ومتاح للعمل حالياً', 'Branch active and enabled')}</span>
                    </label>
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setBranchModalData(null)}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      {t('إلغاء', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={savingBranchForm}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingBranchForm ? t('جاري الحفظ...', 'Saving...') : t('حفظ الفرع', 'Save Branch')}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB 1: Trial Tenants Only */}
      {activeSubTab === 'tenants' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">
            <div>
              <h3 className="font-black text-sm text-slate-900">
                {t('قائمة المنشآت التجريبية فقط والتحكم بالاشتراك', 'Trial Registered Businesses Only')}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {t('تُعرض هنا فقط الحسابات التي سجّلت ودخلت بالنظام التجريبي. لتفعيل باقة ونقل الحساب للباقات المفعّلة استخدم زر «تفعيل باقة» أو انتقل لصفحة «طلبات الترقية والتفعيل».', 'Only trial-registered accounts appear here. Activating a plan moves the account to the Plan Activation & Upgrade Requests tab.')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                disabled={scanningWorkMetrics}
                onClick={() => handleScanAllWorkMetrics(trialTenants)}
                className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Gauge className="w-3.5 h-3.5" />
                {scanningWorkMetrics ? t('جاري الفحص...', 'Scanning...') : t('فحص نسبة العمل للجميع', 'Scan Work %')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {t('طباعة الجدول', 'Print Table')}
              </button>
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('بحث باسم المنشأة أو المالك أو البريد...', 'Search business, owner, email...')}
                  className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('المنشأة والمالك', 'Business & Owner')}</th>
                  <th className="px-4 py-3 text-start">{t('الباقة ونظام الاشتراك', 'Plan & Billing Cycle')}</th>
                  <th className="px-4 py-3 text-center">{t('نسبة العمل', 'Work %')}</th>
                  <th className="px-4 py-3 text-center">{t('نوع الخطة (اشتراك / تجريبية)', 'Plan Type (Paid / Trial)')}</th>
                  <th className="px-4 py-3 text-center">{t('الحالة', 'Status')}</th>
                  <th className="px-4 py-3 text-center">{t('تاريخ الانتهاء', 'Expires')}</th>
                  <th className="px-4 py-3 text-center">{t('التحكم السريع', 'Quick Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trialTenants.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 font-bold">
                      {t('لا توجد منشآت على الفترة التجريبية حالياً — جميع المنشآت المفعّلة موجودة في «طلبات الترقية والتفعيل».', 'No trial accounts remaining — all active accounts are in Upgrade Requests.')}
                    </td>
                  </tr>
                ) : trialTenants.map((ten) => {
                  const workInfo = calcTenantWorkScore(ten);
                  const sub = ten.subscription || {};
                  const trialStart =
                    sub.startDate ||
                    String(ten.registeredAt || ten.createdAt || '').slice(0, 10) ||
                    new Date().toISOString().slice(0, 10);
                  const effectiveTrialEnd =
                    sub.status === 'trial' && !sub.endDateManuallySet && trialStart
                      ? new Date(new Date(`${trialStart}T00:00:00`).getTime() + activeTrialDays * 86400000)
                          .toISOString()
                          .slice(0, 10)
                      : sub.endDate || '';
                  const trialDaysLeft = effectiveTrialEnd
                    ? Math.ceil((new Date(`${effectiveTrialEnd}T23:59:59`).getTime() - Date.now()) / 86400000)
                    : activeTrialDays;
                  const isTenantExpired =
                    sub.status !== 'suspended' &&
                    (sub.status === 'expired' ||
                      (effectiveTrialEnd && new Date(`${effectiveTrialEnd}T23:59:59`).getTime() < Date.now()));
                  const matchedPlanObj = plans.find((p) => p.id === sub.planId);
                  const activePlanLabel = matchedPlanObj?.nameAr || sub.planName || 'الأساسية';
                  const matchedApprovedReq = subscriptionRequests.find(
                    (r) =>
                      r.status === 'approved' &&
                      (r.tenantId === ten.id ||
                        (ten.email && r.email && r.email.toLowerCase() === ten.email.toLowerCase()))
                  );
                  const hasApprovedReq = Boolean(matchedApprovedReq);
                  const effectiveCycle = resolveEffectiveCycle({ ...sub, startDate: trialStart, endDate: effectiveTrialEnd }, matchedApprovedReq);
                  return (
                    <tr key={ten.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-black text-slate-900">{ten.businessName || 'منشأة جديدة'}</div>
                        <div className="text-[11px] text-slate-500">
                          {ten.ownerName} • {ten.email}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono font-extrabold text-[11px]" dir="ltr">
                            <Phone className="w-3 h-3 text-emerald-600" />
                            {ten.phone || t('غير مسجل', 'No phone')}
                          </span>
                          {ten.phone && (
                            <a
                              href={`https://wa.me/${String(ten.phone).replace(/[^0-9]/g, '').replace(/^0/, '20')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 text-[10px] font-bold"
                            >
                              <MessageCircle className="w-2.5 h-2.5" />
                              {t('واتساب', 'WhatsApp')}
                            </a>
                          )}
                          <span className="text-[10px] font-bold text-blue-700 font-mono">
                            {t('تاريخ التسجيل:', 'Registered:')} {trialStart}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-bold text-[10px]">
                            <MapPin className="w-3 h-3 text-amber-600" />
                            {ten.country || 'مصر'} — {ten.address || t('العنوان غير مسجل', 'No address')}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            value={sub.planId || 'basic'}
                            onChange={(e) => handleChangePlan(ten, e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-xs outline-none focus:border-blue-500"
                          >
                            {plans.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.nameAr}
                              </option>
                            ))}
                          </select>
                          <select
                            value={effectiveCycle}
                            onChange={(e) =>
                              adminUpdateTenantSubscription(ten.id, {
                                billingCycle: e.target.value,
                                cycleManuallySet: true,
                              })
                            }
                            className={`px-2 py-1.5 rounded-lg border text-[11px] font-extrabold outline-none cursor-pointer ${
                              effectiveCycle === 'annual'
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                : 'bg-blue-50 border-blue-200 text-blue-700'
                            }`}
                          >
                            <option value="monthly">{t('شهري', 'Monthly')}</option>
                            <option value="annual">{t('سنوي', 'Annual')}</option>
                          </select>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                          <div className="flex items-center gap-1">
                            <span className="text-slate-500 font-bold">{t('حد الفروع:', 'Branches:')}:</span>
                            <input
                              type="number"
                              min="1"
                              defaultValue={Number(sub.maxBranches ?? planObj?.maxBranches ?? 1)}
                              onBlur={(e) => {
                                const nextB = Math.max(1, Number(e.target.value || 1));
                                const currAllowed = sub.allowedModules ?? planObj?.allowedModules ?? [];
                                const nextAllowed =
                                  nextB > 1 && !currAllowed.includes('multi_branches')
                                    ? [...currAllowed, 'multi_branches']
                                    : currAllowed;
                                adminUpdateTenantSubscription(ten.id, {
                                  maxBranches: nextB,
                                  customQuotasLocked: true,
                                  allowedModules: nextAllowed,
                                });
                              }}
                              className="w-12 px-1.5 py-0.5 rounded-lg border border-slate-200 bg-white font-black text-center text-emerald-700"
                              title="حدد عدد الفروع المسموح بها لهذا النشاط"
                            />
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-slate-500 font-bold">{t('حد المستخدمين:', 'Users:')}:</span>
                            <input
                              type="number"
                              min="0"
                              defaultValue={Number(sub.maxUsers ?? planObj?.maxUsers ?? 3)}
                              onBlur={(e) => {
                                const nextU = Math.max(0, Number(e.target.value ?? 1));
                                adminUpdateTenantSubscription(ten.id, {
                                  maxUsers: nextU,
                                  customQuotasLocked: true,
                                });
                              }}
                              className="w-12 px-1.5 py-0.5 rounded-lg border border-blue-200 bg-white font-black text-center text-blue-700"
                              title="حدد عدد المستخدمين للنشاط (0 = غير محدود)"
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="min-w-[115px] space-y-1 text-center">
                          <div className="flex items-center justify-between text-[11px] font-black">
                            <span className="font-mono text-slate-900">{workInfo.pct}%</span>
                            <span className="text-[10px] text-slate-500">{workInfo.label}</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div className={`h-full rounded-full ${workInfo.barClass}`} style={{ width: `${workInfo.pct}%` }} />
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            فواتير:{workInfo.stats.invCount || 0} • أصناف:{workInfo.stats.prodCount || 0}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {renderPlanTypeBadge(sub, isTenantExpired, hasApprovedReq, activePlanLabel, effectiveCycle)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                            sub.status === 'suspended'
                              ? 'bg-rose-100 text-rose-700'
                              : isTenantExpired
                              ? 'bg-amber-100 text-amber-800'
                              : sub.status === 'active'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {sub.status === 'suspended'
                            ? t('موقوف', 'Suspended')
                            : isTenantExpired
                            ? t('منتهي الصلاحية', 'Expired')
                            : sub.status === 'active'
                            ? t('نشط', 'Active')
                            : t('تجريبي', 'Trial')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex flex-col items-center gap-1">
                          <input
                            type="date"
                            value={effectiveTrialEnd}
                            onChange={(e) =>
                              adminUpdateTenantSubscription(ten.id, {
                                endDate: e.target.value,
                                endDateManuallySet: true,
                              })
                            }
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-mono font-bold text-slate-700 text-[11px] outline-none focus:border-blue-500"
                          />
                          <span
                            className={`text-[10px] font-black ${
                              trialDaysLeft <= 0
                                ? 'text-rose-600'
                                : trialDaysLeft <= 5
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {trialDaysLeft <= 0
                              ? t(`انتهت الفترة التجريبية (${activeTrialDays} يوم)`, `${activeTrialDays}-day Trial Ended`)
                              : t(`متبقي ${trialDaysLeft} يوم (من ${activeTrialDays} يوم)`, `${trialDaysLeft}d left of ${activeTrialDays}d`)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => {
                              enterSubscriberAccount(ten);
                              onSelectTab?.('index');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-extrabold cursor-pointer shadow-2xs"
                            title={t('الدخول مباشرة على حساب هذا المشترك', 'Enter Subscriber Account')}
                          >
                            <LogIn className="w-3 h-3" />
                            {t('دخول للحساب', 'Enter')}
                          </button>
                          <button
                            onClick={() => openPasswordModal(ten)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200 font-extrabold cursor-pointer"
                            title={t('تغيير / إعادة تعيين كلمة المرور للمشترك', 'Reset Tenant Password')}
                          >
                            <KeyRound className="w-3 h-3" />
                            {t('كلمة المرور', 'Password')}
                          </button>
                          <button
                            onClick={() => setInspectTenant(ten)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-white hover:bg-slate-900 font-extrabold cursor-pointer shadow-2xs"
                            title={t('عرض تفاصيل الحساب المسجل بالكامل', 'View Full Account Details')}
                          >
                            <Eye className="w-3 h-3" />
                            {t('عرض', 'View')}
                          </button>
                          <button
                            onClick={() => openEditTenantProfile(ten)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800 hover:bg-sky-200 font-extrabold cursor-pointer"
                            title={t('تعديل اسم المشترك والعنوان والموبايل والإيميل', 'Edit Subscriber Name, Address, Phone & Email')}
                          >
                            <Edit3 className="w-3 h-3" />
                            {t('تعديل البيانات', 'Edit Info')}
                          </button>
                          <button
                            onClick={() => setEditingTenantMods(ten)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold cursor-pointer"
                          >
                            <Sliders className="w-3 h-3" />
                            {t('الموديولات', 'Modules')}
                          </button>
                          <button
                            onClick={() => {
                              const defPlan = plans[1] || plans[0];
                              setActivateTargetId(ten.id);
                              setActivatePlanId(defPlan?.id || 'growth');
                              setActivateCycle('monthly');
                              setActivateDays('30');
                              setActivateBranches(String(ten.subscription?.maxBranches ?? defPlan?.maxBranches ?? 3));
                              setActivateUsers(String(ten.subscription?.maxUsers ?? defPlan?.maxUsers ?? 5));
                              setActivatePos(String(ten.subscription?.maxPos ?? defPlan?.maxPos ?? 3));
                              setActivateTrialModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg gradient-brand-rtl text-white font-extrabold cursor-pointer shadow-2xs"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {t('تفعيل باقة ونقل للاشتراكات', 'Activate Plan')}
                          </button>
                          <button
                            onClick={() => {
                              setBackupTenantId(ten.id);
                              setActiveSubTab('backups');
                              listCloudBackupSnapshots(ten.id).then(setAdminCloudSnaps).catch(() => {});
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold cursor-pointer"
                            title={t('نسخ احتياطي / استرجاع لهذا الحساب', 'Backup / Restore Account')}
                          >
                            <Database className="w-3 h-3" />
                            {t('نسخ احتياطي', 'Backup')}
                          </button>
                          <button
                            onClick={() => {
                              setTenantResetOpts({ includeStaffAndRoles: false, includeBranches: false });
                              setTenantResetPwd('');
                              setTenantResetErr('');
                              setResettingTenant(ten);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-extrabold cursor-pointer border border-rose-200"
                            title={t('تصفير بيانات هذا المشترك بالكامل', 'Reset / Wipe Subscriber Data')}
                          >
                            <RotateCcw className="w-3 h-3" />
                            {t('تصفير البيانات', 'Reset Data')}
                          </button>
                          <button
                            onClick={() => handleExtendDays(ten, 30)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            +30 {t('يوم', 'd')}
                          </button>
                          <button
                            onClick={() => handleExtendDays(ten, 365)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold cursor-pointer"
                          >
                            +1 {t('سنة', 'yr')}
                          </button>
                          {sub.status !== 'suspended' ? (
                            <button
                              onClick={() => {
                                setSuspendingTenant(ten);
                                setSuspendReasonInput(
                                  sub.suspendReason ||
                                    'تم إيقاف هذا الحساب مؤقتاً من قِبل إدارة المنصة. يرجى التواصل مع الإدارة على 01124158545 لإعادة التفعيل.'
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold cursor-pointer"
                            >
                              <Ban className="w-3 h-3" />
                              {t('إيقاف', 'Suspend')}
                            </button>
                          ) : (
                            <button
                              onClick={async () => {
                                await adminUpdateTenantSubscription(ten.id, {
                                  status: 'active',
                                  suspendReason: '',
                                  convertedFromTrial: true,
                                  subscribedVia: 'admin_panel',
                                  activatedAt: new Date().toISOString(),
                                });
                                setActiveSubTab('requests');
                                setReqFilter('all');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                            >
                              {t('تفعيل باشتراك', 'Activate Paid')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Upgrade Requests & Active Paid Subscriptions */}
      {activeSubTab === 'requests' && (() => {
        const filteredReqs = combinedRequests.filter((r) => {
          if (reqFilter !== 'all' && r.status !== reqFilter) return false;
          if (reqSearch.trim()) {
            const q = reqSearch.trim().toLowerCase();
            return (
              String(r.businessName || '').toLowerCase().includes(q) ||
              String(r.email || '').toLowerCase().includes(q) ||
              String(r.requestedPlanName || '').toLowerCase().includes(q) ||
              String(r.paymentNote || '').toLowerCase().includes(q)
            );
          }
          return true;
        });
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs no-print">
              <div className="flex flex-wrap gap-1.5 text-xs">
                {[
                  { id: 'all', label: `الكل (${combinedRequests.length})` },
                  { id: 'pending', label: `معلق (${combinedRequests.filter((r) => r.status === 'pending').length})` },
                  { id: 'approved', label: `مفعّل ومعتمد (${combinedRequests.filter((r) => r.status === 'approved').length})` },
                  { id: 'rejected', label: `مرفوض (${combinedRequests.filter((r) => r.status === 'rejected').length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setReqFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl font-extrabold cursor-pointer transition ${
                      reqFilter === f.id ? 'gradient-brand-rtl text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                {allTrialTenants.length > 0 && (
                  <button
                    onClick={() => {
                      setActivateTargetId(allTrialTenants[0]?.id || '');
                      setActivatePlanId(plans[1]?.id || plans[0]?.id || 'growth');
                      setActivateCycle('monthly');
                      setActivateDays('30');
                      setActivateTrialModal(true);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t(`+ تفعيل باقة لحساب تجريبي (${allTrialTenants.length})`, `Activate Trial Account (${allTrialTenants.length})`)}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {t('طباعة الجدول', 'Print Table')}
                </button>
                <div className="relative min-w-[200px] flex-1 max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={reqSearch}
                    onChange={(e) => setReqSearch(e.target.value)}
                    placeholder="بحث باسم المنشأة أو البريد أو الباقة..."
                    className="w-full ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-visible">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-start">{t('المنشأة', 'Business')}</th>
                      <th className="px-4 py-3 text-start">{t('الباقة ونظام الاشتراك بالمنشأة', 'Live Tenant Plan & Cycle')}</th>
                      <th className="px-4 py-3 text-center">{t('نوع الخطة (اشتراك / تجريبية)', 'Plan Type (Paid / Trial)')}</th>
                      <th className="px-4 py-3 text-start">{t('الباقة المطلوبة ومرجع الدفع', 'Requested Plan & Payment')}</th>
                      <th className="px-4 py-3 text-center">{t('المبلغ', 'Amount')}</th>
                      <th className="px-4 py-3 text-center">{t('حالة الطلب', 'Request Status')}</th>
                      <th className="px-4 py-3 text-center">{t('إجراءات', 'Actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReqs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400 font-bold">
                          {t('لا توجد طلبات اشتراك مطابقة حالياً', 'No matching subscription requests')}
                        </td>
                      </tr>
                    ) : (
                      filteredReqs.map((req) => {
                        const matchedTen =
                          allTenants.find((x) => x.id === req.tenantId) ||
                          allTenants.find((x) => req.email && x.email && x.email.toLowerCase() === req.email.toLowerCase()) ||
                          allTenants.find((x) => req.businessName && x.businessName === req.businessName);
                        const liveSub = matchedTen?.subscription || {};
                        const isLiveExpired =
                          liveSub.status !== 'suspended' &&
                          (liveSub.status === 'expired' ||
                            (liveSub.endDate && new Date(`${liveSub.endDate}T23:59:59`).getTime() < Date.now()));
                        const livePlanObj = plans.find((p) => p.id === liveSub.planId);
                        const liveTenantPlan = livePlanObj?.nameAr || liveSub.planName || req.currentPlanName || 'الأساسية';
                        const reqPlanObj = plans.find((p) => p.id === req.requestedPlanId);
                        const reqPlanLabel = reqPlanObj?.nameAr || req.requestedPlanName;
                        const matchedApprovedReq =
                          req.status === 'approved'
                            ? req
                            : subscriptionRequests.find(
                                (r) =>
                                  r.status === 'approved' &&
                                  matchedTen &&
                                  (r.tenantId === matchedTen.id ||
                                    (matchedTen.email && r.email && r.email.toLowerCase() === matchedTen.email.toLowerCase()))
                              );
                        const hasApprovedForTen = Boolean(matchedApprovedReq);
                        const liveEffectiveCycle = resolveEffectiveCycle(liveSub, matchedApprovedReq);
                        return (
                          <tr key={req.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <div className="font-black text-slate-900">{req.businessName}</div>
                              <div className="text-[11px] text-slate-500">{req.email} • {req.date}</div>
                              {(req.phone || matchedTen?.phone) && (
                                <div className="text-[11px] font-mono font-bold text-emerald-700 mt-0.5 flex items-center gap-1" dir="ltr">
                                  <Phone className="w-3 h-3" />
                                  {req.phone || matchedTen?.phone}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {matchedTen ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <select
                                    value={liveSub.planId || 'basic'}
                                    onChange={(e) => handleChangePlan(matchedTen, e.target.value)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-xs outline-none focus:border-blue-500"
                                  >
                                    {plans.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.nameAr}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    value={liveEffectiveCycle}
                                    onChange={(e) =>
                                      adminUpdateTenantSubscription(matchedTen.id, {
                                        billingCycle: e.target.value,
                                        cycleManuallySet: true,
                                      })
                                    }
                                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-extrabold outline-none cursor-pointer ${
                                      liveEffectiveCycle === 'annual'
                                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                        : 'bg-blue-50 border-blue-200 text-blue-700'
                                    }`}
                                  >
                                    <option value="monthly">{t('شهري', 'Monthly')}</option>
                                    <option value="annual">{t('سنوي', 'Annual')}</option>
                                  </select>
                                </div>
                              ) : (
                                <span className="font-bold text-slate-600">{liveTenantPlan}</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {matchedTen ? (
                                renderPlanTypeBadge(liveSub, isLiveExpired, hasApprovedForTen, liveTenantPlan, liveEffectiveCycle)
                              ) : (
                                <span className="text-[11px] font-bold text-slate-500">{req.currentPlanName || '—'}</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              <div className="font-bold text-blue-700 mb-0.5">
                                {reqPlanLabel} ({req.billingCycle === 'annual' ? t('سنوي', 'Annual') : t('شهري', 'Monthly')})
                              </div>
                              <div className="font-bold text-slate-800">
                                {req.country ? `${req.country} — ` : ''}{req.paymentMethod || 'تحويل محلي'}
                              </div>
                              <div className="text-[11px] text-slate-500">{req.paymentNote}</div>
                              {req.couponCode && (
                                <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                                  كوبون: {req.couponCode}
                                </span>
                              )}
                              {req.receiptDataUrl && (
                                <button
                                  onClick={() => setPreviewReceipt(req)}
                                  className="mt-1 ms-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-extrabold cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  {t('عرض الإيصال', 'View Receipt')}
                                </button>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center font-black">${req.amountUsd}</td>
                            <td className="px-4 py-3 text-center">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold inline-block ${
                                  req.status === 'approved'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : req.status === 'rejected'
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {req.status === 'approved'
                                  ? t('تمت الموافقة والتفعيل', 'Approved')
                                  : req.status === 'rejected'
                                  ? t('مرفوض', 'Rejected')
                                  : t('معلق', 'Pending')}
                              </span>
                              {req.status === 'rejected' && req.rejectReason && (
                                <div className="text-[10px] text-rose-600 mt-0.5 max-w-[140px] truncate" title={req.rejectReason}>
                                  {req.rejectReason}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex items-center justify-center gap-1.5">
                                  {matchedTen && (
                                    <button
                                      onClick={() => setInspectTenant(matchedTen)}
                                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 text-white hover:bg-slate-900 font-bold cursor-pointer"
                                      title={t('عرض تفاصيل الحساب', 'View Account Details')}
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      {t('عرض', 'View')}
                                    </button>
                                  )}
                                  {req.status === 'pending' && (
                                  <button
                                    onClick={() => adminApproveRequest(req)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 font-bold cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {t('موافقة وتفعيل', 'Approve')}
                                  </button>
                                )}
                                <button
                                  onClick={(e) => {
                                    if (openReqMenuId === req.id) {
                                      setOpenReqMenuId(null);
                                      reqTriggerRef.current = null;
                                    } else {
                                      reqTriggerRef.current = e.currentTarget;
                                      setOpenReqMenuId(req.id);
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-extrabold cursor-pointer transition ${
                                    openReqMenuId === req.id
                                      ? 'bg-blue-600 text-white shadow-xs'
                                      : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                  }`}
                                >
                                  <MoreVertical className="w-3.5 h-3.5" />
                                  {t('إجراءات', 'Actions')}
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
          </div>
        );
      })()}

      {/* TAB 3: Plans & Pricing Control */}
      {activeSubTab === 'plans' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-black text-sm text-slate-900">
                {t('تعديل أسعار ومميزات الباقات (تُطبق فوراً على الويب سايت وصفحة الاشتراكات)', 'Edit Plan Prices & Features (Live on Website & Subscriptions)')}
              </h3>
              <p className="text-[11px] text-slate-500 font-semibold">
                {t('يمكنك إدخال السعر بالجنيه المصري (ج.م) أو بالدولار ($) مباشرةً وسيتحول تلقائياً لجميع العملات.', 'Enter price directly in EGP or USD — auto-converts across all currencies.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => adminSavePlans(editingPlans)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold text-xs shadow-md cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {t('حفظ وتطبيق الآن', 'Save & Apply Now')}
            </button>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {editingPlans.map((plan, idx) => (
              <div key={plan.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <input
                    value={plan.nameAr || ''}
                    onChange={(e) => handlePlanField(idx, 'nameAr', e.target.value)}
                    className="font-black text-base text-slate-900 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 w-full outline-none focus:border-blue-500"
                  />
                  <label className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 whitespace-nowrap cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(plan.popular)}
                      onChange={(e) => handlePlanField(idx, 'popular', e.target.checked)}
                      className="accent-emerald-600"
                    />
                    {t('الأكثر طلباً', 'Popular')}
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">
                      {t('السعر الشهري (ج.م)', 'Monthly (EGP)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={Math.round(Number(plan.monthlyUsd || 0) * 50)}
                      onChange={(e) => handlePlanField(idx, 'monthlyUsd', Number(e.target.value || 0) / 50)}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/40 font-black text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">
                      {t('السعر السنوي (ج.م)', 'Annual (EGP)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={Math.round(Number(plan.annualUsd || 0) * 50)}
                      onChange={(e) => handlePlanField(idx, 'annualUsd', Number(e.target.value || 0) / 50)}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/40 font-black text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('شهري ($)', 'Monthly ($)')}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={Number(Number(plan.monthlyUsd || 0).toFixed(2))}
                      onChange={(e) => handlePlanField(idx, 'monthlyUsd', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('سنوي ($)', 'Annual ($)')}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={Number(Number(plan.annualUsd || 0).toFixed(2))}
                      onChange={(e) => handlePlanField(idx, 'annualUsd', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-blue-700"
                    />
                  </div>
                  <div className="col-span-2 grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-bold text-slate-500 mb-1">{t('عدد الفروع', 'Branches')}</label>
                      <input
                        type="number"
                        min="1"
                        value={plan.maxBranches}
                        onChange={(e) => handlePlanField(idx, 'maxBranches', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-500 mb-1">{t('المستخدمين (0=∞)', 'Users (0=∞)')}</label>
                      <input
                        type="number"
                        min="0"
                        value={plan.maxUsers}
                        onChange={(e) => handlePlanField(idx, 'maxUsers', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-500 mb-1">{t('نقاط البيع POS', 'Max POS')}</label>
                      <input
                        type="number"
                        min="1"
                        value={plan.maxPos ?? 1}
                        onChange={(e) => handlePlanField(idx, 'maxPos', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-center"
                      />
                    </div>
                  </div>
                </div>

                {/* Dedicated Multi-Branches Permission Toggle per Package */}
                <label
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
                    (plan.allowedModules || []).includes('multi_branches')
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={(plan.allowedModules || []).includes('multi_branches')}
                      onChange={() => togglePlanModule(idx, 'multi_branches')}
                      className="rounded text-emerald-600"
                    />
                    <span>{t('السماح بتعدد الفروع في هذه الباقة', 'Allow Multi-Branches')}</span>
                  </div>
                  <span className="text-[10px] font-black">
                    {(plan.allowedModules || []).includes('multi_branches')
                      ? t(`مفتوح حتى ${plan.maxBranches} فروع`, `Up to ${plan.maxBranches} branches`)
                      : t('مغلق', 'Locked')}
                  </span>
                </label>

                {/* Editable Features List + Add New Feature */}
                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-700">
                      {t('مميزات الباقة (تظهر في الويب سايت):', 'Plan Features:')} ({(plan.featuresAr || []).length})
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pe-1">
                    {(plan.featuresAr || []).map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-center gap-1.5">
                        <input
                          value={feat}
                          onChange={(e) => handleEditPlanFeature(idx, fIdx, e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-[11px] font-bold outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePlanFeature(idx, fIdx)}
                          title={t('حذف الميزة', 'Remove feature')}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <input
                      value={newFeatureInputs[idx] || ''}
                      onChange={(e) =>
                        setNewFeatureInputs((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddPlanFeature(idx);
                        }
                      }}
                      placeholder={t('اكتب ميزة جديدة للباقة...', 'Type new feature...')}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/40 focus:bg-white text-[11px] font-bold outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddPlanFeature(idx)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] whitespace-nowrap cursor-pointer"
                    >
                      + {t('إضافة', 'Add')}
                    </button>
                  </div>
                </div>

                {/* Per-Plan Allowed Core Pages / Sidebar Sections */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-700">
                      {t('الأقسام والصفحات الأساسية في الباقة:', 'Core Sections in Plan:')} ({CORE_APP_SECTIONS.length - (plan.restrictedGroups || []).length}/{CORE_APP_SECTIONS.length})
                    </span>
                    <div className="flex gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setAllPlanSections(idx, true)}
                        className="text-blue-700 font-extrabold hover:underline cursor-pointer"
                      >
                        {t('فتح الكل', 'All')}
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setAllPlanSections(idx, false)}
                        className="text-rose-600 font-bold hover:underline cursor-pointer"
                      >
                        {t('تقييد الكل', 'None')}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pe-1">
                    {CORE_APP_SECTIONS.map((sec) => {
                      const open = !(plan.restrictedGroups || []).includes(sec.id);
                      return (
                        <label
                          key={sec.id}
                          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[10px] font-bold cursor-pointer ${
                            open
                              ? 'bg-blue-50/70 border-blue-300 text-slate-900'
                              : 'bg-rose-50/50 border-rose-200 text-slate-400 line-through'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={open}
                            onChange={() => togglePlanSection(idx, sec.id)}
                            className="rounded text-blue-600"
                          />
                          <span className="truncate">{sec.icon} {sec.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Per-Plan Allowed Modules Checklist */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-700">
                      {t('الموديولات المتاحة لهذه الباقة:', 'Allowed Modules:')} ({(plan.allowedModules || []).length}/{MARKETPLACE_MODULES.length})
                    </span>
                    <div className="flex gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setAllPlanModules(idx, true)}
                        className="text-emerald-700 font-extrabold hover:underline cursor-pointer"
                      >
                        {t('الكل', 'All')}
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setAllPlanModules(idx, false)}
                        className="text-rose-600 font-bold hover:underline cursor-pointer"
                      >
                        {t('إغلاق الكل', 'None')}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pe-1">
                    {MARKETPLACE_MODULES.map((mod) => {
                      const allowed = (plan.allowedModules || []).includes(mod.id);
                      return (
                        <label
                          key={mod.id}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                            allowed
                              ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                              : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={allowed}
                            onChange={() => togglePlanModule(idx, mod.id)}
                            className="rounded text-emerald-600"
                          />
                          <span className="truncate">{mod.icon} {mod.nameAr}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => adminSavePlans(editingPlans)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gradient-brand-rtl text-white font-extrabold text-sm shadow-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t('حفظ وتطبيق الباقات الجديدة على كل المنصة', 'Save & Apply Plans Platform-Wide')}
          </button>
        </div>
      )}

      {/* TAB 4: Tutorial Videos Editor (كيف أبدأ؟) */}
      {activeSubTab === 'tutorials' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-black text-base text-slate-900">
                {t('إدارة فيديوهات الشرح («كيف أبدأ؟» في الشريط العلوي)', 'Manage How-To-Start Tutorial Videos')}
              </h3>
              <p className="text-xs text-slate-500">
                {t('ضع رابط فيديو يوتيوب أو معرف الفيديو (Video ID) لكل قطاع للابتوب والجوال وسيتم تحديثه فوراً لكل العملاء.', 'Paste any YouTube URL or Video ID for Laptop & Mobile.')}
              </p>
            </div>
            <button
              onClick={() => adminSaveTutorials(editingTutorials)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {t('حفظ جميع الفيديوهات', 'Save Videos')}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('القطاع', 'Sector')}</th>
                  <th className="px-3 py-2.5 text-start">{t('رابط / ID فيديو اللابتوب', 'Laptop YouTube URL / ID')}</th>
                  <th className="px-3 py-2.5 text-start">{t('رابط / ID فيديو الجوال', 'Mobile YouTube URL / ID')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {editingTutorials.map((vid, idx) => (
                  <tr key={vid.id}>
                    <td className="px-3 py-2 font-extrabold text-slate-800 whitespace-nowrap">
                      {vid.icon} {vid.name}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        dir="ltr"
                        value={vid.laptopUrl || ''}
                        onChange={(e) =>
                          setEditingTutorials((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, laptopUrl: e.target.value } : x))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono text-xs"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        dir="ltr"
                        value={vid.mobileUrl || ''}
                        onChange={(e) =>
                          setEditingTutorials((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, mobileUrl: e.target.value } : x))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono text-xs"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Free Trial Duration & Dynamic Copy Settings */}
      {activeSubTab === 'trial-settings' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-5">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  {t('إعدادات الفترة التجريبية المجانية للتطبيق', 'App Free Trial Duration Settings')}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {t(
                    'عند تغيير عدد الأيام، تتحدث جميع العناوين والأزرار في الصفحة الترويجية والتسجيل والاشتراكات وشاشة القفل وتواريخ انتهاء الحسابات التجريبية تلقائياً.',
                    'Changing the trial days automatically updates all headings, CTA buttons, lock notices, and active trial end dates platform-wide.'
                  )}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-black shrink-0">
                {previewTrialLabels.daysTextAr}
              </span>
            </div>

            {/* Main App Free Trial Days Presets + Custom Input */}
            <div className="space-y-2.5">
              <label className="block text-xs font-black text-slate-800">
                {t('1) مدة الفترة التجريبية الرئيسية للتطبيق (بالأيام):', '1) Main App Free Trial Duration (Days):')}
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { d: 7, lbl: '7 أيام (أسبوع)' },
                  { d: 14, lbl: '14 يوم (أسبوعين)' },
                  { d: 21, lbl: '21 يوم' },
                  { d: 30, lbl: '30 يوم (شهر)' },
                  { d: 45, lbl: '45 يوم' },
                  { d: 60, lbl: '60 يوم (شهرين)' },
                  { d: 90, lbl: '90 يوم (3 أشهر)' },
                ].map((preset) => (
                  <button
                    key={preset.d}
                    type="button"
                    onClick={() => setTrialDraft((p) => ({ ...p, trialDays: preset.d }))}
                    className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                      Number(trialDraft.trialDays) === preset.d
                        ? 'gradient-brand-rtl text-white border-transparent shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-400'
                    }`}
                  >
                    {preset.lbl}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 pt-1">
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={trialDraft.trialDays}
                  onChange={(e) => setTrialDraft((p) => ({ ...p, trialDays: e.target.value }))}
                  className="w-32 px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-black text-center font-mono focus:border-blue-500 outline-none"
                />
                <span className="text-xs font-bold text-slate-500">
                  {t('يوم (من يوم تسجيل العميل الجديد — أو إعادة تعيين مخصص)', 'days from new business registration')}
                </span>
              </div>
            </div>

            {/* Marketplace Module Trial Days */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <label className="block text-xs font-black text-slate-800">
                {t('2) مدة التجربة المجانية لإضافات سوق الموديولات (بالأيام):', '2) Marketplace Add-on Module Trial Duration (Days):')}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {[3, 7, 14, 30].map((md) => (
                  <button
                    key={md}
                    type="button"
                    onClick={() => setTrialDraft((p) => ({ ...p, moduleTrialDays: md }))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                      Number(trialDraft.moduleTrialDays) === md
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    {md} {md <= 10 ? 'أيام' : 'يوم'}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={trialDraft.moduleTrialDays}
                  onChange={(e) => setTrialDraft((p) => ({ ...p, moduleTrialDays: e.target.value }))}
                  className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-black text-center font-mono outline-none"
                />
              </div>
            </div>

            {/* Optional Custom Overrides */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="text-xs font-black text-slate-800">
                {t('3) تخصيص اختياري للعناوين والأزرار (اتركه فارغاً للتحديث التلقائي الذكي):', '3) Optional Custom Copy (Leave blank for automatic smart titles):')}
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {t('شريط العرض العلوي (الصفحة الترويجية):', 'Top Promo Ribbon Text (Optional):')}
                </label>
                <input
                  value={trialDraft.customHeadlineAr || ''}
                  onChange={(e) => setTrialDraft((p) => ({ ...p, customHeadlineAr: e.target.value }))}
                  placeholder={previewTrialLabels.ribbonAr}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {t('نص زر البدء الرئيسي (Hero CTA Button):', 'Hero Primary Button Label (Optional):')}
                </label>
                <input
                  value={trialDraft.customHeroBtnAr || ''}
                  onChange={(e) => setTrialDraft((p) => ({ ...p, customHeroBtnAr: e.target.value }))}
                  placeholder={previewTrialLabels.heroBtnAr}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => adminSaveTrialSettings(trialDraft)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold shadow-md cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {t('حفظ وتطبيق الفترة التجريبية على كل التطبيق', 'Save & Apply Trial Settings Platform-Wide')}
              </button>
              <button
                type="button"
                onClick={() => setTrialDraft({ ...DEFAULT_TRIAL_SETTINGS })}
                className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {t('استعادة الافتراضي (30 يوم / 7 أيام)', 'Reset Default (30d / 7d)')}
              </button>
            </div>
          </div>

          {/* Live Automatic Headings & Buttons Preview */}
          <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-black text-sm text-emerald-300">
                {t('معاينة مباشرة للعناوين والأزرار التلقائية', 'Live Auto-Generated UI Preview')}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 font-mono text-[11px]">
                {previewTrialLabels.days}d / {previewTrialLabels.moduleDays}d
              </span>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] text-slate-400 font-bold mb-1">1. الشريط الترويجي العلوي:</div>
                <div className="font-extrabold text-amber-300">{previewTrialLabels.ribbonAr}</div>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
                <div className="text-[10px] text-slate-400 font-bold">2. زر الشريط العلوي وزر البداية وبطاقة الباقات:</div>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-block px-3 py-1.5 rounded-full gradient-brand text-white font-bold">
                    {previewTrialLabels.headerBtnAr}
                  </span>
                  <span className="inline-block px-4 py-1.5 rounded-xl gradient-brand text-white font-black">
                    {previewTrialLabels.heroBtnAr}
                  </span>
                </div>
                <div>
                  <span className="inline-block px-4 py-2 rounded-xl bg-white text-slate-900 font-black">
                    {previewTrialLabels.planBtnAr}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] text-slate-400 font-bold mb-1">3. عنوان صفحة إنشاء الحساب:</div>
                <div className="text-slate-200 font-bold">{previewTrialLabels.registerSubAr}</div>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] text-slate-400 font-bold mb-1">4. تنبيه انتهاء المدة التجريبية:</div>
                <div className="text-rose-300 font-black">{previewTrialLabels.endedHeadingAr}</div>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] text-slate-400 font-bold mb-1">5. زر تجربة إضافات سوق الموديولات:</div>
                <span className="inline-block px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-extrabold">
                  {previewTrialLabels.moduleTrialBtnAr}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Live Quick Links Manager */}
      {activeSubTab === 'quick-links' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <ExternalLink className="w-5 h-5 text-blue-600" />
                {t('إدارة الروابط السريعة لتطبيق المغربي كلاود', 'Manage ELMGHRABI Quick Links')}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('تظهر هذه الروابط أسفل الصفحة الرئيسية ولوحة المتابعة. ترك رابط المتاجر أو الشروحات فارغاً يفتح التثبيت التلقائي / رمز QR / الشروحات الخاصة بتطبيق المغربي كلاود تلقائياً.', 'Leave App Store / Tutorials blank to launch built-in ELMGHRABI PWA install, QR, desktop shortcuts & built-in guides.')}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            {[
              { key: 'appleStoreUrl', label: 'Apple Store (iOS)' },
              { key: 'googlePlayUrl', label: 'Google Play (Android)' },
              { key: 'windowsUrl', label: 'Windows App URL' },
              { key: 'macUrl', label: 'Mac App URL' },
              { key: 'anyDeskUrl', label: 'Any Desk Remote Support URL' },
              { key: 'tutorialsUrl', label: 'شروحات (YouTube / Video Playlist)' },
              { key: 'supportWhatsappUrl', label: 'دعم فني (WhatsApp / Helpdesk)' },
              { key: 'subscriptionUrl', label: 'الاشتراك (اتركه فارغاً لفتح صفحة الاشتراكات داخل التطبيق)' },
            ].map((fld) => (
              <div key={fld.key}>
                <label className="block font-extrabold text-slate-700 mb-1">{fld.label}</label>
                <input
                  type="url"
                  dir="ltr"
                  value={quickLinksDraft[fld.key] || ''}
                  onChange={(e) => setQuickLinksDraft((p) => ({ ...p, [fld.key]: e.target.value }))}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-[11px] outline-none focus:border-blue-500"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => adminSaveQuickLinks(quickLinksDraft)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {t('حفظ وتطبيق الروابط الحية الآن', 'Save Live Quick Links')}
            </button>
            <button
              type="button"
              onClick={() => setQuickLinksDraft({ ...DEFAULT_QUICK_LINKS })}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {t('استعادة الروابط الافتراضية', 'Reset Defaults')}
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: Global Announcement Broadcast */}
      {activeSubTab === 'broadcast' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs max-w-2xl space-y-4">
          <h3 className="font-black text-base text-slate-900">
            {t('نشر شريط إشعارات عام لجميع المشتركين', 'Broadcast Global Banner to All Businesses')}
          </h3>
          <textarea
            rows={3}
            value={announceText}
            onChange={(e) => setAnnounceText(e.target.value)}
            placeholder={t('اكتب إعلاناً أو عرضاً يظهر أعلى لوحة التحكم لكل العملاء (اتركه فارغاً للإخفاء)...', 'Type announcement banner (leave empty to clear)...')}
            className="w-full p-3.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
          />
          <div className="flex gap-2">
            <button
              onClick={() => adminSaveAnnouncement(announceText.trim())}
              className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
            >
              {t('نشر الإشعار الآن', 'Publish Announcement')}
            </button>
            <button
              onClick={() => {
                setAnnounceText('');
                adminSaveAnnouncement('');
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {t('إخفاء الإشعار', 'Clear Banner')}
            </button>
          </div>
        </div>
      )}

      {/* TAB: Subscribers Activity & Login/Logout Hours */}
      {activeSubTab === 'activity' && (() => {
        const todayIso = new Date().toISOString().slice(0, 10);
        const nowMs = liveNowMs;
        const isLiveOnline = (s) => {
          if (!s || s.status !== 'online' || s.logoutAt) return false;
          const seenMs = new Date(s.lastSeenAt || s.loginAt || 0).getTime();
          return nowMs - seenMs < 3 * 60 * 1000;
        };
        const formatDurationAr = (mins) => {
          const m = Math.max(0, Math.round(Number(mins || 0)));
          const hrs = Math.floor(m / 60);
          const rem = m % 60;
          if (hrs === 0) return `${rem} د`;
          return `${hrs} س و ${rem} د`;
        };
        const formatStampAr = (iso) => {
          if (!iso) return '—';
          const d = new Date(iso);
          if (isNaN(d.getTime())) return String(iso).slice(0, 16);
          return `${d.toISOString().slice(0, 10)} • ${d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}`;
        };

        const nonAdminSessions = (subscriberSessions || []).filter((s) => !s.isSuperAdminSession);
        const filteredSessions = nonAdminSessions.filter((s) => {
          const onlineNow = isLiveOnline(s);
          if (actStatusFilter === 'online' && !onlineNow) return false;
          if (actStatusFilter === 'offline' && onlineNow) return false;
          if (actTenantFilter !== 'all' && s.tenantId !== actTenantFilter) return false;
          if (actDateFrom && (s.date || '') < actDateFrom) return false;
          if (actDateTo && (s.date || '') > actDateTo) return false;
          const q = actSearch.trim().toLowerCase();
          if (!q) return true;
          return (
            String(s.businessName || '').toLowerCase().includes(q) ||
            String(s.userName || '').toLowerCase().includes(q) ||
            String(s.email || '').toLowerCase().includes(q) ||
            String(s.phone || '').toLowerCase().includes(q)
          );
        });

        // Build per-subscriber aggregate summary across all sessions + registered tenants
        const summaryMap = new Map();
        (allTenants || []).forEach((ten) => {
          if (isSuperAdminTenant(ten)) return;
          summaryMap.set(ten.id, {
            tenantId: ten.id,
            businessName: ten.businessName || 'منشأة مسجلة',
            ownerName: ten.ownerName || '',
            email: ten.email || '',
            phone: ten.phone || '',
            planName: ten.subscription?.planName || 'تجريبي',
            sessionsCount: 0,
            totalMinutes: 0,
            lastLoginAt: ten.lastLoginAt || ten.activeSession?.loginAt || '',
            lastLogoutAt: ten.lastLogoutAt || '',
            lastSeenAt: ten.lastSeenAt || ten.activeSession?.lastSeenAt || '',
            lastPage: ten.lastPage || ten.activeSession?.lastPage || '—',
            deviceLabel: ten.activeDevice || ten.activeSession?.deviceLabel || '—',
            isOnline: Boolean(
              ten.isOnline &&
                (ten.lastSeenAt || ten.activeSession?.lastSeenAt) &&
                nowMs - new Date(ten.lastSeenAt || ten.activeSession?.lastSeenAt).getTime() < 3 * 60 * 1000
            ),
          });
        });

        nonAdminSessions.forEach((s) => {
          const k = s.tenantId || s.userUid;
          const prev = summaryMap.get(k) || {
            tenantId: k,
            businessName: s.businessName || 'مشترك',
            ownerName: s.userName || '',
            email: s.email || '',
            phone: s.phone || '',
            planName: s.planName || 'تجريبي',
            sessionsCount: 0,
            totalMinutes: 0,
            lastLoginAt: '',
            lastLogoutAt: '',
            lastSeenAt: '',
            lastPage: '—',
            deviceLabel: '—',
            isOnline: false,
          };
          prev.sessionsCount += 1;
          prev.totalMinutes += Number(s.durationMinutes || 0);
          if (!prev.phone && s.phone) prev.phone = s.phone;
          if (String(s.loginAt || '') >= String(prev.lastLoginAt || '')) {
            prev.lastLoginAt = s.loginAt || prev.lastLoginAt;
            prev.lastLogoutAt = s.logoutAt || prev.lastLogoutAt;
            prev.lastSeenAt = s.lastSeenAt || prev.lastSeenAt;
            prev.lastPage = s.lastPage || prev.lastPage;
            prev.deviceLabel = s.deviceLabel || prev.deviceLabel;
          }
          if (isLiveOnline(s)) prev.isOnline = true;
          summaryMap.set(k, prev);
        });

        const summaryRows = Array.from(summaryMap.values())
          .filter((row) => {
            if (actStatusFilter === 'online' && !row.isOnline) return false;
            if (actStatusFilter === 'offline' && row.isOnline) return false;
            if (actTenantFilter !== 'all' && row.tenantId !== actTenantFilter) return false;
            const q = actSearch.trim().toLowerCase();
            if (!q) return true;
            return (
              String(row.businessName || '').toLowerCase().includes(q) ||
              String(row.ownerName || '').toLowerCase().includes(q) ||
              String(row.email || '').toLowerCase().includes(q) ||
              String(row.phone || '').toLowerCase().includes(q)
            );
          })
          .sort((a, b) => Number(b.isOnline) - Number(a.isOnline) || String(b.lastLoginAt || '').localeCompare(String(a.lastLoginAt || '')));

        const onlineNowCount = summaryRows.filter((r) => r.isOnline).length;
        const todayLoginsCount = nonAdminSessions.filter((s) => s.date === todayIso).length;
        const grandTotalMinutes = nonAdminSessions.reduce((sum, s) => sum + Number(s.durationMinutes || 0), 0);

        return (
          <div className="space-y-4">
            {/* Real-Time Sync Indicator Banner */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
              <div className="flex items-center gap-2 font-extrabold text-emerald-900">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span>{t('المشاركة اللحظية متصلة — يتم بث نشاط وحالة المشتركين كل 15 ثانية تلقائياً', 'Real-time multi-device presence stream active (15s live sync)')}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={scanningWorkMetrics}
                  onClick={() => handleScanAllWorkMetrics()}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Gauge className="w-3.5 h-3.5" />
                  {scanningWorkMetrics ? t('جاري الفحص...', 'Scanning...') : t('فحص نسبة العمل الفعلية للجميع', 'Scan Work %')}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await refreshLiveActivity?.();
                    setLiveNowMs(Date.now());
                    showToast(t('تم تحديث حالة المتصلين لحظياً', 'Live activity synced'));
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t('تحديث فوري', 'Refresh Now')}
                </button>
              </div>
            </div>

            {/* Live Activity KPIs (hidden on print — table only) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 no-print">
              <div className="bg-white rounded-2xl p-4 border border-emerald-200/80 shadow-xs">
                <div className="text-xs font-bold text-slate-500">{t('متصلون الآن (Online)', 'Online Now')}</div>
                <div className="text-2xl font-black text-emerald-600 mt-1 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  {onlineNowCount}
                </div>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
                <div className="text-xs font-bold text-slate-500">{t('عمليات الدخول اليوم', 'Logins Today')}</div>
                <div className="text-2xl font-black text-blue-700 mt-1">{todayLoginsCount}</div>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
                <div className="text-xs font-bold text-slate-500">{t('إجمالي ساعات الاستخدام المسجلة', 'Total Active Hours')}</div>
                <div className="text-xl font-black text-indigo-700 mt-1 font-mono">{formatDurationAr(grandTotalMinutes)}</div>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
                <div className="text-xs font-bold text-slate-500">{t('أحداث النشاط المباشرة', 'Platform Events')}</div>
                <div className="text-2xl font-black text-slate-900 mt-1">{(platformEvents || []).length}</div>
              </div>
            </div>

            {/* Filters & View Switch */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 no-print">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'summary', label: t('ملخص ساعات المشتركين', 'Subscribers Hours Summary'), icon: Users },
                    { id: 'sessions', label: t('سجل جلسات الدخول والخروج', 'Login & Logout Log'), icon: Clock },
                    { id: 'events', label: t('سجل الأحداث والنشاط المباشر', 'Live Events Feed'), icon: Activity },
                  ].map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setActView(v.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                        actView === v.id ? 'gradient-brand-rtl text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <v.icon className="w-3.5 h-3.5" />
                      {v.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <ExcelToolbar
                    compact
                    filename={`ELMGHRABI-Subscribers-Activity-${todayIso}.xlsx`}
                    headers={
                      actView === 'sessions'
                        ? ['التاريخ', 'المنشأة', 'المستخدم', 'الموبايل', 'وقت الدخول', 'وقت الخروج', 'المدة (دقيقة)', 'آخر صفحة', 'الجهاز']
                        : ['المنشأة', 'المالك', 'الموبايل', 'عدد الجلسات', 'إجمالي الساعات', 'آخر دخول', 'آخر خروج', 'الحالة']
                    }
                    rows={
                      actView === 'sessions'
                        ? filteredSessions.map((s) => [s.date, s.businessName, s.userName, s.phone || '', formatStampAr(s.loginAt), s.logoutAt ? formatStampAr(s.logoutAt) : 'نشطة', s.durationMinutes || 1, s.lastPage || '', s.deviceLabel || ''])
                        : summaryRows.map((r) => [r.businessName, r.ownerName, r.phone || '', r.sessionsCount, formatDurationAr(r.totalMinutes), formatStampAr(r.lastLoginAt), formatStampAr(r.lastLogoutAt), r.isOnline ? 'متصل الآن' : 'غير متصل'])
                    }
                  />
                  <button type="button" onClick={() => window.print()} className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer">
                    <Printer className="w-3.5 h-3.5" /> {t('طباعة', 'Print')}
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-5 gap-2.5 text-xs">
                <div className="relative sm:col-span-2">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    value={actSearch}
                    onChange={(e) => setActSearch(e.target.value)}
                    placeholder={t('بحث باسم المنشأة، المستخدم، البريد أو الموبايل...', 'Search business, user, email, phone...')}
                    className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500"
                  />
                </div>
                <select value={actStatusFilter} onChange={(e) => setActStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="all">{t('الحالة: الكل', 'Status: All')}</option>
                  <option value="online">{t('متصلون الآن (Online)', 'Online Now')}</option>
                  <option value="offline">{t('مسجل خروج / غير متصل', 'Offline')}</option>
                </select>
                <input type="date" value={actDateFrom} onChange={(e) => setActDateFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200" title={t('من تاريخ', 'From Date')} />
                <input type="date" value={actDateTo} onChange={(e) => setActDateTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200" title={t('إلى تاريخ', 'To Date')} />
              </div>
            </div>

            {/* VIEW 1: SUBSCRIBERS SUMMARY TABLE */}
            {actView === 'summary' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-start">{t('المشترك والمنشأة', 'Subscriber')}</th>
                      <th className="px-3 py-3 text-center">{t('الحالة الآن', 'Live Status')}</th>
                      <th className="px-3 py-3 text-center">{t('آخر وقت دخول', 'Last Login')}</th>
                      <th className="px-3 py-3 text-center">{t('آخر وقت خروج', 'Last Logout')}</th>
                      <th className="px-3 py-3 text-center">{t('مرات الدخول', 'Logins')}</th>
                      <th className="px-3 py-3 text-center">{t('إجمالي الساعات', 'Total Hours')}</th>
                      <th className="px-3 py-3 text-center">{t('نسبة العمل', 'Work %')}</th>
                      <th className="px-3 py-3 text-start">{t('آخر صفحة والجهاز', 'Last Page & Device')}</th>
                      <th className="px-3 py-3 text-center no-print">{t('خيار', 'Action')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summaryRows.length === 0 ? (
                      <tr><td colSpan={9} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد بيانات نشاط مطابقة للبحث', 'No subscriber activity matching filters')}</td></tr>
                    ) : (
                      summaryRows.map((row) => {
                        const matchedTenRow = allTenants.find((tItem) => tItem.id === row.tenantId) || {
                          id: row.tenantId,
                          businessName: row.businessName,
                          ownerName: row.ownerName,
                          email: row.email,
                          phone: row.phone,
                        };
                        const workScore = calcTenantWorkScore(matchedTenRow);
                        return (
                        <tr key={row.tenantId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-black text-slate-900">{row.businessName}</div>
                            <div className="text-[11px] text-slate-500">{row.ownerName} • {row.email}</div>
                            {row.phone && <div className="text-[11px] font-mono font-bold text-emerald-700" dir="ltr">{row.phone}</div>}
                            {(matchedTenRow.address || matchedTenRow.country) && (
                              <div className="text-[10px] font-bold text-amber-800 inline-flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 text-amber-600" />
                                {matchedTenRow.country || 'مصر'}{matchedTenRow.address ? ` — ${matchedTenRow.address}` : ''}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 text-center">
                            {row.isOnline ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> متصل الآن
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-bold">
                                غير متصل
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-center font-mono font-bold text-blue-700">{formatStampAr(row.lastLoginAt)}</td>
                          <td className="px-3 py-3 text-center font-mono font-bold text-slate-600">
                            {row.isOnline ? <span className="text-emerald-600 font-extrabold">جلسة مفتوحة</span> : formatStampAr(row.lastLogoutAt || row.lastSeenAt)}
                          </td>
                          <td className="px-3 py-3 text-center font-mono font-black">{row.sessionsCount}</td>
                          <td className="px-3 py-3 text-center font-mono font-black text-indigo-700">{formatDurationAr(row.totalMinutes)}</td>
                          <td className="px-3 py-3">
                            <div className="min-w-[105px] space-y-1">
                              <div className="flex justify-between text-[10px] font-black">
                                <span>{workScore.pct}%</span>
                                <span className="text-slate-400">{workScore.label}</span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                <div className={`h-full rounded-full ${workScore.barClass}`} style={{ width: `${workScore.pct}%` }} />
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-bold text-slate-800">{row.lastPage}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{row.deviceLabel}</div>
                          </td>
                          <td className="px-3 py-3 text-center no-print">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  enterSubscriberAccount(matchedTenRow);
                                  onSelectTab?.('index');
                                }}
                                className="px-2 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-extrabold cursor-pointer"
                                title={t('دخول لحساب المشترك', 'Enter Account')}
                              >
                                {t('دخول', 'Enter')}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActTenantFilter(row.tenantId);
                                  setActView('sessions');
                                }}
                                className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-extrabold cursor-pointer"
                              >
                                {t('الجلسات', 'Sessions')}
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
            )}

            {/* VIEW 2: DETAILED LOGIN / LOGOUT SESSIONS TABLE */}
            {actView === 'sessions' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
                {actTenantFilter !== 'all' && (
                  <div className="px-4 py-2 bg-blue-50 border-b border-blue-100 flex items-center justify-between text-xs font-bold text-blue-800">
                    <span>{t('عرض جلسات مشترك محدد', 'Filtered by subscriber')}</span>
                    <button type="button" onClick={() => setActTenantFilter('all')} className="underline cursor-pointer">{t('عرض كل المشتركين', 'Show all')}</button>
                  </div>
                )}
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-3 text-start">{t('المنشأة والمستخدم', 'Business & User')}</th>
                      <th className="px-3 py-3 text-center">{t('الحالة', 'Status')}</th>
                      <th className="px-3 py-3 text-center">{t('وقت الدخول', 'Login Time')}</th>
                      <th className="px-3 py-3 text-center">{t('وقت الخروج', 'Logout Time')}</th>
                      <th className="px-3 py-3 text-center">{t('مدة الجلسة', 'Duration')}</th>
                      <th className="px-3 py-3 text-start">{t('آخر صفحة مفتوحة', 'Last Page')}</th>
                      <th className="px-3 py-3 text-start">{t('الجهاز والمتصفح', 'Device')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSessions.length === 0 ? (
                      <tr><td colSpan={7} className="p-8 text-center text-slate-400 font-bold">{t('لا توجد جلسات دخول مسجلة حتى الآن', 'No login sessions recorded yet')}</td></tr>
                    ) : (
                      filteredSessions.map((s) => {
                        const online = isLiveOnline(s);
                        return (
                          <tr key={s.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-3">
                              <div className="font-black text-slate-900">{s.businessName}</div>
                              <div className="text-[11px] text-slate-500">{s.userName} ({s.roleName}) {s.phone ? `• ${s.phone}` : ''}</div>
                            </td>
                            <td className="px-3 py-3 text-center">
                              {online ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold">متصل الآن</span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">{s.logoutAt ? 'سجّل خروج' : 'انتهت الجلسة'}</span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-center font-mono font-bold text-emerald-700"><LogIn className="w-3 h-3 inline me-1" />{formatStampAr(s.loginAt)}</td>
                            <td className="px-3 py-3 text-center font-mono font-bold text-rose-700">
                              {online ? '—' : <><LogOut className="w-3 h-3 inline me-1" />{formatStampAr(s.logoutAt || s.lastSeenAt)}</>}
                            </td>
                            <td className="px-3 py-3 text-center font-mono font-black text-indigo-700">{formatDurationAr(s.durationMinutes || 1)}</td>
                            <td className="px-3 py-3 font-bold text-slate-800">{s.lastPage || 'الرئيسية'}</td>
                            <td className="px-3 py-3 text-[11px] font-mono text-slate-500"><Monitor className="w-3 h-3 inline me-1" />{s.deviceLabel || 'Web'}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* VIEW 3: LIVE PLATFORM EVENTS FEED */}
            {actView === 'events' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-xs">
                {(platformEvents || []).length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 font-bold">{t('لا توجد أحداث نشاط مسجلة بعد', 'No events yet')}</div>
                ) : (
                  (platformEvents || []).map((ev) => (
                    <div key={ev.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50">
                      <div className="space-y-0.5">
                        <div className="font-black text-slate-900">{ev.title}</div>
                        <div className="text-[11px] text-slate-500">{ev.detail} {ev.phone ? `• 📱 ${ev.phone}` : ''}</div>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-slate-400">{formatStampAr(ev.createdAt)}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB: Full Account Backup Export & Import for ANY Tenant */}
      {activeSubTab === 'backups' && (() => {
        const filteredAccounts = allTenants.filter((ten) => {
          const q = backupSearch.trim().toLowerCase();
          if (!q) return true;
          return (
            String(ten.businessName || '').toLowerCase().includes(q) ||
            String(ten.ownerName || '').toLowerCase().includes(q) ||
            String(ten.email || '').toLowerCase().includes(q) ||
            String(ten.id || '').toLowerCase().includes(q)
          );
        });
        const chosenTenantId = backupTenantId || filteredAccounts[0]?.id || allTenants[0]?.id || '';
        const chosenTenantObj = allTenants.find((x) => x.id === chosenTenantId) || null;

        const handleAdminExport = async () => {
          if (!chosenTenantId) return;
          setAdminBackupBusy(true);
          try {
            const payload = await exportAccountBackup(chosenTenantId);
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const safeName = String(payload.businessName || chosenTenantId).replace(/[^\w\u0600-\u06FF-]+/g, '-');
            a.download = `ELMGHRABI-FULL-BACKUP-${safeName}-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast(t(`تم تنزيل النسخة الاحتياطية الكاملة لحساب "${payload.businessName}" بنجاح`, 'Full account backup downloaded'));
          } catch (err) {
            showToast(err?.message || 'Backup export failed', 'error');
          } finally {
            setAdminBackupBusy(false);
          }
        };

        const handleAdminFileUpload = (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = JSON.parse(String(reader.result || '{}'));
              setAdminBackupPreview(parsed);
              if (parsed.tenantId && allTenants.some((x) => x.id === parsed.tenantId)) {
                setBackupTenantId(parsed.tenantId);
              }
            } catch {
              showToast(t('ملف JSON غير صالح', 'Invalid JSON file'), 'error');
            }
          };
          reader.readAsText(file);
          e.target.value = '';
        };

        const loadSnaps = async (tid) => {
          if (!tid) return;
          try {
            const list = await listCloudBackupSnapshots(tid);
            setAdminCloudSnaps(list);
          } catch {
            setAdminCloudSnaps([]);
          }
        };

        return (
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                  <Database className="w-5 h-5 text-indigo-600" />
                  {t('النسخ الاحتياطي والاسترجاع الكامل لأي حساب على التطبيق', 'Full Account Backup & Recovery Center')}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {t(
                    'اختر أي حساب منشأة لتصدير نسخة احتياطية كاملة (JSON) أو حفظ نقطة استعادة سحابية أو استرجاع أي بيانات محذوفة بالخطأ بالكامل.',
                    'Select any account to export full JSON backup, save cloud restore points, or restore deleted records.'
                  )}
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  value={backupSearch}
                  onChange={(e) => setBackupSearch(e.target.value)}
                  placeholder={t('بحث باسم المنشأة أو الإيميل...', 'Search account...')}
                  className="w-full ps-8 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold outline-none"
                />
              </div>
            </div>

            {/* Select Target Account */}
            <div className="grid md:grid-cols-12 gap-3 items-end p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="md:col-span-7">
                <label className="block font-black text-slate-700 mb-1">{t('الحساب المستهدف للنسخ الاحتياطي أو الاسترجاع:', 'Target Account:')}</label>
                <select
                  value={chosenTenantId}
                  onChange={(e) => {
                    setBackupTenantId(e.target.value);
                    loadSnaps(e.target.value);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-indigo-300 bg-white font-extrabold text-slate-900"
                >
                  {filteredAccounts.map((ten) => (
                    <option key={ten.id} value={ten.id}>
                      {ten.businessName || ten.ownerName || ten.id} — {ten.email || ten.id} ({ten.subscription?.status === 'active' ? 'مشترك' : 'تجريبي'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!chosenTenantId || adminBackupBusy}
                  onClick={handleAdminExport}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  {t('تصدير نسخة كاملة (JSON)', 'Export Full JSON')}
                </button>
                <button
                  type="button"
                  disabled={!chosenTenantId}
                  onClick={() => loadSnaps(chosenTenantId)}
                  className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 font-bold hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t('عرض النقاط', 'Load Points')}
                </button>
              </div>
            </div>

            {chosenTenantObj && (
              <div className="grid md:grid-cols-2 gap-4">
                {/* Save Cloud Restore Point */}
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                  <div className="font-black text-sm text-indigo-900 flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4 text-indigo-600" />
                    {t('حفظ نقطة استعادة سحابية لهذا الحساب', 'Save Cloud Restore Point')}
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {t('تُحفظ نقطة الاستعادة في السحابة داخل الحساب ويمكنك استرجاعها لاحقاً بضغطة زر دون الحاجة لملف خارجي.', 'Saved inside the tenant cloud storage for 1-click recovery anytime.')}
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={adminSnapLabel}
                      onChange={(e) => setAdminSnapLabel(e.target.value)}
                      placeholder={t('وصف اختياري (مثلاً: قبل الجرد الشهري)...', 'Optional snapshot label...')}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                    />
                    <button
                      type="button"
                      disabled={adminBackupBusy}
                      onClick={async () => {
                        setAdminBackupBusy(true);
                        try {
                          await saveCloudBackupSnapshot(chosenTenantId, adminSnapLabel.trim() || undefined);
                          setAdminSnapLabel('');
                          await loadSnaps(chosenTenantId);
                          showToast(t('تم حفظ نقطة الاستعادة السحابية للحساب بنجاح!', 'Cloud snapshot saved!'));
                        } finally {
                          setAdminBackupBusy(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {t('حفظ نقطة الآن', 'Save Snapshot')}
                    </button>
                  </div>
                </div>

                {/* Import JSON Backup & Restore */}
                <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
                  <div className="font-black text-sm text-blue-900 flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-blue-600" />
                    {t('استيراد واسترجاع من ملف JSON للحساب المختار', 'Import & Restore JSON to Selected Account')}
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {t('ارفع ملف النسخة الاحتياطية لاسترجاع الفواتير والأصناف والعملاء والموظفين والخزينة والشفتات وأي بيانات محذوفة بالخطأ.', 'Upload a backup file to restore deleted invoices, stock, contacts, shifts, treasury, and settings.')}
                  </p>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {t('رفع ملف النسخة الاحتياطية (JSON)', 'Upload Backup JSON')}
                    <input type="file" accept=".json,application/json" onChange={handleAdminFileUpload} className="hidden" />
                  </label>

                  {adminBackupPreview && (
                    <div className="p-3.5 rounded-2xl bg-white border border-blue-200 space-y-2.5">
                      <div className="flex items-center justify-between font-black text-slate-900">
                        <span>{t('النسخة:', 'Backup:')} {adminBackupPreview.businessName || adminBackupPreview.tenantId}</span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {adminBackupPreview.exportedAt ? String(adminBackupPreview.exportedAt).slice(0, 16) : ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                        {Object.entries(adminBackupPreview.counts || {}).map(([k, v]) => (
                          <span key={k} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {k}: {v}
                          </span>
                        ))}
                      </div>
                      <select
                        value={adminRestoreMode}
                        onChange={(e) => setAdminRestoreMode(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                      >
                        <option value="merge">{t('دمج واستعادة المحذوف فقط (يحافظ على الأحدث) — موصى به', 'Merge & Restore Missing/Deleted (Recommended)')}</option>
                        <option value="replace">{t('استبدال كامل لحالة النسخة الاحتياطية', 'Exact Full Replace')}</option>
                      </select>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setAdminBackupPreview(null)} className="px-3 py-1.5 rounded-lg bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
                        <button
                          type="button"
                          disabled={adminBackupBusy}
                          onClick={async () => {
                            if (!window.confirm(t(`تأكيد استرجاع البيانات إلى حساب "${chosenTenantObj.businessName}"؟ سيتم حفظ نسخة حماية تلقائية قبل التنفيذ.`, `Restore backup to "${chosenTenantObj.businessName}"?`))) return;
                            setAdminBackupBusy(true);
                            try {
                              await importAccountBackup(adminBackupPreview, {
                                targetTenantId: chosenTenantId,
                                restoreMode: adminRestoreMode,
                              });
                              setAdminBackupPreview(null);
                              await loadSnaps(chosenTenantId);
                            } catch (err) {
                              showToast(err?.message || 'Restore failed', 'error');
                            } finally {
                              setAdminBackupBusy(false);
                            }
                          }}
                          className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {adminBackupBusy ? t('جاري الاسترجاع...', 'Restoring...') : t('استرجاع للحساب الآن', 'Restore Account Now')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Cloud Restore Points History for Chosen Tenant */}
            <div className="rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="font-black text-slate-800">
                  {t('نقاط الاستعادة السحابية للحساب المختار', 'Cloud Restore Points for Selected Account')} ({adminCloudSnaps.length})
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {adminCloudSnaps.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 font-bold">
                    {t('لا توجد نقاط استعادة سحابية محفوظة أو اضغط «عرض النقاط» لتحميلها', 'No cloud restore points yet — click Save Snapshot or Load Points')}
                  </div>
                ) : (
                  adminCloudSnaps.map((sn) => (
                    <div key={sn.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-black text-slate-900">{sn.label}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {String(sn.createdAt || '').slice(0, 16)} • {sn.counts?.invoices ?? 0} فواتير • {sn.counts?.products ?? 0} أصناف • {sn.counts?.contacts ?? 0} عملاء
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(t(`استعادة نقطة "${sn.label}" لهذا الحساب؟`, `Restore "${sn.label}"?`))) return;
                            setAdminBackupBusy(true);
                            try {
                              await importAccountBackup(sn.payloadJson, {
                                targetTenantId: chosenTenantId,
                                restoreMode: 'merge',
                              });
                            } finally {
                              setAdminBackupBusy(false);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-extrabold cursor-pointer"
                        >
                          {t('استعادة للحساب', 'Restore')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const blob = new Blob([sn.payloadJson || '{}'], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `ELMGHRABI-SNAPSHOT-${sn.id}.json`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-bold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCloudBackupSnapshot(chosenTenantId, sn.id).then(() => loadSnaps(chosenTenantId))}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })()}
      {/* Per-Account Modules Control Modal */}
      {editingTenantMods && (() => {
        const liveTenant = allTenants.find((x) => x.id === editingTenantMods.id) || editingTenantMods;
        const plan = plans.find((p) => p.id === liveTenant.subscription?.planId);
        const currAllowed =
          liveTenant.subscription?.allowedModules ??
          plan?.allowedModules ??
          MARKETPLACE_MODULES.map((m) => m.id);
        const currEnabled = liveTenant.subscription?.enabledModules || [];
        const currRestricted = liveTenant.subscription?.restrictedGroups || [];
        const currMaxUsers = Number(liveTenant.subscription?.maxUsers ?? plan?.maxUsers ?? 3);
        const currMaxBranches = Number(liveTenant.subscription?.maxBranches ?? plan?.maxBranches ?? 1);
        const currMaxPos = Number(liveTenant.subscription?.maxPos ?? plan?.maxPos ?? 1);

        const toggleAccountMod = (modId) => {
          const nextAllowed = currAllowed.includes(modId)
            ? currAllowed.filter((m) => m !== modId)
            : [...currAllowed, modId];
          const nextEnabled = nextAllowed.includes(modId)
            ? Array.from(new Set([...currEnabled, modId]))
            : currEnabled.filter((m) => m !== modId);
          adminUpdateTenantSubscription(liveTenant.id, {
            allowedModules: nextAllowed,
            enabledModules: nextEnabled,
            customModulesLocked: true,
          });
        };

        const toggleSection = (secId) => {
          const nextRestricted = currRestricted.includes(secId)
            ? currRestricted.filter((x) => x !== secId)
            : [...currRestricted, secId];
          adminUpdateTenantSubscription(liveTenant.id, {
            restrictedGroups: nextRestricted,
          });
        };

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-black text-base text-slate-900">
                    {t('التحكم الكامل في صلاحيات وحدود الحساب:', 'Full Account Restrictions & Limits:')} {liveTenant.businessName}
                  </h3>
                  <div className="text-xs text-slate-500">{liveTenant.email}</div>
                </div>
                <button onClick={() => setEditingTenantMods(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1. Custom Per-Account Limits: Max Users, Max Branches, Max POS */}
              <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-black text-slate-800">{t('تقييد وتحديد الفروع والمستخدمين لهذا النشاط:', 'Per-Account Branch & User Quotas:')}</div>
                  <button
                    type="button"
                    onClick={async () => {
                      const nextBranches = Math.max(1, Number(quotaDraft.maxBranches || 1));
                      const nextUsers = Math.max(0, Number(quotaDraft.maxUsers ?? 1));
                      const nextPos = Math.max(1, Number(quotaDraft.maxPos || 1));
                      const nextAllowed =
                        nextBranches > 1 && !currAllowed.includes('multi_branches')
                          ? [...currAllowed, 'multi_branches']
                          : currAllowed;
                      await adminUpdateTenantSubscription(liveTenant.id, {
                        maxUsers: nextUsers,
                        maxBranches: nextBranches,
                        maxPos: nextPos,
                        customQuotasLocked: true,
                        allowedModules: nextAllowed,
                      });
                      showToast(t(`تم حفظ حد (${nextUsers === 0 ? 'غير محدود' : nextUsers}) مستخدم و(${nextBranches}) فرع لهذا النشاط`, 'Limits updated'));
                    }}
                    className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer"
                  >
                    {t('حفظ الحدود', 'Save Quotas')}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('حد المستخدمين (0 = غير محدود)', 'Max Users (0 = ∞)')}</label>
                    <input
                      type="number"
                      min="0"
                      value={quotaDraft.maxUsers}
                      onChange={(e) => setQuotaDraft((p) => ({ ...p, maxUsers: e.target.value }))}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-black text-center"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('عدد الفروع المخصصة للنشاط', 'Allowed Branches')}</label>
                    <input
                      type="number"
                      min="1"
                      value={quotaDraft.maxBranches}
                      onChange={(e) => setQuotaDraft((p) => ({ ...p, maxBranches: e.target.value }))}
                      className="w-full px-3 py-1.5 rounded-xl border border-emerald-300 bg-white font-black text-center text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">{t('نقاط البيع (POS)', 'Max POS')}</label>
                    <input
                      type="number"
                      min="1"
                      value={quotaDraft.maxPos}
                      onChange={(e) => setQuotaDraft((p) => ({ ...p, maxPos: e.target.value }))}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-black text-center"
                    />
                  </div>
                </div>

                {/* Reset Buttons Permission Grant (مخفية افتراضياً عن جميع المشتركين) */}
                <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-slate-800">
                      {t('صلاحية ظهور أزرار التصفير لهذا المشترك:', 'Grant Reset Buttons Permission:')}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {t(
                        'افتراضياً أزرار التصفير مخفية عن جميع المشتركين ولا تظهر إلا عند تفعيل هذا الخيار.',
                        'Reset buttons are hidden for all subscribers unless explicitly enabled here.'
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const nextGrant = !Boolean(liveTenant.subscription?.allowResetButtons === true);
                      await adminUpdateTenantSubscription(liveTenant.id, { allowResetButtons: nextGrant });
                      showToast(
                        nextGrant
                          ? t(`تم منح صلاحية أزرار التصفير لحساب ${liveTenant.businessName}`, 'Reset buttons enabled for tenant')
                          : t(`تم إخفاء أزرار التصفير عن حساب ${liveTenant.businessName}`, 'Reset buttons hidden for tenant')
                      );
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer border transition ${
                      liveTenant.subscription?.allowResetButtons === true
                        ? 'bg-rose-600 text-white border-rose-700 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {liveTenant.subscription?.allowResetButtons === true
                      ? t('✓ مفعّل للمشترك (اضغط للإخفاء)', '✓ Enabled (Click to Hide)')
                      : t('مخفي عن المشترك (اضغط للسماح)', 'Hidden (Click to Grant)')}
                  </button>
                </div>
              </div>

              {/* 2. Core App Sections Toggle (Restrict / Allow ANY section) */}
              <div className="space-y-2">
                <div className="text-xs font-black text-slate-800">{t('الأقسام الأساسية المفتوحة لهذا الحساب (ألغِ التحديد لتقييد القسم):', 'Allowed Core Sections:')}</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {CORE_APP_SECTIONS.map((sec) => {
                    const open = !currRestricted.includes(sec.id);
                    return (
                      <label
                        key={sec.id}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          open ? 'bg-blue-50/70 border-blue-300 text-slate-900' : 'bg-rose-50/50 border-rose-200 text-slate-400 line-through'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={open}
                          onChange={() => toggleSection(sec.id)}
                          className="rounded text-blue-600"
                        />
                        <span className="truncate">{sec.icon} {sec.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 3. Add-on Modules Toggle */}
              <div className="space-y-2">
                <div className="text-xs font-black text-slate-800">{t('الموديولات والإضافات المتاحة لهذا الحساب:', 'Allowed Modules & Add-ons:')}</div>
                <div className="grid sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pe-1">
                  {MARKETPLACE_MODULES.map((mod) => {
                    const open = currAllowed.includes(mod.id);
                    return (
                      <label
                        key={mod.id}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          open
                            ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={open}
                          onChange={() => toggleAccountMod(mod.id)}
                          className="rounded text-emerald-600"
                        />
                        <span className="truncate">{mod.icon} {mod.nameAr}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              {currAllowed.includes('realestate') && (
                <div className="bg-amber-50/70 rounded-2xl p-3.5 border border-amber-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-900">
                      {t('الصفحات المفعّلة في قسم العقارات لهذا الحساب:', 'Enabled Real Estate Sub-Pages:')}
                    </span>
                    <button
                      type="button"
                      onClick={() => adminUpdateTenantSubscription(liveTenant.id, { realestatePages: null })}
                      className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                    >
                      {t('تشغيل كل الصفحات', 'Enable All Pages')}
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {REALESTATE_SUBPAGES.map((sp) => {
                      const activeList = Array.isArray(liveTenant.subscription?.realestatePages)
                        ? liveTenant.subscription.realestatePages
                        : REALESTATE_SUBPAGES.map((x) => x.id);
                      const checked = activeList.includes(sp.id);
                      return (
                        <label key={sp.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 text-[11px] font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const nextPages = checked
                                ? activeList.filter((x) => x !== sp.id)
                                : [...activeList, sp.id];
                              adminUpdateTenantSubscription(liveTenant.id, { realestatePages: nextPages });
                            }}
                            className="rounded text-amber-600"
                          />
                          <span className="truncate">{sp.labelAr}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
              {currAllowed.includes('solar') && (
                <div className="bg-yellow-50/80 rounded-2xl p-3.5 border border-amber-200/90 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-900">
                      {t('الصفحات المفعّلة في قسم الطاقة الشمسية لهذا الحساب:', 'Enabled Solar Energy Sub-Pages:')}
                    </span>
                    <button
                      type="button"
                      onClick={() => adminUpdateTenantSubscription(liveTenant.id, { solarPages: null })}
                      className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                    >
                      {t('تشغيل كل الصفحات', 'Enable All Pages')}
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {SOLAR_SUBPAGES.map((sp) => {
                      const activeList = Array.isArray(liveTenant.subscription?.solarPages)
                        ? liveTenant.subscription.solarPages
                        : SOLAR_SUBPAGES.map((x) => x.id);
                      const checked = activeList.includes(sp.id);
                      return (
                        <label key={sp.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 text-[11px] font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const nextPages = checked
                                ? activeList.filter((x) => x !== sp.id)
                                : [...activeList, sp.id];
                              adminUpdateTenantSubscription(liveTenant.id, { solarPages: nextPages });
                            }}
                            className="rounded text-amber-600"
                          />
                          <span className="truncate">{sp.labelAr}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
              {currAllowed.includes('salons') && (
                <div className="bg-rose-50/70 rounded-2xl p-3.5 border border-rose-200/90 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-rose-900">
                      {t('الصفحات المفعّلة في قسم الكوافيرات ومستلزماتها لهذا الحساب:', 'Enabled Salon & Beauty Sub-Pages:')}
                    </span>
                    <button
                      type="button"
                      onClick={() => adminUpdateTenantSubscription(liveTenant.id, { salonsPages: null })}
                      className="text-[11px] font-bold text-rose-800 hover:underline cursor-pointer"
                    >
                      {t('تشغيل كل الصفحات', 'Enable All Pages')}
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {SALON_SUBPAGES.map((sp) => {
                      const activeList = Array.isArray(liveTenant.subscription?.salonsPages)
                        ? liveTenant.subscription.salonsPages
                        : SALON_SUBPAGES.map((x) => x.id);
                      const checked = activeList.includes(sp.id);
                      return (
                        <label key={sp.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-[11px] font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const nextPages = checked
                                ? activeList.filter((x) => x !== sp.id)
                                : [...activeList, sp.id];
                              adminUpdateTenantSubscription(liveTenant.id, { salonsPages: nextPages });
                            }}
                            className="rounded text-rose-600"
                          />
                          <span className="truncate">{sp.labelAr}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminUpdateTenantSubscription(liveTenant.id, {
                        allowedModules: MARKETPLACE_MODULES.map((m) => m.id),
                        enabledModules: MARKETPLACE_MODULES.map((m) => m.id),
                        restrictedGroups: [],
                        salonsPages: null,
                      });
                      await adminUpdateTenantProfile(liveTenant.id, { activeSector: null });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-extrabold cursor-pointer"
                  >
                    {t('فتح الكل لهذا الحساب', 'Unlock All')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      adminUpdateTenantSubscription(liveTenant.id, {
                        allowedModules: [],
                        enabledModules: [],
                        restrictedGroups: CORE_APP_SECTIONS.map((s) => s.id),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 font-bold cursor-pointer"
                  >
                    {t('تقييد الكل', 'Lock All')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminUpdateTenantSubscription(liveTenant.id, {
                        allowedModules: ['salons'],
                        enabledModules: ['salons'],
                        customModulesLocked: true,
                        restrictedGroups: [],
                        salonsPages: null,
                      });
                      await adminUpdateTenantProfile(liveTenant.id, {
                        activeSector: {
                          sector: 'إدارة الكوافيرات ومستلزماتها (تشغيل مستقل)',
                          focusMode: true,
                          coreGroups: [],
                          essentialModules: ['salons'],
                          updatedAt: new Date().toISOString(),
                        },
                      });
                      showToast(t(`تم تشغيل قسم الكوافيرات ومستلزماته لوحده لحساب ${liveTenant.businessName}`, 'Standalone Salons mode enabled'));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-fuchsia-50 border border-fuchsia-200 text-fuchsia-800 font-black cursor-pointer"
                  >
                    💇‍♀️ {t('تشغيل الكوافيرات لوحده', 'Salons Standalone')}
                  </button>
                </div>
                <button
                  onClick={() => setEditingTenantMods(null)}
                  className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer"
                >
                  {t('تم', 'Done')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Suspend Tenant with Custom Reason Modal */}
      {suspendingTenant && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-sm text-rose-700 flex items-center gap-2">
                <Ban className="w-4 h-4" />
                {t('إيقاف حساب منشأة:', 'Suspend Business:')} {suspendingTenant.businessName}
              </h3>
              <button onClick={() => setSuspendingTenant(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600 font-bold">
              {t(
                'سيتم إغلاق جميع صفحات التطبيق فوراً عن هذا الحساب وجميع موظفيه وستظهر لهم الرسالة التالية عند محاولة التنقل:',
                'All app pages will be immediately locked for this business and its staff with the message below:'
              )}
            </p>
            <div>
              <label className="block font-extrabold text-slate-700 mb-1">
                {t('رسالة / سبب الإيقاف (تظهر للعميل):', 'Suspension Reason / Message:')}
              </label>
              <textarea
                rows={3}
                value={suspendReasonInput}
                onChange={(e) => setSuspendReasonInput(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-rose-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSuspendingTenant(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
              >
                {t('إلغاء', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminUpdateTenantSubscription(suspendingTenant.id, {
                    status: 'suspended',
                    suspendReason: suspendReasonInput.trim(),
                  });
                  setSuspendingTenant(null);
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer"
              >
                {t('تأكيد إيقاف الحساب فوراً', 'Confirm Immediate Suspend')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Super Admin Tenant Data Reset Modal */}
      {resettingTenant && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-t-4 border-t-rose-600 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-rose-600" />
                {t('تصفير بيانات المشترك:', 'Reset Subscriber Data:')} {resettingTenant.businessName}
              </h3>
              <button
                type="button"
                onClick={() => setResettingTenant(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-1 text-[11px]">
              <div><span className="font-bold text-slate-500">{t('البريد:', 'Email:')}</span> <span className="font-mono font-bold text-slate-800">{resettingTenant.email}</span></div>
              <div className="font-bold text-rose-700">
                {t(
                  'سيتم تصفير وحذف كل المبيعات، المشتريات، المصاريف، الأصناف، العملاء والموردين، الأقساط، الشيكات، الخزينة، الشيفتات، والأقسام المضافة لهذا المشترك مع الإبقاء على بيانات التسجيل والباقة.',
                  'Clears invoices, purchases, expenses, products, contacts, installments, checks, treasury, shifts & module data while preserving login & plan.'
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tenantResetOpts.includeStaffAndRoles}
                  onChange={(e) => setTenantResetOpts((p) => ({ ...p, includeStaffAndRoles: e.target.checked }))}
                  className="accent-rose-600"
                />
                {t('تصفير حسابات الموظفين والأدوار الإضافية أيضاً', 'Also reset staff accounts & custom roles')}
              </label>
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tenantResetOpts.includeBranches}
                  onChange={(e) => setTenantResetOpts((p) => ({ ...p, includeBranches: e.target.checked }))}
                  className="accent-rose-600"
                />
                {t('تصفير الفروع الإضافية والطابعات ونقاط البيع', 'Also reset extra branches, printers & POS terminals')}
              </label>
            </div>

            <div className="text-[11px] bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-2.5 font-bold">
              {t('يتم حفظ نقطة استعادة سحابية تلقائية قبل تنفيذ التصفير.', 'Automatic cloud backup point is saved before resetting.')}
            </div>

            <div className="rounded-2xl bg-rose-50/70 border border-rose-200 p-3 space-y-1.5">
              <label className="block font-black text-rose-800 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                {t('أدخل كلمة مرور المدير للتأكيد والحماية:', 'Enter Manager Password to Confirm:')}
              </label>
              <input
                type="password"
                autoComplete="current-password"
                value={tenantResetPwd}
                onChange={(e) => {
                  setTenantResetPwd(e.target.value);
                  if (tenantResetErr) setTenantResetErr('');
                }}
                placeholder={t('كلمة مرور المدير...', 'Manager password...')}
                className="w-full px-3 py-2 rounded-xl border border-rose-300 bg-white font-bold outline-none focus:border-rose-500"
              />
              {tenantResetErr && (
                <div className="text-[11px] font-black text-rose-700 bg-white border border-rose-200 rounded-lg px-2.5 py-1.5">
                  {tenantResetErr}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setResettingTenant(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
              >
                {t('إلغاء', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={tenantResetBusy}
                onClick={async () => {
                  setTenantResetErr('');
                  setTenantResetBusy(true);
                  try {
                    const check = await verifyResetPassword(tenantResetPwd);
                    if (!check.ok) {
                      setTenantResetErr(check.error);
                      return;
                    }
                    await resetTenantData(resettingTenant.id, tenantResetOpts);
                    setTenantResetPwd('');
                    setResettingTenant(null);
                  } finally {
                    setTenantResetBusy(false);
                  }
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer disabled:opacity-60"
              >
                {tenantResetBusy ? t('جاري التحقق والتصفير...', 'Verifying & Resetting...') : t('تأكيد تصفير بيانات المشترك', 'Confirm Subscriber Reset')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Subscriber Name, Address, Phone & Email Modal */}
      {editingTenantProfile && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!profileDraft.businessName.trim()) {
                return showToast(t('يرجى إدخال اسم المشترك / المنشأة', 'Business name is required'), 'error');
              }
              setSavingProfile(true);
              try {
                await adminUpdateTenantProfile(editingTenantProfile.id, profileDraft);
                setEditingTenantProfile(null);
              } finally {
                setSavingProfile(false);
              }
            }}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-sky-600" />
                {t('تعديل بيانات المشترك:', 'Edit Subscriber Info:')} {editingTenantProfile.businessName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTenantProfile(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  {t('اسم المنشأة / المشترك:*', 'Business / Subscriber Name:*')}
                </label>
                <input
                  required
                  value={profileDraft.businessName}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, businessName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  {t('اسم المالك / المسؤول:', 'Owner / Contact Name:')}
                </label>
                <input
                  value={profileDraft.ownerName}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, ownerName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  {t('رقم الموبايل:', 'Mobile Number:')}
                </label>
                <input
                  value={profileDraft.phone}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, phone: e.target.value }))}
                  dir="ltr"
                  placeholder="01xxxxxxxxx"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  {t('البريد الإلكتروني (الإيميل):', 'Email Address:')}
                </label>
                <input
                  type="email"
                  value={profileDraft.email}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, email: e.target.value }))}
                  dir="ltr"
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  {t('الدولة:', 'Country:')}
                </label>
                <input
                  value={profileDraft.country}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, country: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold outline-none focus:border-blue-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">
                  {t('العنوان التفصيلي:', 'Detailed Address:')}
                </label>
                <textarea
                  rows={2}
                  value={profileDraft.address}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, address: e.target.value }))}
                  placeholder={t('المحافظة / المدينة / الشارع...', 'City / Street...')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingTenantProfile(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
              >
                {t('إلغاء', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                {savingProfile ? t('جاري الحفظ...', 'Saving...') : t('حفظ التعديلات', 'Save Changes')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {previewReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-sm text-slate-900">
                {t('إيصال تحويل:', 'Transfer Receipt:')} {previewReceipt.businessName}
              </h3>
              <button onClick={() => setPreviewReceipt(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewReceipt.receiptDataUrl}
              alt="Payment Receipt"
              className="w-full max-h-96 object-contain rounded-xl border border-slate-200 bg-slate-50"
            />
            <div className="text-xs text-slate-600 flex justify-between">
              <span>{previewReceipt.paymentMethod}</span>
              <span className="font-black text-blue-600">${previewReceipt.amountUsd}</span>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Full Account Details Modal (عرض تفاصيل الحساب بالكامل) */}
      {inspectTenant && (() => {
        const liveInspect = allTenants.find((x) => x.id === inspectTenant.id) || inspectTenant;
        const sub = liveInspect.subscription || {};
        const pObj = plans.find((p) => p.id === sub.planId);
        const startD = sub.startDate || String(liveInspect.registeredAt || liveInspect.createdAt || '').slice(0, 10) || '—';
        const endD =
          sub.status === 'trial' && !sub.endDateManuallySet && startD !== '—'
            ? new Date(new Date(`${startD}T00:00:00`).getTime() + activeTrialDays * 86400000).toISOString().slice(0, 10)
            : sub.endDate || '—';
        const allowedMods = sub.allowedModules ?? pObj?.allowedModules ?? [];
        const cleanPhone = String(liveInspect.phone || '').replace(/[^0-9]/g, '');
        const waPhone = cleanPhone.startsWith('0') ? `2${cleanPhone}` : cleanPhone;
        const workScore = calcTenantWorkScore(liveInspect);

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl gradient-brand-rtl text-white flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-slate-900">
                      {t('تفاصيل حساب المنشأة —', 'Account Details —')} {liveInspect.businessName || 'منشأة جديدة'}
                    </h3>
                    <div className="text-[11px] text-slate-500 font-mono">
                      ID: {liveInspect.id} • {sub.status === 'active' ? t('حساب باقة مفعّلة', 'Active Paid Account') : t('حساب تجريبي مسجل', 'Trial Registered Account')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      openEditTenantProfile(liveInspect);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-800 font-extrabold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {t('تعديل البيانات', 'Edit Info')}
                  </button>
                  <button onClick={() => setInspectTenant(null)} className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Contact & Business Identity */}
              <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
                <div>
                  <span className="text-slate-400 block font-bold">{t('اسم المنشأة:', 'Business Name:')}</span>
                  <span className="font-black text-slate-900 text-sm">{liveInspect.businessName || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">{t('اسم المالك / المسؤول:', 'Owner Name:')}</span>
                  <span className="font-extrabold text-slate-800">{liveInspect.ownerName || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">{t('رقم الموبايل القائم بالتسجيل:', 'Registered Mobile:')}</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-black text-emerald-700 text-sm" dir="ltr">
                      {liveInspect.phone || t('غير مسجل', 'Not provided')}
                    </span>
                    {liveInspect.phone && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(String(liveInspect.phone));
                            showToast(t('تم نسخ رقم الموبايل', 'Phone copied'));
                          }}
                          className="p-1 rounded bg-white border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
                          title={t('نسخ الرقم', 'Copy phone')}
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <a
                          href={`https://wa.me/${waPhone}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                        >
                          <MessageCircle className="w-3 h-3" /> {t('واتساب', 'WhatsApp')}
                        </a>
                      </>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">{t('البريد الإلكتروني:', 'Email:')}</span>
                  <span className="font-mono font-bold text-blue-700">{liveInspect.email || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">{t('الدولة والعملة:', 'Country & Currency:')}</span>
                  <span className="font-bold text-slate-800 inline-flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-slate-400" />
                    {liveInspect.country || 'مصر'} ({liveInspect.currency || 'EGP'})
                  </span>
                </div>
                <div className="sm:col-span-2 bg-white rounded-xl p-2.5 border border-amber-200/80 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-400 block font-bold text-[11px]">{t('العنوان المسجل بالتفصيل:', 'Registered Address:')}</span>
                    <span className="font-black text-slate-900 inline-flex items-center gap-1.5 text-xs mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      {liveInspect.address || t('لم يتم تسجيل عنوان التفصيلي', 'Not provided')}
                    </span>
                  </div>
                  {liveInspect.address && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(String(liveInspect.address));
                        showToast(t('تم نسخ العنوان بنجاح', 'Address copied'));
                      }}
                      className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer shrink-0"
                      title={t('نسخ العنوان', 'Copy address')}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">{t('تاريخ التسجيل والنشاط:', 'Registered & Sector:')}</span>
                  <span className="font-bold text-slate-800 inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono">{startD}</span> • {liveInspect.activeSector?.name || t('نشاط تجاري عام', 'General Business')}
                  </span>
                </div>
              </div>

              {/* Plan & Quotas Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100">
                  <div className="text-[11px] font-bold text-blue-700">{t('الباقة الحالية', 'Current Plan')}</div>
                  <div className="font-black text-slate-900 mt-0.5">{pObj?.nameAr || sub.planName || 'تجريبية'}</div>
                  <div className="text-[10px] font-bold text-blue-600">{sub.billingCycle === 'annual' ? 'سنوي' : 'شهري'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                  <div className="text-[11px] font-bold text-emerald-700">{t('حد الفروع', 'Max Branches')}</div>
                  <div className="text-lg font-black text-emerald-900 font-mono">{sub.maxBranches ?? pObj?.maxBranches ?? 1}</div>
                </div>
                <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100">
                  <div className="text-[11px] font-bold text-indigo-700">{t('حد المستخدمين', 'Max Users')}</div>
                  <div className="text-lg font-black text-indigo-900 font-mono">{Number(sub.maxUsers ?? pObj?.maxUsers ?? 3) === 0 ? '∞' : (sub.maxUsers ?? pObj?.maxUsers ?? 3)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-100">
                  <div className="text-[11px] font-bold text-amber-800">{t('نقاط البيع POS', 'Max POS')}</div>
                  <div className="text-lg font-black text-amber-900 font-mono">{Number(sub.maxPos ?? pObj?.maxPos ?? 1) === 0 ? '∞' : (sub.maxPos ?? pObj?.maxPos ?? 1)}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200/70 font-bold">
                <span>{t('الحالة:', 'Status:')} <b className="text-blue-700">{sub.status === 'active' ? 'نشط ومفعّل' : sub.status === 'suspended' ? 'موقوف' : 'فترة تجريبية'}</b></span>
                <span>{t('تاريخ البداية:', 'Start:')} <b className="font-mono">{startD}</b></span>
                <span>{t('تاريخ الانتهاء:', 'End:')} <b className="font-mono text-rose-700">{endD}</b></span>
              </div>

              {/* Active Modules Chips */}
              <div className="space-y-1.5">
                <div className="font-extrabold text-slate-700">{t('الموديولات المفعّلة لهذا الحساب:', 'Enabled Modules:')} ({allowedMods.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {allowedMods.length === 0 ? (
                    <span className="text-slate-400 font-bold">{t('الإعدادات الأساسية فقط', 'Core modules only')}</span>
                  ) : (
                    allowedMods.map((mid) => {
                      const modObj = MARKETPLACE_MODULES.find((m) => m.id === mid);
                      return (
                        <span key={mid} className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold text-[11px]">
                          {modObj?.icon || '🧩'} {modObj?.nameAr || mid}
                        </span>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Work Percentage & Real App Usage Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-black text-slate-900 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-blue-600" />
                    {t('نسبة العمل الفعلية على التطبيق:', 'Actual App Work %:')}
                    <span className="font-mono text-base text-blue-700 ms-1">{workScore.pct}%</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">{workScore.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchTenantWorkMetrics(liveInspect.id)}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-extrabold cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3 inline me-1" />
                    {t('فحص الآن', 'Scan Now')}
                  </button>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${workScore.barClass}`} style={{ width: `${workScore.pct}%` }} />
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center pt-1">
                  <div className="bg-white rounded-xl p-2 border"><div className="text-[10px] text-slate-400 font-bold">الفواتير</div><div className="font-black font-mono text-blue-700">{workScore.stats.invCount || 0}</div></div>
                  <div className="bg-white rounded-xl p-2 border"><div className="text-[10px] text-slate-400 font-bold">الأصناف</div><div className="font-black font-mono text-emerald-700">{workScore.stats.prodCount || 0}</div></div>
                  <div className="bg-white rounded-xl p-2 border"><div className="text-[10px] text-slate-400 font-bold">العملاء/موردين</div><div className="font-black font-mono">{workScore.stats.custCount || 0}</div></div>
                  <div className="bg-white rounded-xl p-2 border"><div className="text-[10px] text-slate-400 font-bold">المشتريات</div><div className="font-black font-mono">{workScore.stats.purchCount || 0}</div></div>
                  <div className="bg-white rounded-xl p-2 border"><div className="text-[10px] text-slate-400 font-bold">المصاريف</div><div className="font-black font-mono">{workScore.stats.expCount || 0}</div></div>
                  <div className="bg-white rounded-xl p-2 border"><div className="text-[10px] text-slate-400 font-bold">الموظفين</div><div className="font-black font-mono">{workScore.stats.staffCount || 0}</div></div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    const target = liveInspect;
                    setInspectTenant(null);
                    enterSubscriberAccount(target);
                    onSelectTab?.('index');
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" /> {t('الدخول على الحساب الآن', 'Enter Account')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = liveInspect;
                    setInspectTenant(null);
                    openPasswordModal(target);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-100 text-amber-800 hover:bg-amber-200 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" /> {t('تغيير كلمة المرور', 'Reset Password')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = inspectTenant;
                    setInspectTenant(null);
                    setEditingTenantMods(target);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" /> {t('الموديولات والصلاحيات', 'Modules & Limits')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const tid = inspectTenant.id;
                    setInspectTenant(null);
                    setBackupTenantId(tid);
                    setActiveSubTab('backups');
                    listCloudBackupSnapshots(tid).then(setAdminCloudSnaps).catch(() => {});
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" /> {t('النسخ الاحتياطي', 'Backup')}
                </button>
                {sub.status !== 'active' && (
                  <button
                    type="button"
                    onClick={() => {
                      const ten = inspectTenant;
                      const defPlan = plans[1] || plans[0];
                      setInspectTenant(null);
                      setActivateTargetId(ten.id);
                      setActivatePlanId(defPlan?.id || 'growth');
                      setActivateCycle('monthly');
                      setActivateDays('30');
                      setActivateBranches(String(ten.subscription?.maxBranches ?? defPlan?.maxBranches ?? 3));
                      setActivateUsers(String(ten.subscription?.maxUsers ?? defPlan?.maxUsers ?? 5));
                      setActivatePos(String(ten.subscription?.maxPos ?? defPlan?.maxPos ?? 3));
                      setActivateTrialModal(true);
                    }}
                    className="px-4 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> {t('تفعيل باقة الآن', 'Activate Plan')}
                  </button>
                )}
                <button type="button" onClick={() => setInspectTenant(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">
                  {t('إغلاق', 'Close')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Inspect Upgrade Request Modal */}
      {inspectReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-sm text-slate-900">تفاصيل طلب الترقية — {inspectReq.businessName}</h3>
              <button onClick={() => setInspectReq(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <div><span className="text-slate-400 block">البريد:</span><span className="font-bold">{inspectReq.email}</span></div>
              <div><span className="text-slate-400 block">التاريخ:</span><span className="font-mono font-bold">{inspectReq.date}</span></div>
              <div><span className="text-slate-400 block">الباقة المطلوبة:</span><span className="font-black text-blue-700">{inspectReq.requestedPlanName}</span></div>
              <div><span className="text-slate-400 block">الدورة والمبلغ:</span><span className="font-black text-emerald-700">{inspectReq.billingCycle === 'annual' ? 'سنوي' : 'شهري'} — ${inspectReq.amountUsd}</span></div>
              <div className="col-span-2"><span className="text-slate-400 block">طريقة الدفع:</span><span className="font-bold">{inspectReq.country ? `${inspectReq.country} — ` : ''}{inspectReq.paymentMethod}</span></div>
              {inspectReq.paymentNote && <div className="col-span-2"><span className="text-slate-400 block">مرجع التحويل:</span><span className="font-bold">{inspectReq.paymentNote}</span></div>}
            </div>
            {inspectReq.receiptDataUrl && (
              <img src={inspectReq.receiptDataUrl} alt="Receipt" className="w-full max-h-56 object-contain rounded-xl border border-slate-200 bg-slate-50" />
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button onClick={() => sendReqWhatsApp(inspectReq)} className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 font-extrabold inline-flex items-center gap-1 cursor-pointer"><MessageCircle className="w-3.5 h-3.5" />واتساب</button>
              {inspectReq.status !== 'approved' && (
                <button onClick={async () => { await adminApproveRequest(inspectReq); setInspectReq(null); }} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"><CheckCircle2 className="w-3.5 h-3.5" />موافقة وتفعيل الآن</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Activate Trial Customer Plan Modal (moves Trial customer into Plan Activation & Upgrade Requests tab) */}
      {activateTrialModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-sm text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                تفعيل باقة لحساب تجريبي ونقله للاشتراكات المفعّلة
              </h3>
              <button onClick={() => setActivateTrialModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2.5">
              <div>
                <label className="block font-bold text-slate-600 mb-1">اختر المنشأة التجريبية</label>
                <select
                  value={activateTargetId}
                  onChange={(e) => setActivateTargetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  {allTrialTenants.map((ten) => (
                    <option key={ten.id} value={ten.id}>
                      {ten.businessName} ({ten.email}{ten.phone ? ` • ${ten.phone}` : ''})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">الباقة المفعّلة</label>
                  <select
                    value={activatePlanId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      setActivatePlanId(pid);
                      const chosen = plans.find((p) => p.id === pid);
                      if (chosen?.maxBranches != null) setActivateBranches(String(chosen.maxBranches));
                      if (chosen?.maxUsers != null) setActivateUsers(String(chosen.maxUsers));
                      if (chosen?.maxPos != null) setActivatePos(String(chosen.maxPos));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>{p.nameAr}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">نظام الاشتراك</label>
                  <select
                    value={activateCycle}
                    onChange={(e) => {
                      const c = e.target.value;
                      setActivateCycle(c);
                      setActivateDays(c === 'annual' ? '365' : '30');
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  >
                    <option value="monthly">شهري</option>
                    <option value="annual">سنوي</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">مدة التفعيل (أيام)</label>
                  <input
                    type="number"
                    min="1"
                    value={activateDays}
                    onChange={(e) => setActivateDays(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">عدد الفروع</label>
                  <input
                    type="number"
                    min="1"
                    value={activateBranches}
                    onChange={(e) => setActivateBranches(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-mono font-black text-emerald-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">المستخدمين (0=∞)</label>
                  <input
                    type="number"
                    min="0"
                    value={activateUsers}
                    onChange={(e) => setActivateUsers(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-blue-300 font-mono font-black text-blue-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">نقاط البيع POS (0=∞)</label>
                  <input
                    type="number"
                    min="0"
                    value={activatePos}
                    onChange={(e) => setActivatePos(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-amber-300 font-mono font-black text-amber-700"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setActivateTrialModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إلغاء</button>
              <button
                onClick={async () => {
                  const ten = allTenants.find((tItem) => tItem.id === activateTargetId);
                  const pObj = plans.find((p) => p.id === activatePlanId) || plans[0];
                  if (!ten || !pObj) return;
                  const days = Math.max(1, Number(activateDays || 30));
                  const customBranches = Math.max(1, Number(activateBranches || pObj.maxBranches || 1));
                  const customUsers = Math.max(0, Number(activateUsers ?? pObj.maxUsers ?? 1));
                  const baseAllowed = Array.isArray(pObj.allowedModules) ? pObj.allowedModules : [];
                  const nextAllowed =
                    customBranches > 1 && !baseAllowed.includes('multi_branches')
                      ? [...baseAllowed, 'multi_branches']
                      : baseAllowed;
                  const startDate = new Date().toISOString().slice(0, 10);
                  const endDate = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
                  await adminUpdateTenantSubscription(ten.id, {
                    planId: pObj.id,
                    planName: pObj.nameAr,
                    planNameEn: pObj.nameEn || pObj.nameAr,
                    maxBranches: customBranches,
                    maxUsers: customUsers,
                    maxPos: Math.max(0, Number(activatePos ?? pObj.maxPos ?? 1)),
                    customQuotasLocked: true,
                    allowedModules: nextAllowed,
                    enabledModules: nextAllowed,
                    restrictedGroups: Array.isArray(pObj.restrictedGroups) ? pObj.restrictedGroups : [],
                    status: 'active',
                    billingCycle: activateCycle,
                    cycleManuallySet: true,
                    startDate,
                    endDate,
                    suspendReason: '',
                    convertedFromTrial: true,
                    subscribedVia: 'admin_panel',
                    activatedAt: new Date().toISOString(),
                  });
                  setActivateTrialModal(false);
                  setActiveSubTab('requests');
                  setReqFilter('all');
                }}
                className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer"
              >
                اعتماد وتفعيل ونقل للاشتراكات
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Plan & Duration Approval Modal */}
      {customApproveReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-black text-sm">تفعيل باقة مخصصة — {customApproveReq.businessName}</h3>
              <button onClick={() => setCustomApproveReq(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">اختر الباقة المفعّلة للعميل</label>
              <select value={customPlanId} onChange={(e) => setCustomPlanId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>{p.nameAr} (${p.monthlyUsd}/شهر)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">مدة التفعيل (بالأيام)</label>
              <input type="number" min="1" value={customDays} onChange={(e) => setCustomDays(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setCustomApproveReq(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إلغاء</button>
              <button
                onClick={async () => {
                  await adminApproveRequest(customApproveReq, customPlanId, Number(customDays || 30));
                  setCustomApproveReq(null);
                }}
                className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer"
              >
                اعتماد وتفعيل للعميل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Request with Reason Modal */}
      {rejectReqModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-black text-sm text-rose-700">رفض طلب الترقية — {rejectReqModal.businessName}</h3>
              <button onClick={() => setRejectReqModal(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <textarea
              rows={3}
              placeholder="سبب الرفض (يظهر للعميل في صفحة اشتراكه)..."
              value={rejectReasonInput}
              onChange={(e) => setRejectReasonInput(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:border-rose-500"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRejectReqModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">إلغاء</button>
              <button
                onClick={async () => {
                  await adminRejectRequest(rejectReqModal, rejectReasonInput);
                  setRejectReqModal(null);
                  setRejectReasonInput('');
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 text-white font-extrabold cursor-pointer"
              >
                تأكيد الرفض
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Portal Menu for Upgrade Request Row Actions */}
      {openReqMenuId && typeof document !== 'undefined' && (() => {
        const req = combinedRequests.find((r) => r.id === openReqMenuId);
        if (!req) return null;
        const matchedTenForMenu =
          allTenants.find((x) => x.id === req.tenantId) ||
          allTenants.find((x) => req.email && x.email && x.email.toLowerCase() === req.email.toLowerCase()) ||
          allTenants.find((x) => req.businessName && x.businessName === req.businessName);
        return createPortal(
          <div
            ref={reqMenuRef}
            dir={document.documentElement.dir || 'rtl'}
            style={{
              position: 'fixed',
              left: `${reqMenuPos.left}px`,
              top: `${reqMenuPos.top}px`,
              transform: reqMenuPos.openUp ? 'translateY(-100%)' : 'none',
              maxHeight: `${reqMenuPos.maxHeight}px`,
            }}
            className="z-[9999] w-56 bg-white rounded-2xl shadow-2xl border border-slate-200/90 py-1.5 text-start text-xs font-bold overflow-y-auto"
          >
            <div className="px-3 py-1.5 text-[10px] font-black text-slate-400 border-b border-slate-100 truncate">
              {req.businessName}
            </div>
            <button
              onClick={() => { setOpenReqMenuId(null); setInspectReq(req); }}
              className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-blue-600" />
              {t('فحص الطلب والإيصال', 'Inspect Request')}
            </button>
            <button
              onClick={async () => {
                setOpenReqMenuId(null);
                await adminApproveRequest(req);
              }}
              className="w-full px-3 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {req.status === 'approved' ? t('إعادة تفعيل الباقة وتحديثها', 'Re-activate Plan') : t('موافقة وتفعيل الباقة فوراً', 'Approve & Activate')}
            </button>
            <button
              onClick={() => {
                setOpenReqMenuId(null);
                setCustomPlanId(req.requestedPlanId || plans[0]?.id || 'pro');
                setCustomDays(req.billingCycle === 'annual' ? '365' : '30');
                setCustomApproveReq(req);
              }}
              className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-indigo-700 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {t('تفعيل بباقة / مدة مخصصة', 'Custom Plan / Days')}
            </button>
            {req.status !== 'rejected' && (
              <button
                onClick={() => {
                  setOpenReqMenuId(null);
                  setRejectReasonInput(req.rejectReason || '');
                  setRejectReqModal(req);
                }}
                className="w-full px-3 py-2 hover:bg-amber-50 flex items-center gap-2 text-amber-700 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                {t('رفض الطلب مع سبب', 'Reject with Reason')}
              </button>
            )}
            <button
              onClick={() => { setOpenReqMenuId(null); sendReqWhatsApp(req); }}
              className="w-full px-3 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {t('إشعار العميل عبر واتساب', 'Notify on WhatsApp')}
            </button>
            {matchedTenForMenu && (
              <>
                <button
                  onClick={() => {
                    setOpenReqMenuId(null);
                    enterSubscriberAccount(matchedTenForMenu);
                    onSelectTab?.('index');
                  }}
                  className="w-full px-3 py-2 hover:bg-blue-50 flex items-center gap-2 text-blue-700 font-extrabold cursor-pointer border-t border-slate-100"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {t('دخول على حساب المشترك', 'Enter Subscriber Account')}
                </button>
                <button
                  onClick={() => {
                    setOpenReqMenuId(null);
                    openPasswordModal(matchedTenForMenu);
                  }}
                  className="w-full px-3 py-2 hover:bg-amber-50 flex items-center gap-2 text-amber-700 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  {t('تغيير كلمة المرور للمشترك', 'Reset Tenant Password')}
                </button>
                <button
                  onClick={() => { setOpenReqMenuId(null); setInspectTenant(matchedTenForMenu); }}
                  className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                >
                  <Gauge className="w-3.5 h-3.5 text-emerald-600" />
                  {t('نسبة العمل وتفاصيل الحساب', 'Work % & Account Details')}
                </button>
                <button
                  onClick={() => { setOpenReqMenuId(null); setEditingTenantMods(matchedTenForMenu); }}
                  className="w-full px-3 py-2 hover:bg-indigo-50 flex items-center gap-2 text-indigo-700 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  {t('التحكم في الموديولات والصلاحيات', 'Manage Tenant Modules')}
                </button>
                <button
                  onClick={() => { setOpenReqMenuId(null); handleExtendDays(matchedTenForMenu, 30); }}
                  className="w-full px-3 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t('تمديد الاشتراك +30 يوم', 'Extend +30 Days')}
                </button>
                <button
                  onClick={() => { setOpenReqMenuId(null); handleExtendDays(matchedTenForMenu, 365); }}
                  className="w-full px-3 py-2 hover:bg-blue-50 flex items-center gap-2 text-blue-700 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t('تمديد الاشتراك +1 سنة', 'Extend +1 Year')}
                </button>
                {matchedTenForMenu.subscription?.status !== 'suspended' ? (
                  <button
                    onClick={() => {
                      setOpenReqMenuId(null);
                      setSuspendingTenant(matchedTenForMenu);
                      setSuspendReasonInput(
                        matchedTenForMenu.subscription?.suspendReason ||
                          'تم إيقاف هذا الحساب مؤقتاً من قِبل إدارة المنصة. يرجى التواصل مع الإدارة على 01124158545 لإعادة التفعيل.'
                      );
                    }}
                    className="w-full px-3 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {t('إيقاف الحساب مؤقتاً', 'Suspend Account')}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setOpenReqMenuId(null);
                      adminUpdateTenantSubscription(matchedTenForMenu.id, { status: 'active', suspendReason: '' });
                    }}
                    className="w-full px-3 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t('إعادة تفعيل الحساب', 'Re-activate Account')}
                  </button>
                )}
              </>
            )}
            {!req.isSynthesizedTenant && (
              <button
                onClick={() => {
                  setOpenReqMenuId(null);
                  if (window.confirm(`حذف طلب الترقية الخاص بمنشأة ${req.businessName}؟`)) {
                    adminDeleteRequest(req.id);
                  }
                }}
                className="w-full px-3 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600 border-t border-slate-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('حذف الطلب', 'Delete Request')}
              </button>
            )}
          </div>,
          document.body
        );
      })()}

      {/* Super Admin: Subscriber Password Reset Modal */}
      {passwordModalTenant && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-600" />
                {t('تغيير كلمة المرور للمشترك', 'Change Subscriber Password')}
              </h3>
              <button type="button" onClick={() => setPasswordModalTenant(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="font-black text-slate-900">{passwordModalTenant.businessName || 'منشأة مسجلة'}</div>
              <div className="text-[11px] font-mono text-blue-700">{passwordModalTenant.email || 'بدون بريد إلكتروني'}</div>
              {passwordModalTenant.phone && <div className="text-[11px] font-mono font-bold text-emerald-700" dir="ltr">{passwordModalTenant.phone}</div>}
            </div>

            {/* Direct Password Change Section (Secured via Cloudflare Worker + RS256 ID Token) */}
            <div className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-slate-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  {t('تعيين كلمة مرور جديدة مباشرة', 'Set New Password Directly')}
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      adminAuthApiUrl
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {adminAuthApiUrl ? t('خادم الأمان مربوط ✓', 'Worker Linked ✓') : t('يتطلب ربط الخادم المجاني', 'Needs Worker Link')}
                  </span>
                  {passwordModalTenant.email && (
                    <button
                      type="button"
                      onClick={() => setShowWorkerConfig((v) => !v)}
                      className="px-2 py-0.5 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-700 text-[10px] font-black cursor-pointer"
                    >
                      {showWorkerConfig ? t('إخفاء', 'Hide') : t('الرابط', 'URL')}
                    </button>
                  )}
                </div>
              </div>

              {(showWorkerConfig || !adminAuthApiUrl) && passwordModalTenant.email && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-[11px] text-amber-950">
                  <div className="font-bold leading-relaxed">
                    {t(
                      'تأكد من نشر كود الخادم (server/admin-auth-worker/src/index.js) وإضافة سر FIREBASE_SERVICE_ACCOUNT_JSON في Cloudflare ثم حفظ رابط الـ Worker هنا:',
                      'Ensure server/admin-auth-worker/src/index.js & FIREBASE_SERVICE_ACCOUNT_JSON secret are deployed on Cloudflare, then link the Worker URL:'
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      dir="ltr"
                      value={workerUrlDraft}
                      onChange={(e) => setWorkerUrlDraft(e.target.value)}
                      placeholder="https://elmghrabi-admin-auth.xxxx.workers.dev"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-mono text-[11px] outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      disabled={savingWorkerUrl}
                      onClick={async () => {
                        setPassResetErr('');
                        setSavingWorkerUrl(true);
                        try {
                          const res = await adminSaveAdminAuthApiUrl(workerUrlDraft);
                          if (!res?.ok) setPassResetErr(res?.error || 'رابط غير صالح');
                          else setShowWorkerConfig(false);
                        } finally {
                          setSavingWorkerUrl(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {savingWorkerUrl ? '...' : t('ربط وحفظ', 'Link')}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t('كلمة المرور الجديدة (6 أحرف على الأقل):', 'New Password (min 6 chars):')}
                </label>
                <div className="relative">
                  <input
                    type={showDirectPass ? 'text' : 'password'}
                    value={localPassInput}
                    onChange={(e) => setLocalPassInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full ps-3 pe-9 py-2 rounded-xl border border-slate-200 bg-white font-bold outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDirectPass((v) => !v)}
                    className="absolute top-1/2 -translate-y-1/2 end-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showDirectPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t('تأكيد كلمة المرور الجديدة:', 'Confirm New Password:')}
                </label>
                <input
                  type={showDirectPass ? 'text' : 'password'}
                  value={confirmPassInput}
                  onChange={(e) => setConfirmPassInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="button"
                disabled={passResetBusy}
                onClick={async () => {
                  setPassResetErr('');
                  setPassResetResult('');
                  if (localPassInput.length < 6) {
                    setPassResetErr(t('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل', 'Password must be at least 6 characters'));
                    return;
                  }
                  if (localPassInput !== confirmPassInput) {
                    setPassResetErr(t('كلمتا المرور غير متطابقتين', 'Passwords do not match'));
                    return;
                  }
                  setPassResetBusy(true);
                  try {
                    const res = await adminResetTenantPassword(passwordModalTenant, localPassInput, { mode: 'direct' });
                    if (res?.ok) {
                      setPassResetResult(
                        res.mode === 'direct_updated'
                          ? `تم تغيير كلمة المرور مباشرة لحساب ${res.email || passwordModalTenant.businessName} بنجاح!`
                          : 'تم تحديث كلمة المرور المحلية بنجاح'
                      );
                      setLocalPassInput('');
                      setConfirmPassInput('');
                    }
                  } catch (err) {
                    setPassResetErr(err?.message || 'تعذر تغيير كلمة المرور');
                  } finally {
                    setPassResetBusy(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                <Server className="w-3.5 h-3.5" />
                {passResetBusy ? t('جاري تغيير كلمة المرور...', 'Updating Password...') : t('تغيير كلمة المرور الآن', 'Update Password Now')}
              </button>
            </div>

            {passResetErr && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-extrabold">
                ⚠️ {passResetErr}
              </div>
            )}
            {passResetResult && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-extrabold">
                ✅ {passResetResult}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap gap-2">
                {passwordModalTenant.email && (
                  <button
                    type="button"
                    disabled={passResetBusy}
                    onClick={async () => {
                      setPassResetErr('');
                      setPassResetResult('');
                      setPassResetBusy(true);
                      try {
                        const res = await adminResetTenantPassword(passwordModalTenant, '', { mode: 'email' });
                        if (res?.ok) {
                          setPassResetResult(`تم إرسال رابط تغيير كلمة المرور الرسمي إلى ${res.email}`);
                        }
                      } catch (err) {
                        setPassResetErr(`تعذر الإرسال: ${err?.message || 'تحقق من صحة البريد الإلكتروني'}`);
                      } finally {
                        setPassResetBusy(false);
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {t('إرسال رابط على البريد', 'Send Reset Email')}
                  </button>
                )}
                {passwordModalTenant.phone && (
                  <a
                    href={`https://wa.me/${String(passwordModalTenant.phone).replace(/[^0-9]/g, '').replace(/^0/, '20')}?text=${encodeURIComponent(
                      `مرحباً، تم تحديث إعدادات كلمة المرور لحسابكم (${passwordModalTenant.businessName || ''}) في المغربي كلاود.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-extrabold inline-flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> {t('واتساب', 'WhatsApp')}
                  </a>
                )}
              </div>
              <button type="button" onClick={() => setPasswordModalTenant(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">
                {t('إغلاق', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
