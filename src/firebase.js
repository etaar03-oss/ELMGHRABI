import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

function getStoredRuntimeConfig() {
  try {
    const raw = localStorage.getItem('elmghrabi_firebase_config');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.apiKey && parsed.projectId) return parsed;
  } catch {
    // ignore storage errors
  }
  return null;
}

// Dedicated isolated Firebase project for ELMGHRABI (elmghrabi-fb8fa)
const defaultElmghrabiConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCorpTANdNjoRjsCJr9inCPekmakVEcZZE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'elmghrabi-fb8fa.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'elmghrabi-fb8fa',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'elmghrabi-fb8fa.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '880710979156',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:880710979156:web:5fc30a17cb4a968bbaa7c1',
};

const runtimeConfig = getStoredRuntimeConfig();
const activeConfig = runtimeConfig || defaultElmghrabiConfig;

export const isFirebaseConfigured = Boolean(
  activeConfig && activeConfig.apiKey && activeConfig.projectId
);

export const firebaseProjectId = activeConfig?.projectId || '';

let app = null;
let auth = null;
let db = null;
let secondaryAuth = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().find((a) => a.name === '[DEFAULT]') || initializeApp(activeConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    const secApp =
      getApps().find((a) => a.name === 'staff-creator') ||
      initializeApp(activeConfig, 'staff-creator');
    secondaryAuth = getAuth(secApp);
  } catch (err) {
    console.error('Firebase initialization failed:', err);
  }
}

export { app, auth, db, secondaryAuth };

export function saveRuntimeFirebaseConfig(configObj) {
  localStorage.setItem('elmghrabi_firebase_config', JSON.stringify(configObj));
  window.location.reload();
}

export function clearRuntimeFirebaseConfig() {
  localStorage.removeItem('elmghrabi_firebase_config');
  window.location.reload();
}
