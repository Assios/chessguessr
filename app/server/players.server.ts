import { randomUUID } from 'crypto';
import { commit, getDoc, runTransaction } from './firestore.server';
import type { Identity } from './oauth.server';
import { bestStreak, importLocal, recordResult } from './results';
import type { Player } from './results';
import type { HistoryEntry } from '~/utils/history';
import type { Account } from '~/utils/account';

const playerPath = (uid: string) => `players/${uid}`;
const identityPath = (identity: Pick<Identity, 'provider' | 'id'>) =>
  `identities/${identity.provider}:${identity.id}`;

const providerFields = (identity: Identity): Partial<Player> =>
  identity.provider === 'lichess'
    ? { lichess: identity.id, lichessName: identity.name }
    : { google: identity.id };

export const getPlayer = (uid: string) => getDoc<Player>(playerPath(uid));

export const toAccount = (player: Player): Account => ({
  name: player.lichessName ?? player.name,
  lichess: player.lichessName ?? null,
  google: !!player.google,
  stats: player.stats ?? null,
  importedAt: player.importedAt ?? null,
  bestStreak: bestStreak({ ...player, history: player.history ?? {} }),
  history: Object.fromEntries(
    Object.entries(player.history ?? {}).map(([date, { s, t, g, a }]) => [date, { s, t, g, a }])
  ),
});

// Signs in to the account linked to this identity. When someone who is
// already signed in uses a provider their account doesn't have yet, the
// identity is linked to that account instead of creating a new one.
export const findOrCreatePlayer = (identity: Identity, currentUid: string | null) =>
  runTransaction(async (tx) => {
    const linked = await tx.get<{ uid: string }>(identityPath(identity));
    if (linked) {
      const player = await tx.get<Player>(playerPath(linked.uid));
      if (player) {
        const writes =
          identity.provider === 'lichess' && player.lichessName !== identity.name
            ? [{ set: playerPath(linked.uid), data: { ...player, lichessName: identity.name } }]
            : [];
        return { writes, result: linked.uid };
      }
    }

    const current = currentUid ? await tx.get<Player>(playerPath(currentUid)) : null;
    if (currentUid && current && !current[identity.provider]) {
      return {
        writes: [
          { set: identityPath(identity), data: { uid: currentUid } },
          { set: playerPath(currentUid), data: { ...current, ...providerFields(identity) } },
        ],
        result: currentUid,
      };
    }

    const uid = randomUUID();
    const player: Player = {
      name: identity.name,
      createdAt: new Date().toISOString(),
      history: {},
      ...providerFields(identity),
    };
    return {
      writes: [
        { set: identityPath(identity), data: { uid } },
        { set: playerPath(uid), data: player },
      ],
      result: uid,
    };
  });

export const savePlayerResult = (uid: string, date: string, entry: HistoryEntry) =>
  runTransaction(async (tx) => {
    const player = await tx.get<Player>(playerPath(uid));
    if (!player) return { writes: [], result: null };
    const { player: next, recorded } = recordResult(player, date, entry);
    return {
      writes: recorded ? [{ set: playerPath(uid), data: next }] : [],
      result: next,
    };
  });

export const importToPlayer = (
  uid: string,
  input: { stats?: unknown; history?: unknown },
  today: string
) =>
  runTransaction(async (tx) => {
    const player = await tx.get<Player>(playerPath(uid));
    if (!player) return { writes: [], result: null };
    const next = importLocal(player, input, today, new Date().toISOString());
    return { writes: [{ set: playerPath(uid), data: next }], result: next };
  });

export const deletePlayer = async (uid: string) => {
  const player = await getPlayer(uid);
  if (!player) return;
  await commit([
    ...(player.lichess ? [{ delete: identityPath({ provider: 'lichess', id: player.lichess }) }] : []),
    ...(player.google ? [{ delete: identityPath({ provider: 'google', id: player.google }) }] : []),
    { delete: playerPath(uid) },
  ]);
};
