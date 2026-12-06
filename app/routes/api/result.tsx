import type { ActionFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { getGames } from '~/models/game.server';
import { commit } from '~/server/firestore.server';
import { savePlayerResult, toAccount } from '~/server/players.server';
import { scoreGame } from '~/server/results';
import { getUserId } from '~/server/session.server';
import { utcDate } from '~/utils/utils';

const DAY = 86400000;

export const action: ActionFunction = async ({ request }) => {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const body = await request.json().catch(() => null);
  const games = await getGames();
  const game = Number.isInteger(body?.id) ? games[body.id - 1] : undefined;
  const today = utcDate();
  if (!game || game.date > today) return json({ error: 'Unknown puzzle' }, 400);

  const scored = scoreGame(body.moves, game.solution);
  if (!scored) return json({ error: 'Invalid moves' }, 400);

  // A daily game finished just after midnight UTC still counts as that day's.
  const daily =
    body.daily === true &&
    (game.date === today || game.date === utcDate(Date.now() - DAY));
  const uid = await getUserId(request);

  if (daily) {
    await commit([
      {
        increment: `stats/${game.id}`,
        by: scored.solved ? { solved: 1, turns: scored.entry.t } : { failed: 1 },
      },
    ]);
  }

  if (!uid) return json({ account: null });

  const player = await savePlayerResult(uid, game.date, {
    ...scored.entry,
    a: daily ? 0 : 1,
  });
  return json({ account: player ? toAccount(player) : null });
};
