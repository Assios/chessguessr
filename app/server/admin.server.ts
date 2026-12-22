import { getGames } from '~/models/game.server';
import { utcDate } from '~/utils/utils';
import type { PuzzleStats } from '~/utils/types';
import { getDoc, listDocs } from './firestore.server';
import type { Player } from './results';
import { bestStreak } from './results';
import { getUserId } from './session.server';

// The identity doc is only ever written by the Lichess OAuth callback, so it
// proves which account Lichess user "assios" signed in to.
const ADMIN_IDENTITY = 'identities/lichess:assios';

const notFound = () =>
  new Response('Not Found', { status: 404, headers: { 'Cache-Control': 'private, no-store' } });

export const isAdmin = async (request: Request) => {
  const uid = await getUserId(request);
  if (!uid) return false;
  const identity = await getDoc<{ uid: string }>(ADMIN_IDENTITY);
  return !!identity && identity.uid === uid;
};

export const requireAdmin = async (request: Request) => {
  if (!(await isAdmin(request))) throw notFound();
};

const DAY = 86400000;

export type AdminSignup = {
  name: string;
  lichess: string | null;
  google: boolean;
  createdAt: string;
  imported: boolean;
  gamesPlayed: number;
  results: number;
};

export type AdminData = {
  generatedAt: string;
  totals: {
    accounts: number;
    today: number;
    week: number;
    lichessOnly: number;
    googleOnly: number;
    both: number;
    imported: number;
    results: number;
    importedResults: number;
  };
  signupsByDay: { date: string; count: number }[];
  daily: {
    date: string;
    id: number;
    solved: number;
    failed: number;
    avgTurns: number | null;
    accounts: number;
  }[];
  topStreaks: { name: string; lichess: string | null; current: number; best: number }[];
  recent: AdminSignup[];
};

export const getAdminData = async (): Promise<AdminData> => {
  const now = Date.now();
  const today = utcDate(now);
  const weekAgo = utcDate(now - 6 * DAY);
  const games = await getGames();
  const dailyDates = Array.from({ length: 7 }, (_, i) => utcDate(now - i * DAY));
  const puzzles = dailyDates
    .map((date) => games.find((game) => game.date === date))
    .filter((game): game is NonNullable<typeof game> => !!game);

  const [players, counters] = await Promise.all([
    listDocs<Player>('players'),
    Promise.all(puzzles.map((game) => getDoc<PuzzleStats>(`stats/${game.id}`))),
  ]);

  const signupDay = (player: Player) => player.createdAt.slice(0, 10);
  const name = (player: Player) => player.lichessName ?? player.name;
  const entries = players.flatMap((player) => Object.values(player.history ?? {}));

  const byDay = new Map<string, number>();
  for (const player of players) {
    byDay.set(signupDay(player), (byDay.get(signupDay(player)) ?? 0) + 1);
  }
  const firstDay = [...byDay.keys()].sort()[0] ?? today;
  const signupsByDay: AdminData['signupsByDay'] = [];
  for (let t = Date.parse(firstDay); utcDate(t) <= today; t += DAY) {
    signupsByDay.push({ date: utcDate(t), count: byDay.get(utcDate(t)) ?? 0 });
  }

  return {
    generatedAt: new Date(now).toISOString(),
    totals: {
      accounts: players.length,
      today: players.filter((p) => signupDay(p) === today).length,
      week: players.filter((p) => signupDay(p) >= weekAgo).length,
      lichessOnly: players.filter((p) => p.lichess && !p.google).length,
      googleOnly: players.filter((p) => p.google && !p.lichess).length,
      both: players.filter((p) => p.lichess && p.google).length,
      imported: players.filter((p) => p.importedAt).length,
      results: entries.length,
      importedResults: entries.filter((entry) => entry.i).length,
    },
    signupsByDay: signupsByDay.slice(-30),
    daily: puzzles.map((game, i) => {
      const { solved = 0, failed = 0, turns = 0 } = counters[i] ?? {};
      return {
        date: game.date,
        id: game.id,
        solved,
        failed,
        avgTurns: solved ? turns / solved : null,
        accounts: players.filter((p) => {
          const entry = p.history?.[game.date];
          return entry && !entry.a && !entry.i;
        }).length,
      };
    }),
    topStreaks: players
      .map((p) => ({
        name: name(p),
        lichess: p.lichessName ?? null,
        current: p.stats?.currentStreak ?? 0,
        best: bestStreak({ ...p, history: p.history ?? {} }),
      }))
      .filter((p) => p.best > 0)
      .sort((a, b) => b.current - a.current || b.best - a.best)
      .slice(0, 10),
    recent: [...players]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50)
      .map((p) => ({
        name: name(p),
        lichess: p.lichessName ?? null,
        google: !!p.google,
        createdAt: p.createdAt,
        imported: !!p.importedAt,
        gamesPlayed: p.stats?.gamesPlayed ?? 0,
        results: Object.keys(p.history ?? {}).length,
      })),
  };
};
