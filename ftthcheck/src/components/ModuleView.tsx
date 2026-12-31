import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Info,
  Lightbulb,
  MousePointerClick,
  ShieldAlert,
} from 'lucide-react';
import { CustomVisual, ZoomableFigure } from './DiagramVisuals';
import { QuizEngine } from './QuizEngine';
import { TOTAL_ROUTER_LAB_MARKS, type RouterProfileId } from './RouterConfigSimulator';
import type { ActiveModuleQuiz, FlowNodeItem, TrainingModule } from '../types/training';

interface ModuleViewProps {
  module: TrainingModule;
  prevModule: TrainingModule | null;
  nextModule: TrainingModule | null;
  quiz: ActiveModuleQuiz;
  routerScores?: Record<RouterProfileId, number>;
  onSaveRouterScore?: (id: RouterProfileId, score: number) => void;
  onResetRouterScores?: () => void;
  onSelectStudy: (studyId: string) => void;
  onNavigateModule: (moduleId: string) => void;
  onAnswerQuiz: (questionIndex: number, optionIndex: number) => void;
  onResetQuiz: () => void;
}

function getToneClasses(tone?: FlowNodeItem['tone']): string {
  switch (tone) {
    case 'primary':
      return 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary-soft)]';
    case 'teal':
      return 'border-[var(--accent-py)]/45 bg-[var(--accent-py-soft)]';
    case 'amber':
      return 'border-[var(--accent-java)]/45 bg-[var(--accent-java-soft)]';
    default:
      return 'border-[var(--line)] bg-[var(--surface)]';
  }
}

function getGroupAccent(group: TrainingModule['group']): string {
  switch (group) {
    case 'core':
      return 'text-[var(--accent-primary)]';
    case 'hardware':
      return 'text-[var(--accent-py)]';
    case 'operations':
      return 'text-[var(--accent-java)]';
  }
}

export function ModuleView({
  module,
  prevModule,
  nextModule,
  quiz,
  routerScores,
  onSaveRouterScore,
  onResetRouterScores,
  onSelectStudy,
  onNavigateModule,
  onAnswerQuiz,
  onResetQuiz,
}: ModuleViewProps) {
  return (
    <article className="panel-enter space-y-10">
      <header className="rounded-2xl border border-[var(--line)] bg-gradient-to-br from-[#ffffff] via-[#f0f9ff] to-[#d9effe] dark:from-[#0f1f30] dark:via-[#0f2236] dark:to-[#0c263f] p-7 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono uppercase tracking-wider mb-3">
          <span className={getGroupAccent(module.group)}>
            Module {String(module.number).padStart(2, '0')} · {module.groupLabel}
          </span>
          <span className="text-[var(--ink-muted)]">{module.readTime}</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--ink)] leading-[1.15]">
          {module.title}
        </h1>
        <p className="text-base text-[var(--ink-secondary)] mt-3 max-w-3xl leading-relaxed">
          {module.subtitle}
        </p>

        <div className="mt-5 pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <span>Source: {module.sourceNote}</span>
          <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)] no-print">
            <MousePointerClick className="w-3.5 h-3.5" />
            Click any highlighted card or diagram node for plain-English notes
          </span>
        </div>
      </header>

      {module.overview && (
        <section
          aria-label="Simple explanation and overview figure"
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden"
        >
          <div className="p-6 sm:p-7 space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] mt-0.5">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
                  Step 1 · Simple Explanation (Start Here)
                </p>
                <p className="text-[15.5px] leading-relaxed text-[var(--ink)] max-w-3xl">
                  {module.overview.plainExplanation}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-5 rounded-xl border border-[var(--line)] bg-[var(--accent-java-soft)]/60 p-4 flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-[var(--accent-java)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-java)] font-semibold">
                    Everyday Analogy
                  </p>
                  <p className="text-sm leading-relaxed text-[var(--ink)] mt-1">
                    {module.overview.analogy}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-[var(--line)] bg-[var(--surface-muted)]/60 p-4">
                <p className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] font-semibold mb-2">
                  3 Things to Remember
                </p>
                <ul className="space-y-1.5">
                  {module.overview.keyPoints.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2 text-sm text-[var(--ink-secondary)] leading-snug"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[var(--good)] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="px-6 sm:px-7 pb-6 sm:pb-7 pt-1 space-y-2.5 border-t border-[var(--line)] bg-[var(--canvas)]/50">
            <p className="pt-4 text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
              Step 2 · Visual Figure (Click Image to Zoom)
            </p>
            <ZoomableFigure
              src={module.overview.figureSrc}
              alt={module.overview.figureAlt}
              caption={module.overview.figureCaption}
            />
          </div>
        </section>
      )}

      <div className="space-y-10">
        {module.sections.map((section) => {
          const colClass =
            section.cardsCols === 4
              ? 'sm:grid-cols-2 lg:grid-cols-4'
              : section.cardsCols === 2
              ? 'sm:grid-cols-2'
              : 'sm:grid-cols-2 lg:grid-cols-3';

          return (
            <section key={`${module.id}-${section.number}`} className="space-y-4">
              <div className="flex items-baseline gap-3 pb-2 border-b border-[var(--line)]">
                <span className="font-mono text-sm font-semibold text-[var(--accent-primary)] tabular-nums shrink-0">
                  {section.number}
                </span>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[var(--ink)] leading-snug">
                    {section.title}
                  </h2>
                  <p className="text-sm text-[var(--ink-secondary)] mt-0.5">{section.subtitle}</p>
                </div>
              </div>

              {section.paragraphs?.map((p, idx) => (
                <p
                  key={idx}
                  className="text-[15px] leading-relaxed text-[var(--ink-secondary)] max-w-3xl"
                >
                  {p}
                </p>
              ))}

              {section.flowNodes && section.flowNodes.length > 0 && (
                <div className="diagram-canvas rounded-xl border border-[var(--line)] p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    {section.flowNodes.map((node, idx) => {
                      const clickable = Boolean(node.studyId);
                      const classes = `rounded-lg border px-3.5 py-2.5 text-left min-w-[112px] ${getToneClasses(
                        node.tone
                      )} ${
                        clickable
                          ? 'study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]'
                          : ''
                      }`;

                      return (
                        <div key={`${node.label}-${idx}`} className="flex items-center gap-2">
                          {clickable ? (
                            <button
                              type="button"
                              onClick={() => node.studyId && onSelectStudy(node.studyId)}
                              className={classes}
                            >
                              <p className="text-sm font-semibold text-[var(--ink)] leading-tight">
                                {node.label}
                              </p>
                              {node.sublabel && (
                                <p className="text-[11px] font-mono text-[var(--ink-muted)] mt-0.5">
                                  {node.sublabel}
                                </p>
                              )}
                            </button>
                          ) : (
                            <div className={classes}>
                              <p className="text-sm font-semibold text-[var(--ink)] leading-tight">
                                {node.label}
                              </p>
                              {node.sublabel && (
                                <p className="text-[11px] font-mono text-[var(--ink-muted)] mt-0.5">
                                  {node.sublabel}
                                </p>
                              )}
                            </div>
                          )}
                          {idx < section.flowNodes!.length - 1 && (
                            <ArrowRight className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {section.flowCaption && (
                    <p className="text-xs text-[var(--ink-muted)] mt-3.5 pt-3 border-t border-[var(--line)]">
                      {section.flowCaption}
                    </p>
                  )}
                </div>
              )}

              {section.directionBars && (
                <div className="space-y-2.5">
                  <div className="flex items-start gap-3 rounded-xl border border-[var(--good-line)] bg-[var(--good-bg)] px-4 py-3 text-sm text-[var(--ink)]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--good)] shrink-0 mt-0.5">
                      <ArrowDown className="w-4 h-4" /> Download
                    </span>
                    <span className="leading-relaxed">{section.directionBars.download}</span>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-[var(--bad-line)] bg-[var(--bad-bg)] px-4 py-3 text-sm text-[var(--ink)]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--bad)] shrink-0 mt-0.5">
                      <ArrowUp className="w-4 h-4" /> Upload
                    </span>
                    <span className="leading-relaxed">{section.directionBars.upload}</span>
                  </div>
                </div>
              )}

              {section.splitFlowDiagrams && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {section.splitFlowDiagrams.map((diag) => (
                    <div
                      key={diag.title}
                      className="diagram-canvas rounded-xl border border-[var(--line)] p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <h3 className="text-base font-bold text-[var(--ink)]">{diag.title}</h3>
                        <p className="text-sm text-[var(--ink-secondary)] mt-1">
                          {diag.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-4">
                          {diag.nodes.map((node, i) => {
                            const inner = (
                              <>
                                <p className="text-xs font-semibold text-[var(--ink)]">
                                  {node.label}
                                </p>
                                {node.sublabel && (
                                  <p className="text-[10.5px] font-mono text-[var(--ink-muted)] mt-0.5">
                                    {node.sublabel}
                                  </p>
                                )}
                              </>
                            );

                            return (
                              <div key={`${node.label}-${i}`} className="flex items-center gap-1.5">
                                {node.studyId ? (
                                  <button
                                    type="button"
                                    onClick={() => onSelectStudy(node.studyId!)}
                                    className={`rounded-lg border px-2.5 py-2 text-left study-node cursor-pointer ${getToneClasses(
                                      node.tone
                                    )}`}
                                  >
                                    {inner}
                                  </button>
                                ) : (
                                  <div
                                    className={`rounded-lg border px-2.5 py-2 ${getToneClasses(
                                      node.tone
                                    )}`}
                                  >
                                    {inner}
                                  </div>
                                )}
                                {i < diag.nodes.length - 1 && (
                                  <ArrowRight className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <p className="text-xs font-mono text-[var(--ink-muted)] pt-3 border-t border-[var(--line)]">
                        {diag.footerLabel}:{' '}
                        <span className="text-[var(--ink)] font-semibold">{diag.footerValue}</span>
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {section.cards && section.cards.length > 0 && (
                <div className={`grid grid-cols-1 ${colClass} gap-3.5`}>
                  {section.cards.map((card) => {
                    const clickable = Boolean(card.studyId);
                    const classes = `rounded-xl border p-4 text-left flex flex-col gap-2 ${getToneClasses(
                      card.tone
                    )} ${
                      clickable
                        ? 'study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]'
                        : ''
                    }`;

                    const content = (
                      <>
                        <div>
                          <h3 className="text-[15px] font-bold text-[var(--ink)] leading-snug">
                            {card.title}
                          </h3>
                          <p className="text-xs font-mono text-[var(--ink-muted)] mt-0.5">
                            {card.subtitle}
                          </p>
                        </div>
                        <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                          {card.description}
                        </p>
                        {card.bullets && card.bullets.length > 0 && (
                          <ul className="space-y-1 text-xs text-[var(--ink-secondary)] list-disc pl-4">
                            {card.bullets.map((b) => (
                              <li key={b} className="leading-relaxed">
                                {b}
                              </li>
                            ))}
                          </ul>
                        )}
                        {card.example && (
                          <p className="mt-auto pt-2 border-t border-[var(--line)] text-xs font-mono text-[var(--ink-muted)]">
                            {card.example}
                          </p>
                        )}
                      </>
                    );

                    return clickable ? (
                      <button
                        key={card.title}
                        type="button"
                        onClick={() => onSelectStudy(card.studyId!)}
                        className={classes}
                      >
                        {content}
                      </button>
                    ) : (
                      <div key={card.title} className={classes}>
                        {content}
                      </div>
                    );
                  })}
                </div>
              )}

              {section.customVisual && (
                <CustomVisual
                  visualId={section.customVisual}
                  onSelectStudy={onSelectStudy}
                  routerScores={routerScores}
                  onSaveRouterScore={onSaveRouterScore}
                  onResetRouterScores={onResetRouterScores}
                />
              )}

              {section.storyBox && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
                  <div className="px-5 py-3 bg-[var(--surface-muted)] border-b border-[var(--line)]">
                    <h3 className="text-sm font-bold text-[var(--ink)]">
                      {section.storyBox.heading}
                    </h3>
                  </div>
                  <div className="divide-y divide-[var(--line)]">
                    {section.storyBox.lines.map((line) => (
                      <div key={line.label} className="px-5 py-3 flex flex-col sm:flex-row sm:gap-4">
                        <span className="font-mono text-xs font-semibold text-[var(--accent-primary)] sm:w-40 shrink-0 mt-0.5">
                          {line.label}
                        </span>
                        <span className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                          {line.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section.bulletList && section.bulletList.length > 0 && (
                <ul className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2.5">
                  {section.bulletList.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-[var(--ink-secondary)] leading-relaxed"
                    >
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.steps && section.steps.length > 0 && (
                <ol className="space-y-2.5">
                  {section.steps.map((step, idx) => (
                    <li
                      key={step.title}
                      className="flex items-start gap-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white text-xs font-mono font-bold tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[var(--ink)]">{step.title}</h3>
                          {step.tag && (
                            <span className="text-[11px] font-mono text-[var(--accent-primary)]">
                              {step.tag}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
                          {step.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              {section.table && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[var(--surface-muted)] border-b border-[var(--line)]">
                        {section.table.headers.map((header) => (
                          <th
                            key={header}
                            className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] font-semibold whitespace-nowrap"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)]">
                      {section.table.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="hover:bg-[var(--surface-muted)]/45 transition-colors"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-4 py-3 leading-relaxed align-top ${
                                cIdx === 0
                                  ? 'font-semibold text-[var(--ink)]'
                                  : 'text-[var(--ink-secondary)]'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {section.callout && (
                <div
                  className={`rounded-xl border p-4 flex items-start gap-3 ${
                    section.callout.tone === 'danger'
                      ? 'border-[var(--bad-line)] bg-[var(--bad-bg)]'
                      : section.callout.tone === 'caution'
                      ? 'border-[var(--accent-java)]/40 bg-[var(--accent-java-soft)]'
                      : 'border-[var(--line)] bg-[var(--accent-primary-soft)]'
                  }`}
                >
                  {section.callout.tone === 'danger' ? (
                    <ShieldAlert className="w-5 h-5 text-[var(--bad)] shrink-0 mt-0.5" />
                  ) : section.callout.tone === 'caution' ? (
                    <AlertTriangle className="w-5 h-5 text-[var(--accent-java)] shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-5 h-5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                  )}
                  <div className="text-sm leading-relaxed text-[var(--ink)]">
                    <p className="font-bold">{section.callout.title}</p>
                    <p className="mt-0.5 text-[var(--ink-secondary)]">{section.callout.body}</p>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <QuizEngine
        moduleNumber={module.number}
        quiz={quiz}
        onAnswer={onAnswerQuiz}
        onReset={onResetQuiz}
      />

      <nav
        aria-label="Module navigation"
        className="pt-6 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3 no-print"
      >
        {prevModule ? (
          <button
            type="button"
            onClick={() => onNavigateModule(prevModule.id)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              <span className="text-[var(--ink-muted)] mr-1">Prev:</span>
              {prevModule.shortTitle}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigateModule('overview')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Overview
          </button>
        )}

        {nextModule ? (
          <button
            type="button"
            onClick={() => onNavigateModule(nextModule.id)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 cursor-pointer transition-opacity"
          >
            <span>
              <span className="opacity-80 mr-1">Next:</span>
              {nextModule.shortTitle}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigateModule('router-lab')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 cursor-pointer transition-opacity"
          >
            <span>
              <span className="opacity-80 mr-1">Next:</span>
              Final Router Lab ({TOTAL_ROUTER_LAB_MARKS} Marks)
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </nav>
    </article>
  );
}
