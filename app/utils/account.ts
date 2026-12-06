import type { HistoryEntry } from './history';
import type { PlayerStats } from './types';

export type Account = {
  name: string;
  lichess: string | null;
  google: boolean;
  stats: PlayerStats | null;
  importedAt: string | null;
  bestStreak: number;
  history: Record<string, HistoryEntry>;
};

export type Provider = 'lichess' | 'google';

export type AccountState = {
  loaded: boolean;
  account: Account | null;
  providers: Provider[];
};

export const signInUrl = (provider: Provider, returnTo: string) =>
  `/auth/${provider}?returnTo=${encodeURIComponent(returnTo)}`;

const postJson = async (url: string, body: unknown) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${url} failed (${response.status})`);
  return response.json();
};

export const fetchAccount = async (): Promise<Omit<AccountState, 'loaded'>> => {
  const response = await fetch('/api/me');
  if (!response.ok) throw new Error(`/api/me failed (${response.status})`);
  return response.json();
};

export const reportResult = (body: {
  id: number;
  moves: string[][];
  daily: boolean;
}): Promise<{ account: Account | null }> => postJson('/api/result', body);

export const importProgress = (body: {
  stats?: PlayerStats | null;
  history?: Record<string, HistoryEntry>;
}): Promise<{ account: Account | null }> => postJson('/api/import', body);
