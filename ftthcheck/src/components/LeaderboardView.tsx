import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Crown,
  Download,
  LogIn,
  LogOut,
  Medal,
  RefreshCw,
  Trash2,
  Trophy,
  UploadCloud,
} from 'lucide-react';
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
} from '../firebase';
import { initialsOf, MAX_DISPLAY_NAME, sanitizeDisplayName } from '../utils/localScoreboard';

interface LeaderboardEntry {
  uid: string;
  displayName: string;
  photoURL: string;
  totalCorrect: number;
  totalSlots: number;
  accuracyPct: number;
  completedModules: number;
  bestRoundScore: number;
  totalBankSize: number;
  routerLabScore: number;
  routerLabMax: number;
  combinedScore: number;
  updatedAt?: Timestamp | null;
}

interface LeaderboardViewProps {
  user: User | null;
  authReady: boolean;
  totalCorrect: number;
  bestQuizScore: number;
  totalSlots: number;
  routerLabTotal: number;
  routerLabMax: number;
  routerLabPassedCount: number;
  completedModules: number;
  totalBankSize: number;
  onStartQuiz: () => void;
  onOpenRouterLab: () => void;
}

const LEADERBOARD_COLLECTION = 'leaderboard';
const MAX_PHOTO_URL = 500;

function sanitizePhotoUrl(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (trimmed.length > MAX_PHOTO_URL) return '';
  return /^https:\/\/.+/.test(trimmed) ? trimmed : '';
}

function formatUpdatedDate(ts: Timestamp | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  try {
    return ts.toDate().toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function LeaderboardView({
  user,
  authReady,
  totalCorrect,
  bestQuizScore,
  totalSlots,
  routerLabTotal,
  routerLabMax,
  routerLabPassedCount,
  completedModules,
  totalBankSize,
  onStartQuiz,
  onOpenRouterLab,
}: LeaderboardViewProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [customName, setCustomName] = useState('');
  const [feedback, setFeedback] = useState<{
    tone: 'ok' | 'err' | 'quota';
    text: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const accuracyPct =
    totalSlots > 0 ? Math.min(100, Math.max(0, Math.round((totalCorrect / totalSlots) * 100))) : 0;
  const combinedLocalScore = bestQuizScore + routerLabTotal;
  const combinedMax = totalSlots + routerLabMax;
  const deviceCount = Math.round(routerLabMax / 10);

  useEffect(() => {
    if (!authReady) return;
    if (user?.displayName && !customName) {
      setCustomName(sanitizeDisplayName(user.displayName));
    }
  }, [authReady, user?.displayName, customName]);

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);
    const q = query(
      collection(db, LEADERBOARD_COLLECTION),
      where('bestRoundScore', '>=', 0),
      where('bestRoundScore', '<=', 200),
      orderBy('bestRoundScore', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: LeaderboardEntry[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (typeof data.uid === 'string' && typeof data.displayName === 'string') {
            const bestQuiz = Number(data.bestRoundScore) || 0;
            const labScore = Number(data.routerLabScore) || 0;
            const labMax = Number(data.routerLabMax) || routerLabMax;
            const combined =
              typeof data.combinedScore === 'number' ? data.combinedScore : bestQuiz + labScore;
            list.push({
              uid: data.uid,
              displayName: data.displayName,
              photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
              totalCorrect: Number(data.totalCorrect) || 0,
              totalSlots: Number(data.totalSlots) || totalSlots,
              accuracyPct: Number(data.accuracyPct) || 0,
              completedModules: Number(data.completedModules) || 0,
              bestRoundScore: bestQuiz,
              totalBankSize: Number(data.totalBankSize) || totalBankSize,
              routerLabScore: labScore,
              routerLabMax: labMax,
              combinedScore: combined,
              updatedAt: data.updatedAt ?? null,
            });
          }
        });
        list.sort((a, b) => {
          if (b.combinedScore !== a.combinedScore) return b.combinedScore - a.combinedScore;
          if (b.bestRoundScore !== a.bestRoundScore) return b.bestRoundScore - a.bestRoundScore;
          if (b.routerLabScore !== a.routerLabScore) return b.routerLabScore - a.routerLabScore;
          if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
          if (b.completedModules !== a.completedModules) return b.completedModules - a.completedModules;
          return a.displayName.localeCompare(b.displayName);
        });
        setEntries(list);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        if (isQuotaError(error)) {
          setErrorMsg('Daily free-tier read quota reached. Quota resets at midnight Pacific.');
          return;
        }
        try {
          handleFirestoreError(error, OperationType.LIST, LEADERBOARD_COLLECTION);
        } catch (wrapped) {
          setErrorMsg(
            wrapped instanceof Error
              ? 'Unable to load the shared scoreboard right now. Please try again shortly.'
              : 'Unable to load the shared scoreboard.'
          );
        }
      }
    );

    return unsubscribe;
  }, [totalSlots, totalBankSize, routerLabMax]);

  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    setFeedback(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/unauthorized-domain') {
        setFeedback({
          tone: 'err',
          text: 'This domain is not authorized for Google Sign-In yet. Add your Vercel domain in Firebase Console → Authentication → Settings → Authorized domains.',
        });
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setFeedback({
          tone: 'err',
          text: 'Google Sign-In could not complete. Please allow popups for this page and try again.',
        });
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setFeedback(null);
    setConfirmRemove(false);
    try {
      await signOut(auth);
      setCustomName('');
    } catch {
      setFeedback({ tone: 'err', text: 'Could not sign out right now.' });
    }
  }, []);

  const myEntry = useMemo(
    () => (user ? entries.find((e) => e.uid === user.uid) ?? null : null),
    [entries, user]
  );

  const myRank = useMemo(
    () => (user ? entries.findIndex((e) => e.uid === user.uid) + 1 : 0),
    [entries, user]
  );

  const handleSyncScore = useCallback(async () => {
    if (!user) return;
    setSyncing(true);
    setFeedback(null);

    const safeSlots = Math.min(200, Math.max(1, Math.round(totalSlots)));
    const safeCorrect = Math.min(safeSlots, Math.max(0, Math.round(totalCorrect)));
    const safeBestLocalQuiz = Math.min(safeSlots, Math.max(safeCorrect, Math.round(bestQuizScore)));
    const safeAccuracy = Math.min(100, Math.max(0, Math.round((safeCorrect / safeSlots) * 100)));
    const safeModules = Math.min(50, Math.max(0, Math.round(completedModules)));
    const safeBank = Math.min(1000, Math.max(1, Math.round(totalBankSize)));
    const safeLabMax = Math.min(180, Math.max(1, Math.round(routerLabMax)));
    const safeLabScore = Math.min(safeLabMax, Math.max(0, Math.round(routerLabTotal)));
    const safeName = sanitizeDisplayName(customName || user.displayName || 'FTTH Learner');
    const safePhoto = sanitizePhotoUrl(user.photoURL);
    const ref = doc(db, LEADERBOARD_COLLECTION, user.uid);

    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        const prev = existingSnap.data();
        const prevBest = typeof prev.bestRoundScore === 'number' ? prev.bestRoundScore : 0;
        const prevLab = typeof prev.routerLabScore === 'number' ? prev.routerLabScore : 0;
        const nextBest = Math.min(200, Math.max(prevBest, safeBestLocalQuiz));
        const nextLab = Math.min(safeLabMax, Math.max(prevLab, safeLabScore));
        const nextCombined = nextBest + nextLab;

        await setDoc(
          ref,
          {
            uid: user.uid,
            displayName: safeName,
            photoURL: safePhoto,
            totalCorrect: safeCorrect,
            totalSlots: safeSlots,
            accuracyPct: safeAccuracy,
            completedModules: safeModules,
            bestRoundScore: nextBest,
            totalBankSize: safeBank,
            routerLabScore: nextLab,
            routerLabMax: safeLabMax,
            combinedScore: nextCombined,
            createdAt: prev.createdAt,
            updatedAt: serverTimestamp(),
          },
          { merge: false }
        );
      } else {
        await setDoc(ref, {
          uid: user.uid,
          displayName: safeName,
          photoURL: safePhoto,
          totalCorrect: safeCorrect,
          totalSlots: safeSlots,
          accuracyPct: safeAccuracy,
          completedModules: safeModules,
          bestRoundScore: safeBestLocalQuiz,
          totalBankSize: safeBank,
          routerLabScore: safeLabScore,
          routerLabMax: safeLabMax,
          combinedScore: safeBestLocalQuiz + safeLabScore,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setFeedback({
        tone: 'ok',
        text: `Synced! Quiz best ${safeBestLocalQuiz}/${safeSlots} + Router Lab ${safeLabScore}/${safeLabMax} is now live for all users.`,
      });
    } catch (error) {
      if (isQuotaError(error)) {
        setFeedback({
          tone: 'quota',
          text: 'Daily free-tier write quota exceeded. Quota resets tomorrow at midnight Pacific.',
        });
      } else {
        try {
          handleFirestoreError(error, OperationType.WRITE, `${LEADERBOARD_COLLECTION}/${user.uid}`);
        } catch {
          setFeedback({
            tone: 'err',
            text: 'Could not save your score. Make sure your Google account email is verified and try again.',
          });
        }
      }
    } finally {
      setSyncing(false);
    }
  }, [
    user,
    totalCorrect,
    bestQuizScore,
    totalSlots,
    routerLabTotal,
    routerLabMax,
    completedModules,
    totalBankSize,
    customName,
  ]);

  const handleDeleteEntry = useCallback(async () => {
    if (!user) return;
    setRemoving(true);
    setFeedback(null);
    const ref = doc(db, LEADERBOARD_COLLECTION, user.uid);
    try {
      await deleteDoc(ref);
      setConfirmRemove(false);
      setFeedback({ tone: 'ok', text: 'Your entry was removed from the shared scoreboard.' });
    } catch (error) {
      if (isQuotaError(error)) {
        setFeedback({
          tone: 'quota',
          text: 'Daily write quota exceeded. Please try again tomorrow.',
        });
      } else {
        try {
          handleFirestoreError(error, OperationType.DELETE, `${LEADERBOARD_COLLECTION}/${user.uid}`);
        } catch {
          setFeedback({ tone: 'err', text: 'Unable to remove your entry right now.' });
        }
      }
    } finally {
      setRemoving(false);
    }
  }, [user]);

  const handleExportSnapshot = () => {
    try {
      const payload = JSON.stringify(
        {
          app: 'FTTH & ISP Intern Training Hub',
          source: 'shared-leaderboard',
          exportedAt: new Date().toISOString(),
          entries: entries.map((e) => ({
            displayName: e.displayName,
            totalCorrect: e.totalCorrect,
            totalSlots: e.totalSlots,
            accuracyPct: e.accuracyPct,
            completedModules: e.completedModules,
            bestRoundScore: e.bestRoundScore,
            routerLabScore: e.routerLabScore,
            routerLabMax: e.routerLabMax,
            combinedScore: e.combinedScore,
            updatedAt:
              e.updatedAt && typeof e.updatedAt.toDate === 'function'
                ? e.updatedAt.toDate().toISOString()
                : null,
          })),
        },
        null,
        2
      );
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ftth-shared-scoreboard.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setFeedback({
        tone: 'ok',
        text: `Downloaded backup of ${entries.length} shared ${entries.length === 1 ? 'score' : 'scores'}.`,
      });
    } catch {
      setFeedback({ tone: 'err', text: 'Could not export scoreboard right now.' });
    }
  };

  const topThree = entries.slice(0, 3);

  return (
    <div className="panel-enter space-y-8">
      <section className="rounded-2xl border border-[var(--line)] bg-gradient-to-br from-[#ffffff] via-[#f0f9ff] to-[#d9effe] dark:from-[#0f1f30] dark:via-[#0f2236] dark:to-[#0c263f] p-7 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)] inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" />
              Live Shared Scoreboard · Visible to All Users Without Login
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)] mt-2.5 leading-[1.15]">
              FTTH &amp; ISP Intern Leaderboard
            </h1>
            <p className="text-base text-[var(--ink-secondary)] mt-3 leading-relaxed">
              Everyone across all phones and computers sees the live shared rankings, your Quiz
              scores, and your Router &amp; ONU Lab scores ({routerLabMax} marks total) with zero
              login needed to view. Sign in with Google only when you want to publish your own score
              so other learners can see it.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-7 pt-5 border-t border-[var(--line)]">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)]/95 px-4 py-3.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              Your Quiz Score
            </p>
            <p className="text-2xl font-bold text-[var(--ink)] tabular-nums mt-0.5">
              {totalCorrect}/{totalSlots}
            </p>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums">
              Best {bestQuizScore}/{totalSlots} · {accuracyPct}% now · {completedModules} done
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenRouterLab}
            className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)]/95 hover:border-[var(--accent-primary)] px-4 py-3.5 transition-colors cursor-pointer"
          >
            <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)] inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Your Router Lab ({deviceCount}×10)
            </p>
            <p className="text-2xl font-bold text-[var(--accent-primary)] tabular-nums mt-0.5">
              {routerLabTotal}/{routerLabMax}
            </p>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums">
              {routerLabPassedCount}/{deviceCount} perfected · Click to practice
            </p>
          </button>

          <div className="rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)]/70 px-4 py-3.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
              Your Combined Total
            </p>
            <p className="text-2xl font-bold text-[var(--accent-primary)] tabular-nums mt-0.5">
              {combinedLocalScore}/{combinedMax}
            </p>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Saved on this device · No login required
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
        {!authReady ? (
          <p className="text-sm text-[var(--ink-muted)]">Checking optional sign-in status...</p>
        ) : !user ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <h2 className="text-lg font-bold text-[var(--ink)]">
                Publish Your Score So Everyone Can See It
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                All rankings below are live and public without login. Sign in with Google only to
                post or update your display name on the shared Top 50 (your email is never shown).
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer transition-opacity"
            >
              <LogIn className="w-4 h-4" />
              {signingIn ? 'Opening Sign-In...' : 'Sign in to Publish Score'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={customName || user.displayName || 'Learner avatar'}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full border border-[var(--line)] object-cover avatar-animate"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold text-sm flex items-center justify-center">
                    {initialsOf(customName || user.displayName || 'FL')}
                  </div>
                )}
                <div>
                  <p className="text-sm font-bold text-[var(--ink)]">
                    {customName || user.displayName || 'FTTH Learner'}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                    {myEntry
                      ? `Ranked #${myRank} · Best total ${myEntry.combinedScore}/${myEntry.totalSlots + myEntry.routerLabMax}`
                      : 'Not on the shared scoreboard yet — press Sync My Score to post your entry'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {myEntry && !confirmRemove && (
                  <button
                    type="button"
                    onClick={() => setConfirmRemove(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--ink-secondary)] hover:text-red-600 hover:border-red-300 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove Entry
                  </button>
                )}
                {confirmRemove && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/40 text-xs">
                    <span className="text-red-700 dark:text-red-300 font-medium">Remove score?</span>
                    <button
                      type="button"
                      onClick={handleDeleteEntry}
                      disabled={removing}
                      className="px-2 py-1 rounded bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer"
                    >
                      {removing ? 'Removing...' : 'Yes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemove(false)}
                      className="px-2 py-1 rounded border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--line)] flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <label
                  htmlFor="leaderboard-display-name"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Public Display Name (max {MAX_DISPLAY_NAME} chars)
                </label>
                <input
                  id="leaderboard-display-name"
                  type="text"
                  maxLength={MAX_DISPLAY_NAME}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Enter your name or nickname"
                  className="w-full px-3.5 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <button
                type="button"
                onClick={handleSyncScore}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer transition-opacity"
              >
                {syncing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <UploadCloud className="w-4 h-4" />
                )}
                {syncing ? 'Syncing...' : `Sync My Score (${combinedLocalScore}/${combinedMax})`}
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 text-sm flex items-start gap-2.5 ${
              feedback.tone === 'ok'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
            }`}
          >
            {feedback.tone === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            )}
            <div className="space-y-1">
              <p>{feedback.text}</p>
              {feedback.tone === 'quota' && (
                <a
                  href={getUpgradeConsoleUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-xs font-medium"
                >
                  View database quota in Firebase Console
                </a>
              )}
            </div>
          </div>
        )}
      </section>

      {errorMsg && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!loading && topThree.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry, idx) => {
            const isFirst = idx === 0;
            const isSecond = idx === 1;
            const Icon = isFirst ? Crown : Medal;
            const accentClass = isFirst
              ? 'border-amber-400 bg-gradient-to-b from-amber-50/90 to-[var(--surface)] dark:from-amber-950/30'
              : isSecond
                ? 'border-slate-300 bg-gradient-to-b from-slate-50/90 to-[var(--surface)] dark:border-slate-600 dark:from-slate-800/40'
                : 'border-orange-300 bg-gradient-to-b from-orange-50/80 to-[var(--surface)] dark:border-orange-800 dark:from-orange-950/25';
            const badgeColor = isFirst
              ? 'text-amber-600 dark:text-amber-400'
              : isSecond
                ? 'text-slate-600 dark:text-slate-300'
                : 'text-orange-600 dark:text-orange-400';

            return (
              <div
                key={entry.uid}
                className={`rounded-2xl border p-5 flex flex-col items-center text-center gap-3 ${accentClass}`}
              >
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase ${badgeColor}`}
                >
                  <Icon className="w-4 h-4" />
                  <span>Rank #{idx + 1}</span>
                </div>
                {entry.photoURL ? (
                  <img
                    src={entry.photoURL}
                    alt={entry.displayName}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full border-2 border-[var(--line)] object-cover avatar-animate"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold text-lg flex items-center justify-center">
                    {initialsOf(entry.displayName)}
                  </div>
                )}
                <div>
                  <p className="font-bold text-[var(--ink)] text-base leading-snug">
                    {entry.displayName}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                    {entry.completedModules} modules completed
                  </p>
                </div>
                <div className="w-full pt-3 border-t border-[var(--line)] flex items-center justify-around">
                  <div>
                    <p className="text-xl font-bold text-[var(--accent-primary)] tabular-nums">
                      {entry.combinedScore}/{entry.totalSlots + entry.routerLabMax}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">Total</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-[var(--ink)] tabular-nums">
                      {entry.bestRoundScore}/{entry.totalSlots}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">Quiz Best</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-[var(--ink)] tabular-nums">
                      {entry.routerLabScore}/{entry.routerLabMax}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">Router Lab</p>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--ink)]">Top 50 Shared Rankings (Live)</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Sorted by combined best score (Quiz + Router Lab), then quiz best and latest accuracy.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={entries.length === 0}
              onClick={handleExportSnapshot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-xs font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] disabled:opacity-45 cursor-pointer disabled:cursor-default transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export Backup
            </button>
            <span className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">
              {entries.length} {entries.length === 1 ? 'player' : 'players'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--ink-muted)]">
            Loading live shared scoreboard...
          </div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Trophy className="w-8 h-8 text-[var(--accent-primary)] mx-auto opacity-75" />
            <p className="text-base font-bold text-[var(--ink)]">Be the first on the board!</p>
            <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
              Your local scores ({totalCorrect}/{totalSlots} Quiz · {routerLabTotal}/{routerLabMax}{' '}
              Router Lab) are saved automatically. Sign in above whenever you want to publish them
              for everyone to see!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={onStartQuiz}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer transition-colors"
              >
                Go to Module 1 Quiz
              </button>
              <button
                type="button"
                onClick={onOpenRouterLab}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 cursor-pointer transition-opacity"
              >
                Open Router Lab ({routerLabMax} Marks)
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--surface-muted)]/60 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="py-3 px-4 w-16">Rank</th>
                  <th className="py-3 px-4">Learner</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Quiz Best</th>
                  <th className="py-3 px-4 text-right">Router Lab</th>
                  <th className="py-3 px-4 text-right hidden sm:table-cell">Modules</th>
                  <th className="py-3 px-4 text-right hidden md:table-cell">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-sm">
                {entries.map((entry, idx) => {
                  const isMe = user?.uid === entry.uid;
                  return (
                    <tr
                      key={entry.uid}
                      className={
                        isMe
                          ? 'bg-[var(--accent-primary-soft)]/55 font-medium'
                          : 'hover:bg-[var(--surface-muted)]/35 transition-colors'
                      }
                    >
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[var(--ink)]">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {entry.photoURL ? (
                            <img
                              src={entry.photoURL}
                              alt={entry.displayName}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full border border-[var(--line)] object-cover shrink-0 avatar-animate"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold text-xs flex items-center justify-center shrink-0">
                              {initialsOf(entry.displayName)}
                            </div>
                          )}
                          <span className="text-[var(--ink)] truncate max-w-[200px]">
                            {entry.displayName}
                            {isMe && (
                              <span className="ml-2 text-[11px] font-mono text-[var(--accent-primary)]">
                                (You)
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[var(--accent-primary)] tabular-nums">
                        {entry.combinedScore}/{entry.totalSlots + entry.routerLabMax}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                        {entry.bestRoundScore}/{entry.totalSlots}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                        {entry.routerLabScore}/{entry.routerLabMax}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[var(--ink-secondary)] tabular-nums hidden sm:table-cell">
                        {entry.completedModules}
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-[var(--ink-muted)] hidden md:table-cell">
                        {formatUpdatedDate(entry.updatedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
