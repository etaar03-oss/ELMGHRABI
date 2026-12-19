import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Home,
  LayoutGrid,
  TrendingUp,
  ShoppingCart,
  Banknote,
  BookUser,
  Tags,
  Users,
  Wallet,
  BarChart3,
  Settings,
  CreditCard,
  Store,
  ShieldCheck,
  Search,
  ChevronLeft,
  ChevronDown,
  PanelRightClose,
  PanelRightOpen,
  Calculator,
  Plus,
  PlayCircle,
  MessageSquare,
  Bell,
  UserCircle2,
  LogOut,
  Menu,
  X,
  Globe,
  Megaphone,
  ConciergeBell,
  CalendarClock,
  CalendarCheck2,
  QrCode,
  Clock,
  Wrench,
  PlusCircle,
  Mail,
  ShoppingBag,
  CheckCircle2,
  Volume2,
  VolumeX,
  Cog,
  Dumbbell,
  ChefHat,
  UserPlus,
  AlertTriangle,
  Activity,
  Phone,
  ArrowRight,
  ArrowLeft,
  Building2,
  Sun,
  RotateCcw,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MARKETPLACE_MODULES } from '../data/seedData';
import { HowToStartWidget } from './HowToStartWidget';
import { playNotifySound, playSaveSound, isSoundEnabled, setSoundEnabled } from '../utils/soundEffects';
import { getPlanAccessContext, REALESTATE_SUBPAGES, SOLAR_SUBPAGES } from '../utils/planAccess';
import { safeEvaluateArithmetic } from '../utils/safeHtml';
import { getPageResetScope } from '../utils/resetTools';

export function AppShell({
  activeTab,
  onSelectTab,
  onNavigate,
  tabHistory = [],
  onGoBack = null,
  onJumpHistory = null,
  pageTitles = {},
  children,
}) {
  const {
    lang,
    setLang,
    t,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    settings,
    plans,
    products,
    invoices,
    expenses,
    checks,
    installments,
    allTenants,
    platformEvents,
    addonData,
    subscriptionRequests,
    globalAnnouncement,
    saveAddonRecord,
    showToast,
    formatMoney,
    logout,
    impersonatedTenant,
    exitSubscriberAccount,
    activeBusinessId,
    resetCurrentPageData,
    resetTenantData,
    verifyResetPassword,
    changeOwnPassword,
    toast,
  } = useApp();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [openGroups, setOpenGroups] = useState({});
  const [addonSectionOpen, setAddonSectionOpen] = useState(false);

  // Top bar popovers & dynamic module modals
  const [showCalc, setShowCalc] = useState(false);
  const [calcExpr, setCalcExpr] = useState('');
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [showSyncApps, setShowSyncApps] = useState(false);
  const [showCalHelp, setShowCalHelp] = useState(false);
  const [showClockModal, setShowClockModal] = useState(false);
  const [clockNote, setClockNote] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showBellMenu, setShowBellMenu] = useState(false);
  const [bellTab, setBellTab] = useState('all'); // 'all' | 'platform' | 'store' | 'ops'
  const bellWrapRef = useRef(null);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const prevBellCountRef = useRef(null);
  const [showProfitModal, setShowProfitModal] = useState(false);
  const [showAdminPageResetModal, setShowAdminPageResetModal] = useState(false);
  const [adminResetBusy, setAdminResetBusy] = useState(false);
  const [adminResetPwd, setAdminResetPwd] = useState('');
  const [adminResetErr, setAdminResetErr] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pwdForm, setPwdForm] = useState({ current: '', next: '', confirm: '' });
  const [pwdShow, setPwdShow] = useState({ current: false, next: false, confirm: false });
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdErr, setPwdErr] = useState('');

  // Close all open sidebar menus, accordions, search, popovers, and modals whenever returning to Home ('index')
  useEffect(() => {
    if (activeTab === 'index') {
      setOpenGroups({});
      setAddonSectionOpen(false);
      setMenuSearch('');
      setMobileOpen(false);
      setShowCalc(false);
      setShowQuickCreate(false);
      setShowSyncApps(false);
      setShowCalHelp(false);
      setShowClockModal(false);
      setShowUserMenu(false);
      setShowBellMenu(false);
      setShowProfitModal(false);
      setShowPasswordModal(false);
    }
  }, [activeTab]);

  const pendingReqs = useMemo(
    () => subscriptionRequests.filter((r) => r.status === 'pending'),
    [subscriptionRequests]
  );
  const pendingReqCount = pendingReqs.length;
  const trialRegistrations = useMemo(() => {
    if (!isSuperAdmin) return [];
    return (allTenants || [])
      .filter((ten) => {
        const em = String(ten?.email || '').toLowerCase();
        if (ten?.isSuperAdmin || em === 'etaar03@gmail.com' || em === 'admin@elmghrabi.com') return false;
        const sub = ten?.subscription || {};
        return sub.status !== 'active' && !sub.convertedFromTrial && !sub.subscribedVia;
      })
      .sort((a, b) =>
        String(b.registeredAt || b.createdAt || b.subscription?.startDate || '').localeCompare(
          String(a.registeredAt || a.createdAt || a.subscription?.startDate || '')
        )
      );
  }, [isSuperAdmin, allTenants]);

  const recentPlatformEvents = useMemo(
    () => (isSuperAdmin ? (platformEvents || []).slice(0, 15) : []),
    [isSuperAdmin, platformEvents]
  );

  const lowStockAlerts = useMemo(
    () =>
      (products || []).filter(
        (p) => p.manageStock !== false && Number(p.stock || 0) <= Number(p.minStock ?? 5) && Number(p.stock || 0) < 9000
      ),
    [products]
  );
  const expiringProductAlerts = useMemo(() => {
    const plus30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    return (products || []).filter((p) => p.expiryDate && p.expiryDate <= plus30);
  }, [products]);
  const dueCheckAlerts = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return (checks || []).filter(
      (c) => c.status !== 'محصل' && c.status !== 'collected' && c.status !== 'مرتجع' && c.dueDate && c.dueDate <= today
    );
  }, [checks]);
  const dueInstallmentAlerts = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const due = [];
    (installments || []).forEach((pl) => {
      (pl.schedule || []).forEach((row) => {
        if (row.status !== 'paid' && row.dueDate && row.dueDate <= today) {
          due.push({ id: `${pl.id}-${row.num || row.dueDate}`, customerName: pl.customerName, dueDate: row.dueDate, amount: row.amount });
        }
      });
    });
    return due;
  }, [installments]);

  const storeMessages = useMemo(() => addonData?.store_messages || [], [addonData?.store_messages]);
  const storeOrders = useMemo(() => addonData?.store_orders || [], [addonData?.store_orders]);
  const unreadStoreMsgs = useMemo(
    () => storeMessages.filter((m) => (m.status || 'جديد') === 'جديد'),
    [storeMessages]
  );
  const newStoreOrders = useMemo(
    () => storeOrders.filter((o) => (o.status || 'تم الطلب') === 'تم الطلب'),
    [storeOrders]
  );
  const customerSubNotifs = useMemo(
    () => (isSuperAdmin ? [] : subscriptionRequests.filter((r) => r.status === 'approved' || r.status === 'rejected')),
    [isSuperAdmin, subscriptionRequests]
  );

  // Per-item signature keys so reading from Bell clears the red badge, and ANY new registration/request/event/alert lights it up again
  const activeBellKeys = useMemo(() => {
    const keys = [];
    unreadStoreMsgs.forEach((m) => keys.push(`msg:${m.id}:${m.updatedAt || m.date || ''}:${m.status || ''}`));
    newStoreOrders.forEach((o) => keys.push(`ord:${o.id}:${o.updatedAt || o.date || ''}:${o.status || ''}`));
    lowStockAlerts.slice(0, 15).forEach((p) => keys.push(`low:${p.id}:${p.stock}`));
    expiringProductAlerts.slice(0, 10).forEach((p) => keys.push(`exp:${p.id}:${p.expiryDate}`));
    dueCheckAlerts.slice(0, 10).forEach((c) => keys.push(`chk:${c.id}:${c.dueDate}`));
    dueInstallmentAlerts.slice(0, 10).forEach((it) => keys.push(`inst:${it.id}`));
    if (isSuperAdmin) {
      pendingReqs.forEach((r) => keys.push(`req:${r.id}:${r.status}`));
      trialRegistrations.forEach((ten) => keys.push(`trial:${ten.id}:${ten.registeredAt || ten.createdAt || ten.subscription?.startDate || ''}`));
      recentPlatformEvents.forEach((ev) => keys.push(`pev:${ev.id}`));
    } else {
      customerSubNotifs.forEach((r) => keys.push(`sub:${r.id}:${r.status}:${r.approvedAt || ''}`));
      if (globalAnnouncement) keys.push(`ann:${globalAnnouncement}`);
    }
    return keys;
  }, [
    unreadStoreMsgs,
    newStoreOrders,
    lowStockAlerts,
    expiringProductAlerts,
    dueCheckAlerts,
    dueInstallmentAlerts,
    isSuperAdmin,
    pendingReqs,
    trialRegistrations,
    recentPlatformEvents,
    customerSubNotifs,
    globalAnnouncement,
  ]);

  const seenBellStorageKey = `elmghrabi_seen_bell_${user?.uid || 'guest'}`;
  const [seenBellKeys, setSeenBellKeys] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`elmghrabi_seen_bell_${user?.uid || 'guest'}`) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(seenBellStorageKey) || '[]');
      setSeenBellKeys(Array.isArray(saved) ? saved : []);
    } catch {
      setSeenBellKeys([]);
    }
  }, [seenBellStorageKey]);

  const unreadBellCount = useMemo(
    () => activeBellKeys.filter((k) => !seenBellKeys.includes(k)).length,
    [activeBellKeys, seenBellKeys]
  );

  useEffect(() => {
    if (prevBellCountRef.current === null) {
      prevBellCountRef.current = unreadBellCount;
      return;
    }
    if (unreadBellCount > prevBellCountRef.current) {
      playNotifySound();
    }
    prevBellCountRef.current = unreadBellCount;
  }, [unreadBellCount]);

  useEffect(() => {
    const onToggleSound = (e) => setSoundOn(Boolean(e?.detail));
    window.addEventListener('elmghrabi-sound-toggle', onToggleSound);
    return () => window.removeEventListener('elmghrabi-sound-toggle', onToggleSound);
  }, []);

  const openAdminRequestsSection = (targetTab = 'requests') => {
    setShowBellMenu(false);
    try {
      localStorage.setItem('elmghrabi_admin_initial_tab', targetTab);
    } catch {
      // ignore
    }
    onSelectTab('superadmin');
    window.dispatchEvent(new CustomEvent('elmghrabi-admin-tab', { detail: targetTab }));
  };

  const markBellAllRead = () => {
    const merged = Array.from(new Set([...seenBellKeys, ...activeBellKeys])).slice(-200);
    setSeenBellKeys(merged);
    try {
      localStorage.setItem(seenBellStorageKey, JSON.stringify(merged));
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!showBellMenu) return undefined;
    const onPointerDown = (e) => {
      if (bellWrapRef.current?.contains(e.target)) return;
      setShowBellMenu(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowBellMenu(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showBellMenu]);

  const openStoreSection = (subTab) => {
    setShowBellMenu(false);
    try {
      localStorage.setItem('elmghrabi_store_initial_tab', subTab);
    } catch {
      // ignore
    }
    onSelectTab('addon-ecommerce');
    window.dispatchEvent(new CustomEvent('elmghrabi-store-tab', { detail: subTab }));
  };

  const todayStr = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
  const todayIso = new Date().toISOString().slice(0, 10);
  const todaySales = invoices
    .filter((i) => i.date === todayIso)
    .reduce((s, i) => s + Number(i.total || 0), 0);
  const todayExpenses = expenses
    .filter((e) => e.date === todayIso)
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  // Accordion behavior: opening a group automatically closes any previously open group
  const toggleGroup = (id) =>
    setOpenGroups((prev) => (prev[id] ? {} : { [id]: true }));

  // Plan + Per-Account + Per-Role Permission Check + Trial Sector Focus Mode
  const planAccess = useMemo(
    () => getPlanAccessContext({ settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission }),
    [settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission]
  );
  const {
    activePlanObj,
    effectiveAllowedModules,
    effectiveRestrictedGroups: restrictedGroups,
    sectorFocus,
    isModuleAllowed,
    isGroupAllowed,
    checkTabAccess,
  } = planAccess;

  // EXACT 1-to-1 Cash Cloud RTL Sidebar Structure (All 14 groups + 74 sub-items + Super Admin)
  const sidebarSections = useMemo(
    () => [
      {
        section: null,
        items: [
          { id: 'index', icon: Home, label: t('الرئيسية', 'Home') },
          { id: 'dashboard', icon: LayoutGrid, label: t('لوحة المتابعة', 'Dashboard') },
        ],
      },
      {
        section: t('التشغيل', 'Operations'),
        items: [
          {
            id: 'group-sales',
            icon: TrendingUp,
            label: t('المبيعات', 'Sales'),
            children: [
              { id: 'sales-create', label: t('اضافة مبيعات', 'Add Sale') },
              { id: 'sales', label: t('كل المبيعات', 'All Sales') },
              { id: 'pos-register', label: t('إدارة وتقرير الشيفتات', 'Shifts & POS Register') },
              { id: 'pos', label: t('الكاشير', 'POS') },
              { id: 'pos-terminals', label: t('نقاط البيع السريعة (POS)', 'POS Terminals') },
              ...(settings?.toggles?.mod_kitchen !== false
                ? [{ id: 'kitchen', label: t('شاشة المطبخ (المطعم)', 'Kitchen') }]
                : []),
              { id: 'quotations', label: t('عروض الاسعار', 'Quotations') },
              { id: 'sell-return', label: t('مرجع المبيعات', 'Sales Return') },
              { id: 'shipments', label: t('الشحن والتوصيل', 'Shipments') },
              { id: 'discounts', label: t('خصومات ترويجية', 'Discounts') },
              { id: 'import-sales', label: t('استيراد بيانات المبيعات', 'Import Sales') },
              { id: 'product-sell-report', label: t('تقرير المبيعات مفصل', 'Detailed Sales Report') },
            ],
          },
          {
            id: 'group-purchases',
            icon: ShoppingCart,
            label: t('المشتريات', 'Purchases'),
            children: [
              { id: 'purchases-create', label: t('اضافة مشتريات', 'Add Purchase') },
              { id: 'purchase-requisition', label: t('طلب شراء', 'Purchase Requisition') },
              { id: 'purchase-order', label: t('طلبية الشراء', 'Purchase Order') },
              { id: 'purchases', label: t('كل المشتريات', 'All Purchases') },
              { id: 'purchase-return', label: t('مرجع المشتريات', 'Purchase Return') },
              { id: 'product-purchase-report', label: t('تقرير المشتريات', 'Purchases Report') },
            ],
          },
          {
            id: 'group-expenses',
            icon: Banknote,
            label: t('المصاريف', 'Expenses'),
            children: [
              { id: 'expenses', label: t('قائمة المصاريف', 'Expenses List') },
              { id: 'expenses-create', label: t('اضافة مصروف', 'Add Expense') },
              { id: 'expense-categories', label: t('فئات المصاريف', 'Expense Categories') },
              { id: 'expense-report', label: t('تقرير المصاريف', 'Expenses Report') },
            ],
          },
          {
            id: 'group-contacts',
            icon: BookUser,
            label: t('الموردين والعملاء', 'Contacts'),
            children: [
              { id: 'contacts-suppliers', label: t('الموردين', 'Suppliers') },
              { id: 'contacts-customers', label: t('العملاء', 'Customers') },
              { id: 'customer-groups', label: t('مجموعات العملاء', 'Customer Groups') },
              { id: 'contacts-report', label: t('تقرير الموردين والعملاء', 'Contacts Report') },
              { id: 'import-contacts', label: t('استيراد العملاء والموردين', 'Import Contacts') },
            ],
          },
        ],
      },
      {
        section: t('المخزون', 'Inventory'),
        items: [
          {
            id: 'group-products',
            icon: Tags,
            label: t('الأصناف', 'Products'),
            children: [
              { id: 'products-create', label: t('اضافة صنف', 'Add Product') },
              { id: 'products', label: t('كل الاصناف', 'All Products') },
              { id: 'stock-transfers', label: t('نقل مخزني', 'Stock Transfers') },
              { id: 'stock-adjustments', label: t('المخزون التالف', 'Damaged Stock') },
              { id: 'barcode-labels', label: t('طباعة الملصقات', 'Print Labels') },
              { id: 'units', label: t('وحدات الاصناف', 'Units') },
              { id: 'categories', label: t('مجموعات الاصناف', 'Categories') },
              { id: 'price-update', label: t('تحديث الأسعار', 'Update Prices') },
              { id: 'price-groups', label: t('مجموعات الأسعار', 'Price Groups') },
              { id: 'brands', label: t('ماركات الاصناف', 'Brands') },
              { id: 'import-products', label: t('استيراد بيانات الاصناف', 'Import Products') },
              { id: 'import-opening-stock', label: t('استيراد كميات افتتاحية', 'Import Opening Stock') },
            ],
          },
          ...(isModuleAllowed('manufacturing')
            ? [{ id: 'addon-manufacturing', icon: Cog, label: t('التصنيع', 'Manufacturing') }]
            : []),
        ],
      },
      {
        section: t('الإدارة', 'Management'),
        items: [
          {
            id: 'group-users',
            icon: Users,
            label: t('المستخدمين', 'Users'),
            children: [
              { id: 'users', label: t('الموظفين', 'Employees') },
              ...(isModuleAllowed('hr')
                ? [{ id: 'hr-payroll', label: t('الرواتب والقبض والسلف والحضور', 'HR & Payroll') }]
                : []),
              { id: 'sales-commission-agents', label: t('مندوبي المبيعات', 'Sales Agents') },
              { id: 'roles', label: t('الادوار والصلاحيات', 'Roles & Permissions') },
              { id: 'pos-register', label: t('تقرير حركة الشيفتات والمناوبات', 'Shifts & Staff Register') },
              { id: 'sales-rep-report', label: t('تقرير مندوبي المبيعات', 'Sales Rep Report') },
            ],
          },
          {
            id: 'group-accounts',
            icon: Wallet,
            label: t('إدارة الحسابات', 'Accounting'),
            children: [
              { id: 'treasury', label: t('الخزينة والتوريدات', 'Treasury & Remittances') },
              { id: 'treasury-report', label: t('تقرير توريدات وتصفية الموظفين', 'Staff Treasury Settlement') },
              { id: 'accounts-chart', label: t('عرض قائمة الحسابات', 'Chart of Accounts') },
              { id: 'profit-loss', label: t('الدخل (الربح / الخسارة)', 'Profit & Loss') },
              { id: 'trading-report', label: t('تقرير المتاجرة', 'Trading Report') },
              { id: 'trial-balance', label: t('ميزان المراجعة', 'Trial Balance') },
              { id: 'cash-flow', label: t('التدفق النقدي', 'Cash Flow') },
              { id: 'balance-sheet', label: t('المركز المالي', 'Balance Sheet') },
              { id: 'vouchers', label: t('السندات', 'Vouchers') },
              { id: 'account-movements', label: t('حركة الحسابات', 'Account Movements') },
              { id: 'cheques', label: t('الشيكات', 'Checks') },
              { id: 'equity-partners', label: t('الشركاء', 'Partners') },
            ],
          },
          {
            id: 'group-reports',
            icon: BarChart3,
            label: t('تقارير إضافية', 'Reports'),
            children: [
              { id: 'stock-report', label: t('تقرير المخزون', 'Stock Report') },
              { id: 'stock-adjustment-report', label: t('تقرير الجرد المخزني', 'Stock Adjustment Report') },
              { id: 'trending-products', label: t('الاصناف الشائعة', 'Trending Products') },
              { id: 'items-report', label: t('تقرير حركة الاصناف', 'Items Movement') },
              { id: 'purchase-payments-report', label: t('تقرير المدفوعات', 'Payments Report') },
              { id: 'sell-payments-report', label: t('تقرير المقبوضات', 'Receipts Report') },
              { id: 'customer-group-report', label: t('تقرير مجموعات العملاء', 'Customer Groups Report') },
              { id: 'tax-report', label: t('تقرير وملخص الضريبة', 'Tax Summary Report') },
              { id: 'audit-report', label: t('تقرير الموظفين والقبض والصرف والجرد', 'Staff, Cash & Audit Report') },
              { id: 'service-staff-report', label: t('تقرير موظفي الخدمة والأجنحة', 'Service Staff Report') },
              { id: 'activity-log', label: t('سجل نشاطات الموظفين', 'Activity Log') },
            ],
          },
        ],
      },
      {
        section: t('النظام', 'System'),
        items: [
          {
            id: 'group-settings',
            icon: Settings,
            label: t('الإعدادات', 'Settings'),
            children: [
              { id: 'settings', label: t('الإعدادات الرئيسية', 'Main Settings') },
              ...(isModuleAllowed('multi_branches')
                ? [{ id: 'branches', label: t('فروع (مخازن)', 'Branches & Warehouses') }]
                : []),
              { id: 'invoice-schemes', label: t('شكل الفاتورة', 'Invoice Schemes') },
              { id: 'barcodes', label: t('إعدادات الباركود', 'Barcode Settings') },
              ...(isModuleAllowed('multi_printers')
                ? [{ id: 'printers', label: t('طابعات الايصالات', 'Receipt Printers') }]
                : []),
              { id: 'tax-rates', label: t('معدلات الضرائب', 'Tax Rates') },
              { id: 'notification-templates', label: t('نماذج الإشعارات', 'Notification Templates') },
            ],
          },
          { id: 'subscription', icon: CreditCard, label: t('الاشتراك', 'Subscription') },
          { id: 'apps', icon: Store, label: t('سوق الإضافات', 'Marketplace') },
        ],
      },
      {
        section: t('موديولات مضافة', 'Add-on Modules'),
        sectionId: 'section-addons',
        collapsible: true,
        items: [
          ...MARKETPLACE_MODULES.filter((mod) => {
            if (
              mod.id === 'emenu' ||
              mod.id === 'bookings' ||
              mod.id === 'hr' ||
              mod.id === 'multi_branches' ||
              mod.id === 'multi_printers' ||
              mod.id === 'installments' ||
              mod.id === 'treasury' ||
              mod.id === 'manufacturing' ||
              mod.id === 'gym' ||
              mod.id === 'realestate' ||
              mod.id === 'solar'
            ) {
              return false;
            }
            return isModuleAllowed(mod.id);
          }).map((mod) => ({
            id: `addon-${mod.id}`,
            icon: Store,
            label: mod.nameAr,
          })),
          ...(isModuleAllowed('installments')
            ? [
                {
                  id: 'group-installments',
                  icon: CalendarClock,
                  label: t('إدارة الأقساط', 'Installments Management'),
                  children: [
                    { id: 'installment-plans', label: t('خطط الأقساط', 'Installment Plans') },
                    { id: 'installment-sells', label: t('كل المبيعات', 'Installment Sales') },
                    { id: 'installment-customers', label: t('عملاء التقسيط', 'Installment Customers') },
                    { id: 'installments', label: t('كشف الأقساط', 'Installments Sheet') },
                    { id: 'installment-debts', label: t('سداد الديون', 'Debt Settlement') },
                    { id: 'installment-report', label: t('تقرير اجمالي', 'Installments Summary Report') },
                  ],
                },
              ]
            : []),
          ...(isModuleAllowed('hr')
            ? [{ id: 'hr-payroll', icon: Users, label: t('شؤون الموظفين والرواتب (HR)', 'HR & Payroll') }]
            : []),
          ...(isModuleAllowed('bookings')
            ? [{ id: 'bookings', icon: CalendarCheck2, label: t('حجوزات', 'Bookings') }]
            : []),
          ...(isModuleAllowed('gym')
            ? [{ id: 'addon-gym', icon: Dumbbell, label: t('إدارة الجيم والاشتراكات', 'Gym Management') }]
            : []),
          ...(isModuleAllowed('realestate')
            ? [
                {
                  id: 'group-realestate',
                  icon: Building2,
                  label: t('إدارة العقارات', 'Real Estate'),
                  children: REALESTATE_SUBPAGES.map((sp) => ({
                    id: sp.id,
                    label: t(sp.labelAr, sp.labelEn),
                  })),
                },
              ]
            : []),
          ...(isModuleAllowed('solar')
            ? [
                {
                  id: 'group-solar',
                  icon: Sun,
                  label: t('الطاقة الشمسية', 'Solar Energy'),
                  children: SOLAR_SUBPAGES.map((sp) => ({
                    id: sp.id,
                    label: t(sp.labelAr, sp.labelEn),
                  })),
                },
              ]
            : []),
          ...(isModuleAllowed('emenu')
            ? [{ id: 'emenu', icon: QrCode, label: t('المنيو الإلكتروني', 'Digital Menu') }]
            : []),
          ...(settings?.toggles?.mod_tables !== false && isGroupAllowed('group-settings')
            ? [{ id: 'tables', icon: LayoutGrid, label: t('الطاولات والأجنحة', 'Tables & Suites') }]
            : []),
          ...(settings?.toggles?.mod_modifiers !== false && isGroupAllowed('group-products')
            ? [{ id: 'modifiers', icon: ChefHat, label: t('منتجات إضافية (إضافات)', 'Modifiers') }]
            : []),
          ...(isGroupAllowed('group-settings')
            ? [{ id: 'types-of-service', icon: ConciergeBell, label: t('خدمات إضافية', 'Types of Service') }]
            : []),
        ],
      },
      ...(isSuperAdmin
        ? [
            {
              section: t('إدارة المنصة (المدير العام)', 'Super Admin'),
              items: [
                {
                  id: 'superadmin',
                  icon: ShieldCheck,
                  label: t('لوحة المدير العام', 'Super Admin Panel'),
                  badge: pendingReqCount > 0 ? pendingReqCount : null,
                },
                {
                  id: 'subscriber-activity',
                  icon: Activity,
                  label: t('نشاط المشتركين وساعات الدخول', 'Subscribers Activity & Hours'),
                },
              ],
            },
          ]
        : []),
    ],
    [
      t,
      isSuperAdmin,
      isCompanyAdmin,
      hasPermission,
      user?.roleId,
      user?.roleName,
      pendingReqCount,
      effectiveAllowedModules,
      restrictedGroups,
      settings.subscription?.moduleTrials,
      settings.subscription?.planId,
      settings.subscription?.realestatePages,
      settings.realestateConfig,
      settings.subscription?.solarPages,
      settings.solarConfig,
      settings.activeSector,
      settings.toggles,
      plans,
    ]
  );

  const handleCalcPress = (key) => {
    if (key === 'AC') return setCalcExpr('');
    if (key === 'CE') return setCalcExpr((p) => p.slice(0, -1));
    if (key === '=') {
      const res = safeEvaluateArithmetic(calcExpr);
      setCalcExpr(Number.isFinite(res) ? String(Math.round(res * 1000) / 1000) : 'Error');
      return;
    }
    setCalcExpr((p) => (p === 'Error' ? key : p + key));
  };

  const handleLogout = async () => {
    setShowUserMenu(false);
    await logout();
    onNavigate('login');
  };

  const renderSidebarBody = (isMobile = false) => (
    <div className="flex flex-col h-full bg-white">
      {/* Emerald Brand Strip matching Cash Cloud screenshot */}
      <div className="h-14 px-4 bg-[#05b874] text-white flex items-center justify-between shrink-0">
        <button
          onClick={() => {
            setOpenGroups({});
            setAddonSectionOpen(false);
            setMenuSearch('');
            onSelectTab('index');
            if (isMobile) setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 font-black text-base tracking-tight cursor-pointer truncate"
        >
          <span className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
            <LayoutGrid className="w-4 h-4 text-white" />
          </span>
          {(!sidebarCollapsed || isMobile) && (
            <span className="truncate">{settings.businessName || 'ELMGHRABI'}</span>
          )}
        </button>
        {isMobile && (
          <button onClick={() => setMobileOpen(false)} className="p-1 rounded-lg hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Sidebar Search Input */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="p-3 border-b border-slate-100">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder={t('بحث في القائمة...', 'Search menu...')}
              className="w-full ps-8 pe-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs outline-none focus:border-emerald-500 focus:bg-white transition"
            />
          </div>
        </div>
      )}

      {/* Navigation Tree */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-3">
        {sectorFocus && (!sidebarCollapsed || isMobile) && (
          <div className="mx-1 mb-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] flex items-center justify-between gap-1.5">
            <span className="font-black text-emerald-800 truncate">
              {sectorFocus.icon || '🏪'} {t('إلزاميات:', 'Sector:')} {sectorFocus.name}
            </span>
          </div>
        )}
        {sidebarSections.map((group, gIdx) => {
          const q = menuSearch.trim().toLowerCase();
          const visibleItems = group.items
            .map((item) => {
              if (item.id === 'superadmin') return isSuperAdmin ? item : null;
              if (item.children?.length) {
                if (item.id.startsWith('group-') && !isGroupAllowed(item.id)) return null;
                const allowedChildren = item.children.filter((c) => checkTabAccess(c.id).allowed);
                if (allowedChildren.length === 0) return null;
                const filteredChildren = q
                  ? allowedChildren.filter(
                      (c) =>
                        c.label.toLowerCase().includes(q) ||
                        item.label.toLowerCase().includes(q)
                    )
                  : allowedChildren;
                if (q && filteredChildren.length === 0 && !item.label.toLowerCase().includes(q)) {
                  return null;
                }
                return { ...item, children: q ? filteredChildren : allowedChildren };
              }
              if (!checkTabAccess(item.id).allowed) return null;
              if (q && !item.label.toLowerCase().includes(q)) return null;
              return item;
            })
            .filter(Boolean);
          if (visibleItems.length === 0) return null;
          const isAddonActiveInside =
            Boolean(group.collapsible) &&
            visibleItems.some(
              (it) =>
                it.id === activeTab ||
                (Array.isArray(it.children) && it.children.some((c) => c.id === activeTab))
            );
          const isSectionOpen = !group.collapsible || Boolean(q) || addonSectionOpen || isAddonActiveInside;

          return (
            <div key={gIdx} className="space-y-1">
              {group.section && (!sidebarCollapsed || isMobile) && (
                group.collapsible ? (
                  <button
                    type="button"
                    onClick={() => setAddonSectionOpen((v) => !v)}
                    className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-extrabold transition cursor-pointer ${
                      isSectionOpen
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'text-emerald-700 hover:bg-emerald-50/70 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Store className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span className="truncate">{group.section}</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                        {visibleItems.length}
                      </span>
                    </span>
                    {isSectionOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                ) : (
                  <div className="px-2.5 pt-2 pb-1 flex items-center gap-2">
                    <span className="text-[11px] font-extrabold text-emerald-600 whitespace-nowrap">
                      {group.section}
                    </span>
                    <span className="h-px flex-1 bg-slate-100" />
                  </div>
                )
              )}

              {(isSectionOpen || (sidebarCollapsed && !isMobile)) && (
                <div className={group.collapsible && (!sidebarCollapsed || isMobile) ? 'ps-2 space-y-1 border-s-2 border-emerald-100 ms-2.5' : 'space-y-1'}>
                  {visibleItems.map((item) => {
                const hasChildren = Boolean(item.children?.length);
                const isGroupOpen = openGroups[item.id] || Boolean(q);
                const isActive =
                  activeTab === item.id ||
                  (hasChildren && item.children.some((c) => c.id === activeTab));

                return (
                  <div key={item.id}>
                    <button
                      onClick={() => {
                        if (hasChildren) {
                          if (sidebarCollapsed && !isMobile) {
                            onSelectTab(item.children[0].id);
                          } else {
                            toggleGroup(item.id);
                          }
                        } else {
                          setOpenGroups({});
                          if (item.id === 'index') {
                            setAddonSectionOpen(false);
                            setMenuSearch('');
                            setShowCalc(false);
                            setShowQuickCreate(false);
                            setShowSyncApps(false);
                            setShowCalHelp(false);
                            setShowClockModal(false);
                            setShowUserMenu(false);
                            setShowBellMenu(false);
                            setShowProfitModal(false);
                          }
                          onSelectTab(item.id);
                          if (isMobile) setMobileOpen(false);
                        }
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold transition cursor-pointer ${
                        activeTab === item.id
                          ? 'gradient-brand-rtl text-white shadow-md shadow-blue-500/20'
                          : isActive
                          ? 'bg-blue-50/80 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-100/80'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <item.icon
                          className={`w-4 h-4 shrink-0 ${
                            activeTab === item.id ? 'text-white' : 'text-slate-500'
                          }`}
                        />
                        {(!sidebarCollapsed || isMobile) && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </span>
                      {(!sidebarCollapsed || isMobile) && (
                        <span className="flex items-center gap-1.5 shrink-0">
                          {item.badge && (
                            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                              {item.badge}
                            </span>
                          )}
                          {hasChildren &&
                            (isGroupOpen ? (
                              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                            ) : (
                              <ChevronLeft className="w-3.5 h-3.5 opacity-60" />
                            ))}
                        </span>
                      )}
                    </button>

                    {hasChildren && isGroupOpen && (!sidebarCollapsed || isMobile) && (
                      <div className="mt-1 ms-4 ps-3 border-s border-slate-200/80 space-y-0.5">
                        {item.children.map((child, cIdx) => {
                          const childActive = activeTab === child.id;
                          return (
                            <button
                              key={`${child.id}-${cIdx}`}
                              onClick={() => {
                                onSelectTab(child.id);
                                if (isMobile) setMobileOpen(false);
                              }}
                              className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                                childActive
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  childActive ? 'bg-blue-600' : 'bg-emerald-500'
                                }`}
                              />
                              <span className="truncate">{child.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#f4f7fa] flex">
      {/* Desktop Fixed Right RTL Sidebar */}
      <aside
        className={`hidden lg:block sticky top-0 h-dvh border-e border-slate-200/90 shadow-xs transition-all duration-200 shrink-0 no-print z-40 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[82vw] h-full shadow-2xl z-10">
            {renderSidebarBody(true)}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 w-full max-w-full pb-24 lg:pb-0">
        {/* Exact Cash Cloud Emerald-to-Blue Gradient Top Header Bar */}
        <header className="min-h-14 gradient-brand-rtl text-white sticky top-0 z-30 px-2 sm:px-5 pt-[env(safe-area-inset-top)] flex items-center justify-between gap-1 sm:gap-2 max-w-full shadow-sm no-print">
          {/* Right Controls (RTL start) */}
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer shrink-0"
              title="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden lg:inline-flex p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              title={t('طي / توسيع القائمة', 'Toggle Sidebar')}
            >
              {sidebarCollapsed ? (
                <PanelRightOpen className="w-4 h-4" />
              ) : (
                <PanelRightClose className="w-4 h-4" />
              )}
            </button>

            {/* Sequential Smart Back Button in Top Bar */}
            {(tabHistory.length > 0 || activeTab !== 'index') && onGoBack && (() => {
              const prevTabId = tabHistory.length > 0 ? tabHistory[tabHistory.length - 1] : 'index';
              const prevEntry = pageTitles[prevTabId];
              const prevLabel = prevEntry ? (lang === 'ar' ? prevEntry[0] : prevEntry[1]) : t('الرئيسية', 'Home');
              return (
                <button
                  type="button"
                  onClick={onGoBack}
                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-black cursor-pointer shrink-0 transition"
                  title={t(`رجوع إلى: ${prevLabel}`, `Back to: ${prevLabel}`)}
                >
                  {lang === 'ar' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                  <span className="hidden sm:inline">{t('رجوع', 'Back')}</span>
                </button>
              );
            })()}

            {/* 1. Synced Apps Grid Dropdown (التطبيقات المتزامنة) */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => { setShowSyncApps((p) => !p); setShowCalHelp(false); setShowCalc(false); setShowQuickCreate(false); }}
                className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
                title={t('التطبيقات المتزامنة', 'Synced Apps')}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              {showSyncApps && (
                <div className="absolute top-11 start-0 w-48 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 text-xs font-bold space-y-1">
                  <div className="px-2.5 py-1 text-[10px] font-black text-slate-400">{t('التطبيقات المتزامنة', 'Synced Apps')}</div>
                  {['Windows', 'Mac', 'Android', 'IOS'].map((os) => (
                    <button
                      key={os}
                      onClick={() => { setShowSyncApps(false); showToast(t(`تطبيق المغربي كلاود متوافق مع ${os} — يمكنك التثبيت من المتصفح`, `ELMGHRABI works on ${os}`)); }}
                      className="w-full text-start px-3 py-1.5 rounded-xl hover:bg-blue-50 text-slate-700 cursor-pointer"
                    >
                      💻 {os}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. DYNAMIC HR Clock-In / Clock-Out Button (ساعة الدخول) */}
            {(isSuperAdmin || (settings.subscription?.enabledModules || []).includes('hr') || isModuleAllowed('hr')) && (
              <button
                onClick={() => setShowClockModal(true)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition cursor-pointer"
                title={t('ساعة الدخول / تسجيل الحضور والانصراف', 'Clock In / Out')}
              >
                <Clock className="w-4 h-4" />
              </button>
            )}

            {/* 3. DYNAMIC Calendar & Tasks Quick Menu (+ circle) */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => { setShowCalHelp((p) => !p); setShowSyncApps(false); setShowCalc(false); setShowQuickCreate(false); }}
                className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
                title={t('التقويم والمهام والمساعدة', 'Calendar, Tasks & Help')}
              >
                <PlusCircle className="w-4 h-4" />
              </button>
              {showCalHelp && (
                <div className="absolute top-11 start-0 w-48 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 text-xs font-bold space-y-1">
                  {isModuleAllowed('bookings') && (
                    <button onClick={() => { setShowCalHelp(false); onSelectTab('bookings'); }} className="w-full text-start px-3 py-2 rounded-xl hover:bg-blue-50 cursor-pointer">
                      📅 {t('التقويم والحجوزات', 'Calendar')}
                    </button>
                  )}
                  {(isSuperAdmin || (settings.subscription?.enabledModules || []).includes('tasks')) && (
                    <button onClick={() => { setShowCalHelp(false); onSelectTab('addon-tasks'); }} className="w-full text-start px-3 py-2 rounded-xl hover:bg-emerald-50 cursor-pointer">
                      ✅ {t('أضف المهام', 'Add Tasks')}
                    </button>
                  )}
                  <a href="https://wa.me/201124158545" target="_blank" rel="noopener noreferrer" onClick={() => setShowCalHelp(false)} className="block w-full text-start px-3 py-2 rounded-xl hover:bg-slate-50">
                    💬 {t('مركز المساعدة', 'Help Center')}
                  </a>
                </div>
              )}
            </div>

            {/* Calculator Button */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => {
                  setShowCalc(!showCalc);
                  setShowQuickCreate(false);
                }}
                className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
                title={t('آلة حاسبة', 'Calculator')}
              >
                <Calculator className="w-4 h-4" />
              </button>
              {showCalc && (
                <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:top-11 sm:start-0 sm:w-60 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-3 z-50">
                  <div className="flex items-center justify-between text-xs font-extrabold text-slate-600 mb-2">
                    <span>{t('آلة حاسبة', 'Calculator')}</span>
                    <button onClick={() => setShowCalc(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div
                    dir="ltr"
                    className="w-full px-3 py-2 mb-2 rounded-xl bg-slate-100 text-end font-mono font-bold text-base truncate"
                  >
                    {calcExpr || '0'}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-xs font-extrabold" dir="ltr">
                    {['AC', 'CE', '%', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '='].map(
                      (k) => (
                        <button
                          key={k}
                          onClick={() => handleCalcPress(k)}
                          className={`py-2 rounded-lg cursor-pointer ${
                            k === '='
                              ? 'col-span-2 gradient-brand text-white'
                              : ['AC', 'CE'].includes(k)
                              ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                              : ['/', '*', '-', '+', '%'].includes(k)
                              ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                          }`}
                        >
                          {k}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Create Dropdown (+ انشاء) */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowQuickCreate(!showQuickCreate);
                  setShowCalc(false);
                }}
                className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer"
                title={t('إنشاء سريع', 'Quick Create')}
              >
                <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                <span className="hidden sm:inline">{t('انشاء', 'Create')}</span>
                <ChevronDown className="hidden sm:inline w-3 h-3" />
              </button>
              {showQuickCreate && (
                <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:top-11 sm:start-0 sm:w-56 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 text-xs font-bold">
                  <div className="px-2.5 py-1 text-[10px] font-black text-emerald-600">{t('العمليات الأساسية', 'Core Operations')}</div>
                  {[
                    { tab: 'products-create', label: t('اضافة صنف', 'Add Product') },
                    { tab: 'sales-create', label: t('اضافة مبيعات', 'Add Sale') },
                    { tab: 'purchases-create', label: t('اضافة مشتريات', 'Add Purchase') },
                    { tab: 'expenses-create', label: t('اضافة مصروف', 'Add Expense') },
                  ]
                    .filter((item) => checkTabAccess(item.tab).allowed)
                    .map((item) => (
                    <button
                      key={item.tab}
                      onClick={() => {
                        onSelectTab(item.tab);
                        setShowQuickCreate(false);
                      }}
                      className="w-full text-start px-3 py-1.5 rounded-xl hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer"
                    >
                      + {item.label}
                    </button>
                  ))}
                  <div className="px-2.5 pt-2 pb-1 text-[10px] font-black text-blue-600 border-t border-slate-100 mt-1">{t('الأشخاص والحسابات', 'Contacts & Accounts')}</div>
                  {[
                    { tab: 'contacts-customers', label: t('إضافة عميل', 'Add Customer') },
                    { tab: 'contacts-suppliers', label: t('إضافة مورد', 'Add Supplier') },
                    { tab: 'vouchers', label: t('دفعات العملاء / الموردين', 'Vouchers') },
                  ]
                    .filter((item) => checkTabAccess(item.tab).allowed)
                    .map((item) => (
                    <button
                      key={item.tab}
                      onClick={() => {
                        onSelectTab(item.tab);
                        setShowQuickCreate(false);
                      }}
                      className="w-full text-start px-3 py-1.5 rounded-xl hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* POS Shortcut (الكاشير) — bottom nav handles mobile POS */}
            {checkTabAccess('pos').allowed && (
              <button
                onClick={() => onSelectTab('pos')}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/15 text-xs font-extrabold cursor-pointer"
              >
                <LayoutGrid className="w-4 h-4" />
                <span>{t('الكاشير', 'POS')}</span>
              </button>
            )}

            {/* How to Start? Video Tutorials Widget (كيف أبدأ؟) — Managers & Super Admin Only */}
            {(isSuperAdmin || isCompanyAdmin) && (
              <HowToStartWidget onSelectTab={onSelectTab} />
            )}

            {/* DYNAMIC Repair Quick Button */}
            {checkTabAccess('pos-repair').allowed && (
              <button
                onClick={() => onSelectTab('pos-repair')}
                className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer transition"
                title={t('إضافة فاتورة صيانة وإصلاح (POS Repair)', 'Add Repair Invoice')}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>{t('إدارة قسم الصيانة', 'Repair')}</span>
              </button>
            )}

            {checkTabAccess('subscription').allowed && (
              <button
                onClick={() => onSelectTab('subscription')}
                className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/15 text-xs font-bold cursor-pointer"
                title={t('إدارة الاشتراك والباقة الحالية', 'Current Plan & Subscription')}
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  {!isSuperAdmin && (activePlanObj?.nameAr || settings.subscription?.planName)
                    ? `${t('باقتك:', 'Plan:')} ${activePlanObj?.nameAr || settings.subscription?.planName} (${settings.subscription?.billingCycle === 'annual' ? t('سنوي', 'Annual') : t('شهري', 'Monthly')})`
                    : t('الباقات', 'Plans')}
                </span>
              </button>
            )}

            {isSuperAdmin && (
              <button
                onClick={() => onSelectTab('superadmin')}
                className="relative inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-amber-400 text-slate-900 hover:bg-amber-300 text-xs font-black shadow-xs cursor-pointer shrink-0"
                title={t('لوحة المدير العام', 'Super Admin')}
              >
                <ShieldCheck className="w-4 h-4" />
                <span className="hidden sm:inline">{t('لوحة المدير العام', 'Super Admin')}</span>
                {pendingReqCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px]">
                    {pendingReqCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Left Controls (RTL end) */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Today's Profit */}
            <button
              onClick={() => setShowProfitModal(true)}
              className="hidden md:inline-flex p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              title={t('ربح اليوم', "Today's Profit")}
            >
              <Banknote className="w-4 h-4" />
            </button>

            {/* Date Pill */}
            <span className="hidden lg:inline-block px-2.5 py-1 rounded-lg bg-white/15 font-mono text-xs font-bold">
              {todayStr}
            </span>

            {/* Language Toggle */}
            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] sm:text-xs font-bold cursor-pointer"
              title={t('تغيير اللغة', 'Switch Language')}
            >
              <Globe className="hidden sm:inline w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {/* Support */}
            <a
              href="https://wa.me/201124158545"
              target="_blank"
              rel="noreferrer"
              className="hidden xl:inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/15 text-xs font-bold"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{t('الدعم الفني', 'Support')}</span>
            </a>

            {/* Sound Effects Toggle (تفعيل / كتم الأصوات) */}
            <button
              onClick={() => {
                const next = !soundOn;
                setSoundEnabled(next);
                setSoundOn(next);
                if (next) playSaveSound();
              }}
              className="relative p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              title={soundOn ? t('الأصوات مفعّلة — اضغط للكتم', 'Sounds ON — Click to mute') : t('الأصوات مكتومة — اضغط للتفعيل', 'Sounds OFF — Click to enable')}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-white/60" />}
            </button>

            {/* Bell Notifications Center (Store Messages, Store Orders & Subscription Updates) */}
            <div className="relative" ref={bellWrapRef}>
              <button
                onClick={() => {
                  const nextOpen = !showBellMenu;
                  setShowBellMenu(nextOpen);
                  if (nextOpen) markBellAllRead();
                  setShowUserMenu(false);
                  setShowQuickCreate(false);
                  setShowSyncApps(false);
                  setShowCalHelp(false);
                }}
                className="relative p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                title={t('الإشعارات ورسائل المتجر', 'Notifications & Store Messages')}
              >
                <Bell className="w-4 h-4" />
                {unreadBellCount > 0 && (
                  <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center absolute -top-0.5 -end-0.5 shadow-xs">
                    {unreadBellCount > 9 ? '9+' : unreadBellCount}
                  </span>
                )}
              </button>

              {showBellMenu && (
                <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:top-11 sm:end-0 sm:w-96 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 text-xs">
                  <div className="px-4 py-3 gradient-brand-rtl text-white space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="font-black flex items-center gap-1.5">
                        <Bell className="w-4 h-4" />
                        {t('مركز التنبيهات والإشعارات الشامل', 'All Notifications Center')}
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black">
                        {unreadBellCount > 0 ? `${unreadBellCount} جديد` : 'تمت القراءة'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { id: 'all', label: t('الكل', 'All') },
                        { id: 'platform', label: isSuperAdmin ? t('التجريبيين والاشتراكات', 'Trials & Plans') : t('الاشتراك', 'Plan') },
                        { id: 'store', label: t('المتجر والرسائل', 'Store') },
                        { id: 'ops', label: t('المخزون والعمليات', 'Ops & Alerts') },
                      ].map((tb) => (
                        <button
                          key={tb.id}
                          type="button"
                          onClick={() => setBellTab(tb.id)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer transition ${
                            bellTab === tb.id ? 'bg-white text-slate-900' : 'bg-white/15 text-white hover:bg-white/25'
                          }`}
                        >
                          {tb.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="max-h-[430px] overflow-y-auto divide-y divide-slate-100">
                    {/* A. SUPER ADMIN: NEW TRIAL REGISTRATIONS */}
                    {isSuperAdmin && (bellTab === 'all' || bellTab === 'platform') && (
                      <div className="p-2.5 space-y-1.5 bg-blue-50/30">
                        <div className="px-1.5 flex items-center justify-between text-[11px] font-black text-slate-600">
                          <span className="flex items-center gap-1">
                            <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                            {t('تسجيلات النسخة التجريبية الجديدة', 'New Trial Registrations')} ({trialRegistrations.length})
                          </span>
                          <button
                            onClick={() => openAdminRequestsSection('tenants')}
                            className="text-blue-600 hover:underline font-extrabold cursor-pointer"
                          >
                            {t('عرض الكل', 'View all')}
                          </button>
                        </div>
                        {trialRegistrations.length === 0 ? (
                          <div className="px-2 py-2 text-[11px] text-slate-400 text-center">
                            {t('لا توجد تسجيلات تجريبية جديدة حالياً', 'No trial registrations yet')}
                          </div>
                        ) : (
                          trialRegistrations.slice(0, 5).map((ten) => (
                            <button
                              key={ten.id}
                              onClick={() => openAdminRequestsSection('tenants')}
                              className="w-full text-start p-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-100 flex items-start gap-2 transition cursor-pointer"
                            >
                              <div className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-black text-slate-900 truncate">{ten.businessName || 'منشأة تجريبية'}</span>
                                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                    {ten.subscription?.startDate || String(ten.registeredAt || ten.createdAt || '').slice(0, 10)}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-600 truncate">
                                  {ten.ownerName || 'مالك المنشأة'} • {ten.email}
                                </div>
                                {ten.phone && (
                                  <div className="text-[11px] font-mono font-extrabold text-emerald-700 flex items-center gap-1 mt-0.5" dir="ltr">
                                    <Phone className="w-3 h-3" /> {ten.phone}
                                  </div>
                                )}
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    )}

                    {/* B. SUPER ADMIN: LIVE PLATFORM ACTIVITY EVENTS */}
                    {isSuperAdmin && (bellTab === 'all' || bellTab === 'platform') && recentPlatformEvents.length > 0 && (
                      <div className="p-2.5 space-y-1.5">
                        <div className="px-1.5 flex items-center justify-between text-[11px] font-black text-slate-500">
                          <span className="flex items-center gap-1">
                            <Activity className="w-3.5 h-3.5 text-indigo-600" />
                            {t('أحدث نشاطات المنصة المباشرة', 'Live Platform Activity')} ({recentPlatformEvents.length})
                          </span>
                        </div>
                        {recentPlatformEvents.slice(0, 5).map((ev) => (
                          <button
                            key={ev.id}
                            onClick={() => openAdminRequestsSection(ev.targetTab || 'tenants')}
                            className="w-full text-start p-2 rounded-xl hover:bg-indigo-50/70 flex items-start gap-2 transition cursor-pointer"
                          >
                            <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="font-black text-slate-900 truncate">{ev.title}</div>
                              {ev.detail && <div className="text-[10px] text-slate-500 truncate">{ev.detail}</div>}
                              <div className="text-[9px] font-mono text-slate-400 mt-0.5">
                                {String(ev.createdAt || '').replace('T', ' ').slice(0, 16)}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* 1. Store Contact Messages */}
                    {(bellTab === 'all' || bellTab === 'store') && (
                    <div className="p-2.5 space-y-1.5">
                      <div className="px-1.5 flex items-center justify-between text-[11px] font-black text-slate-500">
                        <span className="flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-blue-600" />
                          {t('رسائل تواصل المتجر', 'Store Messages')}
                        </span>
                        <button
                          onClick={() => openStoreSection('messages')}
                          className="text-blue-600 hover:underline font-extrabold cursor-pointer"
                        >
                          {t('فتح الكل', 'View all')} ({storeMessages.length})
                        </button>
                      </div>
                      {storeMessages.length === 0 ? (
                        <div className="px-2 py-2 text-[11px] text-slate-400 text-center">
                          {t('لا توجد رسائل متجر واردة حالياً', 'No store messages yet')}
                        </div>
                      ) : (
                        storeMessages.slice(0, 4).map((m) => (
                          <button
                            key={m.id}
                            onClick={() => openStoreSection('messages')}
                            className="w-full text-start p-2 rounded-xl hover:bg-blue-50/70 flex items-start gap-2 transition cursor-pointer"
                          >
                            <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${(m.status || 'جديد') === 'جديد' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-black text-slate-900 truncate">{m.name}</span>
                                <span className="text-[10px] font-mono text-slate-400 shrink-0">{m.date}</span>
                              </div>
                              <div className="text-[11px] font-bold text-blue-700 truncate">{m.subject}</div>
                              {m.message && <div className="text-[10px] text-slate-500 truncate">{m.message}</div>}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                    )}

                    {/* 2. New Store Orders */}
                    {(bellTab === 'all' || bellTab === 'store') && newStoreOrders.length > 0 && (
                      <div className="p-2.5 space-y-1.5">
                        <div className="px-1.5 flex items-center justify-between text-[11px] font-black text-slate-500">
                          <span className="flex items-center gap-1">
                            <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
                            {t('طلبات متجر جديدة', 'New Store Orders')} ({newStoreOrders.length})
                          </span>
                          <button
                            onClick={() => openStoreSection('orders')}
                            className="text-emerald-600 hover:underline font-extrabold cursor-pointer"
                          >
                            {t('الطلبات', 'Orders')}
                          </button>
                        </div>
                        {newStoreOrders.slice(0, 3).map((ord) => (
                          <button
                            key={ord.id}
                            onClick={() => openStoreSection('orders')}
                            className="w-full text-start p-2 rounded-xl hover:bg-emerald-50/70 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="font-black text-slate-900 truncate">{ord.customerName}</div>
                              <div className="text-[10px] font-mono text-blue-700">{ord.orderNo}</div>
                            </div>
                            <span className="font-black text-emerald-700 shrink-0">{formatMoney(ord.total || 0)}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* 3. Admin Upgrade Requests OR Customer Subscription Updates */}
                    {(bellTab === 'all' || bellTab === 'platform') && (isSuperAdmin ? (
                      <div className="p-2.5 space-y-1.5">
                        <div className="px-1.5 flex items-center justify-between text-[11px] font-black text-slate-500">
                          <span className="flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                            {t('رسائل وطلبات الاشتراك في الباقات', 'Plan Subscription Requests')} ({pendingReqs.length})
                          </span>
                          <button
                            onClick={() => openAdminRequestsSection('requests')}
                            className="text-blue-600 hover:underline font-extrabold cursor-pointer"
                          >
                            {t('فتح الكل', 'View all')} ({subscriptionRequests.length})
                          </button>
                        </div>
                        {subscriptionRequests.length === 0 ? (
                          <div className="px-2 py-2 text-[11px] text-slate-400 text-center">
                            {t('لا توجد طلبات اشتراك أو ترقية حالياً', 'No subscription requests yet')}
                          </div>
                        ) : (
                          [...pendingReqs, ...subscriptionRequests.filter((r) => r.status !== 'pending')]
                            .slice(0, 6)
                            .map((req) => (
                              <button
                                key={req.id}
                                onClick={() => openAdminRequestsSection('requests')}
                                className={`w-full text-start p-2 rounded-xl flex items-start gap-2 transition cursor-pointer ${
                                  req.status === 'pending'
                                    ? 'bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200'
                                    : 'hover:bg-slate-50'
                                }`}
                              >
                                <div
                                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                    req.status === 'pending'
                                      ? 'bg-rose-500'
                                      : req.status === 'approved'
                                      ? 'bg-emerald-500'
                                      : 'bg-slate-400'
                                  }`}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-black text-slate-900 truncate">{req.businessName}</span>
                                    <span
                                      className={`px-1.5 py-0.2 rounded-full text-[9px] font-black shrink-0 ${
                                        req.status === 'pending'
                                          ? 'bg-amber-200 text-amber-900'
                                          : req.status === 'approved'
                                          ? 'bg-emerald-100 text-emerald-700'
                                          : 'bg-rose-100 text-rose-700'
                                      }`}
                                    >
                                      {req.status === 'pending' ? 'طلب اشتراك جديد' : req.status === 'approved' ? 'مفعّل' : 'مرفوض'}
                                    </span>
                                  </div>
                                  <div className="text-[11px] font-bold text-blue-700 truncate">
                                    {req.approvedPlanName || req.requestedPlanName} (
                                    {req.billingCycle === 'annual' ? t('سنوي', 'Annual') : t('شهري', 'Monthly')} • ${req.amountUsd})
                                  </div>
                                  {req.phone && (
                                    <div className="text-[10px] font-mono font-bold text-emerald-700" dir="ltr">
                                      📱 {req.phone}
                                    </div>
                                  )}
                                  {req.paymentNote && (
                                    <div className="text-[10px] text-slate-500 truncate">{req.paymentNote}</div>
                                  )}
                                </div>
                              </button>
                            ))
                        )}
                      </div>
                    ) : (
                      <div className="p-2.5 space-y-1.5">
                        <div className="px-1.5 flex items-center justify-between text-[11px] font-black text-slate-500">
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            {t('حالة باقتك والاشتراك', 'Plan & Subscription')}
                          </span>
                          <button
                            onClick={() => {
                              setShowBellMenu(false);
                              onSelectTab('subscription');
                            }}
                            className="text-blue-600 hover:underline font-extrabold cursor-pointer"
                          >
                            {t('تفاصيل الباقة', 'Details')}
                          </button>
                        </div>
                        <button
                          onClick={() => {
                            setShowBellMenu(false);
                            onSelectTab('subscription');
                          }}
                          className="w-full text-start p-2 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200 cursor-pointer"
                        >
                          <div className="font-black text-emerald-900">
                            {(isSuperAdmin && !impersonatedTenant) || settings.subscription?.status === 'lifetime'
                              ? t('حساب المدير العام — مفتوح مدى الحياة (بدون خطة)', 'Super Admin — Lifetime Unlimited')
                              : `${activePlanObj?.nameAr || settings.subscription?.planName || 'الخطة الحالية'} (${
                                  settings.subscription?.billingCycle === 'annual' ? t('سنوي', 'Annual') : t('شهري', 'Monthly')
                                })`}
                          </div>
                          <div className="text-[10px] text-emerald-700 font-bold mt-0.5">
                            {(isSuperAdmin && !impersonatedTenant) || settings.subscription?.status === 'lifetime'
                              ? t('جميع الموديولات والفروع والمستخدمين ونقاط البيع مفتوحة بدون خطة', 'Unlimited lifetime access')
                              : settings.subscription?.status === 'active'
                              ? t('الاشتراك نشط ومفعّل', 'Subscription Active')
                              : t('اضغط لعرض التفاصيل أو الترقية', 'Click to view or upgrade')}
                          </div>
                        </button>
                        {globalAnnouncement && (
                          <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold flex items-start gap-1.5">
                            <Megaphone className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span>{globalAnnouncement}</span>
                          </div>
                        )}
                      </div>
                    ))}

                    {/* 4. Operational Alerts: Low Stock, Expiring Food/Products, Due Checks & Installments */}
                    {(bellTab === 'all' || bellTab === 'ops') && (
                      <div className="p-2.5 space-y-1.5">
                        <div className="px-1.5 flex items-center justify-between text-[11px] font-black text-slate-500">
                          <span className="flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            {t('تنبيهات المخزون والشيكات والأقساط', 'Inventory, Checks & Installments Alerts')}
                          </span>
                        </div>
                        {lowStockAlerts.length === 0 &&
                        expiringProductAlerts.length === 0 &&
                        dueCheckAlerts.length === 0 &&
                        dueInstallmentAlerts.length === 0 ? (
                          <div className="px-2 py-2 text-[11px] text-slate-400 text-center">
                            {t('لا توجد تنبيهات مخزون أو شيكات أو أقساط متأخرة حالياً', 'All stock & financial items clear')}
                          </div>
                        ) : (
                          <>
                            {lowStockAlerts.slice(0, 3).map((p) => (
                              <button
                                key={`low-${p.id}`}
                                onClick={() => { setShowBellMenu(false); onSelectTab('products'); }}
                                className="w-full text-start p-2 rounded-xl bg-rose-50/70 hover:bg-rose-100/70 flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <span className="font-bold text-rose-900 truncate">⚠️ نقص مخزون: {p.name}</span>
                                <span className="font-mono font-black text-rose-700 shrink-0">{p.stock}</span>
                              </button>
                            ))}
                            {expiringProductAlerts.slice(0, 2).map((p) => (
                              <button
                                key={`exp-${p.id}`}
                                onClick={() => { setShowBellMenu(false); onSelectTab('products'); }}
                                className="w-full text-start p-2 rounded-xl bg-amber-50/80 hover:bg-amber-100 flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <span className="font-bold text-amber-900 truncate">⏳ قرب انتهاء الصلاحية: {p.name}</span>
                                <span className="font-mono text-[10px] font-black text-amber-800 shrink-0">{p.expiryDate}</span>
                              </button>
                            ))}
                            {dueCheckAlerts.slice(0, 2).map((c) => (
                              <button
                                key={`chk-${c.id}`}
                                onClick={() => { setShowBellMenu(false); onSelectTab('cheques'); }}
                                className="w-full text-start p-2 rounded-xl bg-blue-50/70 hover:bg-blue-100 flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <span className="font-bold text-blue-900 truncate">💳 شيك مستحق: {c.partyName || c.checkNo}</span>
                                <span className="font-mono font-black text-blue-700 shrink-0">{formatMoney(c.amount || 0)}</span>
                              </button>
                            ))}
                            {dueInstallmentAlerts.slice(0, 2).map((it) => (
                              <button
                                key={`inst-${it.id}`}
                                onClick={() => { setShowBellMenu(false); onSelectTab('installments'); }}
                                className="w-full text-start p-2 rounded-xl bg-indigo-50/70 hover:bg-indigo-100 flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <span className="font-bold text-indigo-900 truncate">📅 قسط مستحق: {it.customerName}</span>
                                <span className="font-mono font-black text-indigo-700 shrink-0">{formatMoney(it.amount || 0)}</span>
                              </button>
                            ))}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="inline-flex items-center gap-1 sm:gap-1.5 p-1.5 sm:px-2.5 sm:py-1 rounded-full bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer"
                title={user?.displayName || 'المغربي'}
              >
                <UserCircle2 className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline max-w-[90px] truncate">{user?.displayName || 'المغربي'}</span>
              </button>
              {showUserMenu && (
                <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:top-11 sm:end-0 sm:w-56 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <div className="font-black text-slate-900 truncate">{user?.displayName}</div>
                    <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                  </div>
                  {isSuperAdmin && (
                    <button
                      onClick={() => {
                        onSelectTab('superadmin');
                        setShowUserMenu(false);
                      }}
                      className="w-full text-start px-3 py-2 rounded-xl font-bold text-amber-700 hover:bg-amber-50 flex items-center gap-2 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {t('لوحة المدير العام (الاشتراكات)', 'Super Admin Dashboard')}
                    </button>
                  )}
                  {isSuperAdmin && (
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        onNavigate('promo');
                      }}
                      className="w-full text-start px-3 py-2 rounded-xl font-bold text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Globe className="w-4 h-4 text-blue-600" />
                      {t('الصفحة الترويجية للنشر (Promo)', 'Social Promo Page')}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      onSelectTab('settings');
                      setShowUserMenu(false);
                    }}
                    className="w-full text-start px-3 py-2 rounded-xl font-bold hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-slate-400" />
                    {t('الإعدادات والبيانات الشخصية', 'Profile & Settings')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      setPwdForm({ current: '', next: '', confirm: '' });
                      setPwdShow({ current: false, next: false, confirm: false });
                      setPwdErr('');
                      setShowPasswordModal(true);
                    }}
                    className="w-full text-start px-3 py-2 rounded-xl font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-emerald-600" />
                    {t('إعداد كلمة المرور', 'Password Settings')}
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full text-start px-3 py-2 rounded-xl font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    {t('تسجيل الخروج', 'Sign Out')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Impersonation Active Banner (Super Admin viewing Subscriber Account) */}
        {impersonatedTenant && (
          <div className="bg-indigo-700 text-white px-3 sm:px-5 py-2 text-xs font-extrabold flex flex-wrap items-center justify-between gap-2 shadow-sm no-print">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="truncate">
                {t(
                  `أنت تتصفح الآن داخل حساب المشترك: ${impersonatedTenant.businessName} (${impersonatedTenant.email || impersonatedTenant.phone || impersonatedTenant.id})`,
                  `Impersonating Subscriber: ${impersonatedTenant.businessName}`
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                exitSubscriberAccount();
                onSelectTab('superadmin');
              }}
              className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer shrink-0"
            >
              {t('العودة لحساب المدير العام', 'Exit to Super Admin')}
            </button>
          </div>
        )}

        {/* Global Super Admin Announcement Banner (if set) */}
        {globalAnnouncement && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs font-extrabold text-amber-900 flex items-center justify-center gap-2 no-print">
            <Megaphone className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{globalAnnouncement}</span>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-3 sm:p-6 max-w-[1440px] w-full min-w-0 mx-auto overflow-x-clip">
          {/* Smart Sequential Back & Breadcrumb Trail Strip (all pages except fresh index) */}
          {(tabHistory.length > 0 || activeTab !== 'index') && onGoBack && (() => {
            const getTabLabel = (tid) => {
              const entry = pageTitles[tid];
              if (entry) return lang === 'ar' ? entry[0] : entry[1];
              const navHit = (sidebarSections || [])
                .flatMap((sec) => sec.items || [])
                .flatMap((g) => (g.children ? [g, ...g.children] : [g]))
                .find((it) => it.id === tid);
              return navHit?.label || t('الرئيسية', 'Home');
            };
            const prevTabId = tabHistory.length > 0 ? tabHistory[tabHistory.length - 1] : 'index';
            const prevLabel = getTabLabel(prevTabId);
            const trailStart = Math.max(0, tabHistory.length - 3);
            const recentTrail = tabHistory.slice(trailStart);
            return (
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 bg-white/95 border border-slate-200/80 rounded-2xl px-3 py-2 shadow-2xs no-print text-xs">
                <button
                  type="button"
                  onClick={onGoBack}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-700 font-black cursor-pointer transition shrink-0"
                >
                  {lang === 'ar' ? <ArrowRight className="w-3.5 h-3.5 text-blue-600" /> : <ArrowLeft className="w-3.5 h-3.5 text-blue-600" />}
                  <span>{t('رجوع إلى:', 'Back to:')}</span>
                  <span className="text-blue-700">{prevLabel}</span>
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="hidden sm:flex flex-wrap items-center gap-1 text-[11px] font-bold text-slate-500">
                    {recentTrail.map((tid, idx) => {
                      const realIdx = trailStart + idx;
                      return (
                        <React.Fragment key={`${tid}-${realIdx}`}>
                          <button
                            type="button"
                            onClick={() => onJumpHistory?.(realIdx)}
                            className="hover:text-blue-700 hover:underline cursor-pointer truncate max-w-[140px]"
                          >
                            {getTabLabel(tid)}
                          </button>
                          <ChevronLeft className="w-3 h-3 text-slate-300 shrink-0" />
                        </React.Fragment>
                      );
                    })}
                    <span className="font-black text-slate-900">{getTabLabel(activeTab)}</span>
                  </div>
                  {isSuperAdmin && activeTab !== 'index' && (
                    <button
                      type="button"
                      onClick={() => {
                      setAdminResetPwd('');
                      setAdminResetErr('');
                      setShowAdminPageResetModal(true);
                    }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-black cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {t('تصفير الصفحة', 'Reset Page')}
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Clean Print-Only Executive Page Header */}
          <div className="hidden print:flex items-center justify-between border-b-2 border-slate-900 pb-2 mb-4 text-xs">
            <div>
              <div className="font-black text-base text-slate-900">{settings.businessName || 'المغــــــربي كلاود'}</div>
              <div className="text-[11px] font-bold text-slate-600">{settings.branchName || 'الفرع الرئيسي'} • {settings.phone || ''}</div>
            </div>
            <div className="text-end">
              <div className="font-black text-sm text-slate-900">
                {(() => {
                  const allItems = (sidebarSections || [])
                    .flatMap((sec) => sec.items || [])
                    .flatMap((g) => (g.children ? [g, ...g.children] : [g]));
                  const found = allItems.find((it) => it.id === activeTab);
                  return found?.label || t('تقرير النظام', 'System Report');
                })()}
              </div>
              <div className="text-[11px] font-extrabold text-blue-800">
                {t('القائم بالطباعة:', 'Printed By:')} {user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير العام'}
              </div>
              <div className="text-[10px] font-mono text-slate-500">{new Date().toLocaleString('ar-EG')}</div>
            </div>
          </div>
          {children}
          {/* Clean Print-Only Footer with Printer Name */}
          <div className="hidden print:flex items-center justify-between border-t border-slate-300 pt-2 mt-4 text-[10px] text-slate-600 font-bold">
            <span>
              {t('القائم بالطباعة:', 'Printed By:')} {user?.displayName || user?.name || user?.username || settings.ownerName || 'المدير العام'}
            </span>
            <span>تم التطوير @ ELMGHRABI • {new Date().toLocaleDateString('ar-EG')}</span>
          </div>
        </main>
      </div>

      {/* Mobile Floating Pill Bottom Navigation (exact Cash Cloud cc-bottom-nav) */}
      <nav className="lg:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 bg-white/95 backdrop-blur border border-slate-200 rounded-full h-14 px-2 sm:px-3 flex items-center justify-around shadow-xl z-40 no-print">
        {[
          { id: 'index', icon: Home, label: t('الرئيسية', 'Home') },
          { id: 'products', icon: Tags, label: t('صنف', 'Stock') },
          { id: 'pos', icon: ShoppingCart, label: t('الكاشير', 'POS') },
          { id: 'purchases', icon: Banknote, label: t('شراء', 'Buy') },
          { id: 'dashboard', icon: LayoutGrid, label: t('المتابعة', 'Stats') },
        ].map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[10px] font-extrabold relative cursor-pointer ${
                active ? 'text-blue-600' : 'text-slate-500'
              }`}
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
              {active && <span className="w-6 h-0.5 rounded-full bg-blue-600 absolute -bottom-1" />}
            </button>
          );
        })}
      </nav>

      {/* Super Admin ONLY Page & Account Reset Modal */}
      {isSuperAdmin && showAdminPageResetModal && (() => {
        const pageScope = getPageResetScope(activeTab);
        const targetLabel = impersonatedTenant?.businessName || settings.businessName || 'حساب المدير';
        const pageTitle = pageTitles[activeTab]?.[lang === 'ar' ? 0 : 1] || activeTab;
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
            <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-t-4 border-t-rose-600 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-rose-600" />
                  {t('تصفير البيانات (صلاحية المدير فقط)', 'Manager Data Reset')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAdminPageResetModal(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-bold">{t('الحساب النشط:', 'Active Account:')}</span>
                  <span className="font-black text-slate-900">{targetLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-bold">{t('الصفحة الحالية:', 'Current Page:')}</span>
                  <span className="font-black text-blue-700">{pageTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-bold">{t('نطاق التصفير:', 'Scope:')}</span>
                  <span className="font-extrabold text-rose-700">
                    {lang === 'ar' ? pageScope.labelAr : pageScope.labelEn}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 font-bold">
                {t(
                  'يتم حفظ نسخة احتياطية سحابية تلقائية قبل أي عملية تصفير بحيث يمكنك الاسترجاع عند الحاجة.',
                  'An automatic cloud backup snapshot is saved right before resetting.'
                )}
              </div>

              <div className="rounded-2xl bg-rose-50/70 border border-rose-200 p-3 space-y-1.5">
                <label className="block font-black text-rose-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  {t('أدخل كلمة مرور المدير للتأكيد والحماية:', 'Enter Manager Password to Confirm:')}
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={adminResetPwd}
                  onChange={(e) => {
                    setAdminResetPwd(e.target.value);
                    if (adminResetErr) setAdminResetErr('');
                  }}
                  placeholder={t('كلمة مرور المدير...', 'Manager password...')}
                  className="w-full px-3 py-2 rounded-xl border border-rose-300 bg-white font-bold outline-none focus:border-rose-500"
                />
                {adminResetErr && (
                  <div className="text-[11px] font-black text-rose-700 bg-white border border-rose-200 rounded-lg px-2.5 py-1.5">
                    {adminResetErr}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={adminResetBusy}
                  onClick={async () => {
                    setAdminResetErr('');
                    setAdminResetBusy(true);
                    try {
                      const check = await verifyResetPassword(adminResetPwd);
                      if (!check.ok) {
                        setAdminResetErr(check.error);
                        return;
                      }
                      await resetCurrentPageData(activeTab);
                      setAdminResetPwd('');
                      setShowAdminPageResetModal(false);
                    } finally {
                      setAdminResetBusy(false);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {adminResetBusy
                    ? t('جاري التحقق والتصفير...', 'Verifying & Resetting...')
                    : t(`تصفير "${pageScope.labelAr}" الآن`, `Reset "${pageScope.labelEn}"`)}
                </button>

                {!pageScope.isFullAccountScope && (
                  <button
                    type="button"
                    disabled={adminResetBusy}
                    onClick={async () => {
                      setAdminResetErr('');
                      setAdminResetBusy(true);
                      try {
                        const check = await verifyResetPassword(adminResetPwd);
                        if (!check.ok) {
                          setAdminResetErr(check.error);
                          return;
                        }
                        await resetTenantData(activeBusinessId, {
                          includeStaffAndRoles: false,
                          includeBranches: false,
                        });
                        setAdminResetPwd('');
                        setShowAdminPageResetModal(false);
                      } finally {
                        setAdminResetBusy(false);
                      }
                    }}
                    className="w-full py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    {t('تصفير جميع بيانات هذا الحساب بالكامل', 'Reset All Operational Data for This Account')}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowAdminPageResetModal(false)}
                  className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  {t('إلغاء', 'Cancel')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Today's Profit Modal */}
      {showClockModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-600" />
                {t('ساعة الدخول / الانصراف', 'Clock In / Clock Out')}
              </h3>
              <button onClick={() => setShowClockModal(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-slate-600 font-bold">
              {t('الموظف:', 'Employee:')} <span className="text-slate-900">{user?.name || settings.ownerName}</span>
            </div>
            <input
              placeholder={t('ملاحظة الحضور (اختياري)...', 'Attendance note...')}
              value={clockNote}
              onChange={(e) => setClockNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={async () => {
                  const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
                  await saveAddonRecord('hr_attendance', {
                    id: `att-${Date.now()}`,
                    employeeName: user?.name || settings.ownerName || 'موظف',
                    date: todayIso,
                    checkIn: nowTime,
                    checkOut: '—',
                    status: 'حاضر',
                    note: clockNote,
                  });
                  setClockNote('');
                  setShowClockModal(false);
                  showToast(t(`تم تسجيل الحضور الساعة ${nowTime}`, `Clocked in at ${nowTime}`));
                }}
                className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer"
              >
                {t('تسجيل حضور (دخول)', 'Clock In')}
              </button>
              <button
                onClick={async () => {
                  const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
                  await saveAddonRecord('hr_attendance', {
                    id: `att-out-${Date.now()}`,
                    employeeName: user?.name || settings.ownerName || 'موظف',
                    date: todayIso,
                    checkIn: '—',
                    checkOut: nowTime,
                    status: 'انصراف',
                    note: clockNote,
                  });
                  setClockNote('');
                  setShowClockModal(false);
                  showToast(t(`تم تسجيل الانصراف الساعة ${nowTime}`, `Clocked out at ${nowTime}`));
                }}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer"
              >
                {t('تسجيل انصراف (خروج)', 'Clock Out')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPwdErr('');
              if (pwdForm.next.length < 6) {
                setPwdErr(t('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل', 'New password must be at least 6 characters'));
                return;
              }
              if (pwdForm.next !== pwdForm.confirm) {
                setPwdErr(t('كلمتا المرور الجديدتان غير متطابقتين', 'New passwords do not match'));
                return;
              }
              setPwdBusy(true);
              try {
                const res = await changeOwnPassword(pwdForm.current, pwdForm.next);
                if (!res?.ok) {
                  setPwdErr(res?.error || t('تعذر تغيير كلمة المرور', 'Failed to update password'));
                  return;
                }
                setPwdForm({ current: '', next: '', confirm: '' });
                setShowPasswordModal(false);
              } finally {
                setPwdBusy(false);
              }
            }}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-black text-sm text-slate-900">{t('إعداد كلمة المرور', 'Password Settings')}</h3>
                  <div className="text-[11px] text-slate-500 font-bold truncate max-w-[200px]">
                    {user?.email || user?.displayName}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pwdErr && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                {pwdErr}
              </div>
            )}

            <div className="space-y-3">
              {[
                { key: 'current', label: t('كلمة المرور الحالية', 'Current Password') },
                { key: 'next', label: t('كلمة المرور الجديدة (6 أحرف على الأقل)', 'New Password (min 6 chars)') },
                { key: 'confirm', label: t('تأكيد كلمة المرور الجديدة', 'Confirm New Password') },
              ].map((fld) => (
                <div key={fld.key}>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">{fld.label}</label>
                  <div className="relative">
                    <input
                      type={pwdShow[fld.key] ? 'text' : 'password'}
                      required
                      value={pwdForm[fld.key]}
                      onChange={(e) => setPwdForm((p) => ({ ...p, [fld.key]: e.target.value }))}
                      placeholder="••••••••"
                      className="w-full ps-3 pe-9 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 outline-none text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setPwdShow((s) => ({ ...s, [fld.key]: !s[fld.key] }))}
                      className="absolute top-1/2 -translate-y-1/2 end-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {pwdShow[fld.key] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                {t('إلغاء', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={pwdBusy}
                className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold shadow-sm cursor-pointer disabled:opacity-60"
              >
                {pwdBusy ? t('جاري الحفظ...', 'Saving...') : t('حفظ كلمة المرور الجديدة', 'Save New Password')}
              </button>
            </div>
          </form>
        </div>
      )}

      {showProfitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900">{t('ملخص ربح اليوم', "Today's Profit Summary")}</h3>
              <button onClick={() => setShowProfitModal(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">{t('مبيعات اليوم:', "Today's Sales:")}</span>
                <span className="font-black text-blue-600">{formatMoney(todaySales)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t('مصروفات اليوم:', "Today's Expenses:")}</span>
                <span className="font-black text-rose-600">{formatMoney(todayExpenses)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100 text-base">
                <span className="font-extrabold">{t('صافي اليوم:', 'Today Net:')}</span>
                <span className="font-black text-emerald-600">{formatMoney(todaySales - todayExpenses)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Toast */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 start-1/2 -translate-x-1/2 z-50 no-print">
          <div
            className={`px-5 py-3 rounded-2xl shadow-xl text-sm font-bold text-white ${
              toast.type === 'info' ? 'bg-slate-800' : 'gradient-brand-rtl'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
