import React, { useState } from 'react';
import { Store, Search, CheckCircle2, PlusCircle, ExternalLink, Lock } from 'lucide-react';
import { MARKETPLACE_MODULES } from '../data/seedData';
import { useApp } from '../context/AppContext';

export function MarketplacePage({ onSelectTab }) {
  const { settings, plans, isSuperAdmin, toggleModule, t } = useApp();
  const [tab, setTab] = useState('all'); // 'all' | 'enabled'
  const [search, setSearch] = useState('');

  const enabled = settings.subscription?.enabledModules || [];
  const currentPlan = plans.find((p) => p.id === settings.subscription?.planId) || plans[0];
  const allowedByPlan =
    settings.subscription?.allowedModules ??
    currentPlan?.allowedModules ??
    MARKETPLACE_MODULES.map((m) => m.id);

  const filtered = MARKETPLACE_MODULES.filter((m) => {
    const matchTab = tab === 'all' || enabled.includes(m.id);
    const q = search.trim().toLowerCase();
    const matchQ = !q || m.nameAr.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q);
    return matchTab && matchQ;
  });

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl gradient-brand-rtl p-6 text-white shadow-md">
        <h1 className="text-2xl font-black flex items-center gap-2">
          <Store className="w-6 h-6" />
          {t('سوق إضافات ELMGHRABI (Marketplace)', 'ELMGHRABI Add-ons Marketplace')}
        </h1>
        <p className="text-xs sm:text-sm text-blue-100 mt-1">
          {t('قم بتفعيل الموديولات الإضافية لتوسيع قدرات نظامك حسب نشاطك التجاري.', 'Enable add-on modules tailored to your business.')}
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-white p-1 rounded-full border border-slate-200 shadow-xs">
          <button
            onClick={() => setTab('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold cursor-pointer ${
              tab === 'all' ? 'gradient-brand-rtl text-white' : 'text-slate-600'
            }`}
          >
            {t('السوق (كل الموديولات)', 'All Modules')} ({MARKETPLACE_MODULES.length})
          </button>
          <button
            onClick={() => setTab('enabled')}
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold cursor-pointer ${
              tab === 'enabled' ? 'gradient-brand-rtl text-white' : 'text-slate-600'
            }`}
          >
            {t('الموديولات المفعّلة', 'Active Modules')} ({enabled.length})
          </button>
        </div>

        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('ابحث عن تطبيق أو موديول...', 'Search modules...')}
            className="w-full ps-10 pe-4 py-2 rounded-full border border-slate-200 bg-white text-xs outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* 3-Column Module Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((mod) => {
          const isActive = enabled.includes(mod.id);
          const isAllowed = isSuperAdmin || allowedByPlan.includes(mod.id);
          const includedPlans = plans.filter((p) => (p.allowedModules || []).includes(mod.id));
          return (
            <div
              key={mod.id}
              className={`bg-white rounded-2xl p-5 border shadow-xs flex flex-col justify-between gap-4 transition ${
                isActive ? 'border-emerald-400 ring-1 ring-emerald-400/20' : 'border-slate-200/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl w-11 h-11 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                      {mod.icon}
                    </span>
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900">{mod.nameAr}</h3>
                      <span className="text-[11px] font-bold text-slate-400">{mod.category}</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-black shrink-0">
                    ${mod.priceUsd}/{t('شهر', 'mo')}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{mod.desc}</p>
                <div className="flex flex-wrap gap-1 mt-2.5">
                  {includedPlans.map((ip) => (
                    <span key={ip.id} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                      {ip.nameEn}
                    </span>
                  ))}
                </div>
              </div>

              {isAllowed ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleModule(mod.id)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200'
                        : 'gradient-brand-rtl text-white shadow-xs hover:opacity-95'
                    }`}
                  >
                    {isActive ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        {t('مفعّل (إلغاء)', 'Enabled')}
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-4 h-4" />
                        {t('تفعيل وإظهار بالقائمة', 'Activate & Show in Sidebar')}
                      </>
                    )}
                  </button>
                  {isActive && onSelectTab && (
                    <button
                      onClick={() => onSelectTab(mod.id === 'installments' ? 'installments' : `addon-${mod.id}`)}
                      className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {t('فتح', 'Open')}
                    </button>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => onSelectTab && onSelectTab('subscription')}
                  className="w-full py-2.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  {t('مغلق في باقتك الحالية — ترقية الباقة', 'Locked in Current Plan — Upgrade')}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
