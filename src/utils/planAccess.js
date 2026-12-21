import { MARKETPLACE_MODULES } from '../data/seedData';
import { CORE_APP_SECTIONS } from '../data/sectorPresets';

export const REALESTATE_SUBPAGES = [
  { id: 'realestate-dashboard', labelAr: 'لوحة العقارات', labelEn: 'Real Estate Overview' },
  { id: 'realestate-units', labelAr: 'المشاريع والوحدات العقارية', labelEn: 'Projects & Units' },
  { id: 'realestate-sales', labelAr: 'عقود البيع والتمليك والحجوزات', labelEn: 'Sales & Reservations' },
  { id: 'realestate-leases', labelAr: 'عقود الإيجار والتحصيل', labelEn: 'Leases & Rent Collection' },
  { id: 'realestate-commissions', labelAr: 'الوسطاء والعمولات العقارية', labelEn: 'Brokers & Commissions' },
  { id: 'realestate-expenses', labelAr: 'مصروفات وصيانة العقارات', labelEn: 'Property Expenses & Maintenance' },
  { id: 'realestate-reports', labelAr: 'تقارير وأرباح العقارات', labelEn: 'Real Estate P&L Reports' },
  { id: 'realestate-settings', labelAr: 'إعدادات تشغيل صفحات العقارات', labelEn: 'Real Estate Page Settings' },
];

export const SOLAR_SUBPAGES = [
  { id: 'solar-dashboard', labelAr: 'لوحة الطاقة الشمسية', labelEn: 'Solar Dashboard' },
  { id: 'solar-calculator', labelAr: 'حاسبة الأحمال والتصميم الهندسي', labelEn: 'Solar Load Calculator' },
  { id: 'solar-sites', labelAr: 'المعاينات الفنية والمواقع', labelEn: 'Site Surveys' },
  { id: 'solar-projects', labelAr: 'عقود التوريد والتركيب والمخزون', labelEn: 'Installations & Contracts' },
  { id: 'solar-maintenance', labelAr: 'الصيانة الدورية والضمانات', labelEn: 'Maintenance & Warranties' },
  { id: 'solar-monitoring', labelAr: 'مراقبة الإنتاجية والعائد (kWh)', labelEn: 'Generation & ROI Monitor' },
  { id: 'solar-expenses', labelAr: 'مصروفات التركيب والمهندسين', labelEn: 'Installation Expenses' },
  { id: 'solar-reports', labelAr: 'تقارير وأرباح الطاقة الشمسية', labelEn: 'Solar P&L Reports' },
  { id: 'solar-settings', labelAr: 'إعدادات تشغيل صفحات الطاقة الشمسية', labelEn: 'Solar Page Settings' },
];

export const SALON_SUBPAGES = [
  { id: 'salon-dashboard', labelAr: 'لوحة الكوافير ومستلزماته', labelEn: 'Salon Overview' },
  { id: 'salon-appointments', labelAr: 'حجز المواعيد والكراسي', labelEn: 'Appointments & Chairs' },
  { id: 'salon-pos', labelAr: 'كاشير الخدمات والمستلزمات', labelEn: 'Services & Supplies POS' },
  { id: 'salon-supplies', labelAr: 'مخزون مستلزمات الكوافير', labelEn: 'Salon Supplies Inventory' },
  { id: 'salon-packages', labelAr: 'باقات العرائس والاشتراكات', labelEn: 'Bridal & VIP Packages' },
  { id: 'salon-specialists', labelAr: 'المتخصصين والكوافيرات والعمولات', labelEn: 'Stylists & Commissions' },
  { id: 'salon-expenses', labelAr: 'مصروفات تشغيل الكوافير', labelEn: 'Salon Expenses' },
  { id: 'salon-reports', labelAr: 'تقارير وأرباح الكوافير ومستلزماته', labelEn: 'Salon P&L Reports' },
  { id: 'salon-settings', labelAr: 'إعدادات تشغيل قسم الكوافير', labelEn: 'Salon Page Settings' },
];

// Maps every sidebar / router tab ID to its parent core group and/or required marketplace module
export const TAB_ACCESS_RULES = {
  // Always accessible core navigation
  index: { alwaysAllowed: true, labelAr: 'الرئيسية', labelEn: 'Home' },
  dashboard: { alwaysAllowed: true, labelAr: 'لوحة المتابعة', labelEn: 'Dashboard' },
  subscription: { rolePermsAny: ['subscription.view'], labelAr: 'الاشتراك والباقات', labelEn: 'Subscription' },
  apps: { groupId: 'apps', rolePermsAny: ['marketplace.view'], labelAr: 'سوق الإضافات', labelEn: 'Marketplace' },

  // Sales & POS
  pos: { groupId: 'group-sales', rolePermsAny: ['pos.view', 'pos.create'], labelAr: 'الكاشير (POS)', labelEn: 'POS' },
  'pos-terminals': { groupId: 'group-sales', rolePermsAny: ['pos.view', 'pos.create', 'branches.view', 'settings.business'], labelAr: 'نقاط البيع السريعة (POS)', labelEn: 'Express POS Terminals' },
  'pos-repair': { groupId: 'group-sales', moduleId: 'maintenance', rolePermsAny: ['repair.access', 'module.maintenance', 'pos.create'], labelAr: 'إدارة قسم الصيانة (POS)', labelEn: 'POS Repair' },
  'sales-create': { groupId: 'group-sales', rolePermsAny: ['sell.create', 'pos.create'], labelAr: 'إضافة مبيعات', labelEn: 'Add Sale' },
  sales: { groupId: 'group-sales', rolePermsAny: ['sell.view_all', 'sell.view_own', 'pos.view'], labelAr: 'كل المبيعات', labelEn: 'All Sales' },
  quotations: { groupId: 'group-sales', rolePermsAny: ['quotation.view_all', 'quotation.view_own', 'sell.create'], labelAr: 'عروض الأسعار', labelEn: 'Quotations' },
  'sell-return': { groupId: 'group-sales', rolePermsAny: ['sell.returns_all', 'sell.returns_own', 'sell.view_all'], labelAr: 'مرجع المبيعات', labelEn: 'Sales Return' },
  shipments: { groupId: 'group-sales', rolePermsAny: ['shipment.view_all', 'shipment.view_own', 'shipment.pending_only'], labelAr: 'الشحن والتوصيل', labelEn: 'Shipments' },
  discounts: { groupId: 'group-sales', rolePermsAny: ['sell.manage_discount'], labelAr: 'خصومات ترويجية', labelEn: 'Discounts' },
  'import-sales': { groupId: 'group-sales', rolePermsAny: ['excel.import', 'sell.create'], labelAr: 'استيراد المبيعات', labelEn: 'Import Sales' },
  'product-sell-report': { groupId: 'group-sales', rolePermsAny: ['report.purchase_sell', 'sell.view_all'], labelAr: 'تقرير المبيعات المفصل', labelEn: 'Sales Detail Report' },

  // Purchases
  purchases: { groupId: 'group-purchases', rolePermsAny: ['purchase.view_all', 'purchase.view_own', 'purchase.create'], labelAr: 'كل المشتريات', labelEn: 'All Purchases' },
  'purchases-create': { groupId: 'group-purchases', rolePermsAny: ['purchase.create'], labelAr: 'إضافة مشتريات', labelEn: 'Add Purchase' },
  'purchase-requisition': { groupId: 'group-purchases', rolePermsAny: ['pr.view_all', 'pr.view_own', 'pr.create'], labelAr: 'طلب شراء', labelEn: 'Purchase Requisition' },
  'purchase-order': { groupId: 'group-purchases', rolePermsAny: ['po.view_all', 'po.view_own', 'po.create'], labelAr: 'طلبية الشراء', labelEn: 'Purchase Order' },
  'purchase-return': { groupId: 'group-purchases', rolePermsAny: ['purchase.view_all', 'purchase.update'], labelAr: 'مرجع المشتريات', labelEn: 'Purchase Return' },
  'product-purchase-report': { groupId: 'group-purchases', rolePermsAny: ['report.purchase_sell', 'purchase.view_all'], labelAr: 'تقرير المشتريات', labelEn: 'Purchases Report' },

  // Expenses
  expenses: { groupId: 'group-expenses', rolePermsAny: ['expense.view_all', 'expense.view_own', 'expense.create'], labelAr: 'قائمة المصاريف', labelEn: 'Expenses List' },
  'expenses-create': { groupId: 'group-expenses', rolePermsAny: ['expense.create'], labelAr: 'إضافة مصروف', labelEn: 'Add Expense' },
  'expense-categories': { groupId: 'group-expenses', rolePermsAny: ['expense.view_all', 'expense.create'], labelAr: 'فئات المصاريف', labelEn: 'Expense Categories' },
  'expense-report': { groupId: 'group-expenses', rolePermsAny: ['report.expenses', 'expense.view_all'], labelAr: 'تقرير المصاريف', labelEn: 'Expense Report' },

  // Contacts
  contacts: { groupId: 'group-contacts', rolePermsAny: ['customer.view_all', 'customer.view_own', 'supplier.view_all', 'supplier.view_own'], labelAr: 'الموردين والعملاء', labelEn: 'Contacts' },
  'contacts-customers': { groupId: 'group-contacts', rolePermsAny: ['customer.view_all', 'customer.view_own', 'customer.create'], labelAr: 'العملاء', labelEn: 'Customers' },
  'contacts-suppliers': { groupId: 'group-contacts', rolePermsAny: ['supplier.view_all', 'supplier.view_own', 'supplier.create'], labelAr: 'الموردين', labelEn: 'Suppliers' },
  'customer-groups': { groupId: 'group-contacts', rolePermsAny: ['customer.view_all', 'customer.update'], labelAr: 'مجموعات العملاء', labelEn: 'Customer Groups' },
  'contacts-report': { groupId: 'group-contacts', rolePermsAny: ['report.contacts'], labelAr: 'تقرير الموردين والعملاء', labelEn: 'Contacts Report' },
  'import-contacts': { groupId: 'group-contacts', rolePermsAny: ['excel.import', 'customer.create', 'supplier.create'], labelAr: 'استيراد العملاء والموردين', labelEn: 'Import Contacts' },

  // Products & Inventory
  products: { groupId: 'group-products', rolePermsAny: ['product.view', 'product.create'], labelAr: 'كل الأصناف', labelEn: 'All Products' },
  'products-create': { groupId: 'group-products', rolePermsAny: ['product.create'], labelAr: 'إضافة صنف', labelEn: 'Add Product' },
  'stock-transfers': { groupId: 'group-products', rolePermsAny: ['product.update', 'purchase.create'], labelAr: 'نقل مخزني', labelEn: 'Stock Transfers' },
  'stock-adjustments': { groupId: 'group-products', rolePermsAny: ['product.update', 'purchase.create'], labelAr: 'المخزون التالف', labelEn: 'Damaged Stock' },
  'barcode-labels': { groupId: 'group-products', rolePermsAny: ['product.view'], labelAr: 'طباعة الملصقات', labelEn: 'Barcode Labels' },
  units: { groupId: 'group-products', rolePermsAny: ['unit.view', 'unit.create', 'product.view'], labelAr: 'وحدات الأصناف', labelEn: 'Units' },
  categories: { groupId: 'group-products', rolePermsAny: ['category.view', 'category.create', 'product.view'], labelAr: 'مجموعات الأصناف', labelEn: 'Categories' },
  'price-update': { groupId: 'group-products', rolePermsAny: ['product.update'], labelAr: 'تحديث الأسعار', labelEn: 'Update Prices' },
  'price-groups': { groupId: 'group-products', rolePermsAny: ['pg.default', 'pg.wholesale', 'pg.vip', 'product.view'], labelAr: 'مجموعات الأسعار', labelEn: 'Price Groups' },
  brands: { groupId: 'group-products', rolePermsAny: ['brand.view', 'brand.create', 'product.view'], labelAr: 'ماركات الأصناف', labelEn: 'Brands' },
  'import-products': { groupId: 'group-products', rolePermsAny: ['excel.import', 'product.create'], labelAr: 'استيراد بيانات الأصناف', labelEn: 'Import Products' },
  'import-opening-stock': { groupId: 'group-products', rolePermsAny: ['product.opening_stock', 'product.create'], labelAr: 'استيراد كميات افتتاحية', labelEn: 'Import Opening Stock' },
  'catalog-meta': { groupId: 'group-products', rolePermsAny: ['product.view', 'product.create'], labelAr: 'بيانات الأصناف', labelEn: 'Catalog Meta' },

  // Users & Roles
  users: { groupId: 'group-users', rolePermsAny: ['user.view', 'user.create', 'user.update', 'user.delete', 'user.change_password'], labelAr: 'الموظفين', labelEn: 'Users' },
  'sales-commission-agents': { groupId: 'group-users', rolePermsAny: ['report.sales_rep', 'user.view'], labelAr: 'مندوبي المبيعات', labelEn: 'Sales Agents' },
  roles: { groupId: 'group-users', rolePermsAny: ['roles.view', 'roles.create', 'roles.update', 'roles.delete'], labelAr: 'الأدوار والصلاحيات', labelEn: 'Roles & Permissions' },
  'pos-register': { groupId: 'group-users', rolePermsAny: ['register.view', 'report.register', 'pos.view'], labelAr: 'حركة الشيفتات والمناوبات', labelEn: 'POS Register' },
  'sales-rep-report': { groupId: 'group-users', rolePermsAny: ['report.sales_rep'], labelAr: 'تقرير مندوبي المبيعات', labelEn: 'Sales Rep Report' },

  // Accounting & Finance
  treasury: { groupId: 'group-accounts', moduleId: 'treasury', rolePermsAny: ['treasury.access', 'module.treasury', 'account.enable'], labelAr: 'الخزينة والتوريدات', labelEn: 'Treasury & Remittances' },
  'treasury-report': { groupId: 'group-accounts', moduleId: 'treasury', rolePermsAny: ['treasury.report', 'treasury.access', 'module.treasury', 'account.enable'], labelAr: 'تقرير توريدات وتصفية الموظفين', labelEn: 'Staff Treasury Settlement' },
  'accounts-chart': { groupId: 'group-accounts', rolePermsAny: ['account.enable', 'account.edit_tx'], labelAr: 'قائمة الحسابات', labelEn: 'Chart of Accounts' },
  'profit-loss': { groupId: 'group-accounts', rolePermsAny: ['report.profit_loss', 'account.enable'], labelAr: 'الدخل (الربح / الخسارة)', labelEn: 'Profit & Loss' },
  'trading-report': { groupId: 'group-accounts', rolePermsAny: ['report.profit_loss', 'account.enable'], labelAr: 'تقرير المتاجرة', labelEn: 'Trading Report' },
  'trial-balance': { groupId: 'group-accounts', rolePermsAny: ['account.enable', 'report.profit_loss'], labelAr: 'ميزان المراجعة', labelEn: 'Trial Balance' },
  'cash-flow': { groupId: 'group-accounts', rolePermsAny: ['account.enable', 'report.profit_loss'], labelAr: 'التدفق النقدي', labelEn: 'Cash Flow' },
  'balance-sheet': { groupId: 'group-accounts', rolePermsAny: ['account.enable', 'report.profit_loss'], labelAr: 'المركز المالي', labelEn: 'Balance Sheet' },
  vouchers: { groupId: 'group-accounts', rolePermsAny: ['account.enable', 'account.edit_tx', 'sell.add_payment', 'purchase.add_payment'], labelAr: 'السندات', labelEn: 'Vouchers' },
  'account-movements': { groupId: 'group-accounts', rolePermsAny: ['account.enable'], labelAr: 'حركة الحسابات', labelEn: 'Account Movements' },
  cheques: { groupId: 'group-accounts', rolePermsAny: ['cheques.view', 'cheques.create', 'account.enable'], labelAr: 'الشيكات', labelEn: 'Checks' },
  checks: { groupId: 'group-accounts', rolePermsAny: ['cheques.view', 'cheques.create', 'account.enable'], labelAr: 'الشيكات', labelEn: 'Checks' },
  'equity-partners': { groupId: 'group-accounts', rolePermsAny: ['partners.view', 'partners.manage', 'partners.reports'], labelAr: 'الشركاء', labelEn: 'Partners' },
  partners: { groupId: 'group-accounts', rolePermsAny: ['partners.view', 'partners.manage', 'partners.reports'], labelAr: 'الشركاء', labelEn: 'Partners' },

  // Reports
  reports: { groupId: 'group-reports', rolePermsAny: ['report.purchase_sell', 'report.stock', 'report.profit_loss', 'report.tax', 'report.contacts', 'report.expenses'], labelAr: 'التقارير الشاملة', labelEn: 'Reports' },
  'stock-report': { groupId: 'group-reports', rolePermsAny: ['report.stock'], labelAr: 'تقرير المخزون', labelEn: 'Stock Report' },
  'stock-adjustment-report': { groupId: 'group-reports', rolePermsAny: ['report.stock'], labelAr: 'تقرير الجرد المخزني', labelEn: 'Stock Adjustment Report' },
  'trending-products': { groupId: 'group-reports', rolePermsAny: ['report.trending', 'report.purchase_sell'], labelAr: 'الأصناف الشائعة', labelEn: 'Trending Products' },
  'items-report': { groupId: 'group-reports', rolePermsAny: ['report.stock', 'report.purchase_sell'], labelAr: 'تقرير حركة الأصناف', labelEn: 'Items Movement' },
  'purchase-payments-report': { groupId: 'group-reports', rolePermsAny: ['report.purchase_sell', 'purchase.view_all'], labelAr: 'تقرير المدفوعات', labelEn: 'Purchase Payments Report' },
  'sell-payments-report': { groupId: 'group-reports', rolePermsAny: ['report.purchase_sell', 'sell.view_all'], labelAr: 'تقرير المقبوضات', labelEn: 'Sell Payments Report' },
  'customer-group-report': { groupId: 'group-reports', rolePermsAny: ['report.contacts'], labelAr: 'تقرير مجموعات العملاء', labelEn: 'Customer Group Report' },
  'tax-report': { groupId: 'group-reports', rolePermsAny: ['report.tax', 'tax.view'], labelAr: 'تقرير وملخص الضريبة', labelEn: 'Tax Summary Report' },
  'audit-report': { groupId: 'group-reports', rolePermsAny: ['report.stock', 'report.profit_loss', 'user.view'], labelAr: 'تقرير الجرد والمراجعة الشامل', labelEn: 'Audit Report' },
  'activity-log': { groupId: 'group-reports', rolePermsAny: ['user.view', 'roles.view'], labelAr: 'سجل نشاطات الموظفين', labelEn: 'Activity Log' },

  // Settings & Branch / Printer Add-ons
  settings: { groupId: 'group-settings', rolePermsAny: ['settings.business', 'settings.access'], labelAr: 'الإعدادات الرئيسية', labelEn: 'Main Settings' },
  branches: { groupId: 'group-settings', moduleId: 'multi_branches', rolePermsAny: ['branches.view', 'branches.create', 'branches.update', 'settings.business'], labelAr: 'إدارة الفروع والمخازن', labelEn: 'Branches & Warehouses' },
  'invoice-schemes': { groupId: 'group-settings', rolePermsAny: ['settings.invoice', 'settings.business'], labelAr: 'شكل الفاتورة', labelEn: 'Invoice Schemes' },
  barcodes: { groupId: 'group-settings', rolePermsAny: ['settings.barcode', 'settings.business'], labelAr: 'إعدادات الباركود', labelEn: 'Barcode Settings' },
  printers: { groupId: 'group-settings', moduleId: 'multi_printers', rolePermsAny: ['printers.view', 'printers.create', 'printers.update', 'settings.printers'], labelAr: 'طابعات الإيصالات', labelEn: 'Receipt Printers' },
  'tax-rates': { groupId: 'group-settings', rolePermsAny: ['tax.view', 'tax.create', 'tax.update', 'settings.business'], labelAr: 'معدلات الضرائب', labelEn: 'Tax Rates' },
  'notification-templates': { groupId: 'group-settings', rolePermsAny: ['settings.business'], labelAr: 'نماذج الإشعارات', labelEn: 'Notification Templates' },
  'types-of-service': { groupId: 'group-settings', rolePermsAny: ['settings.business', 'sell.extra_services'], labelAr: 'خدمات إضافية', labelEn: 'Types of Service' },

  // Module-Gated Feature Tabs
  installments: { moduleId: 'installments', rolePermsAny: ['installments.access', 'module.installments'], labelAr: 'كشف الأقساط', labelEn: 'Installments' },
  'installment-plans': { moduleId: 'installments', rolePermsAny: ['installments.access', 'module.installments'], labelAr: 'خطط الأقساط', labelEn: 'Installment Plans' },
  'installment-sells': { moduleId: 'installments', rolePermsAny: ['installments.access', 'module.installments'], labelAr: 'كل مبيعات التقسيط', labelEn: 'Installment Sales' },
  'installment-customers': { moduleId: 'installments', rolePermsAny: ['installments.access', 'module.installments'], labelAr: 'عملاء التقسيط', labelEn: 'Installment Customers' },
  'installment-debts': { moduleId: 'installments', rolePermsAny: ['installments.access', 'module.installments'], labelAr: 'سداد الديون', labelEn: 'Debt Settlement' },
  'installment-report': { moduleId: 'installments', rolePermsAny: ['installments.access', 'module.installments'], labelAr: 'تقرير الأقساط الإجمالي', labelEn: 'Installment Report' },
  'hr-payroll': { moduleId: 'hr', rolePermsAny: ['hr.access', 'module.hr'], labelAr: 'شؤون الموظفين والرواتب (HR)', labelEn: 'HR & Payroll' },
  bookings: { moduleId: 'bookings', rolePermsAny: ['bookings.view_all', 'bookings.view_own', 'module.bookings', 'hms.access', 'sell.create'], labelAr: 'إدارة الحجوزات', labelEn: 'Bookings' },
  kitchen: { groupId: 'group-sales', rolePermsAny: ['pos.view', 'pos.create', 'sell.view_all', 'product.view'], labelAr: 'إدارة المطبخ (المطعم)', labelEn: 'Kitchen Display' },
  modifiers: { groupId: 'group-settings', rolePermsAny: ['product.view', 'product.create', 'settings.business'], labelAr: 'مجموعة الإضافات (Modifiers)', labelEn: 'Modifiers' },
  tables: { groupId: 'group-settings', rolePermsAny: ['settings.business', 'pos.view', 'bookings.view_all'], labelAr: 'الطاولات والأجنحة', labelEn: 'Tables & Suites' },
  'service-staff-report': { groupId: 'group-reports', rolePermsAny: ['report.sales_rep', 'sell.view_all', 'pos.view'], labelAr: 'تقرير موظفي الخدمة والطاولات', labelEn: 'Service Staff Report' },
  emenu: { moduleId: 'emenu', rolePermsAny: ['module.emenu', 'product.view'], labelAr: 'المنيو الإلكتروني (QR)', labelEn: 'Digital Menu' },
  'realestate-dashboard': {
    moduleId: 'realestate',
    rolePermsAny: ['realestate.access', 'realestate.units_view', 'realestate.reports', 'module.realestate'],
    labelAr: 'لوحة العقارات',
    labelEn: 'Real Estate Overview',
  },
  'realestate-units': {
    moduleId: 'realestate',
    rolePermsAny: ['realestate.units_view', 'realestate.units_manage', 'realestate.access', 'module.realestate'],
    labelAr: 'المشاريع والوحدات العقارية',
    labelEn: 'Projects & Units',
  },
  'realestate-sales': {
    moduleId: 'realestate',
    rolePermsAny: ['realestate.sales_view', 'realestate.sales_manage', 'realestate.collect', 'realestate.access', 'module.realestate'],
    labelAr: 'عقود البيع والتمليك والحجوزات',
    labelEn: 'Sales & Reservations',
  },
  'realestate-leases': {
    moduleId: 'realestate',
    rolePermsAny: ['realestate.leases_view', 'realestate.leases_manage', 'realestate.collect', 'realestate.access', 'module.realestate'],
    labelAr: 'عقود الإيجار والتحصيل',
    labelEn: 'Leases & Rent Collection',
  },
  'realestate-commissions': {
    moduleId: 'realestate',
    rolePermsAny: ['realestate.commissions', 'realestate.access', 'module.realestate'],
    labelAr: 'الوسطاء والعمولات العقارية',
    labelEn: 'Brokers & Commissions',
  },
  'realestate-expenses': {
    moduleId: 'realestate',
    rolePermsAny: ['realestate.expenses', 'realestate.access', 'module.realestate'],
    labelAr: 'مصروفات وصيانة العقارات',
    labelEn: 'Property Expenses & Maintenance',
  },
  'realestate-reports': {
    moduleId: 'realestate',
    rolePermsAny: ['realestate.reports', 'realestate.access', 'module.realestate'],
    labelAr: 'تقارير وأرباح العقارات',
    labelEn: 'Real Estate P&L Reports',
  },
  'realestate-settings': {
    moduleId: 'realestate',
    rolePermsAny: ['realestate.settings', 'realestate.access', 'module.realestate'],
    labelAr: 'إعدادات تشغيل صفحات العقارات',
    labelEn: 'Real Estate Page Settings',
  },
  'solar-dashboard': {
    moduleId: 'solar',
    rolePermsAny: ['solar.access', 'solar.projects_view', 'solar.reports', 'module.solar'],
    labelAr: 'لوحة الطاقة الشمسية',
    labelEn: 'Solar Dashboard',
  },
  'solar-calculator': {
    moduleId: 'solar',
    rolePermsAny: ['solar.calculator', 'solar.access', 'module.solar'],
    labelAr: 'حاسبة الأحمال والتصميم الهندسي',
    labelEn: 'Solar Load Calculator',
  },
  'solar-sites': {
    moduleId: 'solar',
    rolePermsAny: ['solar.sites_view', 'solar.sites_manage', 'solar.access', 'module.solar'],
    labelAr: 'المعاينات الفنية والمواقع',
    labelEn: 'Site Surveys',
  },
  'solar-projects': {
    moduleId: 'solar',
    rolePermsAny: ['solar.projects_view', 'solar.projects_manage', 'solar.collect', 'solar.access', 'module.solar'],
    labelAr: 'عقود التوريد والتركيب والمخزون',
    labelEn: 'Installations & Contracts',
  },
  'solar-maintenance': {
    moduleId: 'solar',
    rolePermsAny: ['solar.maintenance', 'solar.access', 'module.solar'],
    labelAr: 'الصيانة الدورية والضمانات',
    labelEn: 'Maintenance & Warranties',
  },
  'solar-monitoring': {
    moduleId: 'solar',
    rolePermsAny: ['solar.monitoring', 'solar.reports', 'solar.access', 'module.solar'],
    labelAr: 'مراقبة الإنتاجية والعائد (kWh)',
    labelEn: 'Generation & ROI Monitor',
  },
  'solar-expenses': {
    moduleId: 'solar',
    rolePermsAny: ['solar.expenses', 'solar.access', 'module.solar'],
    labelAr: 'مصروفات التركيب والمهندسين',
    labelEn: 'Installation Expenses',
  },
  'solar-reports': {
    moduleId: 'solar',
    rolePermsAny: ['solar.reports', 'solar.access', 'module.solar'],
    labelAr: 'تقارير وأرباح الطاقة الشمسية',
    labelEn: 'Solar P&L Reports',
  },
  'solar-settings': {
    moduleId: 'solar',
    rolePermsAny: ['solar.settings', 'solar.access', 'module.solar'],
    labelAr: 'إعدادات تشغيل صفحات الطاقة الشمسية',
    labelEn: 'Solar Page Settings',
  },
  'salon-dashboard': {
    moduleId: 'salons',
    rolePermsAny: ['salons.access', 'salons.pos', 'salons.reports', 'module.salons'],
    labelAr: 'لوحة الكوافير ومستلزماته',
    labelEn: 'Salon Overview',
  },
  'salon-appointments': {
    moduleId: 'salons',
    rolePermsAny: ['salons.appointments_view', 'salons.appointments_manage', 'salons.access', 'module.salons'],
    labelAr: 'حجز المواعيد والكراسي',
    labelEn: 'Appointments & Chairs',
  },
  'salon-pos': {
    moduleId: 'salons',
    rolePermsAny: ['salons.pos', 'salons.access', 'module.salons'],
    labelAr: 'كاشير الخدمات والمستلزمات',
    labelEn: 'Services & Supplies POS',
  },
  'salon-supplies': {
    moduleId: 'salons',
    rolePermsAny: ['salons.supplies', 'salons.access', 'module.salons'],
    labelAr: 'مخزون مستلزمات الكوافير',
    labelEn: 'Salon Supplies Inventory',
  },
  'salon-packages': {
    moduleId: 'salons',
    rolePermsAny: ['salons.packages', 'salons.access', 'module.salons'],
    labelAr: 'باقات العرائس والاشتراكات',
    labelEn: 'Bridal & VIP Packages',
  },
  'salon-specialists': {
    moduleId: 'salons',
    rolePermsAny: ['salons.specialists', 'salons.access', 'module.salons'],
    labelAr: 'المتخصصين والكوافيرات والعمولات',
    labelEn: 'Stylists & Commissions',
  },
  'salon-expenses': {
    moduleId: 'salons',
    rolePermsAny: ['salons.expenses', 'salons.access', 'module.salons'],
    labelAr: 'مصروفات تشغيل الكوافير',
    labelEn: 'Salon Expenses',
  },
  'salon-reports': {
    moduleId: 'salons',
    rolePermsAny: ['salons.reports', 'salons.access', 'module.salons'],
    labelAr: 'تقارير وأرباح الكوافير ومستلزماته',
    labelEn: 'Salon P&L Reports',
  },
  'salon-settings': {
    moduleId: 'salons',
    rolePermsAny: ['salons.settings', 'salons.access', 'module.salons'],
    labelAr: 'إعدادات تشغيل قسم الكوافير',
    labelEn: 'Salon Page Settings',
  },
};

const MODULE_ROLE_PERMS = {
  hr: ['hr.access', 'module.hr'],
  installments: ['installments.access', 'module.installments'],
  bookings: ['bookings.view_all', 'bookings.view_own', 'module.bookings', 'hms.access'],
  gym: [
    'module.gym',
    'gym.members',
    'gym.subscriptions',
    'gym.attendance',
    'gym.packages',
    'gym.health',
    'gym.settings',
    'gym.classes',
    'gym.payment_add',
    'gym.payment_edit',
    'gym.payment_delete',
  ],
  projects: ['project.create', 'project.edit', 'project.delete', 'projects.access', 'module.projects'],
  tasks: ['todo.add', 'todo.edit', 'todo.delete', 'todo.assign_others', 'tasks.access', 'module.tasks'],
  crm: ['crm.access', 'module.crm'],
  manufacturing: ['module.manufacturing', 'mfg.view_recipe', 'mfg.add_recipe', 'mfg.edit_recipe', 'mfg.access_production'],
  hotels: [
    'hms.access',
    'hms.rooms',
    'hms.pricing',
    'hms.unavailables',
    'hms.extras',
    'hms.coupons',
    'hms.booking_add',
    'hms.booking_edit',
    'hms.booking_delete',
    'hms.amenities',
    'hms.settings',
    'hms.payment_add',
    'hms.payment_edit',
    'hms.payment_delete',
    'module.hotels',
  ],
  maintenance: ['repair.access', 'module.maintenance'],
  tasks: ['tasks.access', 'module.tasks'],
  projects: ['projects.access', 'module.projects'],
  multi_branches: ['branches.view', 'branches.create', 'module.multi_branches'],
  multi_printers: ['printers.view', 'printers.create', 'module.multi_printers'],
  treasury: ['treasury.access', 'treasury.report', 'module.treasury'],
  realestate: [
    'realestate.access',
    'realestate.units_view',
    'realestate.units_manage',
    'realestate.sales_view',
    'realestate.sales_manage',
    'realestate.leases_view',
    'realestate.leases_manage',
    'realestate.collect',
    'realestate.commissions',
    'realestate.expenses',
    'realestate.reports',
    'realestate.settings',
    'module.realestate',
  ],
  solar: [
    'solar.access',
    'solar.calculator',
    'solar.sites_view',
    'solar.sites_manage',
    'solar.projects_view',
    'solar.projects_manage',
    'solar.collect',
    'solar.maintenance',
    'solar.monitoring',
    'solar.expenses',
    'solar.reports',
    'solar.settings',
    'module.solar',
  ],
  salons: [
    'salons.access',
    'salons.appointments_view',
    'salons.appointments_manage',
    'salons.pos',
    'salons.supplies',
    'salons.packages',
    'salons.specialists',
    'salons.expenses',
    'salons.reports',
    'salons.settings',
    'module.salons',
  ],
};

export function resolveTabAccessRule(tabId) {
  if (!tabId) return { alwaysAllowed: true };
  if (tabId.startsWith('addon-')) {
    const modId = tabId.replace('addon-', '');
    const mod = MARKETPLACE_MODULES.find((m) => m.id === modId);
    return {
      moduleId: modId,
      rolePermsAny: MODULE_ROLE_PERMS[modId] || [`module.${modId}`],
      labelAr: mod?.nameAr || modId,
      labelEn: mod?.id || modId,
    };
  }
  if (tabId === 'superadmin' || tabId === 'subscriber-activity') {
    return { superAdminOnly: true, labelAr: 'لوحة المدير العام', labelEn: 'Super Admin' };
  }
  return TAB_ACCESS_RULES[tabId] || { alwaysAllowed: true, labelAr: tabId, labelEn: tabId };
}

export function getPlanAccessContext({
  settings = {},
  plans = [],
  isSuperAdmin = false,
  isCompanyAdmin = true,
  hasPermission = null,
}) {
  const sub = settings.subscription || {};
  const isLifetimeAdmin = Boolean(
    isSuperAdmin || sub.status === 'lifetime' || sub.isLifetimeAdmin
  );
  const activePlanObj = isLifetimeAdmin ? null : plans.find((p) => p.id === sub.planId) || null;
  const planAllowedModules = Array.isArray(activePlanObj?.allowedModules)
    ? activePlanObj.allowedModules
    : null;
  const subAllowedModules = Array.isArray(sub.allowedModules) ? sub.allowedModules : null;
  const effectiveAllowedModules = isLifetimeAdmin ? null : (subAllowedModules ?? planAllowedModules);

  const planRestrictedGroups = Array.isArray(activePlanObj?.restrictedGroups)
    ? activePlanObj.restrictedGroups
    : [];
  const subRestrictedGroups = Array.isArray(sub.restrictedGroups) ? sub.restrictedGroups : [];
  const effectiveRestrictedGroups = isLifetimeAdmin
    ? []
    : sub.customModulesLocked
    ? subRestrictedGroups
    : Array.from(new Set([...planRestrictedGroups, ...subRestrictedGroups]));

  const sectorFocus = !isLifetimeAdmin && settings.activeSector?.focusMode ? settings.activeSector : null;

  const isModuleTrialActive = (modId) => {
    const tInfo = sub.moduleTrials?.[modId];
    if (!tInfo?.expiresAt) return false;
    return new Date(tInfo.expiresAt).getTime() > Date.now();
  };

  const isModuleAllowed = (modId) => {
    if (!modId) return true;
    if (isLifetimeAdmin) return true;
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
    if (groupId === 'group-realestate') return isModuleAllowed('realestate');
    if (groupId === 'group-solar') return isModuleAllowed('solar');
    if (groupId === 'group-salons') return isModuleAllowed('salons');
    if (isLifetimeAdmin) return true;
    if (effectiveRestrictedGroups.includes(groupId)) return false;
    if (sectorFocus && Array.isArray(sectorFocus.coreGroups)) {
      return sectorFocus.coreGroups.includes(groupId);
    }
    return true;
  };

  const isRoleAllowedForTab = (tabId) => {
    if (isSuperAdmin || isCompanyAdmin || typeof hasPermission !== 'function') return true;
    const rule = resolveTabAccessRule(tabId);
    if (rule.superAdminOnly) return false;
    if (rule.alwaysAllowed) return true;
    if (Array.isArray(rule.rolePermsAny) && rule.rolePermsAny.length > 0) {
      return rule.rolePermsAny.some((p) => hasPermission(p));
    }
    return true;
  };

  const superAdminRealEstatePages = Array.isArray(sub.realestatePages) ? sub.realestatePages : null;
  const companyRealEstatePages = Array.isArray(settings.realestateConfig?.enabledPages)
    ? settings.realestateConfig.enabledPages
    : null;
  const isRealEstatePageEnabled = (tabId) => {
    if (!tabId || !tabId.startsWith('realestate-')) return true;
    if (isSuperAdmin) return true;
    if (superAdminRealEstatePages && !superAdminRealEstatePages.includes(tabId)) return false;
    if (tabId === 'realestate-settings') return true;
    if (companyRealEstatePages && !companyRealEstatePages.includes(tabId)) return false;
    return true;
  };

  const superAdminSolarPages = Array.isArray(sub.solarPages) ? sub.solarPages : null;
  const companySolarPages = Array.isArray(settings.solarConfig?.enabledPages)
    ? settings.solarConfig.enabledPages
    : null;
  const isSolarPageEnabled = (tabId) => {
    if (!tabId || !tabId.startsWith('solar-')) return true;
    if (isSuperAdmin) return true;
    if (superAdminSolarPages && !superAdminSolarPages.includes(tabId)) return false;
    if (tabId === 'solar-settings') return true;
    if (companySolarPages && !companySolarPages.includes(tabId)) return false;
    return true;
  };

  const superAdminSalonsPages = Array.isArray(sub.salonsPages) ? sub.salonsPages : null;
  const companySalonsPages = Array.isArray(settings.salonsConfig?.enabledPages)
    ? settings.salonsConfig.enabledPages
    : null;
  const isSalonPageEnabled = (tabId) => {
    if (!tabId || !tabId.startsWith('salon-')) return true;
    if (isSuperAdmin) return true;
    if (superAdminSalonsPages && !superAdminSalonsPages.includes(tabId)) return false;
    if (tabId === 'salon-settings') return true;
    if (companySalonsPages && !companySalonsPages.includes(tabId)) return false;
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

    if (!isRoleAllowedForTab(tabId)) {
      return {
        allowed: false,
        reason: 'role',
        requiredPerms: rule.rolePermsAny || [],
        rule,
      };
    }

    if (tabId.startsWith('realestate-') && !isRealEstatePageEnabled(tabId)) {
      return {
        allowed: false,
        reason: 'page_disabled',
        moduleId: 'realestate',
        rule,
      };
    }

    if (tabId.startsWith('solar-') && !isSolarPageEnabled(tabId)) {
      return {
        allowed: false,
        reason: 'page_disabled',
        moduleId: 'solar',
        rule,
      };
    }

    if (tabId.startsWith('salon-') && !isSalonPageEnabled(tabId)) {
      return {
        allowed: false,
        reason: 'page_disabled',
        moduleId: 'salons',
        rule,
      };
    }

    return { allowed: true, rule };
  };

  const maxBranches = isLifetimeAdmin ? 0 : Number(sub.maxBranches ?? activePlanObj?.maxBranches ?? 1);
  const maxUsers = isLifetimeAdmin ? 0 : Number(sub.maxUsers ?? activePlanObj?.maxUsers ?? 3);
  const maxPos = isLifetimeAdmin ? 0 : Number(sub.maxPos ?? activePlanObj?.maxPos ?? 1);

  return {
    sub,
    isLifetimeAdmin,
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
    isRealEstatePageEnabled,
    isSolarPageEnabled,
    isSalonPageEnabled,
    checkTabAccess,
  };
}

export function getProfitLossAccess({
  settings = {},
  plans = [],
  isSuperAdmin = false,
  isCompanyAdmin = true,
  hasPermission = null,
  showBranchFilter = false,
}) {
  const planAccess = getPlanAccessContext({
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
  });
  const can = (tabId) => Boolean(planAccess.checkTabAccess(tabId)?.allowed);
  const canSales = can('sales') || can('pos');
  return {
    planAccess,
    canAccessNavTab: can,
    canProducts: can('products') || canSales,
    canCategories: can('categories'),
    canBrands: can('brands'),
    canBranches: Boolean(showBranchFilter && can('branches')),
    canInvoices: canSales,
    canCustomers: can('contacts-customers') || can('contacts'),
    canPurchases: can('purchases'),
    canShipments: can('shipments'),
    canStockTransfers: can('stock-transfers'),
    canInstallments: can('installments'),
    canRealEstate: can('realestate-reports'),
    canSolar: can('solar-reports'),
    canSalons: can('salon-reports'),
  };
}
