import type { ActiveModuleQuiz, ActiveQuizQuestion, QuizQuestionRaw } from '../types/training';

const STORAGE_KEY_PREFIX = 'ftth_hub_last_qids_';
const ROUND_KEY_PREFIX = 'ftth_hub_round_';

function fisherYatesShuffle<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function readPreviousIds(moduleId: string): string[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY_PREFIX + moduleId);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePreviousIds(moduleId: string, ids: string[]): void {
  try {
    sessionStorage.setItem(STORAGE_KEY_PREFIX + moduleId, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

function nextRoundNumber(moduleId: string, currentRound?: number): number {
  if (typeof currentRound === 'number') {
    const next = currentRound + 1;
    try {
      sessionStorage.setItem(ROUND_KEY_PREFIX + moduleId, String(next));
    } catch {
      // Ignore
    }
    return next;
  }
  try {
    const raw = sessionStorage.getItem(ROUND_KEY_PREFIX + moduleId);
    const prev = raw ? parseInt(raw, 10) : 0;
    const next = Number.isFinite(prev) && prev > 0 ? prev + 1 : 1;
    sessionStorage.setItem(ROUND_KEY_PREFIX + moduleId, String(next));
    return next;
  } catch {
    return 1;
  }
}

function shuffleQuestionOptions(raw: QuizQuestionRaw): ActiveQuizQuestion {
  const indexed = raw.options.map((text, originalIndex) => ({
    text,
    isCorrect: originalIndex === raw.correctIndex,
  }));
  const shuffled = fisherYatesShuffle(indexed);
  const correctIndex = shuffled.findIndex((item) => item.isCorrect);
  return {
    id: raw.id,
    question: raw.question,
    topic: raw.topic,
    options: shuffled.map((item) => item.text),
    correctIndex,
    explanation: raw.explanation,
  };
}

/**
 * Draws `count` fresh random questions from `pool`, prioritizing questions
 * that were NOT shown in the immediately preceding round or before the last
 * page refresh. Also shuffles answer option positions (A/B/C/D) every time.
 */
export function buildRandomQuiz(
  moduleId: string,
  pool: QuizQuestionRaw[],
  count = 4,
  excludeIds?: string[],
  currentRound?: number
): ActiveModuleQuiz {
  const previousIds = new Set(excludeIds ?? readPreviousIds(moduleId));
  const unseen = pool.filter((q) => !previousIds.has(q.id));
  const seen = pool.filter((q) => previousIds.has(q.id));

  let selected: QuizQuestionRaw[];
  if (unseen.length >= count) {
    selected = fisherYatesShuffle(unseen).slice(0, count);
  } else {
    selected = [
      ...fisherYatesShuffle(unseen),
      ...fisherYatesShuffle(seen).slice(0, Math.max(0, count - unseen.length)),
    ];
  }

  savePreviousIds(
    moduleId,
    selected.map((q) => q.id)
  );

  return {
    round: nextRoundNumber(moduleId, currentRound),
    questions: selected.map(shuffleQuestionOptions),
    answers: {},
    poolSize: pool.length,
  };
}
