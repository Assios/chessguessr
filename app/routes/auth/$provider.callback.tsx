import type { LoaderFunction } from '@remix-run/node';
import { redirect } from '@remix-run/node';
import { exchangeCode, isProvider } from '~/server/oauth.server';
import { findOrCreatePlayer } from '~/server/players.server';
import {
  getUserId,
  oauthStorage,
  safeReturnTo,
  signIn,
} from '~/server/session.server';

export const loader: LoaderFunction = async ({ request, params }) => {
  const provider = params.provider;
  if (!isProvider(provider)) throw new Response('Not Found', { status: 404 });

  const url = new URL(request.url);
  const storage = oauthStorage();
  const oauth = await storage.getSession(request.headers.get('Cookie'));
  const returnTo = safeReturnTo(oauth.get('returnTo'));
  const clearOauth = await storage.destroySession(oauth, { maxAge: 0 });

  const code = url.searchParams.get('code');
  const valid =
    code &&
    oauth.get('provider') === provider &&
    oauth.get('state') &&
    url.searchParams.get('state') === oauth.get('state');

  if (!valid) {
    return redirect(returnTo, { headers: { 'Set-Cookie': clearOauth } });
  }

  try {
    const identity = await exchangeCode(request, provider, code, oauth.get('verifier'));
    const uid = await findOrCreatePlayer(identity, await getUserId(request));
    const response = await signIn(request, uid, returnTo);
    response.headers.append('Set-Cookie', clearOauth);
    return response;
  } catch (error) {
    console.error(`Sign-in with ${provider} failed`, error);
    const separator = returnTo.includes('?') ? '&' : '?';
    return redirect(`${returnTo}${separator}signin=failed`, {
      headers: { 'Set-Cookie': clearOauth },
    });
  }
};
