// Shared Reset Access Control & Page-Scope Mapping
// Strict rule: Reset buttons are hidden from ALL subscribers by default unless:
// 1) Logged-in user is Super Admin (المدير العام), OR
// 2) Super Admin explicitly granted this subscriber permission (`settings.subscription.allowResetButtons === true`)
//    AND the current user is Company Admin (or holds explicit `settings.reset_tools` role permission).

export function isSubscriberResetGranted(settings = {}) {
  return Boolean(settings?.subscription?.allowResetButtons === true);
}

export function canUseResetTools({
  isSuperAdmin = false,
  isCompanyAdmin = false,
  settings = {},
  hasPermission = null,
} = {}) {
  if (isSuperAdmin) return true;
  if (!isSubscriberResetGranted(settings)) return false;
  if (isCompanyAdmin) return true;
  return typeof hasPermission === 'function' && Boolean(hasPermission('settings.reset_tools'));
}

export const ALL_OPERATIONAL_ADDON_KEYS = [
  'pos_shifts',
  'sell_returns',
  'purchase_returns',
  'quotations',
  'purchase_requisitions',
  'purchase_orders',
  'bookings',
  'booking_resources',
  'booking_staff',
  'kitchen_orders',
  'restaurant_tables',
  'modifiers',
  'repair_jobs',
  'stock_transfers',
  'stock_adjustments',
  'store_orders',
  'treasury_remittances',
  'cash_transfers',
  'account_txns',
  'accounts',
  'vouchers',
  'bank_checks',
  'equity_partners',
  'equity_transactions',
  'mfg_recipes',
  'mfg_productions',
  'hr_employees',
  'hr_attendance',
  'hr_advances',
  'hr_adjustments',
  'hr_payroll',
  'hr_leaves',
  'staff_attendance',
  'realestate_projects',
  'realestate_units',
  'realestate_contracts',
  'realestate_collections',
  'realestate_brokers',
  'solar_sites',
  'solar_projects',
  'solar_collections',
  'solar_maintenance',
  'solar_logs',
  'solar_calculations',
  'salon_appointments',
  'salon_services',
  'salon_checkouts',
  'salon_packages',
  'salon_specialists',
  'salon_collections',
  'salon_supply_logs',
  'pm_projects',
  'pm_tasks',
  'pm_timesheets',
  'assets',
  'asset_allocations',
  'asset_maintenance',
  'discounts',
  'shipments',
];

export function getPageResetScope(tabId = '') {
  const id = String(tabId || '').trim();
  if (
    [
      'products',
      'products-create',
      'stock-report',
      'import-products',
      'import-opening-stock',
      'barcode-labels',
      'price-update',
    ].includes(id)
  ) {
    return {
      labelAr: 'بيانات الأصناف والمخزون',
      labelEn: 'Products & Inventory',
      collections: ['products'],
      addonKeys: ['stock_transfers', 'stock_adjustments'],
    };
  }
  if (['stock-transfers', 'stock-adjustments', 'stock-adjustment-report', 'items-report', 'audit-report'].includes(id)) {
    return {
      labelAr: 'سجلات النقل والجرد المخزني',
      labelEn: 'Stock Transfers & Adjustments',
      collections: [],
      addonKeys: ['stock_transfers', 'stock_adjustments'],
    };
  }
  if (['units', 'categories', 'brands', 'price-groups', 'catalog-meta'].includes(id)) {
    return {
      labelAr: 'الوحدات والمجموعات والماركات ومجموعات الأسعار',
      labelEn: 'Units, Categories, Brands & Price Groups',
      collections: [],
      addonKeys: ['units', 'categories', 'brands', 'price_groups'],
    };
  }
  if (
    [
      'pos',
      'sales',
      'sales-create',
      'sell-return',
      'quotations',
      'shipments',
      'discounts',
      'import-sales',
      'product-sell-report',
      'sell-payments-report',
      'sales-rep-report',
      'service-staff-report',
      'sales-commission-agents',
      'trending-products',
    ].includes(id)
  ) {
    return {
      labelAr: 'بيانات المبيعات والفواتير والمرتجعات',
      labelEn: 'Sales, Invoices & Returns',
      collections: ['invoices'],
      addonKeys: ['sell_returns', 'quotations', 'store_orders', 'discounts', 'shipments'],
    };
  }
  if (
    [
      'purchases',
      'purchases-create',
      'purchase-requisition',
      'purchase-order',
      'purchase-return',
      'product-purchase-report',
      'purchase-payments-report',
    ].includes(id)
  ) {
    return {
      labelAr: 'بيانات المشتريات ومرتجعاتها',
      labelEn: 'Purchases & Purchase Returns',
      collections: ['purchases'],
      addonKeys: ['purchase_returns', 'purchase_requisitions', 'purchase_orders'],
    };
  }
  if (['expenses', 'expenses-create', 'expense-categories', 'expense-report'].includes(id)) {
    return {
      labelAr: 'بيانات المصاريف وفئاتها',
      labelEn: 'Expenses & Categories',
      collections: ['expenses'],
      addonKeys: ['expense_categories'],
    };
  }
  if (
    [
      'contacts',
      'contacts-customers',
      'contacts-suppliers',
      'customer-groups',
      'contacts-report',
      'customer-group-report',
      'import-contacts',
    ].includes(id)
  ) {
    return {
      labelAr: 'بيانات العملاء والموردين',
      labelEn: 'Customers & Suppliers',
      collections: ['contacts'],
      addonKeys: ['customer_groups'],
    };
  }
  if (id === 'installments' || id.startsWith('installment-')) {
    return {
      labelAr: 'بيانات الأقساط وعقود التقسيط',
      labelEn: 'Installment Plans & Debt Settlements',
      collections: ['installments'],
      addonKeys: ['installment_plans', 'installment_payments'],
    };
  }
  if (id === 'cheques' || id === 'checks') {
    return {
      labelAr: 'بيانات الشيكات البنكية',
      labelEn: 'Checks',
      collections: ['checks'],
      addonKeys: ['bank_checks'],
    };
  }
  if (id === 'treasury' || id === 'treasury-report') {
    return {
      labelAr: 'بيانات الخزينة والتوريدات وتصفية الموظفين',
      labelEn: 'Treasury & Remittances',
      collections: [],
      addonKeys: ['treasury_remittances', 'cash_transfers', 'account_txns'],
    };
  }
  if (['equity-partners', 'partners'].includes(id)) {
    return {
      labelAr: 'بيانات الشركاء وحركاتهم المالية',
      labelEn: 'Equity Partners & Transactions',
      collections: [],
      addonKeys: ['equity_partners', 'equity_transactions'],
    };
  }
  if (
    [
      'accounts-chart',
      'profit-loss',
      'trading-report',
      'trial-balance',
      'cash-flow',
      'balance-sheet',
      'vouchers',
      'account-movements',
      'reports',
      'tax-report',
    ].includes(id)
  ) {
    return {
      labelAr: 'الحسابات والقيود والسندات والتقارير المالية',
      labelEn: 'Accounts, Vouchers & Ledgers',
      collections: [],
      addonKeys: ['accounts', 'account_txns', 'vouchers', 'cash_transfers'],
    };
  }
  if (id === 'pos-register') {
    return {
      labelAr: 'سجلات الشيفتات والمناوبات',
      labelEn: 'Shifts & Cash Registers',
      collections: [],
      addonKeys: ['pos_shifts'],
    };
  }
  if (['bookings', 'tables', 'kitchen', 'modifiers', 'emenu'].includes(id)) {
    return {
      labelAr: 'بيانات الحجوزات والطاولات والمطبخ والمنيو',
      labelEn: 'Bookings, Tables, Kitchen & Menu',
      collections: [],
      addonKeys: ['bookings', 'booking_resources', 'booking_staff', 'kitchen_orders', 'restaurant_tables', 'modifiers'],
    };
  }
  if (id === 'pos-repair') {
    return {
      labelAr: 'بيانات وتذاكر قسم الصيانة',
      labelEn: 'Repair & Maintenance Tickets',
      collections: [],
      addonKeys: ['repair_jobs'],
    };
  }
  if (id === 'addon-manufacturing') {
    return {
      labelAr: 'وصفات التصنيع وأوامر الإنتاج',
      labelEn: 'Manufacturing Recipes & Production',
      collections: [],
      addonKeys: ['mfg_recipes', 'mfg_productions'],
    };
  }
  if (['hr-payroll', 'activity-log'].includes(id)) {
    return {
      labelAr: 'بيانات الموارد البشرية والحضور والرواتب',
      labelEn: 'HR, Attendance & Payroll',
      collections: [],
      addonKeys: ['hr_employees', 'hr_attendance', 'hr_advances', 'hr_adjustments', 'hr_payroll', 'hr_leaves', 'staff_attendance'],
    };
  }
  if (id === 'users') {
    return {
      labelAr: 'قائمة الموظفين وحسابات المستخدمين',
      labelEn: 'Staff Accounts',
      collections: ['staff'],
      addonKeys: [],
    };
  }
  if (['branches', 'printers', 'pos-terminals'].includes(id)) {
    return {
      labelAr: 'بيانات الفروع الإضافية والطابعات ونقاط البيع',
      labelEn: 'Branches, Printers & Terminals',
      collections: [],
      addonKeys: ['branches', 'branch_staff_map', 'printers', 'pos_terminals'],
    };
  }
  if (id.startsWith('realestate-')) {
    return {
      labelAr: 'بيانات قطاع العقارات (مشاريع، وحدات، عقود، تحصيلات)',
      labelEn: 'Real Estate Projects, Units & Contracts',
      collections: [],
      addonKeys: ['realestate_projects', 'realestate_units', 'realestate_contracts', 'realestate_collections', 'realestate_brokers'],
    };
  }
  if (id.startsWith('solar-')) {
    return {
      labelAr: 'بيانات قطاع الطاقة الشمسية (معاينات، مشاريع، صيانة)',
      labelEn: 'Solar Sites, Projects & Maintenance',
      collections: [],
      addonKeys: ['solar_sites', 'solar_projects', 'solar_collections', 'solar_maintenance', 'solar_logs', 'solar_calculations'],
    };
  }
  if (id.startsWith('salon-')) {
    return {
      labelAr: 'بيانات قسم الكوافيرات ومستلزماتها (مواعيد، كاشير، باقات، عمولات)',
      labelEn: 'Salons Appointments, Checkouts & Packages',
      collections: [],
      addonKeys: ['salon_appointments', 'salon_services', 'salon_checkouts', 'salon_packages', 'salon_specialists', 'salon_collections', 'salon_supply_logs'],
    };
  }
  if (id.startsWith('addon-')) {
    const modKey = id.replace('addon-', '').replace(/-/g, '_');
    return {
      labelAr: `بيانات قسم (${modKey})`,
      labelEn: `Module (${modKey}) Data`,
      collections: [],
      addonKeys: [],
      addonPrefix: modKey,
    };
  }
  return {
    isFullAccountScope: true,
    labelAr: 'البيانات التشغيلية الكاملة للحساب النشط',
    labelEn: 'Full Active Account Operational Data',
    collections: ['products', 'contacts', 'invoices', 'purchases', 'expenses', 'checks', 'installments'],
    addonKeys: ALL_OPERATIONAL_ADDON_KEYS,
  };
}
