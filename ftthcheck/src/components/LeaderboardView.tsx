import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Crown,
  Download,
  Medal,
  Save,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import {
  clearLocalLeaderboard,
  deleteLocalEntry,
  exportLeaderboardJson,
  importLeaderboardJson,
  initialsOf,
  MAX_DISPLAY_NAME,
  readLocalLeaderboard,
  readStoredPlayerName,
  upsertLocalScore,
  type LocalLeaderboardEntry,
} from '../utils/localScoreboard';

interface LeaderboardViewProps {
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

function formatUpdatedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  try {
    return date.toLocaleDateString(undefined, {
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
  const [entries, setEntries] = useState<LocalLeaderboardEntry[]>(() => readLocalLeaderboard());
  const [playerName, setPlayerName] = useState<string>(() => readStoredPlayerName());
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const accuracyPct =
    totalSlots > 0 ? Math.min(100, Math.max(0, Math.round((totalCorrect / totalSlots) * 100))) : 0;
  const combinedLocalScore = bestQuizScore + routerLabTotal;
  const combinedMax = totalSlots + routerLabMax;
  const deviceCount = Math.round(routerLabMax / 10);

  const currentRank = useMemo(() => {
    const trimmed = playerName.trim().toLowerCase();
    if (trimmed) {
      const idx = entries.findIndex((e) => e.displayName.toLowerCase() === trimmed);
      if (idx >= 0) return idx + 1;
    }
    if (lastSavedId) {
      const idx = entries.findIndex((e) => e.id === lastSavedId);
      if (idx >= 0) return idx + 1;
    }
    return 0;
  }, [entries, playerName, lastSavedId]);

  const handleSaveScore = (e?: React.FormEvent) => {
    e?.preventDefault();
    const res = upsertLocalScore(entries, {
      displayName: playerName || 'FTTH Learner',
      totalCorrect,
      totalSlots,
      completedModules,
      bestRoundScore: bestQuizScore,
      totalBankSize,
      routerLabScore: routerLabTotal,
      routerLabMax,
    });
    setEntries(res.entries);
    setPlayerName(res.savedEntry.displayName);
    setLastSavedId(res.savedEntry.id);
    setFeedback({
      tone: 'ok',
      text: res.isUpdate
        ? `Updated ${res.savedEntry.displayName}! Best total is ${res.savedEntry.combinedScore}/${combinedMax}.`
        : `Saved ${res.savedEntry.displayName} to the local scoreboard (${res.savedEntry.combinedScore}/${combinedMax}).`,
    });
  };

  const handleDeleteEntry = (id: string, name: string) => {
    const next = deleteLocalEntry(entries, id);
    setEntries(next);
    setConfirmDeleteId(null);
    if (lastSavedId === id) setLastSavedId(null);
    setFeedback({ tone: 'ok', text: `Removed "${name}" from the local scoreboard.` });
  };

  const handleClearBoard = () => {
    setEntries(clearLocalLeaderboard());
    setConfirmClear(false);
    setConfirmDeleteId(null);
    setLastSavedId(null);
    setFeedback({ tone: 'ok', text: 'Cleared all saved entries from the local scoreboard.' });
  };

  const handleExport = () => {
    try {
      const json = exportLeaderboardJson(entries);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ftth-scoreboard-backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setFeedback({
        tone: 'ok',
        text: `Exported ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} to ftth-scoreboard-backup.json.`,
      });
    } catch {
      setFeedback({ tone: 'err', text: 'Could not export scoreboard backup right now.' });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = importLeaderboardJson(text, entries);
      setEntries(res.entries);
      setFeedback({
        tone: 'ok',
        text: `Imported ${res.importedCount} ${res.importedCount === 1 ? 'entry' : 'entries'} into the local scoreboard.`,
      });
    } catch {
      setFeedback({
        tone: 'err',
        text: 'Could not read that file. Choose a valid JSON backup exported from this scoreboard.',
      });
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
              Local Scoreboard · Works Offline &amp; on Vercel
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)] mt-2.5 leading-[1.15]">
              FTTH &amp; ISP Intern Leaderboard
            </h1>
            <p className="text-base text-[var(--ink-secondary)] mt-3 leading-relaxed">
              Everything is stored locally in your browser — no login, API keys, or external
              database required. View Quiz scores, Router &amp; ONU Lab scores ({routerLabMax} marks
              total), save multiple learner scores, and export/import JSON backups anytime.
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
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums">
              {currentRank > 0
                ? `Currently ranked #${currentRank} on this device`
                : 'Saved locally · No login required'}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
        <form onSubmit={handleSaveScore} className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label
              htmlFor="leaderboard-display-name"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
            >
              Learner Name (max {MAX_DISPLAY_NAME} chars — save again with the same name to update)
            </label>
            <input
              id="leaderboard-display-name"
              type="text"
              maxLength={MAX_DISPLAY_NAME}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Enter your name or nickname"
              className="w-full px-3.5 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 cursor-pointer transition-opacity"
          >
            <Save className="w-4 h-4" />
            Save Score ({combinedLocalScore}/{combinedMax})
          </button>
        </form>

        <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-[var(--ink-muted)]">
            Backup or move saved rankings between browsers using JSON export &amp; import.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--canvas)] font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <button
              type="button"
              disabled={entries.length === 0}
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--canvas)] font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] disabled:opacity-45 cursor-pointer disabled:cursor-default transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            {entries.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] font-medium text-[var(--ink-secondary)] hover:text-red-600 hover:border-red-300 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Board
              </button>
            )}
            {confirmClear && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/40">
                <span className="text-red-700 dark:text-red-300 font-medium">Clear all?</span>
                <button
                  type="button"
                  onClick={handleClearBoard}
                  className="px-2 py-0.5 rounded bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-0.5 rounded border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2.5 ${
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
            <p>{feedback.text}</p>
          </div>
        )}
      </section>

      {topThree.length > 0 && (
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
                key={entry.id}
                className={`rounded-2xl border p-5 flex flex-col items-center text-center gap-3 ${accentClass}`}
              >
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase ${badgeColor}`}
                >
                  <Icon className="w-4 h-4" />
                  <span>Rank #{idx + 1}</span>
                </div>
                <div className="w-14 h-14 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold text-lg flex items-center justify-center">
                  {initialsOf(entry.displayName)}
                </div>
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
            <h2 className="text-lg font-bold text-[var(--ink)]">Top 50 Rankings (Local Browser)</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Sorted by combined best score (Quiz + Router Lab), then quiz best and latest accuracy.
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">
            {entries.length} {entries.length === 1 ? 'player' : 'players'}
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Trophy className="w-8 h-8 text-[var(--accent-primary)] mx-auto opacity-75" />
            <p className="text-base font-bold text-[var(--ink)]">Be the first on the board!</p>
            <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
              Your local scores ({totalCorrect}/{totalSlots} Quiz · {routerLabTotal}/{routerLabMax}{' '}
              Router Lab) are tracked automatically. Type your name above and click Save Score to
              add yourself to the scoreboard!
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
                  <th className="py-3 px-4 w-24 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-sm">
                {entries.map((entry, idx) => {
                  const isHighlighted =
                    lastSavedId === entry.id ||
                    (playerName.trim().length > 0 &&
                      entry.displayName.toLowerCase() === playerName.trim().toLowerCase());
                  return (
                    <tr
                      key={entry.id}
                      className={
                        isHighlighted
                          ? 'bg-[var(--accent-primary-soft)]/55 font-medium'
                          : 'hover:bg-[var(--surface-muted)]/35 transition-colors'
                      }
                    >
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[var(--ink)]">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold text-xs flex items-center justify-center shrink-0">
                            {initialsOf(entry.displayName)}
                          </div>
                          <span className="text-[var(--ink)] truncate max-w-[200px]">
                            {entry.displayName}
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
                      <td className="py-3 px-4 text-right">
                        {confirmDeleteId === entry.id ? (
                          <div className="inline-flex items-center gap-1 text-xs">
                            <button
                              type="button"
                              onClick={() => handleDeleteEntry(entry.id, entry.displayName)}
                              className="px-2 py-0.5 rounded bg-red-600 text-white font-semibold cursor-pointer"
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-0.5 rounded border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(entry.id)}
                            aria-label={`Remove ${entry.displayName}`}
                            className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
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
