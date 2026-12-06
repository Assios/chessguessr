import { createCookieSessionStorage, redirect } from '@remix-run/node';

const secrets = () => {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is not set');
  return [secret];
};

const secure = process.env.NODE_ENV === 'production';

const sessionStorage = () =>
  createCookieSessionStorage({
    cookie: {
      name: 'cg_session',
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 60 * 60 * 24 * 400,
      secrets: secrets(),
    },
  });

// Short-lived state for the OAuth round trip.
export const oauthStorage = () =>
  createCookieSessionStorage({
    cookie: {
      name: 'cg_oauth',
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/auth',
      maxAge: 60 * 10,
      secrets: secrets(),
    },
  });

export const getUserId = async (request: Request): Promise<string | null> => {
  if (!request.headers.get('Cookie')?.includes('cg_session=')) return null;
  const session = await sessionStorage().getSession(request.headers.get('Cookie'));
  const uid = session.get('uid');
  return typeof uid === 'string' ? uid : null;
};

export const signIn = async (request: Request, uid: string, to: string) => {
  const storage = sessionStorage();
  const session = await storage.getSession(request.headers.get('Cookie'));
  session.set('uid', uid);
  return redirect(to, {
    headers: { 'Set-Cookie': await storage.commitSession(session) },
  });
};

export const signOut = async (request: Request, to: string) => {
  const storage = sessionStorage();
  const session = await storage.getSession(request.headers.get('Cookie'));
  return redirect(to, {
    headers: { 'Set-Cookie': await storage.destroySession(session, { maxAge: 0 }) },
  });
};

export const clearSessionHeader = async (request: Request) => {
  const storage = sessionStorage();
  const session = await storage.getSession(request.headers.get('Cookie'));
  return storage.destroySession(session, { maxAge: 0 });
};

// Only same-site paths, so a crafted link can't bounce players elsewhere.
export const safeReturnTo = (value: unknown) =>
  typeof value === 'string' && /^\/(?![/\\])/.test(value)
    ? value
    : '/';
