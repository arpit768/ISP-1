import { AlertTriangle, ArrowRight, Award, BookOpen, Info, Megaphone, RefreshCw, Trophy } from 'lucide-react';
import { CustomVisual } from './DiagramVisuals';
import { MARKS_PER_ROUTER, ROUTER_PROFILES_COUNT } from './RouterConfigSimulator';
import type { AnnouncementRecord, StudyNoteRecord } from '../types/cms';
import { sanitizeMediaUrl } from '../types/cms';
import type { ActiveModuleQuiz, ModuleGroupId, TrainingModule } from '../types/training';

interface OverviewHubProps {
  modules: TrainingModule[];
  quizzes: Record<string, ActiveModuleQuiz>;
  searchQuery: string;
  onSelectModule: (id: string) => void;
  onSelectStudy: (id: string) => void;
  onOpenLeaderboard: () => void;
  onShuffleAll: () => void;
  totalCorrect: number;
  bestQuizScore: number;
  totalSlots: number;
  totalBankSize: number;
  routerLabTotal: number;
  routerLabMax: number;
  hubTitle?: string;
  hubSubtitle?: string;
  announcements?: AnnouncementRecord[];
  customStudyNotes?: StudyNoteRecord[];
}

const GROUP_ORDER: { id: ModuleGroupId; label: string; description: string }[] = [
  {
    id: 'core',
    label: 'Core FTTH Foundations',
    description: 'End-to-end fiber signal flow, home routers, connection modes, PPPoE, and BNG/BRAS.',
  },
  {
    id: 'hardware',
    label: 'Hardware, Optics & Field Guides',
    description: 'DHCP/DNS/NAT, SFP transceivers, patch cords, connectors, jacket colors, and the Media Converter & SFP field guide.',
  },
  {
    id: 'operations',
    label: 'L1 / L2 Operations, OLTs & Router Setup',
    description: 'OSI layers, alarms, CLI diagnostics, OLTs, router diagrams (Mod 13), MikroTik v7 + WinBox 4 (Mod 14), config simulator + 42U rack (Mod 15), and brand-by-brand ONU logins & setup (Mod 16).',
  },
];

export function OverviewHub({
  modules,
  quizzes,
  searchQuery,
  onSelectModule,
  onSelectStudy,
  onOpenLeaderboard,
  onShuffleAll,
  totalCorrect,
  bestQuizScore,
  totalSlots,
  totalBankSize,
  routerLabTotal,
  routerLabMax,
  hubTitle,
  hubSubtitle,
  announcements = [],
  customStudyNotes = [],
}: OverviewHubProps) {
  const activeAnnouncements = announcements.filter((a) => a.active);
  const q = searchQuery.trim().toLowerCase();
  const visibleModules = q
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

  return (
    <div className="panel-enter space-y-10">
      {activeAnnouncements.length > 0 && (
        <section aria-label="Announcements" className="space-y-3">
          {activeAnnouncements.map((item) => {
            const safeImg = sanitizeMediaUrl(item.imageUrl);
            const toneClasses =
              item.tone === 'warning'
                ? 'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-800 dark:bg-amber-950/35 dark:text-amber-100'
                : item.tone === 'important'
                  ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary-soft)]/80 text-[var(--ink)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]';
            const ToneIcon =
              item.tone === 'warning' ? AlertTriangle : item.tone === 'important' ? Megaphone : Info;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 flex flex-col sm:flex-row gap-4 items-start ${toneClasses}`}
              >
                <ToneIcon className="w-5 h-5 shrink-0 mt-0.5 text-[var(--accent-primary)]" />
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs font-mono uppercase tracking-wider opacity-75">
                    {item.pinned ? 'Pinned Notice' : 'Announcement'}
                  </p>
                  <h2 className="text-base font-bold leading-snug">{item.title}</h2>
                  <p className="text-sm opacity-90 leading-relaxed">{item.message}</p>
                </div>
                {safeImg && (
                  <div className="img-frame w-full sm:w-44 h-28 rounded-xl border border-[var(--line)] shrink-0 overflow-hidden bg-[var(--surface-muted)]">
                    <img
                      src={safeImg}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover banner-img-animate"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      <section className="rounded-2xl border border-[var(--line)] bg-gradient-to-br from-[#ffffff] via-[#f0f9ff] to-[#d9effe] dark:from-[#0f1f30] dark:via-[#0f2236] dark:to-[#0c263f] p-7 sm:p-9">
        <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)]">
          Unified Onboarding · HTML Hub + All 3 PDF Field Guides
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)] mt-2.5 max-w-2xl leading-[1.15]">
          {hubTitle?.trim() || 'FTTH & ISP Intern Training Hub'}
        </h1>
        <p className="text-base text-[var(--ink-secondary)] mt-4 max-w-2xl leading-relaxed">
          {hubSubtitle?.trim() ||
            `Everything a new L1/L2 intern or field technician needs in plain English — combining the FTTH & ISP web hub, FTTH Network Training Guide PDF, Media Converters & SFP Field Guide PDF, OLT provisioning deep-dive, simple wiring diagrams for all 8 router types (Mod 13), MikroTik RouterOS v7 & WinBox 4 walkthrough (Mod 14), an interactive simulator & 42U ISP server rack (Mod 15), all-brand ONU logins & setup guides (Mod 16), and a ${totalBankSize}-question randomized MCQ bank with a live scoreboard.`}
        </p>

        <div className="flex flex-wrap items-center gap-3 mt-6">
          <button
            type="button"
            onClick={() => onSelectModule('mod1')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            Start Module 1
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectModule('router-lab')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--surface)] text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <Award className="w-4 h-4" />
            Final Router Lab ({routerLabTotal}/{routerLabMax})
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <Trophy className="w-4 h-4" />
            Live Scoreboard
          </button>
          <button
            type="button"
            onClick={onShuffleAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <RefreshCw className="w-4 h-4" />
            Shuffle All Quizzes
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-5 mt-8 pt-6 border-t border-[var(--line)]">
          <div>
            <p className="text-2xl font-bold text-[var(--ink)] tabular-nums">{modules.length}</p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">Complete Modules</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[var(--ink)] tabular-nums">{totalBankSize}</p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">Unique MCQ Pool</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[var(--ink)] tabular-nums">
              {totalCorrect}/{totalSlots}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Quiz Score (Best {bestQuizScore}/{totalSlots})
            </p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[var(--ink)] tabular-nums">
              {routerLabTotal}/{routerLabMax}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Router Lab ({ROUTER_PROFILES_COUNT}×{MARKS_PER_ROUTER})
            </p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[var(--accent-primary)] tabular-nums">
              {combinedTotal}/{combinedMax}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">Total Score (No Login)</p>
          </div>
        </div>
      </section>

      {GROUP_ORDER.map((group) => {
        const items = visibleModules.filter((m) => m.group === group.id);
        if (items.length === 0) return null;

        return (
          <section key={group.id} className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[var(--line)]">
              <h2 className="text-xl font-bold text-[var(--ink)]">{group.label}</h2>
              <p className="text-sm text-[var(--ink-muted)]">{group.description}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map((m) => {
                const qState = quizzes[m.id];
                const correct = qState
                  ? qState.questions.reduce(
                      (sum, item, i) => sum + (qState.answers[i] === item.correctIndex ? 1 : 0),
                      0
                    )
                  : 0;
                const answered = qState ? Object.keys(qState.answers).length : 0;
                const total = qState ? qState.questions.length : 4;

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectModule(m.id)}
                    className="group text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 study-node flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--ink-muted)] mb-2">
                        <span className="tabular-nums">
                          MODULE {String(m.number).padStart(2, '0')} · {m.readTime}
                        </span>
                        <span
                          className={`tabular-nums ${
                            answered === total && correct === total
                              ? 'text-[var(--good)] font-semibold'
                              : ''
                          }`}
                        >
                          {answered > 0 ? `Score ${correct}/${total}` : `Round ${qState?.round ?? 1}`}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[var(--ink)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                        {m.title}
                      </h3>
                      <p className="text-sm text-[var(--ink-secondary)] mt-2 leading-relaxed">
                        {m.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[var(--line)]">
                      <span className="text-xs text-[var(--ink-muted)] truncate">
                        {m.sourceNote}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      {visibleModules.length === 0 && (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-8 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">
            No modules match &ldquo;{searchQuery}&rdquo;. Try searching for GPON, PPPoE, SFP, BiDi,
            APC, or CLI.
          </p>
        </div>
      )}

      <section className="rounded-2xl border border-[var(--accent-primary)]/35 bg-gradient-to-r from-[#ffffff] via-[#f0f9ff] to-[#e0f2fe] dark:from-[#0f1f30] dark:via-[#0f2236] dark:to-[#0c263f] p-6 sm:p-7 flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)] font-semibold inline-flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" />
            End of Modules · Practical Exam ({routerLabMax} Marks)
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--ink)]">
            Final Router Configuring Simulator
          </h2>
          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            Configure all {ROUTER_PROFILES_COUNT} routers — Home Wi-Fi, ISP/BD-COM ONU, MikroTik
            7A/7B/7C, AP Mode, Mesh Wi-Fi, and Business Dual-WAN. Earn{' '}
            <strong className="text-[var(--ink)]">{MARKS_PER_ROUTER} marks per router</strong> with
            instant diagnostics and saved local scoring without login.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-center min-w-[116px]">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              Lab Score
            </p>
            <p className="text-xl font-bold text-[var(--accent-primary)] tabular-nums">
              {routerLabTotal}/{routerLabMax}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectModule('router-lab')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Open Final Lab
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {customStudyNotes.length > 0 && (
        <section className="space-y-4 pt-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[var(--line)]">
            <h2 className="text-xl font-bold text-[var(--ink)]">
              Trainer Study Notes &amp; Quick References
            </h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Added by the training team — click any note to open the summary drawer.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {customStudyNotes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => onSelectStudy(note.id)}
                className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 study-node cursor-pointer space-y-1.5"
              >
                <p className="text-xs font-mono text-[var(--accent-primary)] inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  {note.category}
                </p>
                <h3 className="text-sm font-bold text-[var(--ink)]">{note.title}</h3>
                <p className="text-xs text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                  {note.plainSummary}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4 pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[var(--line)]">
          <h2 className="text-xl font-bold text-[var(--ink)]">
            Complete 42U ISP Server Rack (Inside the POP)
          </h2>
          <p className="text-sm text-[var(--ink-muted)]">
            From top cooling fans and Core Router down to the OLT, ODF, PDU, and UPS battery bank — click any bay for details.
          </p>
        </div>
        <CustomVisual visualId="isp-server-rack-detailed" onSelectStudy={onSelectStudy} />
      </section>
    </div>
  );
}
