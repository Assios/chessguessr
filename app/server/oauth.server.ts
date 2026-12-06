import { createHash, randomBytes } from 'crypto';

export type Provider = 'lichess' | 'google';

export type Identity = { provider: Provider; id: string; name: string };

const LICHESS = 'https://lichess.org';
const LICHESS_CLIENT_ID = 'chessguessr.com';

const randomToken = () => randomBytes(32).toString('base64url');

export const enabledProviders = (): Provider[] =>
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? ['lichess', 'google']
    : ['lichess'];

export const isProvider = (value: unknown): value is Provider =>
  enabledProviders().includes(value as Provider);

export const callbackUrl = (request: Request, provider: Provider) =>
  `${new URL(request.url).origin}/auth/${provider}/callback`;

export const authorizationUrl = (request: Request, provider: Provider) => {
  const state = randomToken();
  const verifier = randomToken();
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const redirectUri = callbackUrl(request, provider);

  const url =
    provider === 'lichess'
      ? new URL(`${LICHESS}/oauth`)
      : new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: provider === 'lichess' ? LICHESS_CLIENT_ID : String(process.env.GOOGLE_CLIENT_ID),
    redirect_uri: redirectUri,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
    ...(provider === 'google' ? { scope: 'openid profile', prompt: 'select_account' } : {}),
  }).toString();

  return { url: url.toString(), state, verifier };
};

const postForm = async (url: string, form: Record<string, string>) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams(form).toString(),
  });
  if (!response.ok) throw new Error(`Token request failed (${response.status})`);
  return (await response.json()) as Record<string, any>;
};

export const exchangeCode = async (
  request: Request,
  provider: Provider,
  code: string,
  verifier: string
): Promise<Identity> => {
  const redirectUri = callbackUrl(request, provider);

  if (provider === 'lichess') {
    const { access_token } = await postForm(`${LICHESS}/api/token`, {
      grant_type: 'authorization_code',
      code,
      code_verifier: verifier,
      redirect_uri: redirectUri,
      client_id: LICHESS_CLIENT_ID,
    });
    const headers = { Authorization: `Bearer ${access_token}` };
    const response = await fetch(`${LICHESS}/api/account`, { headers });
    if (!response.ok) throw new Error(`Lichess account request failed (${response.status})`);
    const account = (await response.json()) as { id: string; username: string };
    // The token is only needed to read the username.
    await fetch(`${LICHESS}/api/token`, { method: 'DELETE', headers }).catch(() => {});
    return { provider, id: account.id, name: account.username };
  }

  const { id_token } = await postForm('https://oauth2.googleapis.com/token', {
    grant_type: 'authorization_code',
    code,
    code_verifier: verifier,
    redirect_uri: redirectUri,
    client_id: String(process.env.GOOGLE_CLIENT_ID),
    client_secret: String(process.env.GOOGLE_CLIENT_SECRET),
  });
  // Received straight from Google's token endpoint over TLS, so the ID token
  // doesn't need its signature checked (OpenID Connect Core 3.1.3.7).
  const claims = JSON.parse(
    Buffer.from(String(id_token).split('.')[1], 'base64url').toString('utf8')
  );
  if (claims.aud !== process.env.GOOGLE_CLIENT_ID || !claims.sub) {
    throw new Error('Unexpected Google ID token');
  }
  return {
    provider,
    id: String(claims.sub),
    name: String(claims.given_name || claims.name || 'Player'),
  };
};
