import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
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
import { ChecksPage } from './pages/ChecksPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { SuperAdminPage } from './pages/SuperAdminPage';
import { OperationsModulesPage } from './pages/OperationsModulesPage';
import { AdminFinanceModulesPage } from './pages/AdminFinanceModulesPage';
import { ExtendedReportsAndImportsPage } from './pages/ExtendedReportsAndImportsPage';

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

const ADMIN_FIN_TABS = new Set([
  'pos-register',
  'users',
  'roles',
  'activity-log',
  'accounts-chart',
  'vouchers',
  'partners',
  'branches',
  'invoice-settings',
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
  'notification-templates',
  'types-of-service',
  'trading-report',
  'cash-flow',
  'balance-sheet',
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
    return <LoginPage onNavigate={handleNavigate} />;
  }

  const renderTab = () => {
    if (OPS_TABS.has(activeTab)) {
      return <OperationsModulesPage mode={activeTab} onSelectTab={setActiveTab} />;
    }
    if (ADMIN_FIN_TABS.has(activeTab)) {
      return <AdminFinanceModulesPage mode={activeTab} />;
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
      case 'purchases':
        return <PurchasesPage />;
      case 'contacts':
        return <ContactsPage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'checks':
        return <ChecksPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'subscription':
        return <SubscriptionPage />;
      case 'apps':
        return <MarketplacePage />;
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
