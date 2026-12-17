import React from 'react';
import {
  Smartphone,
  Monitor,
  Laptop,
  GraduationCap,
  Send,
  Headphones,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DEFAULT_QUICK_LINKS = {
  appleStoreUrl:
    'https://apps.apple.com/us/app/%D9%83%D8%A7%D8%B4-%D9%83%D9%84%D8%A7%D9%88%D8%AF/id1667594440?platform=iphone',
  googlePlayUrl:
    'https://play.google.com/store/apps/details?id=com.cashcloud.cashcl&hl=ar',
  windowsUrl:
    'https://drive.google.com/uc?export=download&id=1xF7Mkx-oUqytgi5e_XC3qQ_HAeFv_G_J',
  macUrl:
    'https://apps.apple.com/us/app/%D9%83%D8%A7%D8%B4-%D9%83%D9%84%D8%A7%D9%88%D8%AF-cash-cloud/id1667594440',
  anyDeskUrl: 'https://anydesk.com/en/downloads/thank-you?dv=win_exe',
  tutorialsUrl:
    'https://www.youtube.com/playlist?list=PLXGT2Hbpyb4cs8skpN08_wMbgcJtHgcuy',
  subscriptionUrl: '',
  supportWhatsappUrl:
    'https://api.whatsapp.com/send?phone=201124158545&text=%D8%AA%D8%AD%D9%8A%D8%A7%D8%AA%D9%8A%20%D9%84%D9%83%D9%85%20-%20%D9%84%D8%AF%D9%8A%20%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%AD%D9%88%D9%84%20%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%20%D8%A7%D9%84%D9%85%D8%BA%D8%B1%D8%A8%D9%8A%20%D9%83%D9%84%D8%A7%D9%88%D8%AF',
};

export function QuickLinksStrip({ onSelectTab }) {
  const { quickLinksConfig, t } = useApp();
  const cfg = { ...DEFAULT_QUICK_LINKS, ...(quickLinksConfig || {}) };

  const items = [
    {
      label: 'Apple Store',
      icon: Smartphone,
      color: 'text-slate-700',
      href: cfg.appleStoreUrl,
    },
    {
      label: 'Google Play',
      icon: Smartphone,
      color: 'text-emerald-600',
      href: cfg.googlePlayUrl,
    },
    {
      label: 'Windows',
      icon: Monitor,
      color: 'text-blue-600',
      href: cfg.windowsUrl,
    },
    {
      label: 'Mac',
      icon: Laptop,
      color: 'text-sky-600',
      href: cfg.macUrl,
    },
    {
      label: 'Any Desk',
      icon: Monitor,
      color: 'text-rose-600',
      href: cfg.anyDeskUrl,
    },
    {
      label: t('شروحات', 'Tutorials'),
      icon: GraduationCap,
      color: 'text-emerald-600',
      href: cfg.tutorialsUrl,
    },
    {
      label: t('الاشتراك', 'Subscription'),
      icon: Send,
      color: 'text-blue-600',
      href: cfg.subscriptionUrl?.trim() ? cfg.subscriptionUrl.trim() : undefined,
      action: () => onSelectTab?.('subscription'),
    },
    {
      label: t('دعم فني', 'Support'),
      icon: Headphones,
      color: 'text-emerald-600',
      href: cfg.supportWhatsappUrl,
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 no-print">
      <div className="flex items-center gap-3 mb-4">
        <span className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-black text-blue-600">{t('روابط سريعة', 'Quick Links')}</span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {items.map((lnk, idx) =>
          lnk.href ? (
            <a
              key={idx}
              href={lnk.href}
              target="_blank"
              rel="noopener noreferrer"
              title={lnk.href}
              className="group rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-blue-300 hover:shadow-xs py-3.5 px-2 flex flex-col items-center justify-center gap-2 transition relative"
            >
              <ExternalLink className="w-2.5 h-2.5 text-slate-300 group-hover:text-blue-500 absolute top-1.5 end-1.5 transition" />
              <lnk.icon className={`w-5 h-5 ${lnk.color} transition-transform group-hover:scale-110`} />
              <span className="text-xs font-extrabold text-slate-700 text-center">{lnk.label}</span>
            </a>
          ) : (
            <button
              key={idx}
              type="button"
              onClick={lnk.action}
              className="group rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-blue-300 hover:shadow-xs py-3.5 px-2 flex flex-col items-center justify-center gap-2 transition cursor-pointer"
            >
              <lnk.icon className={`w-5 h-5 ${lnk.color} transition-transform group-hover:scale-110`} />
              <span className="text-xs font-extrabold text-slate-700 text-center">{lnk.label}</span>
            </button>
          )
        )}
      </div>
    </div>
  );
}
