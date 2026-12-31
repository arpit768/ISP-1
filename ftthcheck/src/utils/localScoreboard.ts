export interface LocalLeaderboardEntry {
  id: string;
  displayName: string;
  totalCorrect: number;
  totalSlots: number;
  accuracyPct: number;
  completedModules: number;
  bestRoundScore: number;
  totalBankSize: number;
  routerLabScore: number;
  routerLabMax: number;
  combinedScore: number;
  updatedAt: string;
}

export const LOCAL_LEADERBOARD_STORAGE_KEY = 'ftth_hub_local_leaderboard';
export const LOCAL_PLAYER_NAME_KEY = 'ftth_hub_player_name';
export const MAX_DISPLAY_NAME = 60;
export const MAX_LEADERBOARD_ENTRIES = 50;

export function sanitizeDisplayName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_DISPLAY_NAME);
  return cleaned.length > 0 ? cleaned : 'FTTH Learner';
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function sortLeaderboard(list: LocalLeaderboardEntry[]): LocalLeaderboardEntry[] {
  return [...list]
    .sort((a, b) => {
      if (b.combinedScore !== a.combinedScore) return b.combinedScore - a.combinedScore;
      if (b.bestRoundScore !== a.bestRoundScore) return b.bestRoundScore - a.bestRoundScore;
      if (b.routerLabScore !== a.routerLabScore) return b.routerLabScore - a.routerLabScore;
      if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
      if (b.completedModules !== a.completedModules) return b.completedModules - a.completedModules;
      return a.displayName.localeCompare(b.displayName);
    })
    .slice(0, MAX_LEADERBOARD_ENTRIES);
}

function normalizeEntry(raw: unknown): LocalLeaderboardEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.displayName !== 'string' || !r.displayName.trim()) return null;

  const totalSlots = Math.min(200, Math.max(1, Math.round(Number(r.totalSlots) || 64)));
  const totalCorrect = Math.min(totalSlots, Math.max(0, Math.round(Number(r.totalCorrect) || 0)));
  const bestRoundScore = Math.min(
    totalSlots,
    Math.max(totalCorrect, Math.round(Number(r.bestRoundScore) || totalCorrect))
  );
  const accuracyPct = Math.min(
    100,
    Math.max(0, Math.round(Number(r.accuracyPct) || (totalCorrect / totalSlots) * 100))
  );
  const completedModules = Math.min(50, Math.max(0, Math.round(Number(r.completedModules) || 0)));
  const totalBankSize = Math.min(1000, Math.max(1, Math.round(Number(r.totalBankSize) || 160)));
  const routerLabMax = Math.min(300, Math.max(1, Math.round(Number(r.routerLabMax) || 180)));
  const routerLabScore = Math.min(
    routerLabMax,
    Math.max(0, Math.round(Number(r.routerLabScore) || 0))
  );
  const combinedScore = bestRoundScore + routerLabScore;
  const displayName = sanitizeDisplayName(r.displayName);
  const id =
    typeof r.id === 'string' && r.id.trim()
      ? r.id.trim().slice(0, 128)
      : `local-${displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
  const updatedAt =
    typeof r.updatedAt === 'string' && !Number.isNaN(Date.parse(r.updatedAt))
      ? r.updatedAt
      : new Date().toISOString();

  return {
    id,
    displayName,
    totalCorrect,
    totalSlots,
    accuracyPct,
    completedModules,
    bestRoundScore,
    totalBankSize,
    routerLabScore,
    routerLabMax,
    combinedScore,
    updatedAt,
  };
}

export function readLocalLeaderboard(): LocalLeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: LocalLeaderboardEntry[] = [];
    for (const item of parsed) {
      const normalized = normalizeEntry(item);
      if (normalized) valid.push(normalized);
    }
    return sortLeaderboard(valid);
  } catch {
    return [];
  }
}

export function saveLocalLeaderboard(entries: LocalLeaderboardEntry[]): void {
  try {
    localStorage.setItem(LOCAL_LEADERBOARD_STORAGE_KEY, JSON.stringify(sortLeaderboard(entries)));
  } catch {
    // Ignore storage errors (e.g., private mode quota)
  }
}

export function readStoredPlayerName(): string {
  try {
    return sanitizeDisplayName(localStorage.getItem(LOCAL_PLAYER_NAME_KEY) || '');
  } catch {
    return '';
  }
}

export function saveStoredPlayerName(name: string): void {
  try {
    localStorage.setItem(LOCAL_PLAYER_NAME_KEY, sanitizeDisplayName(name));
  } catch {
    // Ignore storage errors
  }
}

export function upsertLocalScore(
  existing: LocalLeaderboardEntry[],
  payload: {
    displayName: string;
    totalCorrect: number;
    totalSlots: number;
    completedModules: number;
    bestRoundScore: number;
    totalBankSize: number;
    routerLabScore: number;
    routerLabMax: number;
  }
): { entries: LocalLeaderboardEntry[]; savedEntry: LocalLeaderboardEntry; isUpdate: boolean } {
  const safeName = sanitizeDisplayName(payload.displayName);
  const nameKey = safeName.toLowerCase();
  const prevIdx = existing.findIndex((e) => e.displayName.toLowerCase() === nameKey);
  const prev = prevIdx >= 0 ? existing[prevIdx] : null;

  const safeSlots = Math.min(200, Math.max(1, Math.round(payload.totalSlots)));
  const safeCorrect = Math.min(safeSlots, Math.max(0, Math.round(payload.totalCorrect)));
  const safeBestQuiz = Math.min(
    safeSlots,
    Math.max(prev?.bestRoundScore ?? 0, safeCorrect, Math.round(payload.bestRoundScore))
  );
  const safeAccuracy = Math.min(100, Math.max(0, Math.round((safeCorrect / safeSlots) * 100)));
  const safeModules = Math.min(
    50,
    Math.max(prev?.completedModules ?? 0, Math.round(payload.completedModules))
  );
  const safeBank = Math.min(1000, Math.max(1, Math.round(payload.totalBankSize)));
  const safeLabMax = Math.min(300, Math.max(1, Math.round(payload.routerLabMax)));
  const safeLabScore = Math.min(
    safeLabMax,
    Math.max(prev?.routerLabScore ?? 0, Math.round(payload.routerLabScore))
  );

  const savedEntry: LocalLeaderboardEntry = {
    id: prev?.id ?? `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    displayName: safeName,
    totalCorrect: safeCorrect,
    totalSlots: safeSlots,
    accuracyPct: safeAccuracy,
    completedModules: safeModules,
    bestRoundScore: safeBestQuiz,
    totalBankSize: safeBank,
    routerLabScore: safeLabScore,
    routerLabMax: safeLabMax,
    combinedScore: safeBestQuiz + safeLabScore,
    updatedAt: new Date().toISOString(),
  };

  const next =
    prevIdx >= 0
      ? existing.map((e, i) => (i === prevIdx ? savedEntry : e))
      : [...existing, savedEntry];
  const sorted = sortLeaderboard(next);
  saveLocalLeaderboard(sorted);
  saveStoredPlayerName(safeName);

  return { entries: sorted, savedEntry, isUpdate: prevIdx >= 0 };
}

export function deleteLocalEntry(
  existing: LocalLeaderboardEntry[],
  id: string
): LocalLeaderboardEntry[] {
  const next = existing.filter((e) => e.id !== id);
  saveLocalLeaderboard(next);
  return next;
}

export function clearLocalLeaderboard(): LocalLeaderboardEntry[] {
  saveLocalLeaderboard([]);
  return [];
}

export function exportLeaderboardJson(entries: LocalLeaderboardEntry[]): string {
  return JSON.stringify(
    {
      app: 'FTTH & ISP Intern Training Hub',
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: sortLeaderboard(entries),
    },
    null,
    2
  );
}

export function importLeaderboardJson(
  rawJson: string,
  existing: LocalLeaderboardEntry[]
): { entries: LocalLeaderboardEntry[]; importedCount: number } {
  const parsed = JSON.parse(rawJson);
  const rawList = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { entries?: unknown }).entries)
    ? (parsed as { entries: unknown[] }).entries
    : null;

  if (!rawList) {
    throw new Error('Invalid JSON format. Expected a scoreboard backup array or object.');
  }

  let current = [...existing];
  let importedCount = 0;

  for (const item of rawList) {
    const entry = normalizeEntry(item);
    if (!entry) continue;
    const res = upsertLocalScore(current, {
      displayName: entry.displayName,
      totalCorrect: entry.totalCorrect,
      totalSlots: entry.totalSlots,
      completedModules: entry.completedModules,
      bestRoundScore: entry.bestRoundScore,
      totalBankSize: entry.totalBankSize,
      routerLabScore: entry.routerLabScore,
      routerLabMax: entry.routerLabMax,
    });
    current = res.entries;
    importedCount += 1;
  }

  return { entries: sortLeaderboard(current), importedCount };
}
