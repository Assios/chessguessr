import type { PlayerStats } from '~/utils/types';
import { getCurrentStreak } from '~/utils/utils';

const Stat = ({ label, value }: { label: string; value: number | string }) => (
  <div className="flex flex-col-reverse rounded-lg bg-base-content/5 px-2 py-3 text-center">
    <dt className="text-xs sm:text-sm opacity-70">{label}</dt>
    <dd className="text-2xl sm:text-3xl font-bold tabular-nums">{value}</dd>
  </div>
);

const StatsCards = ({
  playerStats,
  bestStreak,
}: {
  playerStats: PlayerStats;
  bestStreak?: number;
}) => {
  let numWins = 0;

  for (let i = 1; i < 6; i++) {
    numWins += playerStats.guesses[i];
  }

  const winPercentage = Math.round(
    (numWins / (numWins + playerStats.guesses['failed'])) * 100
  );

  return (
    <dl className={`grid gap-2 ${bestStreak === undefined ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
      <Stat label="Played" value={playerStats.gamesPlayed} />
      <Stat
        label="Win %"
        value={playerStats.gamesPlayed ? winPercentage : 0}
      />
      <Stat label="Current streak" value={getCurrentStreak(playerStats)} />
      {bestStreak !== undefined && <Stat label="Best streak" value={bestStreak} />}
    </dl>
  );
};

export default StatsCards;
