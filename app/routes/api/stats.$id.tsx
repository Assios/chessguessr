import type { LoaderFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { getDoc } from '~/server/firestore.server';
import type { PuzzleStats } from '~/utils/types';

export const loader: LoaderFunction = async ({ params }) => {
  if (!/^[1-9]\d{0,4}$/.test(params.id ?? '')) {
    throw new Response('Not Found', { status: 404 });
  }

  const stats = await getDoc<PuzzleStats>(`stats/${params.id}`);
  const { solved = 0, failed = 0, turns = 0 } = stats ?? {};

  return json(
    { solved, failed, turns },
    { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' } }
  );
};
