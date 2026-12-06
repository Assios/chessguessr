import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDaily,
  emptyStats,
  importLocal,
  longestStreak,
  recordResult,
  sanitizeEntry,
  scoreGame,
} from '../app/server/results';
import type { Player } from '../app/server/results';

const solution = ['Rd6', 'Qf7', 'Rxg6+', 'Kf8', 'Rh8+'];
const wrong = ['Qf7', 'Rd6', 'Rxg6+', 'Kf8', 'Rh8+'];

const player = (extra: Partial<Player> = {}): Player => ({
  name: 'p',
  createdAt: '2026-01-01T00:00:00.000Z',
  history: {},
  ...extra,
});

test('scoreGame scores a solve from the submitted moves', () => {
  const scored = scoreGame([wrong, solution], solution);
  assert.deepEqual(scored, {
    solved: true,
    entry: { s: 'W', t: 2, g: ['yyggg', 'ggggg'], a: 0 },
  });
});

test('scoreGame needs five wrong rows for a loss', () => {
  assert.equal(scoreGame([wrong, wrong], solution), null);
  assert.equal(scoreGame(Array(5).fill(wrong), solution)?.entry.s, 'L');
});

test('scoreGame rejects rows after the solve and malformed input', () => {
  assert.equal(scoreGame([solution, wrong], solution), null);
  assert.equal(scoreGame([['a', 'b']], solution), null);
  assert.equal(scoreGame('nope', solution), null);
  assert.equal(scoreGame([], solution), null);
});

test('applyDaily matches the client streak rule', () => {
  const win = { s: 'W' as const, t: 3, g: ['xxxxx', 'xxxxx', 'ggggg'], a: 0 as const };
  const loss = { s: 'L' as const, t: 5, g: Array(5).fill('xxxxx'), a: 0 as const };

  const first = applyDaily(emptyStats(), '2026-12-01', win);
  assert.equal(first.currentStreak, 1);
  assert.equal(first.guesses[3], 1);

  const next = applyDaily(first, '2026-12-02', win);
  assert.equal(next.currentStreak, 2);

  const gap = applyDaily(next, '2026-12-04', win);
  assert.equal(gap.currentStreak, 1);

  const lost = applyDaily(gap, '2026-12-05', loss);
  assert.deepEqual([lost.currentStreak, lost.guesses.failed, lost.gamesPlayed], [0, 1, 4]);
});

test('recordResult keeps the first result and leaves stats alone for the archive', () => {
  const win = { s: 'W' as const, t: 1, g: ['ggggg'], a: 0 as const };
  const once = recordResult(player(), '2026-12-01', win);
  assert.equal(once.recorded, true);
  assert.equal(once.player.stats?.gamesPlayed, 1);

  const again = recordResult(once.player, '2026-12-01', { ...win, t: 2 });
  assert.equal(again.recorded, false);
  assert.equal(again.player.history['2026-12-01'].t, 1);

  const archive = recordResult(player(), '2025-01-01', { ...win, a: 1 });
  assert.equal(archive.player.stats, undefined);
});

test('sanitizeEntry only accepts consistent rows', () => {
  assert.ok(sanitizeEntry({ s: 'W', t: 2, g: ['xyxbd', 'ggggg'], a: 0 }));
  assert.equal(sanitizeEntry({ s: 'W', t: 2, g: ['xyxbd', 'gggxg'], a: 0 }), null);
  assert.equal(sanitizeEntry({ s: 'L', t: 2, g: ['xxxxx', 'xxxxx'], a: 0 }), null);
  assert.equal(sanitizeEntry({ s: 'W', t: 1, g: ['GGGGG'], a: 0 }), null);
});

test('importLocal sets the baseline once and merges history without overwriting', () => {
  const today = '2026-12-06';
  const now = '2026-12-06T12:00:00.000Z';
  const stats = { gamesPlayed: 40, currentStreak: 7, lastPlayed: '2026-12-05', guesses: { 1: 1, 2: 9, 3: 20, 4: 5, 5: 2, failed: 3 } };
  const history = {
    '2026-12-05': { s: 'W', t: 1, g: ['ggggg'], a: 0 },
    '2026-12-07': { s: 'W', t: 1, g: ['ggggg'], a: 0 },
    'bad': { s: 'W', t: 1, g: ['ggggg'], a: 0 },
  };

  const imported = importLocal(player(), { stats, history }, today, now);
  assert.deepEqual(imported.stats, stats);
  assert.equal(imported.importedAt, now);
  assert.deepEqual(Object.keys(imported.history), ['2026-12-05']);
  assert.equal(imported.history['2026-12-05'].i, 1);

  const second = importLocal(imported, { stats: { ...stats, gamesPlayed: 999 } }, today, now);
  assert.equal(second.stats?.gamesPlayed, 40);

  const existing = player({ history: { '2026-12-05': { s: 'L', t: 5, g: Array(5).fill('xxxxx'), a: 0 } } });
  assert.equal(importLocal(existing, { history }, today, now).history['2026-12-05'].s, 'L');
});

test('importLocal only marks the import done when it takes the device stats', () => {
  const today = '2026-12-06';
  const local = { gamesPlayed: 40, currentStreak: 7, lastPlayed: '2026-12-05', guesses: { 1: 1, 2: 9, 3: 20, 4: 5, 5: 2, failed: 3 } };

  const historyOnly = importLocal(player(), { history: {} }, today, 'now');
  assert.equal(historyOnly.importedAt, undefined);

  const playedSinceSignUp = player({ stats: { ...local, gamesPlayed: 2 } });
  assert.equal(importLocal(playedSinceSignUp, { stats: local }, today, 'now').stats?.gamesPlayed, 40);

  const playedMore = player({ stats: { ...local, gamesPlayed: 50 } });
  const kept = importLocal(playedMore, { stats: local }, today, 'now');
  assert.equal(kept.stats?.gamesPlayed, 50);
  assert.equal(kept.importedAt, undefined);
});

test('longestStreak follows the daily streak rule and ignores archive games', () => {
  const w = (a: 0 | 1 = 0) => ({ s: 'W' as const, t: 1, g: ['ggggg'], a });
  const l = { s: 'L' as const, t: 5, g: Array(5).fill('xxxxx'), a: 0 as const };
  assert.equal(longestStreak({}), 0);
  assert.equal(
    longestStreak({
      '2026-11-01': w(), '2026-11-02': w(), '2026-11-03': w(),
      '2026-11-04': l, '2026-11-05': w(), '2026-11-07': w(), '2026-11-08': w(1),
    }),
    3
  );
});

test('recordResult and importLocal keep the best streak', () => {
  const stats = { ...emptyStats(), gamesPlayed: 10, currentStreak: 6, lastPlayed: '2026-12-04' };
  const imported = importLocal(player(), { stats }, '2026-12-06', 'now');
  assert.equal(imported.bestStreak, 6);

  const lost = recordResult(imported, '2026-12-05', { s: 'L', t: 5, g: Array(5).fill('xxxxx'), a: 0 });
  assert.equal(lost.player.stats?.currentStreak, 0);
  assert.equal(lost.player.bestStreak, 6);
});
