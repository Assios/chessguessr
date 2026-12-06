import { rowCodes, scoreGuess } from '../utils/scoring';
import type { HistoryEntry } from '../utils/history';
import type { PlayerStats } from '../utils/types';

export type StoredEntry = HistoryEntry & { i?: 1 };

export type Player = {
  name: string;
  createdAt: string;
  lichess?: string;
  lichessName?: string;
  google?: string;
  stats?: PlayerStats;
  importedAt?: string;
  bestStreak?: number;
  history: Record<string, StoredEntry>;
};

const DAY = 86400000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CODES = /^[gydbx]{5}$/;

export const emptyStats = (): PlayerStats => ({
  gamesPlayed: 0,
  currentStreak: 0,
  lastPlayed: null,
  guesses: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, failed: 0 },
});

// Scores a finished game from the moves the player submitted, so the stored
// result never depends on what the browser claims.
export const scoreGame = (
  rows: unknown,
  solution: string[]
): { entry: HistoryEntry; solved: boolean } | null => {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 5) return null;
  if (
    !rows.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 5 &&
        row.every((move) => typeof move === 'string' && move.length <= 10)
    )
  ) {
    return null;
  }

  const guesses = rows as string[][];
  const solvedAt = guesses.findIndex((row) => row.join() === solution.join());
  const solved = solvedAt !== -1;
  if (solved ? solvedAt !== guesses.length - 1 : guesses.length !== 5) return null;

  const g = rowCodes(guesses.map((row) => scoreGuess(row, solution)));
  return { entry: { s: solved ? 'W' : 'L', t: g.length, g, a: 0 }, solved };
};

// Same rule as the daily game in useChessguessr.
export const applyDaily = (
  stats: PlayerStats,
  date: string,
  entry: HistoryEntry
): PlayerStats => {
  const guesses = { ...stats.guesses };
  if (entry.s === 'L') {
    guesses.failed += 1;
    return { ...stats, gamesPlayed: stats.gamesPlayed + 1, lastPlayed: date, currentStreak: 0, guesses };
  }

  guesses[entry.t] += 1;
  const continues =
    !!stats.lastPlayed && Date.parse(date) - Date.parse(stats.lastPlayed) === DAY;
  return {
    ...stats,
    gamesPlayed: stats.gamesPlayed + 1,
    lastPlayed: date,
    currentStreak: continues ? stats.currentStreak + 1 : 1,
    guesses,
  };
};

// Longest run of daily wins in the history, with the same rule as applyDaily.
export const longestStreak = (history: Record<string, HistoryEntry>) => {
  let best = 0;
  let current = 0;
  let previous: string | null = null;
  for (const date of Object.keys(history).sort()) {
    const entry = history[date];
    if (entry.a) continue;
    if (entry.s === 'L') current = 0;
    else current = previous && Date.parse(date) - Date.parse(previous) === DAY ? current + 1 : 1;
    previous = date;
    best = Math.max(best, current);
  }
  return best;
};

export const bestStreak = (player: Player) =>
  Math.max(player.bestStreak ?? 0, player.stats?.currentStreak ?? 0, longestStreak(player.history));

const withBestStreak = (player: Player): Player => ({ ...player, bestStreak: bestStreak(player) });

// The first result for a puzzle wins, as in the local history.
export const recordResult = (
  player: Player,
  date: string,
  entry: HistoryEntry
): { player: Player; recorded: boolean } => {
  if (player.history[date]) return { player, recorded: false };
  const history = { ...player.history, [date]: entry };
  const stats = entry.a ? player.stats : applyDaily(player.stats ?? emptyStats(), date, entry);
  return { player: withBestStreak({ ...player, history, stats }), recorded: true };
};

const count = (value: unknown, max = 100000) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(0, Math.floor(value)))
    : 0;

export const sanitizeStats = (value: unknown): PlayerStats | null => {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, any>;
  const g = v.guesses && typeof v.guesses === 'object' ? v.guesses : {};
  const stats: PlayerStats = {
    gamesPlayed: count(v.gamesPlayed),
    currentStreak: count(v.currentStreak),
    lastPlayed: typeof v.lastPlayed === 'string' && DATE.test(v.lastPlayed) ? v.lastPlayed : null,
    guesses: {
      1: count(g[1]),
      2: count(g[2]),
      3: count(g[3]),
      4: count(g[4]),
      5: count(g[5]),
      failed: count(g.failed),
    },
  };
  return stats.gamesPlayed > 0 ? stats : null;
};

export const sanitizeEntry = (value: unknown): HistoryEntry | null => {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, any>;
  if (v.s !== 'W' && v.s !== 'L') return null;
  if (!Array.isArray(v.g) || v.g.length < 1 || v.g.length > 5) return null;
  if (!v.g.every((codes: unknown) => typeof codes === 'string' && CODES.test(codes))) return null;
  if (v.t !== v.g.length) return null;
  if (v.s === 'W' ? v.g[v.g.length - 1] !== 'ggggg' : v.g.length !== 5) return null;
  return { s: v.s, t: v.t, g: v.g, a: v.a === 1 ? 1 : 0 };
};

// Imported rows are marked, since the server can't re-score them.
export const importLocal = (
  player: Player,
  input: { stats?: unknown; history?: unknown },
  today: string,
  now: string
): Player => {
  const history = { ...player.history };
  if (input.history && typeof input.history === 'object') {
    for (const [date, raw] of Object.entries(input.history).slice(0, 5000)) {
      if (!DATE.test(date) || date > today || history[date]) continue;
      const entry = sanitizeEntry(raw);
      if (entry) history[date] = { ...entry, i: 1 };
    }
  }

  // The device's counters are taken once, unless the account has already
  // played more games since signing up.
  const stats = sanitizeStats(input.stats);
  if (player.importedAt || !stats || stats.gamesPlayed <= (player.stats?.gamesPlayed ?? 0)) {
    return withBestStreak({ ...player, history });
  }
  return withBestStreak({ ...player, history, stats, importedAt: now });
};
