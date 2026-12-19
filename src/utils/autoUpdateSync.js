const BUNDLE_SCRIPT_RE = /assets\/index-[A-Za-z0-9_-]+\.js/;

function getRunningBundleName() {
  try {
    const scripts = Array.from(document.querySelectorAll('script[type="module"][src]'));
    for (const s of scripts) {
      const m = String(s.getAttribute('src') || '').match(BUNDLE_SCRIPT_RE);
      if (m) return m[0];
    }
  } catch {
    // ignore
  }
  return '';
}

function getAppBasePath() {
  return window.location.pathname.startsWith('/ELMGHRABI') ? '/ELMGHRABI/' : '/';
}

function buildCacheBustedCurrentUrl(base, bundleHint = '') {
  const rawPath = window.location.pathname || '/';
  const relPath = rawPath.startsWith(base)
    ? rawPath.slice(base.length).replace(/^\/+|\/+$/g, '')
    : '';
  const searchParams = new URLSearchParams(window.location.search || '');
  searchParams.delete('__spa');
  searchParams.delete('_v');
  const bust = String(bundleHint || Date.now()).replace(/[^a-zA-Z0-9_-]/g, '');
  const params = new URLSearchParams();
  if (relPath) params.set('__spa', relPath);
  for (const [k, v] of searchParams.entries()) {
    params.set(k, v);
  }
  params.set('_v', bust);
  return `${base}?${params.toString()}${window.location.hash || ''}`;
}

function isUserActivelyTyping() {
  try {
    const el = document.activeElement;
    if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return true;
  } catch {
    // ignore
  }
  return false;
}

export async function clearAppCachesAndNavigate(bundleHint = '') {
  const loc = window.location;
  const isLegacyGithub = loc.hostname === 'etaar03-oss.github.io';
  const base = getAppBasePath();
  if ('caches' in window) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch {
      // ignore
    }
  }
  if ('serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        regs.map((r) => (isLegacyGithub ? r.unregister() : r.update()).catch(() => {}))
      );
    } catch {
      // ignore
    }
  }
  if (isLegacyGithub) {
    let rel = loc.pathname.replace(/^\/ELMGHRABI(\/|$)/, '/').replace(/^\/+/, '');
    const params = new URLSearchParams(loc.search || '');
    if (params.has('__spa')) {
      let spaVal = params.get('__spa') || '';
      try {
        spaVal = decodeURIComponent(spaVal);
      } catch {
        // ignore
      }
      rel = encodeURI(spaVal.replace(/^\/+/, ''));
      params.delete('__spa');
    }
    params.delete('_v');
    const remSearch = params.toString() ? `?${params.toString()}` : '';
    loc.replace(`https://elmghrabi-cloud.web.app/${rel}${remSearch}${loc.hash || ''}`);
    return;
  }
  window.location.replace(buildCacheBustedCurrentUrl(base, bundleHint));
}

export function initAutoUpdateSync() {
  if (typeof window === 'undefined' || window.__elmghrabiUpdateHooked) return;
  window.__elmghrabiUpdateHooked = true;

  const runningBundle = getRunningBundleName();
  if (!runningBundle) return;

  let pendingUpdateHash = '';
  let reloadScheduled = false;

  const applyUpdateNow = async () => {
    if (reloadScheduled) return;
    try {
      const lastTs = Number(sessionStorage.getItem('elmghrabi_last_auto_reload_ts') || 0);
      if (lastTs && Date.now() - lastTs < 35000) return;
      sessionStorage.setItem('elmghrabi_last_auto_reload_ts', String(Date.now()));
      sessionStorage.setItem('elmghrabi_just_updated', pendingUpdateHash || '1');
    } catch {
      // ignore
    }
    reloadScheduled = true;
    await clearAppCachesAndNavigate(pendingUpdateHash || String(Date.now()));
  };

  const showFloatingUpdateNotice = () => {
    if (document.getElementById('elmghrabi-autoupdate-pill')) return;
    const pill = document.createElement('div');
    pill.id = 'elmghrabi-autoupdate-pill';
    pill.setAttribute('dir', 'rtl');
    pill.style.cssText =
      'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:99999;background:linear-gradient(270deg,#05b874,#1868db);color:#fff;padding:10px 18px;border-radius:9999px;font-family:Tajawal,sans-serif;font-size:12px;font-weight:800;box-shadow:0 12px 30px rgba(15,23,42,0.28);display:flex;align-items:center;gap:10px;white-space:nowrap;';
    pill.innerHTML =
      '<span>🚀 يتوفر تحديث جديد للتطبيق — جاري المزامنة تلقائياً...</span>' +
      '<button type="button" style="background:#fff;color:#0f172a;border:none;border-radius:9999px;padding:4px 10px;font-weight:900;font-size:11px;cursor:pointer;">تحديث الآن</button>';
    pill.querySelector('button')?.addEventListener('click', () => applyUpdateNow());
    document.body.appendChild(pill);
  };

  const verifyBundleAssetReady = async (base, bundlePath) => {
    try {
      const assetRes = await fetch(`${base}${bundlePath}?_chk=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store',
      });
      if (!assetRes.ok) return false;
      const ctype = String(assetRes.headers.get('content-type') || '').toLowerCase();
      if (ctype.includes('text/html')) return false;
      return true;
    } catch {
      return false;
    }
  };

  const checkForNewBuild = async () => {
    try {
      const base = getAppBasePath();
      const res = await fetch(`${base}index.html?vcheck=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) return;
      const html = await res.text();
      const match = html.match(BUNDLE_SCRIPT_RE);
      const liveBundle = match ? match[0] : '';
      if (liveBundle && liveBundle !== runningBundle) {
        // Wait until GitHub Pages CDN actually propagates the new JS asset before reloading
        const ready = await verifyBundleAssetReady(base, liveBundle);
        if (!ready) return;
        pendingUpdateHash = liveBundle;
        showFloatingUpdateNotice();
        if (!isUserActivelyTyping()) {
          setTimeout(() => applyUpdateNow(), 600);
        }
      }
    } catch {
      // ignore offline
    }
  };

  // Recover automatically if Vite chunk/module preload fails mid-session
  window.addEventListener('vite:preloadError', (e) => {
    e?.preventDefault?.();
    applyUpdateNow();
  });

  // Poll every 12s + on focus / visibility / explicit update trigger
  setInterval(checkForNewBuild, 12000);
  setInterval(() => {
    if (pendingUpdateHash && !isUserActivelyTyping()) {
      applyUpdateNow();
    }
  }, 3000);

  window.addEventListener('focus', checkForNewBuild);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkForNewBuild();
  });
  window.addEventListener('elmghrabi-check-update', checkForNewBuild);
}
