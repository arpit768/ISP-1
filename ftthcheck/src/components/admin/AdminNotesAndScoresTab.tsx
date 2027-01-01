import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, isQuotaError, OperationType, type User } from '../../firebase';
import { CMS_LIMITS, COLLECTIONS, slugifyId, type StudyNoteRecord } from '../../types/cms';
import { sanitizeDisplayName } from '../../utils/localScoreboard';

interface AdminNotesTabProps {
  user: User;
  studyNotes: StudyNoteRecord[];
  onFeedback: (tone: 'ok' | 'err' | 'quota', text: string) => void;
}

interface NoteFormState {
  id: string | null;
  category: string;
  title: string;
  subtitle: string;
  plainSummary: string;
  analogy: string;
  takeawayLines: string;
  flowSteps: string;
}

export function AdminNotesTab({ user, studyNotes, onFeedback }: AdminNotesTabProps) {
  const [form, setForm] = useState<NoteFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const category = form.category.trim().slice(0, CMS_LIMITS.noteCategory);
    const title = form.title.trim().slice(0, CMS_LIMITS.noteTitle);
    const plainSummary = form.plainSummary.trim().slice(0, CMS_LIMITS.noteSummary);
    if (!category || !title || !plainSummary) {
      onFeedback('err', 'Category, title, and plain-English summary are required.');
      return;
    }

    const takeaways = form.takeawayLines
      .split('\n')
      .map((s) => s.trim().slice(0, 240))
      .filter(Boolean)
      .slice(0, CMS_LIMITS.noteListMax);
    const flow = form.flowSteps
      .split(',')
      .map((s) => s.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, CMS_LIMITS.noteListMax);

    const docId = form.id ?? slugifyId('note', title);
    const existing = form.id ? studyNotes.find((n) => n.id === form.id) : null;

    setSaving(true);
    try {
      await setDoc(doc(db, COLLECTIONS.studyNotes, docId), {
        isPublic: true,
        category,
        title,
        subtitle: form.subtitle.trim().slice(0, CMS_LIMITS.noteSubtitle),
        plainSummary,
        analogy: form.analogy.trim().slice(0, CMS_LIMITS.noteAnalogy),
        takeaways,
        flow,
        updatedBy: user.uid,
        createdAt: existing?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setForm(null);
      onFeedback('ok', existing ? `Updated study note "${title}".` : `Added study note "${title}".`);
    } catch (error) {
      if (isQuotaError(error)) {
        onFeedback('quota', 'Daily free-tier write quota reached.');
      } else {
        try {
          handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.studyNotes}/${docId}`);
        } catch {
          onFeedback('err', 'Could not save study note right now.');
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    try {
      await deleteDoc(doc(db, COLLECTIONS.studyNotes, id));
      setConfirmDeleteId(null);
      onFeedback('ok', `Deleted study note "${title}".`);
    } catch (error) {
      if (isQuotaError(error)) {
        onFeedback('quota', 'Daily write quota reached.');
      } else {
        onFeedback('err', 'Could not delete study note.');
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink)]">Custom Study Notes &amp; Glossary</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Add plain-English quick-reference cards visible to every learner in the hub.
          </p>
        </div>
        {!form && (
          <button
            type="button"
            onClick={() =>
              setForm({
                id: null,
                category: 'Field Guide',
                title: '',
                subtitle: '',
                plainSummary: '',
                analogy: '',
                takeawayLines: '',
                flowSteps: '',
              })
            }
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add note
          </button>
        )}
      </div>

      {form && (
        <form
          onSubmit={handleSave}
          className="border-y border-[var(--line)] py-6 space-y-3.5 admin-tab-enter"
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-[var(--line)]">
            <h3 className="text-base font-bold text-[var(--ink)]">
              {form.id ? 'Edit Study Note' : 'Create Study Note'}
            </h3>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--ink-secondary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              maxLength={CMS_LIMITS.noteCategory}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Category (e.g. Optics)"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
            <input
              type="text"
              required
              maxLength={CMS_LIMITS.noteTitle}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Title *"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
            <input
              type="text"
              maxLength={CMS_LIMITS.noteSubtitle}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder="Short subtitle"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <textarea
            rows={3}
            required
            maxLength={CMS_LIMITS.noteSummary}
            value={form.plainSummary}
            onChange={(e) => setForm({ ...form, plainSummary: e.target.value })}
            placeholder="Plain-English summary *"
            className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
          />

          <input
            type="text"
            maxLength={CMS_LIMITS.noteAnalogy}
            value={form.analogy}
            onChange={(e) => setForm({ ...form, analogy: e.target.value })}
            placeholder="Everyday analogy"
            className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <textarea
              rows={3}
              value={form.takeawayLines}
              onChange={(e) => setForm({ ...form, takeawayLines: e.target.value })}
              placeholder="Key takeaways (one per line, max 8)"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
            <textarea
              rows={3}
              value={form.flowSteps}
              onChange={(e) => setForm({ ...form, flowSteps: e.target.value })}
              placeholder="Signal flow steps separated by commas (e.g. OLT, Splitter, ONT)"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setForm(null)}
              className="px-4 py-2 rounded-lg border border-[var(--line)] text-sm text-[var(--ink)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Note'}
            </button>
          </div>
        </form>
      )}

      {studyNotes.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--ink-muted)] border-y border-[var(--line)]">
          No custom study notes yet.
        </p>
      ) : (
        <div className="border-y border-[var(--line)] divide-y divide-[var(--line)]">
          {studyNotes.map((note) => (
            <div key={note.id} className="stagger-row py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-mono text-[var(--accent-primary)]">{note.category}</p>
                <p className="text-sm font-bold text-[var(--ink)]">{note.title}</p>
                <p className="text-xs text-[var(--ink-secondary)] truncate">{note.plainSummary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      id: note.id,
                      category: note.category,
                      title: note.title,
                      subtitle: note.subtitle,
                      plainSummary: note.plainSummary,
                      analogy: note.analogy,
                      takeawayLines: note.takeaways.join('\n'),
                      flowSteps: note.flow.join(', '),
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-xs text-[var(--ink)] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                {confirmDeleteId === note.id ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDelete(note.id, note.title)}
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
                    onClick={() => setConfirmDeleteId(note.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-xs text-[var(--ink-secondary)] hover:text-red-600 cursor-pointer"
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
  );
}

interface ScoreRow {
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
  createdAt?: Timestamp | null;
}

interface AdminScoresTabProps {
  onFeedback: (tone: 'ok' | 'err' | 'quota', text: string) => void;
}

export function AdminScoresTab({ onFeedback }: AdminScoresTabProps) {
  const [rows, setRows] = useState<ScoreRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [editing, setEditing] = useState<ScoreRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, COLLECTIONS.leaderboard),
      where('bestRoundScore', '>=', 0),
      where('bestRoundScore', '<=', 200),
      orderBy('bestRoundScore', 'desc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ScoreRow[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const bestRoundScore = Number(d.bestRoundScore) || 0;
          const routerLabScore = Number(d.routerLabScore) || 0;
          list.push({
            uid: docSnap.id,
            displayName: typeof d.displayName === 'string' ? d.displayName : 'FTTH Learner',
            photoURL: typeof d.photoURL === 'string' ? d.photoURL : '',
            totalCorrect: Number(d.totalCorrect) || 0,
            totalSlots: Number(d.totalSlots) || 64,
            accuracyPct: Number(d.accuracyPct) || 0,
            completedModules: Number(d.completedModules) || 0,
            bestRoundScore,
            totalBankSize: Number(d.totalBankSize) || 160,
            routerLabScore,
            routerLabMax: Number(d.routerLabMax) || 180,
            combinedScore:
              typeof d.combinedScore === 'number'
                ? d.combinedScore
                : bestRoundScore + routerLabScore,
            createdAt: (d.createdAt as Timestamp | null) ?? null,
          });
        });
        list.sort((a, b) => b.combinedScore - a.combinedScore);
        setRows(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) => r.displayName.toLowerCase().includes(q) || r.uid.toLowerCase().includes(q)
    );
  }, [rows, searchText]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    const safeSlots = Math.min(200, Math.max(1, Math.round(editing.totalSlots)));
    const safeCorrect = Math.min(safeSlots, Math.max(0, Math.round(editing.totalCorrect)));
    const safeBest = Math.min(200, Math.max(safeCorrect, Math.round(editing.bestRoundScore)));
    const safeLabMax = Math.min(180, Math.max(1, Math.round(editing.routerLabMax)));
    const safeLab = Math.min(safeLabMax, Math.max(0, Math.round(editing.routerLabScore)));
    const safeName = sanitizeDisplayName(editing.displayName);

    try {
      await setDoc(doc(db, COLLECTIONS.leaderboard, editing.uid), {
        uid: editing.uid,
        displayName: safeName,
        photoURL: editing.photoURL,
        totalCorrect: safeCorrect,
        totalSlots: safeSlots,
        accuracyPct: Math.min(100, Math.round((safeCorrect / safeSlots) * 100)),
        completedModules: Math.min(50, Math.max(0, Math.round(editing.completedModules))),
        bestRoundScore: safeBest,
        totalBankSize: Math.min(1000, Math.max(1, Math.round(editing.totalBankSize))),
        routerLabScore: safeLab,
        routerLabMax: safeLabMax,
        combinedScore: safeBest + safeLab,
        createdAt: editing.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setEditing(null);
      onFeedback('ok', `Updated scoreboard entry for "${safeName}".`);
    } catch (error) {
      if (isQuotaError(error)) {
        onFeedback('quota', 'Daily write quota reached.');
      } else {
        try {
          handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.leaderboard}/${editing.uid}`);
        } catch {
          onFeedback('err', 'Could not update leaderboard entry.');
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (uid: string, name: string) => {
    try {
      await deleteDoc(doc(db, COLLECTIONS.leaderboard, uid));
      setConfirmDeleteUid(null);
      onFeedback('ok', `Removed "${name}" from the shared scoreboard.`);
    } catch (error) {
      if (isQuotaError(error)) {
        onFeedback('quota', 'Daily write quota reached.');
      } else {
        onFeedback('err', 'Could not delete entry.');
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink)]">Scoreboard Moderation</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Admins can adjust names, correct scores, or remove invalid entries. Regular users can only update their own score.
          </p>
        </div>
        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search learners..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
          />
        </div>
      </div>

      {editing && (
        <form
          onSubmit={handleSaveEdit}
          className="border-y border-[var(--line)] py-5 space-y-3.5 admin-tab-enter"
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-[var(--line)]">
            <h3 className="text-sm font-bold text-[var(--ink)]">Edit Score Entry · {editing.uid.slice(0, 10)}</h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--ink-secondary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Display Name
              </label>
              <input
                type="text"
                maxLength={60}
                value={editing.displayName}
                onChange={(e) => setEditing({ ...editing, displayName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Quiz Best (0–{editing.totalSlots})
              </label>
              <input
                type="number"
                min={0}
                max={editing.totalSlots}
                value={editing.bestRoundScore}
                onChange={(e) => setEditing({ ...editing, bestRoundScore: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm tabular-nums text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Router Lab (0–{editing.routerLabMax})
              </label>
              <input
                type="number"
                min={0}
                max={editing.routerLabMax}
                value={editing.routerLabScore}
                onChange={(e) => setEditing({ ...editing, routerLabScore: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm tabular-nums text-[var(--ink)]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-1.5 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--ink)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      <div className="border-y border-[var(--line)] overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-sm text-[var(--ink-muted)]">Loading scoreboard entries...</div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-sm text-[var(--ink-muted)]">No learners found.</div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-2.5 pr-4">Learner</th>
                <th className="py-2.5 px-4 text-right">Quiz</th>
                <th className="py-2.5 px-4 text-right">Lab</th>
                <th className="py-2.5 px-4 text-right">Total</th>
                <th className="py-2.5 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filtered.map((row) => (
                <tr key={row.uid} className="stagger-row hover:bg-[var(--surface)]/70 transition-colors">
                  <td className="py-2.5 px-4">
                    <p className="font-semibold text-[var(--ink)]">{row.displayName}</p>
                    <p className="text-[11px] font-mono text-[var(--ink-muted)] truncate max-w-[180px]">
                      {row.uid}
                    </p>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--ink-secondary)]">
                    {row.bestRoundScore}/{row.totalSlots}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--ink-secondary)]">
                    {row.routerLabScore}/{row.routerLabMax}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-[var(--accent-primary)]">
                    {row.combinedScore}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditing(row)}
                        className="px-2.5 py-1 rounded border border-[var(--line)] text-xs text-[var(--ink)] hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        Edit
                      </button>
                      {confirmDeleteUid === row.uid ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDelete(row.uid, row.displayName)}
                            className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteUid(null)}
                            className="px-2 py-1 rounded border border-[var(--line)] text-xs text-[var(--ink)] cursor-pointer"
                          >
                            No
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUid(row.uid)}
                          className="px-2.5 py-1 rounded border border-[var(--line)] text-xs text-[var(--ink-secondary)] hover:text-red-600 hover:border-red-300 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
