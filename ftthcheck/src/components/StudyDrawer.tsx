import { useEffect } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Lightbulb, X } from 'lucide-react';
import type { StudyTopic } from '../types/training';

interface StudyDrawerProps {
  topic: StudyTopic | null;
  onClose: () => void;
}

export function StudyDrawer({ topic, onClose }: StudyDrawerProps) {
  useEffect(() => {
    if (!topic) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [topic, onClose]);

  if (!topic) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-drawer-title"
    >
      <button
        type="button"
        aria-label="Close study drawer"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px] cursor-pointer"
      />
      <aside className="relative z-10 w-full max-w-md h-full bg-[var(--surface)] border-l border-[var(--line)] flex flex-col panel-enter shadow-2xl">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[var(--line)]">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)]">
              {topic.category}
            </p>
            <h2
              id="study-drawer-title"
              className="text-xl font-bold text-[var(--ink)] mt-1 leading-snug"
            >
              {topic.title}
            </h2>
            <p className="text-sm text-[var(--ink-secondary)] mt-0.5">{topic.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg border border-[var(--line)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <section>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-2">
              <BookOpen className="w-3.5 h-3.5" />
              Plain-English Summary
            </div>
            <p className="text-[15px] leading-relaxed text-[var(--ink)]">{topic.plainSummary}</p>
          </section>

          {topic.flow.length > 0 && (
            <section className="pt-4 border-t border-[var(--line)]">
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-3">
                Where It Fits
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {topic.flow.map((step, idx) => (
                  <div key={`${step}-${idx}`} className="flex items-center gap-2">
                    <span className="text-xs font-medium px-2.5 py-1 rounded-md border border-[var(--line)] bg-[var(--surface-muted)] text-[var(--ink)]">
                      {step}
                    </span>
                    {idx < topic.flow.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-[var(--line)] bg-[var(--accent-primary-soft)] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-primary)] mb-1.5">
              <Lightbulb className="w-4 h-4" />
              Everyday Analogy
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink)]">{topic.analogy}</p>
          </section>

          <section className="pt-2">
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-3">
              Key Intern Takeaways
            </p>
            <ul className="space-y-2.5">
              {topic.takeaways.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-[var(--ink-secondary)]">
                  <CheckCircle2 className="w-4 h-4 text-[var(--good)] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="px-6 py-4 border-t border-[var(--line)] bg-[var(--surface-muted)]">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            Back to Lesson
          </button>
        </div>
      </aside>
    </div>
  );
}
