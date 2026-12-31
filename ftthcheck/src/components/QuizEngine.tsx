import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import type { ActiveModuleQuiz } from '../types/training';

interface QuizEngineProps {
  moduleNumber: number;
  quiz: ActiveModuleQuiz;
  onAnswer: (questionIndex: number, optionIndex: number) => void;
  onReset: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizEngine({ moduleNumber, quiz, onAnswer, onReset }: QuizEngineProps) {
  const total = quiz.questions.length;
  const answeredCount = Object.keys(quiz.answers).length;
  const correctCount = quiz.questions.reduce((sum, q, idx) => {
    return sum + (quiz.answers[idx] === q.correctIndex ? 1 : 0);
  }, 0);
  const allAnswered = answeredCount === total;
  const scorePct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  return (
    <section
      aria-labelledby={`quiz-heading-${moduleNumber}`}
      className="mt-10 pt-8 border-t border-[var(--line)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)]">
            Knowledge Check · Round {quiz.round} · Pool of {quiz.poolSize} Questions
          </p>
          <h3
            id={`quiz-heading-${moduleNumber}`}
            className="text-xl font-bold text-[var(--ink)] mt-1"
          >
            Module {moduleNumber} Quick Quiz
          </h3>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            Questions and answer positions reshuffle on every reset and every page refresh.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer no-print focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <RefreshCw className="w-4 h-4" />
          New Random Quiz
        </button>
      </div>

      <div className="space-y-4">
        {quiz.questions.map((q, qIdx) => {
          const chosen = quiz.answers[qIdx];
          const isAnswered = chosen !== undefined;
          const isCorrect = chosen === q.correctIndex;

          return (
            <article
              key={`${quiz.round}-${q.id}`}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">
                  Question {qIdx + 1} of {total}
                </span>
                <span className="text-xs font-medium text-[var(--accent-primary)]">
                  {q.topic}
                </span>
              </div>

              <h4 className="text-[15px] font-semibold text-[var(--ink)] leading-snug mb-4">
                {q.question}
              </h4>

              <div className="grid grid-cols-1 gap-2">
                {q.options.map((optionText, optIdx) => {
                  const isPicked = chosen === optIdx;
                  const isRightOption = optIdx === q.correctIndex;

                  let styleClass =
                    'border-[var(--line)] bg-[var(--canvas)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] text-[var(--ink)]';
                  if (isAnswered) {
                    if (isRightOption) {
                      styleClass =
                        'border-[var(--good-line)] bg-[var(--good-bg)] text-[var(--ink)]';
                    } else if (isPicked) {
                      styleClass =
                        'border-[var(--bad-line)] bg-[var(--bad-bg)] text-[var(--ink)]';
                    } else {
                      styleClass =
                        'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-muted)] opacity-75';
                    }
                  }

                  return (
                    <button
                      key={`${q.id}-${optIdx}`}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => onAnswer(qIdx, optIdx)}
                      className={`w-full flex items-start gap-3 text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                        isAnswered ? 'cursor-default' : 'cursor-pointer'
                      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${styleClass}`}
                    >
                      <span className="font-mono text-xs font-semibold mt-0.5 w-5 shrink-0 text-[var(--ink-secondary)]">
                        {OPTION_LETTERS[optIdx]}.
                      </span>
                      <span className="flex-1 text-sm leading-relaxed">{optionText}</span>
                      {isAnswered && isRightOption && (
                        <CheckCircle2 className="w-4 h-4 text-[var(--good)] shrink-0 mt-0.5" />
                      )}
                      {isAnswered && isPicked && !isRightOption && (
                        <XCircle className="w-4 h-4 text-[var(--bad)] shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`mt-3.5 rounded-lg border px-4 py-3 text-sm leading-relaxed ${
                    isCorrect
                      ? 'border-[var(--good-line)] bg-[var(--good-bg)] text-[var(--ink)]'
                      : 'border-[var(--bad-line)] bg-[var(--bad-bg)] text-[var(--ink)]'
                  }`}
                >
                  <span className="font-semibold">
                    {isCorrect ? 'Correct: ' : 'Not quite: '}
                  </span>
                  {q.explanation}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {allAnswered && (
        <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 flex flex-wrap items-center justify-between gap-4 panel-enter">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              Round {quiz.round} Complete
            </p>
            <p className="text-lg font-bold text-[var(--ink)] tabular-nums mt-0.5">
              You scored {correctCount} / {total} ({scorePct}%)
            </p>
            <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
              {scorePct === 100
                ? 'Excellent work — try another random draw from the bank to lock it in.'
                : 'Review the explanations above, then draw a fresh set of questions.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer no-print focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <RefreshCw className="w-4 h-4" />
            Try New Questions
          </button>
        </div>
      )}
    </section>
  );
}
