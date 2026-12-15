import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  getDoc,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, firebaseProjectId } from '../firebase';
import {
  CURRENCIES,
  DEFAULT_SETTINGS,
  SEED_PRODUCTS,
  SEED_CONTACTS,
  SEED_INVOICES,
  SEED_PURCHASES,
  SEED_EXPENSES,
  SEED_CHECKS,
} from '../data/seedData';

const AppContext = createContext(null);

const LOCAL_PREFIX = 'elmghrabi_cloud_v1_';

function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key, value) {
  try {
    localStorage.setItem(LOCAL_PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => loadLocal('lang', 'ar'));
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('none'); // 'none' | 'firebase' | 'demo'
  const [authLoading, setAuthLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [settings, setSettings] = useState(() => loadLocal('settings', DEFAULT_SETTINGS));
  const [products, setProducts] = useState(() => loadLocal('products', SEED_PRODUCTS));
  const [contacts, setContacts] = useState(() => loadLocal('contacts', SEED_CONTACTS));
  const [invoices, setInvoices] = useState(() => loadLocal('invoices', SEED_INVOICES));
  const [purchases, setPurchases] = useState(() => loadLocal('purchases', SEED_PURCHASES));
  const [expenses, setExpenses] = useState(() => loadLocal('expenses', SEED_EXPENSES));
  const [checks, setChecks] = useState(() => loadLocal('checks', SEED_CHECKS));

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    saveLocal('lang', lang);
  }, [lang]);

  // Listen to Firebase Auth if configured
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const savedDemo = loadLocal('demo_session', null);
      if (savedDemo) {
        setUser(savedDemo);
        setAuthMode('demo');
      }
      setAuthLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setUser({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'ELMGHRABI',
        });
        setAuthMode('firebase');
      } else {
        const savedDemo = loadLocal('demo_session', null);
        if (savedDemo) {
          setUser(savedDemo);
          setAuthMode('demo');
        } else {
          setUser(null);
          setAuthMode('none');
        }
      }
      setAuthLoading(false);
    });

    return () => unsub();
  }, []);

  // Real-time Firestore listeners when logged in via Firebase
  useEffect(() => {
    if (authMode !== 'firebase' || !user?.uid || !db) return;

    const uid = user.uid;
    const unsubs = [];

    const businessRef = doc(db, 'businesses', uid);
    unsubs.push(
      onSnapshot(businessRef, (snap) => {
        if (snap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...snap.data() });
        }
      })
    );

    const bindCollection = (colName, setter) => {
      const colRef = collection(db, 'businesses', uid, colName);
      unsubs.push(
        onSnapshot(colRef, (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setter(rows);
        })
      );
    };

    bindCollection('products', setProducts);
    bindCollection('contacts', setContacts);
    bindCollection('invoices', setInvoices);
    bindCollection('purchases', setPurchases);
    bindCollection('expenses', setExpenses);
    bindCollection('checks', setChecks);

    return () => unsubs.forEach((u) => u());
  }, [authMode, user?.uid]);

  // Persist to localStorage in demo mode
  useEffect(() => {
    if (authMode === 'demo') {
      saveLocal('settings', settings);
      saveLocal('products', products);
      saveLocal('contacts', contacts);
      saveLocal('invoices', invoices);
      saveLocal('purchases', purchases);
      saveLocal('expenses', expenses);
      saveLocal('checks', checks);
    }
  }, [authMode, settings, products, contacts, invoices, purchases, expenses, checks]);

  const seedFirebaseForUser = useCallback(async (uid, customSettings) => {
    if (!db) return;
    const batch = writeBatch(db);
    batch.set(doc(db, 'businesses', uid), { ...DEFAULT_SETTINGS, ...customSettings }, { merge: true });
    SEED_PRODUCTS.forEach((item) => batch.set(doc(db, 'businesses', uid, 'products', item.id), item));
    SEED_CONTACTS.forEach((item) => batch.set(doc(db, 'businesses', uid, 'contacts', item.id), item));
    SEED_INVOICES.forEach((item) => batch.set(doc(db, 'businesses', uid, 'invoices', item.id), item));
    SEED_PURCHASES.forEach((item) => batch.set(doc(db, 'businesses', uid, 'purchases', item.id), item));
    SEED_EXPENSES.forEach((item) => batch.set(doc(db, 'businesses', uid, 'expenses', item.id), item));
    SEED_CHECKS.forEach((item) => batch.set(doc(db, 'businesses', uid, 'checks', item.id), item));
    await batch.commit();
  }, []);

  const loginWithEmail = async (email, password) => {
    if (isFirebaseConfigured && auth) {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      localStorage.removeItem(LOCAL_PREFIX + 'demo_session');
      showToast(lang === 'ar' ? 'تم تسجيل الدخول بنجاح إلى Firebase' : 'Signed in via Firebase');
      return cred.user;
    }
    // Fallback local login if Firebase not configured yet
    const demoUser = {
      uid: 'local-user',
      email,
      displayName: email.split('@')[0] || 'ELMGHRABI',
    };
    saveLocal('demo_session', demoUser);
    setUser(demoUser);
    setAuthMode('demo');
    showToast(
      lang === 'ar'
        ? 'تم الدخول بالوضع المحلي (قم بربط Firebase من الإعدادات للمزامنة السحابية)'
        : 'Signed in locally (connect Firebase in Settings for cloud sync)'
    );
    return demoUser;
  };

  const registerBusiness = async (form) => {
    const newSettings = {
      ...DEFAULT_SETTINGS,
      businessName: form.businessName || DEFAULT_SETTINGS.businessName,
      ownerName: form.ownerName || DEFAULT_SETTINGS.ownerName,
      email: form.email,
      phone: form.phone,
      country: form.country,
      currency: form.currency || 'EGP',
    };

    if (isFirebaseConfigured && auth && db) {
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
      localStorage.removeItem(LOCAL_PREFIX + 'demo_session');
      const existing = await getDoc(doc(db, 'businesses', cred.user.uid));
      if (!existing.exists()) {
        await seedFirebaseForUser(cred.user.uid, newSettings);
      }
      showToast(lang === 'ar' ? 'تم إنشاء حساب منشأتك وقاعدة بياناتك بنجاح!' : 'Business account created!');
      return cred.user;
    }

    const demoUser = {
      uid: 'local-' + Date.now(),
      email: form.email,
      displayName: form.ownerName || form.businessName,
    };
    setSettings(newSettings);
    saveLocal('settings', newSettings);
    saveLocal('demo_session', demoUser);
    setUser(demoUser);
    setAuthMode('demo');
    showToast(lang === 'ar' ? 'تم إنشاء المنشأة بالوضع المحلي بنجاح!' : 'Local business created!');
    return demoUser;
  };

  const enterDemoMode = () => {
    const demoUser = {
      uid: 'demo-elmghrabi',
      email: 'demo@elmghrabi.com',
      displayName: 'مصطفى المغربي (تجريبي)',
    };
    saveLocal('demo_session', demoUser);
    setUser(demoUser);
    setAuthMode('demo');
    showToast(lang === 'ar' ? 'مرحباً بك في النسخة التجريبية من ELMGHRABI' : 'Welcome to ELMGHRABI Demo');
  };

  const logout = async () => {
    localStorage.removeItem(LOCAL_PREFIX + 'demo_session');
    if (authMode === 'firebase' && auth) {
      await signOut(auth);
    }
    setUser(null);
    setAuthMode('none');
    showToast(lang === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Logged out');
  };

  // Generic Firestore / Local upsert & delete helpers
  const upsertItem = async (colName, setter, item) => {
    const id = item.id || `${colName.slice(0, 3)}-${Date.now()}`;
    const payload = { ...item, id };
    if (authMode === 'firebase' && db && user?.uid) {
      await setDoc(doc(db, 'businesses', user.uid, colName, id), payload, { merge: true });
    } else {
      setter((prev) => {
        const exists = prev.some((p) => p.id === id);
        return exists ? prev.map((p) => (p.id === id ? payload : p)) : [payload, ...prev];
      });
    }
    return payload;
  };

  const deleteItem = async (colName, setter, id) => {
    if (authMode === 'firebase' && db && user?.uid) {
      await deleteDoc(doc(db, 'businesses', user.uid, colName, id));
    } else {
      setter((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const updateSettings = async (nextSettings) => {
    const merged = { ...settings, ...nextSettings };
    if (authMode === 'firebase' && db && user?.uid) {
      await setDoc(doc(db, 'businesses', user.uid), merged, { merge: true });
    } else {
      setSettings(merged);
    }
    showToast(lang === 'ar' ? 'تم حفظ إعدادات المنشأة' : 'Settings saved');
  };

  const saveProduct = async (product) => {
    const saved = await upsertItem('products', setProducts, product);
    showToast(lang === 'ar' ? 'تم حفظ المنتج بنجاح' : 'Product saved');
    return saved;
  };

  const removeProduct = async (id) => {
    await deleteItem('products', setProducts, id);
    showToast(lang === 'ar' ? 'تم حذف المنتج' : 'Product deleted', 'info');
  };

  const saveContact = async (contact) => {
    const saved = await upsertItem('contacts', setContacts, contact);
    showToast(lang === 'ar' ? 'تم حفظ جهة الاتصال بنجاح' : 'Contact saved');
    return saved;
  };

  const removeContact = async (id) => {
    await deleteItem('contacts', setContacts, id);
    showToast(lang === 'ar' ? 'تم حذف جهة الاتصال' : 'Contact deleted', 'info');
  };

  const createInvoice = async (invoiceData) => {
    const invNum = `ELM-${new Date().getFullYear()}-${String(invoices.length + 1001)}`;
    const payload = {
      ...invoiceData,
      id: invoiceData.id || `inv-${Date.now()}`,
      invoiceNumber: invoiceData.invoiceNumber || invNum,
      date: invoiceData.date || new Date().toISOString().slice(0, 10),
    };
    await upsertItem('invoices', setInvoices, payload);

    // Deduct sold quantities from inventory
    for (const line of payload.items || []) {
      const prod = products.find((p) => p.id === line.productId);
      if (prod && prod.stock < 999) {
        await upsertItem('products', setProducts, {
          ...prod,
          stock: Math.max(0, Number(prod.stock) - Number(line.qty)),
        });
      }
    }

    showToast(lang === 'ar' ? `تم إصدار الفاتورة ${payload.invoiceNumber}` : `Invoice ${payload.invoiceNumber} created`);
    return payload;
  };

  const updateInvoiceStatus = async (invoice, paidAmount, status) => {
    await upsertItem('invoices', setInvoices, { ...invoice, paidAmount, status });
    showToast(lang === 'ar' ? 'تم تحديث حالة الفاتورة' : 'Invoice updated');
  };

  const createPurchase = async (purchaseData) => {
    const ref = `PUR-${new Date().getFullYear()}-${String(purchases.length + 201)}`;
    const payload = {
      ...purchaseData,
      id: `pur-${Date.now()}`,
      reference: ref,
      date: purchaseData.date || new Date().toISOString().slice(0, 10),
    };
    await upsertItem('purchases', setPurchases, payload);

    // Auto-increment stock
    const prod = products.find((p) => p.id === payload.productId);
    if (prod) {
      await upsertItem('products', setProducts, {
        ...prod,
        stock: Number(prod.stock) + Number(payload.qty),
        costPrice: Number(payload.unitCost) || prod.costPrice,
      });
    }

    showToast(lang === 'ar' ? `تم تسجيل فاتورة المشتريات وتحديث المخزون` : 'Purchase recorded & stock updated');
    return payload;
  };

  const saveExpense = async (expense) => {
    const saved = await upsertItem('expenses', setExpenses, {
      ...expense,
      date: expense.date || new Date().toISOString().slice(0, 10),
    });
    showToast(lang === 'ar' ? 'تم تسجيل المصروف بنجاح' : 'Expense recorded');
    return saved;
  };

  const removeExpense = async (id) => {
    await deleteItem('expenses', setExpenses, id);
    showToast(lang === 'ar' ? 'تم حذف المصروف' : 'Expense deleted', 'info');
  };

  const saveCheck = async (check) => {
    const saved = await upsertItem('checks', setChecks, check);
    showToast(lang === 'ar' ? 'تم حفظ الشيك بنجاح' : 'Check saved');
    return saved;
  };

  const removeCheck = async (id) => {
    await deleteItem('checks', setChecks, id);
    showToast(lang === 'ar' ? 'تم حذف الشيك' : 'Check deleted', 'info');
  };

  const loadSampleData = async () => {
    if (authMode === 'firebase' && db && user?.uid) {
      await seedFirebaseForUser(user.uid, settings);
    } else {
      setProducts(SEED_PRODUCTS);
      setContacts(SEED_CONTACTS);
      setInvoices(SEED_INVOICES);
      setPurchases(SEED_PURCHASES);
      setExpenses(SEED_EXPENSES);
      setChecks(SEED_CHECKS);
    }
    showToast(lang === 'ar' ? 'تم تحميل البيانات التجريبية بنجاح' : 'Sample data loaded');
  };

  const currencyInfo =
    CURRENCIES.find((c) => c.code === settings.currency) || CURRENCIES[0];

  const formatMoney = useCallback(
    (amount) => {
      const num = Number(amount || 0);
      return `${num.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol}`;
    },
    [lang, currencyInfo.symbol]
  );

  const t = useCallback((ar, en) => (lang === 'ar' ? ar : en), [lang]);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t,
        user,
        authMode,
        authLoading,
        isFirebaseConfigured,
        firebaseProjectId,
        toast,
        showToast,
        settings,
        products,
        contacts,
        invoices,
        purchases,
        expenses,
        checks,
        currencyInfo,
        formatMoney,
        loginWithEmail,
        registerBusiness,
        enterDemoMode,
        logout,
        updateSettings,
        saveProduct,
        removeProduct,
        saveContact,
        removeContact,
        createInvoice,
        updateInvoiceStatus,
        createPurchase,
        saveExpense,
        removeExpense,
        saveCheck,
        removeCheck,
        loadSampleData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
