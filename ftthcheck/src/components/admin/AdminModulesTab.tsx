import { useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Eye, EyeOff, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, isQuotaError, OperationType, type User } from '../../firebase';
import {
  BUILT_IN_IMAGE_GALLERY,
  CMS_LIMITS,
  COLLECTIONS,
  sanitizeMediaUrl,
  slugifyId,
  type CustomModuleRecord,
} from '../../types/cms';
import type { ModuleGroupId, TrainingModule } from '../../types/training';
import { AnimatedImagePicker } from './AnimatedImagePicker';

interface AdminModulesTabProps {
  user: User;
  builtInModules: TrainingModule[];
  customModules: CustomModuleRecord[];
  hiddenModuleIds: string[];
  onToggleBuiltInModule: (moduleId: string) => Promise<void>;
  onFeedback: (tone: 'ok' | 'err' | 'quota', text: string) => void;
}

interface ModuleFormState {
  id: string | null;
  number: number;
  group: ModuleGroupId;
  shortTitle: string;
  title: string;
  subtitle: string;
  summary: string;
  readTime: string;
  sourceNote: string;
  keywords: string;
  plainExplanation: string;
  analogy: string;
  keyPoint1: string;
  keyPoint2: string;
  keyPoint3: string;
  figureSrc: string;
  figureCaption: string;
  bodyContent: string;
  bulletLines: string;
  calloutTitle: string;
  calloutBody: string;
  published: boolean;
}

function createEmptyModuleForm(nextNum: number): ModuleFormState {
  return {
    id: null,
    number: Math.min(99, Math.max(1, nextNum)),
    group: 'operations',
    shortTitle: '',
    title: '',
    subtitle: '',
    summary: '',
    readTime: '6 min',
    sourceNote: 'Internal Training SOP',
    keywords: '',
    plainExplanation: '',
    analogy: '',
    keyPoint1: '',
    keyPoint2: '',
    keyPoint3: '',
    figureSrc: BUILT_IN_IMAGE_GALLERY[0].src,
    figureCaption: '',
    bodyContent: '',
    bulletLines: '',
    calloutTitle: '',
    calloutBody: '',
    published: true,
  };
}

function recordToForm(r: CustomModuleRecord): ModuleFormState {
  return {
    id: r.id,
    number: r.number,
    group: r.group,
    shortTitle: r.shortTitle,
    title: r.title,
    subtitle: r.subtitle,
    summary: r.summary,
    readTime: r.readTime,
    sourceNote: r.sourceNote,
    keywords: r.keywords,
    plainExplanation: r.plainExplanation,
    analogy: r.analogy,
    keyPoint1: r.keyPoints[0] ?? '',
    keyPoint2: r.keyPoints[1] ?? '',
    keyPoint3: r.keyPoints[2] ?? '',
    figureSrc: r.figureSrc || BUILT_IN_IMAGE_GALLERY[0].src,
    figureCaption: r.figureCaption,
    bodyContent: r.bodyContent,
    bulletLines: r.bulletList.join('\n'),
    calloutTitle: r.calloutTitle,
    calloutBody: r.calloutBody,
    published: r.published,
  };
}

export function AdminModulesTab({
  user,
  builtInModules,
  customModules,
  hiddenModuleIds,
  onToggleBuiltInModule,
  onFeedback,
}: AdminModulesTabProps) {
  const nextNumber = Math.max(
    17,
    ...builtInModules.map((m) => m.number + 1),
    ...customModules.map((m) => m.number + 1)
  );
  const [form, setForm] = useState<ModuleFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const title = form.title.trim().slice(0, CMS_LIMITS.moduleTitle);
    const shortTitle = (form.shortTitle.trim() || title).slice(0, CMS_LIMITS.moduleShortTitle);
    const summary = form.summary.trim().slice(0, CMS_LIMITS.moduleSummary);
    const plainExplanation = (form.plainExplanation.trim() || summary).slice(
      0,
      CMS_LIMITS.modulePlainExplanation
    );

    if (!title || !summary) {
      onFeedback('err', 'Module title and summary are required.');
      return;
    }

    const safeNumber = Math.min(99, Math.max(1, Math.round(Number(form.number) || nextNumber)));
    const keyPoints = [form.keyPoint1, form.keyPoint2, form.keyPoint3]
      .map((s) => s.trim().slice(0, 240))
      .filter(Boolean)
      .slice(0, CMS_LIMITS.moduleKeyPoints);
    const bulletList = form.bulletLines
      .split('\n')
      .map((s) => s.trim().slice(0, 240))
      .filter(Boolean)
      .slice(0, CMS_LIMITS.moduleBulletList);
    const safeFigure = sanitizeMediaUrl(form.figureSrc);
    if (form.figureSrc.trim() && !safeFigure) {
      onFeedback('err', 'Image URL must be an https:// link or a built-in training image path.');
      return;
    }

    const docId = form.id ?? slugifyId('cmod', shortTitle);
    const existingRecord = form.id ? customModules.find((m) => m.id === form.id) : null;

    setSaving(true);
    try {
      await setDoc(doc(db, COLLECTIONS.customModules, docId), {
        isPublic: true,
        number: safeNumber,
        group: form.group,
        shortTitle,
        title,
        subtitle: form.subtitle.trim().slice(0, CMS_LIMITS.moduleSubtitle),
        summary,
        readTime: (form.readTime.trim() || '6 min').slice(0, CMS_LIMITS.moduleReadTime),
        sourceNote: form.sourceNote.trim().slice(0, CMS_LIMITS.moduleSourceNote),
        keywords: form.keywords.trim().slice(0, CMS_LIMITS.moduleKeywords),
        plainExplanation,
        analogy: form.analogy.trim().slice(0, CMS_LIMITS.moduleAnalogy),
        keyPoints,
        figureSrc: safeFigure,
        figureCaption: form.figureCaption.trim().slice(0, CMS_LIMITS.moduleFigureCaption),
        bodyContent: form.bodyContent.trim().slice(0, CMS_LIMITS.moduleBodyContent),
        bulletList,
        calloutTitle: form.calloutTitle.trim().slice(0, CMS_LIMITS.moduleCalloutTitle),
        calloutBody: form.calloutBody.trim().slice(0, CMS_LIMITS.moduleCalloutBody),
        published: form.published,
        updatedBy: user.uid,
        createdAt: existingRecord?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setForm(null);
      onFeedback('ok', existingRecord ? `Updated module "${title}".` : `Added module "${title}".`);
    } catch (error) {
      if (isQuotaError(error)) {
        onFeedback('quota', 'Daily free-tier write quota reached. Please try again tomorrow.');
      } else {
        try {
          handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.customModules}/${docId}`);
        } catch {
          onFeedback('err', 'Could not save module. Verify your admin permissions and field lengths.');
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    try {
      await deleteDoc(doc(db, COLLECTIONS.customModules, id));
      setConfirmDeleteId(null);
      onFeedback('ok', `Deleted custom module "${title}".`);
    } catch (error) {
      if (isQuotaError(error)) {
        onFeedback('quota', 'Daily write quota reached.');
      } else {
        try {
          handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.customModules}/${id}`);
        } catch {
          onFeedback('err', 'Could not delete module right now.');
        }
      }
    }
  };

  const handleToggleBuiltIn = async (modId: string) => {
    setTogglingId(modId);
    try {
      await onToggleBuiltInModule(modId);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink)]">Custom Training Modules</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Create full lessons with animated figures, takeaways, and callouts. They appear live for every learner.
          </p>
        </div>
        {!form && (
          <button
            type="button"
            onClick={() => setForm(createEmptyModuleForm(nextNumber))}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add lesson
          </button>
        )}
      </div>

      {form && (
        <form
          onSubmit={handleSave}
          className="border-y border-[var(--line)] py-6 space-y-5 admin-tab-enter"
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-[var(--line)]">
            <h3 className="text-base font-bold text-[var(--ink)]">
              {form.id ? 'Edit custom lesson' : 'New custom lesson'}
            </h3>
            <button
              type="button"
              onClick={() => setForm(null)}
              aria-label="Cancel module form"
              className="btn-tactile p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Module #
              </label>
              <input
                type="number"
                min={1}
                max={99}
                value={form.number}
                onChange={(e) => setForm({ ...form, number: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm tabular-nums text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Group
              </label>
              <select
                value={form.group}
                onChange={(e) => setForm({ ...form, group: e.target.value as ModuleGroupId })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              >
                <option value="core">Core FTTH Foundations</option>
                <option value="hardware">Hardware, Optics &amp; Field</option>
                <option value="operations">Operations, OLTs &amp; Routers</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Short Sidebar Title
              </label>
              <input
                type="text"
                maxLength={CMS_LIMITS.moduleShortTitle}
                required
                value={form.shortTitle}
                onChange={(e) => setForm({ ...form, shortTitle: e.target.value })}
                placeholder="e.g. Wi-Fi 6 Tuning"
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Read Time
              </label>
              <input
                type="text"
                maxLength={CMS_LIMITS.moduleReadTime}
                value={form.readTime}
                onChange={(e) => setForm({ ...form, readTime: e.target.value })}
                placeholder="6 min"
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Full Title *
              </label>
              <input
                type="text"
                maxLength={CMS_LIMITS.moduleTitle}
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Wi-Fi 6 Channel Planning & Speed Optimization"
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Subtitle
              </label>
              <input
                type="text"
                maxLength={CMS_LIMITS.moduleSubtitle}
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Practical field steps for apartments and offices"
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
              Card Summary * (shown on Overview Hub)
            </label>
            <textarea
              rows={2}
              maxLength={CMS_LIMITS.moduleSummary}
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Concise 1–2 sentence summary of what interns will learn."
              className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Plain-English Explanation *
              </label>
              <textarea
                rows={3}
                maxLength={CMS_LIMITS.modulePlainExplanation}
                required
                value={form.plainExplanation}
                onChange={(e) => setForm({ ...form, plainExplanation: e.target.value })}
                placeholder="Explain the core idea in friendly everyday language."
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Everyday Analogy
              </label>
              <textarea
                rows={3}
                maxLength={CMS_LIMITS.moduleAnalogy}
                value={form.analogy}
                onChange={(e) => setForm({ ...form, analogy: e.target.value })}
                placeholder="e.g. Like choosing an empty highway lane so cars flow faster."
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              maxLength={240}
              value={form.keyPoint1}
              onChange={(e) => setForm({ ...form, keyPoint1: e.target.value })}
              placeholder="Key takeaway 1"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
            <input
              type="text"
              maxLength={240}
              value={form.keyPoint2}
              onChange={(e) => setForm({ ...form, keyPoint2: e.target.value })}
              placeholder="Key takeaway 2"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
            <input
              type="text"
              maxLength={240}
              value={form.keyPoint3}
              onChange={(e) => setForm({ ...form, keyPoint3: e.target.value })}
              placeholder="Key takeaway 3"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <div className="space-y-4 pt-3 border-t border-[var(--line)]">
            <AnimatedImagePicker
              value={form.figureSrc}
              onChange={(nextUrl) => setForm({ ...form, figureSrc: nextUrl })}
              label="Lesson figure (animated on hover, scroll & zoom)"
            />
            <input
              type="text"
              maxLength={CMS_LIMITS.moduleFigureCaption}
              value={form.figureCaption}
              onChange={(e) => setForm({ ...form, figureCaption: e.target.value })}
              placeholder="Image caption shown below the figure"
              className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            {/* Live Hub Card Preview */}
            <div className="pt-1 space-y-1.5">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                Hub card preview
              </p>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 flex items-center gap-4 max-w-xl">
                {sanitizeMediaUrl(form.figureSrc) && (
                  <div className="img-frame w-24 h-16 rounded-lg overflow-hidden border border-[var(--line)] shrink-0 bg-[var(--surface-muted)]">
                    <img
                      src={sanitizeMediaUrl(form.figureSrc)}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover banner-img-animate"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-[var(--accent-primary)] tabular-nums">
                    Mod {String(form.number || nextNumber).padStart(2, '0')} · {form.readTime || '6 min'}
                  </p>
                  <p className="text-sm font-bold text-[var(--ink)] truncate">
                    {form.title.trim() || 'Lesson title preview'}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)] line-clamp-2">
                    {form.summary.trim() || 'Short summary shown on the Overview Hub.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
              Lesson Body Content (separate paragraphs with a blank line)
            </label>
            <textarea
              rows={5}
              maxLength={CMS_LIMITS.moduleBodyContent}
              value={form.bodyContent}
              onChange={(e) => setForm({ ...form, bodyContent: e.target.value })}
              placeholder="Write detailed step-by-step explanations, CLI examples, or troubleshooting tips..."
              className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
              Checklist / Bullet Points (one per line, max {CMS_LIMITS.moduleBulletList})
            </label>
            <textarea
              rows={3}
              value={form.bulletLines}
              onChange={(e) => setForm({ ...form, bulletLines: e.target.value })}
              placeholder="Check optical RX power before replacing the patch cord&#10;Confirm VLAN ID matches customer profile"
              className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              maxLength={CMS_LIMITS.moduleCalloutTitle}
              value={form.calloutTitle}
              onChange={(e) => setForm({ ...form, calloutTitle: e.target.value })}
              placeholder="Optional callout title (e.g. Safety Tip)"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
            <input
              type="text"
              maxLength={CMS_LIMITS.moduleCalloutBody}
              value={form.calloutBody}
              onChange={(e) => setForm({ ...form, calloutBody: e.target.value })}
              placeholder="Optional callout message"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              maxLength={CMS_LIMITS.moduleSourceNote}
              value={form.sourceNote}
              onChange={(e) => setForm({ ...form, sourceNote: e.target.value })}
              placeholder="Source note (e.g. Internal SOP v2)"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
            <input
              type="text"
              maxLength={CMS_LIMITS.moduleKeywords}
              value={form.keywords}
              onChange={(e) => setForm({ ...form, keywords: e.target.value })}
              placeholder="Search keywords (comma or space separated)"
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--line)]">
            <label className="inline-flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="rounded"
              />
              Published (visible to all learners)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="btn-tactile px-4 py-2 rounded-lg border border-[var(--line)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-tactile inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : form.id ? 'Update lesson' : 'Publish lesson'}
              </button>
            </div>
          </div>
        </form>
      )}

      {customModules.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--ink-muted)] border-y border-[var(--line)]">
          No custom lessons yet. Click <strong className="text-[var(--ink)]">Add lesson</strong> to publish one.
        </p>
      ) : (
        <div className="border-y border-[var(--line)] divide-y divide-[var(--line)]">
          {customModules.map((mod) => {
            const thumb = sanitizeMediaUrl(mod.figureSrc);
            return (
              <div key={mod.id} className="stagger-row py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  {thumb && (
                    <div className="img-frame w-16 h-11 rounded-md overflow-hidden border border-[var(--line)] shrink-0 bg-[var(--surface-muted)]">
                      <img
                        src={thumb}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover banner-img-animate"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums">
                      Mod {String(mod.number).padStart(2, '0')} · {mod.group} ·{' '}
                      {mod.published ? 'Published' : 'Draft'}
                    </p>
                    <p className="text-sm font-bold text-[var(--ink)] truncate">{mod.title}</p>
                    <p className="text-xs text-[var(--ink-secondary)] truncate">{mod.summary}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setForm(recordToForm(mod))}
                    className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  {confirmDeleteId === mod.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(mod.id, mod.title)}
                        className="btn-tactile px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-tactile px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-xs text-[var(--ink)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(mod.id)}
                      className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--ink-secondary)] hover:text-red-600 hover:border-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <section className="space-y-3 pt-4">
        <div>
          <h3 className="text-base font-bold text-[var(--ink)]">Built-in lessons</h3>
          <p className="text-xs text-[var(--ink-muted)]">
            Hide or restore any built-in lesson for learners without deleting source content.
          </p>
        </div>
        <div className="border-y border-[var(--line)] divide-y divide-[var(--line)]">
          {builtInModules.map((mod) => {
            const hidden = hiddenModuleIds.includes(mod.id);
            return (
              <div key={mod.id} className="stagger-row py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium truncate ${hidden ? 'text-[var(--ink-muted)] line-through' : 'text-[var(--ink)]'}`}>
                    <span className="font-mono text-xs tabular-nums mr-2 text-[var(--ink-muted)]">
                      {String(mod.number).padStart(2, '0')}
                    </span>
                    {mod.title}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={togglingId === mod.id}
                  onClick={() => handleToggleBuiltIn(mod.id)}
                  className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                    hidden
                      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--ink)]'
                  }`}
                >
                  {hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {hidden ? 'Hidden · Restore' : 'Visible · Hide'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
