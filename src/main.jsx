import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { initAutoPrintClean } from './utils/autoPrintClean';
import { initAutoUpdateSync, clearAppCachesAndNavigate } from './utils/autoUpdateSync';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: String(error?.message || error || '') };
  }

  componentDidCatch(error) {
    // Auto-recover once if error was caused by stale lazy chunk or DOM transition right after deploy
    try {
      const lastRecover = Number(sessionStorage.getItem('elmghrabi_err_recover_ts') || 0);
      if (!lastRecover || Date.now() - lastRecover > 30000) {
        sessionStorage.setItem('elmghrabi_err_recover_ts', String(Date.now()));
        const msg = String(error?.message || '').toLowerCase();
        if (msg.includes('chunk') || msg.includes('module') || msg.includes('import')) {
          clearAppCachesAndNavigate('recover');
        }
      }
    } catch {
      // ignore
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          style={{
            minHeight: '100dvh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#f8fafc',
            padding: '24px',
            fontFamily: 'Tajawal, Tahoma, sans-serif',
          }}
        >
          <div
            style={{
              maxWidth: '420px',
              width: '100%',
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: '20px',
              padding: '24px',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(15,23,42,0.08)',
            }}
          >
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a', marginBottom: '8px' }}>
              تم تحديث النظام في الخلفية
            </div>
            <p style={{ fontSize: '13px', color: '#475569', marginBottom: '16px', lineHeight: 1.6 }}>
              لتحميل أحدث إصدار بشكل سليم بدون أي صفحة فارغة، اضغط الزر أدناه لتحديث الجلسة فوراً دون التأثير على بياناتك.
            </p>
            <button
              type="button"
              onClick={() => clearAppCachesAndNavigate('manual-recover')}
              style={{
                background: 'linear-gradient(270deg,#05b874,#1868db)',
                color: '#fff',
                border: 'none',
                borderRadius: '12px',
                padding: '10px 20px',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                width: '100%',
              }}
            >
              تحديث الجلسة وتشغيل أحدث نسخة الآن
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

if (typeof window !== 'undefined') {
  initAutoPrintClean();
  initAutoUpdateSync();

  window.__elmghrabiPwaPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__elmghrabiPwaPrompt = e;
    window.dispatchEvent(new CustomEvent('elmghrabi-pwa-ready'));
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      const base = window.location.pathname.startsWith('/ELMGHRABI') ? '/ELMGHRABI/' : '/';
      navigator.serviceWorker
        .register(`${base}sw.js`, { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    });
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);
