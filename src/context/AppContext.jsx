import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updatePassword,
  signOut,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  getDoc,
  getDocs,
  getDocFromServer,
  getCountFromServer,
  query,
  where,
} from 'firebase/firestore';
import { auth, db, secondaryAuth, isFirebaseConfigured, firebaseProjectId } from '../firebase';
import {
  canUseResetTools,
  getPageResetScope,
  ALL_OPERATIONAL_ADDON_KEYS,
} from '../utils/resetTools';
import {
  SUPER_ADMIN_EMAILS,
  SUPER_ADMIN_LIFETIME_SUBSCRIPTION,
  CURRENCIES,
  DEFAULT_SETTINGS,
  SEED_PRODUCTS,
  SEED_CONTACTS,
  SEED_INVOICES,
  SEED_PURCHASES,
  SEED_EXPENSES,
  SEED_CHECKS,
  PRICING_PLANS,
  SEED_TENANTS,
  SEED_SUBSCRIPTION_REQUESTS,
} from '../data/seedData';
import { SEED_ROLES } from '../data/permissionsSchema';
import { playSaveSound, playAlertSound } from '../utils/soundEffects';
import { buildCleanPortalUrl } from '../utils/cleanRoutes';
import { DEFAULT_TRIAL_SETTINGS, buildTrialLabels } from '../utils/trialConfig';
import { resolveStoreSlug } from '../utils/cleanRoutes';
import { DEFAULT_QUICK_LINKS, sanitizeQuickLinks } from '../components/QuickLinksStrip';
import {
  normalizeLoginIdentifier,
  isValidEmailAddress,
  toStaffAliasDocId,
  toTenantScopedStaffAliasDocId,
  buildInternalAuthEmail,
  buildWorkspaceCode,
  toWorkspaceRosterDocId,
  toWorkspaceLookupDocId,
  normalizePhoneVariants,
} from '../utils/staffAuthHelpers';
import { getPlanAccessContext } from '../utils/planAccess';

const AppContext = createContext(null);
const LOCAL_PREFIX = 'elmghrabi_cloud_v2_';

function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key, value) {
  try {
    localStorage.setItem(LOCAL_PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

const DEVICE_WORKSPACES_KEY = 'device_workspaces_v1';

function sanitizeRosterAccounts(businessId, accounts = []) {
  const seen = new Set();
  return (Array.isArray(accounts) ? accounts : [])
    .filter((acc) => acc && (acc.isOwner || !acc.businessId || acc.businessId === businessId))
    .filter((acc) => acc.active !== false && acc.allowLogin !== false)
    .filter((acc) => {
      const k = String(acc.uid || acc.id || acc.authEmail || acc.username || '').toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((acc) => ({
      id: acc.id || acc.uid,
      uid: acc.uid || acc.id,
      businessId,
      isOwner: Boolean(acc.isOwner),
      username: acc.username || acc.email || '',
      displayName: acc.displayName || acc.name || acc.username || acc.email || '',
      email: acc.email || '',
      authEmail: acc.authEmail || acc.email || '',
      roleName: acc.roleName || (acc.isOwner ? 'صاحب المنشأة / المدير' : 'موظف'),
      branch: acc.branch || '',
      active: true,
      allowLogin: true,
    }));
}

function buildTenantRosterPayload({ businessId, businessSettings = {}, staffList = [] }) {
  if (!businessId) return null;
  const ownerEmail = String(businessSettings.email || '').trim();
  const ownerName =
    String(businessSettings.ownerName || '').trim() ||
    String(businessSettings.businessName || '').trim() ||
    ownerEmail;
  const ownerAccount = ownerEmail
    ? {
        id: businessId,
        uid: businessId,
        businessId,
        isOwner: true,
        username: ownerEmail,
        displayName: ownerName,
        email: ownerEmail,
        authEmail: ownerEmail,
        roleName: 'صاحب المنشأة / المدير',
        branch: businessSettings.branchName || 'الفرع الرئيسي',
        active: true,
        allowLogin: true,
      }
    : null;

  const tenantStaff = (Array.isArray(staffList) ? staffList : [])
    .filter((s) => s && (!s.businessId || s.businessId === businessId))
    .filter((s) => s.active !== false && s.allowLogin !== false && (s.username || s.email || s.authEmail))
    .map((s) => ({
      id: s.id || s.uid,
      uid: s.uid || s.id,
      businessId,
      isOwner: false,
      username: s.username || s.name || s.email || '',
      displayName: s.name || s.username || s.email || '',
      email: s.email || '',
      authEmail: s.authEmail || s.email || '',
      roleName: s.roleName || 'كاشير / موظف',
      branch: s.accessAllBranches !== false ? 'جميع الفروع' : s.branch || '',
      active: true,
      allowLogin: true,
    }));

  const rawAccounts = [...(ownerAccount ? [ownerAccount] : []), ...tenantStaff];
  return {
    type: 'workspace_roster',
    businessId,
    workspaceCode: buildWorkspaceCode(businessId),
    businessName: String(businessSettings.businessName || 'منشأة المشترك').trim(),
    ownerEmail,
    phone: String(businessSettings.phone || '').trim(),
    isSuperAdmin: Boolean(businessSettings.isSuperAdmin),
    accounts: sanitizeRosterAccounts(businessId, rawAccounts),
    updatedAt: new Date().toISOString(),
  };
}

function loadDeviceWorkspaces() {
  const raw = loadLocal(DEVICE_WORKSPACES_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return { activeBusinessId: '', byBusinessId: {} };
  }
  const byBusinessId = {};
  if (raw.byBusinessId && typeof raw.byBusinessId === 'object') {
    Object.entries(raw.byBusinessId).forEach(([bizId, entry]) => {
      if (!bizId || !entry || typeof entry !== 'object') return;
      byBusinessId[bizId] = {
        ...entry,
        businessId: bizId,
        workspaceCode: entry.workspaceCode || buildWorkspaceCode(bizId),
        accounts: sanitizeRosterAccounts(bizId, entry.accounts),
      };
    });
  }
  const activeBusinessId =
    raw.activeBusinessId && byBusinessId[raw.activeBusinessId]
      ? raw.activeBusinessId
      : Object.keys(byBusinessId)[0] || '';
  return { activeBusinessId, byBusinessId };
}

function saveDeviceWorkspace(workspaceObj, { setActive = true } = {}) {
  if (!workspaceObj?.businessId) return;
  const bizId = workspaceObj.businessId;
  const current = loadDeviceWorkspaces();
  const cleanEntry = {
    type: 'workspace_roster',
    businessId: bizId,
    workspaceCode: workspaceObj.workspaceCode || buildWorkspaceCode(bizId),
    businessName: workspaceObj.businessName || current.byBusinessId[bizId]?.businessName || 'منشأة المشترك',
    ownerEmail: workspaceObj.ownerEmail || current.byBusinessId[bizId]?.ownerEmail || '',
    phone: workspaceObj.phone || current.byBusinessId[bizId]?.phone || '',
    isSuperAdmin: Boolean(workspaceObj.isSuperAdmin),
    accounts: sanitizeRosterAccounts(bizId, workspaceObj.accounts),
    updatedAt: workspaceObj.updatedAt || new Date().toISOString(),
  };
  saveLocal(DEVICE_WORKSPACES_KEY, {
    activeBusinessId: setActive ? bizId : current.activeBusinessId || bizId,
    byBusinessId: {
      ...current.byBusinessId,
      [bizId]: cleanEntry,
    },
  });
}

function setActiveDeviceWorkspaceId(bizId) {
  const current = loadDeviceWorkspaces();
  if (!bizId || !current.byBusinessId[bizId]) return current;
  const next = { ...current, activeBusinessId: bizId };
  saveLocal(DEVICE_WORKSPACES_KEY, next);
  return next;
}

function removeDeviceWorkspace(bizId) {
  const current = loadDeviceWorkspaces();
  if (!bizId) return current;
  const nextMap = { ...current.byBusinessId };
  delete nextMap[bizId];
  const remainingIds = Object.keys(nextMap);
  const next = {
    activeBusinessId:
      current.activeBusinessId === bizId ? remainingIds[0] || '' : current.activeBusinessId,
    byBusinessId: nextMap,
  };
  saveLocal(DEVICE_WORKSPACES_KEY, next);
  return next;
}

const SEED_INSTALLMENTS = [
  {
    id: 'ins-1',
    customerId: 'cnt-3',
    customerName: 'صيدليات الشفاء المتحدة',
    customerPhone: '201298765432',
    invoiceNumber: 'ELM-2026-1003',
    description: 'تقسيط أجهزة باركود ومستهلكات',
    totalAmount: 7296,
    downPayment: 2296,
    interestPct: 10,
    financedAmount: 5500,
    months: 5,
    monthlyAmount: 1100,
    startDate: '2026-11-15',
    schedule: [
      { no: 1, dueDate: '2026-12-01', amount: 1100, status: 'paid', paidDate: '2026-12-01' },
      { no: 2, dueDate: '2026-12-10', amount: 1100, status: 'pending', paidDate: '' },
      { no: 3, dueDate: '2027-01-10', amount: 1100, status: 'pending', paidDate: '' },
      { no: 4, dueDate: '2027-02-10', amount: 1100, status: 'pending', paidDate: '' },
      { no: 5, dueDate: '2027-03-10', amount: 1100, status: 'pending', paidDate: '' },
    ],
  },
];

const SEED_TUTORIAL_VIDEOS = [
  { id: 'restaurants', name: 'مطعم أو كافيه', icon: '🍽️', laptopUrl: '', mobileUrl: '', targetTab: 'addon-emenu', steps: ['أضف قائمة المأكولات والمشروبات من قسم الأصناف.', 'فعّل المنيو الإلكتروني (QR Menu) واطبع باركود الطاولات.', 'ابدأ استلام الطلبات والطباعة الحرارية من شاشة الكاشير POS.'] },
  { id: 'supermarket', name: 'سوبر ماركت', icon: '🛒', laptopUrl: '', mobileUrl: '', targetTab: 'pos', steps: ['استورد أصنافك وباركودها دفعة واحدة من استيراد الأصناف.', 'اضبط طابعة الإيصالات 80mm وباركود الميزان من الإعدادات.', 'امسح الباركود في شاشة الكاشير واضغط Enter للبيع الفوري.'] },
  { id: 'pharmacy', name: 'صيدلية', icon: '💊', laptopUrl: '', mobileUrl: '', targetTab: 'products', steps: ['فعّل تنبيهات انتهاء الصلاحية من الإعدادات ← الصنف.', 'سجّل الأدوية بالمخزن وحد التنبيه للنواقص.', 'تابع التقارير اليومية ومنبه المخزون من لوحة المتابعة.'] },
  { id: 'fashion', name: 'ملابس وكوزمتك', icon: '👕', laptopUrl: '', mobileUrl: '', targetTab: 'barcode-labels', steps: ['أنشئ الماركات والمجموعات (مقاسات/ألوان) من قسم الأصناف.', 'اطبع ملصقات الباركود لكل قطعة من طباعة الملصقات.', 'فعّل الخصومات الترويجية والكوبونات لمواسم التخفيضات.'] },
  { id: 'retail', name: 'التجزئة والهدايا', icon: '🎁', laptopUrl: '', mobileUrl: '', targetTab: 'pos', steps: ['أضف أصنافك وحدد أسعار البيع والتكلفة.', 'استخدم شاشة الكاشير السريعة للدفع النقدي أو الشبكة.', 'تابع صافي الأرباح اليومية من زر ربح اليوم بالأعلى.'] },
  { id: 'mobiles', name: 'جوالات وإلكترونيات', icon: '📱', laptopUrl: '', mobileUrl: '', targetTab: 'addon-maintenance', steps: ['فعّل الضمان والسيريال نمبر من الإعدادات ← الصنف.', 'فعّل موديول الصيانة والضمان لمتابعة تذاكر الإصلاح.', 'فعّل نظام التقسيط والأقساط لبيع الأجهزة بالتقسيط الشهري.'] },
  { id: 'spare_parts', name: 'سيارات وقطع غيار', icon: '🚗', laptopUrl: '', mobileUrl: '', targetTab: 'products', steps: ['أضف قطع الغيار بأرقامها المرجعية (SKU) والماركات.', 'استخدم البحث السريع في الكاشير أو إضافة مبيعات.', 'تابع ديون العملاء والورش من لوحة المتابعة والسندات.'] },
  { id: 'furniture', name: 'أثاث ومفروشات', icon: '🛋️', laptopUrl: '', mobileUrl: '', targetTab: 'installments', steps: ['أنشئ عروض أسعار للعملاء وحوّلها لفواتير بضغطة زر.', 'جدول الدفعات والمقدم عبر قسم إدارة التقسيط والأقساط.', 'تابع حالة الشحن والتوصيل لكل طلبية من قسم الشحن.'] },
  { id: 'contracting', name: 'مقاولات ومشاريع', icon: '🏗️', laptopUrl: '', mobileUrl: '', targetTab: 'vouchers', steps: ['سجّل الموردين والمقاولين في الموردين والعملاء.', 'أصدر سندات القبض والصرف وتتبع الشيكات المستحقة.', 'راجع المركز المالي وميزان المراجعة من إدارة الحسابات.'] },
  { id: 'factories', name: 'مصانع وورش', icon: '🏭', laptopUrl: '', mobileUrl: '', targetTab: 'addon-manufacturing', steps: ['فعّل موديول التصنيع (BOM) من سوق الإضافات.', 'أضف المواد الخام ونفّذ أوامر الإنتاج لإضافة المنتج للمخزون.', 'راقب تكلفة البضاعة المباعة والأرباح من تقرير الربح والخسارة.'] },
  { id: 'wholesale', name: 'جملة وتوزيع', icon: '📦', laptopUrl: '', mobileUrl: '', targetTab: 'sales-create', steps: ['أنشئ مجموعات العملاء وأسعار الجملة والموزعين.', 'أصدر فواتير الجملة الآجلة وتتبع الأرصدة والمناديب.', 'فعّل النقل المخزني لإدارة أكثر من فرع ومخزن.'] },
  { id: 'services', name: 'شركات خدماتية', icon: '💼', laptopUrl: '', mobileUrl: '', targetTab: 'sales-create', steps: ['أضف خدماتك في الأصناف وفعّل الخدمات الإضافية.', 'أصدر فواتير إلكترونية برمز QR وأرسلها للعملاء عبر واتساب.', 'تابع الموظفين والرواتب عبر موديول الموارد البشرية (HR).'] },
  { id: 'education', name: 'التعليم والتدريب', icon: '🎓', laptopUrl: '', mobileUrl: '', targetTab: 'installments', steps: ['سجّل المتدربين كعملاء وأنشئ خطط تقسيط للدورات.', 'أصدر إيصالات قبض فورية وتابع الدفعات المتأخرة.', 'تواصل مع المتدربين برسائل تذكير واتساب جاهزة.'] },
  { id: 'hotels', name: 'الفنادق والضيافة', icon: '🏨', laptopUrl: '', mobileUrl: '', targetTab: 'addon-hotels', steps: ['فعّل موديول الحجوزات والفنادق من سوق الإضافات.', 'أدر حالة الغرف والوحدات (متاحة / مشغولة / محجوزة).', 'سجّل الدخول وأصدر فاتورة الإقامة بضغطة زر واحدة.'] },
];

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => loadLocal('lang', 'ar'));
  const [user, setUser] = useState(null);
  const [activeBusinessId, setActiveBusinessId] = useState(null);
  const [authMode, setAuthMode] = useState('none'); // 'none' | 'firebase' | 'demo'
  const [authLoading, setAuthLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [products, setProducts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [checks, setChecks] = useState([]);
  const [roles, setRoles] = useState(SEED_ROLES);
  const [staffMembers, setStaffMembers] = useState([]);
  const [installments, setInstallments] = useState([]);
  const [addonData, setAddonData] = useState({});
  const addonDataRef = useRef({});
  useEffect(() => {
    addonDataRef.current = addonData;
  }, [addonData]);

  // Platform / Super Admin SaaS state
const normalizeLoadedPlans = (rawPlans) => {
  if (!Array.isArray(rawPlans) || rawPlans.length === 0) return PRICING_PLANS;
  const hasTreasury = rawPlans.some((p) => p?._treasuryConfigured || (p.allowedModules || []).includes('treasury'));
  const hasIndustry = rawPlans.some((p) => p?._industryModulesConfigured);
  const hasV2 = rawPlans.some((p) => p?._v2PlansConfigured);
  if (hasTreasury && hasIndustry && hasV2) return rawPlans;
  return rawPlans.map((p) => {
    let nextMods = [...(p.allowedModules || [])];
    if (!hasTreasury && p.id === 'expansion') {
      nextMods = Array.from(new Set([...nextMods, 'treasury']));
    }
    if (!hasIndustry && ['basic', 'growth', 'expansion'].includes(p.id)) {
      nextMods = Array.from(new Set([...nextMods, 'manufacturing', 'bookings']));
    }
    if (!hasV2) {
      if (p.id === 'basic') {
        nextMods = Array.from(new Set([...nextMods, 'assets', 'manufacturing', 'bookings']));
      } else if (p.id === 'growth') {
        nextMods = Array.from(new Set([...nextMods, 'assets', 'hr', 'manufacturing', 'bookings'])).filter(
          (m) => m !== 'projects' && m !== 'crm' && m !== 'multi-currency'
        );
      } else if (p.id === 'expansion') {
        nextMods = Array.from(new Set([...nextMods, 'projects', 'crm', 'multi-currency', 'hr', 'treasury']));
      }
    }
    return {
      ...p,
      allowedModules: nextMods,
      _industryModulesConfigured: true,
      _v2PlansConfigured: true,
    };
  });
};

  const [plans, setPlans] = useState(() => normalizeLoadedPlans(loadLocal('plans', PRICING_PLANS)));
  const [allTenants, setAllTenants] = useState(() => loadLocal('allTenants', SEED_TENANTS));
  const [subscriptionRequests, setSubscriptionRequests] = useState(() =>
    loadLocal('subscriptionRequests', SEED_SUBSCRIPTION_REQUESTS)
  );
  const [globalAnnouncement, setGlobalAnnouncement] = useState(() =>
    loadLocal('globalAnnouncement', '')
  );
  const [tutorialVideos, setTutorialVideos] = useState(() =>
    loadLocal('tutorialVideos', SEED_TUTORIAL_VIDEOS)
  );
  const [trialSettings, setTrialSettings] = useState(() =>
    loadLocal('trialSettings', DEFAULT_TRIAL_SETTINGS)
  );
  const [quickLinksConfig, setQuickLinksConfig] = useState(() =>
    sanitizeQuickLinks(loadLocal('quickLinksConfig', DEFAULT_QUICK_LINKS))
  );
  const [adminAuthApiUrl, setAdminAuthApiUrl] = useState(
    () => String(import.meta.env.VITE_ADMIN_AUTH_API_URL || loadLocal('adminAuthApiUrl', '') || '').trim().replace(/\/+$/, '')
  );
  const [platformEvents, setPlatformEvents] = useState(() =>
    loadLocal('platformEvents', [])
  );
  const [subscriberSessions, setSubscriberSessions] = useState(() =>
    loadLocal('subscriberSessions', [])
  );
  const [impersonatedTenant, setImpersonatedTenant] = useState(null);
  const [superAdminHomeBizId, setSuperAdminHomeBizId] = useState(null);
  const activeSessionRef = useRef(null);
  const currentPageRef = useRef('الرئيسية');
  const trialLabels = useMemo(() => buildTrialLabels(trialSettings), [trialSettings]);

  const isSuperAdmin = Boolean(
    user?.email && SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase())
  );

  // Company Admin (Owner / Admin role / Super Admin) — exclusively allowed full control without bypassing custom roles
  const isCompanyAdmin = Boolean(
    isSuperAdmin ||
      (user &&
        (user.uid === activeBusinessId ||
          user.isOwner ||
          user.roleId === 'role-admin' ||
          (!user.roleId &&
            (user.roleName === 'مدير عام (Admin)' || user.roleName === 'مدير المنشأة'))))
  );

  // Granular Role-based permission checker (Admin always allowed; staff checked against assigned Role)
  const hasPermission = useCallback(
    (permId) => {
      if (isCompanyAdmin) return true;
      const myRole = roles.find(
        (r) =>
          (user?.roleId && r.id === user.roleId) ||
          (user?.roleName && r.name === user.roleName)
      );
      if (!myRole || !Array.isArray(myRole.permissions)) return false;
      return myRole.permissions.includes(permId);
    },
    [isCompanyAdmin, roles, user?.roleId, user?.roleName]
  );

  const canExportExcel = hasPermission('excel.export') || hasPermission('others.export_buttons');
  const canImportExcel = hasPermission('excel.import');
  const canResetTools = canUseResetTools({
    isSuperAdmin,
    isCompanyAdmin,
    settings,
    hasPermission,
  });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    if (type === 'error' || type === 'info') {
      playAlertSound(type);
    } else {
      playSaveSound();
    }
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    saveLocal('lang', lang);
  }, [lang]);

  // Listen to Firebase Auth
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const savedDemo = loadLocal('demo_session', null);
      if (savedDemo) {
        setUser(savedDemo);
        setAuthMode('demo');
      }
      setAuthLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        let resolvedBizId = fbUser.uid;
        let staffRoleId = 'role-admin';
        let staffRoleName = 'مدير المنشأة';
        let staffName = fbUser.displayName || fbUser.email?.split('@')[0] || 'المغربي';
        let staffUsername = '';
        let staffIsOwner = true;
        let staffBranch = '';
        let staffAccessAllBranches = true;
        let staffAllowedBranches = [];
        if (db) {
          try {
            const dirSnap = await getDoc(doc(db, 'userDirectory', fbUser.uid));
            if (dirSnap.exists()) {
              const dir = dirSnap.data();
              if (!dir.isOwner && dir.businessId && dir.businessId !== fbUser.uid && (dir.active === false || dir.allowLogin === false)) {
                await signOut(auth).catch(() => {});
                setUser(null);
                setActiveBusinessId(null);
                setAuthMode('none');
                showToast(
                  lang === 'ar' ? 'تم تعطيل دخول هذا الموظف أو حسابه غير نشط.' : 'This staff account is inactive or login is disabled.',
                  'error'
                );
                setAuthLoading(false);
                return;
              }
              if (dir.businessId) resolvedBizId = dir.businessId;
              if (dir.roleId) staffRoleId = dir.roleId;
              if (dir.roleName) staffRoleName = dir.roleName;
              if (dir.name) staffName = dir.name;
              if (dir.username) staffUsername = dir.username;
              if (dir.branch) staffBranch = dir.branch;
              staffIsOwner = Boolean(dir.isOwner || resolvedBizId === fbUser.uid);
              staffAccessAllBranches = dir.accessAllBranches !== false;
              staffAllowedBranches = Array.isArray(dir.allowedBranches) ? dir.allowedBranches : [];
            }
          } catch {
            // fallback to own uid
          }
        }
        // Clear any stale state before subscribing to this tenant's isolated Firestore docs
        setProducts([]);
        setContacts([]);
        setInvoices([]);
        setPurchases([]);
        setExpenses([]);
        setChecks([]);
        setInstallments([]);
        setStaffMembers([]);
        setAddonData({});

        setActiveBusinessId(resolvedBizId);
        setUser({
          uid: fbUser.uid,
          businessId: resolvedBizId,
          email: fbUser.email,
          username: staffUsername,
          roleId: staffRoleId,
          roleName: staffRoleName,
          displayName: staffName,
          isOwner: staffIsOwner,
          branch: staffBranch,
          accessAllBranches: staffAccessAllBranches,
          allowedBranches: staffAllowedBranches,
        });
        setAuthMode('firebase');
      } else {
        const savedDemo = loadLocal('demo_session', null);
        if (savedDemo) {
          setUser(savedDemo);
          setActiveBusinessId(savedDemo.businessId || savedDemo.uid);
          setSettings(loadLocal('settings', DEFAULT_SETTINGS));
          setProducts(loadLocal('products', SEED_PRODUCTS));
          setContacts(loadLocal('contacts', SEED_CONTACTS));
          setInvoices(loadLocal('invoices', SEED_INVOICES));
          setPurchases(loadLocal('purchases', SEED_PURCHASES));
          setExpenses(loadLocal('expenses', SEED_EXPENSES));
          setChecks(loadLocal('checks', SEED_CHECKS));
          setRoles(loadLocal('roles', SEED_ROLES));
          setStaffMembers(loadLocal('staffMembers', []));
          setInstallments(loadLocal('installments', SEED_INSTALLMENTS));
          setAddonData(loadLocal('addonData', {}));
          setAuthMode('demo');
        } else {
          setUser(null);
          setActiveBusinessId(null);
          setAuthMode('none');
        }
      }
      setAuthLoading(false);
    });

    return () => unsub();
  }, []);

  // Public real-time listener + server refresh for platform config (live pricing plans, announcements, tutorials)
  // Runs even before login so public website & logged-in customers always see latest Super Admin plans!
  const refreshPlatformConfig = useCallback(async () => {
    if (!isFirebaseConfigured || !db) return;
    const ref = doc(db, 'platform', 'config');
    try {
      const snap = await getDocFromServer(ref).catch(() => getDoc(ref));
      if (snap?.exists()) {
        const data = snap.data();
        if (Array.isArray(data.plans) && data.plans.length > 0) {
          const nextPlans = normalizeLoadedPlans(data.plans);
          setPlans(nextPlans);
          saveLocal('plans', nextPlans);
        }
        if (typeof data.announcement === 'string') setGlobalAnnouncement(data.announcement);
        if (Array.isArray(data.tutorialVideos) && data.tutorialVideos.length > 0) {
          setTutorialVideos(data.tutorialVideos);
        }
        if (data.trialSettings && typeof data.trialSettings === 'object') {
          const nextTS = { ...DEFAULT_TRIAL_SETTINGS, ...data.trialSettings };
          setTrialSettings(nextTS);
          saveLocal('trialSettings', nextTS);
        }
        if (data.quickLinksConfig && typeof data.quickLinksConfig === 'object') {
          const nextQL = sanitizeQuickLinks(data.quickLinksConfig);
          setQuickLinksConfig(nextQL);
          saveLocal('quickLinksConfig', nextQL);
        }
        if (typeof data.adminAuthApiUrl === 'string' && !import.meta.env.VITE_ADMIN_AUTH_API_URL) {
          const cleanUrl = data.adminAuthApiUrl.trim().replace(/\/+$/, '');
          setAdminAuthApiUrl(cleanUrl);
          saveLocal('adminAuthApiUrl', cleanUrl);
        }
      }
    } catch {
      // ignore offline fallback
    }
  }, []);

  useEffect(() => {
    refreshPlatformConfig();
    if (!isFirebaseConfigured || !db) return;
    const unsub = onSnapshot(
      doc(db, 'platform', 'config'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.plans) && data.plans.length > 0) {
            const nextPlans = normalizeLoadedPlans(data.plans);
            setPlans(nextPlans);
            saveLocal('plans', nextPlans);
          }
          if (typeof data.announcement === 'string') setGlobalAnnouncement(data.announcement);
          if (Array.isArray(data.tutorialVideos) && data.tutorialVideos.length > 0) {
            setTutorialVideos(data.tutorialVideos);
          }
          if (data.trialSettings && typeof data.trialSettings === 'object') {
            const nextTS = { ...DEFAULT_TRIAL_SETTINGS, ...data.trialSettings };
            setTrialSettings(nextTS);
            saveLocal('trialSettings', nextTS);
          }
          if (data.quickLinksConfig && typeof data.quickLinksConfig === 'object') {
            const nextQL = sanitizeQuickLinks(data.quickLinksConfig);
            setQuickLinksConfig(nextQL);
            saveLocal('quickLinksConfig', nextQL);
          }
          if (typeof data.adminAuthApiUrl === 'string' && !import.meta.env.VITE_ADMIN_AUTH_API_URL) {
            const cleanUrl = data.adminAuthApiUrl.trim().replace(/\/+$/, '');
            setAdminAuthApiUrl(cleanUrl);
            saveLocal('adminAuthApiUrl', cleanUrl);
          }
          if (
            typeof __APP_BUILD_ID__ !== 'undefined' &&
            data.latestBuildId &&
            data.latestBuildId !== __APP_BUILD_ID__
          ) {
            window.dispatchEvent(new CustomEvent('elmghrabi-check-update'));
          }
        }
      },
      () => {}
    );

    // Notify user once after automatic background update reload
    try {
      if (sessionStorage.getItem('elmghrabi_just_updated')) {
        sessionStorage.removeItem('elmghrabi_just_updated');
        setTimeout(() => {
          showToast(
            lang === 'ar'
              ? '✅ تم تحديث التطبيق تلقائياً لأحدث إصدار بنجاح'
              : 'App automatically updated to latest version'
          );
        }, 600);
      }
    } catch {
      // ignore
    }

    const onFocus = () => refreshPlatformConfig();
    const onStorage = (e) => {
      if (e.key === `${LOCAL_PREFIX}plans` && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed) && parsed.length > 0) setPlans(normalizeLoadedPlans(parsed));
        } catch {
          // ignore
        }
      }
      if (e.key === `${LOCAL_PREFIX}trialSettings` && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === 'object') {
            setTrialSettings({ ...DEFAULT_TRIAL_SETTINGS, ...parsed });
          }
        } catch {
          // ignore
        }
      }
      if (e.key === `${LOCAL_PREFIX}quickLinksConfig` && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === 'object') {
            setQuickLinksConfig(sanitizeQuickLinks(parsed));
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);
    return () => {
      unsub();
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
    };
  }, [refreshPlatformConfig]);

  // Publish live build ID whenever Super Admin authenticates on a new release
  useEffect(() => {
    if (authMode === 'firebase' && isFirebaseConfigured && db && isSuperAdmin && typeof __APP_BUILD_ID__ !== 'undefined') {
      setDoc(doc(db, 'platform', 'config'), { latestBuildId: __APP_BUILD_ID__ }, { merge: true }).catch(() => {});
    }
  }, [authMode, isSuperAdmin]);

  // Real-time Firestore listeners STRICTLY scoped to businesses/{activeBusinessId}
  useEffect(() => {
    if (authMode !== 'firebase' || !activeBusinessId || !db) return;

    const uid = activeBusinessId;
    const unsubs = [];

    // Clear all subscriber data immediately on tenant/account switch to guarantee zero cross-subscriber leakage
    setProducts([]);
    setContacts([]);
    setInvoices([]);
    setPurchases([]);
    setExpenses([]);
    setChecks([]);
    setInstallments([]);
    setStaffMembers([]);
    setAddonData({});
    setRoles(SEED_ROLES);

    unsubs.push(
      onSnapshot(
        doc(db, 'businesses', uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            const rawSub = data.subscription || {};
            const docEmail = String(data.email || '').trim().toLowerCase();
            const isLifetimeAdminBiz = Boolean(
              data.isSuperAdmin ||
                (docEmail && SUPER_ADMIN_EMAILS.includes(docEmail)) ||
                (isSuperAdmin && !impersonatedTenant && uid === user?.uid)
            );
            const regStart =
              rawSub.startDate ||
              String(data.registeredAt || data.createdAt || '').slice(0, 10) ||
              new Date().toISOString().slice(0, 10);
            if (isLifetimeAdminBiz) {
              const lifetimeSub = {
                ...SUPER_ADMIN_LIFETIME_SUBSCRIPTION,
                startDate: regStart || SUPER_ADMIN_LIFETIME_SUBSCRIPTION.startDate,
              };
              if (!data.isSuperAdmin || rawSub.status !== 'lifetime' || !rawSub.isLifetimeAdmin) {
                setDoc(
                  doc(db, 'businesses', uid),
                  { isSuperAdmin: true, subscription: lifetimeSub },
                  { merge: true }
                ).catch(() => {});
              }
              setSettings({
                ...DEFAULT_SETTINGS,
                ...data,
                isSuperAdmin: true,
                subscription: lifetimeSub,
              });
              return;
            }
            let effectiveEndDate = rawSub.endDate || DEFAULT_SETTINGS.subscription.endDate;
            if (rawSub.status === 'trial' && !rawSub.endDateManuallySet && regStart) {
              const cfgTrialDays = Math.max(1, Number(trialSettings.trialDays || 30));
              effectiveEndDate = new Date(new Date(`${regStart}T00:00:00`).getTime() + cfgTrialDays * 86400000)
                .toISOString()
                .slice(0, 10);
            }
            const durDays =
              regStart && effectiveEndDate
                ? Math.round(
                    (new Date(`${effectiveEndDate}T00:00:00`).getTime() -
                      new Date(`${regStart}T00:00:00`).getTime()) /
                      86400000
                  )
                : 0;
            const resolvedCycle = rawSub.cycleManuallySet
              ? rawSub.billingCycle
              : durDays > 0 && durDays <= 90
              ? 'monthly'
              : durDays >= 300
              ? 'annual'
              : rawSub.billingCycle || 'monthly';
            setSettings({
              ...DEFAULT_SETTINGS,
              ...data,
              subscription: {
                ...DEFAULT_SETTINGS.subscription,
                ...rawSub,
                startDate: regStart,
                endDate: effectiveEndDate,
                billingCycle: resolvedCycle,
              },
            });
          }
        },
        () => {}
      )
    );

    const bindCollection = (colName, setter) => {
      unsubs.push(
        onSnapshot(
          collection(db, 'businesses', uid, colName),
          (snap) => {
            setter(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          },
          () => {}
        )
      );
    };

    bindCollection('products', setProducts);
    bindCollection('contacts', setContacts);
    bindCollection('invoices', setInvoices);
    bindCollection('purchases', setPurchases);
    bindCollection('expenses', setExpenses);
    bindCollection('checks', setChecks);
    bindCollection('staff', setStaffMembers);
    bindCollection('installments', setInstallments);
    unsubs.push(
      onSnapshot(
        doc(db, 'businesses', uid, 'addons_data', 'state'),
        (snap) => {
          setAddonData(snap.exists() ? snap.data() || {} : {});
        },
        () => {}
      )
    );
    unsubs.push(
      onSnapshot(
        collection(db, 'businesses', uid, 'roles'),
        (snap) => {
          setRoles(snap.empty ? SEED_ROLES : snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        },
        () => {}
      )
    );

    // Super Admin listeners: all businesses & all subscription requests
    // Customer listener: strictly their own tenant subscription requests in real time
    if (isSuperAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'businesses'),
          (snap) => {
            if (!snap.empty) {
              setAllTenants(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
            }
          },
          () => {}
        )
      );
      unsubs.push(
        onSnapshot(
          collection(db, 'subscriptionRequests'),
          (snap) => {
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => String(b.requestedAt || b.date || '').localeCompare(String(a.requestedAt || a.date || '')));
            setSubscriptionRequests(list);
          },
          () => {}
        )
      );
      unsubs.push(
        onSnapshot(
          collection(db, 'platformEvents'),
          (snap) => {
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
            setPlatformEvents(list.slice(0, 80));
          },
          () => {}
        )
      );
      unsubs.push(
        onSnapshot(
          collection(db, 'subscriberSessions'),
          (snap) => {
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => String(b.loginAt || '').localeCompare(String(a.loginAt || '')));
            setSubscriberSessions(list.slice(0, 300));
          },
          () => {}
        )
      );
    } else {
      setAllTenants([]);
      setPlatformEvents([]);
      setSubscriberSessions([]);
      unsubs.push(
        onSnapshot(
          query(collection(db, 'subscriptionRequests'), where('tenantId', '==', uid)),
          (snap) => {
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => String(b.requestedAt || b.date || '').localeCompare(String(a.requestedAt || a.date || '')));
            setSubscriptionRequests(list);
          },
          () => {}
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  }, [authMode, activeBusinessId, isSuperAdmin]);

  // Persist to localStorage in demo mode
  useEffect(() => {
    if (authMode === 'demo') {
      saveLocal('settings', settings);
      saveLocal('products', products);
      saveLocal('contacts', contacts);
      saveLocal('invoices', invoices);
      saveLocal('purchases', purchases);
      saveLocal('expenses', expenses);
      saveLocal('checks', checks);
      saveLocal('roles', roles);
      saveLocal('staffMembers', staffMembers);
      saveLocal('installments', installments);
      saveLocal('addonData', addonData);
      saveLocal('plans', plans);
      saveLocal('allTenants', allTenants);
      saveLocal('subscriptionRequests', subscriptionRequests);
      saveLocal('globalAnnouncement', globalAnnouncement);
      saveLocal('tutorialVideos', tutorialVideos);
      saveLocal('trialSettings', trialSettings);
      saveLocal('quickLinksConfig', quickLinksConfig);
      saveLocal('platformEvents', platformEvents);
      saveLocal('subscriberSessions', subscriberSessions);
    }
  }, [
    authMode,
    settings,
    products,
    contacts,
    invoices,
    purchases,
    expenses,
    checks,
    roles,
    staffMembers,
    installments,
    addonData,
    plans,
    allTenants,
    subscriptionRequests,
    globalAnnouncement,
    tutorialVideos,
    trialSettings,
    quickLinksConfig,
    platformEvents,
    subscriberSessions,
  ]);

  const detectDeviceSummary = () => {
    try {
      const ua = navigator.userAgent || '';
      const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
      const os = /Windows/i.test(ua)
        ? 'Windows'
        : /Mac OS/i.test(ua)
        ? 'MacOS'
        : /Android/i.test(ua)
        ? 'Android'
        : /iPhone|iPad/i.test(ua)
        ? 'iOS'
        : /Linux/i.test(ua)
        ? 'Linux'
        : 'Web';
      const browser = /Edg/i.test(ua)
        ? 'Edge'
        : /Chrome/i.test(ua)
        ? 'Chrome'
        : /Firefox/i.test(ua)
        ? 'Firefox'
        : /Safari/i.test(ua)
        ? 'Safari'
        : 'Browser';
      return `${isMobile ? 'Mobile' : 'Desktop'} • ${browser} / ${os}`;
    } catch {
      return 'Web Browser';
    }
  };

  // Real-time Subscriber Login / Activity Heartbeat / Logout Session Tracker
  useEffect(() => {
    if (authMode === 'none' || !user?.uid || !activeBusinessId || impersonatedTenant) return undefined;
    const storageKey = `elmghrabi_session_id_${user.uid}`;
    let sid = '';
    try {
      sid = sessionStorage.getItem(storageKey) || '';
    } catch {
      sid = '';
    }
    const isFreshSession = !sid;
    if (!sid) {
      sid = `sess-${user.uid.slice(0, 12)}-${Date.now()}`;
      try {
        sessionStorage.setItem(storageKey, sid);
      } catch {
        // ignore
      }
    }

    const startKey = `elmghrabi_session_start_${user.uid}`;
    let startIso = '';
    try {
      startIso = sessionStorage.getItem(startKey) || '';
    } catch {
      startIso = '';
    }
    if (!startIso) {
      startIso = new Date().toISOString();
      try {
        sessionStorage.setItem(startKey, startIso);
      } catch {
        // ignore
      }
    }

    const deviceLabel = detectDeviceSummary();
    const startMs = new Date(startIso).getTime() || Date.now();
    const calcMins = () => Math.max(1, Math.round((Date.now() - startMs) / 60000));

    const buildSessionPayload = (extra = {}) => ({
      id: sid,
      tenantId: activeBusinessId,
      userUid: user.uid,
      userName: user.displayName || user.username || user.email || 'مشترك',
      roleName: user.roleName || (isSuperAdmin ? 'مدير المنصة' : 'مدير المنشأة'),
      businessName: settings.businessName || 'منشأة جديدة',
      email: user.email || settings.email || '',
      phone: settings.phone || '',
      planName: isSuperAdmin && !impersonatedTenant ? 'مدى الحياة (بدون خطة)' : settings.subscription?.planName || 'فترة تجريبية',
      planStatus: isSuperAdmin && !impersonatedTenant ? 'lifetime' : settings.subscription?.status || 'trial',
      isSuperAdminSession: Boolean(isSuperAdmin),
      date: startIso.slice(0, 10),
      loginAt: startIso,
      lastSeenAt: new Date().toISOString(),
      logoutAt: '',
      durationMinutes: calcMins(),
      status: 'online',
      lastPage: currentPageRef.current || 'الرئيسية',
      deviceLabel,
      ...extra,
    });

    activeSessionRef.current = { sid, storageKey, startKey, startMs, tenantId: activeBusinessId };

    const syncSessionDoc = async (payload) => {
      setSubscriberSessions((prev) => {
        const exists = prev.some((x) => x.id === payload.id);
        return exists ? prev.map((x) => (x.id === payload.id ? { ...x, ...payload } : x)) : [payload, ...prev].slice(0, 300);
      });
      if (authMode === 'firebase' && db) {
        const cleanPayload = JSON.parse(JSON.stringify(payload));
        const bizPresencePatch = {
          lastLoginAt: cleanPayload.loginAt || startIso,
          lastSeenAt: cleanPayload.lastSeenAt || new Date().toISOString(),
          isOnline: cleanPayload.status === 'online',
          lastPage: cleanPayload.lastPage || currentPageRef.current || 'الرئيسية',
          activeDevice: cleanPayload.deviceLabel || deviceLabel,
          activeSession: cleanPayload,
          liveSessionsMap: {
            [cleanPayload.id]: cleanPayload,
          },
        };
        // 1. Primary live-permitted mirror on /businesses/{activeBusinessId}
        setDoc(doc(db, 'businesses', activeBusinessId), bizPresencePatch, { merge: true }).catch(() => {});
        // 2. Permitted tenant subcollection /businesses/{activeBusinessId}/sessions/{sid}
        setDoc(doc(db, 'businesses', activeBusinessId, 'sessions', cleanPayload.id), cleanPayload, { merge: true }).catch(() => {});
        // 3. Root subscriberSessions fallback
        setDoc(doc(db, 'subscriberSessions', cleanPayload.id), cleanPayload, { merge: true }).catch(() => {});
      }
    };

    const initialPayload = buildSessionPayload();
    syncSessionDoc(initialPayload);

    if (isFreshSession && !isSuperAdmin) {
      const evPayload = {
        id: `pev-login-${Date.now()}`,
        type: 'subscriber_login',
        title: `تسجيل دخول مشترك: ${settings.businessName || user.displayName || user.email}`,
        detail: `${user.displayName || ''} • ${deviceLabel}`,
        businessName: settings.businessName || '',
        phone: settings.phone || '',
        email: user.email || '',
        tenantId: activeBusinessId,
        targetTab: 'activity',
        createdAt: new Date().toISOString(),
      };
      setPlatformEvents((prev) => [evPayload, ...prev].slice(0, 80));
      if (authMode === 'firebase' && db) {
        setDoc(
          doc(db, 'businesses', activeBusinessId),
          { recentEventsMap: { [evPayload.id]: evPayload } },
          { merge: true }
        ).catch(() => {});
        setDoc(doc(db, 'platformEvents', evPayload.id), evPayload).catch(() => {});
      }
    }

    const pushLiveHeartbeat = () => {
      syncSessionDoc(
        buildSessionPayload({
          lastSeenAt: new Date().toISOString(),
          durationMinutes: calcMins(),
          lastPage: currentPageRef.current || 'الرئيسية',
          status: 'online',
        })
      );
    };

    const heartbeatId = setInterval(pushLiveHeartbeat, 15000);

    const onVisibilityOrFocus = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        pushLiveHeartbeat();
      }
    };
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    const onBeforeUnload = () => {
      if (authMode === 'firebase' && db) {
        const nowIso = new Date().toISOString();
        const mins = calcMins();
        setDoc(
          doc(db, 'businesses', activeBusinessId),
          {
            lastSeenAt: nowIso,
            liveSessionsMap: {
              [sid]: { lastSeenAt: nowIso, durationMinutes: mins },
            },
          },
          { merge: true }
        ).catch(() => {});
        setDoc(
          doc(db, 'subscriberSessions', sid),
          { lastSeenAt: nowIso, durationMinutes: mins },
          { merge: true }
        ).catch(() => {});
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      clearInterval(heartbeatId);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [authMode, user?.uid, activeBusinessId, isSuperAdmin, impersonatedTenant]);

  // Auto-sync live business usage stats for Work Percentage calculation on Super Admin dashboard
  useEffect(() => {
    if (authMode !== 'firebase' || !db || !activeBusinessId || isSuperAdmin || impersonatedTenant) return;
    const timerId = setTimeout(() => {
      const stats = {
        productsCount: products.length,
        invoicesCount: invoices.length,
        purchasesCount: purchases.length,
        expensesCount: expenses.length,
        contactsCount: contacts.length,
        staffCount: staffMembers.length,
        installmentsCount: installments.length,
        branchesCount: Array.isArray(settings?.branches) ? settings.branches.length : 1,
        enabledModulesCount: Array.isArray(settings?.subscription?.enabledModules)
          ? settings.subscription.enabledModules.length
          : 0,
        updatedAt: new Date().toISOString(),
      };
      setDoc(doc(db, 'businesses', activeBusinessId), { usageStats: stats }, { merge: true }).catch(() => {});
    }, 1500);
    return () => clearTimeout(timerId);
  }, [
    authMode,
    activeBusinessId,
    isSuperAdmin,
    impersonatedTenant,
    products.length,
    invoices.length,
    purchases.length,
    expenses.length,
    contacts.length,
    staffMembers.length,
    installments.length,
    settings?.branches,
    settings?.subscription?.enabledModules,
  ]);

  // Keep live business name, phone, and plan updated on the current open session once Firestore business doc loads
  useEffect(() => {
    const sess = activeSessionRef.current;
    if (!sess?.sid || authMode === 'none' || !user?.uid) return;
    const patch = {
      id: sess.sid,
      businessName: settings.businessName || 'منشأة جديدة',
      phone: settings.phone || '',
      planName: isSuperAdmin && !impersonatedTenant ? 'مدى الحياة (بدون خطة)' : settings.subscription?.planName || 'فترة تجريبية',
      planStatus: isSuperAdmin && !impersonatedTenant ? 'lifetime' : settings.subscription?.status || 'trial',
    };
    setSubscriberSessions((prev) => prev.map((x) => (x.id === sess.sid ? { ...x, ...patch } : x)));
    if (authMode === 'firebase' && db) {
      setDoc(
        doc(db, 'businesses', sess.tenantId || activeBusinessId),
        { activeSession: patch, liveSessionsMap: { [sess.sid]: patch } },
        { merge: true }
      ).catch(() => {});
      setDoc(doc(db, 'subscriberSessions', sess.sid), patch, { merge: true }).catch(() => {});
    }
  }, [settings.businessName, settings.phone, settings.subscription?.planName, settings.subscription?.status, authMode, user?.uid, activeBusinessId, isSuperAdmin, impersonatedTenant]);

  const trackSubscriberPageVisit = useCallback(
    (pageTitle) => {
      if (!pageTitle) return;
      currentPageRef.current = pageTitle;
      const sess = activeSessionRef.current;
      if (!sess?.sid || authMode === 'none') return;
      const nowIso = new Date().toISOString();
      const mins = Math.max(1, Math.round((Date.now() - (sess.startMs || Date.now())) / 60000));
      const patch = { lastPage: pageTitle, lastSeenAt: nowIso, durationMinutes: mins, status: 'online' };
      setSubscriberSessions((prev) =>
        prev.map((x) => (x.id === sess.sid ? { ...x, ...patch } : x))
      );
      if (authMode === 'firebase' && db) {
        if (sess.tenantId) {
          setDoc(
            doc(db, 'businesses', sess.tenantId),
            {
              lastSeenAt: nowIso,
              isOnline: true,
              lastPage: pageTitle,
              activeSession: { id: sess.sid, ...patch },
              liveSessionsMap: { [sess.sid]: patch },
            },
            { merge: true }
          ).catch(() => {});
        }
        setDoc(
          doc(db, 'subscriberSessions', sess.sid),
          patch,
          { merge: true }
        ).catch(() => {});
      }
    },
    [authMode]
  );

  const logPlatformEvent = useCallback(async (ev = {}) => {
    const targetTenantId = ev.tenantId || activeBusinessId || user?.uid || '';
    const entry = {
      id: `pev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: ev.type || 'activity',
      title: ev.title || 'نشاط جديد على التطبيق',
      detail: ev.detail || '',
      businessName: ev.businessName || settings.businessName || '',
      ownerName: ev.ownerName || settings.ownerName || '',
      phone: ev.phone || settings.phone || '',
      email: ev.email || user?.email || settings.email || '',
      tenantId: targetTenantId,
      targetTab: ev.targetTab || 'tenants',
      createdAt: new Date().toISOString(),
    };
    setPlatformEvents((prev) => [entry, ...prev].slice(0, 80));
    if (db) {
      if (targetTenantId) {
        setDoc(
          doc(db, 'businesses', targetTenantId),
          { recentEventsMap: { [entry.id]: entry } },
          { merge: true }
        ).catch(() => {});
      }
      try {
        await setDoc(doc(db, 'platformEvents', entry.id), JSON.parse(JSON.stringify(entry)));
      } catch {
        // ignore offline write errors
      }
    }
    return entry;
  }, [activeBusinessId, settings.businessName, settings.email, settings.ownerName, settings.phone, user?.email, user?.uid]);

  // Initialize a brand-new company with ZERO fake/demo business data (100% clean workspace!)
  const initializeCleanBusinessForUser = useCallback(async (uid, customSettings) => {
    if (!db) return;
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'businesses', uid),
      { ...DEFAULT_SETTINGS, ...customSettings, ownerUid: uid, createdAt: new Date().toISOString() },
      { merge: true }
    );
    batch.set(
      doc(db, 'userDirectory', uid),
      {
        uid,
        businessId: uid,
        email: customSettings.email || '',
        name: customSettings.ownerName || customSettings.businessName || 'مدير المنشأة',
        roleId: 'role-admin',
        roleName: 'مدير عام (Admin)',
        isOwner: true,
        active: true,
      },
      { merge: true }
    );
    SEED_ROLES.forEach((r) => batch.set(doc(db, 'businesses', uid, 'roles', r.id), r));
    await batch.commit();
  }, []);

  const seedFirebaseForUser = useCallback(async (uid, customSettings) => {
    if (!db) return;
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'businesses', uid),
      { ...DEFAULT_SETTINGS, ...customSettings, createdAt: new Date().toISOString() },
      { merge: true }
    );
    SEED_PRODUCTS.forEach((item) => batch.set(doc(db, 'businesses', uid, 'products', item.id), item));
    SEED_CONTACTS.forEach((item) => batch.set(doc(db, 'businesses', uid, 'contacts', item.id), item));
    SEED_INVOICES.forEach((item) => batch.set(doc(db, 'businesses', uid, 'invoices', item.id), item));
    SEED_PURCHASES.forEach((item) => batch.set(doc(db, 'businesses', uid, 'purchases', item.id), item));
    SEED_EXPENSES.forEach((item) => batch.set(doc(db, 'businesses', uid, 'expenses', item.id), item));
    SEED_CHECKS.forEach((item) => batch.set(doc(db, 'businesses', uid, 'checks', item.id), item));
    await batch.commit();
  }, []);

  const publishTenantWorkspaceRoster = useCallback(
    async (rosterPayload) => {
      if (!rosterPayload?.businessId) return;
      const bizId = rosterPayload.businessId;
      const isSuperAdminEmail =
        rosterPayload.isSuperAdmin ||
        SUPER_ADMIN_EMAILS.includes(String(rosterPayload.ownerEmail || '').trim().toLowerCase());
      if (isSuperAdminEmail) return;

      saveDeviceWorkspace(rosterPayload, { setActive: true });

      if (authMode === 'firebase' && db) {
        const rosterDocId = toWorkspaceRosterDocId(bizId);
        if (rosterDocId) {
          await setDoc(doc(db, 'publicCustomerPortals', rosterDocId), rosterPayload, { merge: true }).catch(
            () => {}
          );
        }
        const lookupKeys = Array.from(
          new Set(
            [
              normalizeLoginIdentifier(rosterPayload.ownerEmail),
              normalizeLoginIdentifier(rosterPayload.workspaceCode),
              ...normalizePhoneVariants(rosterPayload.phone),
            ].filter(Boolean)
          )
        );
        for (const lk of lookupKeys) {
          const lkDocId = toWorkspaceLookupDocId(lk);
          if (lkDocId) {
            await setDoc(
              doc(db, 'publicCustomerPortals', lkDocId),
              {
                type: 'workspace_lookup',
                businessId: bizId,
                workspaceCode: rosterPayload.workspaceCode,
                businessName: rosterPayload.businessName || '',
                updatedAt: new Date().toISOString(),
              },
              { merge: true }
            ).catch(() => {});
          }
        }
      }
    },
    [authMode]
  );

  const lastRosterSigRef = useRef('');
  useEffect(() => {
    if (authMode === 'none' || !user?.uid || !activeBusinessId || impersonatedTenant || isSuperAdmin) return;
    if (!settings?.email && !settings?.businessName) return;
    const roster = buildTenantRosterPayload({
      businessId: activeBusinessId,
      businessSettings: settings,
      staffList: staffMembers,
    });
    if (!roster) return;
    const sig = JSON.stringify({
      businessId: roster.businessId,
      businessName: roster.businessName,
      ownerEmail: roster.ownerEmail,
      phone: roster.phone,
      accounts: roster.accounts.map((a) => `${a.uid}|${a.username}|${a.displayName}|${a.roleName}|${a.branch}`),
    });
    if (lastRosterSigRef.current === sig) return;
    lastRosterSigRef.current = sig;
    publishTenantWorkspaceRoster(roster);
  }, [
    authMode,
    user?.uid,
    activeBusinessId,
    impersonatedTenant,
    isSuperAdmin,
    settings,
    staffMembers,
    publishTenantWorkspaceRoster,
  ]);

  const syncStaffLoginAliases = async (staffDoc, oldAliasStrings = []) => {
    const uid = staffDoc.uid || staffDoc.id;
    const keys = Array.from(
      new Set(
        [staffDoc.username, staffDoc.email, staffDoc.authEmail]
          .map((x) => normalizeLoginIdentifier(x))
          .filter(Boolean)
      )
    );
    const oldKeys = Array.from(
      new Set(oldAliasStrings.map((x) => normalizeLoginIdentifier(x)).filter(Boolean))
    );
    const removedKeys = oldKeys.filter((k) => !keys.includes(k));

    // Local alias index (for demo / fallback login)
    const prevAliases = loadLocal('staffLoginAliases', []);
    const filteredLocal = prevAliases.filter(
      (a) => a.uid !== uid && !removedKeys.includes(a.key) && !keys.includes(a.key)
    );
    const nextLocal = [
      ...filteredLocal,
      ...keys.map((key) => ({
        key,
        uid,
        businessId: staffDoc.businessId,
        authEmail: staffDoc.authEmail || '',
        email: staffDoc.email || '',
        username: staffDoc.username || '',
        name: staffDoc.name || '',
        roleId: staffDoc.roleId || 'role-cashier',
        roleName: staffDoc.roleName || 'كاشير (Cashier)',
        branch: staffDoc.branch || '',
        accessAllBranches: staffDoc.accessAllBranches !== false,
        allowedBranches: Array.isArray(staffDoc.allowedBranches) ? staffDoc.allowedBranches : [],
        active: staffDoc.active !== false,
        allowLogin: staffDoc.allowLogin !== false,
        localPassword: staffDoc._localPassword || '',
      })),
    ];
    saveLocal('staffLoginAliases', nextLocal);

    if (authMode === 'firebase' && db) {
      const payloadBase = {
        type: 'staff_login_alias',
        uid,
        businessId: staffDoc.businessId,
        authEmail: staffDoc.authEmail || '',
        email: staffDoc.email || '',
        username: staffDoc.username || '',
        name: staffDoc.name || '',
        roleId: staffDoc.roleId || 'role-cashier',
        roleName: staffDoc.roleName || 'كاشير (Cashier)',
        branch: staffDoc.branch || '',
        accessAllBranches: staffDoc.accessAllBranches !== false,
        allowedBranches: Array.isArray(staffDoc.allowedBranches) ? staffDoc.allowedBranches : [],
        active: staffDoc.active !== false,
        allowLogin: staffDoc.allowLogin !== false,
        updatedAt: new Date().toISOString(),
      };
      for (const rm of removedKeys) {
        const scopedRmId = toTenantScopedStaffAliasDocId(staffDoc.businessId, rm);
        if (scopedRmId) deleteDoc(doc(db, 'publicCustomerPortals', scopedRmId)).catch(() => {});
        const rmId = toStaffAliasDocId(rm);
        if (rmId) deleteDoc(doc(db, 'publicCustomerPortals', rmId)).catch(() => {});
      }
      for (const k of keys) {
        const scopedDocId = toTenantScopedStaffAliasDocId(staffDoc.businessId, k);
        if (scopedDocId) {
          await setDoc(doc(db, 'publicCustomerPortals', scopedDocId), { ...payloadBase, key: k }, { merge: true }).catch(
            () => {}
          );
        }
        const docId = toStaffAliasDocId(k);
        if (docId) {
          await setDoc(doc(db, 'publicCustomerPortals', docId), { ...payloadBase, key: k }, { merge: true }).catch(
            () => {}
          );
        }
      }
    }
  };

  const loginWithEmail = async (identifier, password, options = {}) => {
    const rawIdentifier = String(identifier || '').trim();
    const targetBusinessId = String(options?.businessId || '').trim();
    const targetAuthEmail = String(options?.authEmail || '').trim();
    const targetIsOwner = Boolean(options?.isOwner);
    const cleanId = normalizeLoginIdentifier(rawIdentifier);
    const isAdminShortcut = !targetBusinessId && (cleanId === 'admin' || cleanId === 'admin@elmghrabi.com');
    let email = cleanId === 'admin' && !targetBusinessId ? 'admin@elmghrabi.com' : (targetAuthEmail || rawIdentifier.trim());

    if (isFirebaseConfigured && auth) {
      // Strictly check tenant-scoped alias FIRST when a workspace/businessId was chosen (prevents cross-tenant collisions!)
      if (!isAdminShortcut && db) {
        if (targetBusinessId) {
          const lookupCandidates = Array.from(
            new Set([cleanId, normalizeLoginIdentifier(targetAuthEmail)].filter(Boolean))
          );
          for (const candidateKey of lookupCandidates) {
            const scopedId = toTenantScopedStaffAliasDocId(targetBusinessId, candidateKey);
            if (!scopedId) continue;
            const scopedSnap = await getDocFromServer(doc(db, 'publicCustomerPortals', scopedId)).catch(() =>
              getDoc(doc(db, 'publicCustomerPortals', scopedId)).catch(() => null)
            );
            if (scopedSnap?.exists()) {
              const alias = scopedSnap.data();
              if (alias.businessId && alias.businessId !== targetBusinessId) {
                throw new Error(
                  lang === 'ar'
                    ? 'هذا الحساب لا ينتمي إلى المنشأة المحددة.'
                    : 'This account does not belong to the selected business.'
                );
              }
              if (alias.allowLogin === false || alias.active === false) {
                throw new Error(
                  lang === 'ar'
                    ? 'تم إيقاف صلاحية تسجيل الدخول لهذا الموظف أو حسابه غير نشط.'
                    : 'Staff login is disabled or inactive.'
                );
              }
              if (alias.authEmail || alias.email) {
                email = alias.authEmail || alias.email;
              }
              break;
            }
          }
        } else if (!isValidEmailAddress(email)) {
          const aliasDocId = toStaffAliasDocId(cleanId);
          if (aliasDocId) {
            const aliasRef = doc(db, 'publicCustomerPortals', aliasDocId);
            const aliasSnap = await getDocFromServer(aliasRef).catch(() => getDoc(aliasRef));
            if (aliasSnap?.exists()) {
              const alias = aliasSnap.data();
              if (alias.allowLogin === false || alias.active === false) {
                throw new Error(
                  lang === 'ar'
                    ? 'تم إيقاف صلاحية تسجيل الدخول لهذا الموظف أو حسابه غير نشط.'
                    : 'Staff login is disabled or inactive.'
                );
              }
              if (alias.authEmail || alias.email) {
                email = alias.authEmail || alias.email;
              }
            }
          }
        }
      }

      // Check local staff list as well in case this environment has locally added demo staff (strictly scoped when targetBusinessId is set)
      const localMatches = [
        ...(loadLocal('staffLoginAliases', []) || []),
        ...(loadLocal('staffMembers', []) || []),
      ].filter((s) => !targetBusinessId || !s.businessId || s.businessId === targetBusinessId);
      const localStaff = !targetIsOwner
        ? localMatches.find(
            (s) =>
              s.key === cleanId ||
              normalizeLoginIdentifier(s.username) === cleanId ||
              normalizeLoginIdentifier(s.email) === cleanId
          )
        : null;

      if (localStaff && localStaff._localOnly) {
        if (localStaff.allowLogin === false || localStaff.active === false) {
          throw new Error(
            lang === 'ar' ? 'تم إيقاف صلاحية تسجيل الدخول لهذا الموظف.' : 'Staff login disabled.'
          );
        }
        if (localStaff.localPassword && localStaff.localPassword !== password) {
          throw new Error('invalid-credential');
        }
        const demoStaffUser = {
          uid: localStaff.uid || localStaff.id,
          businessId: localStaff.businessId || 'demo-elmghrabi',
          email: localStaff.email || localStaff.authEmail || '',
          username: localStaff.username || cleanId,
          displayName: localStaff.name || localStaff.username || cleanId,
          roleId: localStaff.roleId || 'role-cashier',
          roleName: localStaff.roleName || 'كاشير (Cashier)',
          branch: localStaff.branch || '',
          accessAllBranches: localStaff.accessAllBranches !== false,
          allowedBranches: Array.isArray(localStaff.allowedBranches) ? localStaff.allowedBranches : [],
        };
        saveLocal('demo_session', demoStaffUser);
        setActiveBusinessId(demoStaffUser.businessId);
        setUser(demoStaffUser);
        setAuthMode('demo');
        showToast(lang === 'ar' ? `أهلاً بك يا ${demoStaffUser.displayName}` : 'Signed in');
        return demoStaffUser;
      }

      if (!isValidEmailAddress(email)) {
        throw new Error(
          lang === 'ar'
            ? 'اسم المستخدم غير موجود أو تم تعطيل دخوله. تحقق من الاسم أو تواصل مع المدير.'
            : 'Username not found or invalid credentials.'
        );
      }

      try {
        const cred = await signInWithEmailAndPassword(auth, email.toLowerCase(), password);
        localStorage.removeItem(LOCAL_PREFIX + 'demo_session');
        showToast(lang === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Signed in via Firebase');
        return cred.user;
      } catch (err) {
        // Also try resolving email alias (in case login was registered under internal authEmail)
        if (!isAdminShortcut && db) {
          const emailAliasId = toStaffAliasDocId(email);
          if (emailAliasId) {
            const snap = await getDocFromServer(doc(db, 'publicCustomerPortals', emailAliasId)).catch(() => null);
            const alias = snap?.exists() ? snap.data() : null;
            if (alias?.authEmail && alias.authEmail.toLowerCase() !== email.toLowerCase()) {
              if (alias.allowLogin === false || alias.active === false) {
                throw new Error(
                  lang === 'ar' ? 'تم إيقاف صلاحية تسجيل الدخول لهذا الموظف.' : 'Staff login disabled.'
                );
              }
              const retryCred = await signInWithEmailAndPassword(auth, alias.authEmail, password);
              localStorage.removeItem(LOCAL_PREFIX + 'demo_session');
              showToast(lang === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Signed in');
              return retryCred.user;
            }
          }
        }

        // Auto-provision the owner's requested Super Admin account (admin / 123450) on first login
        if (isAdminShortcut && password === '123450') {
          try {
            const created = await createUserWithEmailAndPassword(auth, 'admin@elmghrabi.com', '123450');
            localStorage.removeItem(LOCAL_PREFIX + 'demo_session');
            try {
              await seedFirebaseForUser(created.user.uid, {
                ...DEFAULT_SETTINGS,
                email: 'admin@elmghrabi.com',
                ownerName: 'المدير العام — المغربي',
                isSuperAdmin: true,
                subscription: {
                  ...SUPER_ADMIN_LIFETIME_SUBSCRIPTION,
                  startDate: new Date().toISOString().slice(0, 10),
                },
              });
            } catch (seedErr) {
              console.warn('Initial admin seed skipped:', seedErr);
            }
            showToast(lang === 'ar' ? 'تم تفعيل حساب المدير العام (admin) على Firebase بنجاح!' : 'Super Admin initialized on Firebase!');
            return created.user;
          } catch (createErr) {
            console.warn('Firebase admin auto-provision blocked:', createErr);
            throw err;
          }
        }
        throw err;
      }
    }

    if (isAdminShortcut && password !== '123450') {
      throw new Error('invalid-credential');
    }

    // Demo / Offline staff match by Arabic/English username or email (strictly scoped by targetBusinessId if set)
    const localAliases = (loadLocal('staffLoginAliases', []) || []).filter(
      (s) => !targetBusinessId || !s.businessId || s.businessId === targetBusinessId
    );
    const localStaffList = loadLocal('staffMembers', []).filter(
      (s) => !targetBusinessId || !s.businessId || s.businessId === targetBusinessId
    );
    const matchedStaff = !targetIsOwner
      ? localAliases.find((s) => s.key === cleanId) ||
        localStaffList.find(
          (s) =>
            normalizeLoginIdentifier(s.username) === cleanId ||
            normalizeLoginIdentifier(s.email) === cleanId
        )
      : null;
    if (matchedStaff) {
      if (matchedStaff.allowLogin === false || matchedStaff.active === false) {
        throw new Error(
          lang === 'ar' ? 'تم إيقاف صلاحية تسجيل الدخول لهذا الموظف.' : 'Staff login disabled.'
        );
      }
      const savedPass = matchedStaff.localPassword || matchedStaff._localPassword;
      if (savedPass && savedPass !== password) {
        throw new Error('invalid-credential');
      }
      const demoStaffUser = {
        uid: matchedStaff.uid || matchedStaff.id,
        businessId: matchedStaff.businessId || 'demo-elmghrabi',
        email: matchedStaff.email || '',
        username: matchedStaff.username || rawIdentifier,
        displayName: matchedStaff.name || rawIdentifier,
        roleId: matchedStaff.roleId || 'role-cashier',
        roleName: matchedStaff.roleName || 'كاشير (Cashier)',
        branch: matchedStaff.branch || '',
        accessAllBranches: matchedStaff.accessAllBranches !== false,
        allowedBranches: Array.isArray(matchedStaff.allowedBranches) ? matchedStaff.allowedBranches : [],
      };
      saveLocal('demo_session', demoStaffUser);
      setActiveBusinessId(demoStaffUser.businessId);
      setStaffMembers(localStaffList);
      setUser(demoStaffUser);
      setAuthMode('demo');
      showToast(lang === 'ar' ? `تم الدخول بنجاح (${demoStaffUser.displayName})` : 'Signed in');
      return demoStaffUser;
    }

    const demoUser = {
      uid: isAdminShortcut ? 'admin-elmghrabi' : 'local-user',
      businessId: isAdminShortcut ? 'demo-elmghrabi' : 'local-user',
      email,
      displayName: isAdminShortcut ? 'المدير العام (admin)' : email.split('@')[0] || 'المغربي',
    };
    saveLocal('demo_session', demoUser);
    setUser(demoUser);
    setAuthMode('demo');
    showToast(lang === 'ar' ? 'تم الدخول بنجاح' : 'Signed in');
    return demoUser;
  };

  const registerBusiness = async (form) => {
    const now = new Date();
    const startDate = now.toISOString().slice(0, 10);
    const activeTrialDays = Math.max(1, Number(trialSettings.trialDays || 30));
    const trialEnd = new Date(now.getTime() + activeTrialDays * 86400000).toISOString().slice(0, 10);
    const isSuperAdminReg = SUPER_ADMIN_EMAILS.includes(String(form.email || '').trim().toLowerCase());
    const newSettings = {
      ...DEFAULT_SETTINGS,
      businessName: form.businessName || DEFAULT_SETTINGS.businessName,
      ownerName: form.ownerName || DEFAULT_SETTINGS.ownerName,
      email: form.email,
      phone: form.phone,
      country: form.country,
      address: String(form.address || '').trim(),
      currency: form.currency || 'EGP',
      ...(isSuperAdminReg ? { isSuperAdmin: true } : {}),
      subscription: isSuperAdminReg
        ? {
            ...SUPER_ADMIN_LIFETIME_SUBSCRIPTION,
            startDate,
          }
        : {
            planId: 'basic',
            planName: trialLabels.planNameAr,
            status: 'trial',
            billingCycle: 'monthly',
            startDate,
            endDate: trialEnd,
            maxBranches: 1,
            maxUsers: 3,
            maxPos: 1,
            enabledModules: ['pos', 'inventory', 'e-invoice'],
          },
      entryType: isSuperAdminReg ? 'super_admin_lifetime' : 'trial_register',
      registeredAt: new Date().toISOString(),
    };

    if (isFirebaseConfigured && auth && db) {
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
      localStorage.removeItem(LOCAL_PREFIX + 'demo_session');
      const existing = await getDoc(doc(db, 'businesses', cred.user.uid));
      if (!existing.exists()) {
        // Brand-new company starts 100% CLEAN & EMPTY — zero fake data!
        await initializeCleanBusinessForUser(cred.user.uid, newSettings);
      }
      if (!isSuperAdminReg) {
        const initRoster = buildTenantRosterPayload({
          businessId: cred.user.uid,
          businessSettings: newSettings,
          staffList: [],
        });
        if (initRoster) await publishTenantWorkspaceRoster(initRoster);
        await logPlatformEvent({
          type: 'trial_register',
          title: `تسجيل حساب تجريبي جديد: ${newSettings.businessName}`,
          detail: `${newSettings.ownerName || ''} • ${newSettings.phone || ''} • ${newSettings.country || 'مصر'}${newSettings.address ? ` — ${newSettings.address}` : ''}`,
          businessName: newSettings.businessName,
          ownerName: newSettings.ownerName,
          phone: newSettings.phone,
          country: newSettings.country || 'مصر',
          address: newSettings.address || '',
          email: newSettings.email,
          tenantId: cred.user.uid,
          targetTab: 'tenants',
        });
      }
      showToast(
        isSuperAdminReg
          ? lang === 'ar'
            ? 'تم تفعيل حساب المدير العام مفتوحاً مدى الحياة بدون خطة!'
            : 'Lifetime Super Admin account activated!'
          : lang === 'ar'
          ? 'تم إنشاء حساب منشأتك المستقل وفارغاً وجاهزاً لبياناتك!'
          : 'Clean isolated business account created!'
      );
      return cred.user;
    }

    const demoUser = {
      uid: 'local-' + Date.now(),
      businessId: 'local-' + Date.now(),
      email: form.email,
      displayName: form.ownerName || form.businessName,
    };
    setProducts([]);
    setContacts([]);
    setInvoices([]);
    setPurchases([]);
    setExpenses([]);
    setChecks([]);
    setInstallments([]);
    setStaffMembers([]);
    setAddonData({});
    setSettings(newSettings);
    saveLocal('settings', newSettings);
    const localTenant = { id: demoUser.uid, ...newSettings };
    setAllTenants((prev) => [localTenant, ...prev.filter((x) => x.id !== localTenant.id)]);
    await logPlatformEvent({
      type: 'trial_register',
      title: `تسجيل حساب تجريبي جديد: ${newSettings.businessName}`,
      detail: `${newSettings.ownerName || ''} • ${newSettings.phone || ''} • ${newSettings.country || 'مصر'}${newSettings.address ? ` — ${newSettings.address}` : ''}`,
      businessName: newSettings.businessName,
      ownerName: newSettings.ownerName,
      phone: newSettings.phone,
      country: newSettings.country || 'مصر',
      address: newSettings.address || '',
      email: newSettings.email,
      tenantId: localTenant.id,
      targetTab: 'tenants',
    });
    saveLocal('demo_session', demoUser);
    setUser(demoUser);
    setAuthMode('demo');
    showToast(lang === 'ar' ? 'تم إنشاء المنشأة بنجاح!' : 'Business created!');
    return demoUser;
  };

  const enterDemoMode = () => {
    const demoUser = {
      uid: 'demo-elmghrabi',
      businessId: 'demo-elmghrabi',
      email: 'admin@elmghrabi.com',
      displayName: 'المغربي (المدير العام)',
    };
    saveLocal('demo_session', demoUser);
    setActiveBusinessId('demo-elmghrabi');
    setSettings(loadLocal('settings', DEFAULT_SETTINGS));
    setProducts(loadLocal('products', SEED_PRODUCTS));
    setContacts(loadLocal('contacts', SEED_CONTACTS));
    setInvoices(loadLocal('invoices', SEED_INVOICES));
    setPurchases(loadLocal('purchases', SEED_PURCHASES));
    setExpenses(loadLocal('expenses', SEED_EXPENSES));
    setChecks(loadLocal('checks', SEED_CHECKS));
    setRoles(loadLocal('roles', SEED_ROLES));
    setStaffMembers(loadLocal('staffMembers', []));
    setInstallments(loadLocal('installments', SEED_INSTALLMENTS));
    setUser(demoUser);
    setAuthMode('demo');
    showToast(lang === 'ar' ? 'أهلاً بك في نظام ELMGHRABI — بصلاحيات المدير العام' : 'Welcome to ELMGHRABI Super Admin Demo');
  };

  const logout = async () => {
    const sess = activeSessionRef.current;
    if (sess?.sid) {
      const nowIso = new Date().toISOString();
      const mins = Math.max(1, Math.round((Date.now() - (sess.startMs || Date.now())) / 60000));
      const closePatch = {
        id: sess.sid,
        logoutAt: nowIso,
        lastSeenAt: nowIso,
        durationMinutes: mins,
        status: 'offline',
      };
      setSubscriberSessions((prev) => prev.map((x) => (x.id === sess.sid ? { ...x, ...closePatch } : x)));
      try {
        sessionStorage.removeItem(sess.storageKey);
        sessionStorage.removeItem(sess.startKey);
      } catch {
        // ignore
      }
      if (authMode === 'firebase' && db) {
        if (sess.tenantId) {
          setDoc(
            doc(db, 'businesses', sess.tenantId),
            {
              lastLogoutAt: nowIso,
              isOnline: false,
              activeSession: closePatch,
              liveSessionsMap: { [sess.sid]: closePatch },
            },
            { merge: true }
          ).catch(() => {});
        }
        await setDoc(doc(db, 'subscriberSessions', sess.sid), closePatch, { merge: true }).catch(() => {});
        if (!isSuperAdmin) {
          await logPlatformEvent({
            type: 'subscriber_logout',
            title: `تسجيل خروج مشترك: ${settings.businessName || user?.displayName || ''}`,
            detail: `مدة الجلسة: ${mins} دقيقة`,
            targetTab: 'activity',
          }).catch(() => {});
        }
      }
      activeSessionRef.current = null;
    }
    localStorage.removeItem(LOCAL_PREFIX + 'demo_session');
    if (authMode === 'firebase' && auth) {
      await signOut(auth);
    }
    setUser(null);
    setActiveBusinessId(null);
    setProducts([]);
    setContacts([]);
    setInvoices([]);
    setPurchases([]);
    setExpenses([]);
    setChecks([]);
    setInstallments([]);
    setStaffMembers([]);
    setAuthMode('none');
    showToast(lang === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Logged out');
  };

  const upsertItem = async (colName, setter, item) => {
    const id = item.id || `${colName.slice(0, 3)}-${Date.now()}`;
    const payload = JSON.parse(JSON.stringify({ ...item, id }));
    const bizId = activeBusinessId || user?.uid;
    if (authMode === 'firebase' && db && bizId) {
      await setDoc(doc(db, 'businesses', bizId, colName, id), payload, { merge: true });
    } else {
      setter((prev) => {
        const exists = prev.some((p) => p.id === id);
        return exists ? prev.map((p) => (p.id === id ? payload : p)) : [payload, ...prev];
      });
    }
    return payload;
  };

  const deleteItem = async (colName, setter, id) => {
    const bizId = activeBusinessId || user?.uid;
    if (authMode === 'firebase' && db && bizId) {
      await deleteDoc(doc(db, 'businesses', bizId, colName, id));
    } else {
      setter((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const updateSettings = async (nextSettings) => {
    const safePatch = { ...(nextSettings || {}) };
    if (!isSuperAdmin) {
      delete safePatch.isSuperAdmin;
      delete safePatch.isSuspended;
      if (!isCompanyAdmin && safePatch.subscription) {
        delete safePatch.subscription;
      }
    }
    const merged = { ...settings, ...safePatch };
    const bizId = activeBusinessId || user?.uid;
    if (authMode === 'firebase' && db && bizId) {
      await setDoc(doc(db, 'businesses', bizId), merged, { merge: true });
    } else {
      setSettings(merged);
    }
    showToast(lang === 'ar' ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved');
  };

  // Create a REAL Firebase Auth employee account strictly isolated to this company's businessId
  // Supports Arabic & English usernames and makes email optional!
  const createStaffAccount = async (payload = {}) => {
    if (!isCompanyAdmin && !hasPermission('user.create')) {
      denyNoPerm('إضافة موظفين');
      throw new Error(lang === 'ar' ? 'غير مسموح: ليس لديك صلاحية إضافة موظفين' : 'Permission denied');
    }
    const {
      username = '',
      name = '',
      firstName = '',
      lastName = '',
      surname = '',
      email = '',
      password = '',
      roleId = 'role-cashier',
      roleName = 'كاشير (Cashier)',
      branch = '',
      commissionPercent = 0,
      maxSalesDiscount = 0,
      accessAllBranches = true,
      allowedBranches = [],
      mobile = '',
      dob = '',
      gender = '',
      maritalStatus = '',
      idProofNumber = '',
      currentAddress = '',
      bankAccountHolder = '',
      bankAccountNumber = '',
      bankName = '',
      enableServicePin = false,
      selectedContactsOnly = false,
      isActive = true,
      allowLogin = true,
    } = payload;

    const activePlanObj = plans.find((p) => p.id === settings.subscription?.planId);
    const rawMaxUsers = settings.subscription?.maxUsers ?? activePlanObj?.maxUsers ?? 3;
    const maxUsers = Number(rawMaxUsers);
    // 0 means unlimited users; otherwise enforce (owner + existing staff) < maxUsers
    if (!isSuperAdmin && maxUsers > 0 && staffMembers.length + 1 >= maxUsers) {
      throw new Error(
        lang === 'ar'
          ? `وصلت للحد الأقصى للمستخدمين في باقتك الحالية (${maxUsers} مستخدمين). قم بترقية الباقة أو اطلب زيادة المستخدمين لإضافة المزيد.`
          : `Reached plan user limit (${maxUsers} users).`
      );
    }

    const cleanUsername = String(username || name || '').trim().replace(/\s+/g, ' ');
    const displayEmail = String(email || '').trim();
    const resolvedAllowedBranches =
      accessAllBranches !== false
        ? []
        : Array.isArray(allowedBranches) && allowedBranches.length > 0
        ? allowedBranches
        : branch
        ? [branch]
        : [];
    const resolvedBranch =
      resolvedAllowedBranches[0] || branch || settings.branchName || 'الفرع الرئيسي';

    // Guard duplicate username within current tenant
    const normNewUser = normalizeLoginIdentifier(cleanUsername);
    if (
      normNewUser &&
      staffMembers.some((s) => normalizeLoginIdentifier(s.username) === normNewUser)
    ) {
      throw new Error(
        lang === 'ar'
          ? `اسم المستخدم "${cleanUsername}" مستخدم بالفعل لموظف آخر. اختر اسماً مختلفاً.`
          : `Username "${cleanUsername}" is already taken.`
      );
    }

    const bizId = activeBusinessId || user?.uid || 'demo-elmghrabi';
    const baseExtraFields = {
      surname: surname || '',
      firstName: firstName || name || '',
      lastName: lastName || '',
      dob: dob || '',
      gender: gender || '',
      maritalStatus: maritalStatus || '',
      idProofNumber: idProofNumber || '',
      currentAddress: currentAddress || '',
      bankAccountHolder: bankAccountHolder || '',
      bankAccountNumber: bankAccountNumber || '',
      bankName: bankName || '',
      enableServicePin: Boolean(enableServicePin),
      selectedContactsOnly: Boolean(selectedContactsOnly),
    };

    if (authMode === 'firebase' && db && bizId) {
      let empUid = `stf-${Date.now()}`;
      let authEmail = '';

      if (allowLogin !== false && secondaryAuth) {
        const finalPassword = password && password.length >= 6 ? password : `Tmp${Date.now().toString().slice(-6)}`;
        authEmail = buildInternalAuthEmail(cleanUsername, displayEmail, Date.now().toString(36));
        try {
          const cred = await createUserWithEmailAndPassword(secondaryAuth, authEmail, finalPassword);
          empUid = cred.user.uid;
        } catch (authErr) {
          if (authErr?.code === 'auth/email-already-in-use' && !isValidEmailAddress(displayEmail)) {
            authEmail = buildInternalAuthEmail('', '', `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`);
            const credRetry = await createUserWithEmailAndPassword(secondaryAuth, authEmail, finalPassword);
            empUid = credRetry.user.uid;
          } else if (authErr?.code === 'auth/email-already-in-use') {
            throw new Error(
              lang === 'ar'
                ? 'هذا البريد الإلكتروني مستخدم في حساب آخر. يمكنك ترك خانة الإيميل فارغة والاكتفاء باسم المستخدم.'
                : 'Email already in use. Leave email blank to sign in by username.'
            );
          } else {
            throw authErr;
          }
        } finally {
          await signOut(secondaryAuth).catch(() => {});
        }
      }

      const staffDoc = {
        id: empUid,
        uid: empUid,
        businessId: bizId,
        username: cleanUsername,
        name: name || cleanUsername,
        email: displayEmail,
        authEmail,
        roleId: roleId || 'role-cashier',
        roleName: roleName || 'كاشير (Cashier)',
        branch: resolvedBranch,
        commissionPercent: Number(commissionPercent || 0),
        maxSalesDiscount: Number(maxSalesDiscount || 0),
        accessAllBranches: accessAllBranches !== false,
        allowedBranches: resolvedAllowedBranches,
        mobile: mobile || '',
        active: isActive !== false,
        allowLogin: allowLogin !== false,
        createdAt: new Date().toISOString(),
        ...baseExtraFields,
      };
      await setDoc(doc(db, 'userDirectory', empUid), staffDoc);
      await setDoc(doc(db, 'businesses', bizId, 'staff', empUid), staffDoc);
      if (allowLogin !== false && authEmail) {
        await syncStaffLoginAliases(staffDoc);
      }
      showToast(lang === 'ar' ? `تم إنشاء حساب الموظف (${staffDoc.name}) بنجاح!` : 'Staff account created!');
      return staffDoc;
    }

    const localId = `stf-${Date.now()}`;
    const localStaff = {
      id: localId,
      uid: localId,
      businessId: bizId,
      username: cleanUsername,
      name: name || cleanUsername,
      email: displayEmail,
      authEmail: buildInternalAuthEmail(cleanUsername, displayEmail, localId),
      roleId: roleId || 'role-cashier',
      roleName: roleName || 'كاشير (Cashier)',
      branch: resolvedBranch,
      commissionPercent: Number(commissionPercent || 0),
      maxSalesDiscount: Number(maxSalesDiscount || 0),
      accessAllBranches: accessAllBranches !== false,
      allowedBranches: resolvedAllowedBranches,
      mobile: mobile || '',
      active: isActive !== false,
      allowLogin: allowLogin !== false,
      createdAt: new Date().toISOString(),
      _localPassword: password || '',
      _localOnly: true,
      ...baseExtraFields,
    };
    const nextList = [localStaff, ...staffMembers];
    setStaffMembers(nextList);
    saveLocal('staffMembers', nextList);
    await syncStaffLoginAliases(localStaff);
    showToast(lang === 'ar' ? `تم إضافة الموظف (${localStaff.name}) بنجاح` : 'Staff member added');
    return localStaff;
  };

  const updateStaffAccount = async (staffId, patch = {}) => {
    if (patch?.newPassword && !isCompanyAdmin && !hasPermission('user.change_password')) {
      denyNoPerm('تغيير كلمات المرور للمستخدمين');
      throw new Error(lang === 'ar' ? 'غير مسموح: ليس لديك صلاحية تغيير كلمات المرور' : 'Permission denied');
    }
    if (!isCompanyAdmin && !hasPermission('user.update') && !hasPermission('branches.update')) {
      denyNoPerm('تعديل بيانات الموظفين');
      throw new Error(lang === 'ar' ? 'غير مسموح: ليس لديك صلاحية تعديل الموظفين' : 'Permission denied');
    }
    const bizId = activeBusinessId || user?.uid || 'demo-elmghrabi';
    const existing = staffMembers.find((s) => s.id === staffId) || {};
    const oldAliasStrings = [existing.username, existing.email, existing.authEmail].filter(Boolean);

    const { newPassword, ...restPatch } = patch;
    const cleanPatchInput = { ...restPatch };
    if (typeof cleanPatchInput.username === 'string') {
      cleanPatchInput.username = cleanPatchInput.username.trim().replace(/\s+/g, ' ');
    }
    if (typeof cleanPatchInput.email === 'string') {
      cleanPatchInput.email = cleanPatchInput.email.trim();
    }

    // Keep branch & allowedBranches synchronized when restricting a staff member to specific branches
    const nextAccessAll =
      cleanPatchInput.accessAllBranches !== undefined
        ? cleanPatchInput.accessAllBranches
        : existing.accessAllBranches !== false;
    const nextAllowedBranches = Array.isArray(cleanPatchInput.allowedBranches)
      ? cleanPatchInput.allowedBranches
      : Array.isArray(existing.allowedBranches)
      ? existing.allowedBranches
      : [];
    const nextBranch =
      nextAccessAll
        ? cleanPatchInput.branch || existing.branch || settings.branchName || 'الفرع الرئيسي'
        : nextAllowedBranches[0] || cleanPatchInput.branch || existing.branch || settings.branchName || 'الفرع الرئيسي';

    let targetId = staffId;
    let mergedDoc = {
      ...existing,
      ...cleanPatchInput,
      id: targetId,
      uid: targetId,
      businessId: existing.businessId || bizId,
      accessAllBranches: nextAccessAll,
      allowedBranches: nextAccessAll ? [] : nextAllowedBranches,
      branch: nextBranch,
      updatedAt: new Date().toISOString(),
    };

    if (newPassword && newPassword.length >= 6) {
      mergedDoc._localPassword = newPassword;
    }

    // In Firebase mode, if login is enabled and staff didn't yet have a real Firebase Auth account, provision one cleanly now!
    if (
      authMode === 'firebase' &&
      db &&
      secondaryAuth &&
      mergedDoc.allowLogin !== false &&
      (!mergedDoc.authEmail || String(targetId).startsWith('stf-'))
    ) {
      const pwd = newPassword && newPassword.length >= 6 ? newPassword : `Tmp${Date.now().toString().slice(-6)}`;
      let authEmail = buildInternalAuthEmail(mergedDoc.username, mergedDoc.email, Date.now().toString(36));
      try {
        const cred = await createUserWithEmailAndPassword(secondaryAuth, authEmail, pwd);
        const newUid = cred.user.uid;
        mergedDoc = {
          ...mergedDoc,
          id: newUid,
          uid: newUid,
          authEmail,
          businessId: bizId,
        };
        if (targetId !== newUid) {
          await deleteDoc(doc(db, 'businesses', bizId, 'staff', targetId)).catch(() => {});
          await deleteDoc(doc(db, 'userDirectory', targetId)).catch(() => {});
          targetId = newUid;
        }
      } catch (err) {
        if (err?.code === 'auth/email-already-in-use' && !isValidEmailAddress(mergedDoc.email)) {
          authEmail = buildInternalAuthEmail('', '', `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`);
          const credRetry = await createUserWithEmailAndPassword(secondaryAuth, authEmail, pwd);
          const newUid = credRetry.user.uid;
          mergedDoc = { ...mergedDoc, id: newUid, uid: newUid, authEmail, businessId: bizId };
          if (targetId !== newUid) {
            await deleteDoc(doc(db, 'businesses', bizId, 'staff', targetId)).catch(() => {});
            await deleteDoc(doc(db, 'userDirectory', targetId)).catch(() => {});
            targetId = newUid;
          }
        }
      } finally {
        await signOut(secondaryAuth).catch(() => {});
      }
    }

    const nextStaffList = staffMembers.some((s) => s.id === staffId)
      ? staffMembers.map((s) => (s.id === staffId ? mergedDoc : s))
      : [mergedDoc, ...staffMembers];
    setStaffMembers(nextStaffList);
    saveLocal('staffMembers', nextStaffList);

    if (authMode === 'firebase' && db && bizId) {
      const cleanFirestoreDoc = JSON.parse(JSON.stringify(mergedDoc));
      delete cleanFirestoreDoc._localPassword;
      delete cleanFirestoreDoc._localOnly;
      await Promise.all([
        setDoc(doc(db, 'businesses', bizId, 'staff', targetId), cleanFirestoreDoc, { merge: true }),
        setDoc(doc(db, 'userDirectory', targetId), cleanFirestoreDoc, { merge: true }),
      ]);
    }

    await syncStaffLoginAliases(mergedDoc, oldAliasStrings);
    showToast(lang === 'ar' ? 'تم تحديث بيانات الموظف بنجاح' : 'Staff updated');
    return mergedDoc;
  };

  const denyNoPerm = (actionAr) => {
    showToast(
      lang === 'ar'
        ? `غير مسموح: ليس لديك صلاحية (${actionAr}) — راجع مدير المنشأة`
        : `Permission denied: ${actionAr}`,
      'error'
    );
  };

  const removeStaffAccount = async (staffId) => {
    if (!hasPermission('user.delete')) return denyNoPerm('حذف المستخدمين');
    const bizId = activeBusinessId || user?.uid;
    const existing = staffMembers.find((s) => s.id === staffId);
    const oldKeys = [existing?.username, existing?.email, existing?.authEmail]
      .map((x) => normalizeLoginIdentifier(x))
      .filter(Boolean);

    if (authMode === 'firebase' && db && bizId) {
      await deleteDoc(doc(db, 'businesses', bizId, 'staff', staffId)).catch(() => {});
      await deleteDoc(doc(db, 'userDirectory', staffId)).catch(() => {});
      for (const k of oldKeys) {
        const scopedDocId = toTenantScopedStaffAliasDocId(bizId, k);
        if (scopedDocId) deleteDoc(doc(db, 'publicCustomerPortals', scopedDocId)).catch(() => {});
        const docId = toStaffAliasDocId(k);
        if (docId) deleteDoc(doc(db, 'publicCustomerPortals', docId)).catch(() => {});
      }
    }
    const nextList = staffMembers.filter((s) => s.id !== staffId);
    setStaffMembers(nextList);
    saveLocal('staffMembers', nextList);
    const prevAliases = loadLocal('staffLoginAliases', []);
    saveLocal(
      'staffLoginAliases',
      prevAliases.filter((a) => a.uid !== staffId && !oldKeys.includes(a.key))
    );
    showToast(lang === 'ar' ? 'تم حذف حساب الموظف' : 'Staff account removed', 'info');
  };

  const syncPublicStoreCatalog = async (nextProductsList) => {
    const bizId = activeBusinessId || user?.uid;
    if (!bizId) return;
    const cfg = (addonDataRef.current?.store_config || [])[0] || {};
    const hidden = new Set(cfg.hiddenIds || []);
    const activeSlug = resolveStoreSlug(cfg, settings, bizId);
    const mappedProducts = (nextProductsList || [])
      .filter((p) => p.active !== false && !p.notForSelling && !hidden.has(p.id))
      .filter((p) => (cfg.showOutOfStock === false ? Number(p.stock || 0) > 0 : true))
      .map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku || '',
        category: p.category || 'عام',
        salePrice: Number(p.salePrice || 0),
        stock: Number(p.stock || 0),
        description: p.description || '',
        image: p.image || p.imageUrl || '',
      }));

    try {
      const storeKey = `elmghrabi_public_store_${bizId}`;
      const slugKey = `elmghrabi_public_store_slug_${activeSlug}`;
      const rawCached = localStorage.getItem(slugKey) || localStorage.getItem(storeKey);
      if (rawCached) {
        const parsed = JSON.parse(rawCached);
        const updatedJson = JSON.stringify({
          ...parsed,
          products: mappedProducts,
          updatedAt: new Date().toISOString(),
        });
        localStorage.setItem(storeKey, updatedJson);
        localStorage.setItem(slugKey, updatedJson);
      }
      if (authMode === 'firebase' && db) {
        const currObj = CURRENCIES.find((c) => c.code === settings.currency) || CURRENCIES[0];
        const publicPatch = {
          storeId: bizId,
          businessId: bizId,
          storeSlug: activeSlug,
          storeName: cfg.storeName || settings.businessName || 'متجر المغربي',
          whatsapp: cfg.whatsappNumber || settings.phone || '01124158545',
          currency: settings.currency || 'EGP',
          currencySymbol: currObj?.symbol || 'ج.م',
          products: mappedProducts,
          updatedAt: new Date().toISOString(),
        };
        await Promise.all([
          setDoc(doc(db, 'publicCustomerPortals', `store_${bizId}`), publicPatch, { merge: true }),
          setDoc(doc(db, 'publicCustomerPortals', `slug_${activeSlug}`), publicPatch, { merge: true }),
        ]);
      }
    } catch {
      // ignore background public store catalog sync error
    }
  };

  const saveProduct = async (product) => {
    const isEdit = Boolean(product.id && products.some((p) => p.id === product.id));
    if (isEdit && !hasPermission('product.update')) {
      denyNoPerm('تعديل الأصناف');
      return null;
    }
    const saved = await upsertItem('products', setProducts, product);
    const nextList = isEdit
      ? products.map((p) => (p.id === saved.id ? saved : p))
      : [saved, ...products];
    syncPublicStoreCatalog(nextList);
    showToast(lang === 'ar' ? 'تم حفظ الصنف بنجاح' : 'Product saved');
    return saved;
  };

  const removeProduct = async (id) => {
    if (!hasPermission('product.delete')) return denyNoPerm('حذف الأصناف');
    await deleteItem('products', setProducts, id);
    const nextList = products.filter((p) => p.id !== id);
    syncPublicStoreCatalog(nextList);
    showToast(lang === 'ar' ? 'تم حذف الصنف' : 'Product deleted', 'info');
  };

  const saveContact = async (contact) => {
    const isEdit = Boolean(contact.id && contacts.some((c) => c.id === contact.id));
    if (isEdit) {
      const perm = contact.type === 'supplier' ? 'supplier.update' : 'customer.update';
      if (!hasPermission(perm)) {
        denyNoPerm(contact.type === 'supplier' ? 'تعديل المورد' : 'تعديل العميل');
        return null;
      }
    }
    const saved = await upsertItem('contacts', setContacts, contact);
    showToast(lang === 'ar' ? 'تم حفظ جهة الاتصال بنجاح' : 'Contact saved');
    return saved;
  };

  const removeContact = async (id) => {
    const target = contacts.find((c) => c.id === id);
    const perm = target?.type === 'supplier' ? 'supplier.delete' : 'customer.delete';
    if (!hasPermission(perm)) return denyNoPerm(target?.type === 'supplier' ? 'حذف المورد' : 'حذف العميل');
    await deleteItem('contacts', setContacts, id);
    showToast(lang === 'ar' ? 'تم حذف جهة الاتصال' : 'Contact deleted', 'info');
  };

  const getCustomerPortalId = useCallback(
    (inv) => {
      const bizId = activeBusinessId || user?.uid || 'elmghrabi';
      const custKey =
        inv?.customerId && inv.customerId !== 'walk-in'
          ? inv.customerId
          : `inv-${inv?.id || inv?.invoiceNumber || '0'}`;
      return `${bizId}__${custKey}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    },
    [activeBusinessId, user?.uid]
  );

  const getCustomerPortalUrl = useCallback(
    (inv) => {
      const portalId = getCustomerPortalId(inv);
      return buildCleanPortalUrl(portalId);
    },
    [getCustomerPortalId]
  );

  const syncPublicCustomerPortal = useCallback(
    async (refInvoice, overrideInvoices = null, overrideInstallments = null) => {
      if (!isFirebaseConfigured || !db || !refInvoice) return;
      try {
        const portalId = getCustomerPortalId(refInvoice);
        const allInvs = overrideInvoices || invoices;
        const allInsts = overrideInstallments || installments;
        const isRegisteredCust = refInvoice.customerId && refInvoice.customerId !== 'walk-in';
        const custInvoices = isRegisteredCust
          ? allInvs.filter((i) => i.customerId === refInvoice.customerId)
          : allInvs.filter((i) => i.id === refInvoice.id);
        const custInstallments = isRegisteredCust
          ? allInsts.filter((p) => p.customerId === refInvoice.customerId)
          : allInsts.filter((p) => p.invoiceNumber === refInvoice.invoiceNumber);

        const totalAmount = custInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
        const totalPaid = custInvoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
        const totalRemaining = Math.max(0, Math.round((totalAmount - totalPaid) * 100) / 100);
        const matchedContact = contacts.find((c) => c.id === refInvoice.customerId);
        const curObj = CURRENCIES.find((c) => c.code === settings.currency) || CURRENCIES[0];

        const snapshot = JSON.parse(
          JSON.stringify({
            portalId,
            businessId: activeBusinessId || user?.uid || '',
            businessName: settings.businessName || 'المغــــــربي كلاود',
            businessPhone: settings.phone || '01124158545',
            businessAddress: settings.address || '',
            currencySymbol: curObj.symbol || 'ج.م',
            customerId: refInvoice.customerId || 'walk-in',
            customerName: matchedContact?.name || refInvoice.customerName || 'عميل نقدي',
            customerPhone: matchedContact?.phone || refInvoice.customerPhone || '',
            totalAmount,
            totalPaid,
            totalRemaining,
            invoices: custInvoices.map((i) => ({
              id: i.id,
              invoiceNumber: i.invoiceNumber,
              date: i.date,
              paymentMethod: i.paymentMethod || 'نقدي',
              status: i.status || 'paid',
              total: Number(i.total || 0),
              paidAmount: Number(i.paidAmount || 0),
              items: (i.items || []).map((l) => ({
                name: l.name,
                qty: Number(l.qty || 1),
                price: Number(l.price || 0),
              })),
            })),
            installments: custInstallments,
            updatedAt: new Date().toISOString(),
          })
        );
        await setDoc(doc(db, 'publicCustomerPortals', portalId), snapshot, { merge: true });
      } catch (err) {
        console.warn('Public customer portal sync skipped:', err);
      }
    },
    [
      activeBusinessId,
      user?.uid,
      invoices,
      installments,
      contacts,
      settings.businessName,
      settings.phone,
      settings.address,
      settings.currency,
      getCustomerPortalId,
    ]
  );

  const createInvoice = async (invoiceData) => {
    const invNum = `ELM-${new Date().getFullYear()}-${String(invoices.length + 1001)}`;
    const nowIso = new Date().toISOString();
    const openShiftsList = (addonDataRef.current?.pos_shifts || []).filter((s) => s.status === 'open');
    const activeShift =
      openShiftsList.find(
        (s) =>
          (user?.uid && s.cashierUid === user.uid) ||
          (user?.displayName && s.cashierName === user.displayName) ||
          (user?.username && s.cashierName === user.username)
      ) || openShiftsList[0];
    const resolvedBranch =
      invoiceData.branch ||
      invoiceData.branchName ||
      activeShift?.branch ||
      (user && !user.isOwner && user.accessAllBranches === false ? user.allowedBranches?.[0] || user.branch : '') ||
      settings.branchName ||
      'الفرع الرئيسي';
    const payload = {
      ...invoiceData,
      id: invoiceData.id || `inv-${Date.now()}`,
      invoiceNumber: invoiceData.invoiceNumber || invNum,
      branch: resolvedBranch,
      cashierUid: invoiceData.cashierUid || user?.uid || '',
      cashierName: invoiceData.cashierName || user?.displayName || user?.username || settings.ownerName || 'الكاشير',
      shiftId: invoiceData.shiftId || activeShift?.id || '',
      shiftNo: invoiceData.shiftNo || activeShift?.shiftNo || '',
      createdAt: invoiceData.createdAt || nowIso,
      date: invoiceData.date || nowIso.slice(0, 10),
    };
    await upsertItem('invoices', setInvoices, payload);

    for (const line of payload.items || []) {
      const prod = products.find((p) => p.id === line.productId);
      if (prod && prod.stock < 999) {
        await upsertItem('products', setProducts, {
          ...prod,
          stock: Math.max(0, Number(prod.stock) - Number(line.qty)),
        });
      }
    }

    syncPublicCustomerPortal(payload, [payload, ...invoices]);
    showToast(lang === 'ar' ? `تم إصدار الفاتورة ${payload.invoiceNumber}` : `Invoice ${payload.invoiceNumber} created`);
    return payload;
  };

  const returnInvoice = async (invoice, opts = {}) => {
    const target = invoices.find((i) => i.id === invoice?.id) || invoice;
    if (!target) return null;
    if (target.status === 'returned') {
      showToast(lang === 'ar' ? 'تم إرجاع وإلغاء هذه الفاتورة مسبقاً' : 'Invoice already returned', 'info');
      return null;
    }

    const nowIso = new Date().toISOString();
    const origTotal = Number(target.total || 0);
    const origPaid = Number(target.paidAmount || 0);
    const origCredit = Math.max(0, origTotal - origPaid);
    const allShiftsList = addonDataRef.current?.pos_shifts || [];
    const origShiftObj = target.shiftId ? allShiftsList.find((s) => s.id === target.shiftId) : null;
    const openShiftsList = allShiftsList.filter((s) => s.status === 'open');
    const returnActiveShift =
      openShiftsList.find(
        (s) =>
          (user?.uid && s.cashierUid === user.uid) ||
          (user?.displayName && s.cashierName === user.displayName) ||
          (user?.username && s.cashierName === user.username)
      ) || null;
    const returnedByUid = user?.uid || '';
    const returnedByName =
      user?.displayName || user?.username || user?.email || settings?.ownerName || 'المدير';
    const returnedInShiftId = returnActiveShift?.id || '';
    const returnedInShiftNo = returnActiveShift?.shiftNo || '';
    const origSellerName = target.cashierName || settings?.ownerName || 'الكاشير';

    // 1. Restore sold item quantities back to inventory
    const qtyToRestore = {};
    for (const line of target.items || []) {
      const matched =
        products.find((p) => p.id === line.productId) ||
        products.find((p) => line.sku && p.sku === line.sku) ||
        products.find((p) => line.name && p.name === line.name);
      if (matched && Number(matched.stock) < 999) {
        qtyToRestore[matched.id] = (qtyToRestore[matched.id] || 0) + Number(line.qty || 1);
      }
    }
    for (const [prodId, addQty] of Object.entries(qtyToRestore)) {
      const prod = products.find((p) => p.id === prodId);
      if (prod) {
        await upsertItem('products', setProducts, {
          ...prod,
          stock: Math.max(0, Number(prod.stock || 0) + addQty),
        });
      }
    }

    // 2. Cancel & delete any installment plans created from this sale
    const linkedPlans = (installments || []).filter(
      (p) => p.invoiceId === target.id || (target.invoiceNumber && p.invoiceNumber === target.invoiceNumber)
    );
    const deletedPlanIds = new Set();
    for (const plan of linkedPlans) {
      await deleteItem('installments', setInstallments, plan.id);
      deletedPlanIds.add(plan.id);
    }
    const nextInstallments = (installments || []).filter((p) => !deletedPlanIds.has(p.id));

    // 3. If tied to an already-closed shift AND returned without a different active shift, update closed shift snapshot
    if (origShiftObj && origShiftObj.status === 'closed' && (!returnActiveShift || returnActiveShift.id === origShiftObj.id)) {
      const isCash = !target.paymentMethod || target.paymentMethod === 'نقدي';
      const isCard = target.paymentMethod && target.paymentMethod !== 'نقدي' && target.paymentMethod !== 'آجل';
      const cashPart = isCash ? origPaid : 0;
      const cardPart = isCard ? origPaid : 0;
      const nextExpected = Math.max(0, Math.round((Number(origShiftObj.expectedCash || 0) - cashPart) * 100) / 100);
      const nextActual = Math.max(0, Math.round((Number(origShiftObj.actualCash ?? origShiftObj.expectedCash ?? 0) - cashPart) * 100) / 100);
      await saveAddonRecord('pos_shifts', {
        ...origShiftObj,
        invoiceCount: Math.max(0, Number(origShiftObj.invoiceCount || 1) - 1),
        cashSales: Math.max(0, Math.round((Number(origShiftObj.cashSales || 0) - cashPart) * 100) / 100),
        cardSales: Math.max(0, Math.round((Number(origShiftObj.cardSales || 0) - cardPart) * 100) / 100),
        creditSales: Math.max(0, Math.round((Number(origShiftObj.creditSales || 0) - origCredit) * 100) / 100),
        totalSales: Math.max(0, Math.round((Number(origShiftObj.totalSales || 0) - origTotal) * 100) / 100),
        expectedCash: nextExpected,
        actualCash: nextActual,
        variance: Math.round((nextActual - nextExpected) * 100) / 100,
      });
    }

    // 4. Cancel invoice financial totals & mark returned with complete audit snapshot
    const updated = {
      ...target,
      status: 'returned',
      shiftNo: target.shiftNo || origShiftObj?.shiftNo || '',
      cashierName: origSellerName,
      returnedAmount: origTotal,
      returnedPaidAmount: origPaid,
      returnedMethod: target.paymentMethod || 'نقدي',
      returnedItems: (target.items || []).map((l) => ({ ...l })),
      returnedAt: nowIso,
      returnedByUid,
      returnedByName,
      returnedInShiftId,
      returnedInShiftNo,
      returnReason: opts.reason || target.returnReason || '',
      subtotal: 0,
      discount: 0,
      vatAmount: 0,
      shipping: 0,
      total: 0,
      paidAmount: 0,
    };
    await upsertItem('invoices', setInvoices, updated);
    const nextList = invoices.map((i) => (i.id === target.id ? updated : i));

    // 5. Record return log entry in sell_returns with complete seller & returner details
    if (!opts.skipReturnLog) {
      await saveAddonRecord('sell_returns', {
        id: `sr-${Date.now()}`,
        returnNo: `SR-${String(Date.now()).slice(-5)}`,
        origInvoiceId: target.id,
        origInvoiceNo: target.invoiceNumber,
        origDate: target.date || '',
        customerName: target.customerName || 'عميل نقدي',
        branch: target.branch || target.branchName || settings.branchName || 'الفرع الرئيسي',
        shiftId: target.shiftId || '',
        shiftNo: target.shiftNo || origShiftObj?.shiftNo || '',
        cashierUid: target.cashierUid || '',
        cashierName: origSellerName,
        returnedByUid,
        returnedByName,
        returnedInShiftId,
        returnedInShiftNo,
        returnedAt: nowIso,
        date: nowIso.slice(0, 10),
        amount: Number(opts.amount ?? origTotal),
        returnedPaidAmount: origPaid,
        paymentMethod: target.paymentMethod || 'نقدي',
        items: (target.items || []).map((l) => ({ name: l.name, qty: Number(l.qty || 1), price: Number(l.price || 0) })),
        reason: opts.reason || '',
      });
    }

    // 5b. Clean up any debt_settlements & automatic installment treasury remittances linked to the returned invoice / deleted plans
    const deadReceipts = new Set();
    linkedPlans.forEach((pl) => {
      (pl.schedule || []).forEach((r) => {
        if (r.receiptNo) deadReceipts.add(r.receiptNo);
      });
    });
    await cleanupRevertedInstallmentLogs(deletedPlanIds, [target.invoiceNumber], deadReceipts);

    // 6. Sync public customer portal & balances back to original
    await syncPublicCustomerPortal(updated, nextList, nextInstallments);
    showToast(
      lang === 'ar'
        ? `تم إرجاع وإلغاء الفاتورة ${target.invoiceNumber} وعودة المخزون والحسابات لأصلها`
        : `Invoice ${target.invoiceNumber} returned & fully reverted`
    );
    return updated;
  };

  const updateInvoiceStatus = async (invoice, paidAmount, status) => {
    if (status === 'returned') {
      return await returnInvoice(invoice);
    }
    const prevPaid = Number(invoice.paidAmount || 0);
    const nextPaid = Number(paidAmount ?? prevPaid);
    const delta = Math.round((nextPaid - prevPaid) * 100) / 100;
    const today = new Date().toISOString().slice(0, 10);
    const collectorUid = user?.uid || '';
    const collectorName = user?.displayName || user?.name || user?.username || settings?.ownerName || 'المدير';
    const existingPayments = Array.isArray(invoice.payments)
      ? invoice.payments
      : prevPaid > 0
      ? [
          {
            id: `pay-init-${invoice.id}`,
            date: invoice.date || today,
            refNo: `PAY-${invoice.invoiceNumber || '01'}`,
            amount: prevPaid,
            method: invoice.downPaymentMethod || (invoice.paymentMethod === 'آجل' || invoice.paymentMethod === 'بالتقسيط' ? 'نقدي' : invoice.paymentMethod || 'نقدي'),
            collectorUid: invoice.cashierUid || collectorUid,
            collectorName: invoice.cashierName || collectorName,
            branch: invoice.branch || invoice.branchName || settings?.branchName || 'الفرع الرئيسي',
          },
        ]
      : [];
    const nextPayments =
      delta > 0.009
        ? [
            ...existingPayments,
            {
              id: `pay-${Date.now()}`,
              date: today,
              refNo: `PAY-${String(Date.now()).slice(-6)}`,
              amount: delta,
              method: 'نقدي',
              collectorUid,
              collectorName,
              branch: invoice.branch || invoice.branchName || settings?.branchName || 'الفرع الرئيسي',
            },
          ]
        : existingPayments;

    const updated = {
      ...invoice,
      paidAmount: nextPaid,
      status,
      paymentMethod: invoice.paymentMethod === 'آجل' && nextPaid > 0 ? 'نقدي' : invoice.paymentMethod,
      payments: nextPayments,
    };
    await upsertItem('invoices', setInvoices, updated);
    const nextList = invoices.map((i) => (i.id === invoice.id ? updated : i));
    syncPublicCustomerPortal(updated, nextList);
    showToast(lang === 'ar' ? 'تم تسجيل سند القبض وتحديث الفاتورة' : 'Invoice payment recorded');
  };

  const updateInvoice = async (updatedInvoice) => {
    if (!hasPermission('sell.update')) {
      denyNoPerm('تعديل الفواتير');
      return null;
    }
    const saved = await upsertItem('invoices', setInvoices, updatedInvoice);
    const nextList = invoices.map((i) => (i.id === saved.id ? saved : i));
    syncPublicCustomerPortal(saved, nextList);
    showToast(lang === 'ar' ? `تم تعديل الفاتورة ${saved.invoiceNumber} بنجاح` : 'Invoice updated');
    return saved;
  };

  const removeInvoice = async (invoice) => {
    if (!hasPermission('sell.delete')) {
      denyNoPerm('حذف الفواتير');
      return false;
    }
    await deleteItem('invoices', setInvoices, invoice.id);
    const nextList = invoices.filter((i) => i.id !== invoice.id);
    syncPublicCustomerPortal(invoice, nextList);
    showToast(lang === 'ar' ? `تم حذف الفاتورة ${invoice.invoiceNumber}` : 'Invoice deleted', 'info');
    return true;
  };

  const createPurchase = async (purchaseData) => {
    const isEdit = Boolean(purchaseData?.id && purchases.some((p) => p.id === purchaseData.id));
    if (!hasPermission(isEdit ? 'purchase.update' : 'purchase.create') && !hasPermission('purchase.create')) {
      denyNoPerm('إضافة مشتريات');
      return null;
    }
    const existingRef = String(purchaseData?.refNumber || purchaseData?.reference || '').trim();
    const ref = existingRef || `PUR-${new Date().getFullYear()}-${String(purchases.length + 201)}`;
    const nowIso = new Date().toISOString();
    const openShiftsList = (addonDataRef.current?.pos_shifts || []).filter((s) => s.status === 'open');
    const activeShift =
      openShiftsList.find(
        (s) =>
          (user?.uid && s.cashierUid === user.uid) ||
          (user?.displayName && s.cashierName === user.displayName) ||
          (user?.username && s.cashierName === user.username)
      ) || openShiftsList[0];
    const resolvedBranch =
      purchaseData.branch ||
      (user && !user.isOwner && user.accessAllBranches === false ? user.allowedBranches?.[0] || user.branch : '') ||
      settings.branchName ||
      'الفرع الرئيسي';
    const itemsList = Array.isArray(purchaseData?.items) ? purchaseData.items : [];
    const totalQty =
      purchaseData?.qty != null
        ? Number(purchaseData.qty || 0)
        : itemsList.reduce((s, it) => s + Number(it.qty || 1), 0);
    const summaryProductName =
      purchaseData?.productName ||
      (itemsList.length === 1
        ? itemsList[0].name
        : itemsList.length > 1
        ? itemsList.map((it) => `${it.name} (×${it.qty || 1})`).join('، ')
        : '');
    const totalNum = Number(purchaseData?.total || 0);
    const resolvedUnitCost =
      purchaseData?.unitCost != null
        ? Number(purchaseData.unitCost || 0)
        : itemsList.length === 1
        ? Number(itemsList[0].cost ?? itemsList[0].costPrice ?? 0)
        : totalQty > 0
        ? Math.round((totalNum / totalQty) * 100) / 100
        : 0;
    const resolvedPaid =
      purchaseData?.paidAmount != null
        ? Number(purchaseData.paidAmount || 0)
        : purchaseData?.status === 'paid'
        ? totalNum
        : 0;
    const payload = {
      ...purchaseData,
      id: purchaseData?.id || `pur-${Date.now()}`,
      reference: ref,
      refNumber: ref,
      productName: summaryProductName,
      qty: totalQty,
      unitCost: resolvedUnitCost,
      branch: resolvedBranch,
      cashierUid: purchaseData.cashierUid || user?.uid || '',
      cashierName: purchaseData.cashierName || user?.displayName || user?.username || settings.ownerName || '',
      shiftId: purchaseData.shiftId || activeShift?.id || '',
      paidAmount: resolvedPaid,
      dueAmount: Math.max(0, totalNum - resolvedPaid),
      createdAt: purchaseData.createdAt || nowIso,
      date: purchaseData.date || nowIso.slice(0, 10),
    };
    const saved = await upsertItem('purchases', setPurchases, payload);

    const statusLower = String(payload.status || '').trim().toLowerCase();
    const shouldReceiveStock =
      !isEdit &&
      !purchaseData?.skipStockUpdate &&
      (statusLower === 'paid' || statusLower === 'received' || payload.status === 'استلم');

    if (shouldReceiveStock) {
      const stockInputs =
        itemsList.length > 0
          ? itemsList
          : payload.productId
          ? [{ productId: payload.productId, qty: payload.qty, cost: payload.unitCost, salePrice: payload.salePrice }]
          : [];
      const aggregated = new Map();
      stockInputs.forEach((it) => {
        if (!it?.productId) return;
        const prev = aggregated.get(it.productId) || { qty: 0, cost: null, salePrice: null };
        const itCost = Number(it.cost ?? it.costPrice ?? it.unitCost ?? 0);
        const itSale = Number(it.salePrice ?? 0);
        aggregated.set(it.productId, {
          qty: prev.qty + Number(it.qty || 0),
          cost: itCost > 0 ? itCost : prev.cost,
          salePrice: itSale > 0 ? itSale : prev.salePrice,
        });
      });

      const updatedProdsById = new Map();
      for (const [prodId, delta] of aggregated.entries()) {
        const prod = products.find((p) => p.id === prodId);
        if (!prod) continue;
        const nextProd = {
          ...prod,
          stock: Number(prod.stock || 0) + delta.qty,
          costPrice: delta.cost != null ? delta.cost : prod.costPrice,
          salePrice: delta.salePrice != null ? delta.salePrice : prod.salePrice,
        };
        const savedProd = await upsertItem('products', setProducts, nextProd);
        updatedProdsById.set(prodId, savedProd);
      }
      if (updatedProdsById.size > 0) {
        syncPublicStoreCatalog(products.map((p) => updatedProdsById.get(p.id) || p));
      }
    }

    showToast(lang === 'ar' ? 'تم تسجيل فاتورة المشتريات وتحديث المخزون' : 'Purchase recorded & stock updated');
    return saved;
  };

  const saveExpense = async (expense) => {
    const isEdit = Boolean(expense.id && expenses.some((ex) => ex.id === expense.id));
    if (isEdit && !hasPermission('expense.update')) {
      denyNoPerm('تعديل المصاريف');
      return null;
    }
    if (
      !isEdit &&
      !hasPermission('expense.create') &&
      !(expense.moduleSource === 'realestate' && hasPermission('realestate.expenses')) &&
      !(expense.moduleSource === 'solar' && hasPermission('solar.expenses'))
    ) {
      denyNoPerm('إضافة مصروف');
      return null;
    }
    const nowIso = new Date().toISOString();
    const openShiftsList = (addonDataRef.current?.pos_shifts || []).filter((s) => s.status === 'open');
    const activeShift =
      openShiftsList.find(
        (s) =>
          (user?.uid && s.cashierUid === user.uid) ||
          (user?.displayName && s.cashierName === user.displayName) ||
          (user?.username && s.cashierName === user.username)
      ) || openShiftsList[0];
    const resolvedBranch =
      expense.branch ||
      (user && !user.isOwner && user.accessAllBranches === false ? user.allowedBranches?.[0] || user.branch : '') ||
      settings.branchName ||
      'الفرع الرئيسي';
    const saved = await upsertItem('expenses', setExpenses, {
      ...expense,
      branch: resolvedBranch,
      cashierUid: expense.cashierUid || user?.uid || '',
      cashierName: expense.cashierName || user?.displayName || user?.username || settings.ownerName || '',
      shiftId: expense.shiftId || activeShift?.id || '',
      createdAt: expense.createdAt || nowIso,
      date: expense.date || nowIso.slice(0, 10),
    });
    showToast(lang === 'ar' ? 'تم تسجيل المصروف بنجاح' : 'Expense recorded');
    return saved;
  };

  const removeExpense = async (id) => {
    if (!hasPermission('expense.delete')) return denyNoPerm('حذف المصاريف');
    await deleteItem('expenses', setExpenses, id);
    showToast(lang === 'ar' ? 'تم حذف المصروف' : 'Expense deleted', 'info');
  };

  const saveCheck = async (check) => {
    const isEdit = Boolean(check.id && checks.some((c) => c.id === check.id));
    if (isEdit && !hasPermission('cheques.update') && !hasPermission('account.edit_tx')) {
      denyNoPerm('تعديل الشيكات');
      return null;
    }
    if (!isEdit && !hasPermission('cheques.create') && !hasPermission('account.enable')) {
      denyNoPerm('إضافة شيك');
      return null;
    }
    const saved = await upsertItem('checks', setChecks, check);
    showToast(lang === 'ar' ? 'تم حفظ الشيك بنجاح' : 'Check saved');
    return saved;
  };

  const removeCheck = async (id) => {
    if (!hasPermission('account.delete_tx') && !hasPermission('cheques.update')) {
      return denyNoPerm('حذف الشيكات');
    }
    await deleteItem('checks', setChecks, id);
    showToast(lang === 'ar' ? 'تم حذف الشيك' : 'Check deleted', 'info');
  };

  const saveRole = async (role) => {
    const isEdit = Boolean(role.id && roles.some((r) => r.id === role.id));
    if (isEdit && !hasPermission('roles.update')) {
      denyNoPerm('تعديل الأدوار والصلاحيات');
      return null;
    }
    if (!isEdit && !hasPermission('roles.create')) {
      denyNoPerm('إضافة صلاحيات');
      return null;
    }
    const saved = await upsertItem('roles', setRoles, role);
    showToast(lang === 'ar' ? 'تم حفظ الدور والصلاحيات بنجاح' : 'Role & permissions saved');
    return saved;
  };

  const removeRole = async (id) => {
    if (!hasPermission('roles.delete')) return denyNoPerm('حذف الأدوار والصلاحيات');
    await deleteItem('roles', setRoles, id);
    showToast(lang === 'ar' ? 'تم حذف الدور الوظيفي' : 'Role deleted', 'info');
  };

  const saveInstallmentPlan = async (plan) => {
    const saved = await upsertItem('installments', setInstallments, plan);
    showToast(lang === 'ar' ? 'تم إنشاء خطة التقسيط وجدولة الأقساط بنجاح!' : 'Installment plan saved!');
    return saved;
  };

  const isCashPaymentLabel = (label) => {
    const s = String(label || '').trim().toLowerCase();
    if (!s) return true;
    if (
      s.includes('بطاقة') ||
      s.includes('تحويل') ||
      s.includes('بنكي') ||
      s.includes('انستا') ||
      s.includes('فودافون') ||
      s.includes('محفظة') ||
      s.includes('أورنج') ||
      s.includes('اتصالات') ||
      s.includes('شيك') ||
      s.includes('آجل') ||
      s.includes('خصم')
    ) {
      return false;
    }
    return s.includes('نقد') || s.includes('cash');
  };

  const maybeSyncInstallmentTreasury = async ({
    treasuryMode = 'collector_due',
    treasuryVaultId = 'vault-main',
    receiptNo = '',
    sourceType = 'installment_collection',
    customerName = '',
    collectorUid = '',
    collectorName = '',
    branch = '',
    date = '',
    cashAmount = 0,
  }) => {
    const remitCash = Math.round(Number(cashAmount || 0) * 100) / 100;
    if (treasuryMode !== 'direct_vault' || remitCash <= 0) return null;
    const planCtx = getPlanAccessContext({
      settings,
      plans,
      isSuperAdmin,
      isCompanyAdmin,
      hasPermission,
    });
    const hasTreasuryPlan = planCtx.isModuleAllowed('treasury');
    const hasTreasuryRole =
      isSuperAdmin ||
      isCompanyAdmin ||
      hasPermission('treasury.settle') ||
      hasPermission('treasury.access') ||
      hasPermission('module.treasury');
    if (!hasTreasuryPlan || !hasTreasuryRole) return null;

    const latestAddon = addonDataRef.current || addonData || {};
    const vaultsList = Array.isArray(latestAddon.treasuries) ? latestAddon.treasuries : [];
    const matchedVault =
      vaultsList.find((v) => v.id === treasuryVaultId) ||
      vaultsList.find((v) => v.id === 'vault-main') ||
      vaultsList[0] || { id: 'vault-main', name: 'الخزينة الرئيسية' };

    const openShift = (latestAddon.pos_shifts || []).find(
      (s) => s.status === 'open' && (!collectorUid || !s.cashierUid || s.cashierUid === collectorUid)
    );

    const rec = {
      id: `tr-inst-${Date.now()}`,
      refNo: `INS-TR-${String(Date.now()).slice(-5)}`,
      type: 'remittance',
      sourceType,
      sourceReceiptNo: receiptNo,
      vaultId: matchedVault.id,
      treasuryName: matchedVault.name || 'الخزينة الرئيسية',
      staffUid: collectorUid || '',
      staffName: collectorName || 'الإدارة',
      branch: branch || settings?.branchName || 'الفرع الرئيسي',
      shiftId: openShift?.id || '',
      shiftNo: openShift?.shiftNo || '',
      amount: remitCash,
      paymentMethod: 'نقدي',
      date: date || new Date().toISOString().slice(0, 10),
      notes: `توريد تلقائي (${sourceType === 'debt_settlement' ? 'سداد الديون' : 'تحصيل قسط'}) — ${customerName} — إيصال ${receiptNo}`,
      recordedBy: collectorName || 'الإدارة',
      createdAt: new Date().toISOString(),
    };
    await saveAddonRecord('treasury_remittances', rec);
    return rec;
  };

  const collectInstallmentRow = async (planId, rowNo, payDetails = {}) => {
    const plan = installments.find((p) => p.id === planId);
    if (!plan) return null;
    const today = payDetails.paidDate || new Date().toISOString().slice(0, 10);
    const receiptNo = payDetails.receiptNo || `INS-REC-${String(Date.now()).slice(-6)}`;
    const collectorUid = user?.uid || '';
    const collectorName = user?.displayName || user?.name || user?.username || settings?.ownerName || 'Admin';
    const currentBranch = payDetails.branch || settings?.branchName || 'الفرع الرئيسي';
    const payMethodUsed = payDetails.paymentMethod || 'نقدا';

    let updatedRowObj = null;
    let appliedAddPay = 0;
    const nextSchedule = (plan.schedule || []).map((r) => {
      if (r.no !== rowNo) return r;
      const totalRow = Number(r.totalAmount ?? r.amount ?? 0);
      const prevPaid = Number(r.paidAmount ?? (r.status === 'paid' ? totalRow : 0));
      const addPay = payDetails.amount != null ? Number(payDetails.amount) : Math.max(0, totalRow - prevPaid);
      const newPaid = Math.min(totalRow, Math.max(0, prevPaid + addPay));
      appliedAddPay = Math.max(0, Math.round((newPaid - prevPaid) * 100) / 100);
      const isFull = newPaid >= totalRow - 0.01;
      updatedRowObj = {
        ...r,
        paidAmount: newPaid,
        status: isFull ? 'paid' : newPaid > 0 ? 'partial' : 'pending',
        paidDate: today,
        paymentMethod: payMethodUsed,
        notes: payDetails.notes ?? r.notes ?? '',
        receiptNo,
        collectedAmountNow: appliedAddPay,
        collectorUid,
        collectorName,
        branch: currentBranch,
      };
      return updatedRowObj;
    });
    const updatedPlan = { ...plan, schedule: nextSchedule };
    await upsertItem('installments', setInstallments, updatedPlan);

    // Sync linked invoice & customer portal balance automatically (and mark installmentCollectedTotal to avoid double counting in Treasury)
    const nextInstallments = installments.map((p) => (p.id === planId ? updatedPlan : p));
    const linkedInv = invoices.find(
      (i) => i.status !== 'returned' && plan.invoiceNumber && i.invoiceNumber === plan.invoiceNumber
    );
    if (linkedInv && appliedAddPay > 0) {
      const planRemAfter = nextSchedule.reduce((s, r) => {
        const tot = Number(r.totalAmount ?? r.amount ?? 0);
        const pd = Number(r.paidAmount ?? (r.status === 'paid' ? tot : 0));
        return s + Math.max(0, tot - pd);
      }, 0);
      const invTotal = Number(linkedInv.total || 0);
      const nextInvPaid = Math.min(invTotal, Math.round((Number(linkedInv.paidAmount || 0) + appliedAddPay) * 100) / 100);
      const nextStatus =
        planRemAfter <= 0.01 || nextInvPaid >= invTotal - 0.01
          ? 'paid'
          : nextInvPaid > 0
            ? 'partial'
            : linkedInv.status || 'partial';
      const updatedInv = {
        ...linkedInv,
        paidAmount: nextInvPaid,
        installmentCollectedTotal: Math.round((Number(linkedInv.installmentCollectedTotal || 0) + appliedAddPay) * 100) / 100,
        status: nextStatus,
        lastPaymentDate: today,
      };
      await upsertItem('invoices', setInvoices, updatedInv);
      const nextInvoices = invoices.map((i) => (i.id === updatedInv.id ? updatedInv : i));
      syncPublicCustomerPortal(updatedInv, nextInvoices, nextInstallments);
    }

    // Optional direct Treasury Vault remittance if plan + permissions allow Treasury
    const cashPortion = isCashPaymentLabel(payMethodUsed) ? appliedAddPay : 0;
    const syncedRemit = await maybeSyncInstallmentTreasury({
      treasuryMode: payDetails.treasuryMode || 'collector_due',
      treasuryVaultId: payDetails.treasuryVaultId || 'vault-main',
      receiptNo,
      sourceType: 'installment_collection',
      customerName: plan.customerName || 'عميل تقسيط',
      collectorUid,
      collectorName,
      branch: currentBranch,
      date: today,
      cashAmount: cashPortion,
    });
    if (updatedRowObj) {
      updatedRowObj.treasurySynced = Boolean(syncedRemit);
      updatedRowObj.treasuryName = syncedRemit?.treasuryName || '';
    }

    showToast(
      lang === 'ar'
        ? syncedRemit
          ? `تم تحصيل القسط رقم ${rowNo} وتوريده إلى ${syncedRemit.treasuryName}!`
          : `تم تحصيل القسط رقم ${rowNo} بنجاح!`
        : `Installment #${rowNo} collected!`
    );
    return updatedRowObj;
  };

  const settleCustomerDebts = async ({
    customerId = '',
    customerName = '',
    customerPhone = '',
    amount = 0,
    paymentMethod = 'نقدا',
    paidDate = '',
    notes = '',
    planFilterId = 'all',
    selectedRowKeys = null,
    paymentSplits = null,
    treasuryMode = 'collector_due',
    treasuryVaultId = 'vault-main',
    receiptNo: customReceiptNo = '',
  } = {}) => {
    const cleanSplits = Array.isArray(paymentSplits)
      ? paymentSplits
          .map((sp) => ({ method: String(sp.method || 'نقدا').trim(), amount: Math.round(Number(sp.amount || 0) * 100) / 100 }))
          .filter((sp) => sp.amount > 0)
      : [];
    const effectivePaymentMethod =
      cleanSplits.length > 1
        ? cleanSplits.map((sp) => `${sp.method} (${sp.amount})`).join(' + ')
        : cleanSplits.length === 1
          ? cleanSplits[0].method
          : paymentMethod;
    const payTotal = Math.round(Number(amount || 0) * 100) / 100;
    if (payTotal <= 0) return null;
    const today = paidDate || new Date().toISOString().slice(0, 10);
    const receiptNo = customReceiptNo || `DEBT-REC-${String(Date.now()).slice(-6)}`;
    const collectorName = user?.displayName || user?.name || user?.username || settings?.ownerName || 'المدير';

    const matchesCustomer = (plan) => {
      if (customerId && plan.customerId && plan.customerId === customerId) return true;
      if (customerName && String(plan.customerName || '').trim() === String(customerName).trim()) return true;
      return false;
    };

    const allCustomerPlans = installments.filter(matchesCustomer);
    const targetPlans =
      planFilterId && planFilterId !== 'all'
        ? allCustomerPlans.filter((p) => p.id === planFilterId)
        : allCustomerPlans;

    const calcPlanRemaining = (pl) =>
      (pl?.schedule || []).reduce((s, r) => {
        const tot = Number(r.totalAmount ?? r.amount ?? 0);
        const pd = Number(r.paidAmount ?? (r.status === 'paid' ? tot : 0));
        return s + Math.max(0, tot - pd);
      }, 0);

    const debtBefore = Math.round(allCustomerPlans.reduce((s, p) => s + calcPlanRemaining(p), 0) * 100) / 100;

    // Flatten open installment rows sorted FIFO (oldest due date first, then row no)
    const allowedSet =
      Array.isArray(selectedRowKeys) && selectedRowKeys.length > 0 ? new Set(selectedRowKeys) : null;
    const openQueue = [];
    targetPlans.forEach((pl) => {
      (pl.schedule || []).forEach((r) => {
        const rowKey = `${pl.id}::${r.no}`;
        if (allowedSet && !allowedSet.has(rowKey)) return;
        const tot = Number(r.totalAmount ?? r.amount ?? 0);
        const pd = Number(r.paidAmount ?? (r.status === 'paid' ? tot : 0));
        const rem = Math.max(0, Math.round((tot - pd) * 100) / 100);
        if (rem > 0.009) {
          openQueue.push({
            planId: pl.id,
            invoiceNumber: pl.invoiceNumber || '—',
            totalInstallments: (pl.schedule || []).length || 1,
            rowNo: r.no,
            dueDate: r.dueDate || '9999-12-31',
            totalRow: tot,
            prevPaid: pd,
            rem,
          });
        }
      });
    });

    openQueue.sort((a, b) => {
      const dc = String(a.dueDate).localeCompare(String(b.dueDate));
      if (dc !== 0) return dc;
      return Number(a.rowNo || 0) - Number(b.rowNo || 0);
    });

    let leftToApply = payTotal;
    const patchMap = {}; // planId -> { [rowNo]: addAmount }
    const allocations = [];
    const paidByInvoice = {};

    for (const slot of openQueue) {
      if (leftToApply <= 0.009) break;
      const take = Math.min(slot.rem, Math.round(leftToApply * 100) / 100);
      if (take <= 0) continue;
      leftToApply = Math.max(0, Math.round((leftToApply - take) * 100) / 100);

      if (!patchMap[slot.planId]) patchMap[slot.planId] = {};
      patchMap[slot.planId][slot.rowNo] = take;
      if (slot.invoiceNumber && slot.invoiceNumber !== '—') {
        paidByInvoice[slot.invoiceNumber] = (paidByInvoice[slot.invoiceNumber] || 0) + take;
      }

      const newPaidOnRow = Math.min(slot.totalRow, Math.round((slot.prevPaid + take) * 100) / 100);
      allocations.push({
        planId: slot.planId,
        invoiceNumber: slot.invoiceNumber,
        installmentNo: slot.rowNo,
        totalInstallments: slot.totalInstallments,
        dueDate: slot.dueDate,
        rowTotal: slot.totalRow,
        paidNow: take,
        paidTotalOnRow: newPaidOnRow,
        remainingOnRowAfter: Math.max(0, Math.round((slot.totalRow - newPaidOnRow) * 100) / 100),
      });
    }

    const actualApplied = Math.round((payTotal - leftToApply) * 100) / 100;
    if (actualApplied <= 0) return null;

    // Persist updated installment plans
    const updatedPlansById = {};
    const nextInstallments = installments.map((pl) => {
      const rowPatches = patchMap[pl.id];
      if (!rowPatches) return pl;
      const nextSchedule = (pl.schedule || []).map((r) => {
        const take = rowPatches[r.no];
        if (!take) return r;
        const tot = Number(r.totalAmount ?? r.amount ?? 0);
        const prevPaid = Number(r.paidAmount ?? (r.status === 'paid' ? tot : 0));
        const newPaid = Math.min(tot, Math.round((prevPaid + take) * 100) / 100);
        const isFull = newPaid >= tot - 0.01;
        return {
          ...r,
          paidAmount: newPaid,
          status: isFull ? 'paid' : 'partial',
          paidDate: today,
          paymentMethod: effectivePaymentMethod,
          notes: notes || r.notes || `سداد مديونية #${receiptNo}`,
          receiptNo,
          collectedAmountNow: take,
          collectorName,
        };
      });
      const updatedPl = { ...pl, schedule: nextSchedule };
      updatedPlansById[pl.id] = updatedPl;
      return updatedPl;
    });

    for (const updPl of Object.values(updatedPlansById)) {
      await upsertItem('installments', setInstallments, updPl);
    }

    // Sync linked invoices so customer balances stay automatically adjusted across the whole app
    let nextInvoices = [...invoices];
    const portalRefs = [];
    for (const [invNum, paidForInv] of Object.entries(paidByInvoice)) {
      const matchedInv = nextInvoices.find((i) => i.status !== 'returned' && i.invoiceNumber === invNum);
      if (!matchedInv) continue;
      const relatedPlansAfter = nextInstallments.filter((p) => p.invoiceNumber === invNum);
      const relatedRemAfter = relatedPlansAfter.reduce((s, p) => s + calcPlanRemaining(p), 0);
      const invTotal = Number(matchedInv.total || 0);
      const nextInvPaid = Math.min(
        invTotal,
        Math.round((Number(matchedInv.paidAmount || 0) + paidForInv) * 100) / 100
      );
      const nextStatus =
        relatedRemAfter <= 0.01 || nextInvPaid >= invTotal - 0.01
          ? 'paid'
          : nextInvPaid > 0
            ? 'partial'
            : matchedInv.status || 'partial';
      const updatedInv = {
        ...matchedInv,
        paidAmount: nextInvPaid,
        installmentCollectedTotal: Math.round((Number(matchedInv.installmentCollectedTotal || 0) + paidForInv) * 100) / 100,
        status: nextStatus,
        lastPaymentDate: today,
      };
      await upsertItem('invoices', setInvoices, updatedInv);
      nextInvoices = nextInvoices.map((i) => (i.id === updatedInv.id ? updatedInv : i));
      portalRefs.push(updatedInv);
    }

    for (const refInv of portalRefs) {
      await syncPublicCustomerPortal(refInv, nextInvoices, nextInstallments);
    }

    const debtAfter = Math.max(
      0,
      Math.round(nextInstallments.filter(matchesCustomer).reduce((s, p) => s + calcPlanRemaining(p), 0) * 100) / 100
    );

    const breakdownList = cleanSplits.length > 0 ? cleanSplits : [{ method: effectivePaymentMethod, amount: actualApplied }];
    const totalPaySum = breakdownList.reduce((s, sp) => s + Number(sp.amount || 0), 0);
    const cashRatio = totalPaySum > 0
      ? breakdownList.filter((sp) => isCashPaymentLabel(sp.method)).reduce((s, sp) => s + Number(sp.amount || 0), 0) / totalPaySum
      : (isCashPaymentLabel(effectivePaymentMethod) ? 1 : 0);
    const cashPortion = Math.round(actualApplied * cashRatio * 100) / 100;
    const collectorUid = user?.uid || '';
    const currentBranch = settings?.branchName || 'الفرع الرئيسي';

    const syncedRemit = await maybeSyncInstallmentTreasury({
      treasuryMode,
      treasuryVaultId,
      receiptNo,
      sourceType: 'debt_settlement',
      customerName: customerName || 'عميل تقسيط',
      collectorUid,
      collectorName,
      branch: currentBranch,
      date: today,
      cashAmount: cashPortion,
    });

    const voucher = {
      id: `debt-pay-${Date.now()}`,
      receiptNo,
      paidDate: today,
      createdAt: new Date().toISOString(),
      customerId: customerId || '',
      customerName: customerName || 'عميل تقسيط',
      customerPhone: customerPhone || '',
      amountPaid: actualApplied,
      cashPortion,
      debtBefore,
      debtAfter,
      paymentMethod: effectivePaymentMethod,
      paymentBreakdown: breakdownList,
      notes,
      collectorUid,
      collectorName,
      printedBy: collectorName,
      branch: currentBranch,
      treasuryMode: syncedRemit ? 'direct_vault' : 'collector_due',
      treasurySynced: Boolean(syncedRemit),
      treasuryRefNo: syncedRemit?.refNo || '',
      treasuryName: syncedRemit?.treasuryName || '',
      allocations,
    };

    await saveAddonRecord('debt_settlements', voucher);
    showToast(
      lang === 'ar'
        ? syncedRemit
          ? `تم سداد ${actualApplied.toFixed(2)} ج.م وضبط حساب العميل وتوريد النقدي إلى ${syncedRemit.treasuryName}`
          : `تم سداد ${actualApplied.toFixed(2)} ج.م وضبط حساب العميل تلقائياً`
        : `Debt payment of ${actualApplied.toFixed(2)} recorded!`
    );
    return voucher;
  };

  const cleanupRevertedInstallmentLogs = async (
    deletedPlanIds = new Set(),
    revertedInvoiceNumbers = [],
    extraReceiptNos = new Set()
  ) => {
    const revInvSet = new Set((revertedInvoiceNumbers || []).filter(Boolean));
    const deadReceipts = new Set(extraReceiptNos || []);
    const scaledReceiptAmounts = {};
    const latest = addonDataRef.current || {};

    const prevVouchers = Array.isArray(latest.debt_settlements) ? latest.debt_settlements : [];
    if (prevVouchers.length > 0) {
      let changedVouchers = false;
      const nextVouchers = [];
      for (const dv of prevVouchers) {
        const allocs = Array.isArray(dv.allocations) ? dv.allocations : [];
        if (allocs.length === 0) {
          nextVouchers.push(dv);
          continue;
        }
        const survivingAllocs = allocs.filter(
          (al) => !deletedPlanIds.has(al.planId) && !(al.invoiceNumber && revInvSet.has(al.invoiceNumber))
        );
        if (survivingAllocs.length === allocs.length) {
          nextVouchers.push(dv);
          continue;
        }
        changedVouchers = true;
        if (survivingAllocs.length === 0) {
          if (dv.receiptNo) deadReceipts.add(dv.receiptNo);
        } else {
          const newPaid = Math.round(survivingAllocs.reduce((s, a) => s + Number(a.paidNow || 0), 0) * 100) / 100;
          const ratio = Number(dv.amountPaid || 0) > 0 ? newPaid / Number(dv.amountPaid) : 0;
          const newCash =
            typeof dv.cashPortion === 'number'
              ? Math.round(dv.cashPortion * ratio * 100) / 100
              : newPaid;
          if (dv.receiptNo) scaledReceiptAmounts[dv.receiptNo] = newCash;
          nextVouchers.push({
            ...dv,
            amountPaid: newPaid,
            cashPortion: newCash,
            allocations: survivingAllocs,
          });
        }
      }
      if (changedVouchers) {
        await updateAddonData('debt_settlements', nextVouchers);
      }
    }

    const prevRemits = Array.isArray(latest.treasury_remittances) ? latest.treasury_remittances : [];
    if (prevRemits.length > 0 && (deadReceipts.size > 0 || Object.keys(scaledReceiptAmounts).length > 0)) {
      let changedRemits = false;
      const nextRemits = [];
      for (const r of prevRemits) {
        const isAutoInst = r.sourceType === 'installment_collection' || r.sourceType === 'debt_settlement';
        if (!isAutoInst || !r.sourceReceiptNo) {
          nextRemits.push(r);
          continue;
        }
        if (deadReceipts.has(r.sourceReceiptNo)) {
          changedRemits = true;
          continue;
        }
        if (Object.prototype.hasOwnProperty.call(scaledReceiptAmounts, r.sourceReceiptNo)) {
          const nextAmt = scaledReceiptAmounts[r.sourceReceiptNo];
          changedRemits = true;
          if (nextAmt > 0) nextRemits.push({ ...r, amount: nextAmt });
          continue;
        }
        nextRemits.push(r);
      }
      if (changedRemits) {
        await updateAddonData('treasury_remittances', nextRemits);
      }
    }
  };

  const removeInstallmentPlan = async (id) => {
    const targetPlan = installments.find((p) => p.id === id);
    await deleteItem('installments', setInstallments, id);
    const nextInstallments = installments.filter((p) => p.id !== id);

    if (targetPlan) {
      const deadReceipts = new Set();
      let planCollectedTotal =
        targetPlan.downPaymentSource === 'installment_setup' ? Math.max(0, Number(targetPlan.downPayment || 0)) : 0;
      (targetPlan.schedule || []).forEach((r) => {
        if (r.receiptNo) deadReceipts.add(r.receiptNo);
        const pd = Number(r.paidAmount ?? (r.status === 'paid' ? r.totalAmount ?? r.amount ?? 0 : 0));
        if (pd > 0) planCollectedTotal += pd;
      });
      planCollectedTotal = Math.round(planCollectedTotal * 100) / 100;

      // Revert installment collection amounts from the linked invoice if still active
      const linkedInv = invoices.find(
        (i) => i.status !== 'returned' && targetPlan.invoiceNumber && i.invoiceNumber === targetPlan.invoiceNumber
      );
      if (linkedInv && planCollectedTotal > 0) {
        const nextInstCollected = Math.max(
          0,
          Math.round((Number(linkedInv.installmentCollectedTotal || 0) - planCollectedTotal) * 100) / 100
        );
        const nextInvPaid = Math.max(
          0,
          Math.round((Number(linkedInv.paidAmount || 0) - planCollectedTotal) * 100) / 100
        );
        const invTotal = Number(linkedInv.total || 0);
        const nextStatus =
          nextInvPaid >= invTotal - 0.01 ? 'paid' : nextInvPaid > 0 ? 'partial' : 'unpaid';
        const updatedInv = {
          ...linkedInv,
          paidAmount: nextInvPaid,
          installmentCollectedTotal: nextInstCollected,
          status: nextStatus,
        };
        await upsertItem('invoices', setInvoices, updatedInv);
        const nextInvoices = invoices.map((i) => (i.id === updatedInv.id ? updatedInv : i));
        syncPublicCustomerPortal(updatedInv, nextInvoices, nextInstallments);
      }

      await cleanupRevertedInstallmentLogs(new Set([id]), [], deadReceipts);
    }

    showToast(lang === 'ar' ? 'تم حذف عقد التقسيط وتحديث الخزينة والحسابات تلقائياً' : 'Installment plan deleted', 'info');
  };

  // Manager-Only Reset/Wipe System for Any Shift or Branch (تصفير أي فرع أو أي شيفت من قبل المدير)
  const sameBranchLabel = (a, b) => {
    const na = String(a || settings?.branchName || 'الفرع الرئيسي').trim();
    const nb = String(b || '').trim();
    if (!nb) return false;
    if (na === nb) return true;
    const baseA = na.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const baseB = nb.replace(/\s*\([^)]*\)\s*$/, '').trim();
    return Boolean(baseA && baseB && baseA === baseB);
  };

  const resetShiftData = async (shiftId, opts = {}) => {
    if (!canResetTools) {
      denyNoPerm('تصفير الشيفتات');
      return { ok: false };
    }
    const allShifts = addonDataRef.current?.pos_shifts || [];
    const targetShift = allShifts.find((s) => s.id === shiftId);
    if (!targetShift) return { ok: false };

    const { deleteShiftRecord = true, restoreStock = true } = opts;
    // Safety cloud snapshot before resetting shift
    try {
      await saveCloudBackupSnapshot(null, `نسخة تلقائية قبل تصفير شيفت ${targetShift.shiftNo}`);
    } catch {
      // non-blocking
    }
    const startIso = targetShift.openedAt || `${targetShift.date}T00:00:00.000Z`;
    const endIso = targetShift.closedAt || new Date().toISOString();

    const belongsToShift = (rec) => {
      if (rec.shiftId) return rec.shiftId === targetShift.id;
      if (rec.createdAt && targetShift.openedAt) {
        if (rec.createdAt < startIso || rec.createdAt > endIso) return false;
      } else {
        const d = String(rec.date || '').slice(0, 10);
        if (d < startIso.slice(0, 10) || d > endIso.slice(0, 10)) return false;
      }
      if (targetShift.cashierUid && rec.cashierUid) return rec.cashierUid === targetShift.cashierUid;
      if (targetShift.cashierName && rec.cashierName) {
        return String(rec.cashierName).trim().toLowerCase() === String(targetShift.cashierName).trim().toLowerCase();
      }
      return false;
    };

    const shiftInvoices = invoices.filter(belongsToShift);
    const shiftInvoiceIds = new Set(shiftInvoices.map((i) => i.id));
    const shiftInvoiceNums = new Set(shiftInvoices.map((i) => i.invoiceNumber).filter(Boolean));
    const shiftPurchases = purchases.filter((p) => p.shiftId === targetShift.id || belongsToShift(p));
    const shiftExpenses = expenses.filter(belongsToShift);
    const shiftInstallments = (installments || []).filter(
      (p) => shiftInvoiceIds.has(p.invoiceId) || (p.invoiceNumber && shiftInvoiceNums.has(p.invoiceNumber))
    );

    // 1. Optional inventory stock restoration for active sold items in this shift
    if (restoreStock) {
      const qtyToRestore = {};
      for (const inv of shiftInvoices) {
        if (inv.status === 'returned' || inv.status === 'quotation') continue;
        for (const line of inv.items || []) {
          const matched =
            products.find((p) => p.id === line.productId) ||
            products.find((p) => line.sku && p.sku === line.sku) ||
            products.find((p) => line.name && p.name === line.name);
          if (matched && Number(matched.stock) < 999) {
            qtyToRestore[matched.id] = (qtyToRestore[matched.id] || 0) + Number(line.qty || 1);
          }
        }
      }
      for (const [prodId, addQty] of Object.entries(qtyToRestore)) {
        const prod = products.find((p) => p.id === prodId);
        if (prod) {
          await upsertItem('products', setProducts, {
            ...prod,
            stock: Math.max(0, Number(prod.stock || 0) + addQty),
          });
        }
      }
    }

    // 2. Delete invoices, purchases, expenses, installments linked to this shift
    for (const inv of shiftInvoices) {
      await deleteItem('invoices', setInvoices, inv.id);
    }
    for (const pur of shiftPurchases) {
      await deleteItem('purchases', setPurchases, pur.id);
    }
    for (const ex of shiftExpenses) {
      await deleteItem('expenses', setExpenses, ex.id);
    }
    for (const pl of shiftInstallments) {
      await deleteItem('installments', setInstallments, pl.id);
    }

    // 3. Clean addonData logs (pos_shifts, sell_returns, quotations)
    const latest = addonDataRef.current || {};
    const nextShifts = deleteShiftRecord
      ? allShifts.filter((s) => s.id !== targetShift.id)
      : allShifts.map((s) =>
          s.id === targetShift.id
            ? {
                ...s,
                openingCash: 0,
                cashSales: 0,
                cardSales: 0,
                creditSales: 0,
                totalSales: 0,
                totalExpenses: 0,
                expectedCash: 0,
                actualCash: s.status === 'closed' ? 0 : '',
                variance: 0,
                invoiceCount: 0,
                notes: '',
                closeNote: '',
              }
            : s
        );
    const nextSellReturns = (latest.sell_returns || []).filter(
      (r) =>
        r.shiftId !== targetShift.id &&
        r.returnedInShiftId !== targetShift.id &&
        !shiftInvoiceIds.has(r.origInvoiceId)
    );
    const nextQuotations = (latest.quotations || []).filter((q) => q.shiftId !== targetShift.id);

    const addonPatch = {
      pos_shifts: nextShifts,
      sell_returns: nextSellReturns,
      quotations: nextQuotations,
    };
    const mergedAddon = { ...latest, ...addonPatch };
    addonDataRef.current = mergedAddon;
    setAddonData(mergedAddon);
    const bizId = activeBusinessId || user?.uid;
    if (authMode === 'firebase' && db && bizId) {
      await setDoc(doc(db, 'businesses', bizId, 'addons_data', 'state'), addonPatch, { merge: true });
    } else {
      saveLocal('addonData', mergedAddon);
    }

    showToast(
      lang === 'ar'
        ? `تم تصفير الشيفت ${targetShift.shiftNo} وحذف (${shiftInvoices.length} فاتورة و${shiftExpenses.length} مصروف) بنجاح`
        : `Shift ${targetShift.shiftNo} reset (${shiftInvoices.length} invoices cleared)`
    );
    return { ok: true, deletedInvoices: shiftInvoices.length, deletedExpenses: shiftExpenses.length };
  };

  const resetBranchData = async (branchName, opts = {}) => {
    if (!canResetTools) {
      denyNoPerm('تصفير الفروع');
      return { ok: false };
    }
    if (!branchName) return { ok: false };
    // Safety cloud snapshot before resetting branch
    try {
      await saveCloudBackupSnapshot(null, `نسخة تلقائية قبل تصفير فرع ${branchName}`);
    } catch {
      // non-blocking
    }

    const {
      wipeInvoices = true,
      wipePurchases = true,
      wipeExpenses = true,
      wipeShifts = true,
      wipeReturnsAndLogs = true,
      wipeInstallments = true,
      stockAction = 'keep', // 'keep' | 'restore' | 'zero'
    } = opts;

    const matchRecBranch = (rec) => {
      const b = rec.branch || rec.branchName || rec.fromBranch || rec.warehouse || settings?.branchName || 'الفرع الرئيسي';
      return sameBranchLabel(b, branchName);
    };

    const branchInvoices = wipeInvoices ? invoices.filter(matchRecBranch) : [];
    const branchPurchases = wipePurchases ? purchases.filter(matchRecBranch) : [];
    const branchExpenses = wipeExpenses ? expenses.filter(matchRecBranch) : [];
    const branchInvIds = new Set(branchInvoices.map((i) => i.id));
    const branchInvNums = new Set(branchInvoices.map((i) => i.invoiceNumber).filter(Boolean));
    const branchInstallments = wipeInstallments
      ? (installments || []).filter(
          (pl) =>
            matchRecBranch(pl) ||
            branchInvIds.has(pl.invoiceId) ||
            (pl.invoiceNumber && branchInvNums.has(pl.invoiceNumber))
        )
      : [];

    // 1. Handle product stock per manager's choice
    if (stockAction === 'restore') {
      const stockDelta = {};
      for (const inv of branchInvoices) {
        if (inv.status === 'returned' || inv.status === 'quotation') continue;
        for (const line of inv.items || []) {
          const matched =
            products.find((p) => p.id === line.productId) ||
            products.find((p) => line.sku && p.sku === line.sku) ||
            products.find((p) => line.name && p.name === line.name);
          if (matched && Number(matched.stock) < 999) {
            stockDelta[matched.id] = (stockDelta[matched.id] || 0) + Number(line.qty || 1);
          }
        }
      }
      for (const pur of branchPurchases) {
        const matched = products.find((p) => p.id === pur.productId);
        if (matched && Number(matched.stock) < 999) {
          stockDelta[matched.id] = (stockDelta[matched.id] || 0) - Number(pur.qty || 0);
        }
      }
      for (const [prodId, delta] of Object.entries(stockDelta)) {
        if (!delta) continue;
        const prod = products.find((p) => p.id === prodId);
        if (prod) {
          await upsertItem('products', setProducts, {
            ...prod,
            stock: Math.max(0, Number(prod.stock || 0) + delta),
          });
        }
      }
    } else if (stockAction === 'zero') {
      for (const prod of products) {
        const pw = prod.warehouse || prod.branch || settings?.branchName || 'الفرع الرئيسي';
        if (sameBranchLabel(pw, branchName) && Number(prod.stock) < 999) {
          await upsertItem('products', setProducts, { ...prod, stock: 0 });
        }
      }
    }

    // 2. Delete matched primary collections
    for (const inv of branchInvoices) {
      await deleteItem('invoices', setInvoices, inv.id);
    }
    for (const pur of branchPurchases) {
      await deleteItem('purchases', setPurchases, pur.id);
    }
    for (const ex of branchExpenses) {
      await deleteItem('expenses', setExpenses, ex.id);
    }
    for (const pl of branchInstallments) {
      await deleteItem('installments', setInstallments, pl.id);
    }

    // 3. Clean branch addonData records
    const latest = addonDataRef.current || {};
    const addonPatch = {};
    if (wipeShifts) {
      addonPatch.pos_shifts = (latest.pos_shifts || []).filter((s) => !matchRecBranch(s));
    }
    if (wipeReturnsAndLogs) {
      const branchAddonKeys = [
        'sell_returns',
        'purchase_returns',
        'quotations',
        'bookings',
        'repair_jobs',
        'stock_transfers',
        'stock_adjustments',
        'store_orders',
        'treasury_remittances',
      ];
      branchAddonKeys.forEach((k) => {
        if (Array.isArray(latest[k])) {
          addonPatch[k] = latest[k].filter((rec) => !matchRecBranch(rec));
        }
      });
    }

    if (Object.keys(addonPatch).length > 0) {
      const mergedAddon = { ...latest, ...addonPatch };
      addonDataRef.current = mergedAddon;
      setAddonData(mergedAddon);
      const bizId = activeBusinessId || user?.uid;
      if (authMode === 'firebase' && db && bizId) {
        await setDoc(doc(db, 'businesses', bizId, 'addons_data', 'state'), addonPatch, { merge: true });
      } else {
        saveLocal('addonData', mergedAddon);
      }
    }

    showToast(
      lang === 'ar'
        ? `تم تصفير فرع "${branchName}" وحذف (${branchInvoices.length} فاتورة، ${branchPurchases.length} شراء، ${branchExpenses.length} مصروف) بنجاح`
        : `Branch "${branchName}" reset successfully`
    );
    return {
      ok: true,
      deletedInvoices: branchInvoices.length,
      deletedPurchases: branchPurchases.length,
      deletedExpenses: branchExpenses.length,
    };
  };

  // Super Admin ONLY: Wipe & Reset ANY subscriber tenant OR current active page
  const COLLECTION_SETTERS = {
    products: setProducts,
    contacts: setContacts,
    invoices: setInvoices,
    purchases: setPurchases,
    expenses: setExpenses,
    checks: setChecks,
    installments: setInstallments,
    staff: setStaffMembers,
  };

  const wipeSubcollectionsForBusiness = async (bizId, colNames = [], preserveSystemRoles = true) => {
    const ops = [];
    let deletedDocs = 0;
    const isCurrentBiz = bizId === (activeBusinessId || user?.uid);
    if (authMode === 'firebase' && db && bizId) {
      for (const cName of colNames) {
        const snap = await getDocs(collection(db, 'businesses', bizId, cName));
        snap.docs.forEach((d) => {
          const data = d.data() || {};
          if (cName === 'roles' && preserveSystemRoles && (data.isSystem || d.id === 'role-admin')) {
            return;
          }
          ops.push({ type: 'delete', ref: d.ref });
          deletedDocs += 1;
        });
      }
      await commitFirestoreBatchOps(ops);
    }
    if (isCurrentBiz) {
      colNames.forEach((cName) => {
        if (cName === 'roles') {
          setRoles((prev) => (preserveSystemRoles ? prev.filter((r) => r.isSystem || r.id === 'role-admin') : []));
        } else if (COLLECTION_SETTERS[cName]) {
          COLLECTION_SETTERS[cName]([]);
          if (authMode !== 'firebase') saveLocal(cName, []);
        }
      });
    }
    return deletedDocs;
  };

  const resetTenantData = async (targetTenantId = null, opts = {}) => {
    if (!isSuperAdmin) {
      denyNoPerm('تصفير بيانات المشتركين');
      return { ok: false };
    }
    const bizId = targetTenantId || activeBusinessId || user?.uid;
    if (!bizId) return { ok: false };

    const { includeStaffAndRoles = false, includeBranches = false } = opts;

    try {
      await saveCloudBackupSnapshot(bizId, 'نسخة تلقائية قبل تصفير بيانات المشترك');
    } catch {
      // non-blocking safety backup
    }

    const colsToWipe = [
      'products',
      'contacts',
      'invoices',
      'purchases',
      'expenses',
      'checks',
      'installments',
      ...(includeStaffAndRoles ? ['staff', 'roles'] : []),
    ];
    const deletedDocs = await wipeSubcollectionsForBusiness(bizId, colsToWipe, true);

    const isCurrentBiz = bizId === (activeBusinessId || user?.uid);
    const addonKeysToReset = [
      ...ALL_OPERATIONAL_ADDON_KEYS,
      ...(includeBranches ? ['branches', 'branch_staff_map', 'printers', 'pos_terminals'] : []),
    ];
    const addonPatch = {};
    addonKeysToReset.forEach((k) => {
      addonPatch[k] = [];
    });

    if (authMode === 'firebase' && db) {
      const addonRef = doc(db, 'businesses', bizId, 'addons_data', 'state');
      const existingSnap = await getDoc(addonRef);
      const existingData = existingSnap.exists() ? existingSnap.data() || {} : {};
      // Also clear any custom industry-module dynamic arrays stored in addons_data/state
      Object.keys(existingData).forEach((k) => {
        if (includeBranches || !['branches', 'printers', 'pos_terminals'].includes(k)) {
          if (Array.isArray(existingData[k])) addonPatch[k] = [];
        }
      });
      await setDoc(addonRef, addonPatch, { merge: true });
      const zeroStats = {
        productsCount: 0,
        invoicesCount: 0,
        purchasesCount: 0,
        expensesCount: 0,
        contactsCount: 0,
        staffCount: includeStaffAndRoles ? 0 : undefined,
        updatedAt: new Date().toISOString(),
      };
      Object.keys(zeroStats).forEach((k) => zeroStats[k] === undefined && delete zeroStats[k]);
      await setDoc(doc(db, 'businesses', bizId), { usageStats: zeroStats }, { merge: true });
      setAllTenants((prev) =>
        prev.map((ten) => (ten.id === bizId ? { ...ten, usageStats: { ...(ten.usageStats || {}), ...zeroStats } } : ten))
      );
    }

    if (isCurrentBiz) {
      const mergedAddon = { ...(addonDataRef.current || {}), ...addonPatch };
      addonDataRef.current = mergedAddon;
      setAddonData(mergedAddon);
      if (authMode !== 'firebase') saveLocal('addonData', mergedAddon);
    }

    showToast(
      lang === 'ar'
        ? `تم تصفير بيانات المشترك بنجاح (${deletedDocs} سجل رئيسي + تصفير جميع الحركات)`
        : `Subscriber data reset (${deletedDocs} records cleared)`
    );
    return { ok: true, deletedDocs };
  };

  const verifyResetPassword = async (passwordInput) => {
    const pwd = String(passwordInput || '');
    if (!pwd.trim()) {
      return {
        ok: false,
        error: lang === 'ar' ? 'يرجى إدخال كلمة مرور المدير للتأكيد' : 'Please enter Manager password to confirm',
      };
    }
    if (authMode === 'firebase' && auth?.currentUser?.email) {
      try {
        const cred = EmailAuthProvider.credential(auth.currentUser.email, pwd);
        await reauthenticateWithCredential(auth.currentUser, cred);
        return { ok: true };
      } catch (err) {
        const code = String(err?.code || '');
        if (code.includes('too-many-requests')) {
          return {
            ok: false,
            error:
              lang === 'ar'
                ? 'تم إيقاف التحقق مؤقتاً لكثرة المحاولات الخاطئة، انتظر قليلاً ثم حاول مجدداً'
                : 'Too many failed attempts. Please wait and try again.',
          };
        }
        return {
          ok: false,
          error: lang === 'ar' ? 'كلمة مرور المدير غير صحيحة — تم إلغاء التصفير حفاظاً على البيانات' : 'Incorrect Manager password',
        };
      }
    }
    const emailLow = String(user?.email || '').trim().toLowerCase();
    if (emailLow === 'admin@elmghrabi.com' && pwd === '123450') {
      return { ok: true };
    }
    if (user?.password && pwd === String(user.password)) {
      return { ok: true };
    }
    const localAccs = loadLocal('demo_accounts', []);
    const matched = Array.isArray(localAccs)
      ? localAccs.find((a) => String(a?.email || '').toLowerCase() === emailLow && a?.password === pwd)
      : null;
    if (matched) return { ok: true };
    return {
      ok: false,
      error: lang === 'ar' ? 'كلمة مرور المدير غير صحيحة — تم إلغاء التصفير حفاظاً على البيانات' : 'Incorrect Manager password',
    };
  };

  const changeOwnPassword = async (currentPassword, newPassword) => {
    const curr = String(currentPassword || '');
    const next = String(newPassword || '');
    if (!curr.trim()) {
      return {
        ok: false,
        error: lang === 'ar' ? 'يرجى إدخال كلمة المرور الحالية أولاً' : 'Current password is required',
      };
    }
    if (next.length < 6) {
      return {
        ok: false,
        error: lang === 'ar' ? 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters',
      };
    }
    if (authMode === 'firebase' && auth?.currentUser?.email) {
      try {
        const cred = EmailAuthProvider.credential(auth.currentUser.email, curr);
        await reauthenticateWithCredential(auth.currentUser, cred);
        await updatePassword(auth.currentUser, next);
        showToast(lang === 'ar' ? 'تم تغيير كلمة المرور بنجاح' : 'Password updated successfully');
        return { ok: true };
      } catch (err) {
        const code = String(err?.code || '');
        const errorMsg =
          code.includes('wrong-password') || code.includes('invalid-credential')
            ? lang === 'ar'
              ? 'كلمة المرور الحالية غير صحيحة'
              : 'Current password is incorrect'
            : code.includes('weak-password')
            ? lang === 'ar'
              ? 'كلمة المرور الجديدة ضعيفة جداً (6 أحرف على الأقل)'
              : 'New password is too weak'
            : code.includes('too-many-requests')
            ? lang === 'ar'
              ? 'محاولات كثيرة خاطئة — يرجى الانتظار قليلاً ثم المحاولة'
              : 'Too many attempts. Please wait and try again.'
            : code.includes('requires-recent-login')
            ? lang === 'ar'
              ? 'يرجى إعادة تسجيل الدخول ثم المحاولة مرة أخرى'
              : 'Please sign in again and retry'
            : lang === 'ar'
            ? 'تعذر تحديث كلمة المرور، يرجى التحقق والمحاولة مرة أخرى'
            : 'Could not update password';
        return { ok: false, error: errorMsg };
      }
    }

    // Demo / local staff fallback
    const localAliases = loadLocal('staffLoginAliases', []) || [];
    const localStaff = loadLocal('staffMembers', []) || [];
    const myId = user?.uid;
    const matched =
      localStaff.find((s) => s.uid === myId || s.id === myId) ||
      localAliases.find((a) => a.uid === myId);
    if (matched) {
      const savedPass = matched.localPassword || matched._localPassword;
      if (savedPass && savedPass !== curr) {
        return {
          ok: false,
          error: lang === 'ar' ? 'كلمة المرور الحالية غير صحيحة' : 'Current password is incorrect',
        };
      }
      saveLocal(
        'staffLoginAliases',
        localAliases.map((a) => (a.uid === myId ? { ...a, localPassword: next } : a))
      );
      saveLocal(
        'staffMembers',
        localStaff.map((s) => (s.uid === myId || s.id === myId ? { ...s, localPassword: next } : s))
      );
      showToast(lang === 'ar' ? 'تم تحديث كلمة المرور المحلية بنجاح' : 'Local password updated');
      return { ok: true };
    }
    return {
      ok: false,
      error: lang === 'ar' ? 'تعذر تغيير كلمة المرور في الوضع التجريبي المحلي' : 'Cannot change password in local demo mode',
    };
  };

  const resetCurrentPageData = async (tabId) => {
    if (!isSuperAdmin) {
      denyNoPerm('تصفير بيانات الصفحة');
      return { ok: false };
    }
    const bizId = activeBusinessId || user?.uid;
    if (!bizId) return { ok: false };

    const scope = getPageResetScope(tabId);
    if (scope.isFullAccountScope) {
      return resetTenantData(bizId, { includeStaffAndRoles: false, includeBranches: false });
    }

    try {
      await saveCloudBackupSnapshot(bizId, `نسخة تلقائية قبل تصفير صفحة (${scope.labelAr})`);
    } catch {
      // non-blocking safety backup
    }

    const deletedDocs = await wipeSubcollectionsForBusiness(bizId, scope.collections || [], true);

    const latest =
      authMode === 'firebase' && db
        ? (await getDoc(doc(db, 'businesses', bizId, 'addons_data', 'state'))).data() || {}
        : addonDataRef.current || {};

    const addonPatch = {};
    (scope.addonKeys || []).forEach((k) => {
      addonPatch[k] = [];
    });
    if (scope.addonPrefix) {
      Object.keys(latest).forEach((k) => {
        if (k.startsWith(scope.addonPrefix) && Array.isArray(latest[k])) {
          addonPatch[k] = [];
        }
      });
    }

    if (Object.keys(addonPatch).length > 0) {
      const mergedAddon = { ...latest, ...addonPatch };
      addonDataRef.current = mergedAddon;
      setAddonData(mergedAddon);
      if (authMode === 'firebase' && db) {
        await setDoc(doc(db, 'businesses', bizId, 'addons_data', 'state'), addonPatch, { merge: true });
      } else {
        saveLocal('addonData', mergedAddon);
      }
    }

    showToast(
      lang === 'ar'
        ? `تم تصفير "${scope.labelAr}" بنجاح (${deletedDocs} سجل + تنظيف الجداول المرتبطة)`
        : `Cleared "${scope.labelEn}" (${deletedDocs} records)`
    );
    return { ok: true, deletedDocs, scope };
  };

  const updateAddonData = async (moduleKey, nextValue) => {
    const cleanVal = JSON.parse(JSON.stringify(nextValue));
    const merged = { ...(addonDataRef.current || {}), [moduleKey]: cleanVal };
    addonDataRef.current = merged;
    setAddonData(merged);
    const bizId = activeBusinessId || user?.uid;
    if (authMode === 'firebase' && db && bizId) {
      await setDoc(doc(db, 'businesses', bizId, 'addons_data', 'state'), { [moduleKey]: cleanVal }, { merge: true });
    } else {
      saveLocal('addonData', merged);
    }
  };

  const saveAddonRecord = async (moduleKey, record) => {
    const id = record.id || `${moduleKey}-${Date.now()}`;
    const cleanRec = JSON.parse(JSON.stringify({ ...record, id }));
    const latest = addonDataRef.current || {};
    const currArr = Array.isArray(latest[moduleKey]) ? latest[moduleKey] : [];
    const exists = currArr.some((item) => item.id === id);
    const nextArr = exists
      ? currArr.map((item) => (item.id === id ? cleanRec : item))
      : [cleanRec, ...currArr];
    const merged = { ...latest, [moduleKey]: nextArr };
    addonDataRef.current = merged;
    setAddonData(merged);
    const bizId = activeBusinessId || user?.uid;
    if (authMode === 'firebase' && db && bizId) {
      await setDoc(doc(db, 'businesses', bizId, 'addons_data', 'state'), { [moduleKey]: nextArr }, { merge: true });
    } else {
      saveLocal('addonData', merged);
    }
    return cleanRec;
  };

  const removeAddonRecord = async (moduleKey, recordId) => {
    const isRePerm =
      String(moduleKey || '').startsWith('realestate_') &&
      (hasPermission('realestate.units_manage') ||
        hasPermission('realestate.sales_manage') ||
        hasPermission('realestate.leases_manage') ||
        hasPermission('realestate.commissions'));
    const isSolarPerm =
      String(moduleKey || '').startsWith('solar_') &&
      (hasPermission('solar.sites_manage') ||
        hasPermission('solar.projects_manage') ||
        hasPermission('solar.maintenance') ||
        hasPermission('solar.expenses'));
    if (!isCompanyAdmin && !isRePerm && !isSolarPerm && !hasPermission('sell.delete') && !hasPermission('user.delete')) {
      return denyNoPerm('الحذف');
    }
    const latest = addonDataRef.current || {};
    const currArr = Array.isArray(latest[moduleKey]) ? latest[moduleKey] : [];
    const nextArr = currArr.filter((item) => item.id !== recordId);
    const merged = { ...latest, [moduleKey]: nextArr };
    addonDataRef.current = merged;
    setAddonData(merged);
    const bizId = activeBusinessId || user?.uid;
    if (authMode === 'firebase' && db && bizId) {
      await setDoc(doc(db, 'businesses', bizId, 'addons_data', 'state'), { [moduleKey]: nextArr }, { merge: true });
    } else {
      saveLocal('addonData', merged);
    }
  };

  // Marketplace & Subscription actions
  const toggleModule = async (moduleId) => {
    const current = settings.subscription?.enabledModules || [];
    const next = current.includes(moduleId)
      ? current.filter((m) => m !== moduleId)
      : [...current, moduleId];
    await updateSettings({
      subscription: { ...(settings.subscription || DEFAULT_SETTINGS.subscription), enabledModules: next },
    });
  };

  const startModuleTrial = async (mod, overrideDays) => {
    const trialDays = Math.max(1, Number(overrideDays ?? trialSettings.moduleTrialDays ?? 7));
    if (!mod?.id) return null;
    const sub = settings.subscription || DEFAULT_SETTINGS.subscription;
    const existingTrial = sub.moduleTrials?.[mod.id];
    if (existingTrial && new Date(existingTrial.expiresAt).getTime() > Date.now()) {
      const currentEnabled = sub.enabledModules || [];
      if (!currentEnabled.includes(mod.id)) {
        await updateSettings({
          subscription: { ...sub, enabledModules: [...currentEnabled, mod.id] },
        });
      }
      showToast(lang === 'ar' ? `التجربة المجانية لموديول "${mod.nameAr}" مفعّلة بالفعل!` : `Free trial for "${mod.nameAr}" is already active!`);
      return existingTrial;
    }

    const now = new Date();
    const exp = new Date(now.getTime() + trialDays * 86400000);
    const trialEntry = {
      moduleId: mod.id,
      moduleName: mod.nameAr,
      startedAt: now.toISOString(),
      expiresAt: exp.toISOString(),
      endDate: exp.toISOString().slice(0, 10),
      days: trialDays,
    };

    const nextEnabled = Array.from(new Set([...(sub.enabledModules || []), mod.id]));
    const nextTrials = { ...(sub.moduleTrials || {}), [mod.id]: trialEntry };
    const nextInvoice = {
      id: `APP-TRIAL-${Date.now()}`,
      type: 'trial',
      date: now.toISOString().slice(0, 10),
      items: [{ id: mod.id, nameAr: mod.nameAr, priceUsd: 0 }],
      totalUsd: 0,
      status: 'active',
      notes: `تجربة مجانية لمدة ${trialDays} أيام — ${mod.nameAr}`,
    };
    const nextInvoices = [nextInvoice, ...(sub.moduleInvoices || [])];

    await updateSettings({
      subscription: {
        ...sub,
        enabledModules: nextEnabled,
        moduleTrials: nextTrials,
        moduleInvoices: nextInvoices,
      },
    });
    await logPlatformEvent({
      type: 'module_trial',
      title: `تجربة مجانية لموديول: ${mod.nameAr}`,
      detail: `${settings.businessName || ''} • المدة: ${trialDays} أيام`,
      targetTab: 'tenants',
    });
    showToast(
      lang === 'ar'
        ? `تم تفعيل التجربة المجانية (${trialDays} أيام) لموديول "${mod.nameAr}" وإضافته للقائمة الجانبية!`
        : `${trialDays}-day free trial started for "${mod.nameAr}"!`
    );
    return trialEntry;
  };

  const checkoutMarketplaceCart = async (cartModules = [], paymentDetails = {}) => {
    if (!cartModules.length) return null;
    const sub = settings.subscription || DEFAULT_SETTINGS.subscription;
    const totalUsd = cartModules.reduce((s, m) => s + Number(m.priceUsd || 0), 0);
    const inv = {
      id: `APP-INV-${Date.now()}`,
      type: 'purchase',
      date: new Date().toISOString().slice(0, 10),
      items: cartModules.map((m) => ({ id: m.id, nameAr: m.nameAr, priceUsd: m.priceUsd })),
      totalUsd,
      status: 'pending',
      paymentMethod: paymentDetails.paymentMethod || 'تحويل محلي (01124158545)',
      receiptName: paymentDetails.receiptName || '',
      notes: paymentDetails.note || '',
    };

    await updateSettings({
      subscription: {
        ...sub,
        moduleInvoices: [inv, ...(sub.moduleInvoices || [])],
      },
    });

    // Forward activation request to Super Admin / Upgrade Requests stream
    const virtualPlan = {
      id: `addons-${cartModules.map((m) => m.id).join('+')}`,
      nameAr: `إضافات السوق (${cartModules.map((m) => m.nameAr).join('، ')})`,
      monthlyUsd: totalUsd,
      annualUsd: totalUsd * 12,
    };
    await requestSubscriptionUpgrade(virtualPlan, 'monthly', {
      finalUsd: totalUsd,
      country: paymentDetails.country || 'مصر',
      paymentMethod: paymentDetails.paymentMethod || 'فودافون كاش / محفظة (01124158545)',
      receiptName: paymentDetails.receiptName || 'فاتورة سوق الإضافات',
      receiptDataUrl: paymentDetails.receiptDataUrl || '',
      note: `[سوق الإضافات] ${cartModules.map((m) => m.nameAr).join(' + ')}${paymentDetails.note ? ' — ' + paymentDetails.note : ''}`,
    });
    return inv;
  };

  const requestSubscriptionUpgrade = async (plan, billingCycle = 'monthly', paymentDetails = '') => {
    const isObj = paymentDetails && typeof paymentDetails === 'object';
    const baseUsd = billingCycle === 'annual' ? plan.annualUsd : plan.monthlyUsd;
    const activeSub = settings.subscription || {};
    const activePlan = plans.find((p) => p.id === activeSub.planId);
    const resolvedTenantId = activeBusinessId || user?.uid || 'tenant-1';
    const req = {
      id: `req-${Date.now()}`,
      tenantId: resolvedTenantId,
      requesterUid: user?.uid || resolvedTenantId,
      businessName: settings.businessName,
      email: user?.email || settings.email,
      phone: settings.phone || '',
      currentPlanId: activeSub.planId || 'basic',
      currentPlanName: activePlan?.nameAr || activeSub.planName || 'الأساسية',
      requestedPlanId: plan.id,
      requestedPlanName: plan.nameAr,
      billingCycle,
      amountUsd: isObj && paymentDetails.finalUsd != null ? paymentDetails.finalUsd : baseUsd,
      couponCode: isObj ? paymentDetails.couponCode || '' : '',
      country: isObj ? paymentDetails.country || 'مصر' : 'مصر',
      paymentMethod: isObj ? paymentDetails.paymentMethod || 'محفظة إلكترونية (01124158545)' : 'تحويل محلي',
      accountNumber: '01124158545',
      receiptName: isObj ? paymentDetails.receiptName || '' : '',
      receiptDataUrl: isObj ? paymentDetails.receiptDataUrl || '' : '',
      paymentNote: isObj ? paymentDetails.note || '' : paymentDetails || 'طلب ترقية من داخل النظام',
      date: new Date().toISOString().slice(0, 10),
      requestedAt: new Date().toISOString(),
      status: 'pending',
    };
    if (authMode === 'firebase' && db) {
      await setDoc(doc(db, 'subscriptionRequests', req.id), JSON.parse(JSON.stringify(req)));
    } else {
      setSubscriptionRequests((prev) => [req, ...prev]);
    }
    await logPlatformEvent({
      type: 'subscription_request',
      title: `طلب اشتراك / ترقية: ${req.requestedPlanName}`,
      detail: `${req.businessName} • ${billingCycle === 'annual' ? 'سنوي' : 'شهري'} ($${req.amountUsd}) • ${req.paymentMethod}`,
      businessName: req.businessName,
      phone: req.phone,
      email: req.email,
      tenantId: req.tenantId,
      targetTab: 'requests',
    });
    showToast(lang === 'ar' ? 'تم استلام إشعار الدفع وإرساله للمدير العام للتفعيل!' : 'Payment receipt submitted to Super Admin!');
    return req;
  };

  // Super Admin actions
  const adminUpdateTenantProfile = async (tenantId, profilePatch = {}) => {
    if (!isSuperAdmin) {
      denyNoPerm('تعديل بيانات المشتركين');
      return { ok: false };
    }
    const target = allTenants.find((x) => x.id === tenantId);
    if (!target) return { ok: false };

    const nextBusinessName = String(profilePatch.businessName ?? target.businessName ?? '').trim();
    const nextOwnerName = String(profilePatch.ownerName ?? target.ownerName ?? '').trim();
    const nextPhone = String(profilePatch.phone ?? target.phone ?? '').trim();
    const nextAddress = String(profilePatch.address ?? target.address ?? '').trim();
    const nextCountry = String(profilePatch.country ?? target.country ?? '').trim();
    const prevEmail = String(target.email || '').trim().toLowerCase();
    const nextEmailRaw = String(profilePatch.email ?? target.email ?? '').trim().toLowerCase();
    const emailChanged = Boolean(nextEmailRaw && nextEmailRaw !== prevEmail);
    const preservedAuthEmail = target.authEmail || prevEmail || nextEmailRaw;

    const cleanPatch = {
      businessName: nextBusinessName || target.businessName || '',
      ownerName: nextOwnerName,
      phone: nextPhone,
      address: nextAddress,
      ...(nextCountry ? { country: nextCountry } : {}),
      ...(nextEmailRaw ? { email: nextEmailRaw } : {}),
      ...(preservedAuthEmail ? { authEmail: preservedAuthEmail } : {}),
      updatedAt: new Date().toISOString(),
    };

    setAllTenants((prev) =>
      prev.map((item) => (item.id === tenantId ? { ...item, ...cleanPatch } : item))
    );
    if (tenantId === activeBusinessId || tenantId === user?.uid || tenantId === 'tenant-1') {
      setSettings((prev) => ({ ...prev, ...cleanPatch }));
    }
    if (impersonatedTenant?.id === tenantId) {
      setImpersonatedTenant((prev) => (prev ? { ...prev, ...cleanPatch } : prev));
    }

    if (authMode === 'firebase' && db) {
      await setDoc(doc(db, 'businesses', tenantId), cleanPatch, { merge: true });
      // Allow login with updated email alias while preserving Firebase Auth credential
      if (emailChanged && isValidEmailAddress(nextEmailRaw)) {
        const aliasDocId = toStaffAliasDocId(nextEmailRaw);
        if (aliasDocId && preservedAuthEmail) {
          await setDoc(
            doc(db, 'publicCustomerPortals', aliasDocId),
            {
              key: aliasDocId,
              tenantId,
              businessId: tenantId,
              email: nextEmailRaw,
              authEmail: preservedAuthEmail,
              displayName: nextOwnerName || nextBusinessName,
              allowLogin: true,
              active: true,
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          ).catch(() => {});
        }
      }
      // Keep related subscription requests synchronized
      const matchedReqs = subscriptionRequests.filter(
        (r) => r.tenantId === tenantId || (prevEmail && r.email && r.email.toLowerCase() === prevEmail)
      );
      for (const r of matchedReqs) {
        setDoc(
          doc(db, 'subscriptionRequests', r.id),
          {
            businessName: cleanPatch.businessName,
            phone: cleanPatch.phone,
            email: cleanPatch.email || r.email,
          },
          { merge: true }
        ).catch(() => {});
      }
    }

    showToast(
      lang === 'ar'
        ? `تم تحديث بيانات حساب "${cleanPatch.businessName}" بنجاح`
        : `Updated profile for "${cleanPatch.businessName}"`
    );
    return { ok: true, updated: cleanPatch };
  };

  const adminUpdateTenantSubscription = async (tenantId, subPatch) => {
    if (!isSuperAdmin) return;
    const target = allTenants.find((x) => x.id === tenantId);
    const wasTrial = target?.subscription?.status === 'trial';
    const nextSub = { ...DEFAULT_SETTINGS.subscription, billingCycle: 'monthly', ...(target?.subscription || {}), ...subPatch };
    setAllTenants((prev) =>
      prev.map((item) => (item.id === tenantId ? { ...item, subscription: nextSub } : item))
    );
    if (tenantId === activeBusinessId || tenantId === user?.uid || tenantId === 'tenant-1') {
      setSettings((prev) => ({ ...prev, subscription: nextSub }));
    }
    if (authMode === 'firebase' && db) {
      await setDoc(
        doc(db, 'businesses', tenantId),
        { subscription: JSON.parse(JSON.stringify(nextSub)) },
        { merge: true }
      );
      // Keep approved upgrade requests synced with any plan/cycle change made in Tenants & Subscriptions
      if (subPatch.planId || subPatch.billingCycle || subPatch.planName) {
        const matchedApproved = subscriptionRequests.filter(
          (r) =>
            r.status === 'approved' &&
            (r.tenantId === tenantId ||
              (target?.email && r.email && r.email.toLowerCase() === target.email.toLowerCase()))
        );
        for (const r of matchedApproved) {
          setDoc(
            doc(db, 'subscriptionRequests', r.id),
            {
              approvedPlanId: nextSub.planId,
              approvedPlanName: nextSub.planName,
              billingCycle: nextSub.billingCycle || r.billingCycle || 'monthly',
            },
            { merge: true }
          ).catch(() => {});
        }
      }
      // If a trial account is activated directly from Tab 1, ensure an 'approved' entry exists in subscriptionRequests
      if (subPatch.status === 'active' && target && (wasTrial || target?.subscription?.status !== 'active')) {
        const existingPending = subscriptionRequests.find(
          (r) =>
            r.status === 'pending' &&
            (r.tenantId === tenantId ||
              (target.email && r.email && r.email.toLowerCase() === target.email.toLowerCase()))
        );
        const existingApproved = subscriptionRequests.find(
          (r) =>
            r.status === 'approved' &&
            (r.tenantId === tenantId ||
              (target.email && r.email && r.email.toLowerCase() === target.email.toLowerCase()))
        );
        if (existingPending) {
          setDoc(
            doc(db, 'subscriptionRequests', existingPending.id),
            {
              status: 'approved',
              approvedPlanId: nextSub.planId,
              approvedPlanName: nextSub.planName,
              billingCycle: nextSub.billingCycle || existingPending.billingCycle || 'monthly',
              approvedAt: new Date().toISOString(),
            },
            { merge: true }
          ).catch(() => {});
        } else if (!existingApproved) {
          const planObj = plans.find((p) => p.id === nextSub.planId);
          const amt =
            nextSub.billingCycle === 'annual'
              ? Number(planObj?.annualUsd || 0)
              : Number(planObj?.monthlyUsd || 0);
          const autoReq = {
            id: `req-act-${tenantId}`,
            tenantId,
            businessName: target.businessName || 'منشأة مفعّلة',
            email: target.email || '',
            phone: target.phone || '',
            currentPlanId: target?.subscription?.planId || 'basic',
            currentPlanName: target?.subscription?.planName || 'فترة تجريبية',
            requestedPlanId: nextSub.planId || 'basic',
            requestedPlanName: nextSub.planName || planObj?.nameAr || 'الأساسية',
            approvedPlanId: nextSub.planId || 'basic',
            approvedPlanName: nextSub.planName || planObj?.nameAr || 'الأساسية',
            billingCycle: nextSub.billingCycle || 'monthly',
            amountUsd: amt,
            paymentMethod: 'تفعيل مباشر من الإدارة',
            paymentNote: wasTrial ? 'ترقية وتفعيل من الفترة التجريبية' : 'تفعيل اشتراك من لوحة الإدارة',
            date: new Date().toISOString().slice(0, 10),
            requestedAt: new Date().toISOString(),
            approvedAt: new Date().toISOString(),
            status: 'approved',
          };
          setDoc(doc(db, 'subscriptionRequests', autoReq.id), JSON.parse(JSON.stringify(autoReq))).catch(() => {});
        }
      }
    } else {
      if (subPatch.planId || subPatch.billingCycle || subPatch.planName) {
        setSubscriptionRequests((prev) =>
          prev.map((r) =>
            r.status === 'approved' && r.tenantId === tenantId
              ? {
                  ...r,
                  approvedPlanId: nextSub.planId,
                  approvedPlanName: nextSub.planName,
                  billingCycle: nextSub.billingCycle || r.billingCycle || 'monthly',
                }
              : r
          )
        );
      }
      if (subPatch.status === 'active' && target && (wasTrial || target?.subscription?.status !== 'active')) {
        const planObj = plans.find((p) => p.id === nextSub.planId);
        const amt =
          nextSub.billingCycle === 'annual'
            ? Number(planObj?.annualUsd || 0)
            : Number(planObj?.monthlyUsd || 0);
        setSubscriptionRequests((prev) => {
          const hasPending = prev.some((r) => r.status === 'pending' && r.tenantId === tenantId);
          if (hasPending) {
            return prev.map((r) =>
              r.status === 'pending' && r.tenantId === tenantId
                ? {
                    ...r,
                    status: 'approved',
                    approvedPlanId: nextSub.planId,
                    approvedPlanName: nextSub.planName,
                    billingCycle: nextSub.billingCycle || r.billingCycle || 'monthly',
                    approvedAt: new Date().toISOString(),
                  }
                : r
            );
          }
          const hasApproved = prev.some((r) => r.status === 'approved' && r.tenantId === tenantId);
          if (hasApproved) return prev;
          return [
            {
              id: `req-act-${tenantId}`,
              tenantId,
              businessName: target.businessName || 'منشأة مفعّلة',
              email: target.email || '',
              phone: target.phone || '',
              currentPlanId: target?.subscription?.planId || 'basic',
              currentPlanName: target?.subscription?.planName || 'فترة تجريبية',
              requestedPlanId: nextSub.planId || 'basic',
              requestedPlanName: nextSub.planName || planObj?.nameAr || 'الأساسية',
              approvedPlanId: nextSub.planId || 'basic',
              approvedPlanName: nextSub.planName || planObj?.nameAr || 'الأساسية',
              billingCycle: nextSub.billingCycle || 'monthly',
              amountUsd: amt,
              paymentMethod: 'تفعيل مباشر من الإدارة',
              paymentNote: wasTrial ? 'ترقية وتفعيل من الفترة التجريبية' : 'تفعيل اشتراك من لوحة الإدارة',
              date: new Date().toISOString().slice(0, 10),
              requestedAt: new Date().toISOString(),
              approvedAt: new Date().toISOString(),
              status: 'approved',
            },
            ...prev,
          ];
        });
      }
    }
    showToast(lang === 'ar' ? 'تم تحديث اشتراك المنشأة بنجاح' : 'Tenant subscription updated');
  };

  const adminApproveRequest = async (req, overridePlanId = null, overrideDays = null) => {
    if (!isSuperAdmin) return;
    const fallbackTenant =
      allTenants.find((x) => x.id === req.tenantId) ||
      allTenants.find((x) => req.email && x.email && x.email.toLowerCase() === req.email.toLowerCase()) ||
      allTenants.find((x) => req.businessName && x.businessName === req.businessName);
    const targetTenantId = fallbackTenant?.id || req.tenantId;

    // Marketplace add-ons cart approval: enable & allow selected add-ons without replacing main plan
    if (String(req.requestedPlanId || '').startsWith('addons-') && !overridePlanId) {
      const requestedAddonIds = req.requestedPlanId.replace('addons-', '').split('+').filter(Boolean);
      const currSub = fallbackTenant?.subscription || {};
      const currAllowed = currSub.allowedModules || [];
      const currEnabled = currSub.enabledModules || [];
      const updatedInvoices = (currSub.moduleInvoices || []).map((inv) =>
        inv.status === 'pending' && inv.type === 'purchase' ? { ...inv, status: 'approved' } : inv
      );
      await adminUpdateTenantSubscription(targetTenantId, {
        allowedModules: Array.from(new Set([...currAllowed, ...requestedAddonIds])),
        enabledModules: Array.from(new Set([...currEnabled, ...requestedAddonIds])),
        moduleInvoices: updatedInvoices,
      });
      const addonReqPatch = {
        status: 'approved',
        approvedPlanId: req.requestedPlanId,
        approvedPlanName: req.requestedPlanName,
        approvedAt: new Date().toISOString(),
        durationDays: Number(overrideDays) || 30,
      };
      if (authMode === 'firebase' && db) {
        await setDoc(doc(db, 'subscriptionRequests', req.id), addonReqPatch, { merge: true });
      } else {
        setSubscriptionRequests((prev) =>
          prev.map((r) => (r.id === req.id ? { ...r, ...addonReqPatch } : r))
        );
      }
      showToast(lang === 'ar' ? `تم تفعيل إضافات السوق (${req.requestedPlanName}) لمنشأة ${req.businessName}` : 'Add-ons approved');
      return;
    }

    const matchedPlan = plans.find((p) => p.id === (overridePlanId || req.requestedPlanId)) || plans[1] || plans[0];
    const days = Number(overrideDays) || (req.billingCycle === 'annual' ? 365 : 30);
    const startDate = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
    const wasTrial = fallbackTenant?.subscription?.status === 'trial';
    const planModules = Array.isArray(matchedPlan.allowedModules) ? matchedPlan.allowedModules : [];
    const activeTrialMods = Object.entries(fallbackTenant?.subscription?.moduleTrials || {})
      .filter(([, info]) => info?.expiresAt && new Date(info.expiresAt).getTime() > Date.now())
      .map(([modId]) => modId);
    const syncedEnabledModules = Array.from(new Set([...planModules, ...activeTrialMods]));

    await adminUpdateTenantSubscription(targetTenantId, {
      planId: matchedPlan.id,
      planName: matchedPlan.nameAr,
      planNameEn: matchedPlan.nameEn || matchedPlan.nameAr,
      status: 'active',
      billingCycle: req.billingCycle || 'monthly',
      cycleManuallySet: true,
      startDate,
      endDate,
      maxBranches: matchedPlan.maxBranches != null ? Number(matchedPlan.maxBranches) : 1,
      maxUsers: matchedPlan.maxUsers != null ? Number(matchedPlan.maxUsers) : 1,
      maxPos: matchedPlan.maxPos != null ? Number(matchedPlan.maxPos) : 1,
      allowedModules: planModules,
      enabledModules: syncedEnabledModules,
      restrictedGroups: Array.isArray(matchedPlan.restrictedGroups) ? matchedPlan.restrictedGroups : [],
      customQuotasLocked: false,
      customModulesLocked: false,
      suspendReason: '',
      activatedAt: new Date().toISOString(),
      convertedFromTrial: Boolean(wasTrial || fallbackTenant?.subscription?.convertedFromTrial),
      subscribedVia: 'upgrade_request',
      approvedRequestId: req.id,
    });

    const reqPatch = {
      status: 'approved',
      approvedPlanId: matchedPlan.id,
      approvedPlanName: matchedPlan.nameAr,
      approvedAt: new Date().toISOString(),
      durationDays: days,
    };

    if (authMode === 'firebase' && db) {
      await setDoc(doc(db, 'subscriptionRequests', req.id), reqPatch, { merge: true });
    } else {
      setSubscriptionRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, ...reqPatch } : r))
      );
    }
    showToast(lang === 'ar' ? `تمت الموافقة وتفعيل باقة (${matchedPlan.nameAr}) لمنشأة ${req.businessName}` : 'Request approved & activated');
  };

  const adminRejectRequest = async (req, rejectReason = '') => {
    if (!isSuperAdmin) return;
    const reqPatch = {
      status: 'rejected',
      rejectReason: String(rejectReason || '').trim(),
      rejectedAt: new Date().toISOString(),
    };
    if (authMode === 'firebase' && db) {
      await setDoc(doc(db, 'subscriptionRequests', req.id), reqPatch, { merge: true });
    } else {
      setSubscriptionRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, ...reqPatch } : r))
      );
    }
    showToast(lang === 'ar' ? 'تم رفض الطلب' : 'Request rejected', 'info');
  };

  const adminDeleteRequest = async (reqId) => {
    if (!isSuperAdmin) return;
    if (authMode === 'firebase' && db) {
      await deleteDoc(doc(db, 'subscriptionRequests', reqId));
    } else {
      setSubscriptionRequests((prev) => prev.filter((r) => r.id !== reqId));
    }
    showToast(lang === 'ar' ? 'تم حذف طلب الترقية' : 'Upgrade request deleted', 'info');
  };

  const adminSavePlans = async (updatedPlans) => {
    if (!isSuperAdmin) return false;
    const normalized = JSON.parse(
      JSON.stringify(
        (updatedPlans || []).map((p) => ({
          id: p.id || `plan-${Date.now()}`,
          nameAr: String(p.nameAr || ''),
          nameEn: String(p.nameEn || p.nameAr || ''),
          popular: Boolean(p.popular),
          monthlyUsd: Number(p.monthlyUsd || 0),
          annualUsd: Number(p.annualUsd || 0),
          maxBranches: p.maxBranches != null ? Number(p.maxBranches) : 1,
          maxUsers: p.maxUsers != null ? Number(p.maxUsers) : 1,
          maxPos: p.maxPos != null ? Number(p.maxPos) : 1,
          allowedModules: Array.isArray(p.allowedModules) ? p.allowedModules : [],
          restrictedGroups: Array.isArray(p.restrictedGroups) ? p.restrictedGroups : [],
          _treasuryConfigured: true,
          featuresAr: Array.isArray(p.featuresAr)
            ? p.featuresAr.map((f) => String(f || '').trim()).filter(Boolean)
            : [],
        }))
      )
    );
    // Apply immediately in state & local cache so Website & Subscription pages update right away
    setPlans(normalized);
    saveLocal('plans', normalized);
    // Also propagate updated plan names & limits to active customer tenants subscribed to those plans
    const planMap = new Map(normalized.map((p) => [p.id, p]));
    setAllTenants((prev) =>
      prev.map((ten) => {
        const sub = ten.subscription || {};
        const p = planMap.get(sub.planId);
        if (!p) return ten;
        return {
          ...ten,
          subscription: {
            ...sub,
            planName: p.nameAr,
            planNameEn: p.nameEn || p.nameAr,
            maxBranches: sub.customQuotasLocked ? sub.maxBranches : p.maxBranches,
            maxUsers: sub.customQuotasLocked ? sub.maxUsers : p.maxUsers,
            maxPos: sub.customQuotasLocked ? sub.maxPos : p.maxPos,
            allowedModules: sub.customModulesLocked ? sub.allowedModules : p.allowedModules,
            restrictedGroups: sub.customModulesLocked ? sub.restrictedGroups : (p.restrictedGroups || []),
          },
        };
      })
    );
    if (settings.subscription?.planId && planMap.has(settings.subscription.planId)) {
      const myPlan = planMap.get(settings.subscription.planId);
      setSettings((prev) => ({
        ...prev,
        subscription: {
          ...prev.subscription,
          planName: myPlan.nameAr,
          planNameEn: myPlan.nameEn || myPlan.nameAr,
          maxBranches: prev.subscription?.customQuotasLocked ? prev.subscription.maxBranches : myPlan.maxBranches,
          maxUsers: prev.subscription?.customQuotasLocked ? prev.subscription.maxUsers : myPlan.maxUsers,
          maxPos: prev.subscription?.customQuotasLocked ? prev.subscription.maxPos : myPlan.maxPos,
          allowedModules: prev.subscription?.customModulesLocked ? prev.subscription.allowedModules : myPlan.allowedModules,
          restrictedGroups: prev.subscription?.customModulesLocked ? prev.subscription.restrictedGroups : (myPlan.restrictedGroups || []),
        },
      }));
    }
    if (isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, 'platform', 'config'), { plans: normalized, updatedAt: new Date().toISOString() }, { merge: true });
        // Sync updated plan metadata onto matching registered businesses in Firestore
        for (const ten of allTenants) {
          const sub = ten.subscription || {};
          const p = planMap.get(sub.planId);
          if (p && ten.id) {
            setDoc(
              doc(db, 'businesses', ten.id),
              {
                subscription: JSON.parse(
                  JSON.stringify({
                    ...sub,
                    planName: p.nameAr,
                    planNameEn: p.nameEn || p.nameAr,
                    maxBranches: sub.customQuotasLocked ? sub.maxBranches : p.maxBranches,
                    maxUsers: sub.customQuotasLocked ? sub.maxUsers : p.maxUsers,
                    maxPos: sub.customQuotasLocked ? sub.maxPos : p.maxPos,
                    allowedModules: sub.customModulesLocked ? sub.allowedModules : p.allowedModules,
                    restrictedGroups: sub.customModulesLocked ? sub.restrictedGroups : (p.restrictedGroups || []),
                  })
                ),
              },
              { merge: true }
            ).catch(() => {});
          }
        }
      } catch (err) {
        console.error('adminSavePlans Firestore error:', err);
        showToast(
          lang === 'ar'
            ? `تعذر الحفظ في Firebase: ${err?.message || 'تحقق من تسجيل الدخول كمدير'}`
            : `Cloud save failed: ${err?.message}`,
          'error'
        );
        return false;
      }
    }
    showToast(
      lang === 'ar'
        ? 'تم حفظ وتطبيق الأسعار والمميزات الجديدة على الويب سايت وصفحة الاشتراكات بنجاح!'
        : 'Plans, prices & features saved and applied live!'
    );
    return true;
  };

  const adminSaveAnnouncement = async (announcement) => {
    if (!isSuperAdmin) return;
    if (authMode === 'firebase' && db) {
      await setDoc(doc(db, 'platform', 'config'), { announcement }, { merge: true });
    } else {
      setGlobalAnnouncement(announcement);
    }
    showToast(lang === 'ar' ? 'تم نشر الإشعار العام لجميع المنشآت' : 'Announcement published');
  };

  const adminSaveTutorials = async (nextTutorials) => {
    if (!isSuperAdmin) return;
    if (authMode === 'firebase' && db) {
      await setDoc(doc(db, 'platform', 'config'), { tutorialVideos: nextTutorials }, { merge: true });
    } else {
      setTutorialVideos(nextTutorials);
    }
    showToast(lang === 'ar' ? 'تم حفظ فيديوهات الشرح بنجاح!' : 'Tutorial videos saved!');
  };

  const adminSaveTrialSettings = async (nextRaw) => {
    if (!isSuperAdmin) return trialSettings;
    const cleaned = {
      ...DEFAULT_TRIAL_SETTINGS,
      ...nextRaw,
      trialDays: Math.max(1, Math.min(365, Number(nextRaw?.trialDays || 30))),
      moduleTrialDays: Math.max(1, Math.min(90, Number(nextRaw?.moduleTrialDays || 7))),
    };
    const nextLabels = buildTrialLabels(cleaned);
    setTrialSettings(cleaned);
    saveLocal('trialSettings', cleaned);

    // Dynamically recalculate endDate & planName for active trial businesses without manual endDate override
    const updatedTenants = allTenants.map((ten) => {
      const sub = ten.subscription || {};
      if (sub.status === 'trial' && !sub.endDateManuallySet) {
        const regStart =
          sub.startDate ||
          String(ten.registeredAt || ten.createdAt || '').slice(0, 10) ||
          new Date().toISOString().slice(0, 10);
        const calcEnd = new Date(new Date(`${regStart}T00:00:00`).getTime() + cleaned.trialDays * 86400000)
          .toISOString()
          .slice(0, 10);
        return {
          ...ten,
          subscription: {
            ...sub,
            startDate: regStart,
            endDate: calcEnd,
            planName: nextLabels.planNameAr,
          },
        };
      }
      return ten;
    });
    setAllTenants(updatedTenants);
    saveLocal('allTenants', updatedTenants);

    if (authMode === 'firebase' && db) {
      try {
        await setDoc(doc(db, 'platform', 'config'), { trialSettings: cleaned }, { merge: true });
        for (const ten of updatedTenants) {
          if (ten.subscription?.status === 'trial' && !ten.subscription?.endDateManuallySet) {
            await setDoc(
              doc(db, 'businesses', ten.id),
              { subscription: ten.subscription },
              { merge: true }
            ).catch(() => {});
          }
        }
      } catch {
        // fallback already stored locally
      }
    }
    showToast(
      lang === 'ar'
        ? `تم حفظ وتطبيق إعدادات الفترة التجريبية (${cleaned.trialDays} يوم) وتحديث العناوين والأزرار تلقائياً!`
        : `Trial settings (${cleaned.trialDays} days) saved & applied platform-wide!`
    );
    return cleaned;
  };

  const adminSaveQuickLinks = async (nextLinks) => {
    if (!isSuperAdmin) return quickLinksConfig;
    const cleaned = sanitizeQuickLinks(nextLinks);
    setQuickLinksConfig(cleaned);
    saveLocal('quickLinksConfig', cleaned);
    if (authMode === 'firebase' && db) {
      await setDoc(doc(db, 'platform', 'config'), { quickLinksConfig: cleaned }, { merge: true }).catch(() => {});
    }
    showToast(lang === 'ar' ? 'تم حفظ وتحديث الروابط السريعة على جميع الحسابات!' : 'Quick links saved platform-wide!');
    return cleaned;
  };

  const adminSaveAdminAuthApiUrl = async (rawUrl) => {
    if (!isSuperAdmin) return { ok: false, error: 'غير مصرح' };
    const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
    if (cleaned) {
      let parsed;
      try {
        parsed = new URL(cleaned);
      } catch {
        return { ok: false, error: lang === 'ar' ? 'رابط غير صالح — يجب أن يبدأ بـ https://' : 'Invalid URL' };
      }
      if (parsed.protocol !== 'https:') {
        return { ok: false, error: lang === 'ar' ? 'يجب أن يكون رابط خادم الأمان HTTPS' : 'HTTPS required' };
      }
    }
    setAdminAuthApiUrl(cleaned);
    saveLocal('adminAuthApiUrl', cleaned);
    if (authMode === 'firebase' && db) {
      await setDoc(doc(db, 'platform', 'config'), { adminAuthApiUrl: cleaned }, { merge: true }).catch(() => {});
    }
    showToast(
      cleaned
        ? lang === 'ar'
          ? 'تم ربط رابط خادم الأمان لتغيير كلمات مرور المشتركين بنجاح!'
          : 'Secure admin password endpoint linked!'
        : lang === 'ar'
        ? 'تم إزالة رابط خادم الأمان'
        : 'Endpoint cleared'
    );
    return { ok: true, url: cleaned };
  };

  const loadSampleData = async () => {
    if (authMode === 'firebase' && db && user?.uid) {
      await seedFirebaseForUser(user.uid, settings);
    } else {
      setProducts(SEED_PRODUCTS);
      setContacts(SEED_CONTACTS);
      setInvoices(SEED_INVOICES);
      setPurchases(SEED_PURCHASES);
      setExpenses(SEED_EXPENSES);
      setChecks(SEED_CHECKS);
    }
    showToast(lang === 'ar' ? 'تم تحميل البيانات التجريبية بنجاح' : 'Sample data loaded');
  };

  // =========================================================================
  // FULL ACCOUNT BACKUP, CLOUD RESTORE POINTS & IMPORT ENGINE (لأي حساب)
  // =========================================================================
  const BACKUP_SUBCOLLECTIONS = [
    'products',
    'contacts',
    'invoices',
    'purchases',
    'expenses',
    'checks',
    'roles',
    'staff',
    'installments',
  ];

  const commitFirestoreBatchOps = async (ops) => {
    if (!db || !Array.isArray(ops) || ops.length === 0) return;
    const CHUNK = 380;
    for (let i = 0; i < ops.length; i += CHUNK) {
      const batch = writeBatch(db);
      ops.slice(i, i + CHUNK).forEach((op) => {
        if (op.type === 'delete') batch.delete(op.ref);
        else batch.set(op.ref, op.data, { merge: Boolean(op.merge) });
      });
      await batch.commit();
    }
  };

  const mergeByIdArrays = (existingArr = [], backupArr = []) => {
    const map = new Map();
    (Array.isArray(existingArr) ? existingArr : []).forEach((item, idx) => {
      const k = item?.id || `idx-ex-${idx}`;
      map.set(k, item);
    });
    (Array.isArray(backupArr) ? backupArr : []).forEach((item, idx) => {
      const k = item?.id || `idx-bk-${idx}`;
      map.set(k, item);
    });
    return Array.from(map.values());
  };

  const buildBackupCounts = (collections, addonObj) => ({
    products: (collections.products || []).length,
    contacts: (collections.contacts || []).length,
    invoices: (collections.invoices || []).length,
    purchases: (collections.purchases || []).length,
    expenses: (collections.expenses || []).length,
    checks: (collections.checks || []).length,
    roles: (collections.roles || []).length,
    staff: (collections.staff || []).length,
    installments: (collections.installments || []).length,
    shifts: (addonObj?.pos_shifts || []).length,
    branches: (addonObj?.branches || []).length,
    treasury: (addonObj?.treasury_remittances || []).length,
  });

  const exportAccountBackup = async (targetTenantId = null) => {
    const currentBizId = activeBusinessId || user?.uid;
    const bizId = targetTenantId || currentBizId;
    if (!bizId) throw new Error('No business account selected');
    if (bizId !== currentBizId && !isSuperAdmin) {
      denyNoPerm('تصدير نسخة احتياطية لحساب آخر');
      throw new Error('Permission denied');
    }
    if (!isSuperAdmin && !isCompanyAdmin) {
      denyNoPerm('تصدير النسخة الاحتياطية');
      throw new Error('Permission denied');
    }

    let settingsObj = settings;
    let collectionsObj = {
      products,
      contacts,
      invoices,
      purchases,
      expenses,
      checks,
      roles,
      staff: staffMembers,
      installments,
    };
    let addonObj = addonDataRef.current || addonData || {};

    if (authMode === 'firebase' && db) {
      const [bizSnap, addonSnap, ...colSnaps] = await Promise.all([
        getDoc(doc(db, 'businesses', bizId)),
        getDoc(doc(db, 'businesses', bizId, 'addons_data', 'state')),
        ...BACKUP_SUBCOLLECTIONS.map((cName) => getDocs(collection(db, 'businesses', bizId, cName))),
      ]);
      if (bizSnap.exists()) {
        settingsObj = bizSnap.data();
      } else if (bizId !== currentBizId) {
        const tenantMeta = allTenants.find((x) => x.id === bizId);
        if (tenantMeta) settingsObj = tenantMeta;
      }
      if (addonSnap.exists()) {
        addonObj = addonSnap.data() || {};
      } else if (bizId !== currentBizId) {
        addonObj = {};
      }
      const nextCols = {};
      BACKUP_SUBCOLLECTIONS.forEach((cName, idx) => {
        nextCols[cName] = colSnaps[idx].docs.map((d) => ({ id: d.id, ...d.data() }));
      });
      collectionsObj = nextCols;
    }

    const cleanPayload = JSON.parse(
      JSON.stringify({
        app: 'ELMGHRABI Cloud',
        backupVersion: 2,
        exportedAt: new Date().toISOString(),
        exportedBy: user?.displayName || user?.email || 'admin',
        tenantId: bizId,
        businessName: settingsObj?.businessName || 'ELMGHRABI',
        email: settingsObj?.email || '',
        settings: settingsObj,
        collections: collectionsObj,
        addonData: addonObj,
        counts: buildBackupCounts(collectionsObj, addonObj),
      })
    );
    return cleanPayload;
  };

  const saveCloudBackupSnapshot = async (targetTenantId = null, customLabel = '') => {
    const currentBizId = activeBusinessId || user?.uid;
    const bizId = targetTenantId || currentBizId;
    if (!bizId) return null;
    if (bizId !== currentBizId && !isSuperAdmin) return null;
    if (!isSuperAdmin && !isCompanyAdmin) return null;

    const payload = await exportAccountBackup(bizId);
    const snapId = `bkp-${Date.now()}`;
    const snapDoc = {
      id: snapId,
      label: customLabel || `نسخة احتياطية (${new Date().toLocaleDateString('ar-EG')})`,
      createdAt: new Date().toISOString(),
      createdBy: user?.displayName || user?.email || 'admin',
      tenantId: bizId,
      businessName: payload.businessName,
      counts: payload.counts,
      payloadJson: JSON.stringify(payload),
    };

    if (authMode === 'firebase' && db) {
      await setDoc(doc(db, 'businesses', bizId, 'backups', snapId), snapDoc);
    } else {
      const storageKey = `cloud_backups_${bizId}`;
      const prev = loadLocal(storageKey, []);
      saveLocal(storageKey, [snapDoc, ...(Array.isArray(prev) ? prev : [])].slice(0, 12));
    }
    return snapDoc;
  };

  const listCloudBackupSnapshots = async (targetTenantId = null) => {
    const currentBizId = activeBusinessId || user?.uid;
    const bizId = targetTenantId || currentBizId;
    if (!bizId) return [];
    if (bizId !== currentBizId && !isSuperAdmin) return [];

    if (authMode === 'firebase' && db) {
      const snap = await getDocs(collection(db, 'businesses', bizId, 'backups'));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      return list;
    }
    return loadLocal(`cloud_backups_${bizId}`, []) || [];
  };

  const deleteCloudBackupSnapshot = async (targetTenantId = null, snapId) => {
    const currentBizId = activeBusinessId || user?.uid;
    const bizId = targetTenantId || currentBizId;
    if (!bizId || !snapId) return;
    if (bizId !== currentBizId && !isSuperAdmin) return denyNoPerm('حذف نسخة احتياطية');
    if (authMode === 'firebase' && db) {
      await deleteDoc(doc(db, 'businesses', bizId, 'backups', snapId));
    } else {
      const storageKey = `cloud_backups_${bizId}`;
      const prev = loadLocal(storageKey, []);
      saveLocal(
        storageKey,
        (Array.isArray(prev) ? prev : []).filter((x) => x.id !== snapId)
      );
    }
    showToast(lang === 'ar' ? 'تم حذف نقطة الاستعادة بنجاح' : 'Restore point deleted', 'info');
  };

  const importAccountBackup = async (rawBackup, opts = {}) => {
    const { targetTenantId = null, restoreMode = 'merge', skipSafetySnapshot = false } = opts;
    const currentBizId = activeBusinessId || user?.uid;
    const bizId = targetTenantId || rawBackup?.tenantId || currentBizId;
    if (!bizId) throw new Error('Target business account is required');
    if (bizId !== currentBizId && !isSuperAdmin) {
      denyNoPerm('استيراد نسخة احتياطية لحساب آخر');
      throw new Error('Permission denied');
    }
    if (!isSuperAdmin && !isCompanyAdmin) {
      denyNoPerm('استيراد النسخة الاحتياطية');
      throw new Error('Permission denied');
    }

    const parsed = typeof rawBackup === 'string' ? JSON.parse(rawBackup) : rawBackup;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error(lang === 'ar' ? 'ملف النسخة الاحتياطية غير صالح' : 'Invalid backup file');
    }

    // Normalize v1 or v2 backup shapes cleanly
    const incomingSettings = parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : null;
    const cols = parsed.collections && typeof parsed.collections === 'object'
      ? parsed.collections
      : {
          products: Array.isArray(parsed.products) ? parsed.products : [],
          contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
          invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
          purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
          checks: Array.isArray(parsed.checks) ? parsed.checks : [],
          roles: Array.isArray(parsed.roles) ? parsed.roles : [],
          staff: Array.isArray(parsed.staff) ? parsed.staff : [],
          installments: Array.isArray(parsed.installments) ? parsed.installments : [],
        };
    const incomingAddon = parsed.addonData && typeof parsed.addonData === 'object' ? parsed.addonData : {};

    // Automatic safety snapshot before applying restore
    if (!skipSafetySnapshot) {
      try {
        await saveCloudBackupSnapshot(bizId, 'نقطة حماية تلقائية قبل الاسترجاع');
      } catch {
        // continue restore cleanly even if pre-snapshot fails
      }
    }

    let restoredCount = 0;

    if (authMode === 'firebase' && db) {
      if (incomingSettings) {
        await setDoc(doc(db, 'businesses', bizId), JSON.parse(JSON.stringify(incomingSettings)), {
          merge: restoreMode === 'merge',
        });
      }

      const ops = [];
      for (const cName of BACKUP_SUBCOLLECTIONS) {
        const list = Array.isArray(cols[cName]) ? cols[cName] : [];
        const keepIds = new Set();
        list.forEach((item, idx) => {
          const docId = String(item?.id || `${cName.slice(0, 3)}-rest-${Date.now()}-${idx}`);
          keepIds.add(docId);
          ops.push({
            type: 'set',
            ref: doc(db, 'businesses', bizId, cName, docId),
            data: JSON.parse(JSON.stringify({ ...item, id: docId })),
            merge: restoreMode === 'merge',
          });
          restoredCount++;
        });
        if (restoreMode === 'replace') {
          const existingSnap = await getDocs(collection(db, 'businesses', bizId, cName));
          existingSnap.docs.forEach((d) => {
            if (!keepIds.has(d.id)) {
              ops.push({ type: 'delete', ref: d.ref });
            }
          });
        }
      }
      await commitFirestoreBatchOps(ops);

      // Restore addonData cleanly
      let nextAddonState = JSON.parse(JSON.stringify(incomingAddon));
      if (restoreMode === 'merge') {
        const existingAddonSnap = await getDoc(doc(db, 'businesses', bizId, 'addons_data', 'state'));
        const existingAddon = existingAddonSnap.exists() ? existingAddonSnap.data() || {} : {};
        const mergedAddon = { ...existingAddon };
        Object.entries(incomingAddon).forEach(([k, val]) => {
          if (Array.isArray(val)) {
            mergedAddon[k] = mergeByIdArrays(existingAddon[k], val);
            restoredCount += val.length;
          } else {
            mergedAddon[k] = val;
          }
        });
        nextAddonState = mergedAddon;
      } else {
        Object.values(nextAddonState).forEach((v) => {
          if (Array.isArray(v)) restoredCount += v.length;
        });
      }
      await setDoc(doc(db, 'businesses', bizId, 'addons_data', 'state'), JSON.parse(JSON.stringify(nextAddonState)), {
        merge: false,
      });

      if (bizId === currentBizId) {
        if (incomingSettings) setSettings((prev) => (restoreMode === 'merge' ? { ...prev, ...incomingSettings } : incomingSettings));
        addonDataRef.current = nextAddonState;
        setAddonData(nextAddonState);
      }
    } else {
      // Demo / Local Mode restore
      const applyCol = (setter, currentArr, incomingArr) => {
        const inc = Array.isArray(incomingArr) ? incomingArr : [];
        restoredCount += inc.length;
        if (restoreMode === 'replace') {
          setter(inc);
          return inc;
        }
        const merged = mergeByIdArrays(currentArr, inc);
        setter(merged);
        return merged;
      };
      if (incomingSettings) {
        setSettings((prev) => (restoreMode === 'merge' ? { ...prev, ...incomingSettings } : incomingSettings));
      }
      applyCol(setProducts, products, cols.products);
      applyCol(setContacts, contacts, cols.contacts);
      applyCol(setInvoices, invoices, cols.invoices);
      applyCol(setPurchases, purchases, cols.purchases);
      applyCol(setExpenses, expenses, cols.expenses);
      applyCol(setChecks, checks, cols.checks);
      if (Array.isArray(cols.roles) && cols.roles.length > 0) applyCol(setRoles, roles, cols.roles);
      applyCol(setStaffMembers, staffMembers, cols.staff);
      applyCol(setInstallments, installments, cols.installments);

      const prevAddon = addonDataRef.current || {};
      const nextAddon = restoreMode === 'replace' ? { ...incomingAddon } : { ...prevAddon };
      if (restoreMode === 'merge') {
        Object.entries(incomingAddon).forEach(([k, val]) => {
          if (Array.isArray(val)) {
            nextAddon[k] = mergeByIdArrays(prevAddon[k], val);
            restoredCount += val.length;
          } else {
            nextAddon[k] = val;
          }
        });
      }
      addonDataRef.current = nextAddon;
      setAddonData(nextAddon);
    }

    showToast(
      lang === 'ar'
        ? `تمت استعادة النسخة الاحتياطية للحساب (${parsed.businessName || bizId}) واسترجاع ${restoredCount} سجل بنجاح!`
        : `Account backup restored (${restoredCount} records)!`
    );
    return { ok: true, restoredCount, tenantId: bizId };
  };

  const currencyInfo = CURRENCIES.find((c) => c.code === settings.currency) || CURRENCIES[0];

  const formatMoney = useCallback(
    (amount) => {
      const num = Number(amount || 0);
      return `${num.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol}`;
    },
    [lang, currencyInfo.symbol]
  );

  const t = useCallback((ar, en) => (lang === 'ar' ? ar : en), [lang]);

  // Real-time Account Suspension & Trial/Subscription Expiry Lock State (never locks Super Admin)
  const subInfo = settings?.subscription || {};
  const isOwnLifetimeAdmin = Boolean(
    (isSuperAdmin && !impersonatedTenant) ||
      subInfo.status === 'lifetime' ||
      subInfo.isLifetimeAdmin
  );
  const isTrial = !isOwnLifetimeAdmin && subInfo.status === 'trial';
  const liveTrialEnd =
    isTrial && !subInfo.endDateManuallySet && (subInfo.startDate || settings?.registeredAt)
      ? new Date(
          new Date(
            `${subInfo.startDate || String(settings.registeredAt).slice(0, 10)}T00:00:00`
          ).getTime() +
            Math.max(1, Number(trialSettings.trialDays || 30)) * 86400000
        )
          .toISOString()
          .slice(0, 10)
      : isOwnLifetimeAdmin
      ? ''
      : subInfo.endDate || '';
  const isSuspended = !isSuperAdmin && !isOwnLifetimeAdmin && subInfo.status === 'suspended';
  const isDateExpired = Boolean(
    !isOwnLifetimeAdmin &&
      liveTrialEnd &&
      !Number.isNaN(Date.parse(`${liveTrialEnd}T23:59:59`)) &&
      new Date(`${liveTrialEnd}T23:59:59`).getTime() < nowTick
  );
  const isExpired =
    !isSuperAdmin && !isOwnLifetimeAdmin && !isSuspended && (subInfo.status === 'expired' || isDateExpired);
  const accountLockState = {
    isLifetimeAdmin: isOwnLifetimeAdmin,
    isSuspended,
    isExpired,
    isTrial,
    isLocked: isSuspended || isExpired,
    lockType: isSuspended ? 'suspended' : isExpired ? 'expired' : null,
    suspendReason:
      subInfo.suspendReason ||
      (lang === 'ar'
        ? 'تم إيقاف هذا الحساب من قِبل إدارة المنصة. يرجى التواصل مع الإدارة لإعادة التفعيل.'
        : 'This account has been suspended by the platform administrator.'),
    startDate: subInfo.startDate || '',
    endDate: liveTrialEnd,
    planName: isOwnLifetimeAdmin
      ? lang === 'ar'
        ? 'مفتوح مدى الحياة (بدون خطة)'
        : 'Lifetime Unlimited (No Plan)'
      : subInfo.planName || '',
  };

  const mergedSubscriberSessions = useMemo(() => {
    const map = new Map();
    const put = (s) => {
      if (!s || !s.id) return;
      const prev = map.get(s.id);
      if (!prev || String(s.lastSeenAt || s.loginAt || '') >= String(prev.lastSeenAt || prev.loginAt || '')) {
        map.set(s.id, { ...prev, ...s });
      }
    };
    (subscriberSessions || []).forEach(put);
    (allTenants || []).forEach((ten) => {
      if (ten?.liveSessionsMap && typeof ten.liveSessionsMap === 'object') {
        Object.values(ten.liveSessionsMap).forEach((s) => {
          if (s && s.id) {
            put({
              businessName: ten.businessName || '',
              phone: ten.phone || '',
              email: ten.email || '',
              tenantId: ten.id,
              ...s,
            });
          }
        });
      }
      if (ten?.activeSession?.id) {
        put({
          businessName: ten.businessName || '',
          phone: ten.phone || '',
          email: ten.email || '',
          tenantId: ten.id,
          ...ten.activeSession,
        });
      }
    });
    return Array.from(map.values())
      .sort((a, b) => String(b.loginAt || b.lastSeenAt || '').localeCompare(String(a.loginAt || a.lastSeenAt || '')))
      .slice(0, 300);
  }, [subscriberSessions, allTenants]);

  const mergedPlatformEvents = useMemo(() => {
    const map = new Map();
    (platformEvents || []).forEach((ev) => {
      if (ev?.id) map.set(ev.id, ev);
    });
    (allTenants || []).forEach((ten) => {
      if (ten?.recentEventsMap && typeof ten.recentEventsMap === 'object') {
        Object.values(ten.recentEventsMap).forEach((ev) => {
          if (ev?.id && !map.has(ev.id)) map.set(ev.id, ev);
        });
      }
    });
    return Array.from(map.values())
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
      .slice(0, 120);
  }, [platformEvents, allTenants]);

  const refreshLiveActivity = useCallback(async () => {
    if (authMode !== 'firebase' || !db || !isSuperAdmin) return;
    try {
      const snap = await getDocs(collection(db, 'businesses'));
      if (!snap.empty) {
        setAllTenants(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    } catch {
      // ignore network errors
    }
  }, [authMode, isSuperAdmin]);

  const enterSubscriberAccount = useCallback(
    (tenant) => {
      if (!isSuperAdmin || !tenant?.id) return false;
      setSuperAdminHomeBizId((prev) => prev || activeBusinessId || user?.uid || null);
      setImpersonatedTenant({
        id: tenant.id,
        businessName: tenant.businessName || 'منشأة مسجلة',
        ownerName: tenant.ownerName || '',
        email: tenant.email || '',
        phone: tenant.phone || '',
      });
      setActiveBusinessId(tenant.id);
      showToast(
        lang === 'ar'
          ? `تم الدخول إلى حساب المشترك: ${tenant.businessName || tenant.email}`
          : `Entered tenant account: ${tenant.businessName || tenant.email}`
      );
      return true;
    },
    [isSuperAdmin, activeBusinessId, user?.uid, lang]
  );

  const exitSubscriberAccount = useCallback(() => {
    if (!impersonatedTenant) return;
    const homeId = superAdminHomeBizId || user?.uid;
    setImpersonatedTenant(null);
    if (homeId) setActiveBusinessId(homeId);
    showToast(lang === 'ar' ? 'تمت العودة لحساب المدير العام' : 'Returned to Super Admin');
  }, [impersonatedTenant, superAdminHomeBizId, user?.uid, lang]);

  const adminResetTenantPassword = useCallback(
    async (tenant, newPassword = '', options = {}) => {
      if (!isSuperAdmin || !tenant) return { ok: false };
      const targetEmail = String(tenant.email || '').trim();
      const cleanPass = String(newPassword || '');
      const mode = options?.mode || (cleanPass ? 'direct' : 'email');

      if (mode === 'direct' && authMode === 'firebase' && auth) {
        if (!cleanPass || cleanPass.length < 6) {
          throw new Error(
            lang === 'ar' ? 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters'
          );
        }
        const endpoint = String(adminAuthApiUrl || '').trim().replace(/\/+$/, '');
        if (!endpoint) {
          throw new Error(
            lang === 'ar'
              ? 'يرجى ربط رابط خادم الأمان المجاني (Cloudflare Worker) أولاً لتفعيل التغيير المباشر.'
              : 'Admin Auth Worker URL is not configured yet.'
          );
        }
        const idToken = await auth.currentUser?.getIdToken(true);
        if (!idToken) {
          throw new Error(lang === 'ar' ? 'تعذر التحقق من جلسة المدير العام — أعد تسجيل الدخول.' : 'Missing admin session token');
        }
        let resp;
        try {
          resp = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              targetUid: tenant.id || '',
              targetEmail,
              newPassword: cleanPass,
            }),
          });
        } catch (fetchErr) {
          throw new Error(
            lang === 'ar'
              ? 'تعذر الاتصال بخادم الأمان على Cloudflare (Failed to fetch): تأكد من نشر كود الخادم (server/admin-auth-worker/src/index.js) وإضافة السر FIREBASE_SERVICE_ACCOUNT_JSON في لوحة Cloudflare أولاً، أو استخدم زر «إرسال رابط على البريد» بالأسفل.'
              : `Network/CORS error calling Worker (${fetchErr?.message || 'Failed to fetch'}). Deploy server/admin-auth-worker/src/index.js first.`
          );
        }
        const payload = await resp.json().catch(() => ({}));
        if (!resp.ok || !payload?.ok) {
          throw new Error(
            payload?.error ||
              (lang === 'ar'
                ? 'خادم الأمان لم يستجب بصيغة JSON صحيحة (قد لا يزال على Hello World) — انشر كود الخادم أولاً.'
                : 'Server rejected request')
          );
        }
        if (db && tenant.id) {
          await setDoc(
            doc(db, 'businesses', tenant.id),
            { passwordUpdatedByAdminAt: new Date().toISOString() },
            { merge: true }
          ).catch(() => {});
        }
        showToast(
          lang === 'ar'
            ? `تم تعيين كلمة المرور الجديدة لحساب (${tenant.businessName || targetEmail}) بنجاح!`
            : `Password updated for ${targetEmail || tenant.id}`
        );
        return { ok: true, mode: 'direct_updated', email: payload.email || targetEmail };
      }

      if (authMode === 'firebase' && auth && targetEmail) {
        if (targetEmail.toLowerCase().endsWith('@staff.elmghrabi.app')) {
          throw new Error(
            lang === 'ar'
              ? 'هذا البريد افتراضي لموظف داخلي ولا يستقبل رسائل — استخدم خيار التغيير المباشر لكلمة المرور.'
              : 'Internal virtual staff email cannot receive reset links.'
          );
        }
        auth.languageCode = lang === 'ar' ? 'ar' : 'en';
        const actionSettings =
          typeof window !== 'undefined' && /^https?:/.test(window.location.origin)
            ? { url: `${window.location.origin}/`, handleCodeInApp: false }
            : undefined;
        try {
          await sendPasswordResetEmail(auth, targetEmail.toLowerCase(), actionSettings);
        } catch (err) {
          if (err?.code === 'auth/unauthorized-continue-uri') {
            await sendPasswordResetEmail(auth, targetEmail.toLowerCase());
          } else {
            throw err;
          }
        }
        if (db && tenant.id) {
          await setDoc(
            doc(db, 'businesses', tenant.id),
            { passwordResetRequestedAt: new Date().toISOString() },
            { merge: true }
          ).catch(() => {});
        }
        showToast(
          lang === 'ar'
            ? `تم إرسال رابط تغيير كلمة المرور الرسمي إلى بريد المشترك (${targetEmail}) بنجاح (تحقق أيضاً من Spam)`
            : `Password reset email sent to ${targetEmail}`
        );
        return { ok: true, mode: 'email_reset', email: targetEmail };
      }
      if (cleanPass && tenant.id) {
        const aliases = loadLocal('staffLoginAliases', []);
        const nextAliases = aliases.map((al) =>
          al.businessId === tenant.id || al.email === targetEmail ? { ...al, localPassword: cleanPass } : al
        );
        saveLocal('staffLoginAliases', nextAliases);
        showToast(lang === 'ar' ? 'تم تحديث كلمة المرور للحساب المحلي' : 'Local password updated');
        return { ok: true, mode: 'local_updated' };
      }
      return { ok: false };
    },
    [isSuperAdmin, authMode, lang, adminAuthApiUrl]
  );

  const fetchTenantWorkMetrics = useCallback(
    async (tenant) => {
      const tid = typeof tenant === 'string' ? tenant : tenant?.id;
      if (!tid || authMode !== 'firebase' || !db || !isSuperAdmin) return null;
      const safeCount = async (colName) => {
        try {
          const snap = await getCountFromServer(collection(db, 'businesses', tid, colName));
          return Number(snap.data().count || 0);
        } catch {
          return 0;
        }
      };
      const [productsCount, invoicesCount, purchasesCount, expensesCount, contactsCount, staffCount] =
        await Promise.all([
          safeCount('products'),
          safeCount('invoices'),
          safeCount('purchases'),
          safeCount('expenses'),
          safeCount('contacts'),
          safeCount('staffMembers'),
        ]);
      const stats = {
        productsCount,
        invoicesCount,
        purchasesCount,
        expensesCount,
        contactsCount,
        staffCount,
        updatedAt: new Date().toISOString(),
      };
      setAllTenants((prev) => prev.map((tItem) => (tItem.id === tid ? { ...tItem, usageStats: { ...(tItem.usageStats || {}), ...stats } } : tItem)));
      return stats;
    },
    [authMode, isSuperAdmin]
  );

  const fetchAllTenantsLinkedAccounts = useCallback(
    async (overrideTenants = null) => {
      if (!isSuperAdmin) return {};
      const sourceList = (overrideTenants || allTenants || []).filter((ten) => {
        const em = String(ten?.email || '').trim().toLowerCase();
        return !ten?.isSuperAdmin && !(em && SUPER_ADMIN_EMAILS.includes(em));
      });
      const result = {};

      if (authMode === 'firebase' && db) {
        const dirByBiz = {};
        try {
          const dirSnap = await getDocs(collection(db, 'userDirectory'));
          dirSnap.docs.forEach((d) => {
            const row = { id: d.id, uid: d.data()?.uid || d.id, ...d.data() };
            const bid = row.businessId;
            if (!bid || (row.isOwner && row.uid === bid)) return;
            if (!dirByBiz[bid]) dirByBiz[bid] = [];
            dirByBiz[bid].push(row);
          });
        } catch {
          // ignore if unavailable
        }

        const chunkSize = 15;
        for (let i = 0; i < sourceList.length; i += chunkSize) {
          const chunk = sourceList.slice(i, i + chunkSize);
          await Promise.all(
            chunk.map(async (ten) => {
              const tid = ten.id;
              let staffList = [];
              let branchesList = [];
              let posList = [];
              let rolesList = [];
              try {
                const [stSnap, addonSnap, rolesSnap] = await Promise.all([
                  getDocs(collection(db, 'businesses', tid, 'staff')).catch(() => null),
                  getDoc(doc(db, 'businesses', tid, 'addons_data', 'state')).catch(() => null),
                  getDocs(collection(db, 'businesses', tid, 'roles')).catch(() => null),
                ]);
                if (stSnap) {
                  staffList = stSnap.docs.map((d) => ({ id: d.id, uid: d.data()?.uid || d.id, ...d.data() }));
                }
                if (addonSnap?.exists()) {
                  const ad = addonSnap.data() || {};
                  if (Array.isArray(ad.branches)) branchesList = ad.branches;
                  if (Array.isArray(ad.pos_terminals)) posList = ad.pos_terminals;
                }
                if (rolesSnap) {
                  rolesList = rolesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
                }
              } catch {
                // ignore per-tenant fetch issues
              }

              // Merge any userDirectory employees not yet present in businesses/{tid}/staff
              const seenIds = new Set(staffList.map((s) => s.uid || s.id));
              (dirByBiz[tid] || []).forEach((dirRow) => {
                const key = dirRow.uid || dirRow.id;
                if (key && !seenIds.has(key)) {
                  seenIds.add(key);
                  staffList.push(dirRow);
                }
              });

              const effectiveBranches =
                branchesList.length > 0
                  ? branchesList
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

              result[tid] = {
                tenantId: tid,
                branches: effectiveBranches,
                posTerminals: posList,
                staff: staffList,
                roles: rolesList,
                fetchedAt: new Date().toISOString(),
              };
            })
          );
        }
        return result;
      }

      // Demo fallback
      sourceList.forEach((ten) => {
        const tid = ten.id;
        const localBranches =
          tid === activeBusinessId && Array.isArray(addonDataRef.current?.branches) && addonDataRef.current.branches.length > 0
            ? addonDataRef.current.branches
            : [
                {
                  id: 'BL0001',
                  locationId: 'BL0001',
                  name: ten.branchName || 'الفرع الرئيسي',
                  city: ten.country || 'مصر',
                  mobile: ten.phone || '',
                  active: true,
                  isPrimaryDefault: true,
                },
              ];
        const localStaff = (loadLocal('staffMembers', []) || []).filter(
          (s) => !s.businessId || s.businessId === tid
        );
        result[tid] = {
          tenantId: tid,
          branches: localBranches,
          posTerminals: [],
          staff: localStaff,
          roles: SEED_ROLES,
          fetchedAt: new Date().toISOString(),
        };
      });
      return result;
    },
    [isSuperAdmin, allTenants, authMode, activeBusinessId]
  );

  const adminSaveTenantBranch = useCallback(
    async (tenantId, branchRecord) => {
      if (!isSuperAdmin || !tenantId || !branchRecord?.name?.trim()) return { ok: false };
      const targetTen = allTenants.find((x) => x.id === tenantId) || {};
      let currentBranches = [];

      if (authMode === 'firebase' && db) {
        const addonRef = doc(db, 'businesses', tenantId, 'addons_data', 'state');
        const snap = await getDoc(addonRef).catch(() => null);
        if (snap?.exists() && Array.isArray(snap.data()?.branches)) {
          currentBranches = snap.data().branches;
        }
      } else if (tenantId === activeBusinessId && Array.isArray(addonDataRef.current?.branches)) {
        currentBranches = addonDataRef.current.branches;
      }

      if (currentBranches.length === 0) {
        currentBranches = [
          {
            id: 'BL0001',
            locationId: 'BL0001',
            name: targetTen.branchName || 'الفرع الرئيسي',
            city: targetTen.country || 'مصر',
            landmark: targetTen.address || 'المقر الرئيسي',
            mobile: targetTen.phone || '',
            email: targetTen.email || '',
            active: true,
          },
        ];
      }

      const cleanId =
        branchRecord.id ||
        branchRecord.locationId ||
        `BL${String(currentBranches.length + 1).padStart(4, '0')}`;
      const cleanRec = {
        ...branchRecord,
        id: cleanId,
        locationId: branchRecord.locationId || cleanId,
        name: branchRecord.name.trim(),
        active: branchRecord.active !== false,
        updatedAt: new Date().toISOString(),
      };
      delete cleanRec.isPrimaryDefault;

      const exists = currentBranches.some((b) => b.id === cleanId);
      const nextBranches = exists
        ? currentBranches.map((b) => (b.id === cleanId ? { ...b, ...cleanRec } : b))
        : [...currentBranches, cleanRec];

      if (authMode === 'firebase' && db) {
        await setDoc(
          doc(db, 'businesses', tenantId, 'addons_data', 'state'),
          { branches: nextBranches },
          { merge: true }
        );
      }
      if (tenantId === activeBusinessId) {
        const nextAddon = { ...(addonDataRef.current || {}), branches: nextBranches };
        addonDataRef.current = nextAddon;
        setAddonData(nextAddon);
        if (authMode !== 'firebase') saveLocal('addonData', nextAddon);
      }
      showToast(
        lang === 'ar'
          ? `تم حفظ بيانات الفرع "${cleanRec.name}" لحساب "${targetTen.businessName || tenantId}"`
          : `Branch "${cleanRec.name}" saved`
      );
      return { ok: true, branches: nextBranches, branch: cleanRec };
    },
    [isSuperAdmin, allTenants, authMode, activeBusinessId, lang]
  );

  const adminRemoveTenantBranch = useCallback(
    async (tenantId, branchId) => {
      if (!isSuperAdmin || !tenantId || !branchId) return { ok: false };
      let currentBranches = [];
      if (authMode === 'firebase' && db) {
        const snap = await getDoc(doc(db, 'businesses', tenantId, 'addons_data', 'state')).catch(() => null);
        if (snap?.exists() && Array.isArray(snap.data()?.branches)) {
          currentBranches = snap.data().branches;
        }
      } else if (tenantId === activeBusinessId && Array.isArray(addonDataRef.current?.branches)) {
        currentBranches = addonDataRef.current.branches;
      }
      if (currentBranches.length <= 1) {
        showToast(lang === 'ar' ? 'لا يمكن حذف الفرع الوحيد للمشترك' : 'Cannot delete the only branch', 'error');
        return { ok: false };
      }
      const nextBranches = currentBranches.filter((b) => b.id !== branchId);
      if (authMode === 'firebase' && db) {
        await setDoc(
          doc(db, 'businesses', tenantId, 'addons_data', 'state'),
          { branches: nextBranches },
          { merge: true }
        );
      }
      if (tenantId === activeBusinessId) {
        const nextAddon = { ...(addonDataRef.current || {}), branches: nextBranches };
        addonDataRef.current = nextAddon;
        setAddonData(nextAddon);
        if (authMode !== 'firebase') saveLocal('addonData', nextAddon);
      }
      showToast(lang === 'ar' ? 'تم حذف الفرع بنجاح' : 'Branch deleted', 'info');
      return { ok: true, branches: nextBranches };
    },
    [isSuperAdmin, authMode, activeBusinessId, lang]
  );

  const adminUpdateTenantStaff = useCallback(
    async (tenantId, staffDoc, patch = {}) => {
      if (!isSuperAdmin || !tenantId || !staffDoc) return { ok: false };
      const staffId = staffDoc.id || staffDoc.uid;
      const uid = staffDoc.uid || staffDoc.id;
      const merged = JSON.parse(
        JSON.stringify({
          ...staffDoc,
          ...patch,
          businessId: tenantId,
          updatedAt: new Date().toISOString(),
        })
      );
      if (authMode === 'firebase' && db) {
        await Promise.all([
          setDoc(doc(db, 'businesses', tenantId, 'staff', staffId), merged, { merge: true }).catch(() => {}),
          uid ? setDoc(doc(db, 'userDirectory', uid), merged, { merge: true }).catch(() => {}) : Promise.resolve(),
        ]);
        const keys = Array.from(
          new Set(
            [merged.username, merged.email, merged.authEmail]
              .map((x) => normalizeLoginIdentifier(x))
              .filter(Boolean)
          )
        );
        for (const k of keys) {
          const scopedDocId = toTenantScopedStaffAliasDocId(tenantId, k);
          if (scopedDocId) {
            await setDoc(
              doc(db, 'publicCustomerPortals', scopedDocId),
              {
                allowLogin: merged.allowLogin !== false,
                active: merged.active !== false,
                branch: merged.branch || '',
                accessAllBranches: merged.accessAllBranches !== false,
                allowedBranches: Array.isArray(merged.allowedBranches) ? merged.allowedBranches : [],
                roleId: merged.roleId || 'role-cashier',
                roleName: merged.roleName || '',
                updatedAt: new Date().toISOString(),
              },
              { merge: true }
            ).catch(() => {});
          }
          const docId = toStaffAliasDocId(k);
          if (docId) {
            await setDoc(
              doc(db, 'publicCustomerPortals', docId),
              {
                allowLogin: merged.allowLogin !== false,
                active: merged.active !== false,
                branch: merged.branch || '',
                accessAllBranches: merged.accessAllBranches !== false,
                allowedBranches: Array.isArray(merged.allowedBranches) ? merged.allowedBranches : [],
                roleId: merged.roleId || 'role-cashier',
                roleName: merged.roleName || '',
                updatedAt: new Date().toISOString(),
              },
              { merge: true }
            ).catch(() => {});
          }
        }
        // Keep tenant workspace roster in sync so suspended/updated staff reflect immediately in Login dropdown
        try {
          const [bizSnap, staffSnap] = await Promise.all([
            getDoc(doc(db, 'businesses', tenantId)),
            getDocs(collection(db, 'businesses', tenantId, 'staff')),
          ]);
          const bizData = bizSnap.exists() ? bizSnap.data() : allTenants.find((x) => x.id === tenantId) || {};
          const staffRows = staffSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
          const rebuilt = buildTenantRosterPayload({
            businessId: tenantId,
            businessSettings: bizData,
            staffList: staffRows,
          });
          if (rebuilt && !rebuilt.isSuperAdmin) {
            await setDoc(doc(db, 'publicCustomerPortals', toWorkspaceRosterDocId(tenantId)), rebuilt, {
              merge: true,
            }).catch(() => {});
          }
        } catch {
          // ignore roster sync error
        }
      } else {
        const list = loadLocal('staffMembers', []) || [];
        saveLocal(
          'staffMembers',
          list.map((s) => (s.id === staffId || s.uid === uid ? merged : s))
        );
        const aliases = loadLocal('staffLoginAliases', []) || [];
        saveLocal(
          'staffLoginAliases',
          aliases.map((a) =>
            a.uid === uid
              ? {
                  ...a,
                  allowLogin: merged.allowLogin !== false,
                  active: merged.active !== false,
                  branch: merged.branch || '',
                  accessAllBranches: merged.accessAllBranches !== false,
                  allowedBranches: Array.isArray(merged.allowedBranches) ? merged.allowedBranches : [],
                }
              : a
          )
        );
      }
      if (tenantId === activeBusinessId) {
        setStaffMembers((prev) => prev.map((s) => (s.id === staffId || s.uid === uid ? merged : s)));
      }
      showToast(lang === 'ar' ? 'تم تحديث حالة وصلاحية الحساب المرتبط بنجاح' : 'Linked account updated');
      return { ok: true, staff: merged };
    },
    [isSuperAdmin, authMode, activeBusinessId, lang]
  );

  const adminRemoveTenantStaff = useCallback(
    async (tenantId, staffDoc) => {
      if (!isSuperAdmin || !tenantId || !staffDoc) return { ok: false };
      const staffId = staffDoc.id || staffDoc.uid;
      const uid = staffDoc.uid || staffDoc.id;
      const keys = [staffDoc.username, staffDoc.email, staffDoc.authEmail]
        .map((x) => normalizeLoginIdentifier(x))
        .filter(Boolean);
      if (authMode === 'firebase' && db) {
        await Promise.all([
          deleteDoc(doc(db, 'businesses', tenantId, 'staff', staffId)).catch(() => {}),
          uid ? deleteDoc(doc(db, 'userDirectory', uid)).catch(() => {}) : Promise.resolve(),
          ...keys
            .map((k) => toTenantScopedStaffAliasDocId(tenantId, k))
            .filter(Boolean)
            .map((docId) => deleteDoc(doc(db, 'publicCustomerPortals', docId)).catch(() => {})),
          ...keys
            .map((k) => toStaffAliasDocId(k))
            .filter(Boolean)
            .map((docId) => deleteDoc(doc(db, 'publicCustomerPortals', docId)).catch(() => {})),
        ]);
        try {
          const [bizSnap, staffSnap] = await Promise.all([
            getDoc(doc(db, 'businesses', tenantId)),
            getDocs(collection(db, 'businesses', tenantId, 'staff')),
          ]);
          const bizData = bizSnap.exists() ? bizSnap.data() : allTenants.find((x) => x.id === tenantId) || {};
          const staffRows = staffSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
          const rebuilt = buildTenantRosterPayload({
            businessId: tenantId,
            businessSettings: bizData,
            staffList: staffRows,
          });
          if (rebuilt && !rebuilt.isSuperAdmin) {
            await setDoc(doc(db, 'publicCustomerPortals', toWorkspaceRosterDocId(tenantId)), rebuilt, {
              merge: true,
            }).catch(() => {});
          }
        } catch {
          // ignore
        }
      } else {
        const list = loadLocal('staffMembers', []) || [];
        saveLocal('staffMembers', list.filter((s) => s.id !== staffId && s.uid !== uid));
      }
      if (tenantId === activeBusinessId) {
        setStaffMembers((prev) => prev.filter((s) => s.id !== staffId && s.uid !== uid));
      }
      showToast(lang === 'ar' ? 'تم حذف الحساب الفرعي المرتبط' : 'Linked account removed', 'info');
      return { ok: true };
    },
    [isSuperAdmin, authMode, activeBusinessId, lang]
  );

  const getDeviceWorkspaces = useCallback(() => {
    const store = loadDeviceWorkspaces();
    const list = Object.values(store.byBusinessId).sort((a, b) =>
      String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
    );
    return { activeBusinessId: store.activeBusinessId, workspaces: list };
  }, []);

  const selectDeviceWorkspace = useCallback((bizId) => {
    const next = setActiveDeviceWorkspaceId(bizId);
    const list = Object.values(next.byBusinessId).sort((a, b) =>
      String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
    );
    return { activeBusinessId: next.activeBusinessId, workspaces: list };
  }, []);

  const removeDeviceWorkspaceById = useCallback((bizId) => {
    const next = removeDeviceWorkspace(bizId);
    const list = Object.values(next.byBusinessId).sort((a, b) =>
      String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
    );
    return { activeBusinessId: next.activeBusinessId, workspaces: list };
  }, []);

  const refreshWorkspaceRoster = useCallback(async (bizId) => {
    if (!bizId) return null;
    if (isFirebaseConfigured && db) {
      const rosterDocId = toWorkspaceRosterDocId(bizId);
      if (rosterDocId) {
        const snap = await getDocFromServer(doc(db, 'publicCustomerPortals', rosterDocId)).catch(() =>
          getDoc(doc(db, 'publicCustomerPortals', rosterDocId)).catch(() => null)
        );
        if (snap?.exists()) {
          const data = snap.data();
          if (data.businessId === bizId) {
            const cleanRoster = {
              ...data,
              businessId: bizId,
              workspaceCode: data.workspaceCode || buildWorkspaceCode(bizId),
              accounts: sanitizeRosterAccounts(bizId, data.accounts),
            };
            saveDeviceWorkspace(cleanRoster, { setActive: false });
            return cleanRoster;
          }
        }
      }
    }
    const localStore = loadDeviceWorkspaces();
    return localStore.byBusinessId[bizId] || null;
  }, []);

  const lookupSubscriberWorkspace = useCallback(async (rawQuery) => {
    const q = String(rawQuery || '').trim();
    if (!q) {
      throw new Error(
        lang === 'ar'
          ? 'أدخل البريد الإلكتروني للمشترك أو رقم الموبايل المسجل أو كود المنشأة.'
          : 'Enter subscriber email, registered phone, or workspace code.'
      );
    }

    // Check locally saved workspaces first strictly matching that identifier
    const localStore = loadDeviceWorkspaces();
    const qNorm = normalizeLoginIdentifier(q);
    const phoneVars = normalizePhoneVariants(q);
    const localMatch = Object.values(localStore.byBusinessId).find(
      (ws) =>
        ws.businessId === q ||
        normalizeLoginIdentifier(ws.workspaceCode) === qNorm ||
        normalizeLoginIdentifier(ws.ownerEmail) === qNorm ||
        phoneVars.some((pv) => normalizePhoneVariants(ws.phone).includes(pv))
    );

    if (isFirebaseConfigured && db) {
      const candidates = Array.from(
        new Set([qNorm, normalizeLoginIdentifier(q.toUpperCase()), ...phoneVars].filter(Boolean))
      );
      let foundBizId = '';

      for (const cand of candidates) {
        const lkDocId = toWorkspaceLookupDocId(cand);
        if (!lkDocId) continue;
        const lkSnap = await getDocFromServer(doc(db, 'publicCustomerPortals', lkDocId)).catch(() => null);
        if (lkSnap?.exists() && lkSnap.data()?.businessId) {
          foundBizId = lkSnap.data().businessId;
          break;
        }
      }

      if (!foundBizId) {
        // Also try direct workspace-roster-<query> in case full UID was entered
        const directRosterId = toWorkspaceRosterDocId(q);
        if (directRosterId) {
          const directSnap = await getDocFromServer(doc(db, 'publicCustomerPortals', directRosterId)).catch(() => null);
          if (directSnap?.exists() && directSnap.data()?.businessId) {
            foundBizId = directSnap.data().businessId;
          }
        }
      }

      if (foundBizId) {
        const rosterSnap = await getDocFromServer(
          doc(db, 'publicCustomerPortals', toWorkspaceRosterDocId(foundBizId))
        ).catch(() => null);
        if (rosterSnap?.exists()) {
          const data = rosterSnap.data();
          const cleanRoster = {
            ...data,
            businessId: foundBizId,
            workspaceCode: data.workspaceCode || buildWorkspaceCode(foundBizId),
            accounts: sanitizeRosterAccounts(foundBizId, data.accounts),
          };
          saveDeviceWorkspace(cleanRoster, { setActive: true });
          return cleanRoster;
        }
      }
    }

    if (localMatch) {
      saveDeviceWorkspace(localMatch, { setActive: true });
      return localMatch;
    }

    throw new Error(
      lang === 'ar'
        ? 'لم يتم العثور على منشأة بهذا البريد أو الموبايل أو الكود (أو لم يسجل مالك المنشأة الدخول على السحابة بعد).'
        : 'No workspace found for this email, phone, or code.'
    );
  }, [lang]);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t,
        user,
        isSuperAdmin,
        isCompanyAdmin,
        hasPermission,
        canExportExcel,
        canImportExcel,
        canResetTools,
        activeBusinessId,
        accountLockState,
        authMode,
        authLoading,
        isFirebaseConfigured,
        firebaseProjectId,
        toast,
        showToast,
        settings,
        products,
        contacts,
        invoices,
        purchases,
        expenses,
        checks,
        roles,
        staffMembers,
        installments,
        addonData,
        plans,
        allTenants,
        subscriptionRequests,
        globalAnnouncement,
        tutorialVideos,
        trialSettings,
        quickLinksConfig,
        trialLabels,
        currencyInfo,
        formatMoney,
        loginWithEmail,
        registerBusiness,
        enterDemoMode,
        logout,
        updateSettings,
        saveProduct,
        removeProduct,
        saveContact,
        removeContact,
        createInvoice,
        updateInvoiceStatus,
        returnInvoice,
        updateInvoice,
        saveInvoice: async (invPayload) => {
          if (!invPayload) return null;
          const exists = invPayload.id && invoices.some((i) => i.id === invPayload.id);
          if (exists) {
            await updateInvoice(invPayload);
            return invPayload;
          }
          return createInvoice(invPayload);
        },
        removeInvoice,
        getCustomerPortalUrl,
        syncPublicCustomerPortal,
        createPurchase,
        savePurchase: createPurchase,
        saveExpense,
        removeExpense,
        saveCheck,
        removeCheck,
        saveRole,
        removeRole,
        createStaffAccount,
        updateStaffAccount,
        removeStaffAccount,
        saveInstallmentPlan,
        collectInstallmentRow,
        settleCustomerDebts,
        removeInstallmentPlan,
        updateAddonData,
        saveAddonRecord,
        removeAddonRecord,
        resetShiftData,
        resetBranchData,
        resetTenantData,
        resetCurrentPageData,
        verifyResetPassword,
        changeOwnPassword,
        toggleModule,
        startModuleTrial,
        checkoutMarketplaceCart,
        requestSubscriptionUpgrade,
        adminUpdateTenantProfile,
        adminUpdateTenantSubscription,
        adminApproveRequest,
        adminRejectRequest,
        adminDeleteRequest,
        adminSavePlans,
        refreshPlatformConfig,
        adminSaveAnnouncement,
        adminSaveTutorials,
        adminSaveTrialSettings,
        adminSaveQuickLinks,
        adminAuthApiUrl,
        adminSaveAdminAuthApiUrl,
        platformEvents: mergedPlatformEvents,
        logPlatformEvent,
        subscriberSessions: mergedSubscriberSessions,
        trackSubscriberPageVisit,
        refreshLiveActivity,
        impersonatedTenant,
        enterSubscriberAccount,
        exitSubscriberAccount,
        adminResetTenantPassword,
        fetchTenantWorkMetrics,
        fetchAllTenantsLinkedAccounts,
        adminSaveTenantBranch,
        adminRemoveTenantBranch,
        adminUpdateTenantStaff,
        adminRemoveTenantStaff,
        currentWorkspaceCode: buildWorkspaceCode(activeBusinessId),
        getDeviceWorkspaces,
        selectDeviceWorkspace,
        removeDeviceWorkspaceById,
        refreshWorkspaceRoster,
        lookupSubscriberWorkspace,
        exportAccountBackup,
        importAccountBackup,
        saveCloudBackupSnapshot,
        listCloudBackupSnapshots,
        deleteCloudBackupSnapshot,
        loadSampleData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
