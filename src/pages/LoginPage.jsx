import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  User,
  Building2,
  ChevronDown,
  Search,
  RefreshCw,
  Trash2,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { useApp } from '../context/AppContext';

export function LoginPage({ onNavigate }) {
  const {
    t,
    loginWithEmail,
    getDeviceWorkspaces,
    selectDeviceWorkspace,
    removeDeviceWorkspaceById,
    refreshWorkspaceRoster,
    lookupSubscriberWorkspace,
  } = useApp();

  const [workspacesState, setWorkspacesState] = useState(() => getDeviceWorkspaces());
  const workspaces = workspacesState.workspaces || [];
  const [selectedBizId, setSelectedBizId] = useState(() => workspacesState.activeBusinessId || '');
  const [loginMode, setLoginMode] = useState('dropdown'); // 'dropdown' | 'manual'
  const [showWorkspaceLookup, setShowWorkspaceLookup] = useState(
    () => (workspacesState.workspaces || []).length === 0
  );
  const [workspaceQuery, setWorkspaceQuery] = useState('');
  const [workspaceLookupBusy, setWorkspaceLookupBusy] = useState(false);

  const selectedWorkspace = useMemo(
    () => workspaces.find((w) => w.businessId === selectedBizId) || null,
    [workspaces, selectedBizId]
  );

  // Strict per-subscriber isolation: NEVER mix accounts from any other subscriber
  const scopedAccounts = useMemo(() => {
    if (!selectedWorkspace) return [];
    return (selectedWorkspace.accounts || []).filter(
      (acc) => acc && (acc.isOwner || acc.businessId === selectedWorkspace.businessId)
    );
  }, [selectedWorkspace]);

  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [accountFilterText, setAccountFilterText] = useState('');
  const dropdownRef = useRef(null);

  const [manualEmail, setManualEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Keep selectedAccountId strictly synced within currently selected subscriber's accounts
  useEffect(() => {
    if (scopedAccounts.length === 0) {
      setSelectedAccountId('');
      return;
    }
    const stillValid = scopedAccounts.some((a) => (a.uid || a.id) === selectedAccountId);
    if (!stillValid) {
      setSelectedAccountId(scopedAccounts[0].uid || scopedAccounts[0].id);
    }
  }, [scopedAccounts, selectedAccountId]);

  const selectedAccount = useMemo(
    () => scopedAccounts.find((a) => (a.uid || a.id) === selectedAccountId) || scopedAccounts[0] || null,
    [scopedAccounts, selectedAccountId]
  );

  const filteredDropdownAccounts = useMemo(() => {
    const q = accountFilterText.trim().toLowerCase();
    if (!q) return scopedAccounts;
    return scopedAccounts.filter(
      (acc) =>
        (acc.displayName || '').toLowerCase().includes(q) ||
        (acc.username || '').toLowerCase().includes(q) ||
        (acc.email || '').toLowerCase().includes(q) ||
        (acc.roleName || '').toLowerCase().includes(q) ||
        (acc.branch || '').toLowerCase().includes(q)
    );
  }, [scopedAccounts, accountFilterText]);

  // Refresh active subscriber roster live from Firestore so updated/suspended staff reflect cleanly
  useEffect(() => {
    if (!selectedBizId) return;
    let active = true;
    refreshWorkspaceRoster(selectedBizId)
      .then((updated) => {
        if (active && updated) {
          setWorkspacesState(getDeviceWorkspaces());
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedBizId, refreshWorkspaceRoster, getDeviceWorkspaces]);

  // Close username dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!accountDropdownOpen) return undefined;
    const onPointerDown = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setAccountDropdownOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setAccountDropdownOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountDropdownOpen]);

  const handleWorkspaceSwitch = (nextBizId) => {
    setError('');
    setAccountDropdownOpen(false);
    setAccountFilterText('');
    const nextState = selectDeviceWorkspace(nextBizId);
    setWorkspacesState(nextState);
    setSelectedBizId(nextBizId);
  };

  const handleRemoveWorkspace = (bizId) => {
    const nextState = removeDeviceWorkspaceById(bizId);
    setWorkspacesState(nextState);
    setSelectedBizId(nextState.activeBusinessId || '');
    setAccountDropdownOpen(false);
    if ((nextState.workspaces || []).length === 0) {
      setShowWorkspaceLookup(true);
    }
  };

  const handleLookupWorkspace = async (e) => {
    e?.preventDefault?.();
    if (!workspaceQuery.trim()) return;
    setError('');
    setWorkspaceLookupBusy(true);
    try {
      const ws = await lookupSubscriberWorkspace(workspaceQuery.trim());
      const nextState = getDeviceWorkspaces();
      setWorkspacesState(nextState);
      if (ws?.businessId) {
        setSelectedBizId(ws.businessId);
      }
      setWorkspaceQuery('');
      setShowWorkspaceLookup(false);
      setLoginMode('dropdown');
    } catch (err) {
      setError(err?.message || t('لم يتم العثور على منشأة مطابقة.', 'Subscriber workspace not found.'));
    } finally {
      setWorkspaceLookupBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (loginMode === 'dropdown') {
      if (!selectedWorkspace || !selectedAccount) {
        setError(
          t(
            'يرجى تحديد المنشأة واختيار اسم المستخدم من القائمة المنسدلة أو التبديل للدخول اليدوي.',
            'Please select a business and username from the dropdown, or switch to manual login.'
          )
        );
        return;
      }
      setLoading(true);
      try {
        await loginWithEmail(
          selectedAccount.username || selectedAccount.email || selectedAccount.authEmail,
          password,
          {
            businessId: selectedWorkspace.businessId,
            authEmail: selectedAccount.authEmail || selectedAccount.email,
            isOwner: selectedAccount.isOwner,
          }
        );
        onNavigate('dashboard');
      } catch (err) {
        setError(
          err?.message?.includes('invalid-credential') || err?.message?.includes('wrong-password')
            ? t('بيانات الدخول غير صحيحة، يرجى التحقق والمحاولة مرة أخرى.', 'Invalid credentials. Please try again.')
            : err?.message || t('حدث خطأ أثناء تسجيل الدخول', 'Login failed')
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      await loginWithEmail(manualEmail.trim(), password);
      onNavigate('dashboard');
    } catch (err) {
      setError(
        err?.message?.includes('invalid-credential') || err?.message?.includes('wrong-password')
          ? t('بيانات الدخول غير صحيحة، يرجى التحقق والمحاولة مرة أخرى.', 'Invalid credentials. Please try again.')
          : err?.message || t('حدث خطأ أثناء تسجيل الدخول', 'Login failed')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="login" onNavigate={onNavigate}>
      <div className="text-center mb-5">
        <h1 className="text-2xl font-black text-slate-900">
          {t('أهلاً بك دوماً في ELMGHRABI', 'Welcome Back to ELMGHRABI')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1.5 font-semibold">
          {t('سجل الدخول إلى حساب منشأتك السحابي بأمان', 'Sign in securely to your cloud business account')}
        </p>
      </div>

      {/* Mode Switcher: Per-Subscriber Dropdown vs Direct Manual Entry */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80 mb-4 text-xs font-extrabold">
        <button
          type="button"
          onClick={() => {
            setError('');
            setLoginMode('dropdown');
          }}
          className={`py-2 px-2.5 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
            loginMode === 'dropdown'
              ? 'bg-white text-emerald-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          {t('قائمة حسابات المشترك', 'Subscriber Accounts')}
        </button>
        <button
          type="button"
          onClick={() => {
            setError('');
            setAccountDropdownOpen(false);
            setLoginMode('manual');
          }}
          className={`py-2 px-2.5 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
            loginMode === 'manual'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          {t('إدخال يدوي مباشر', 'Manual Login')}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Workspace Isolation Bar & Lookup (Dropdown Mode) */}
      {loginMode === 'dropdown' && (
        <div className="mb-4 space-y-2.5">
          {selectedWorkspace && (
            <div className="p-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/50 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-black text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('بيانات معزولة — حسابات هذه المنشأة فقط', 'Isolated — This Business Only')}</span>
                  </div>
                  <div className="font-black text-sm text-slate-900 truncate mt-0.5">
                    {selectedWorkspace.businessName}
                  </div>
                  <div className="text-[11px] text-slate-500 font-bold flex flex-wrap items-center gap-2 mt-0.5">
                    <span className="px-1.5 py-0.5 rounded bg-white border border-emerald-200 font-mono text-[10px] text-emerald-800" dir="ltr">
                      {selectedWorkspace.workspaceCode}
                    </span>
                    <span>
                      {scopedAccounts.length} {t('حساب متاح', 'accounts')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowWorkspaceLookup((v) => !v)}
                    className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {t('منشأة أخرى', 'Switch / Add')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveWorkspace(selectedWorkspace.businessId)}
                    className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title={t('إزالة هذه المنشأة من هذا الجهاز', 'Remove from this device')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {workspaces.length > 1 && (
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-600 mb-1">
                    {t('تبديل المشترك المحفوظ على الجهاز:', 'Switch Saved Subscriber:')}
                  </label>
                  <select
                    value={selectedBizId}
                    onChange={(e) => handleWorkspaceSwitch(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border border-emerald-200 bg-white text-xs font-extrabold text-slate-800 outline-none focus:border-emerald-500"
                  >
                    {workspaces.map((ws) => (
                      <option key={ws.businessId} value={ws.businessId}>
                        {ws.businessName} ({ws.workspaceCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {(showWorkspaceLookup || !selectedWorkspace) && (
            <form
              onSubmit={handleLookupWorkspace}
              className="p-3 rounded-2xl border border-blue-200/80 bg-blue-50/40 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-black text-slate-800">
                  {selectedWorkspace
                    ? t('جلب حسابات مشترك آخر (بدون خلط البيانات)', 'Load Another Subscriber Roster')
                    : t('حدد منشأتك لعرض حساباتها فقط في القائمة المنسدلة', 'Find Your Business to Load Its Accounts')}
                </label>
                {selectedWorkspace && (
                  <button
                    type="button"
                    onClick={() => setShowWorkspaceLookup(false)}
                    className="text-[10px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {t('إغلاق', 'Close')}
                  </button>
                )}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={workspaceQuery}
                  onChange={(e) => setWorkspaceQuery(e.target.value)}
                  placeholder={t('بريد المنشأة أو الموبايل المسجل أو كود ELM-...', 'Business email, phone, or ELM-... code')}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={workspaceLookupBusy}
                  className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${workspaceLookupBusy ? 'animate-spin' : ''}`} />
                  {t('عرض', 'Load')}
                </button>
              </div>
              <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                {t(
                  'تظهر هنا فقط حسابات المنشأة التي تدخل بياناتها أو المسجلة على جهازك لضمان الخصوصية الكاملة ومنع اختلاط البيانات.',
                  'Only accounts belonging to your selected business are displayed to guarantee strict tenant isolation.'
                )}
              </p>
            </form>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {loginMode === 'dropdown' ? (
          <div ref={dropdownRef} className="relative">
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              {t('اسم المستخدم (منسدل — خاص بهذه المنشأة فقط)', 'Username (Dropdown — This Business Only)')}
            </label>
            <button
              type="button"
              disabled={!selectedWorkspace || scopedAccounts.length === 0}
              onClick={() => setAccountDropdownOpen((v) => !v)}
              className={`w-full ps-10 pe-9 py-2.5 rounded-xl border text-start transition relative flex items-center justify-between gap-2 ${
                !selectedWorkspace || scopedAccounts.length === 0
                  ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : accountDropdownOpen
                  ? 'border-emerald-500 bg-white ring-2 ring-emerald-100 cursor-pointer'
                  : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300 cursor-pointer'
              }`}
            >
              <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <div className="min-w-0 flex-1">
                {selectedAccount ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-black text-slate-900 truncate">
                      {selectedAccount.displayName || selectedAccount.username}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                        selectedAccount.isOwner
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {selectedAccount.roleName}
                    </span>
                    {selectedAccount.branch && (
                      <span className="text-[10px] text-slate-500 font-bold truncate">
                        • {selectedAccount.branch}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-slate-400">
                    {t('حدد منشأتك أعلاه أولاً لعرض قائمة الحسابات...', 'Select or load your business above first...')}
                  </span>
                )}
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 end-3 transition-transform ${
                  accountDropdownOpen ? 'rotate-180 text-emerald-600' : ''
                }`}
              />
            </button>

            {accountDropdownOpen && selectedWorkspace && (
              <div className="absolute z-40 mt-1.5 w-full rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                {scopedAccounts.length > 4 && (
                  <div className="p-2 border-b border-slate-100 bg-slate-50">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
                      <input
                        type="text"
                        autoFocus
                        value={accountFilterText}
                        onChange={(e) => setAccountFilterText(e.target.value)}
                        placeholder={t('ابحث داخل حسابات هذه المنشأة...', 'Search accounts in this business...')}
                        className="w-full ps-8 pe-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                )}

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {filteredDropdownAccounts.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400 font-bold">
                      {t('لا توجد نتائج مطابقة في هذه المنشأة.', 'No matching accounts in this business.')}
                    </div>
                  ) : (
                    filteredDropdownAccounts.map((acc) => {
                      const accId = acc.uid || acc.id;
                      const isChosen = (selectedAccount?.uid || selectedAccount?.id) === accId;
                      return (
                        <button
                          key={accId}
                          type="button"
                          onClick={() => {
                            setSelectedAccountId(accId);
                            setAccountDropdownOpen(false);
                          }}
                          className={`w-full px-3.5 py-2.5 text-start flex items-center justify-between gap-2 transition cursor-pointer ${
                            isChosen ? 'bg-emerald-50/90' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-black text-xs text-slate-900 truncate">
                                {acc.displayName || acc.username}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                  acc.isOwner
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {acc.roleName}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono truncate mt-0.5" dir="ltr">
                              {acc.username || acc.email}
                              {acc.branch ? ` • ${acc.branch}` : ''}
                            </div>
                          </div>
                          {isChosen && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black shrink-0">
                              {t('مختار', 'Selected')}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="p-2 bg-slate-50 border-t border-slate-100 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountDropdownOpen(false);
                      setLoginMode('manual');
                    }}
                    className="text-[11px] font-extrabold text-blue-600 hover:underline cursor-pointer"
                  >
                    {t('الدخول ببريد أو اسم مستخدم يدوياً؟', 'Enter email or username manually?')}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              {t('اسم المستخدم (عربي أو إنجليزي) / البريد الإلكتروني', 'Username (AR / EN) / Email')}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="text"
                required
                value={manualEmail}
                onChange={(e) => setManualEmail(e.target.value)}
                placeholder={t('أدخل اسم المستخدم (عربي أو إنجليزي) أو الإيميل', 'Enter username (AR/EN) or email')}
                className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-semibold transition"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
            {t('كلمة السر', 'Password')}
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full ps-10 pe-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none text-sm transition"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute top-1/2 -translate-y-1/2 end-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-slate-600 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded border-slate-300 accent-emerald-600"
            />
            <span>{t('تذكرني', 'Remember me')}</span>
          </label>

          <button
            type="button"
            onClick={() => onNavigate('forgot')}
            className="text-blue-600 hover:text-blue-700 font-extrabold hover:underline cursor-pointer"
          >
            {t('نسيت كلمة السر؟', 'Forgot Password?')}
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl gradient-brand gradient-brand-hover text-white font-extrabold text-sm shadow-lg shadow-emerald-500/20 transition disabled:opacity-60 cursor-pointer"
        >
          {loading ? t('جاري تسجيل الدخول...', 'Signing in...') : t('تسجيل الدخول', 'Sign In')}
        </button>
      </form>

      <div className="mt-5 pt-4 border-t border-slate-100 text-center text-xs sm:text-sm text-slate-600 font-semibold">
        {t('ليس لديك حساب بعد؟', "Don't have an account?")}{' '}
        <button
          type="button"
          onClick={() => onNavigate('register')}
          className="text-blue-600 font-black hover:underline cursor-pointer"
        >
          {t('سجل مجاناً الآن', 'Register Free')}
        </button>
      </div>
    </AuthShell>
  );
}
