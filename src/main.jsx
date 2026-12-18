import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { initAutoPrintClean } from './utils/autoPrintClean';
import { initAutoUpdateSync } from './utils/autoUpdateSync';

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
    <App />
  </React.StrictMode>
);
