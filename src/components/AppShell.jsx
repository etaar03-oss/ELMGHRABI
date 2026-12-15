import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  FileText,
  Truck,
  Users,
  Wallet,
  CreditCard,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Globe,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useApp } from '../context/AppContext';

export function AppShell({ activeTab, onSelectTab, onNavigate, children }) {
  const {
    lang,
    setLang,
    t,
    user,
    authMode,
    firebaseProjectId,
    settings,
    logout,
    toast,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: t('لوحة التحكم', 'Dashboard') },
    { id: 'pos', icon: ShoppingCart, label: t('نقطة البيع (POS)', 'Point of Sale') },
    { id: 'products', icon: Package, label: t('المنتجات والمخزون', 'Inventory') },
    { id: 'sales', icon: FileText, label: t('المبيعات والفواتير', 'Sales & Invoices') },
    { id: 'purchases', icon: Truck, label: t('المشتريات', 'Purchases') },
    { id: 'contacts', icon: Users, label: t('العملاء والموردين', 'Contacts') },
    { id: 'expenses', icon: Wallet, label: t('المصروفات والخزينة', 'Expenses') },
    { id: 'checks', icon: CreditCard, label: t('الشيكات والأقساط', 'Checks') },
    { id: 'reports', icon: BarChart3, label: t('التقارير المالية', 'Reports') },
    { id: 'settings', icon: Settings, label: t('الإعدادات و Firebase', 'Settings') },
  ];

  const handleLogout = async () => {
    await logout();
    onNavigate('login');
  };

  const renderNavList = (closeDrawer = false) => (
    <nav className="space-y-1 px-3 py-4 flex-1 overflow-y-auto">
      {navItems.map((item) => {
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              onSelectTab(item.id);
              if (closeDrawer) setMobileOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              active
                ? 'gradient-brand text-white shadow-md shadow-blue-500/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <item.icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-e border-slate-200 sticky top-0 h-screen no-print">
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
          <button onClick={() => onSelectTab('dashboard')} className="cursor-pointer">
            <BrandLogo size={36} />
          </button>
        </div>
        {renderNavList(false)}
        <div className="p-3 border-t border-slate-100 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-xs font-extrabold text-slate-800 truncate">
              {settings.businessName}
            </div>
            <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t('تسجيل الخروج', 'Sign Out')}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-2xl z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
              <BrandLogo size={34} />
              <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavList(true)}
            <div className="p-3 border-t border-slate-100">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50"
              >
                <LogOut className="w-4 h-4" />
                {t('تسجيل الخروج', 'Sign Out')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Top Bar */}
        <header className="h-16 bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5 text-slate-700" />
            </button>
            <div className="truncate">
              <h1 className="text-base sm:text-lg font-black text-slate-900 truncate">
                {navItems.find((n) => n.id === activeTab)?.label || 'ELMGHRABI'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Firebase / Local Status Pill */}
            <button
              onClick={() => onSelectTab('settings')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                authMode === 'firebase'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {authMode === 'firebase' ? (
                <>
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Firebase: {firebaseProjectId}</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>{t('وضع محلي / تجريبي', 'Local / Demo Mode')}</span>
                </>
              )}
            </button>

            {activeTab !== 'pos' && (
              <button
                onClick={() => onSelectTab('pos')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl gradient-brand text-white text-xs font-extrabold shadow-sm hover:opacity-95 cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('الكاشير POS', 'Open POS')}</span>
              </button>
            )}

            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Bottom Navigation (Cash Cloud cc-bottom-nav style) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 h-16 px-2 flex items-center justify-around z-40 no-print">
        {[
          { id: 'dashboard', icon: LayoutDashboard, label: t('الرئيسية', 'Home') },
          { id: 'pos', icon: ShoppingCart, label: t('الكاشير', 'POS') },
          { id: 'products', icon: Package, label: t('المخزون', 'Stock') },
          { id: 'sales', icon: FileText, label: t('الفواتير', 'Sales') },
          { id: 'reports', icon: BarChart3, label: t('التقارير', 'Reports') },
        ].map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-bold ${
                active ? 'text-blue-600' : 'text-slate-500'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Global Toast */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 start-1/2 -translate-x-1/2 z-50 no-print">
          <div
            className={`px-5 py-3 rounded-2xl shadow-xl text-sm font-bold text-white flex items-center gap-2 ${
              toast.type === 'info' ? 'bg-slate-800' : 'gradient-brand'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
