import { Award, BookOpen, Home, Moon, Printer, Search, Sun, Trophy, X } from 'lucide-react';
import type { ActiveModuleQuiz, ModuleGroupId, TrainingModule } from '../types/training';

interface SidebarProps {
  modules: TrainingModule[];
  activeView: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectView: (viewId: string) => void;
  quizzes: Record<string, ActiveModuleQuiz>;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  totalCorrect: number;
  bestQuizScore: number;
  totalSlots: number;
  routerLabTotal: number;
  routerLabMax: number;
}

const GROUPS: { id: ModuleGroupId; label: string }[] = [
  { id: 'core', label: 'Core FTTH Foundations' },
  { id: 'hardware', label: 'Hardware, Optics & Field Guides' },
  { id: 'operations', label: 'Operations, OLTs & Routers' },
];

export function Sidebar({
  modules,
  activeView,
  searchQuery,
  onSearchChange,
  onSelectView,
  quizzes,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
  totalCorrect,
  bestQuizScore,
  totalSlots,
  routerLabTotal,
  routerLabMax,
}: SidebarProps) {
  const q = searchQuery.trim().toLowerCase();
  const filteredModules = q
    ? modules.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.shortTitle.toLowerCase().includes(q) ||
          m.summary.toLowerCase().includes(q) ||
          m.keywords.toLowerCase().includes(q)
      )
    : modules;

  const combinedMax = totalSlots + routerLabMax;
  const combinedTotal = bestQuizScore + routerLabTotal;
  const progressPct = combinedMax > 0 ? Math.round((combinedTotal / combinedMax) * 100) : 0;

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-950/45 lg:hidden cursor-pointer no-print"
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 h-screen w-[276px] bg-[var(--surface)] border-r border-[var(--line)] flex flex-col transition-transform duration-200 lg:translate-x-0 no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 pt-5 pb-4 border-b border-[var(--line)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onSelectView('overview');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-lg"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-[var(--ink)] leading-tight">
                FTTH Intern Hub
              </p>
              <p className="text-[11px] font-mono text-[var(--ink-muted)] leading-tight mt-0.5">
                L1/L2 &amp; Field Guide
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg border border-[var(--line)] text-[var(--ink-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-[var(--line)]">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search OLT, MikroTik, SFP, dBm..."
              aria-label="Search training modules"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5" aria-label="Training modules">
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectView('overview');
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeView === 'overview'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Overview &amp; Hub</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectView('leaderboard');
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeView === 'leaderboard'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Trophy className="w-4 h-4 shrink-0" />
              <span>Live Scoreboard</span>
            </button>
          </div>

          {GROUPS.map((group) => {
            const items = filteredModules.filter((m) => m.group === group.id);
            if (items.length === 0) return null;

            return (
              <div key={group.id}>
                <p className="px-3 mb-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {items.map((m) => {
                    const isActive = activeView === m.id;
                    const qState = quizzes[m.id];
                    const correct = qState
                      ? qState.questions.reduce(
                          (acc, item, i) => acc + (qState.answers[i] === item.correctIndex ? 1 : 0),
                          0
                        )
                      : 0;
                    const total = qState ? qState.questions.length : 4;
                    const answered = qState ? Object.keys(qState.answers).length : 0;

                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onSelectView(m.id);
                          onCloseMobile();
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <span className="font-mono text-[11px] tabular-nums w-5 shrink-0 opacity-75">
                          {String(m.number).padStart(2, '0')}
                        </span>
                        <span className="flex-1 truncate">{m.shortTitle}</span>
                        {answered > 0 && (
                          <span
                            className={`font-mono text-[11px] tabular-nums shrink-0 ${
                              correct === total
                                ? 'text-[var(--good)]'
                                : 'text-[var(--ink-muted)]'
                            }`}
                          >
                            {correct}/{total}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {filteredModules.length === 0 && (
            <p className="px-3 text-sm text-[var(--ink-muted)]">
              No modules match &ldquo;{searchQuery}&rdquo;.
            </p>
          )}

          <div>
            <p className="px-3 mb-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              Final Practical Lab
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectView('router-lab');
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm transition-colors cursor-pointer ${
                activeView === 'router-lab'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Award className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
              <span className="flex-1 truncate">Router Config Lab</span>
              <span
                className={`font-mono text-[11px] tabular-nums shrink-0 ${
                  routerLabTotal === routerLabMax
                    ? 'text-[var(--good)] font-semibold'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {routerLabTotal}/{routerLabMax}
              </span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-[var(--line)] space-y-3 bg-[var(--surface)]">
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--ink-muted)]">Quiz (now / best)</span>
              <span className="font-mono font-medium text-[var(--ink)] tabular-nums">
                {totalCorrect}/{totalSlots} · {bestQuizScore}/{totalSlots}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--ink-muted)]">
                Router Lab ({Math.round(routerLabMax / 10)}×10)
              </span>
              <span className="font-mono font-medium text-[var(--ink)] tabular-nums">
                {routerLabTotal}/{routerLabMax}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-[var(--line)]">
              <span className="font-semibold text-[var(--ink)]">Total Score</span>
              <span className="font-mono font-bold text-[var(--accent-primary)] tabular-nums">
                {combinedTotal}/{combinedMax} ({progressPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer transition-colors"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5" /> Dark Mode
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5" /> Light Mode
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print current guide"
              className="p-2 rounded-lg border border-[var(--line)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
