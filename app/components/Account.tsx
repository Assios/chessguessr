import { useLocation } from '@remix-run/react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Dialog } from './Dialog';
import { signInUrl } from '~/utils/account';
import type { Provider } from '~/utils/account';
import type { OutletContextType, PlayerStats } from '~/utils/types';
import type { HistoryEntry } from '~/utils/history';
import { getCurrentStreak } from '~/utils/utils';
import StatsCards from './Modal/StatsCards';
import Distribution from './Modal/Distribution';

const PROVIDER_NAMES: Record<Provider, string> = {
  lichess: 'Lichess',
  google: 'Google',
};

export const SignInButtons = ({
  providers,
  verb = 'Continue',
  surface,
  trackEvent,
}: {
  providers: Provider[];
  verb?: string;
  surface: string;
  trackEvent: OutletContextType['trackEvent'];
}) => {
  const location = useLocation();
  const returnTo = location.pathname + location.search;

  const onClick = (event: React.MouseEvent<HTMLAnchorElement>, provider: Provider) => {
    const props = { surface, provider };
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      trackEvent('Click sign in', { props });
      return;
    }
    event.preventDefault();
    const href = event.currentTarget.href;
    let left = false;
    const leave = () => {
      if (left) return;
      left = true;
      window.location.assign(href);
    };
    trackEvent('Click sign in', { props, callback: leave });
    window.setTimeout(leave, 400);
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      {providers.map((provider) => (
        <a
          key={provider}
          href={signInUrl(provider, returnTo)}
          onClick={(event) => onClick(event, provider)}
          className={`btn normal-case text-base sm:flex-1 ${
            provider === 'lichess' && surface !== 'result' ? 'btn-primary' : 'btn-secondary'
          }`}
        >
          {verb} with {PROVIDER_NAMES[provider]}
        </a>
      ))}
    </div>
  );
};

export const SignInDialog = ({
  open,
  onClose,
  providers,
  trackEvent,
  stats,
}: {
  open: boolean;
  onClose: () => void;
  providers: Provider[];
  trackEvent: OutletContextType['trackEvent'];
  stats?: PlayerStats | null;
}) => {
  const streak = stats ? getCurrentStreak(stats) : 0;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={stats ? 'Keep your progress safe' : 'Sign in'}
      labelId="signin-title"
    >
      {stats ? (
        <>
          <p className="leading-relaxed">
            You've played {stats.gamesPlayed} puzzles
            {streak > 1 ? ` and are on a ${streak}-day streak` : ''}. All of it is
            saved only in this browser, so a new phone or cleared browser data
            would lose it. Sign in to keep it on every device.
          </p>
          <div className="my-4">
            <StatsCards playerStats={stats} />
          </div>
        </>
      ) : (
        <p className="mb-4 leading-relaxed">
          Your streak and results are saved only in this browser. Sign in to keep
          them on every device. It's optional, and the game works the same
          without an account.
        </p>
      )}
      <SignInButtons
        providers={providers}
        surface={stats ? 'prompt' : 'navbar'}
        trackEvent={trackEvent}
      />
      <p className="mt-4 text-sm opacity-70">
        We store your name and results, not your email. See the{' '}
        <a className="link" href="/privacy">
          privacy policy
        </a>
        .
      </p>
    </Dialog>
  );
};

const since = (history: Record<string, HistoryEntry>) => {
  const first = Object.keys(history).sort()[0];
  return first
    ? new Date(`${first}T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '';
};

export const ImportDialog = ({
  open,
  stats,
  history,
  onImport,
  onDismiss,
}: {
  open: boolean;
  stats: PlayerStats | null;
  history: Record<string, HistoryEntry>;
  onImport: () => Promise<void>;
  onDismiss: () => void;
}) => {
  const [busy, setBusy] = useState(false);
  const results = Object.keys(history).length;
  const run = async () => {
    setBusy(true);
    try {
      await onImport();
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onDismiss} title="Bring your progress" labelId="import-title">
      <p className="leading-relaxed">
        This device has progress that isn't in your account yet. Add it so it
        follows you to every device?
      </p>
      {!!stats?.gamesPlayed && (
        <div className="mt-4">
          <StatsCards playerStats={stats} />
          <Distribution guessDistribution={stats.guesses} />
        </div>
      )}
      {results > 0 && (
        <p className="mt-4">
          {stats?.gamesPlayed ? 'Plus ' : ''}
          {results} puzzle {results === 1 ? 'result' : 'results'} since{' '}
          {since(history)}.
        </p>
      )}
      <p className="mt-3 text-sm opacity-70">
        Your progress stays on this device too.
      </p>
      <button
        type="button"
        className="btn btn-primary btn-block mt-5 normal-case text-base"
        disabled={busy}
        onClick={run}
      >
        Add to my account
      </button>
    </Dialog>
  );
};
