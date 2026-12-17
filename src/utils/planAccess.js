import { MARKETPLACE_MODULES } from '../data/seedData';
import { CORE_APP_SECTIONS } from '../data/sectorPresets';

// Maps every sidebar / router tab ID to its parent core group and/or required marketplace module
export const TAB_ACCESS_RULES = {
  // Always accessible core navigation
  index: { alwaysAllowed: true, labelAr: 'الرئيسية', labelEn: 'Home' },
  dashboard: { alwaysAllowed: true, labelAr: 'لوحة المتابعة', labelEn: 'Dashboard' },
  subscription: { alwaysAllowed: true, labelAr: 'الاشتراك والباقات', labelEn: 'Subscription' },
  apps: { groupId: 'apps', labelAr: 'سوق الإضافات', labelEn: 'Marketplace' },

  // Sales & POS
  pos: { groupId: 'group-sales', labelAr: 'الكاشير (POS)', labelEn: 'POS' },
  'pos-repair': { groupId: 'group-sales', moduleId: 'maintenance', labelAr: 'إدارة قسم الصيانة (POS)', labelEn: 'POS Repair' },
  'sales-create': { groupId: 'group-sales', labelAr: 'إضافة مبيعات', labelEn: 'Add Sale' },
  sales: { groupId: 'group-sales', labelAr: 'كل المبيعات', labelEn: 'All Sales' },
  quotations: { groupId: 'group-sales', labelAr: 'عروض الأسعار', labelEn: 'Quotations' },
  'sell-return': { groupId: 'group-sales', labelAr: 'مرجع المبيعات', labelEn: 'Sales Return' },
  shipments: { groupId: 'group-sales', labelAr: 'الشحن والتوصيل', labelEn: 'Shipments' },
  discounts: { groupId: 'group-sales', labelAr: 'خصومات ترويجية', labelEn: 'Discounts' },
  'import-sales': { groupId: 'group-sales', labelAr: 'استيراد المبيعات', labelEn: 'Import Sales' },
  'product-sell-report': { groupId: 'group-sales', labelAr: 'تقرير المبيعات المفصل', labelEn: 'Sales Detail Report' },

  // Purchases
  purchases: { groupId: 'group-purchases', labelAr: 'كل المشتريات', labelEn: 'All Purchases' },
  'purchases-create': { groupId: 'group-purchases', labelAr: 'إضافة مشتريات', labelEn: 'Add Purchase' },
  'purchase-requisition': { groupId: 'group-purchases', labelAr: 'طلب شراء', labelEn: 'Purchase Requisition' },
  'purchase-order': { groupId: 'group-purchases', labelAr: 'طلبية الشراء', labelEn: 'Purchase Order' },
  'purchase-return': { groupId: 'group-purchases', labelAr: 'مرجع المشتريات', labelEn: 'Purchase Return' },
  'product-purchase-report': { groupId: 'group-purchases', labelAr: 'تقرير المشتريات', labelEn: 'Purchases Report' },

  // Expenses
  expenses: { groupId: 'group-expenses', labelAr: 'قائمة المصاريف', labelEn: 'Expenses List' },
  'expenses-create': { groupId: 'group-expenses', labelAr: 'إضافة مصروف', labelEn: 'Add Expense' },
  'expense-categories': { groupId: 'group-expenses', labelAr: 'فئات المصاريف', labelEn: 'Expense Categories' },
  'expense-report': { groupId: 'group-expenses', labelAr: 'تقرير المصاريف', labelEn: 'Expense Report' },

  // Contacts
  contacts: { groupId: 'group-contacts', labelAr: 'الموردين والعملاء', labelEn: 'Contacts' },
  'contacts-customers': { groupId: 'group-contacts', labelAr: 'العملاء', labelEn: 'Customers' },
  'contacts-suppliers': { groupId: 'group-contacts', labelAr: 'الموردين', labelEn: 'Suppliers' },
  'customer-groups': { groupId: 'group-contacts', labelAr: 'مجموعات العملاء', labelEn: 'Customer Groups' },
  'contacts-report': { groupId: 'group-contacts', labelAr: 'تقرير الموردين والعملاء', labelEn: 'Contacts Report' },
  'import-contacts': { groupId: 'group-contacts', labelAr: 'استيراد العملاء والموردين', labelEn: 'Import Contacts' },

  // Products & Inventory
  products: { groupId: 'group-products', labelAr: 'كل الأصناف', labelEn: 'All Products' },
  'products-create': { groupId: 'group-products', labelAr: 'إضافة صنف', labelEn: 'Add Product' },
  'stock-transfers': { groupId: 'group-products', labelAr: 'نقل مخزني', labelEn: 'Stock Transfers' },
  'stock-adjustments': { groupId: 'group-products', labelAr: 'المخزون التالف', labelEn: 'Damaged Stock' },
  'barcode-labels': { groupId: 'group-products', labelAr: 'طباعة الملصقات', labelEn: 'Barcode Labels' },
  units: { groupId: 'group-products', labelAr: 'وحدات الأصناف', labelEn: 'Units' },
  categories: { groupId: 'group-products', labelAr: 'مجموعات الأصناف', labelEn: 'Categories' },
  'price-update': { groupId: 'group-products', labelAr: 'تحديث الأسعار', labelEn: 'Update Prices' },
  'price-groups': { groupId: 'group-products', labelAr: 'مجموعات الأسعار', labelEn: 'Price Groups' },
  brands: { groupId: 'group-products', labelAr: 'ماركات الأصناف', labelEn: 'Brands' },
  'import-products': { groupId: 'group-products', labelAr: 'استيراد بيانات الأصناف', labelEn: 'Import Products' },
  'import-opening-stock': { groupId: 'group-products', labelAr: 'استيراد كميات افتتاحية', labelEn: 'Import Opening Stock' },
  'catalog-meta': { groupId: 'group-products', labelAr: 'بيانات الأصناف', labelEn: 'Catalog Meta' },

  // Users & Roles
  users: { groupId: 'group-users', labelAr: 'الموظفين', labelEn: 'Users' },
  'sales-commission-agents': { groupId: 'group-users', labelAr: 'مندوبي المبيعات', labelEn: 'Sales Agents' },
  roles: { groupId: 'group-users', labelAr: 'الأدوار والصلاحيات', labelEn: 'Roles & Permissions' },
  'pos-register': { groupId: 'group-users', labelAr: 'حركة الشيفتات والمناوبات', labelEn: 'POS Register' },
  'sales-rep-report': { groupId: 'group-users', labelAr: 'تقرير مندوبي المبيعات', labelEn: 'Sales Rep Report' },

  // Accounting & Finance
  'accounts-chart': { groupId: 'group-accounts', labelAr: 'قائمة الحسابات', labelEn: 'Chart of Accounts' },
  'profit-loss': { groupId: 'group-accounts', labelAr: 'الدخل (الربح / الخسارة)', labelEn: 'Profit & Loss' },
  'trading-report': { groupId: 'group-accounts', labelAr: 'تقرير المتاجرة', labelEn: 'Trading Report' },
  'trial-balance': { groupId: 'group-accounts', labelAr: 'ميزان المراجعة', labelEn: 'Trial Balance' },
  'cash-flow': { groupId: 'group-accounts', labelAr: 'التدفق النقدي', labelEn: 'Cash Flow' },
  'balance-sheet': { groupId: 'group-accounts', labelAr: 'المركز المالي', labelEn: 'Balance Sheet' },
  vouchers: { groupId: 'group-accounts', labelAr: 'السندات', labelEn: 'Vouchers' },
  'account-movements': { groupId: 'group-accounts', labelAr: 'حركة الحسابات', labelEn: 'Account Movements' },
  cheques: { groupId: 'group-accounts', labelAr: 'الشيكات', labelEn: 'Checks' },
  checks: { groupId: 'group-accounts', labelAr: 'الشيكات', labelEn: 'Checks' },
  'equity-partners': { groupId: 'group-accounts', labelAr: 'الشركاء', labelEn: 'Partners' },
  partners: { groupId: 'group-accounts', labelAr: 'الشركاء', labelEn: 'Partners' },

  // Reports
  reports: { groupId: 'group-reports', labelAr: 'التقارير الشاملة', labelEn: 'Reports' },
  'stock-report': { groupId: 'group-reports', labelAr: 'تقرير المخزون', labelEn: 'Stock Report' },
  'stock-adjustment-report': { groupId: 'group-reports', labelAr: 'تقرير الجرد المخزني', labelEn: 'Stock Adjustment Report' },
  'trending-products': { groupId: 'group-reports', labelAr: 'الأصناف الشائعة', labelEn: 'Trending Products' },
  'items-report': { groupId: 'group-reports', labelAr: 'تقرير حركة الأصناف', labelEn: 'Items Movement' },
  'purchase-payments-report': { groupId: 'group-reports', labelAr: 'تقرير المدفوعات', labelEn: 'Purchase Payments Report' },
  'sell-payments-report': { groupId: 'group-reports', labelAr: 'تقرير المقبوضات', labelEn: 'Sell Payments Report' },
  'customer-group-report': { groupId: 'group-reports', labelAr: 'تقرير مجموعات العملاء', labelEn: 'Customer Group Report' },
  'tax-report': { groupId: 'group-reports', labelAr: 'تقرير وملخص الضريبة', labelEn: 'Tax Summary Report' },
  'audit-report': { groupId: 'group-reports', labelAr: 'تقرير الجرد والمراجعة الشامل', labelEn: 'Audit Report' },
  'activity-log': { groupId: 'group-reports', labelAr: 'سجل نشاطات الموظفين', labelEn: 'Activity Log' },

  // Settings & Branch / Printer Add-ons
  settings: { groupId: 'group-settings', labelAr: 'الإعدادات الرئيسية', labelEn: 'Main Settings' },
  branches: { groupId: 'group-settings', moduleId: 'multi_branches', labelAr: 'إدارة الفروع والمخازن', labelEn: 'Branches & Warehouses' },
  'invoice-schemes': { groupId: 'group-settings', labelAr: 'شكل الفاتورة', labelEn: 'Invoice Schemes' },
  barcodes: { groupId: 'group-settings', labelAr: 'إعدادات الباركود', labelEn: 'Barcode Settings' },
  printers: { groupId: 'group-settings', moduleId: 'multi_printers', labelAr: 'طابعات الإيصالات', labelEn: 'Receipt Printers' },
  'tax-rates': { groupId: 'group-settings', labelAr: 'معدلات الضرائب', labelEn: 'Tax Rates' },
  'notification-templates': { groupId: 'group-settings', labelAr: 'نماذج الإشعارات', labelEn: 'Notification Templates' },
  'types-of-service': { groupId: 'group-settings', labelAr: 'خدمات إضافية', labelEn: 'Types of Service' },

  // Module-Gated Feature Tabs
  installments: { moduleId: 'installments', labelAr: 'كشف الأقساط', labelEn: 'Installments' },
  'installment-plans': { moduleId: 'installments', labelAr: 'خطط الأقساط', labelEn: 'Installment Plans' },
  'installment-sells': { moduleId: 'installments', labelAr: 'كل مبيعات التقسيط', labelEn: 'Installment Sales' },
  'installment-customers': { moduleId: 'installments', labelAr: 'عملاء التقسيط', labelEn: 'Installment Customers' },
  'installment-report': { moduleId: 'installments', labelAr: 'تقرير الأقساط الإجمالي', labelEn: 'Installment Report' },
  'hr-payroll': { moduleId: 'hr', labelAr: 'شؤون الموظفين والرواتب (HR)', labelEn: 'HR & Payroll' },
  bookings: { moduleId: 'bookings', labelAr: 'إدارة الحجوزات', labelEn: 'Bookings' },
  emenu: { moduleId: 'emenu', labelAr: 'المنيو الإلكتروني (QR)', labelEn: 'Digital Menu' },
};

export function resolveTabAccessRule(tabId) {
  if (!tabId) return { alwaysAllowed: true };
  if (tabId.startsWith('addon-')) {
    const modId = tabId.replace('addon-', '');
    const mod = MARKETPLACE_MODULES.find((m) => m.id === modId);
    return {
      moduleId: modId,
      labelAr: mod?.nameAr || modId,
      labelEn: mod?.id || modId,
    };
  }
  if (tabId === 'superadmin') {
    return { superAdminOnly: true, labelAr: 'لوحة المدير العام', labelEn: 'Super Admin' };
  }
  return TAB_ACCESS_RULES[tabId] || { alwaysAllowed: true, labelAr: tabId, labelEn: tabId };
}

export function getPlanAccessContext({ settings = {}, plans = [], isSuperAdmin = false }) {
  const sub = settings.subscription || {};
  const activePlanObj = plans.find((p) => p.id === sub.planId) || null;
  const planAllowedModules = Array.isArray(activePlanObj?.allowedModules)
    ? activePlanObj.allowedModules
    : null;
  const subAllowedModules = Array.isArray(sub.allowedModules) ? sub.allowedModules : null;
  const effectiveAllowedModules = subAllowedModules ?? planAllowedModules;

  const planRestrictedGroups = Array.isArray(activePlanObj?.restrictedGroups)
    ? activePlanObj.restrictedGroups
    : [];
  const subRestrictedGroups = Array.isArray(sub.restrictedGroups) ? sub.restrictedGroups : [];
  const effectiveRestrictedGroups = sub.customModulesLocked
    ? subRestrictedGroups
    : Array.from(new Set([...planRestrictedGroups, ...subRestrictedGroups]));

  const sectorFocus = !isSuperAdmin && settings.activeSector?.focusMode ? settings.activeSector : null;

  const isModuleTrialActive = (modId) => {
    const tInfo = sub.moduleTrials?.[modId];
    if (!tInfo?.expiresAt) return false;
    return new Date(tInfo.expiresAt).getTime() > Date.now();
  };

  const isModuleAllowed = (modId) => {
    if (!modId) return true;
    if (isSuperAdmin) return true;
    if (isModuleTrialActive(modId)) return true;
    if (effectiveAllowedModules && !effectiveAllowedModules.includes(modId)) return false;
    if (sectorFocus && Array.isArray(sectorFocus.essentialModules)) {
      return sectorFocus.essentialModules.includes(modId);
    }
    return true;
  };

  const isGroupAllowed = (groupId) => {
    if (!groupId) return true;
    if (groupId === 'group-installments') return isModuleAllowed('installments');
    if (isSuperAdmin) return true;
    if (effectiveRestrictedGroups.includes(groupId)) return false;
    if (sectorFocus && Array.isArray(sectorFocus.coreGroups)) {
      return sectorFocus.coreGroups.includes(groupId);
    }
    return true;
  };

  const checkTabAccess = (tabId) => {
    const rule = resolveTabAccessRule(tabId);
    if (isSuperAdmin) return { allowed: true, rule };
    if (rule.superAdminOnly) {
      return { allowed: false, reason: 'admin', rule };
    }
    if (rule.alwaysAllowed) return { allowed: true, rule };

    if (rule.groupId && !isGroupAllowed(rule.groupId)) {
      const sec = CORE_APP_SECTIONS.find((s) => s.id === rule.groupId);
      return {
        allowed: false,
        reason: 'group',
        groupId: rule.groupId,
        groupLabelAr: sec?.label || rule.groupId,
        rule,
      };
    }

    if (rule.moduleId && !isModuleAllowed(rule.moduleId)) {
      const mod = MARKETPLACE_MODULES.find((m) => m.id === rule.moduleId);
      const minPlan = plans.find((p) => (p.allowedModules || []).includes(rule.moduleId)) || null;
      return {
        allowed: false,
        reason: 'module',
        moduleId: rule.moduleId,
        moduleInfo: mod || null,
        minPlan,
        rule,
      };
    }

    return { allowed: true, rule };
  };

  const maxBranches = Number(sub.maxBranches ?? activePlanObj?.maxBranches ?? 1);
  const maxUsers = Number(sub.maxUsers ?? activePlanObj?.maxUsers ?? 3);
  const maxPos = Number(sub.maxPos ?? activePlanObj?.maxPos ?? 1);

  return {
    sub,
    activePlanObj,
    effectiveAllowedModules,
    effectiveRestrictedGroups,
    sectorFocus,
    maxBranches,
    maxUsers,
    maxPos,
    isModuleTrialActive,
    isModuleAllowed,
    isGroupAllowed,
    checkTabAccess,
  };
}
