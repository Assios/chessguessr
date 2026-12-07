import { json } from '@remix-run/node';
import type { HeadersFunction, LoaderFunction, MetaFunction } from '@remix-run/node';
import { useLoaderData, useOutletContext } from '@remix-run/react';
import { useEffect } from 'react';
import type { AdminData } from '~/server/admin.server';
import { getAdminData, requireAdmin } from '~/server/admin.server';
import type { OutletContextType } from '~/utils/types';

export const meta: MetaFunction = () => ({
  title: 'Admin - Chessguessr',
  robots: 'noindex, nofollow',
});

export const loader: LoaderFunction = async ({ request }) => {
  await requireAdmin(request);
  return json(await getAdminData(), {
    headers: { 'Cache-Control': 'private, no-store' },
  });
};

export const headers: HeadersFunction = () => ({
  'Cache-Control': 'private, no-store',
});

const formatDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });

const percent = (part: number, whole: number) =>
  whole ? `${Math.round((part / whole) * 100)}%` : '–';

const Card = ({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) => (
  <div className="rounded-lg bg-base-content/5 p-4">
    <div className="text-sm opacity-70">{label}</div>
    <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
    {note && <div className="mt-1 text-xs opacity-60">{note}</div>}
  </div>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-10">
    <h2 className="mb-3 text-lg font-semibold">{title}</h2>
    {children}
  </section>
);

const Player = ({ name, lichess }: { name: string; lichess: string | null }) =>
  lichess ? (
    <a className="link" href={`https://lichess.org/@/${lichess}`} target="_blank" rel="noreferrer">
      {name}
    </a>
  ) : (
    <span>{name}</span>
  );

const SignupChart = ({ days }: { days: AdminData['signupsByDay'] }) => {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="flex h-40 items-end gap-1 overflow-x-auto rounded-lg bg-base-content/5 p-3">
      {days.map((day) => (
        <div key={day.date} className="flex min-w-[2rem] flex-1 flex-col items-center gap-1">
          <span className="text-xs tabular-nums">{day.count}</span>
          <div
            className="w-full rounded-t"
            style={{ background: '#4b6bfc', height: `${(day.count / max) * 6}rem`, minHeight: day.count ? 2 : 0 }}
            title={`${day.date}: ${day.count}`}
          />
          <span className="whitespace-nowrap text-[10px] opacity-60">{formatDay(day.date)}</span>
        </div>
      ))}
    </div>
  );
};

export default function Admin() {
  const data = useLoaderData<AdminData>();
  const { setShowNavbarStats } = useOutletContext<OutletContextType>();
  const { totals } = data;

  useEffect(() => {
    setShowNavbarStats(false);
  }, [setShowNavbarStats]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold">Admin</h1>
      <p className="mt-1 text-sm opacity-70">
        Live from Firestore at {formatTime(data.generatedAt)} UTC. All dates are UTC.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Accounts" value={totals.accounts} />
        <Card label="New today" value={totals.today} />
        <Card label="New last 7 days" value={totals.week} />
        <Card
          label="Imported local stats"
          value={totals.imported}
          note={`${percent(totals.imported, totals.accounts)} of accounts`}
        />
        <Card label="Lichess only" value={totals.lichessOnly} />
        <Card label="Google only" value={totals.googleOnly} />
        <Card label="Both linked" value={totals.both} />
        <Card
          label="Results stored"
          value={totals.results}
          note={`${totals.importedResults} imported, ${totals.results - totals.importedResults} played signed in`}
        />
      </div>

      <Section title="Signups per day">
        <SignupChart days={data.signupsByDay} />
      </Section>

      <Section title="Daily puzzles, last 7 days">
        <div className="overflow-x-auto">
          <table className="table table-compact w-full">
            <thead>
              <tr>
                <th>Puzzle</th>
                <th className="text-right">Players</th>
                <th className="text-right">Solved</th>
                <th className="hidden text-right sm:table-cell">Avg tries</th>
                <th className="text-right">Signed in</th>
              </tr>
            </thead>
            <tbody>
              {data.daily.map((day) => {
                const players = day.solved + day.failed;
                return (
                  <tr key={day.id}>
                    <td>
                      <a className="link" href={`/games/${day.id}`}>
                        #{day.id}
                      </a>{' '}
                      <span className="opacity-60">{formatDay(day.date)}</span>
                    </td>
                    <td className="text-right tabular-nums">{players}</td>
                    <td className="text-right tabular-nums">{percent(day.solved, players)}</td>
                    <td className="hidden text-right tabular-nums sm:table-cell">
                      {day.avgTurns === null ? '–' : day.avgTurns.toFixed(2)}
                    </td>
                    <td className="text-right tabular-nums">
                      {day.accounts}{' '}
                      <span className="opacity-60">({percent(day.accounts, players)})</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs opacity-60">
          Players counts everyone who finished the daily on the day. Signed in counts accounts that played it while signed in.
        </p>
      </Section>

      <Section title="Top streaks">
        <div className="overflow-x-auto">
          <table className="table table-compact w-full">
            <thead>
              <tr>
                <th>Player</th>
                <th className="text-right">Current</th>
                <th className="text-right">Best</th>
              </tr>
            </thead>
            <tbody>
              {data.topStreaks.map((p, i) => (
                <tr key={i}>
                  <td>
                    <Player name={p.name} lichess={p.lichess} />
                  </td>
                  <td className="text-right tabular-nums">{p.current}</td>
                  <td className="text-right tabular-nums">{p.best}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Recent signups">
        <div className="overflow-x-auto">
          <table className="table table-compact w-full">
            <thead>
              <tr>
                <th>Player</th>
                <th>Signed up</th>
                <th className="hidden sm:table-cell">Sign-in</th>
                <th className="hidden text-right sm:table-cell">Daily</th>
                <th className="hidden text-right sm:table-cell">Results</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.map((p, i) => (
                <tr key={i}>
                  <td>
                    <Player name={p.name} lichess={p.lichess} />
                    {p.imported && <span className="badge badge-ghost badge-sm ml-2 hidden sm:inline-flex">imported</span>}
                  </td>
                  <td className="whitespace-nowrap">{formatTime(p.createdAt)}</td>
                  <td className="hidden sm:table-cell">{[p.lichess && 'Lichess', p.google && 'Google'].filter(Boolean).join(' + ')}</td>
                  <td className="hidden text-right tabular-nums sm:table-cell">{p.gamesPlayed}</td>
                  <td className="hidden text-right tabular-nums sm:table-cell">{p.results}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
