import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { Eye, EyeOff, Moon, Sun, X } from 'lucide-react';
import {
  auth,
  db,
  getUpgradeConsoleUrl,
  googleProvider,
  handleFirestoreError,
  isQuotaError,
  OperationType,
  signInWithPopup,
  signOut,
  type User,
} from '../../firebase';
import {
  CMS_LIMITS,
  COLLECTIONS,
  isValidFirestoreId,
  sanitizeMediaUrl,
  SITE_CONFIG_DOC_ID,
  slugifyId,
  SUPER_ADMIN_EMAIL,
  type AdminUserRecord,
  type AnnouncementRecord,
  type CustomModuleRecord,
  type CustomQuestionRecord,
  type SiteConfigRecord,
  type StudyNoteRecord,
} from '../../types/cms';
import type { QuizQuestionRaw, TrainingModule } from '../../types/training';
import { AdminModulesTab } from './AdminModulesTab';
import { AdminNotesTab, AdminScoresTab } from './AdminNotesAndScoresTab';
import { AdminQuestionsTab } from './AdminQuestionsTab';
import { AnimatedImagePicker } from './AnimatedImagePicker';

type AdminTab =
  | 'overview'
  | 'announcements'
  | 'modules'
  | 'questions'
  | 'notes'
  | 'scores'
  | 'settings';

interface AdminConsoleViewProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  roleChecking: boolean;
  siteConfig: SiteConfigRecord | null;
  announcements: AnnouncementRecord[];
  customModules: CustomModuleRecord[];
  customQuestions: CustomQuestionRecord[];
  studyNotes: StudyNoteRecord[];
  builtInModules: TrainingModule[];
  builtInBanks: Record<string, QuizQuestionRaw[]>;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onBackToHub?: () => void;
}

const DEFAULT_HUB_TITLE = 'FTTH & ISP Intern Training Hub';
const DEFAULT_HUB_SUBTITLE = '';
const DEFAULT_FOOTER_NOTICE =
  'FTTH & ISP L1/L2 Intern Training Hub · Internal Onboarding Edition';

const NOTICE_TONE_STYLES: Record<'info' | 'important' | 'warning', string> = {
  info: 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]',
  important:
    'border-emerald-300 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-100',
  warning:
    'border-amber-300 bg-amber-50/75 text-amber-950 dark:border-amber-800 dark:bg-amber-950/35 dark:text-amber-100',
};

const TABS: { id: AdminTab; label: string }[] = [
  { id: 'overview', label: 'Dashboard' },
  { id: 'announcements', label: 'Notices' },
  { id: 'modules', label: 'Lessons' },
  { id: 'questions', label: 'Quizzes' },
  { id: 'notes', label: 'Notes' },
  { id: 'scores', label: 'Scores' },
  { id: 'settings', label: 'Settings' },
];

export function AdminConsoleView({
  user,
  authReady,
  isAdmin,
  isSuperAdmin,
  roleChecking,
  siteConfig,
  announcements,
  customModules,
  customQuestions,
  studyNotes,
  builtInModules,
  builtInBanks,
  theme = 'light',
  onToggleTheme,
  onBackToHub,
}: AdminConsoleViewProps) {
  // Server-verified session token held ONLY in React memory (never localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<string>('');
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Login / first-run setup form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Admin panel state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [googleBusy, setGoogleBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err' | 'quota'; text: string } | null>(
    null
  );

  // Notices state
  const [annForm, setAnnForm] = useState<{
    id: string | null;
    title: string;
    message: string;
    tone: 'info' | 'important' | 'warning';
    active: boolean;
    pinned: boolean;
    imageUrl: string;
  } | null>(null);
  const [annSaving, setAnnSaving] = useState(false);
  const [confirmDelAnn, setConfirmDelAnn] = useState<string | null>(null);

  // Site copy state
  const [hubTitle, setHubTitle] = useState(DEFAULT_HUB_TITLE);
  const [hubSubtitle, setHubSubtitle] = useState(DEFAULT_HUB_SUBTITLE);
  const [footerNotice, setFooterNotice] = useState(DEFAULT_FOOTER_NOTICE);
  const [savingSettings, setSavingSettings] = useState(false);

  // Admin UID list (owner only)
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [confirmDelAdmin, setConfirmDelAdmin] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean; claimed?: boolean } | null) => {
        if (cancelled) return;
        if (data && !data.configured && !data.claimed) {
          setNeedsSetup(true);
        } else {
          setNeedsSetup(false);
        }
      })
      .catch(() => {
        // Leave login form available even if status check fails momentarily
      })
      .finally(() => {
        if (!cancelled) setStatusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setHubTitle(siteConfig?.hubTitle || DEFAULT_HUB_TITLE);
    setHubSubtitle(siteConfig?.hubSubtitle || DEFAULT_HUB_SUBTITLE);
    setFooterNotice(siteConfig?.footerNotice || DEFAULT_FOOTER_NOTICE);
  }, [siteConfig]);

  useEffect(() => {
    if (!sessionToken || !isSuperAdmin) {
      setAdminUsers([]);
      return;
    }
    const q = query(collection(db, COLLECTIONS.admins), where('uid', '>=', ''), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: AdminUserRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (typeof d.uid !== 'string') return;
          list.push({
            uid: d.uid,
            label: typeof d.label === 'string' ? d.label : 'Admin',
            grantedBy: typeof d.grantedBy === 'string' ? d.grantedBy : '',
            createdAt: (d.createdAt as Timestamp | null) ?? null,
            updatedAt: (d.updatedAt as Timestamp | null) ?? null,
          });
        });
        setAdminUsers(list);
      },
      () => {
        // Ignore transient role changes
      }
    );
    return unsub;
  }, [sessionToken, isSuperAdmin]);

  const notify = useCallback((tone: 'ok' | 'err' | 'quota', text: string) => {
    setFeedback({ tone, text });
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const trimmedUser = username.trim();

    if (!trimmedUser || !password) {
      setLoginError('Enter both username and password.');
      return;
    }

    if (needsSetup) {
      if (password.length < 6) {
        setLoginError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setLoginError('Passwords do not match.');
        return;
      }
    }

    setLoginBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        username?: string;
        error?: string;
        needsSetup?: boolean;
      };

      if (!res.ok || !data.token) {
        if (data.needsSetup) setNeedsSetup(true);
        setLoginError(data.error || 'Invalid username or password.');
        return;
      }

      setNeedsSetup(false);
      setSessionToken(data.token);
      setSessionUser(data.username || trimmedUser);
      setPassword('');
      setConfirmPassword('');
    } catch {
      setLoginError('Unable to reach the login server. Please try again.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleAdminLogout = async () => {
    const token = sessionToken;
    setSessionToken(null);
    setSessionUser('');
    setFeedback(null);
    setUsername('');
    setPassword('');
    if (token) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  };

  const handleConnectGoogle = async () => {
    setGoogleBusy(true);
    setFeedback(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/unauthorized-domain') {
        notify(
          'err',
          'This domain is not authorized for Google Sign-In yet. Add your Vercel domain in Firebase Console → Authentication → Settings → Authorized domains.'
        );
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        notify('err', 'Google sign-in did not complete. Allow popups and try again.');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    setFeedback(null);
    await signOut(auth);
  };

  const requireWriteAccess = (): boolean => {
    if (!user || !isAdmin) {
      notify('err', 'Connect your authorized Google admin account first to save changes.');
      return false;
    }
    return true;
  };

  const persistSiteConfig = async (overrides: Partial<SiteConfigRecord>, successMsg: string) => {
    if (!requireWriteAccess() || !user) return;
    const payload = {
      isPublic: true as const,
      hubTitle:
        (overrides.hubTitle ?? hubTitle).trim().slice(0, CMS_LIMITS.hubTitle) || DEFAULT_HUB_TITLE,
      hubSubtitle: (overrides.hubSubtitle ?? hubSubtitle).trim().slice(0, CMS_LIMITS.hubSubtitle),
      footerNotice: (overrides.footerNotice ?? footerNotice)
        .trim()
        .slice(0, CMS_LIMITS.footerNotice),
      hiddenModuleIds: (overrides.hiddenModuleIds ?? siteConfig?.hiddenModuleIds ?? []).slice(
        0,
        CMS_LIMITS.hiddenModuleIds
      ),
      hiddenQuestionIds: (overrides.hiddenQuestionIds ?? siteConfig?.hiddenQuestionIds ?? []).slice(
        0,
        CMS_LIMITS.hiddenQuestionIds
      ),
      updatedBy: user.uid,
      createdAt: siteConfig?.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, COLLECTIONS.siteConfig, SITE_CONFIG_DOC_ID), payload);
      notify('ok', successMsg);
    } catch (error) {
      if (isQuotaError(error)) {
        notify('quota', 'Daily free-tier write quota reached.');
      } else {
        try {
          handleFirestoreError(
            error,
            OperationType.WRITE,
            `${COLLECTIONS.siteConfig}/${SITE_CONFIG_DOC_ID}`
          );
        } catch {
          notify('err', 'Could not save site settings. Verify database admin access.');
        }
      }
    }
  };

  const handleToggleBuiltInModule = async (moduleId: string) => {
    const current = siteConfig?.hiddenModuleIds ?? [];
    const next = current.includes(moduleId)
      ? current.filter((id) => id !== moduleId)
      : [...current, moduleId];
    await persistSiteConfig(
      { hiddenModuleIds: next },
      current.includes(moduleId) ? 'Lesson restored.' : 'Lesson hidden from learners.'
    );
  };

  const handleToggleBuiltInQuestion = async (questionId: string) => {
    const current = siteConfig?.hiddenQuestionIds ?? [];
    const next = current.includes(questionId)
      ? current.filter((id) => id !== questionId)
      : [...current, questionId];
    await persistSiteConfig(
      { hiddenQuestionIds: next },
      current.includes(questionId) ? 'Question restored.' : 'Question hidden from quiz draws.'
    );
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireWriteAccess() || !user || !annForm) return;
    const title = annForm.title.trim().slice(0, CMS_LIMITS.announcementTitle);
    const message = annForm.message.trim().slice(0, CMS_LIMITS.announcementMessage);
    if (!title || !message) {
      notify('err', 'Headline and message are required.');
      return;
    }
    const safeImg = sanitizeMediaUrl(annForm.imageUrl);
    if (annForm.imageUrl.trim() && !safeImg) {
      notify('err', 'Banner image must be an https:// URL or a built-in training image path.');
      return;
    }

    const docId = annForm.id ?? slugifyId('ann', title);
    const existing = annForm.id ? announcements.find((a) => a.id === annForm.id) : null;
    setAnnSaving(true);
    try {
      await setDoc(doc(db, COLLECTIONS.announcements, docId), {
        isPublic: true,
        title,
        message,
        tone: annForm.tone,
        active: annForm.active,
        pinned: annForm.pinned,
        imageUrl: safeImg,
        updatedBy: user.uid,
        createdAt: existing?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAnnForm(null);
      notify('ok', existing ? 'Notice updated.' : 'Notice published.');
    } catch (error) {
      if (isQuotaError(error)) {
        notify('quota', 'Daily free-tier write quota reached.');
      } else {
        try {
          handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.announcements}/${docId}`);
        } catch {
          notify('err', 'Could not save notice.');
        }
      }
    } finally {
      setAnnSaving(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!requireWriteAccess()) return;
    try {
      await deleteDoc(doc(db, COLLECTIONS.announcements, id));
      setConfirmDelAnn(null);
      notify('ok', 'Notice deleted.');
    } catch (error) {
      if (isQuotaError(error)) {
        notify('quota', 'Daily write quota reached.');
      } else {
        notify('err', 'Could not delete notice.');
      }
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isSuperAdmin) return;
    const uid = newAdminUid.trim();
    const label = newAdminLabel.trim().slice(0, CMS_LIMITS.adminLabel);
    if (!isValidFirestoreId(uid)) {
      notify('err', 'Enter a valid Firebase Auth UID.');
      return;
    }
    if (!label) {
      notify('err', 'Enter a name or role.');
      return;
    }
    setSavingAdmin(true);
    try {
      await setDoc(doc(db, COLLECTIONS.admins, uid), {
        uid,
        label,
        grantedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewAdminUid('');
      setNewAdminLabel('');
      notify('ok', `Added "${label}" as admin.`);
    } catch (error) {
      if (isQuotaError(error)) {
        notify('quota', 'Daily write quota reached.');
      } else {
        try {
          handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.admins}/${uid}`);
        } catch {
          notify('err', 'Could not add admin.');
        }
      }
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    if (!isSuperAdmin) return;
    try {
      await deleteDoc(doc(db, COLLECTIONS.admins, uid));
      setConfirmDelAdmin(null);
      notify('ok', 'Removed admin access.');
    } catch {
      notify('err', 'Could not remove admin.');
    }
  };

  // --- LOGIN PAGE (no credentials shown anywhere) ---
  if (!sessionToken) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
        <div className="w-full max-w-4xl mx-auto px-5 py-5 flex items-center justify-between text-xs">
          {onBackToHub ? (
            <button
              type="button"
              onClick={onBackToHub}
              className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              &larr; Back to site
            </button>
          ) : (
            <span />
          )}
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          )}
        </div>

        <div className="flex-1 flex items-center justify-center px-5 pb-16">
          <div className="w-full max-w-sm admin-tab-enter">
            {statusLoading ? (
              <p className="text-sm text-[var(--ink-muted)] text-center">Loading...</p>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-5" autoComplete="off">
                <div className="space-y-1">
                  <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
                    {needsSetup ? 'Set up admin login' : 'Admin sign in'}
                  </h1>
                  <p className="text-sm text-[var(--ink-muted)]">
                    {needsSetup
                      ? 'Create the username and password for this admin panel.'
                      : 'Sign in to manage lessons, quizzes, notices, and scores.'}
                  </p>
                </div>

                <div className="space-y-3.5 pt-1">
                  <div>
                    <label
                      htmlFor="admin-username"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Username
                    </label>
                    <input
                      id="admin-username"
                      name="username"
                      type="text"
                      required
                      autoFocus
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="admin-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={needsSetup ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 pr-9 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {needsSetup && (
                    <div>
                      <label
                        htmlFor="admin-password-confirm"
                        className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                      >
                        Confirm password
                      </label>
                      <input
                        id="admin-password-confirm"
                        name="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                  )}
                </div>

                {loginError && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loginBusy}
                  className="btn-tactile w-full py-2.5 rounded-md bg-[var(--accent-primary)] text-white text-sm font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {loginBusy
                    ? 'Please wait...'
                    : needsSetup
                    ? 'Save & enter admin'
                    : 'Sign in'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- AUTHENTICATED ADMIN PANEL (clean, plain, human-coded layout) ---
  const totalBuiltInQuestions = Object.values(builtInBanks).reduce((s, l) => s + l.length, 0);
  const activeNoticesCount = announcements.filter((a) => a.active).length;
  const visibleModulesCount =
    builtInModules.length -
    (siteConfig?.hiddenModuleIds.length ?? 0) +
    customModules.filter((m) => m.published).length;
  const activeQuestionsCount =
    totalBuiltInQuestions -
    (siteConfig?.hiddenQuestionIds.length ?? 0) +
    customQuestions.length;

  const previewImg = annForm ? sanitizeMediaUrl(annForm.imageUrl) : '';
  const dbReady = authReady && !roleChecking && Boolean(user) && isAdmin;

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      {/* Slim plain top bar */}
      <header className="border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="font-semibold text-[var(--ink)] truncate">FTTH Hub</span>
            <span className="text-[var(--ink-muted)]">/</span>
            <span className="text-[var(--ink-secondary)]">Admin</span>
          </div>

          <div className="flex items-center gap-4 text-xs shrink-0">
            <span className="hidden sm:inline font-mono text-[var(--ink-muted)]">
              {sessionUser}
            </span>
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle color theme"
                className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>
            )}
            {onBackToHub && (
              <button
                type="button"
                onClick={onBackToHub}
                className="text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
              >
                View site
              </button>
            )}
            <button
              type="button"
              onClick={handleAdminLogout}
              className="btn-tactile px-2.5 py-1 rounded border border-[var(--line)] text-[var(--ink)] hover:border-[var(--accent-primary)] cursor-pointer whitespace-nowrap"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-6 space-y-6">
        {/* Database write connection notice when Google admin isn't linked yet */}
        {authReady && !roleChecking && !dbReady && (
          <div className="rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50/75 dark:bg-amber-950/35 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-100">
            <span>
              {!user
                ? 'Read-only preview. Connect your Google admin account to save changes to the live database.'
                : `Signed into Google as ${user.email}, which does not have database write access.`}
            </span>
            <div className="flex items-center gap-2">
              {user && (
                <button
                  type="button"
                  onClick={handleDisconnectGoogle}
                  className="underline cursor-pointer"
                >
                  Switch account
                </button>
              )}
              {!user && (
                <button
                  type="button"
                  disabled={googleBusy}
                  onClick={handleConnectGoogle}
                  className="btn-tactile px-3 py-1 rounded bg-amber-900 text-white dark:bg-amber-200 dark:text-slate-950 font-medium cursor-pointer"
                >
                  {googleBusy ? 'Connecting...' : 'Connect Google'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Plain text-only horizontal tabs */}
        <nav
          aria-label="Admin sections"
          className="flex items-center gap-6 border-b border-[var(--line)] overflow-x-auto"
        >
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setFeedback(null);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative pb-2.5 text-sm cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'tab-underline font-semibold text-[var(--ink)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Feedback line */}
        {feedback && (
          <div
            className={`toast-slide rounded-md border px-3.5 py-2 text-xs sm:text-sm flex items-start justify-between gap-3 ${
              feedback.tone === 'ok'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
            }`}
          >
            <div className="space-y-0.5">
              <p>{feedback.text}</p>
              {feedback.tone === 'quota' && (
                <a
                  href={getUpgradeConsoleUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-xs"
                >
                  Open Firebase quota page
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* DASHBOARD TAB */}
        {tab === 'overview' && (
          <div key="overview" className="admin-tab-enter space-y-6">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-sm text-[var(--ink-secondary)] pb-4 border-b border-[var(--line)]">
              <span>
                <strong className="font-semibold text-[var(--ink)] tabular-nums">
                  {visibleModulesCount}
                </strong>{' '}
                lessons
              </span>
              <span>
                <strong className="font-semibold text-[var(--ink)] tabular-nums">
                  {activeQuestionsCount}
                </strong>{' '}
                questions
              </span>
              <span>
                <strong className="font-semibold text-[var(--ink)] tabular-nums">
                  {activeNoticesCount}
                </strong>{' '}
                live notices
              </span>
              <span>
                <strong className="font-semibold text-[var(--ink)] tabular-nums">
                  {studyNotes.length}
                </strong>{' '}
                study notes
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-muted)] font-medium">
                    <th className="py-2 pr-4 font-medium">Section</th>
                    <th className="py-2 px-4 font-medium hidden sm:table-cell">What you can edit</th>
                    <th className="py-2 px-4 text-right font-medium">Items</th>
                    <th className="py-2 pl-4 text-right font-medium" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr className="stagger-row hover:bg-[var(--surface)]/60">
                    <td className="py-3 pr-4 font-medium text-[var(--ink)]">Notices</td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-muted)] hidden sm:table-cell">
                      Announcements and optional animated banners shown on the home page.
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                      {announcements.length}
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setTab('announcements')}
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                  <tr className="stagger-row hover:bg-[var(--surface)]/60">
                    <td className="py-3 pr-4 font-medium text-[var(--ink)]">Lessons</td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-muted)] hidden sm:table-cell">
                      Add custom lessons with figures, or hide/restore built-in modules.
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                      {visibleModulesCount}
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setTab('modules')}
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                  <tr className="stagger-row hover:bg-[var(--surface)]/60">
                    <td className="py-3 pr-4 font-medium text-[var(--ink)]">Quizzes</td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-muted)] hidden sm:table-cell">
                      Create custom MCQs or pause questions from the built-in bank.
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                      {activeQuestionsCount}
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setTab('questions')}
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                  <tr className="stagger-row hover:bg-[var(--surface)]/60">
                    <td className="py-3 pr-4 font-medium text-[var(--ink)]">Notes</td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-muted)] hidden sm:table-cell">
                      Plain-English study cards for the side drawer.
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                      {studyNotes.length}
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setTab('notes')}
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                  <tr className="stagger-row hover:bg-[var(--surface)]/60">
                    <td className="py-3 pr-4 font-medium text-[var(--ink)]">Scores</td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-muted)] hidden sm:table-cell">
                      Fix names, adjust scores, or remove leaderboard entries.
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[var(--ink-muted)]">
                      &mdash;
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setTab('scores')}
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                  <tr className="stagger-row hover:bg-[var(--surface)]/60">
                    <td className="py-3 pr-4 font-medium text-[var(--ink)]">Settings</td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-muted)] hidden sm:table-cell">
                      Edit site headline, footer text, and database admin accounts.
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[var(--ink-muted)]">
                      &mdash;
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setTab('settings')}
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* NOTICES TAB */}
        {tab === 'announcements' && (
          <div key="announcements" className="admin-tab-enter space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[var(--ink)]">Hub notices</h2>
              {!annForm && (
                <button
                  type="button"
                  onClick={() =>
                    setAnnForm({
                      id: null,
                      title: '',
                      message: '',
                      tone: 'info',
                      active: true,
                      pinned: false,
                      imageUrl: '',
                    })
                  }
                  className="btn-tactile px-3.5 py-1.5 rounded-md bg-[var(--accent-primary)] text-white text-xs font-medium hover:opacity-90 cursor-pointer"
                >
                  New notice
                </button>
              )}
            </div>

            {annForm && (
              <form
                onSubmit={handleSaveAnnouncement}
                className="admin-tab-enter border-y border-[var(--line)] py-5 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-[var(--ink-secondary)] mb-1">
                      Headline
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={CMS_LIMITS.announcementTitle}
                      value={annForm.title}
                      onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--ink-secondary)] mb-1">Style</label>
                    <select
                      value={annForm.tone}
                      onChange={(e) =>
                        setAnnForm({
                          ...annForm,
                          tone: e.target.value as 'info' | 'important' | 'warning',
                        })
                      }
                      className="w-full px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                    >
                      <option value="info">Info</option>
                      <option value="important">Important</option>
                      <option value="warning">Warning</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[var(--ink-secondary)] mb-1">Message</label>
                  <textarea
                    rows={3}
                    required
                    maxLength={CMS_LIMITS.announcementMessage}
                    value={annForm.message}
                    onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                <AnimatedImagePicker
                  value={annForm.imageUrl}
                  onChange={(nextUrl) => setAnnForm({ ...annForm, imageUrl: nextUrl })}
                  allowEmpty
                  label="Banner image (optional)"
                />

                {(annForm.title.trim() || annForm.message.trim() || previewImg) && (
                  <div className="space-y-1">
                    <p className="text-[11px] text-[var(--ink-muted)]">Preview</p>
                    <div
                      className={`rounded-md border overflow-hidden ${NOTICE_TONE_STYLES[annForm.tone]}`}
                    >
                      {previewImg && (
                        <div className="img-frame max-h-36 overflow-hidden bg-[var(--surface-muted)]">
                          <img
                            src={previewImg}
                            alt="Notice preview"
                            referrerPolicy="no-referrer"
                            className="w-full h-36 object-cover banner-img-animate"
                          />
                        </div>
                      )}
                      <div className="p-3 space-y-0.5">
                        <p className="text-sm font-semibold">{annForm.title || 'Headline'}</p>
                        <p className="text-xs opacity-85">{annForm.message}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-5 text-xs text-[var(--ink)]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={annForm.active}
                        onChange={(e) => setAnnForm({ ...annForm, active: e.target.checked })}
                      />
                      Active
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={annForm.pinned}
                        onChange={(e) => setAnnForm({ ...annForm, pinned: e.target.checked })}
                      />
                      Pinned
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAnnForm(null)}
                      className="btn-tactile px-3.5 py-1.5 rounded-md border border-[var(--line)] text-xs text-[var(--ink)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={annSaving}
                      className="btn-tactile px-4 py-1.5 rounded-md bg-[var(--accent-primary)] text-white text-xs font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
                    >
                      {annSaving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {announcements.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--ink-muted)] border-y border-[var(--line)]">
                No notices posted yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {announcements.map((a) => {
                  const thumb = sanitizeMediaUrl(a.imageUrl);
                  return (
                    <div
                      key={a.id}
                      className="stagger-row py-3.5 flex flex-wrap items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {thumb && (
                          <div className="img-frame w-20 h-14 rounded overflow-hidden border border-[var(--line)] shrink-0 bg-[var(--surface-muted)]">
                            <img
                              src={thumb}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover banner-img-animate"
                            />
                          </div>
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[11px] font-mono text-[var(--ink-muted)]">
                            {a.tone} · {a.active ? 'live' : 'paused'}
                            {a.pinned ? ' · pinned' : ''}
                          </p>
                          <p className="text-sm font-semibold text-[var(--ink)]">{a.title}</p>
                          <p className="text-xs text-[var(--ink-secondary)]">{a.message}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setAnnForm({
                              id: a.id,
                              title: a.title,
                              message: a.message,
                              tone: a.tone,
                              active: a.active,
                              pinned: a.pinned,
                              imageUrl: a.imageUrl,
                            })
                          }
                          className="text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        {confirmDelAnn === a.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteAnnouncement(a.id)}
                              className="text-red-600 font-semibold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelAnn(null)}
                              className="text-[var(--ink-muted)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelAnn(a.id)}
                            className="text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* LESSONS TAB */}
        {tab === 'modules' && (
          <div key="modules" className="admin-tab-enter">
            {user ? (
              <AdminModulesTab
                user={user}
                builtInModules={builtInModules}
                customModules={customModules}
                hiddenModuleIds={siteConfig?.hiddenModuleIds ?? []}
                onToggleBuiltInModule={handleToggleBuiltInModule}
                onFeedback={notify}
              />
            ) : (
              <p className="py-8 text-sm text-[var(--ink-muted)] border-y border-[var(--line)]">
                Connect your Google admin account above to add, edit, or hide lessons.
              </p>
            )}
          </div>
        )}

        {/* QUIZZES TAB */}
        {tab === 'questions' && (
          <div key="questions" className="admin-tab-enter">
            {user ? (
              <AdminQuestionsTab
                user={user}
                builtInModules={builtInModules}
                customModules={customModules}
                builtInBanks={builtInBanks}
                customQuestions={customQuestions}
                hiddenQuestionIds={siteConfig?.hiddenQuestionIds ?? []}
                onToggleBuiltInQuestion={handleToggleBuiltInQuestion}
                onFeedback={notify}
              />
            ) : (
              <p className="py-8 text-sm text-[var(--ink-muted)] border-y border-[var(--line)]">
                Connect your Google admin account above to add or pause quiz questions.
              </p>
            )}
          </div>
        )}

        {/* NOTES TAB */}
        {tab === 'notes' && (
          <div key="notes" className="admin-tab-enter">
            {user ? (
              <AdminNotesTab user={user} studyNotes={studyNotes} onFeedback={notify} />
            ) : (
              <p className="py-8 text-sm text-[var(--ink-muted)] border-y border-[var(--line)]">
                Connect your Google admin account above to edit study notes.
              </p>
            )}
          </div>
        )}

        {/* SCORES TAB */}
        {tab === 'scores' && (
          <div key="scores" className="admin-tab-enter">
            <AdminScoresTab onFeedback={notify} />
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && (
          <div key="settings" className="admin-tab-enter space-y-8">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSettings(true);
                try {
                  await persistSiteConfig(
                    { hubTitle, hubSubtitle, footerNotice },
                    'Settings saved.'
                  );
                } finally {
                  setSavingSettings(false);
                }
              }}
              className="space-y-4 pb-8 border-b border-[var(--line)] max-w-xl"
            >
              <h2 className="text-base font-semibold text-[var(--ink)]">Site text</h2>
              <div>
                <label className="block text-xs text-[var(--ink-secondary)] mb-1">
                  Hub title
                </label>
                <input
                  type="text"
                  required
                  maxLength={CMS_LIMITS.hubTitle}
                  value={hubTitle}
                  onChange={(e) => setHubTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--ink-secondary)] mb-1">
                  Intro paragraph (blank keeps default)
                </label>
                <textarea
                  rows={3}
                  maxLength={CMS_LIMITS.hubSubtitle}
                  value={hubSubtitle}
                  onChange={(e) => setHubSubtitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--ink-secondary)] mb-1">
                  Footer notice
                </label>
                <input
                  type="text"
                  maxLength={CMS_LIMITS.footerNotice}
                  value={footerNotice}
                  onChange={(e) => setFooterNotice(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="btn-tactile px-4 py-1.5 rounded-md bg-[var(--accent-primary)] text-white text-xs font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {savingSettings ? 'Saving...' : 'Save changes'}
              </button>
            </form>

            <section className="space-y-4 max-w-2xl">
              <div>
                <h2 className="text-base font-semibold text-[var(--ink)]">Database admins</h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Owner: <span className="font-mono text-[var(--ink)]">{SUPER_ADMIN_EMAIL}</span>.
                  {isSuperAdmin
                    ? ' Add or revoke extra admin accounts by Firebase Auth UID.'
                    : ' Connect as the owner account to manage this list.'}
                </p>
              </div>

              {isSuperAdmin && (
                <>
                  <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      required
                      value={newAdminUid}
                      onChange={(e) => setNewAdminUid(e.target.value)}
                      placeholder="Firebase Auth UID"
                      className="sm:col-span-5 px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-xs font-mono text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                    <input
                      type="text"
                      required
                      maxLength={CMS_LIMITS.adminLabel}
                      value={newAdminLabel}
                      onChange={(e) => setNewAdminLabel(e.target.value)}
                      placeholder="Name or role"
                      className="sm:col-span-4 px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                    <button
                      type="submit"
                      disabled={savingAdmin}
                      className="btn-tactile sm:col-span-3 px-3 py-2 rounded-md bg-[var(--accent-primary)] text-white text-xs font-medium cursor-pointer"
                    >
                      {savingAdmin ? 'Adding...' : 'Add admin'}
                    </button>
                  </form>

                  <div className="divide-y divide-[var(--line)] border-y border-[var(--line)] text-sm">
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="font-medium text-[var(--ink)]">{SUPER_ADMIN_EMAIL}</span>
                      <span className="text-xs font-mono text-[var(--ink-muted)]">owner</span>
                    </div>
                    {adminUsers.map((adm) => (
                      <div key={adm.uid} className="stagger-row py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--ink)] truncate">{adm.label}</p>
                          <p className="text-[11px] font-mono text-[var(--ink-muted)] truncate">
                            {adm.uid}
                          </p>
                        </div>
                        {confirmDelAdmin === adm.uid ? (
                          <div className="flex items-center gap-2 text-xs shrink-0">
                            <button
                              type="button"
                              onClick={() => handleRemoveAdmin(adm.uid)}
                              className="text-red-600 font-semibold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelAdmin(null)}
                              className="text-[var(--ink-muted)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelAdmin(adm.uid)}
                            className="text-xs text-[var(--ink-muted)] hover:text-red-600 cursor-pointer shrink-0"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
