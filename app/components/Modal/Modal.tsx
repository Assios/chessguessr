import { Link, useOutletContext } from '@remix-run/react';
import { useEffect, useState } from 'react';
import { SignInButtons } from '~/components/Account';
import Countdown from 'react-countdown';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { Dialog } from '~/components/Dialog';
import { Tile } from '~/components/Tile';
import StatsCards from './StatsCards';
import Distribution from './Distribution';
import {
  countdownRenderer,
  GameLink,
  getCurrentStreak,
  midnightUtcTomorrow,
  reloadForNewPuzzle,
} from '~/utils/utils';
import { shareText } from '~/utils/scoring';
import { GameStatus } from '~/utils/types';
import type {
  GameType,
  FormattedGuessRow,
  PlayerStats,
  PuzzleStats,
  OutletContextType,
} from '~/utils/types';

const getSolvedPercentage = (puzzleStats: PuzzleStats | undefined) => {
  if (!puzzleStats?.solved) {
    return null;
  }

  const failed = puzzleStats.failed ?? 0;

  return Math.round((puzzleStats.solved / (puzzleStats.solved + failed)) * 100);
};

const getAverageNumberOfTurns = (puzzleStats: PuzzleStats | undefined) => {
  if (!(puzzleStats?.solved && puzzleStats.solved > 0 && puzzleStats?.turns && puzzleStats.turns > 0)) {
    return null;
  }

  return Math.round((puzzleStats.turns / puzzleStats.solved) * 100) / 100;
};

const GameDetails = ({
  game,
  showEventDetails,
}: {
  game: GameType;
  showEventDetails: boolean;
}) => (
  <p className="mt-6 text-sm sm:text-base leading-relaxed">
    This game was played between {game.white}
    {game.wAka && ` (${game.wAka})`} and {game.black}
    {game.bAka && ` (${game.bAka})`}
    {showEventDetails && game.event && (
      <>
        {' '}
        in the{' '}
        {game.eventUrl ? (
          <a
            className="link"
            href={game.eventUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {game.event}
          </a>
        ) : (
          game.event
        )}
      </>
    )}
    .{' '}
    {game.gameUrl && (
      <>
        Check out the game <GameLink game={game} />.
      </>
    )}
  </p>
);

const CluesBoard = () => (
  <svg
    viewBox="0 0 30 30"
    className="h-12 w-12 shrink-0 rounded-md"
    aria-hidden="true"
  >
    {[0, 1, 2].flatMap((row) =>
      [0, 1, 2].map((col) => (
        <rect
          key={`${row}${col}`}
          x={col * 10}
          y={row * 10}
          width="10"
          height="10"
          fill={(row + col) % 2 ? '#91a9cc' : '#e2eaf6'}
        />
      ))
    )}
    {[
      [5, 5, '2'],
      [25, 15, '8'],
      [15, 25, '3'],
    ].map(([x, y, n]) => (
      <text
        key={n}
        x={x}
        y={y}
        dy="0.35em"
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="700"
        fill="#1a2030"
      >
        {n}
      </text>
    ))}
  </svg>
);

const CHESSCLUES_NEW_UNTIL = Date.UTC(2027, 0, 18);

const ChesscluesCard = () => (
  <a
    href="https://chessclues.com/?utm_source=chessguessr&utm_medium=referral&utm_content=result_sheet"
    target="_blank"
    rel="noopener noreferrer"
    className="cg-clues mt-5 flex items-center gap-3 rounded-lg p-3"
  >
    <CluesBoard />
    <span className="min-w-0 flex-1 text-sm sm:text-base">
      <span className="flex items-center gap-2 font-semibold">
        Chessclues
        {Date.now() < CHESSCLUES_NEW_UNTIL && (
          <span className="cg-clues-pill rounded-full px-2 py-0.5 text-xs font-bold uppercase leading-none tracking-wide">
            New
          </span>
        )}
      </span>
      <span className="block opacity-80">
        A daily logic puzzle: find the hidden chess pieces from how many squares they attack.
      </span>
    </span>
    <span className="cg-clues-accent shrink-0 text-sm font-semibold sm:text-base">
      Play <span aria-hidden="true">→</span>
    </span>
  </a>
);

interface ModalProps {
  showModal: boolean;
  setShowModal: (show: boolean) => void;
  game: GameType;
  guesses: FormattedGuessRow[];
  turn: number;
  playerStats: PlayerStats;
  gameStatus: GameStatus;
  shouldUpdateStats: boolean;
}

export default function Modal({
  showModal,
  setShowModal,
  game,
  guesses,
  turn,
  playerStats,
  gameStatus,
  shouldUpdateStats,
}: ModalProps) {
  const { trackEvent, accountState } = useOutletContext<OutletContextType>();
  const [copied, copy] = useCopyToClipboard();
  const [puzzleStats, setPuzzleStats] = useState<PuzzleStats>();

  const isOver = gameStatus !== GameStatus.IN_PROGRESS;
  const streak = getCurrentStreak(playerStats);
  const shownStats = accountState.account?.stats ?? playerStats;

  useEffect(() => {
    if (!isOver || !showModal || puzzleStats) return;
    fetch(`/api/stats/${game.id}`)
      .then((response) => (response.ok ? response.json() : undefined))
      .then(setPuzzleStats)
      .catch(() => {});
  }, [isOver, showModal, game.id]);
  const solved = gameStatus === GameStatus.SOLVED;
  const solvedPercentage = getSolvedPercentage(puzzleStats);
  const averageNumberOfTurns = getAverageNumberOfTurns(puzzleStats);

  const title = !isOver
    ? 'Statistics'
    : solved
    ? `Solved in ${turn}/5`
    : 'Not this time';

  const share = async () => {
    const text = shareText({
      id: game.id,
      rows: guesses,
      turns: turn,
      solved,
      isDaily: shouldUpdateStats,
    });

    // Phones get the native share sheet; desktops copy to the clipboard.
    const useShareSheet =
      typeof navigator.share === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;

    trackEvent('Click share score', {
      props: { method: useShareSheet ? 'share' : 'copy' },
    });

    if (useShareSheet) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if ((error as DOMException).name === 'AbortError') return;
      }
    }

    copy(text);
  };

  return (
    <Dialog
      open={showModal}
      onClose={() => setShowModal(false)}
      title={title}
      labelId="result-title"
    >
      {!shouldUpdateStats && (
        <p className="mb-4 rounded-lg bg-base-content/5 px-3 py-2 text-sm sm:text-base">
          This is an archive puzzle, so it won't change your stats.{' '}
          <a className="link" href="/">
            Play today's puzzle
          </a>
          .
        </p>
      )}

      {isOver && (
        <section>
          <p className="mb-1 text-sm sm:text-base font-semibold">Solution</p>
          <div className="grid grid-cols-5 gap-1.5">
            {game.solution.map((move, i) => (
              <Tile
                color="green"
                flipTile={true}
                animationIndex={i}
                className="tile-solution"
                key={`${move}-${i}`}
              >
                {move}
              </Tile>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-block normal-case text-base mt-5"
            onClick={share}
          >
            {copied ? 'Copied to clipboard' : 'Share result'}
          </button>

          {solvedPercentage !== null && averageNumberOfTurns !== null && (
            <p className="mt-3 text-sm sm:text-base">
              {solvedPercentage}% solved this puzzle · average{' '}
              {averageNumberOfTurns} tries
            </p>
          )}
          {shouldUpdateStats && (
            <p className="mt-1 text-sm sm:text-base">
              Next puzzle in{' '}
              <span className="font-semibold tabular-nums">
                <Countdown
                  date={midnightUtcTomorrow()}
                  renderer={countdownRenderer}
                  onComplete={reloadForNewPuzzle}
                />
              </span>
            </p>
          )}
          <ChesscluesCard />
          {accountState.loaded && !accountState.account && (
            <div className="mt-5 rounded-lg bg-base-content/5 p-3">
              <p className="mb-3 text-sm sm:text-base">
                <span className="font-semibold">
                  {streak > 1
                    ? `Your ${streak}-day streak is saved only in this browser.`
                    : 'Your results are saved only in this browser.'}
                </span>{' '}
                Sign in to keep {streak > 1 ? 'it' : 'them'} on every device.
              </p>
              <SignInButtons
                providers={accountState.providers}
                surface="result"
                trackEvent={trackEvent}
              />
            </div>
          )}
        </section>
      )}

      <section className={isOver ? 'mt-6' : ''}>
        <StatsCards playerStats={shownStats} />
        {shownStats?.guesses && (
          <Distribution
            guessDistribution={shownStats.guesses}
            highlight={solved && shouldUpdateStats ? turn : undefined}
          />
        )}
      </section>

      {isOver && <GameDetails game={game} showEventDetails={solved} />}

      <p className="mt-4 text-sm sm:text-base">
        More puzzles in the{' '}
        <Link
          className="link"
          to="/games"
          onClick={() => trackEvent('Click modal archive link')}
        >
          archive
        </Link>
        . Follow{' '}
        <a
          className="link"
          href="https://twitter.com/chessguessr"
          target="_blank"
          rel="noopener noreferrer"
        >
          Chessguessr on X
        </a>{' '}
        for updates.
      </p>
    </Dialog>
  );
}
