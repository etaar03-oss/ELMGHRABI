import React from 'react';
import {
  ShoppingCart,
  Receipt,
  RotateCcw,
  UserPlus,
  BarChart3,
  ShoppingBag,
  FileSpreadsheet,
  Truck,
  PlusCircle,
  PieChart,
  PackagePlus,
  Package,
  ArrowLeftRight,
  Barcode,
  ClipboardList,
  Settings,
  Activity,
  Users,
  ShieldCheck,
  TrendingUp,
  Clock,
  Headphones,
  CreditCard,
  GraduationCap,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function HomePortalPage({ onSelectTab }) {
  const { user, isSuperAdmin, t } = useApp();

  // Exact 4-column Cash Cloud /index shortcut cards
  const portalCards = [
    {
      title: t('المبيعات', 'Sales'),
      headerIcon: ShoppingCart,
      titleColor: 'text-teal-700',
      badgeBg: 'bg-teal-50 text-teal-600',
      tileIconBg: 'bg-teal-100/80 text-teal-700',
      actions: [
        { label: t('الكاشير', 'POS Cashier'), icon: ShoppingCart, tab: 'pos' },
        { label: t('دفعات العملاء', 'Customer Payments'), icon: Receipt, tab: 'sales' },
        { label: t('مرجع البيع', 'Sales Return'), icon: RotateCcw, tab: 'sales' },
        { label: t('إضافة عميل', 'Add Customer'), icon: UserPlus, tab: 'contacts' },
        { label: t('تقرير المبيعات', 'Sales Report'), icon: BarChart3, tab: 'reports', span: 2 },
      ],
    },
    {
      title: t('المشتريات', 'Purchases'),
      headerIcon: ShoppingBag,
      titleColor: 'text-amber-700',
      badgeBg: 'bg-amber-50 text-amber-600',
      tileIconBg: 'bg-amber-100/80 text-amber-700',
      actions: [
        { label: t('اضافة شراء', 'Add Purchase'), icon: ShoppingBag, tab: 'purchases' },
        { label: t('دفعات موردين', 'Supplier Payments'), icon: FileSpreadsheet, tab: 'purchases' },
        { label: t('اضافة مورد', 'Add Supplier'), icon: Truck, tab: 'contacts' },
        { label: t('إضافة مصروف', 'Add Expense'), icon: PlusCircle, tab: 'expenses' },
        { label: t('تقرير المشتريات', 'Purchases Report'), icon: BarChart3, tab: 'reports' },
        { label: t('تقرير المصاريف', 'Expenses Report'), icon: PieChart, tab: 'expenses' },
      ],
    },
    {
      title: t('المخزون', 'Inventory'),
      headerIcon: Package,
      titleColor: 'text-emerald-700',
      badgeBg: 'bg-emerald-50 text-emerald-600',
      tileIconBg: 'bg-emerald-100/80 text-emerald-700',
      actions: [
        { label: t('اضافة صنف', 'Add Product'), icon: PackagePlus, tab: 'products' },
        { label: t('الأصناف', 'Products'), icon: Package, tab: 'products' },
        { label: t('نقل مخزني', 'Stock Transfer'), icon: ArrowLeftRight, tab: 'stock-transfers' },
        { label: t('ملصق باركود', 'Barcode Labels'), icon: Barcode, tab: 'barcode-labels' },
        { label: t('تقرير المخزون', 'Stock Report'), icon: ClipboardList, tab: 'reports', span: 2 },
      ],
    },
    {
      title: t('الشئون الادارية والمالية', 'Admin & Finance'),
      headerIcon: ShieldCheck,
      titleColor: 'text-blue-700',
      badgeBg: 'bg-blue-50 text-blue-600',
      tileIconBg: 'bg-blue-100/80 text-blue-700',
      actions: [
        { label: t('الاعدادات', 'Settings'), icon: Settings, tab: 'settings' },
        { label: t('سجل النشاط', 'Activity Log'), icon: Activity, tab: 'activity-log' },
        { label: t('المستخدمين', 'Users'), icon: Users, tab: 'users' },
        {
          label: isSuperAdmin ? t('لوحة المدير العام', 'Super Admin') : t('الصلاحيات', 'Roles'),
          icon: ShieldCheck,
          tab: isSuperAdmin ? 'superadmin' : 'roles',
        },
        { label: t('الربح / الخسارة', 'Profit / Loss'), icon: TrendingUp, tab: 'reports' },
        { label: t('تقرير المناوبة', 'POS Register'), icon: Clock, tab: 'pos-register' },
      ],
    },
  ];

  const quickLinks = [
    { label: 'Apple Store', icon: Smartphone, color: 'text-slate-700', action: () => onSelectTab('apps') },
    { label: 'Google Play', icon: Smartphone, color: 'text-emerald-600', action: () => onSelectTab('apps') },
    { label: 'Windows', icon: Monitor, color: 'text-blue-600', action: () => onSelectTab('apps') },
    { label: 'Mac', icon: Monitor, color: 'text-sky-600', action: () => onSelectTab('apps') },
    { label: t('لوحة المدير', 'Super Admin'), icon: ShieldCheck, color: 'text-amber-600', action: () => onSelectTab(isSuperAdmin ? 'superadmin' : 'subscription') },
    { label: t('شروحات', 'Guides'), icon: GraduationCap, color: 'text-emerald-600', action: () => onSelectTab('dashboard') },
    { label: t('الاشتراك', 'Subscription'), icon: CreditCard, color: 'text-blue-600', action: () => onSelectTab('subscription') },
    { label: t('دعم فني', 'Support'), icon: Headphones, color: 'text-teal-600', href: 'https://wa.me/201124158545' },
  ];

  return (
    <div className="space-y-6 py-1">
      {/* Centered Welcome Header matching cashcl.com/index */}
      <div className="text-center space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-800">
          {t(`أهلاً وسهلاً، ${user?.displayName || 'المغربي'} 👋`, `Welcome, ${user?.displayName || 'ELMGHRABI'} 👋`)}
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-slate-500">
          {t('يمكنك الوصول السريع لكل ما تحتاجه', 'Quick access to everything you need')}
        </p>
      </div>

      {/* 4-Column Shortcut Card Grid (Exact Cash Cloud /index layout) */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {portalCards.map((card, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between pb-1">
              <h2 className={`font-black text-base ${card.titleColor}`}>{card.title}</h2>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center ${card.badgeBg}`}>
                <card.headerIcon className="w-4 h-4" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 flex-1">
              {card.actions.map((act, aIdx) => (
                <button
                  key={aIdx}
                  onClick={() => onSelectTab(act.tab)}
                  className={`${
                    act.span === 2 ? 'col-span-2' : ''
                  } group rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-blue-300 hover:shadow-sm p-3 flex flex-col items-center justify-center gap-2 transition cursor-pointer`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 ${card.tileIconBg}`}
                  >
                    <act.icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-extrabold text-slate-700 text-center">
                    {act.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Links Horizontal Strip (روابط سريعة) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex items-center gap-3 mb-4">
          <span className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-black text-blue-600">{t('روابط سريعة', 'Quick Links')}</span>
          <span className="h-px flex-1 bg-slate-200" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {quickLinks.map((lnk, idx) =>
            lnk.href ? (
              <a
                key={idx}
                href={lnk.href}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-blue-300 hover:shadow-xs py-3.5 px-2 flex flex-col items-center justify-center gap-2 transition"
              >
                <lnk.icon className={`w-5 h-5 ${lnk.color}`} />
                <span className="text-xs font-extrabold text-slate-700">{lnk.label}</span>
              </a>
            ) : (
              <button
                key={idx}
                onClick={lnk.action}
                className="rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-blue-300 hover:shadow-xs py-3.5 px-2 flex flex-col items-center justify-center gap-2 transition cursor-pointer"
              >
                <lnk.icon className={`w-5 h-5 ${lnk.color}`} />
                <span className="text-xs font-extrabold text-slate-700">{lnk.label}</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Footer Tagline */}
      <div className="text-center text-xs font-bold text-slate-400 pt-2">
        {t(
          'ELMGHRABI | المغربي كلاود — تجربة محاسبية أسهل وأسرع وأكثر شمولية',
          'ELMGHRABI Cloud — Faster, Simpler, Complete Cloud Accounting'
        )}
      </div>
    </div>
  );
}
