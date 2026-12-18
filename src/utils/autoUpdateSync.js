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

function isUserActivelyEditing() {
  try {
    const el = document.activeElement;
    if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return true;
    // Also defer reload briefly if a dialog/modal is currently open
    if (document.querySelector('.fixed.inset-0.z-50')) return true;
  } catch {
    // ignore
  }
  return false;
}

export function initAutoUpdateSync() {
  if (typeof window === 'undefined' || window.__elmghrabiUpdateHooked) return;
  window.__elmghrabiUpdateHooked = true;

  const runningBundle = getRunningBundleName();
  if (!runningBundle) return;

  let pendingUpdateHash = '';
  let reloadScheduled = false;

  const applyUpdateNow = () => {
    if (reloadScheduled) return;
    try {
      const lastTs = Number(sessionStorage.getItem('elmghrabi_last_auto_reload_ts') || 0);
      if (lastTs && Date.now() - lastTs < 45000) return;
      sessionStorage.setItem('elmghrabi_last_auto_reload_ts', String(Date.now()));
      sessionStorage.setItem('elmghrabi_just_updated', pendingUpdateHash || '1');
    } catch {
      // ignore
    }
    reloadScheduled = true;
    if ('caches' in window) {
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).catch(() => {});
    }
    window.location.reload();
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
    pill.querySelector('button')?.addEventListener('click', applyUpdateNow);
    document.body.appendChild(pill);
  };

  const checkForNewBuild = async () => {
    try {
      const base = window.location.pathname.startsWith('/ELMGHRABI') ? '/ELMGHRABI/' : '/';
      const res = await fetch(`${base}index.html?vcheck=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) return;
      const html = await res.text();
      const match = html.match(BUNDLE_SCRIPT_RE);
      const liveBundle = match ? match[0] : '';
      if (liveBundle && liveBundle !== runningBundle) {
        pendingUpdateHash = liveBundle;
        showFloatingUpdateNotice();
        if (!isUserActivelyEditing()) {
          setTimeout(applyUpdateNow, 1800);
        }
      }
    } catch {
      // ignore offline
    }
  };

  // Poll every 25s + immediately on tab focus / visibility / Firestore broadcast event
  setInterval(checkForNewBuild, 25000);
  setInterval(() => {
    if (pendingUpdateHash && !isUserActivelyEditing()) {
      applyUpdateNow();
    }
  }, 5000);

  window.addEventListener('focus', checkForNewBuild);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkForNewBuild();
  });
  window.addEventListener('elmghrabi-check-update', checkForNewBuild);
}
