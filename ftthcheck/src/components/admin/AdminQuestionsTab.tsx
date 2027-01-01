import { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Eye, EyeOff, Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, isQuotaError, OperationType, type User } from '../../firebase';
import {
  CMS_LIMITS,
  COLLECTIONS,
  slugifyId,
  type CustomModuleRecord,
  type CustomQuestionRecord,
} from '../../types/cms';
import type { QuizQuestionRaw, TrainingModule } from '../../types/training';

interface AdminQuestionsTabProps {
  user: User;
  builtInModules: TrainingModule[];
  customModules: CustomModuleRecord[];
  builtInBanks: Record<string, QuizQuestionRaw[]>;
  customQuestions: CustomQuestionRecord[];
  hiddenQuestionIds: string[];
  onToggleBuiltInQuestion: (questionId: string) => Promise<void>;
  onFeedback: (tone: 'ok' | 'err' | 'quota', text: string) => void;
}

interface QuestionFormState {
  id: string | null;
  moduleId: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function AdminQuestionsTab({
  user,
  builtInModules,
  customModules,
  builtInBanks,
  customQuestions,
  hiddenQuestionIds,
  onToggleBuiltInQuestion,
  onFeedback,
}: AdminQuestionsTabProps) {
  const moduleOptions = useMemo(
    () => [
      ...builtInModules.map((m) => ({
        id: m.id,
        label: `Mod ${String(m.number).padStart(2, '0')} · ${m.shortTitle}`,
      })),
      ...customModules.map((m) => ({
        id: m.id,
        label: `Mod ${String(m.number).padStart(2, '0')} (Custom) · ${m.shortTitle}`,
      })),
    ],
    [builtInModules, customModules]
  );

  const [filterModuleId, setFilterModuleId] = useState<string>('all');
  const [searchText, setSearchText] = useState('');
  const [form, setForm] = useState<QuestionFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const openNewForm = () => {
    setForm({
      id: null,
      moduleId: filterModuleId !== 'all' ? filterModuleId : builtInModules[0]?.id ?? 'mod1',
      topic: '',
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      explanation: '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const topic = form.topic.trim().slice(0, CMS_LIMITS.questionTopic);
    const question = form.question.trim().slice(0, CMS_LIMITS.questionText);
    const explanation = form.explanation.trim().slice(0, CMS_LIMITS.questionExplanation);
    const options = form.options.map((o) => o.trim().slice(0, CMS_LIMITS.questionOption)) as [
      string,
      string,
      string,
      string,
    ];

    if (!topic || question.length < 5 || explanation.length < 3 || options.some((o) => !o)) {
      onFeedback('err', 'Fill out topic, question (min 5 chars), all 4 options, and explanation.');
      return;
    }

    const docId = form.id ?? slugifyId('cq', `${form.moduleId}-${topic}`);
    const existing = form.id ? customQuestions.find((q) => q.id === form.id) : null;

    setSaving(true);
    try {
      await setDoc(doc(db, COLLECTIONS.customQuestions, docId), {
        isPublic: true,
        moduleId: form.moduleId,
        topic,
        question,
        options,
        correctIndex: Math.min(3, Math.max(0, form.correctIndex)),
        explanation,
        updatedBy: user.uid,
        createdAt: existing?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setForm(null);
      onFeedback('ok', existing ? 'Updated quiz question.' : 'Added new quiz question to the live pool.');
    } catch (error) {
      if (isQuotaError(error)) {
        onFeedback('quota', 'Daily free-tier write quota reached.');
      } else {
        try {
          handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.customQuestions}/${docId}`);
        } catch {
          onFeedback('err', 'Could not save quiz question. Check your admin access and try again.');
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, COLLECTIONS.customQuestions, id));
      setConfirmDeleteId(null);
      onFeedback('ok', 'Deleted custom quiz question.');
    } catch (error) {
      if (isQuotaError(error)) {
        onFeedback('quota', 'Daily write quota reached.');
      } else {
        try {
          handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.customQuestions}/${id}`);
        } catch {
          onFeedback('err', 'Unable to delete question right now.');
        }
      }
    }
  };

  const qLower = searchText.trim().toLowerCase();

  const filteredCustom = useMemo(
    () =>
      customQuestions.filter((item) => {
        if (filterModuleId !== 'all' && item.moduleId !== filterModuleId) return false;
        if (!qLower) return true;
        return (
          item.question.toLowerCase().includes(qLower) ||
          item.topic.toLowerCase().includes(qLower)
        );
      }),
    [customQuestions, filterModuleId, qLower]
  );

  const filteredBuiltIn = useMemo(() => {
    const out: { moduleId: string; q: QuizQuestionRaw }[] = [];
    for (const [modId, list] of Object.entries(builtInBanks)) {
      if (filterModuleId !== 'all' && modId !== filterModuleId) continue;
      for (const item of list) {
        if (
          qLower &&
          !item.question.toLowerCase().includes(qLower) &&
          !item.topic.toLowerCase().includes(qLower)
        ) {
          continue;
        }
        out.push({ moduleId: modId, q: item });
      }
    }
    return out;
  }, [builtInBanks, filterModuleId, qLower]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink)]">Quiz Question Bank</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Add custom MCQs to any module or hide/restore built-in questions from the randomized draw.
          </p>
        </div>
        {!form && (
          <button
            type="button"
            onClick={openNewForm}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add question
          </button>
        )}
      </div>

      {form && (
        <form
          onSubmit={handleSave}
          className="border-y border-[var(--line)] py-6 space-y-4 admin-tab-enter"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
            <h3 className="text-base font-bold text-[var(--ink)]">
              {form.id ? 'Edit Custom Question' : 'New Quiz Question'}
            </h3>
            <button
              type="button"
              onClick={() => setForm(null)}
              aria-label="Cancel question form"
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--ink-secondary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Target Module
              </label>
              <select
                value={form.moduleId}
                onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              >
                {moduleOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Topic Label *
              </label>
              <input
                type="text"
                required
                maxLength={CMS_LIMITS.questionTopic}
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                placeholder="e.g. Optical Budget"
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
              Question *
            </label>
            <textarea
              rows={2}
              required
              maxLength={CMS_LIMITS.questionText}
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              placeholder="Write a clear, realistic question with plausible distractors..."
              className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--ink-secondary)]">
              Answer Options * (select the radio button for the correct answer)
            </p>
            {OPTION_LETTERS.map((letter, idx) => (
              <div key={letter} className="flex items-center gap-2.5">
                <input
                  type="radio"
                  name="correctOption"
                  checked={form.correctIndex === idx}
                  onChange={() => setForm({ ...form, correctIndex: idx })}
                  aria-label={`Mark option ${letter} as correct`}
                  className="cursor-pointer"
                />
                <span className="font-mono text-xs font-bold text-[var(--ink-muted)] w-4">{letter}.</span>
                <input
                  type="text"
                  required
                  maxLength={CMS_LIMITS.questionOption}
                  value={form.options[idx]}
                  onChange={(e) => {
                    const next = [...form.options] as [string, string, string, string];
                    next[idx] = e.target.value;
                    setForm({ ...form, options: next });
                  }}
                  placeholder={`Option ${letter}`}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
              Explanation * (shown after answering)
            </label>
            <textarea
              rows={2}
              required
              maxLength={CMS_LIMITS.questionExplanation}
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              placeholder="Explain why the correct answer is right in plain English."
              className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setForm(null)}
              className="btn-tactile px-4 py-2 rounded-lg border border-[var(--line)] text-sm font-medium text-[var(--ink)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-tactile inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : form.id ? 'Update question' : 'Save question'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search questions or topics..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
          />
        </div>
        <select
          value={filterModuleId}
          onChange={(e) => setFilterModuleId(e.target.value)}
          aria-label="Filter questions by module"
          className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
        >
          <option value="all">All Modules</option>
          {moduleOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2.5">
        <p className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] tabular-nums">
          Custom Questions ({filteredCustom.length})
        </p>
        {filteredCustom.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--ink-muted)] border-y border-[var(--line)]">
            No custom questions match this filter.
          </p>
        ) : (
          <div className="border-y border-[var(--line)] divide-y divide-[var(--line)]">
            {filteredCustom.map((item) => (
              <div key={item.id} className="stagger-row py-4 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-mono text-[var(--accent-primary)]">
                    {item.moduleId} · {item.topic} · Correct: {OPTION_LETTERS[item.correctIndex]}
                  </p>
                  <p className="text-sm font-semibold text-[var(--ink)]">{item.question}</p>
                  <p className="text-xs text-[var(--ink-muted)]">{item.explanation}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        id: item.id,
                        moduleId: item.moduleId,
                        topic: item.topic,
                        question: item.question,
                        options: [...item.options] as [string, string, string, string],
                        correctIndex: item.correctIndex,
                        explanation: item.explanation,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  {confirmDeleteId === item.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-xs text-[var(--ink)] cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--ink-secondary)] hover:text-red-600 hover:border-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2.5 pt-3 border-t border-[var(--line)]">
        <p className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] tabular-nums">
          Built-In Question Bank ({filteredBuiltIn.length} shown · showing up to 40)
        </p>
        <div className="border-y border-[var(--line)] divide-y divide-[var(--line)]">
          {filteredBuiltIn.slice(0, 40).map(({ moduleId, q }) => {
            const hidden = hiddenQuestionIds.includes(q.id);
            return (
              <div key={q.id} className="stagger-row py-3 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-mono text-[var(--ink-muted)]">
                    {moduleId} · {q.id} · {q.topic}
                  </p>
                  <p
                    className={`text-sm mt-0.5 ${
                      hidden ? 'text-[var(--ink-muted)] line-through' : 'text-[var(--ink)]'
                    }`}
                  >
                    {q.question}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={togglingId === q.id}
                  onClick={async () => {
                    setTogglingId(q.id);
                    try {
                      await onToggleBuiltInQuestion(q.id);
                    } finally {
                      setTogglingId(null);
                    }
                  }}
                  className={`btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                    hidden
                      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  {hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {hidden ? 'Restore' : 'Hide'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
