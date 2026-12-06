import type { LoaderFunction } from '@remix-run/node';
import { redirect } from '@remix-run/node';
import { authorizationUrl, isProvider } from '~/server/oauth.server';
import { oauthStorage, safeReturnTo } from '~/server/session.server';

export const loader: LoaderFunction = async ({ request, params }) => {
  const provider = params.provider;
  if (!isProvider(provider)) throw new Response('Not Found', { status: 404 });

  const { url, state, verifier } = authorizationUrl(request, provider);
  const storage = oauthStorage();
  const session = await storage.getSession();
  session.set('state', state);
  session.set('verifier', verifier);
  session.set('provider', provider);
  session.set(
    'returnTo',
    safeReturnTo(new URL(request.url).searchParams.get('returnTo'))
  );

  return redirect(url, {
    headers: { 'Set-Cookie': await storage.commitSession(session) },
  });
};
