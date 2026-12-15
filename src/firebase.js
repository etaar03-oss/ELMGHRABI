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

const envConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

const runtimeConfig = getStoredRuntimeConfig();
const activeConfig =
  envConfig.apiKey && envConfig.projectId ? envConfig : runtimeConfig;

export const isFirebaseConfigured = Boolean(
  activeConfig && activeConfig.apiKey && activeConfig.projectId
);

export const firebaseProjectId = activeConfig?.projectId || '';

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApps()[0] : initializeApp(activeConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.error('Firebase initialization failed:', err);
  }
}

export { app, auth, db };

export function saveRuntimeFirebaseConfig(configObj) {
  localStorage.setItem('elmghrabi_firebase_config', JSON.stringify(configObj));
  window.location.reload();
}

export function clearRuntimeFirebaseConfig() {
  localStorage.removeItem('elmghrabi_firebase_config');
  window.location.reload();
}
