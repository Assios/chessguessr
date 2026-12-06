import type { LoaderFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { enabledProviders } from '~/server/oauth.server';
import { getPlayer, toAccount } from '~/server/players.server';
import { clearSessionHeader, getUserId } from '~/server/session.server';

const headers = { 'Cache-Control': 'private, no-store' };

export const loader: LoaderFunction = async ({ request }) => {
  const providers = enabledProviders();
  const uid = await getUserId(request);
  if (!uid) return json({ account: null, providers }, { headers });

  const player = await getPlayer(uid);
  if (!player) {
    return json(
      { account: null, providers },
      { headers: { ...headers, 'Set-Cookie': await clearSessionHeader(request) } }
    );
  }

  return json({ account: toAccount(player), providers }, { headers });
};
