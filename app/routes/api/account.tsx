import type { ActionFunction, LoaderFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { deletePlayer, getPlayer } from '~/server/players.server';
import { clearSessionHeader, getUserId } from '~/server/session.server';

export const loader: LoaderFunction = async ({ request }) => {
  const uid = await getUserId(request);
  const player = uid ? await getPlayer(uid) : null;
  if (!uid || !player) return json({ error: 'Not signed in' }, 401);

  return new Response(JSON.stringify({ id: uid, ...player }, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="chessguessr-account.json"',
      'Cache-Control': 'private, no-store',
    },
  });
};

export const action: ActionFunction = async ({ request }) => {
  if (request.method !== 'DELETE') return json({ error: 'Method not allowed' }, 405);

  const uid = await getUserId(request);
  if (!uid) return json({ error: 'Not signed in' }, 401);

  await deletePlayer(uid);
  return json(
    { deleted: true },
    { headers: { 'Set-Cookie': await clearSessionHeader(request) } }
  );
};
