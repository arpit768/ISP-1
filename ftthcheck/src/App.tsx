import { useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AdminConsoleView } from './components/admin/AdminConsoleView';
import { LeaderboardView } from './components/LeaderboardView';
import { ModuleView } from './components/ModuleView';
import { OverviewHub } from './components/OverviewHub';
import {
  createEmptyRouterScores,
  MARKS_PER_ROUTER,
  readStoredRouterScores,
  ROUTER_LAB_STORAGE_KEY,
  ROUTER_PROFILES,
  TOTAL_ROUTER_LAB_MARKS,
  type RouterProfileId,
} from './components/RouterConfigSimulator';
import { RouterLabView } from './components/RouterLabView';
import { Sidebar } from './components/Sidebar';
import { StudyDrawer } from './components/StudyDrawer';
import { auth, db, googleProvider, signInWithPopup, signOut } from './firebase';
import { useCmsContent } from './hooks/useCmsContent';
import {
  QUIZ_BANKS,
  TOTAL_QUESTIONS_PER_QUIZ,
  TRAINING_MODULES,
} from './data';
import { STUDY_TOPICS } from './data/studyTopics';
import { toQuizQuestionRaw, toStudyTopic, toTrainingModule } from './types/cms';
import type { ActiveModuleQuiz, QuizQuestionRaw, StudyTopic } from './types/training';
import { buildRandomQuiz } from './utils/quizRandomizer';

const THEME_KEY = 'ftth_hub_theme';
const BEST_QUIZ_KEY = 'ftth_hub_best_quiz_score';

function getViewFromLocation(): string {
  if (typeof window === 'undefined') return 'overview';
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (hash === 'admin' || hash.startsWith('admin/')) return 'admin';
  if (hash === 'leaderboard') return 'leaderboard';
  if (hash === 'router-lab') return 'router-lab';

  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (path === '/admin' || path.startsWith('/admin/')) return 'admin';
  if (path === '/leaderboard') return 'leaderboard';
  if (path === '/router-lab') return 'router-lab';

  const params = new URLSearchParams(window.location.search);
  const modParam = params.get('module');
  if (modParam) return modParam;

  return 'overview';
}

function getPathForView(viewId: string): string {
  if (viewId === 'overview') return '/';
  if (viewId === 'admin') return '/admin';
  if (viewId === 'leaderboard') return '/leaderboard';
  if (viewId === 'router-lab') return '/router-lab';
  return `/?module=${encodeURIComponent(viewId)}`;
}

function initializeAllQuizzes(): Record<string, ActiveModuleQuiz> {
  const initial: Record<string, ActiveModuleQuiz> = {};
  for (const mod of TRAINING_MODULES) {
    const pool = QUIZ_BANKS[mod.id] ?? [];
    initial[mod.id] = buildRandomQuiz(mod.id, pool, TOTAL_QUESTIONS_PER_QUIZ);
  }
  return initial;
}

export default function App() {
  const [activeView, setActiveView] = useState<string>(() => getViewFromLocation());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudyId, setSelectedStudyId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quizzes, setQuizzes] = useState<Record<string, ActiveModuleQuiz>>(() =>
    initializeAllQuizzes()
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [progressOwnerUid, setProgressOwnerUid] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'loading' | 'saved' | 'saving' | 'error'>('loading');
  const [routerScores, setRouterScores] = useState<Record<RouterProfileId, number>>(() =>
    readStoredRouterScores()
  );

  const cms = useCmsContent(user, authReady);

  // Merge built-in + live admin-managed modules (respecting visibility toggles)
  const effectiveModules = useMemo(() => {
    const hiddenSet = new Set(cms.siteConfig?.hiddenModuleIds ?? []);
    const builtInVisible = TRAINING_MODULES.filter((m) => !hiddenSet.has(m.id));
    const customPublished = cms.customModules
      .filter((m) => m.published)
      .map(toTrainingModule);
    return [...builtInVisible, ...customPublished].sort((a, b) => a.number - b.number);
  }, [cms.siteConfig?.hiddenModuleIds, cms.customModules]);

  // Merge built-in + live admin-managed quiz banks (respecting hidden question IDs)
  const effectiveQuizBanks = useMemo<Record<string, QuizQuestionRaw[]>>(() => {
    const hiddenQuestions = new Set(cms.siteConfig?.hiddenQuestionIds ?? []);
    const merged: Record<string, QuizQuestionRaw[]> = {};
    for (const [modId, list] of Object.entries(QUIZ_BANKS)) {
      merged[modId] = list.filter((q) => !hiddenQuestions.has(q.id));
    }
    for (const cq of cms.customQuestions) {
      if (!merged[cq.moduleId]) merged[cq.moduleId] = [];
      merged[cq.moduleId].push(toQuizQuestionRaw(cq));
    }
    return merged;
  }, [cms.siteConfig?.hiddenQuestionIds, cms.customQuestions]);

  // Merge built-in + live admin-managed study drawer topics
  const effectiveStudyTopics = useMemo<Record<string, StudyTopic>>(() => {
    const merged: Record<string, StudyTopic> = { ...STUDY_TOPICS };
    for (const note of cms.studyNotes) {
      merged[note.id] = toStudyTopic(note);
    }
    return merged;
  }, [cms.studyNotes]);

  // Initialize quiz slots for newly published custom modules without resetting existing answers
  useEffect(() => {
    setQuizzes((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const mod of effectiveModules) {
        if (!next[mod.id]) {
          const pool = effectiveQuizBanks[mod.id] ?? [];
          next[mod.id] = buildRandomQuiz(mod.id, pool, TOTAL_QUESTIONS_PER_QUIZ);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [effectiveModules, effectiveQuizBanks]);

  const effectiveTotalSlots = useMemo(
    () =>
      effectiveModules.reduce((sum, mod) => {
        const poolLen = (effectiveQuizBanks[mod.id] ?? []).length;
        return sum + Math.min(TOTAL_QUESTIONS_PER_QUIZ, poolLen);
      }, 0) || TRAINING_MODULES.length * TOTAL_QUESTIONS_PER_QUIZ,
    [effectiveModules, effectiveQuizBanks]
  );

  const effectiveTotalBankSize = useMemo(
    () =>
      effectiveModules.reduce(
        (sum, mod) => sum + (effectiveQuizBanks[mod.id] ?? []).length,
        0
      ),
    [effectiveModules, effectiveQuizBanks]
  );

  const [bestQuizScore, setBestQuizScore] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_QUIZ_KEY));
      if (Number.isFinite(saved) && saved >= 0) {
        return Math.min(200, Math.round(saved));
      }
    } catch {
      // Ignore storage errors
    }
    return 0;
  });

  useEffect(() => {
    try {
      localStorage.setItem(ROUTER_LAB_STORAGE_KEY, JSON.stringify(routerScores));
    } catch {
      // Ignore storage errors
    }
  }, [routerScores]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      setProgressOwnerUid(null);
      setSyncStatus(currentUser ? 'loading' : 'saved');
      // Never show or carry another account's local state while the new account loads.
      setQuizzes(initializeAllQuizzes());
      setRouterScores(createEmptyRouterScores());
      setBestQuizScore(0);
    });
    return unsubscribe;
  }, []);

  // Load each signed-in user's private progress before enabling cloud writes.
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    const loadProgress = async () => {
      try {
        const snapshot = await getDoc(doc(db, 'users', user.uid, 'progress', 'state'));
        if (cancelled) return;
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.quizzes && typeof data.quizzes === 'object') {
            setQuizzes(data.quizzes as Record<string, ActiveModuleQuiz>);
          } else {
            setQuizzes(initializeAllQuizzes());
          }
          if (data.routerScores && typeof data.routerScores === 'object') {
            setRouterScores({ ...createEmptyRouterScores(), ...data.routerScores } as Record<RouterProfileId, number>);
          } else {
            setRouterScores(createEmptyRouterScores());
          }
          setBestQuizScore(typeof data.bestQuizScore === 'number' ? Math.max(0, Math.round(data.bestQuizScore)) : 0);
        } else {
          setQuizzes(initializeAllQuizzes());
          setRouterScores(createEmptyRouterScores());
          setBestQuizScore(0);
        }
        setProgressOwnerUid(user.uid);
        setSyncStatus('saved');
      } catch (error) {
        console.error('Unable to load learning progress:', error);
        if (!cancelled) setSyncStatus('error');
      }
    };
    void loadProgress();
    return () => { cancelled = true; };
  }, [authReady, user]);

  // Debounced per-user cloud backup for quiz answers and router lab scores.
  useEffect(() => {
    if (!user || progressOwnerUid !== user.uid) return;
    setSyncStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        await setDoc(doc(db, 'users', user.uid, 'progress', 'state'), {
          uid: user.uid,
          quizzes,
          routerScores,
          bestQuizScore,
          updatedAt: serverTimestamp(),
        });
        setSyncStatus('saved');
      } catch (error) {
        console.error('Unable to save learning progress:', error);
        setSyncStatus('error');
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [user, progressOwnerUid, quizzes, routerScores, bestQuizScore]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      setAuthError(code === 'auth/unauthorized-domain'
        ? 'This domain is not authorized. Add networking-six-plum-black.vercel.app in Firebase Authentication → Settings → Authorized domains.'
        : error instanceof Error ? error.message : 'Google sign-in failed. Please try again.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to sign out.');
    }
  };

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const handleSelectView = (viewId: string) => {
    setActiveView(viewId);
    try {
      const nextPath = getPathForView(viewId);
      const currentFull = window.location.pathname + window.location.search;
      if (currentFull !== nextPath) {
        window.history.pushState({ viewId }, '', nextPath);
      }
    } catch {
      // Ignore history API restrictions in sandboxed environments
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onLocationChange = () => {
      setActiveView(getViewFromLocation());
    };
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setActiveView('admin');
        try {
          if (window.location.pathname !== '/admin') {
            window.history.pushState({ viewId: 'admin' }, '', '/admin');
          }
        } catch {
          // Ignore history API restrictions
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    window.addEventListener('keydown', onShortcut);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
      window.removeEventListener('keydown', onShortcut);
    };
  }, []);

  const handleAnswerQuiz = (moduleId: string, questionIndex: number, optionIndex: number) => {
    setQuizzes((prev) => {
      const current = prev[moduleId];
      if (!current || current.answers[questionIndex] !== undefined) return prev;
      return {
        ...prev,
        [moduleId]: {
          ...current,
          answers: {
            ...current.answers,
            [questionIndex]: optionIndex,
          },
        },
      };
    });
  };

  const handleResetQuiz = (moduleId: string) => {
    setQuizzes((prev) => {
      const current = prev[moduleId];
      const pool = effectiveQuizBanks[moduleId] ?? [];
      const excludeIds = current ? current.questions.map((q) => q.id) : undefined;
      return {
        ...prev,
        [moduleId]: buildRandomQuiz(
          moduleId,
          pool,
          TOTAL_QUESTIONS_PER_QUIZ,
          excludeIds,
          current?.round
        ),
      };
    });
  };

  const handleShuffleAllQuizzes = () => {
    setQuizzes((prev) => {
      const next: Record<string, ActiveModuleQuiz> = {};
      for (const mod of effectiveModules) {
        const current = prev[mod.id];
        const pool = effectiveQuizBanks[mod.id] ?? [];
        const excludeIds = current ? current.questions.map((q) => q.id) : undefined;
        next[mod.id] = buildRandomQuiz(
          mod.id,
          pool,
          TOTAL_QUESTIONS_PER_QUIZ,
          excludeIds,
          current?.round
        );
      }
      return next;
    });
  };

  const totalCorrect = useMemo(() => {
    return effectiveModules.reduce((acc, mod) => {
      const qState = quizzes[mod.id];
      if (!qState) return acc;
      return (
        acc +
        qState.questions.reduce(
          (sum, q, idx) => sum + (qState.answers[idx] === q.correctIndex ? 1 : 0),
          0
        )
      );
    }, 0);
  }, [effectiveModules, quizzes]);

  useEffect(() => {
    if (totalCorrect > bestQuizScore) {
      setBestQuizScore(totalCorrect);
      try {
        localStorage.setItem(BEST_QUIZ_KEY, String(totalCorrect));
      } catch {
        // Ignore storage errors
      }
    }
  }, [totalCorrect, bestQuizScore]);

  const effectiveBestQuizScore = Math.min(effectiveTotalSlots, Math.max(bestQuizScore, totalCorrect));

  const routerLabTotal = useMemo(
    () => ROUTER_PROFILES.reduce((sum, p) => sum + (routerScores[p.id] ?? 0), 0),
    [routerScores]
  );
  const routerLabPassedCount = useMemo(
    () => ROUTER_PROFILES.filter((p) => (routerScores[p.id] ?? 0) === MARKS_PER_ROUTER).length,
    [routerScores]
  );
  const combinedTotal = effectiveBestQuizScore + routerLabTotal;
  const combinedMax = effectiveTotalSlots + TOTAL_ROUTER_LAB_MARKS;

  const handleSaveRouterScore = (id: RouterProfileId, score: number) => {
    const safeScore = Math.min(MARKS_PER_ROUTER, Math.max(0, Math.round(score)));
    setRouterScores((prev) => ({ ...prev, [id]: Math.max(prev[id] ?? 0, safeScore) }));
  };

  const handleResetRouterScores = () => {
    setRouterScores(createEmptyRouterScores());
  };

  const completedModules = useMemo(() => {
    return effectiveModules.filter((mod) => {
      const qState = quizzes[mod.id];
      return (
        qState &&
        qState.questions.length > 0 &&
        Object.keys(qState.answers).length >= qState.questions.length
      );
    }).length;
  }, [effectiveModules, quizzes]);

  const activeModuleIndex = effectiveModules.findIndex((m) => m.id === activeView);
  const activeModule = activeModuleIndex >= 0 ? effectiveModules[activeModuleIndex] : null;
  const prevModule = activeModuleIndex > 0 ? effectiveModules[activeModuleIndex - 1] : null;
  const nextModule =
    activeModuleIndex >= 0 && activeModuleIndex < effectiveModules.length - 1
      ? effectiveModules[activeModuleIndex + 1]
      : null;

  const activeStudyTopic = selectedStudyId ? effectiveStudyTopics[selectedStudyId] ?? null : null;

  if (!authReady) {
    return <div className="min-h-screen grid place-items-center bg-[var(--canvas)] text-[var(--ink)]">Checking your sign-in…</div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen grid place-items-center bg-[var(--canvas)] px-5 text-[var(--ink)]">
        <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold">FTTH &amp; ISP Intern Training Hub</h1>
          <p className="mt-3 text-sm text-[var(--ink-muted)]">Sign in with Google to access training modules, quizzes, and router labs. Your progress will be saved to your account.</p>
          <button type="button" onClick={handleGoogleSignIn} className="mt-7 w-full rounded-xl bg-[var(--accent-primary)] px-5 py-3 font-semibold text-white hover:opacity-90">
            Continue with Google
          </button>
          {authError && <p role="alert" className="mt-4 text-sm text-red-500">{authError}</p>}
        </div>
      </div>
    );
  }

  if (activeView === 'admin') {
    return (
      <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
        <AdminConsoleView
          user={user}
          authReady={authReady}
          isAdmin={cms.isAdmin}
          isSuperAdmin={cms.isSuperAdmin}
          roleChecking={cms.roleChecking}
          siteConfig={cms.siteConfig}
          announcements={cms.announcements}
          customModules={cms.customModules}
          customQuestions={cms.customQuestions}
          studyNotes={cms.studyNotes}
          builtInModules={TRAINING_MODULES}
          builtInBanks={QUIZ_BANKS}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onBackToHub={() => handleSelectView('overview')}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <div className="lg:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-[var(--surface)]/95 backdrop-blur-sm border-b border-[var(--line)] no-print">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)] cursor-pointer"
        >
          <Menu className="w-5 h-5 text-[var(--accent-primary)]" />
          <span>FTTH Intern Hub</span>
        </button>
        <button
          type="button"
          onClick={() => handleSelectView('leaderboard')}
          className="text-xs font-mono text-[var(--accent-primary)] font-semibold tabular-nums cursor-pointer"
        >
          {combinedTotal}/{combinedMax}
        </button>
      </div>

      <Sidebar
        modules={effectiveModules}
        activeView={activeView}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectView={handleSelectView}
        quizzes={quizzes}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        totalCorrect={totalCorrect}
        bestQuizScore={effectiveBestQuizScore}
        totalSlots={effectiveTotalSlots}
        routerLabTotal={routerLabTotal}
        routerLabMax={TOTAL_ROUTER_LAB_MARKS}
      />

      <main className="relative z-10 lg:ml-[276px] print-full">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-xs">
            <span className="truncate">Signed in as <strong>{user.email || user.displayName || 'Google user'}</strong></span>
            <span className="text-[var(--ink-muted)]">Cloud progress: {syncStatus === 'saving' ? 'Saving…' : syncStatus === 'loading' ? 'Loading…' : syncStatus === 'error' ? 'Sync error' : 'Saved'}</span>
            <button type="button" onClick={handleSignOut} className="font-semibold text-[var(--accent-primary)]">Sign out</button>
          </div>
          {activeView === 'leaderboard' ? (
            <LeaderboardView
              user={user}
              authReady={authReady}
              totalCorrect={totalCorrect}
              bestQuizScore={effectiveBestQuizScore}
              totalSlots={effectiveTotalSlots}
              routerLabTotal={routerLabTotal}
              routerLabMax={TOTAL_ROUTER_LAB_MARKS}
              routerLabPassedCount={routerLabPassedCount}
              completedModules={completedModules}
              totalBankSize={effectiveTotalBankSize}
              onStartQuiz={() => handleSelectView(effectiveModules[0]?.id ?? 'mod1')}
              onOpenRouterLab={() => handleSelectView('router-lab')}
            />
          ) : activeView === 'router-lab' ? (
            <RouterLabView
              routerScores={routerScores}
              onSaveRouterScore={handleSaveRouterScore}
              onResetRouterScores={handleResetRouterScores}
              bestQuizScore={effectiveBestQuizScore}
              totalQuizSlots={effectiveTotalSlots}
              onNavigateModule={handleSelectView}
            />
          ) : activeModule ? (
            <ModuleView
              module={activeModule}
              prevModule={prevModule}
              nextModule={nextModule}
              quiz={
                quizzes[activeModule.id] ?? {
                  round: 1,
                  questions: [],
                  answers: {},
                  poolSize: 0,
                }
              }
              routerScores={routerScores}
              onSaveRouterScore={handleSaveRouterScore}
              onResetRouterScores={handleResetRouterScores}
              onSelectStudy={(id) => {
                if (effectiveStudyTopics[id]) setSelectedStudyId(id);
              }}
              onNavigateModule={handleSelectView}
              onAnswerQuiz={(qIdx, oIdx) => handleAnswerQuiz(activeModule.id, qIdx, oIdx)}
              onResetQuiz={() => handleResetQuiz(activeModule.id)}
            />
          ) : (
            <OverviewHub
              modules={effectiveModules}
              quizzes={quizzes}
              searchQuery={searchQuery}
              onSelectModule={handleSelectView}
              onSelectStudy={(id) => {
                if (effectiveStudyTopics[id]) setSelectedStudyId(id);
              }}
              onOpenLeaderboard={() => handleSelectView('leaderboard')}
              onShuffleAll={handleShuffleAllQuizzes}
              totalCorrect={totalCorrect}
              bestQuizScore={effectiveBestQuizScore}
              totalSlots={effectiveTotalSlots}
              totalBankSize={effectiveTotalBankSize}
              routerLabTotal={routerLabTotal}
              routerLabMax={TOTAL_ROUTER_LAB_MARKS}
              hubTitle={cms.siteConfig?.hubTitle}
              hubSubtitle={cms.siteConfig?.hubSubtitle}
              announcements={cms.announcements}
              customStudyNotes={cms.studyNotes}
            />
          )}

          <footer className="mt-12 pt-6 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)] no-print">
            <span>
              {cms.siteConfig?.footerNotice?.trim() ||
                'FTTH & ISP L1/L2 Intern Training Hub · Internal Onboarding Edition'}
            </span>
            <span>Includes FTTH Guide, SFP/Media Converter Guide, OLT Deep-Dive, All-Brand ONU Logins &amp; MikroTik v7 + WinBox 4 PDF</span>
          </footer>
        </div>
      </main>

      <StudyDrawer topic={activeStudyTopic} onClose={() => setSelectedStudyId(null)} />
    </div>
  );
}
