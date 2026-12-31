import { ArrowLeft, ArrowRight, Award, Trophy } from 'lucide-react';
import {
  MARKS_PER_ROUTER,
  ROUTER_PROFILES,
  ROUTER_PROFILES_COUNT,
  RouterConfigSimulator,
  TOTAL_ROUTER_LAB_MARKS,
  type RouterProfileId,
} from './RouterConfigSimulator';

interface RouterLabViewProps {
  routerScores: Record<RouterProfileId, number>;
  onSaveRouterScore: (id: RouterProfileId, score: number) => void;
  onResetRouterScores: () => void;
  bestQuizScore: number;
  totalQuizSlots: number;
  onNavigateModule: (viewId: string) => void;
}

export function RouterLabView({
  routerScores,
  onSaveRouterScore,
  onResetRouterScores,
  bestQuizScore,
  totalQuizSlots,
  onNavigateModule,
}: RouterLabViewProps) {
  const routerLabTotal = ROUTER_PROFILES.reduce((sum, p) => sum + (routerScores[p.id] ?? 0), 0);
  const passedCount = ROUTER_PROFILES.filter(
    (p) => (routerScores[p.id] ?? 0) === MARKS_PER_ROUTER
  ).length;
  const combinedTotal = bestQuizScore + routerLabTotal;
  const combinedMax = totalQuizSlots + TOTAL_ROUTER_LAB_MARKS;

  return (
    <article className="panel-enter space-y-8">
      <header className="rounded-2xl border border-[var(--line)] bg-gradient-to-br from-[#ffffff] via-[#f0f9ff] to-[#d9effe] dark:from-[#0f1f30] dark:via-[#0f2236] dark:to-[#0c263f] p-7 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)] inline-flex items-center gap-1.5 font-semibold">
              <Award className="w-3.5 h-3.5" />
              Final Practical Lab · {ROUTER_PROFILES_COUNT} Routers &amp; ONUs × {MARKS_PER_ROUTER} Marks
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--ink)] mt-2.5 leading-[1.15]">
              Router &amp; ONU Configuration Simulator
            </h1>
            <p className="text-base text-[var(--ink-secondary)] mt-3 leading-relaxed">
              Practice on working interfaces for all {ROUTER_PROFILES_COUNT} devices — the 8 core
              routers (including MikroTik WinBox 4) plus all 10 Module 16 brand-by-brand ONU web UIs
              with their real default login screens. Each device awards{' '}
              <strong className="text-[var(--ink)]">{MARKS_PER_ROUTER} marks</strong> when every
              check passes — for{' '}
              <strong className="text-[var(--ink)]">{TOTAL_ROUTER_LAB_MARKS} marks total</strong>.
              Your scores save automatically on this device without needing to sign in.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateModule('leaderboard')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--surface)] text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer no-print"
          >
            <Trophy className="w-4 h-4" />
            Live Scoreboard
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-7 pt-5 border-t border-[var(--line)]">
          <div>
            <p className="text-2xl font-bold text-[var(--accent-primary)] tabular-nums">
              {routerLabTotal}/{TOTAL_ROUTER_LAB_MARKS}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">Router Lab Score</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[var(--ink)] tabular-nums">
              {passedCount}/{ROUTER_PROFILES_COUNT}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">Devices at 10/10</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[var(--ink)] tabular-nums">
              {bestQuizScore}/{totalQuizSlots}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">Best Quiz Score</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[var(--good)] tabular-nums">
              {combinedTotal}/{combinedMax}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">Combined Total</p>
          </div>
        </div>
      </header>

      <RouterConfigSimulator
        savedScores={routerScores}
        onSaveRouterScore={onSaveRouterScore}
        onResetAllScores={onResetRouterScores}
      />

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <div className="px-5 py-3.5 bg-[var(--surface-muted)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--ink)]">
            Mark Breakdown — All {ROUTER_PROFILES_COUNT} Routers &amp; ONUs ({MARKS_PER_ROUTER} Marks Each)
          </h2>
          <span className="text-xs font-mono font-semibold text-[var(--accent-primary)] tabular-nums">
            Total: {routerLabTotal} / {TOTAL_ROUTER_LAB_MARKS}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:gap-px bg-[var(--line)]">
          {ROUTER_PROFILES.map((p, idx) => {
            const mark = routerScores[p.id] ?? 0;
            const statusTone =
              mark === MARKS_PER_ROUTER
                ? 'text-[var(--good)]'
                : mark > 0
                ? 'text-[var(--accent-java)]'
                : 'text-[var(--ink-muted)]';
            return (
              <div key={p.id} className="bg-[var(--surface)] px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums">
                    LAB {idx + 1}
                  </p>
                  <p className="text-sm font-semibold text-[var(--ink)] truncate">{p.short}</p>
                </div>
                <span className={`font-mono text-sm font-bold tabular-nums shrink-0 ${statusTone}`}>
                  {mark}/{MARKS_PER_ROUTER}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <nav
        aria-label="Final lab navigation"
        className="pt-6 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3 no-print"
      >
        <button
          type="button"
          onClick={() => onNavigateModule('mod16')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            <span className="text-[var(--ink-muted)] mr-1">Prev:</span>
            Module 16 · Brand ONU Logins
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('leaderboard')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 cursor-pointer transition-opacity"
        >
          <span>View Live Scoreboard ({combinedTotal}/{combinedMax})</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </nav>
    </article>
  );
}
