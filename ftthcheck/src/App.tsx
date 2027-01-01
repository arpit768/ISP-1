import { useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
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
import {
  QUIZ_BANKS,
  TOTAL_BANK_SIZE,
  TOTAL_QUESTIONS_PER_QUIZ,
  TOTAL_QUIZ_SLOTS,
  TRAINING_MODULES,
} from './data';
import { STUDY_TOPICS } from './data/studyTopics';
import type { ActiveModuleQuiz } from './types/training';
import { buildRandomQuiz } from './utils/quizRandomizer';

const THEME_KEY = 'ftth_hub_theme';
const BEST_QUIZ_KEY = 'ftth_hub_best_quiz_score';
const USER_PROGRESS_COLLECTION = 'users';
const USER_PROGRESS_DOCUMENT = 'state';

function initializeAllQuizzes(): Record<string, ActiveModuleQuiz> {
  const initial: Record<string, ActiveModuleQuiz> = {};
  for (const mod of TRAINING_MODULES) {
    const pool = QUIZ_BANKS[mod.id] ?? [];
    initial[mod.id] = buildRandomQuiz(mod.id, pool, TOTAL_QUESTIONS_PER_QUIZ);
  }
  return initial;
}

export default function App() {
  const [activeView, setActiveView] = useState<string>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudyId, setSelectedStudyId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quizzes, setQuizzes] = useState<Record<string, ActiveModuleQuiz>>(() =>
    initializeAllQuizzes()
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [progressOwnerUid, setProgressOwnerUid] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [cloudSaveState, setCloudSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [routerScores, setRouterScores] = useState<Record<RouterProfileId, number>>(() =>
    readStoredRouterScores()
  );
  const [bestQuizScore, setBestQuizScore] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_QUIZ_KEY));
      if (Number.isFinite(saved) && saved >= 0) {
        return Math.min(TOTAL_QUIZ_SLOTS, Math.round(saved));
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
    });
    return unsubscribe;
  }, []);

  // Load this Google user's learning state from Firestore before enabling cloud saves.
  useEffect(() => {
    if (!user) {
      setProgressLoaded(false);
      setProgressOwnerUid(null);
      return;
    }
    let cancelled = false;
    setProgressLoaded(false);
    setProgressOwnerUid(null);
    setCloudSaveState('idle');
    // Clear the previous session's in-memory state before loading another account.
    setQuizzes(initializeAllQuizzes());
    setRouterScores(createEmptyRouterScores());
    setBestQuizScore(0);
    (async () => {
      try {
        const progressRef = doc(db, USER_PROGRESS_COLLECTION, user.uid, 'progress', USER_PROGRESS_DOCUMENT);
        const snapshot = await getDoc(progressRef);
        if (cancelled) return;
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.quizzes && typeof data.quizzes === 'object') {
            setQuizzes(data.quizzes as Record<string, ActiveModuleQuiz>);
          } else {
            setQuizzes(initializeAllQuizzes());
          }
          if (data.routerScores && typeof data.routerScores === 'object') {
            const cleanScores = createEmptyRouterScores();
            for (const profile of ROUTER_PROFILES) {
              const value = Number((data.routerScores as Record<string, unknown>)[profile.id]);
              if (Number.isFinite(value)) {
                cleanScores[profile.id] = Math.min(MARKS_PER_ROUTER, Math.max(0, Math.round(value)));
              }
            }
            setRouterScores(cleanScores);
          } else {
            setRouterScores(createEmptyRouterScores());
          }
          const savedBest = Number(data.bestQuizScore);
          setBestQuizScore(Number.isFinite(savedBest) ? Math.min(TOTAL_QUIZ_SLOTS, Math.max(0, Math.round(savedBest))) : 0);
        }
        setProgressOwnerUid(user.uid);
        setProgressLoaded(true);
      } catch (error) {
        console.error('Unable to load your saved learning progress:', error);
        if (!cancelled) {
          setCloudSaveState('error');
          // Do not overwrite an existing cloud record when its initial read failed.
          setProgressOwnerUid(null);
          setProgressLoaded(true);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [user?.uid]);

  // Debounced per-user persistence. Theme and UI preferences remain local to the device.
  useEffect(() => {
    if (!user || !progressLoaded || progressOwnerUid !== user.uid) return;
    setCloudSaveState('saving');
    const timer = window.setTimeout(async () => {
      try {
        const progressRef = doc(db, USER_PROGRESS_COLLECTION, user.uid, 'progress', USER_PROGRESS_DOCUMENT);
        await setDoc(progressRef, {
          uid: user.uid,
          quizzes,
          routerScores,
          bestQuizScore,
          updatedAt: serverTimestamp(),
        }, { merge: true });
        setCloudSaveState('saved');
      } catch (error) {
        console.error('Unable to save your learning progress:', error);
        setCloudSaveState('error');
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [user?.uid, progressLoaded, progressOwnerUid, quizzes, routerScores, bestQuizScore]);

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

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError('This domain is not authorized. Add your Vercel domain in Firebase Console → Authentication → Settings → Authorized domains.');
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError('Google sign-in could not complete. Please allow popups and try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setProgressLoaded(false);
    setProgressOwnerUid(null);
    await signOut(auth);
  };

  const handleSelectView = (viewId: string) => {
    setActiveView(viewId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
      const pool = QUIZ_BANKS[moduleId] ?? [];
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
      for (const mod of TRAINING_MODULES) {
        const current = prev[mod.id];
        const pool = QUIZ_BANKS[mod.id] ?? [];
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
    return Object.values(quizzes).reduce((acc, qState) => {
      return (
        acc +
        qState.questions.reduce(
          (sum, q, idx) => sum + (qState.answers[idx] === q.correctIndex ? 1 : 0),
          0
        )
      );
    }, 0);
  }, [quizzes]);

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

  const effectiveBestQuizScore = Math.max(bestQuizScore, totalCorrect);

  const routerLabTotal = useMemo(
    () => ROUTER_PROFILES.reduce((sum, p) => sum + (routerScores[p.id] ?? 0), 0),
    [routerScores]
  );
  const routerLabPassedCount = useMemo(
    () => ROUTER_PROFILES.filter((p) => (routerScores[p.id] ?? 0) === MARKS_PER_ROUTER).length,
    [routerScores]
  );
  const combinedTotal = effectiveBestQuizScore + routerLabTotal;
  const combinedMax = TOTAL_QUIZ_SLOTS + TOTAL_ROUTER_LAB_MARKS;

  const handleSaveRouterScore = (id: RouterProfileId, score: number) => {
    const safeScore = Math.min(MARKS_PER_ROUTER, Math.max(0, Math.round(score)));
    setRouterScores((prev) => ({ ...prev, [id]: Math.max(prev[id] ?? 0, safeScore) }));
  };

  const handleResetRouterScores = () => {
    setRouterScores(createEmptyRouterScores());
  };

  const completedModules = useMemo(() => {
    return Object.values(quizzes).filter(
      (qState) =>
        qState.questions.length > 0 &&
        Object.keys(qState.answers).length >= qState.questions.length
    ).length;
  }, [quizzes]);

  const activeModuleIndex = TRAINING_MODULES.findIndex((m) => m.id === activeView);
  const activeModule = activeModuleIndex >= 0 ? TRAINING_MODULES[activeModuleIndex] : null;
  const prevModule = activeModuleIndex > 0 ? TRAINING_MODULES[activeModuleIndex - 1] : null;
  const nextModule =
    activeModuleIndex >= 0 && activeModuleIndex < TRAINING_MODULES.length - 1
      ? TRAINING_MODULES[activeModuleIndex + 1]
      : null;

  const activeStudyTopic = selectedStudyId ? STUDY_TOPICS[selectedStudyId] ?? null : null;

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--canvas)] text-[var(--ink)] p-6">
        <div className="text-sm text-[var(--ink-muted)]">Checking your Google sign-in…</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--canvas)] text-[var(--ink)] p-6">
        <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-8 shadow-xl">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-2xl font-bold">FT</div>
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--accent-primary)] text-center">FTTH Intern Training Hub</p>
          <h1 className="mt-3 text-2xl font-bold text-center">Sign in to continue</h1>
          <p className="mt-3 text-sm leading-relaxed text-center text-[var(--ink-secondary)]">
            Use your Google account to access the training modules. Your quiz results, router lab scores and learning progress will be saved securely to your account.
          </p>
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={authBusy}
            className="mt-7 w-full inline-flex items-center justify-center gap-3 rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-white font-semibold hover:opacity-90 disabled:opacity-60"
          >
            <span className="rounded-full bg-white text-[#4285F4] w-6 h-6 flex items-center justify-center text-sm font-bold">G</span>
            {authBusy ? 'Connecting to Google…' : 'Continue with Google'}
          </button>
          {authError && <p role="alert" className="mt-4 text-sm text-red-600 text-center">{authError}</p>}
          <p className="mt-5 text-[11px] text-center text-[var(--ink-muted)]">Your account is used to keep your learning progress private and synchronized.</p>
        </div>
      </div>
    );
  }

  if (!progressLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--canvas)] text-[var(--ink)] p-6">
        <div className="text-sm text-[var(--ink-muted)]">Loading your saved training progress…</div>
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
        <div className="flex items-center gap-2">
          {user.photoURL && <img src={user.photoURL} alt="" className="w-7 h-7 rounded-full" referrerPolicy="no-referrer" />}
          <button type="button" onClick={handleLogout} className="text-xs text-[var(--ink-muted)]">Sign out</button>
        </div>
        <button
          type="button"
          onClick={() => handleSelectView('leaderboard')}
          className="text-xs font-mono text-[var(--accent-primary)] font-semibold tabular-nums cursor-pointer"
        >
          {combinedTotal}/{combinedMax}
        </button>
      </div>

      <Sidebar
        modules={TRAINING_MODULES}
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
        totalSlots={TOTAL_QUIZ_SLOTS}
        routerLabTotal={routerLabTotal}
        routerLabMax={TOTAL_ROUTER_LAB_MARKS}
      />

      <main className="relative z-10 lg:ml-[276px] print-full">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              {user.photoURL && <img src={user.photoURL} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />}
              <div className="min-w-0">
                <p className="font-semibold text-[var(--ink)] truncate">{user.displayName || 'Google learner'}</p>
                <p className="text-[var(--ink-muted)] truncate">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={cloudSaveState === 'error' ? 'text-red-600' : 'text-[var(--ink-muted)]'}>
                {cloudSaveState === 'saving' ? 'Saving progress…' : cloudSaveState === 'saved' ? 'Progress saved' : cloudSaveState === 'error' ? 'Cloud save issue' : 'Cloud sync ready'}
              </span>
              <button type="button" onClick={handleLogout} className="font-semibold text-[var(--accent-primary)] hover:underline">Sign out</button>
            </div>
          </div>
          {activeView === 'leaderboard' ? (
            <LeaderboardView
              user={user}
              authReady={authReady}
              totalCorrect={totalCorrect}
              bestQuizScore={effectiveBestQuizScore}
              totalSlots={TOTAL_QUIZ_SLOTS}
              routerLabTotal={routerLabTotal}
              routerLabMax={TOTAL_ROUTER_LAB_MARKS}
              routerLabPassedCount={routerLabPassedCount}
              completedModules={completedModules}
              totalBankSize={TOTAL_BANK_SIZE}
              onStartQuiz={() => handleSelectView('mod1')}
              onOpenRouterLab={() => handleSelectView('router-lab')}
            />
          ) : activeView === 'router-lab' ? (
            <RouterLabView
              routerScores={routerScores}
              onSaveRouterScore={handleSaveRouterScore}
              onResetRouterScores={handleResetRouterScores}
              bestQuizScore={effectiveBestQuizScore}
              totalQuizSlots={TOTAL_QUIZ_SLOTS}
              onNavigateModule={handleSelectView}
            />
          ) : activeModule ? (
            <ModuleView
              module={activeModule}
              prevModule={prevModule}
              nextModule={nextModule}
              quiz={quizzes[activeModule.id]}
              routerScores={routerScores}
              onSaveRouterScore={handleSaveRouterScore}
              onResetRouterScores={handleResetRouterScores}
              onSelectStudy={(id) => {
                if (STUDY_TOPICS[id]) setSelectedStudyId(id);
              }}
              onNavigateModule={handleSelectView}
              onAnswerQuiz={(qIdx, oIdx) => handleAnswerQuiz(activeModule.id, qIdx, oIdx)}
              onResetQuiz={() => handleResetQuiz(activeModule.id)}
            />
          ) : (
            <OverviewHub
              modules={TRAINING_MODULES}
              quizzes={quizzes}
              searchQuery={searchQuery}
              onSelectModule={handleSelectView}
              onSelectStudy={(id) => {
                if (STUDY_TOPICS[id]) setSelectedStudyId(id);
              }}
              onOpenLeaderboard={() => handleSelectView('leaderboard')}
              onShuffleAll={handleShuffleAllQuizzes}
              totalCorrect={totalCorrect}
              bestQuizScore={effectiveBestQuizScore}
              totalSlots={TOTAL_QUIZ_SLOTS}
              totalBankSize={TOTAL_BANK_SIZE}
              routerLabTotal={routerLabTotal}
              routerLabMax={TOTAL_ROUTER_LAB_MARKS}
            />
          )}

          <footer className="mt-12 pt-6 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)] no-print">
            <span>FTTH &amp; ISP L1/L2 Intern Training Hub · Internal Onboarding Edition</span>
            <span>Includes FTTH Guide, SFP/Media Converter Guide, OLT Deep-Dive, All-Brand ONU Logins &amp; MikroTik v7 + WinBox 4 PDF</span>
          </footer>
        </div>
      </main>

      <StudyDrawer topic={activeStudyTopic} onClose={() => setSelectedStudyId(null)} />
    </div>
  );
}
