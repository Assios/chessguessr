import { json } from '@remix-run/node';
import type { HeadersFunction, LoaderFunction, MetaFunction } from '@remix-run/node';
import { Link, useLoaderData, useNavigate, useOutletContext } from '@remix-run/react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { SignInButtons } from '~/components/Account';
import ResultCalendar from '~/components/ResultCalendar';
import Distribution from '~/components/Modal/Distribution';
import StatsCards from '~/components/Modal/StatsCards';
import { getGames } from '~/models/game.server';
import type { HistoryEntry } from '~/utils/history';
import type { TileCode } from '~/utils/scoring';
import type { OutletContextType } from '~/utils/types';

export const meta: MetaFunction = () => ({
  title: 'Your profile - Chessguessr',
  robots: 'noindex',
});

export const loader: LoaderFunction = async () => {
  const games = await getGames();
  return json(
    { firstDate: games[0].date },
    { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=3600' } }
  );
};

export const headers: HeadersFunction = ({ loaderHeaders }) => ({
  'Cache-Control': loaderHeaders.get('Cache-Control') ?? 'no-store',
});

const DAY = 24 * 60 * 60 * 1000;
const PAGE = 20;

// Puzzle ids are consecutive days from the first puzzle.
const puzzleId = (firstDate: string, date: string) =>
  Math.round((Date.parse(date) - Date.parse(firstDate)) / DAY) + 1;

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

// Same colours as the game tiles (styles/tile-animations.css).
const TILE_BACKGROUND: Record<TileCode, string> = {
  g: '#12B980',
  y: '#FBBF23',
  d: 'linear-gradient(45deg, #FBBF23 50%, #4b6bfc 50%)',
  b: '#4b6bfc',
  x: '#9CA3AF',
};

const MiniGrid = ({ rows }: { rows: string[] }) => (
  <div className="flex w-16 shrink-0 flex-col gap-0.5" aria-hidden="true">
    {rows.map((row, i) => (
      <div key={i} className="flex gap-0.5">
        {[...row].map((code, j) => (
          <span
            key={j}
            className="block h-2.5 w-2.5 rounded-sm"
            style={{ background: TILE_BACKGROUND[code as TileCode] ?? TILE_BACKGROUND.x }}
          />
        ))}
      </div>
    ))}
  </div>
);

const GameRow = ({
  date,
  entry,
  id,
}: {
  date: string;
  entry: HistoryEntry;
  id: number;
}) => (
  <li>
    <Link
      to={`/games/${id}`}
      prefetch="intent"
      className="flex items-center gap-4 rounded-lg px-3 py-3 hover:bg-base-content/5"
    >
      <MiniGrid rows={entry.g} />
      <div className="flex-1 min-w-0">
        <div className="font-semibold">Chessguessr #{id}</div>
        <div className="text-sm opacity-70">
          {formatDate(date)}
          {entry.a ? ' · from the archive' : ''}
        </div>
      </div>
      <div
        className={`badge shrink-0 ${entry.s === 'W' ? 'badge-success' : 'badge-ghost'}`}
      >
        {entry.s === 'W' ? `${entry.t}/5` : 'X/5'}
      </div>
    </Link>
  </li>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-8">
    <h2 className="mb-3 text-lg font-semibold">{title}</h2>
    {children}
  </section>
);

export default function Profile() {
  const { firstDate } = useLoaderData<{ firstDate: string }>();
  const { accountState, setAccount, setShowNavbarStats, canImport, showImport, trackEvent } =
    useOutletContext<OutletContextType>();
  const { loaded, account, providers } = accountState;
  const navigate = useNavigate();
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    setShowNavbarStats(false);
  }, [setShowNavbarStats]);

  if (!loaded) {
    return <div className="mx-auto max-w-2xl px-4 py-8" aria-busy="true" />;
  }

  if (!account) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="mb-3 text-2xl font-bold">Your profile</h1>
        <p className="mb-5 leading-relaxed">
          Sign in to keep your streak and results on every device. Signing in
          is optional, and the game works the same without an account.
        </p>
        <SignInButtons providers={providers} surface="profile" trackEvent={trackEvent} />
      </div>
    );
  }

  const dates = Object.keys(account.history).sort().reverse();
  const unlinked = providers.filter((provider) =>
    provider === 'lichess' ? !account.lichess : !account.google
  );

  const deleteAccount = async () => {
    const confirmed = window.confirm(
      'Delete your Chessguessr account? Your results on this device are kept, but the copy in your account is removed for good.'
    );
    if (!confirmed) return;

    const response = await fetch('/api/account', { method: 'DELETE' });
    if (!response.ok) {
      toast.error('Something went wrong. Please try again.');
      return;
    }
    setAccount(null);
    navigate('/');
    toast.success('Your account was deleted.');
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold">{account.name}</h1>
      <p className="mt-1 text-sm opacity-70">
        Signed in with{' '}
        {[
          account.lichess && (
            <a
              key="lichess"
              className="link"
              href={`https://lichess.org/@/${account.lichess}`}
              target="_blank"
              rel="noreferrer"
            >
              Lichess
            </a>
          ),
          account.google && <span key="google">Google</span>,
        ]
          .filter(Boolean)
          .flatMap((item, i) => (i ? [' and ', item] : [item]))}
      </p>

      {canImport && (
        <div className="mt-6 flex flex-col gap-3 rounded-lg bg-base-content/5 p-4 sm:flex-row sm:items-center">
          <p className="flex-1">
            This device has progress that isn't in your account yet.
          </p>
          <button type="button" className="btn btn-primary btn-sm normal-case" onClick={showImport}>
            Review and add
          </button>
        </div>
      )}

      <Section title="Statistics">
        {account.stats?.gamesPlayed ? (
          <>
            <StatsCards playerStats={account.stats} bestStreak={account.bestStreak} />
            <Distribution guessDistribution={account.stats.guesses} />
          </>
        ) : (
          <p className="opacity-70">
            Play{' '}
            <Link className="link" to="/">
              today's puzzle
            </Link>{' '}
            to start your statistics.
          </p>
        )}
      </Section>

      <Section title="Your games">
        {dates.length ? (
          <>
            <ResultCalendar history={account.history} />
            <ul className="-mx-3">
              {dates.slice(0, shown).map((date) => (
                <GameRow
                  key={date}
                  date={date}
                  entry={account.history[date]}
                  id={puzzleId(firstDate, date)}
                />
              ))}
            </ul>
            {shown < dates.length && (
              <button
                type="button"
                className="btn btn-outline btn-sm mt-3 normal-case"
                onClick={() => setShown((n) => n + PAGE * 2)}
              >
                Show more ({dates.length - shown} left)
              </button>
            )}
          </>
        ) : (
          <p className="opacity-70">Games you finish will show up here.</p>
        )}
      </Section>

      <Section title="Account">
        {unlinked.length > 0 && (
          <div className="mb-4">
            <p className="mb-2 text-sm opacity-70">
              Add another way to sign in to this account:
            </p>
            <SignInButtons
              providers={unlinked}
              verb="Link"
              surface="profile-link"
              trackEvent={trackEvent}
            />
          </div>
        )}
        <form method="post" action="/auth/logout">
          <input type="hidden" name="returnTo" value="/" />
          <button type="submit" className="btn btn-outline normal-case">
            Sign out
          </button>
        </form>
        <p className="mt-6 text-sm opacity-70">
          <a className="link" href="/api/account" download>
            Download my data
          </a>
          {' · '}
          <button type="button" className="link text-error" onClick={deleteAccount}>
            Delete account
          </button>
        </p>
      </Section>
    </div>
  );
}
