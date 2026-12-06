import { useLocation } from '@remix-run/react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Dialog } from './Dialog';
import { signInUrl } from '~/utils/account';
import type { Provider } from '~/utils/account';
import type { PlayerStats } from '~/utils/types';
import type { HistoryEntry } from '~/utils/history';
import StatsCards from './Modal/StatsCards';
import Distribution from './Modal/Distribution';

const PROVIDER_NAMES: Record<Provider, string> = {
  lichess: 'Lichess',
  google: 'Google',
};

export const SignInButtons = ({
  providers,
  verb = 'Continue',
}: {
  providers: Provider[];
  verb?: string;
}) => {
  const location = useLocation();
  const returnTo = location.pathname + location.search;

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      {providers.map((provider) => (
        <a
          key={provider}
          href={signInUrl(provider, returnTo)}
          className={`btn normal-case text-base sm:flex-1 ${
            provider === 'lichess' ? 'btn-primary' : 'btn-outline'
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
}: {
  open: boolean;
  onClose: () => void;
  providers: Provider[];
}) => (
  <Dialog open={open} onClose={onClose} title="Sign in" labelId="signin-title">
    <p className="mb-4 leading-relaxed">
      Keep your streak and results on every device. Signing in is optional, and
      the game works the same without an account.
    </p>
    <SignInButtons providers={providers} />
    <p className="mt-4 text-sm opacity-70">
      We only store your username and your results. See the{' '}
      <a className="link" href="/privacy">
        privacy policy
      </a>
      .
    </p>
  </Dialog>
);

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
        Your progress stays on this device too. Not now? You can add it later
        from your profile.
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
