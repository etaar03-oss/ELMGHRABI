import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { initAutoPrintClean } from './utils/autoPrintClean';
import { initAutoUpdateSync, clearAppCachesAndNavigate } from './utils/autoUpdateSync';

function shouldAttemptAutoRecover() {
  try {
    const lastRecover = Number(sessionStorage.getItem('elmghrabi_err_recover_ts') || 0);
    return !lastRecover || Date.now() - lastRecover > 20000;
  } catch {
    return false;
  }
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, autoRecovering: false };
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
      autoRecovering: shouldAttemptAutoRecover(),
    };
  }

  componentDidCatch() {
    try {
      if (shouldAttemptAutoRecover()) {
        sessionStorage.setItem('elmghrabi_err_recover_ts', String(Date.now()));
        this.setState({ autoRecovering: true });
        clearAppCachesAndNavigate('auto-recover');
        return;
      }
    } catch {
      // ignore
    }
    this.setState({ autoRecovering: false });
  }

  render() {
    if (this.state.hasError) {
      if (this.state.autoRecovering) {
        return (
          <div
            dir="rtl"
            style={{
              minHeight: '100dvh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'radial-gradient(circle at top,#eef6ff 0%,#f8fafc 60%)',
              fontFamily: 'Tajawal, Tahoma, sans-serif',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '16px',
                  background: 'linear-gradient(270deg,#05b874,#1868db)',
                  margin: '0 auto 12px',
                  boxShadow: '0 12px 24px rgba(24,104,219,0.22)',
                }}
              />
              <div style={{ fontWeight: 800, fontSize: '13px', color: '#334155' }}>
                ELMGHRABI Cloud...
              </div>
            </div>
          </div>
        );
      }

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
              اضغط لإعادة تحميل أحدث نسخة الآن.
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.removeItem('elmghrabi_err_recover_ts');
                } catch {
                  // ignore
                }
                clearAppCachesAndNavigate('manual-recover');
              }}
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
              تحديث الآن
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
