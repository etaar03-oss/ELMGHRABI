import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LandingPage } from './pages/LandingPage';
import { DownloadAppPage } from './pages/DownloadAppPage';
import { AppShell } from './components/AppShell';
import { HomePortalPage } from './pages/HomePortalPage';
import { DashboardPage } from './pages/DashboardPage';
import { PosPage } from './pages/PosPage';
import { ProductsPage } from './pages/ProductsPage';
import { SalesPage } from './pages/SalesPage';
import { PurchasesPage } from './pages/PurchasesPage';
import { ContactsPage } from './pages/ContactsPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { ReportsPage } from './pages/ReportsPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { SuperAdminPage } from './pages/SuperAdminPage';
import { OperationsModulesPage } from './pages/OperationsModulesPage';
import { AdminFinanceModulesPage } from './pages/AdminFinanceModulesPage';
import { ExtendedReportsAndImportsPage } from './pages/ExtendedReportsAndImportsPage';
import { ManagementSuitePage } from './pages/ManagementSuitePage';
import { SystemSuitePage } from './pages/SystemSuitePage';
import { RolesPermissionsPage } from './pages/RolesPermissionsPage';
import { CreateInvoicePage } from './pages/CreateInvoicePage';
import { InstallmentsPage } from './pages/InstallmentsPage';
import { AddonModulesPage } from './pages/AddonModulesPage';
import { BookingsPage } from './pages/BookingsPage';
import { RestaurantKitchenPage } from './pages/RestaurantKitchenPage';
import { DigitalMenuPage } from './pages/DigitalMenuPage';
import { HrPayrollPage } from './pages/HrPayrollPage';
import { AuditReconciliationReportPage } from './pages/AuditReconciliationReportPage';
import { EquityPartnersPage } from './pages/EquityPartnersPage';
import { AccountingSuitePage } from './pages/AccountingSuitePage';
import { TreasuryPage } from './pages/TreasuryPage';
import { VouchersAndChequesPage } from './pages/VouchersAndChequesPage';
import { InventoryOpsPage } from './pages/InventoryOpsPage';
import { UsersManagementSuitePage } from './pages/UsersManagementSuitePage';
import { AdditionalReportsSuitePage } from './pages/AdditionalReportsSuitePage';
import { SalesOpsSuitePage } from './pages/SalesOpsSuitePage';
import { PurchasesExpensesContactsSuitePage } from './pages/PurchasesExpensesContactsSuitePage';
import { BranchesAndPrintersPage } from './pages/BranchesAndPrintersPage';
import { ShiftManagementPage } from './pages/ShiftManagementPage';
import { PosTerminalsPage } from './pages/PosTerminalsPage';
import { RealEstatePage } from './pages/RealEstatePage';
import { SolarEnergyPage } from './pages/SolarEnergyPage';
import { SalonBeautyPage } from './pages/SalonBeautyPage';
import { CustomerPortalPage } from './pages/CustomerPortalPage';
import { PublicStorefrontPage } from './pages/PublicStorefrontPage';
import { parseInitialCleanRoute, syncBrowserPageUrl, getAppBasePath } from './utils/cleanRoutes';
import { AccountLockScreen, AccountBlockPopupModal } from './components/AccountLockOverlay';
import { getPlanAccessContext } from './utils/planAccess';
import { CURRENCIES } from './data/seedData';
import { Lock, CreditCard, Store, ArrowRight } from 'lucide-react';

const INVENTORY_OPS_TABS = new Set([
  'stock-transfers',
  'stock-adjustments',
  'barcode-labels',
  'units',
  'categories',
  'price-update',
  'price-groups',
  'brands',
  'import-products',
  'import-opening-stock',
]);

const SALES_OPS_TABS = new Set([
  'quotations',
  'sell-return',
  'shipments',
  'discounts',
  'import-sales',
  'product-sell-report',
]);

const PURCHASES_EXPENSES_CONTACTS_TABS = new Set([
  'purchases-create',
  'purchase-requisition',
  'purchase-order',
  'purchase-return',
  'product-purchase-report',
  'expenses-create',
  'expense-categories',
  'expense-report',
  'customer-groups',
  'contacts-report',
  'import-contacts',
]);

const OPS_TABS = new Set(['catalog-meta']);

const ACCOUNTING_TABS = new Set([
  'accounts-chart',
  'profit-loss',
  'trading-report',
  'trial-balance',
  'cash-flow',
  'balance-sheet',
  'account-movements',
]);

const VOUCHERS_CHEQUES_TABS = new Set(['vouchers', 'cheques', 'checks']);

const USERS_SUITE_TABS = new Set(['users', 'sales-commission-agents', 'sales-rep-report']);

const ADDITIONAL_REPORTS_TABS = new Set([
  'stock-report',
  'stock-adjustment-report',
  'trending-products',
  'items-report',
  'purchase-payments-report',
  'sell-payments-report',
  'customer-group-report',
  'tax-report',
  'activity-log',
]);

const MANAGEMENT_TABS = new Set([
  'equity-partners',
  'partners',
]);

const SYSTEM_TABS = new Set([
  'settings',
  'branches',
  'invoice-schemes',
  'barcodes',
  'printers',
  'tax-rates',
  'notification-templates',
]);

const EXTENDED_TABS = new Set([
  'import-sales',
  'import-products',
  'import-contacts',
  'import-opening-stock',
  'purchase-requisition',
  'purchase-order',
  'purchase-return',
  'expense-categories',
  'units',
  'categories',
  'brands',
  'price-groups',
  'types-of-service',
  'service-staff-report',
  'stock-report',
  'trending-products',
  'payments-report',
  'contacts-report',
  'sales-rep-report',
]);

const PAGE_TITLES = {
  // Public pages
  login: ['تسجيل الدخول', 'Sign In'],
  register: ['إنشاء حساب جديد', 'Register'],
  forgot: ['استعادة كلمة السر', 'Reset Password'],
  landing: ['النظام المحاسبي السحابي ونقاط البيع', 'Cloud ERP & POS'],
  // Core pages
  index: ['الرئيسية', 'Home'],
  dashboard: ['لوحة المتابعة', 'Dashboard'],
  pos: ['الكاشير (POS)', 'POS Cashier'],
  'pos-terminals': ['نقاط البيع السريعة (POS)', 'Express POS Terminals'],
  'pos-repair': ['إضافة فاتورة صيانة (POS)', 'POS Repair'],
  'pos-register': ['إدارة وتقرير حركة الشيفتات', 'Shift Management & Z-Report'],
  'sales-create': ['إضافة مبيعات', 'Add Sale'],
  sales: ['كل المبيعات', 'All Sales'],
  quotations: ['عروض الأسعار', 'Quotations'],
  'sell-return': ['مرتجع المبيعات', 'Sales Return'],
  shipments: ['الشحن والتوصيل', 'Shipments'],
  discounts: ['خصومات ترويجية', 'Discounts'],
  installments: ['كشف الأقساط - إدارة الأقساط', 'Installments Sheet'],
  'installment-plans': ['خطط الأقساط - إدارة الأقساط', 'Installment Plans'],
  'installment-sells': ['كل المبيعات - إدارة الأقساط', 'Installment Sales'],
  'installment-customers': ['عملاء التقسيط', 'Installment Customers'],
  'installment-debts': ['سداد الديون - إدارة الأقساط', 'Debt Settlement'],
  'installment-report': ['تقرير اجمالي الأقساط', 'Installments Summary Report'],
  bookings: ['الحجوزات', 'Bookings'],
  emenu: ['المنيو الإلكتروني', 'Digital Menu'],
  'hr-payroll': ['إدارة الموظفين والرواتب (HR)', 'HR & Payroll'],
  'addon-hotels': ['إدارة السياحة والفنادق (HMS)', 'Hotels & Tourism'],
  'addon-tasks': ['إدارة المهام (TM)', 'Tasks Management'],
  'addon-projects': ['إدارة المشاريع (PM)', 'Project Management'],
  'addon-maintenance': ['إدارة قسم الصيانة', 'Repair & Maintenance'],
  'audit-report': ['تقرير الموظفين والقبض والصرف والجرد', 'Staff, Cash & Audit Report'],
  'product-sell-report': ['تقرير المبيعات مفصل', 'Product Sell Report'],
  'purchases-create': ['إضافة مشتريات', 'Add Purchase'],
  'product-purchase-report': ['تقرير المشتريات', 'Product Purchase Report'],
  'expenses-create': ['إضافة مصروف', 'Add Expense'],
  'expense-report': ['تقرير المصاريف', 'Expense Report'],
  'contacts-suppliers': ['الموردين', 'Suppliers'],
  'contacts-customers': ['العملاء', 'Customers'],
  purchases: ['كل المشتريات', 'All Purchases'],
  'purchase-requisition': ['طلب شراء', 'Purchase Requisition'],
  'purchase-order': ['طلبية الشراء', 'Purchase Order'],
  'purchase-return': ['مرتجع المشتريات', 'Purchase Return'],
  expenses: ['المصاريف', 'Expenses'],
  'expense-categories': ['فئات المصاريف', 'Expense Categories'],
  contacts: ['الموردين والعملاء', 'Contacts'],
  'customer-groups': ['مجموعات العملاء', 'Customer Groups'],
  products: ['كل الأصناف والمخزون', 'All Products'],
  'products-create': ['إضافة صنف جديد', 'Add Product'],
  'stock-transfers': ['نقل مخزني', 'Stock Transfers'],
  'stock-adjustments': ['المخزون التالف والجرد', 'Stock Adjustments'],
  'barcode-labels': ['طباعة الملصقات', 'Print Barcode Labels'],
  units: ['وحدات الأصناف', 'Units'],
  categories: ['مجموعات الأصناف', 'Categories'],
  'price-update': ['تحديث الأسعار', 'Update Prices'],
  'price-groups': ['مجموعات الأسعار', 'Price Groups'],
  brands: ['ماركات الأصناف', 'Brands'],
  // Management
  users: ['الموظفين', 'Employees'],
  'sales-commission-agents': ['مندوبي المبيعات', 'Sales Agents'],
  roles: ['الأدوار والصلاحيات', 'Roles & Permissions'],
  'accounts-chart': ['دليل الحسابات', 'Chart of Accounts'],
  treasury: ['الخزينة والتوريدات', 'Treasury & Remittances'],
  'treasury-report': ['تقرير توريدات وتصفية الموظفين بالخزينة', 'Staff Treasury Due & Settlement'],
  'addon-treasury': ['الخزينة وتوريدات وتصفية الموظفين', 'Treasury & Staff Settlement'],
  'profit-loss': ['قائمة الدخل (الربح والخسارة)', 'Profit & Loss'],
  'trading-report': ['تقرير المتاجرة', 'Trading Report'],
  'trial-balance': ['ميزان المراجعة', 'Trial Balance'],
  'cash-flow': ['التدفق النقدي', 'Cash Flow'],
  'balance-sheet': ['المركز المالي', 'Balance Sheet'],
  vouchers: ['السندات', 'Vouchers'],
  'account-movements': ['حركة الحسابات', 'Account Movements'],
  cheques: ['الشيكات', 'Cheques'],
  checks: ['الشيكات', 'Cheques'],
  'equity-partners': ['الشركاء', 'Partners'],
  partners: ['الشركاء', 'Partners'],
  // Reports & Imports
  reports: ['التقارير المالية والمبيعات', 'Reports'],
  'stock-report': ['تقرير المخزون', 'Stock Report'],
  'stock-adjustment-report': ['تقرير الجرد المخزني', 'Stock Adjustment Report'],
  'trending-products': ['الأصناف الشائعة', 'Trending Products'],
  'items-report': ['تقرير حركة الأصناف', 'Items Report'],
  'purchase-payments-report': ['تقرير المدفوعات', 'Purchase Payments Report'],
  'sell-payments-report': ['تقرير المقبوضات', 'Sell Payments Report'],
  'customer-group-report': ['تقرير مجموعات العملاء', 'Customer Groups Report'],
  'tax-report': ['تقرير وملخص الضريبة', 'Tax Summary Report'],
  'activity-log': ['سجل نشاطات الموظفين', 'Activity Log'],
  'payments-report': ['تقرير المدفوعات والمقبوضات', 'Payments Report'],
  'contacts-report': ['تقرير الموردين والعملاء', 'Contacts Report'],
  'sales-rep-report': ['تقرير مندوبي المبيعات', 'Sales Rep Report'],
  'import-sales': ['استيراد المبيعات', 'Import Sales'],
  'import-products': ['استيراد الأصناف', 'Import Products'],
  'import-contacts': ['استيراد العملاء والموردين', 'Import Contacts'],
  'import-opening-stock': ['استيراد كميات افتتاحية', 'Import Opening Stock'],
  // System
  settings: ['الإعدادات الرئيسية', 'Main Settings'],
  branches: ['الفروع والمخازن', 'Branches & Warehouses'],
  'invoice-schemes': ['شكل الفاتورة', 'Invoice Schemes'],
  barcodes: ['إعدادات الباركود', 'Barcode Settings'],
  printers: ['طابعات الإيصالات', 'Receipt Printers'],
  'tax-rates': ['معدلات الضرائب', 'Tax Rates'],
  'notification-templates': ['نماذج الإشعارات', 'Notification Templates'],
  subscription: ['الاشتراك والباقات', 'Subscription'],
  apps: ['سوق الإضافات', 'Marketplace'],
  'types-of-service': ['خدمات إضافية', 'Types of Service'],
  kitchen: ['شاشة المطبخ (المطعم)', 'Kitchen Display'],
  modifiers: ['مجموعة الإضافات (Modifiers)', 'Modifiers'],
  tables: ['الطاولات والأجنحة', 'Tables & Suites'],
  'addon-gym': ['إدارة الجيم والاشتراكات', 'Gym & Memberships'],
  'service-staff-report': ['تقرير موظفي الخدمة والأجنحة', 'Service Staff Report'],
  superadmin: ['لوحة المدير العام', 'Super Admin'],
  'subscriber-activity': ['نشاط المشتركين وساعات الدخول والخروج', 'Subscribers Activity & Hours'],
  // Add-on modules
  'addon-ecommerce': ['متجر كلاود الإلكتروني', 'Cloud E-Commerce'],
  'addon-multi-currency': ['العملات المتعددة', 'Multi-Currency'],
  'addon-emenu': ['المنيو الإلكتروني', 'Digital Menu'],
  'addon-bookings': ['الحجوزات', 'Bookings'],
  'addon-hr': ['الموارد البشرية والرواتب', 'HR & Payroll'],
  'addon-crm': ['إدارة علاقات العملاء (CRM)', 'CRM'],
  'addon-manufacturing': ['التصنيع والإنتاج', 'Manufacturing'],
  'addon-repair': ['الصيانة والورش', 'Repair & Maintenance'],
  'addon-assets': ['إدارة الأصول الثابتة', 'Fixed Assets'],
  'addon-whatsapp': ['ربط واتساب التلقائي', 'WhatsApp Automation'],
  'addon-zatca': ['الفاتورة الإلكترونية (ZATCA)', 'E-Invoicing'],
  'addon-woocommerce': ['ربط متجر ووكومرس', 'WooCommerce Sync'],
  'addon-realestate': ['إدارة العقارات والاستثمار العقاري', 'Real Estate Management'],
  'realestate-dashboard': ['لوحة العقارات', 'Real Estate Overview'],
  'realestate-units': ['المشاريع والوحدات العقارية', 'Real Estate Projects & Units'],
  'realestate-sales': ['عقود البيع والتمليك والحجوزات', 'Real Estate Sales & Reservations'],
  'realestate-leases': ['عقود الإيجار والتحصيل', 'Real Estate Leases'],
  'realestate-commissions': ['الوسطاء والعمولات العقارية', 'Real Estate Commissions'],
  'realestate-expenses': ['مصروفات وصيانة العقارات', 'Real Estate Expenses'],
  'realestate-reports': ['تقارير وأرباح العقارات', 'Real Estate P&L Reports'],
  'realestate-settings': ['إعدادات تشغيل صفحات العقارات', 'Real Estate Page Settings'],
  'addon-solar': ['إدارة أنظمة الطاقة الشمسية', 'Solar Energy Systems'],
  'solar-dashboard': ['لوحة الطاقة الشمسية', 'Solar Dashboard'],
  'solar-calculator': ['حاسبة الأحمال الشمسية والتصميم الهندسي', 'Solar Load Calculator'],
  'solar-sites': ['المعاينات الفنية والمواقع الشمسية', 'Solar Site Surveys'],
  'solar-projects': ['عقود التوريد والتركيب والمخزون', 'Solar Installations & Contracts'],
  'solar-maintenance': ['الصيانة الدورية والضمانات الشمسية', 'Solar Maintenance & Warranties'],
  'solar-monitoring': ['مراقبة الإنتاجية والعائد (kWh)', 'Solar Generation Monitor'],
  'solar-expenses': ['مصروفات التركيب والمهندسين', 'Solar Expenses'],
  'solar-reports': ['تقارير وأرباح الطاقة الشمسية', 'Solar P&L Reports'],
  'solar-settings': ['إعدادات تشغيل صفحات الطاقة الشمسية', 'Solar Page Settings'],
  'addon-salons': ['إدارة الكوافيرات ومستلزماتها', 'Salons & Beauty Supplies'],
  'salon-dashboard': ['لوحة الكوافير ومستلزماته', 'Salon Overview'],
  'salon-appointments': ['حجز المواعيد والكراسي', 'Salon Appointments'],
  'salon-pos': ['كاشير الخدمات والمستلزمات', 'Salon Services & Supplies POS'],
  'salon-supplies': ['مخزون مستلزمات الكوافير', 'Salon Supplies Inventory'],
  'salon-packages': ['باقات العرائس والاشتراكات', 'Bridal & VIP Packages'],
  'salon-specialists': ['المتخصصين والكوافيرات والعمولات', 'Stylists & Commissions'],
  'salon-expenses': ['مصروفات تشغيل الكوافير', 'Salon Expenses'],
  'salon-reports': ['تقارير وأرباح الكوافير ومستلزماته', 'Salon P&L Reports'],
  'salon-settings': ['إعدادات تشغيل قسم الكوافير', 'Salon Page Settings'],
};

function PlanRestrictedScreen({ access, currentPlanLabel, currencyCode, onOpenSubscription, onOpenMarketplace, onGoHome, allowMarketplace, t }) {
  const isRoleBlocked = access?.reason === 'role' || access?.reason === 'admin';
  const isPageDisabled = access?.reason === 'page_disabled';
  const cur = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const reqTitle = access?.moduleInfo?.nameAr || access?.groupLabelAr || access?.rule?.labelAr || t('هذه الصفحة', 'this page');
  const minPlan = access?.minPlan;
  const minPlanPriceText = minPlan
    ? `${Math.round(Number(minPlan.monthlyUsd || 0) * cur.rateFromUsd).toLocaleString('ar-EG')} ${cur.symbol} / شهرياً`
    : '';

  return (
    <div className="max-w-2xl mx-auto my-8 bg-white rounded-3xl border border-rose-200/90 shadow-lg p-6 sm:p-8 text-center space-y-5">
      <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
        <Lock className="w-8 h-8" />
      </div>
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-[11px] font-black">
          403 • {isRoleBlocked
            ? t('غير مسموح حسب صلاحيات دورك الوظيفي', 'Restricted by Your Role Permissions')
            : isPageDisabled
            ? t('صفحة معطّلة من إعدادات القسم', 'Page Disabled in Module Settings')
            : t('مقيّد حسب الباقة الحالية', 'Restricted by Current Plan')}
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900">
          {isRoleBlocked
            ? t(`ليس لديك صلاحية للوصول إلى «${reqTitle}»`, `You do not have permission to access "${reqTitle}"`)
            : isPageDisabled
            ? t(`تم إيقاف تشغيل صفحة «${reqTitle}» حالياً`, `Page "${reqTitle}" is currently disabled`)
            : t(`صفحة «${reqTitle}» غير متاحة في باقتك الحالية`, `"${reqTitle}" is not included in your current plan`)}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 font-semibold leading-relaxed">
          {isRoleBlocked
            ? t(
                'تم تقييد هذا القسم من قِبل مدير المنشأة ضمن صلاحيات دورك الوظيفي. تواصل مع المدير إذا كنت بحاجة لفتح هذه الصلاحية.',
                'This section is restricted for your assigned role. Please contact your business administrator.'
              )
            : isPageDisabled
            ? t(
                'تم إيقاف هذه الصفحة الفرعية من إعدادات تشغيل صفحات القسم أو بواسطة مدير المنصة.',
                'This sub-page is disabled from module page settings or by Super Admin.'
              )
            : t(
                `أنت تستخدم حالياً: ${currentPlanLabel}. قم بترقية الاشتراك لفتح هذه الصفحة وجميع صلاحياتها فوراً (مع خصم رصيد الأيام المتبقية).`,
                `You are currently on ${currentPlanLabel}. Upgrade your subscription to unlock this feature immediately.`
              )}
        </p>
      </div>

      {!isRoleBlocked && !isPageDisabled && minPlan && (
        <div className="rounded-2xl bg-blue-50/70 border border-blue-200/80 p-4 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="text-start">
            <div className="text-[11px] font-bold text-blue-700">{t('الباقة الموصى بها لفتح هذا القسم:', 'Recommended Plan:')}</div>
            <div className="text-sm font-black text-slate-900">{minPlan.nameAr}</div>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-white border border-blue-200 font-black text-blue-700">
            {minPlanPriceText}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        {!isRoleBlocked && !isPageDisabled && (
          <button
            type="button"
            onClick={onOpenSubscription}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs sm:text-sm font-black shadow-md cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            {t('ترقية الباقة وعرض الخطط', 'Upgrade Plan')}
          </button>
        )}
        {!isRoleBlocked && access?.reason === 'module' && allowMarketplace && (
          <button
            type="button"
            onClick={onOpenMarketplace}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-black cursor-pointer"
          >
            <Store className="w-4 h-4" />
            {t('جرب الموديول مجاناً من السوق', 'Try Free in Marketplace')}
          </button>
        )}
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          {t('العودة للرئيسية', 'Go Home')}
        </button>
      </div>
    </div>
  );
}

function AppRouter({ initialTab = 'index', initialPublicPage = 'login', forcePromo = false }) {
  const { user, authLoading, settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission, accountLockState, trackSubscriberPageVisit, logout, lang, t } = useApp();
  const planAccess = getPlanAccessContext({ settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission });
  const [publicPage, setPublicPage] = useState(initialPublicPage);
  const [showingPromo, setShowingPromo] = useState(forcePromo);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [tabHistory, setTabHistory] = useState([]);
  const [blockPopup, setBlockPopup] = useState({ open: false, pageName: '' });

  const guardedSelectTab = (nextTab) => {
    if (accountLockState?.isSuspended) {
      const entry = PAGE_TITLES[nextTab];
      const pageName = entry ? (lang === 'ar' ? entry[0] : entry[1]) : nextTab;
      setBlockPopup({ open: true, pageName });
      return;
    }
    if (accountLockState?.isExpired && nextTab !== 'subscription') {
      const entry = PAGE_TITLES[nextTab];
      const pageName = entry ? (lang === 'ar' ? entry[0] : entry[1]) : nextTab;
      setBlockPopup({ open: true, pageName });
      return;
    }
    if (nextTab === 'index') {
      setTabHistory([]);
      setBlockPopup({ open: false, pageName: '' });
      if (activeTab !== 'index') {
        setActiveTab('index');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nextTab && nextTab !== activeTab) {
      setTabHistory((prev) => [...prev, activeTab].slice(-40));
      setActiveTab(nextTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goBackInHistory = () => {
    const nextStack = [...tabHistory];
    let target = null;
    while (nextStack.length > 0) {
      const cand = nextStack.pop();
      if (cand && cand !== activeTab && planAccess.checkTabAccess(cand).allowed) {
        target = cand;
        break;
      }
    }
    if (target === 'index' || !target) {
      setTabHistory([]);
      setActiveTab('index');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setTabHistory(nextStack);
    setActiveTab(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToHistoryIndex = (idx) => {
    if (idx < 0 || idx >= tabHistory.length) return;
    const target = tabHistory[idx];
    if (!target || !planAccess.checkTabAccess(target).allowed) return;
    if (target === 'index') {
      setTabHistory([]);
      setActiveTab('index');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setTabHistory(tabHistory.slice(0, idx));
    setActiveTab(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const key = showingPromo ? 'promo' : !user ? publicPage : activeTab;
    const entry = PAGE_TITLES[key];
    const pageLabel = showingPromo
      ? 'الصفحة الترويجية — المغــــــربي كلاود'
      : entry
      ? lang === 'ar'
        ? entry[0]
        : entry[1]
      : key;
    const brandLabel = 'المغــــــربي كلاود';
    document.title = showingPromo ? pageLabel : `${pageLabel} - ${brandLabel}`;
    if (!authLoading) {
      syncBrowserPageUrl(key, PAGE_TITLES);
      if (user) {
        trackSubscriberPageVisit?.(entry?.[0] || key);
      }
    }
  }, [user, authLoading, publicPage, activeTab, lang, showingPromo]);

  // If account becomes locked while on POS or another page, immediately pull out of POS
  useEffect(() => {
    if (user && accountLockState?.isLocked && (activeTab === 'pos' || activeTab === 'pos-repair')) {
      setActiveTab(accountLockState.isExpired ? 'subscription' : 'index');
    }
  }, [user, accountLockState?.isLocked, accountLockState?.isExpired, activeTab]);

  const handleNavigate = (page, anchor) => {
    if (page === 'promo') {
      setShowingPromo(true);
      setPublicPage('landing');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'dashboard' || page === 'index') {
      setShowingPromo(false);
      setActiveTab('index');
      return;
    }
    setShowingPromo(false);
    setPublicPage(page);
    if (anchor) {
      setTimeout(() => {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-ice-radial flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-[52px] h-[52px] rounded-2xl gradient-brand-rtl mx-auto animate-pulse shadow-lg flex items-center justify-center">
            <img src={`${getAppBasePath()}icon-192.png`} alt="ELMGHRABI" className="w-[34px] h-[34px] rounded-[10px] block" />
          </div>
          <div className="font-extrabold text-slate-700 text-[13px]">ELMGHRABI Cloud...</div>
        </div>
      </div>
    );
  }

  if (showingPromo) {
    return <LandingPage onNavigate={handleNavigate} isLoggedIn={Boolean(user)} />;
  }

  if (!user) {
    if (publicPage === 'landing' || publicPage === 'promo') {
      return <LandingPage onNavigate={handleNavigate} isLoggedIn={false} />;
    }
    if (publicPage === 'register') return <RegisterPage onNavigate={handleNavigate} />;
    if (publicPage === 'forgot') return <ForgotPasswordPage onNavigate={handleNavigate} />;
    return <LoginPage onNavigate={handleNavigate} />;
  }

  // Exact Cash Cloud /pos/create & /pos/create?sub_type=repair Full-Screen POS mode
  if (
    (activeTab === 'pos' || activeTab === 'pos-repair') &&
    !accountLockState?.isLocked &&
    planAccess.checkTabAccess(activeTab).allowed
  ) {
    return (
      <PosPage
        subType={activeTab === 'pos-repair' ? 'repair' : 'default'}
        onExitPos={(target) => {
          if (target && target !== 'index') {
            guardedSelectTab(target);
          } else {
            goBackInHistory();
          }
        }}
      />
    );
  }

  const handleLockLogout = async () => {
    setBlockPopup({ open: false, pageName: '' });
    await logout();
    setPublicPage('login');
  };

  const renderTab = () => {
    // Hard Lockout: Suspended blocks ALL pages; Expired blocks all pages except Subscription renewal
    if (accountLockState?.isSuspended) {
      return (
        <AccountLockScreen
          onOpenSubscription={() => setBlockPopup({ open: true, pageName: 'الاشتراك' })}
          onLogout={handleLockLogout}
        />
      );
    }
    if (accountLockState?.isExpired && activeTab !== 'subscription') {
      return (
        <AccountLockScreen
          onOpenSubscription={() => setActiveTab('subscription')}
          onLogout={handleLockLogout}
        />
      );
    }

    const tabGate = planAccess.checkTabAccess(activeTab);
    if (!tabGate.allowed) {
      return (
        <PlanRestrictedScreen
          access={tabGate}
          currentPlanLabel={planAccess.activePlanObj?.nameAr || settings.subscription?.planName || 'الخطة الحالية'}
          currencyCode={settings.currency || 'EGP'}
          allowMarketplace={planAccess.isGroupAllowed('apps')}
          onOpenSubscription={() => setActiveTab('subscription')}
          onOpenMarketplace={() => setActiveTab('apps')}
          onGoHome={() => setActiveTab('index')}
          t={t}
        />
      );
    }

    if (activeTab === 'treasury' || activeTab === 'treasury-report' || activeTab === 'addon-treasury') {
      return <TreasuryPage initialView={activeTab === 'treasury-report' ? 'staff-report' : 'vault'} onSelectTab={guardedSelectTab} />;
    }
    if (activeTab.startsWith('realestate-')) {
      return <RealEstatePage initialView={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (activeTab.startsWith('solar-')) {
      return <SolarEnergyPage initialView={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (activeTab.startsWith('salon-')) {
      return <SalonBeautyPage initialView={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (activeTab.startsWith('addon-')) {
      return <AddonModulesPage moduleId={activeTab.replace('addon-', '')} onSelectTab={guardedSelectTab} />;
    }
    if (SALES_OPS_TABS.has(activeTab)) {
      return <SalesOpsSuitePage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (PURCHASES_EXPENSES_CONTACTS_TABS.has(activeTab)) {
      return <PurchasesExpensesContactsSuitePage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (INVENTORY_OPS_TABS.has(activeTab)) {
      return <InventoryOpsPage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (OPS_TABS.has(activeTab)) {
      return <OperationsModulesPage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (USERS_SUITE_TABS.has(activeTab)) {
      return <UsersManagementSuitePage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (ADDITIONAL_REPORTS_TABS.has(activeTab)) {
      return <AdditionalReportsSuitePage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (ACCOUNTING_TABS.has(activeTab)) {
      return <AccountingSuitePage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (VOUCHERS_CHEQUES_TABS.has(activeTab)) {
      return <VouchersAndChequesPage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (activeTab === 'equity-partners' || activeTab === 'partners') {
      return <EquityPartnersPage />;
    }
    if (MANAGEMENT_TABS.has(activeTab)) {
      const normalized =
        activeTab === 'checks'
          ? 'cheques'
          : activeTab;
      return <ManagementSuitePage mode={normalized} />;
    }
    if (activeTab === 'branches' || activeTab === 'printers') {
      return <BranchesAndPrintersPage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }
    if (SYSTEM_TABS.has(activeTab)) {
      return <SystemSuitePage mode={activeTab} />;
    }
    if (activeTab === 'pos-register') {
      return <ShiftManagementPage />;
    }
    if (EXTENDED_TABS.has(activeTab)) {
      return <ExtendedReportsAndImportsPage mode={activeTab} onSelectTab={guardedSelectTab} />;
    }

    switch (activeTab) {
      case 'index':
        return <HomePortalPage onSelectTab={guardedSelectTab} />;
      case 'dashboard':
        return <DashboardPage onSelectTab={guardedSelectTab} />;
      case 'pos':
        return <PosPage />;
      case 'pos-terminals':
        return <PosTerminalsPage onSelectTab={guardedSelectTab} />;
      case 'products':
      case 'products-create':
        return <ProductsPage mode={activeTab} onSelectTab={guardedSelectTab} />;
      case 'sales':
        return <SalesPage onSelectTab={guardedSelectTab} />;
      case 'sales-create':
        return <CreateInvoicePage onSelectTab={guardedSelectTab} />;
      case 'installments':
        return <InstallmentsPage initialView="sheet" onSelectTab={guardedSelectTab} />;
      case 'installment-plans':
        return <InstallmentsPage initialView="plans" onSelectTab={guardedSelectTab} />;
      case 'installment-sells':
        return <InstallmentsPage initialView="sells" onSelectTab={guardedSelectTab} />;
      case 'installment-customers':
        return <InstallmentsPage initialView="customers" onSelectTab={guardedSelectTab} />;
      case 'installment-debts':
        return <InstallmentsPage initialView="debts" onSelectTab={guardedSelectTab} />;
      case 'installment-report':
        return <InstallmentsPage initialView="report" onSelectTab={guardedSelectTab} />;
      case 'bookings':
        return <BookingsPage />;
      case 'kitchen':
        return <RestaurantKitchenPage mode="kitchen" />;
      case 'modifiers':
        return <RestaurantKitchenPage mode="modifiers" />;
      case 'tables':
        return <RestaurantKitchenPage mode="tables" />;
      case 'emenu':
        return <DigitalMenuPage />;
      case 'hr-payroll':
        return <HrPayrollPage />;
      case 'audit-report':
        return <AuditReconciliationReportPage />;
      case 'purchases':
        return <PurchasesPage />;
      case 'contacts':
      case 'contacts-customers':
        return <ContactsPage initialTab="customer" />;
      case 'contacts-suppliers':
        return <ContactsPage initialTab="supplier" />;
      case 'expenses':
        return <ExpensesPage />;
      case 'reports':
        return <ReportsPage />;
      case 'roles':
        return <RolesPermissionsPage />;
      case 'subscription':
        return <SubscriptionPage onSelectTab={guardedSelectTab} />;
      case 'apps':
        return <MarketplacePage onSelectTab={guardedSelectTab} />;
      case 'superadmin':
        return isSuperAdmin ? <SuperAdminPage onSelectTab={guardedSelectTab} /> : <HomePortalPage onSelectTab={guardedSelectTab} />;
      case 'subscriber-activity':
        return isSuperAdmin ? <SuperAdminPage initialTab="activity" onSelectTab={guardedSelectTab} /> : <HomePortalPage onSelectTab={guardedSelectTab} />;
      default:
        return <HomePortalPage onSelectTab={guardedSelectTab} />;
    }
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={guardedSelectTab}
      onNavigate={handleNavigate}
      tabHistory={tabHistory}
      onGoBack={goBackInHistory}
      onJumpHistory={jumpToHistoryIndex}
      pageTitles={PAGE_TITLES}
    >
      {renderTab()}
      <AccountBlockPopupModal
        open={blockPopup.open}
        attemptedPageName={blockPopup.pageName}
        onClose={() => setBlockPopup({ open: false, pageName: '' })}
        onOpenSubscription={() => setActiveTab('subscription')}
        onLogout={handleLockLogout}
      />
    </AppShell>
  );
}

const INITIAL_CLEAN_ROUTE = parseInitialCleanRoute(PAGE_TITLES);

export default function App() {
  if (INITIAL_CLEAN_ROUTE.mode === 'store') {
    return (
      <PublicStorefrontPage
        storeId={INITIAL_CLEAN_ROUTE.storeKey}
        initialTrack={INITIAL_CLEAN_ROUTE.trackOrder}
        initialContact={INITIAL_CLEAN_ROUTE.contactOpen}
        initialPageSlug={INITIAL_CLEAN_ROUTE.activePageSlug}
      />
    );
  }

  if (INITIAL_CLEAN_ROUTE.mode === 'portal') {
    return <CustomerPortalPage portalId={INITIAL_CLEAN_ROUTE.portalId} />;
  }

  if (INITIAL_CLEAN_ROUTE.mode === 'download') {
    return <DownloadAppPage />;
  }

  return (
    <AppProvider>
      <AppRouter
        initialTab={INITIAL_CLEAN_ROUTE.initialTab}
        initialPublicPage={INITIAL_CLEAN_ROUTE.initialPublicPage}
        forcePromo={INITIAL_CLEAN_ROUTE.mode === 'promo'}
      />
    </AppProvider>
  );
}
