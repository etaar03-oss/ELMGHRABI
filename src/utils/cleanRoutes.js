// Clean human-readable URL helpers for pages, public storefront slugs, and customer portals

export const PUBLIC_PAGE_SLUGS = {
  login: 'تسجيل-الدخول',
  register: 'تسجيل-جديد',
  forgot: 'استعادة-كلمة-السر',
  landing: 'الموقع-الرئيسي',
  promo: 'promo',
  download: 'download',
};

export function getAppBasePath() {
  if (typeof window === 'undefined') return '/';
  const p = window.location.pathname || '/';
  if (p === '/ELMGHRABI' || p.startsWith('/ELMGHRABI/')) return '/ELMGHRABI/';
  return '/';
}

export function slugifyTitle(text, fallback = 'elmghrabi-store') {
  const cleaned = String(text || '')
    .trim()
    .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function resolveStoreSlug(cfg, settings, fallbackId = 'elmghrabi-store') {
  const raw = cfg?.storeSlug || cfg?.storeName || settings?.businessName || fallbackId;
  return slugifyTitle(raw, fallbackId || 'elmghrabi-store');
}

export function buildCleanStoreUrl(slug, subPath = '') {
  const safeSlug = slugifyTitle(slug, 'elmghrabi-store');
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://elmghrabi-cloud.web.app';
  const base = getAppBasePath();
  const cleanSub = subPath ? (subPath.startsWith('/') ? subPath : `/${subPath}`) : '';
  return `${origin}${base}store/${safeSlug}${cleanSub}`;
}

export function buildCleanPortalUrl(portalId) {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://elmghrabi-cloud.web.app';
  const base = getAppBasePath();
  return `${origin}${base}portal/${encodeURIComponent(portalId)}`;
}

export function buildCleanPromoUrl() {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://elmghrabi-cloud.web.app';
  const base = getAppBasePath();
  return `${origin}${base}promo`;
}

export function buildCleanDownloadUrl(platform = '') {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://elmghrabi-cloud.web.app';
  const base = getAppBasePath();
  return platform
    ? `${origin}${base}download?platform=${encodeURIComponent(platform)}`
    : `${origin}${base}download`;
}

export function getPageSlug(key, pageTitles = {}) {
  if (PUBLIC_PAGE_SLUGS[key]) return PUBLIC_PAGE_SLUGS[key];
  const entry = pageTitles[key];
  if (entry && entry[0]) return slugifyTitle(entry[0], key);
  return slugifyTitle(key, 'الرئيسية');
}

export function findKeyByPageSlug(slug, pageTitles = {}) {
  if (!slug) return null;
  const decoded = decodeURIComponent(slug).replace(/^\/+|\/+$/g, '');
  for (const [k, s] of Object.entries(PUBLIC_PAGE_SLUGS)) {
    if (s === decoded || k === decoded) return { kind: 'public', key: k };
  }
  for (const k of Object.keys(pageTitles)) {
    if (getPageSlug(k, pageTitles) === decoded || k === decoded) {
      return { kind: 'app', key: k };
    }
  }
  return null;
}

export function syncBrowserPageUrl(key, pageTitles = {}) {
  if (typeof window === 'undefined' || !key) return;
  const base = getAppBasePath();
  const slug = getPageSlug(key, pageTitles);
  const nextUrl = `${base}${encodeURI(slug)}`;
  try {
    if (window.location.pathname !== nextUrl || window.location.search) {
      window.history.replaceState(null, '', nextUrl);
    }
  } catch {
    // ignore history errors
  }
}

export function parseInitialCleanRoute(pageTitles = {}) {
  if (typeof window === 'undefined') return { mode: 'app', initialTab: 'index', initialPublicPage: 'login' };

  const base = getAppBasePath();
  const searchParams = new URLSearchParams(window.location.search || '');

  // Support GitHub Pages 404 SPA redirect (?__spa=...)
  let relPath = '';
  const spaParam = searchParams.get('__spa');
  if (spaParam !== null) {
    relPath = decodeURIComponent(spaParam).replace(/^\/+/, '');
    searchParams.delete('__spa');
    const remSearch = searchParams.toString();
    const restoredPath = `${base}${relPath ? encodeURI(relPath) : ''}${remSearch ? `?${remSearch}` : ''}${window.location.hash || ''}`;
    try {
      window.history.replaceState(null, '', restoredPath);
    } catch {
      // ignore
    }
  } else {
    const rawPath = window.location.pathname || '/';
    relPath = rawPath.startsWith(base) ? rawPath.slice(base.length) : rawPath.replace(/^\/+/, '');
    try {
      relPath = decodeURIComponent(relPath).replace(/^\/+|\/+$/g, '');
    } catch {
      relPath = relPath.replace(/^\/+|\/+$/g, '');
    }
  }

  // Legacy query support (?store=... / ?portal=...)
  const legacyStore = searchParams.get('store');
  const legacyPortal = searchParams.get('portal');
  const pageQuery = searchParams.get('p');
  const trackParam = searchParams.get('track') || '';
  const contactParam = searchParams.get('contact') === '1';

  if (pageQuery === 'promo') {
    return { mode: 'promo', initialTab: 'index', initialPublicPage: 'promo' };
  }
  if (pageQuery === 'download') {
    return { mode: 'download', initialTab: 'index', initialPublicPage: 'download' };
  }

  if (legacyStore) {
    return {
      mode: 'store',
      storeKey: legacyStore,
      trackOrder: trackParam,
      contactOpen: contactParam,
    };
  }
  if (legacyPortal) {
    return { mode: 'portal', portalId: legacyPortal };
  }

  const parts = relPath.split('/').filter(Boolean);
  if (parts[0] === 'store' && parts[1]) {
    const storeKey = parts[1];
    const sub = parts[2] || '';
    const trackOrder = sub === 'track' && parts[3] ? parts[3] : trackParam;
    const contactOpen = sub === 'contact' || contactParam;
    const pageParam = searchParams.get('page') || '';
    const activePageSlug = sub === 'page' && parts[3] ? parts[3] : pageParam;
    return { mode: 'store', storeKey, trackOrder, contactOpen, activePageSlug };
  }
  if (parts[0] === 'portal' && parts[1]) {
    return { mode: 'portal', portalId: parts[1] };
  }

  const matched = findKeyByPageSlug(parts[0], pageTitles);
  if (matched?.kind === 'public') {
    if (matched.key === 'promo') {
      return { mode: 'promo', initialTab: 'index', initialPublicPage: 'promo' };
    }
    if (matched.key === 'download') {
      return { mode: 'download', initialTab: 'index', initialPublicPage: 'download' };
    }
    return { mode: 'app', initialTab: 'index', initialPublicPage: matched.key };
  }
  if (matched?.kind === 'app') {
    return { mode: 'app', initialTab: matched.key, initialPublicPage: 'login' };
  }

  return { mode: 'app', initialTab: 'index', initialPublicPage: 'login' };
}

export function downloadDesktopLauncher(platform = 'win', targetUrl = '') {
  if (typeof document === 'undefined') return;
  const base = getAppBasePath();
  const appUrl =
    targetUrl ||
    (typeof window !== 'undefined' ? `${window.location.origin}${base}` : 'https://elmghrabi-cloud.web.app/');
  const isMac = platform === 'mac';
  const content = isMac
    ? `#!/bin/bash\nAPP_URL="${appUrl}"\nif [ -d "/Applications/Google Chrome.app" ]; then\n  open -na "Google Chrome" --args --app="$APP_URL"\nelif [ -d "/Applications/Microsoft Edge.app" ]; then\n  open -na "Microsoft Edge" --args --app="$APP_URL"\nelse\n  open "$APP_URL"\nfi\n`
    : `@echo off\r\ntitle ELMGHRABI Cloud - Desktop App Launcher\r\nset "APP_URL=${appUrl}"\r\nset "SHORTCUT=%USERPROFILE%\\Desktop\\ELMGHRABI-Cloud.url"\r\nif not exist "%SHORTCUT%" (\r\n  echo [InternetShortcut] > "%SHORTCUT%"\r\n  echo URL=%APP_URL% >> "%SHORTCUT%"\r\n  echo IconIndex=0 >> "%SHORTCUT%"\r\n)\r\nwhere msedge >nul 2>nul\r\nif %ERRORLEVEL%==0 ( start "" msedge --app="%APP_URL%" & exit /b )\r\nwhere chrome >nul 2>nul\r\nif %ERRORLEVEL%==0 ( start "" chrome --app="%APP_URL%" & exit /b )\r\nstart "" "%APP_URL%"\r\n`;
  const filename = isMac ? 'ELMGHRABI-Desktop-Mac.command' : 'ELMGHRABI-Desktop-Windows.bat';
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
