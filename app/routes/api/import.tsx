import type { ActionFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { importToPlayer, toAccount } from '~/server/players.server';
import { getUserId } from '~/server/session.server';
import { utcDate } from '~/utils/utils';

export const action: ActionFunction = async ({ request }) => {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const uid = await getUserId(request);
  if (!uid) return json({ error: 'Not signed in' }, 401);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return json({ error: 'Invalid body' }, 400);

  const player = await importToPlayer(
    uid,
    { stats: body.stats, history: body.history },
    utcDate()
  );
  return json({ account: player ? toAccount(player) : null });
};
