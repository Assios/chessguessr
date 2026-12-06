import type { ActionFunction, LoaderFunction } from '@remix-run/node';
import { redirect } from '@remix-run/node';
import { safeReturnTo, signOut } from '~/server/session.server';

export const action: ActionFunction = async ({ request }) => {
  const form = await request.formData();
  return signOut(request, safeReturnTo(form.get('returnTo')));
};

export const loader: LoaderFunction = () => redirect('/');
