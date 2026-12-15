import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LandingPage } from './pages/LandingPage';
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
import { DigitalMenuPage } from './pages/DigitalMenuPage';

const OPS_TABS = new Set([
  'quotations',
  'sell-return',
  'shipments',
  'discounts',
  'stock-transfers',
  'stock-adjustments',
  'barcode-labels',
  'price-update',
  'catalog-meta',
  'customer-groups',
]);

const MANAGEMENT_TABS = new Set([
  'users',
  'sales-commission-agents',
  'accounts-chart',
  'profit-loss',
  'trial-balance',
  'balance-sheet',
  'vouchers',
  'cheques',
  'checks',
  'equity-partners',
  'partners',
  'tax-report',
  'activity-log',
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
  'trading-report',
  'cash-flow',
  'account-movements',
  'stock-report',
  'trending-products',
  'payments-report',
  'contacts-report',
  'sales-rep-report',
]);

function AppRouter() {
  const { user, authLoading, isSuperAdmin } = useApp();
  const [publicPage, setPublicPage] = useState('login');
  const [activeTab, setActiveTab] = useState('index');

  const handleNavigate = (page, anchor) => {
    if (page === 'dashboard' || page === 'index') {
      setActiveTab('index');
      return;
    }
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
          <div className="w-12 h-12 rounded-2xl gradient-brand-rtl mx-auto animate-pulse" />
          <div className="font-extrabold text-slate-700 text-sm">ELMGHRABI Cloud...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    if (publicPage === 'landing') return <LandingPage onNavigate={handleNavigate} />;
    if (publicPage === 'register') return <RegisterPage onNavigate={handleNavigate} />;
    if (publicPage === 'forgot') return <ForgotPasswordPage onNavigate={handleNavigate} />;
    return <LoginPage onNavigate={handleNavigate} />;
  }

  // Exact Cash Cloud /pos/create Full-Screen POS mode (without sidebar clutter)
  if (activeTab === 'pos') {
    return <PosPage onExitPos={setActiveTab} />;
  }

  const renderTab = () => {
    if (activeTab.startsWith('addon-')) {
      return <AddonModulesPage moduleId={activeTab.replace('addon-', '')} />;
    }
    if (OPS_TABS.has(activeTab)) {
      return <OperationsModulesPage mode={activeTab} onSelectTab={setActiveTab} />;
    }
    if (MANAGEMENT_TABS.has(activeTab)) {
      const normalized =
        activeTab === 'checks'
          ? 'cheques'
          : activeTab === 'partners'
          ? 'equity-partners'
          : activeTab;
      return <ManagementSuitePage mode={normalized} />;
    }
    if (SYSTEM_TABS.has(activeTab)) {
      return <SystemSuitePage mode={activeTab} />;
    }
    if (activeTab === 'pos-register') {
      return <AdminFinanceModulesPage mode="pos-register" />;
    }
    if (EXTENDED_TABS.has(activeTab)) {
      return <ExtendedReportsAndImportsPage mode={activeTab} onSelectTab={setActiveTab} />;
    }

    switch (activeTab) {
      case 'index':
        return <HomePortalPage onSelectTab={setActiveTab} />;
      case 'dashboard':
        return <DashboardPage onSelectTab={setActiveTab} />;
      case 'pos':
        return <PosPage />;
      case 'products':
        return <ProductsPage />;
      case 'sales':
        return <SalesPage onSelectTab={setActiveTab} />;
      case 'sales-create':
        return <CreateInvoicePage onSelectTab={setActiveTab} />;
      case 'installments':
        return <InstallmentsPage />;
      case 'bookings':
        return <BookingsPage />;
      case 'emenu':
        return <DigitalMenuPage />;
      case 'purchases':
        return <PurchasesPage />;
      case 'contacts':
        return <ContactsPage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'reports':
        return <ReportsPage />;
      case 'roles':
        return <RolesPermissionsPage />;
      case 'subscription':
        return <SubscriptionPage />;
      case 'apps':
        return <MarketplacePage onSelectTab={setActiveTab} />;
      case 'superadmin':
        return isSuperAdmin ? <SuperAdminPage /> : <HomePortalPage onSelectTab={setActiveTab} />;
      default:
        return <HomePortalPage onSelectTab={setActiveTab} />;
    }
  };

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab} onNavigate={handleNavigate}>
      {renderTab()}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
