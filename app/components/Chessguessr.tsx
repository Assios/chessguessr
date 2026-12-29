import { useEffect, useRef } from 'react';
import useChessguessr from '../hooks/useChessguessr';
import ChessgroundBoard from './ChessgroundBoard';
import { Grid } from './Grid';
import { Row } from './Row';
import Modal from './Modal/Modal';
import { GameStatus } from '~/utils/types';
import type { GameType } from '~/utils/types';
import Countdown from 'react-countdown';
import toast from 'react-hot-toast';
import {
  countdownRenderer,
  midnightUtcTomorrow,
  GameLink,
  guessifySolution,
  reloadForNewPuzzle,
  useHotkeys,
} from '~/utils/utils';
import useCopyToClipboard from '~/hooks/useCopyToClipboard';

export const Chessguessr = ({
  game,
  showModal,
  setShowModal,
  shouldUpdateStats,
}: {
  game: GameType;
  showModal: boolean;
  setShowModal: (show: boolean) => void;
  shouldUpdateStats: boolean;
}) => {
  const {
    currentGuess,
    onDrop,
    position,
    takeback,
    goForwards,
    submitGuess,
    guesses,
    turn,
    insufficientMoves,
    playerStats,
    gameStatus,
    colorToPlay,
    fenHistory,
  } = useChessguessr(game, shouldUpdateStats);

  const {
    white,
    black,
    wRating,
    bRating,
    wTitle,
    bTitle,
    event,
    variant,
  } = game;

  useEffect(() => {
    if (gameStatus !== GameStatus.IN_PROGRESS) {
      setTimeout(function () {
        setShowModal(true);
      }, 1000);
    } else {
      setShowModal(false);
    }
  }, [gameStatus]);

  const isOver = gameStatus !== GameStatus.IN_PROGRESS;

  // On short phones the last rows can sit under the sticky action bar. After
  // a submit (not when a saved game is restored), bring the next row into view;
  // scroll-margin in ui.css keeps it clear of the bar.
  const submitted = useRef(false);
  const submit = () => {
    submitted.current = true;
    submitGuess();
  };

  useEffect(() => {
    if (!submitted.current) return;
    submitted.current = false;
    if (gameStatus !== GameStatus.IN_PROGRESS) return;
    document
      .querySelector('.cg-row-current')
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [turn]);

  const [linkValue, copy] = useCopyToClipboard();
  const gameLink = 'https://www.chessguessr.com/games/' + game.id;

  const undo = () => {
    if (!isOver) takeback();
  };
  const redo = () => {
    if (!isOver) goForwards();
  };
  const submitWithKey = () => {
    if (!isOver) submit();
  };

  useHotkeys('Backspace', undo, [currentGuess, fenHistory, isOver]);
  useHotkeys('Left', undo, [currentGuess, fenHistory, isOver]);
  useHotkeys('Right', redo, [currentGuess, fenHistory, isOver]);
  useHotkeys('Enter', submitWithKey, [currentGuess, isOver]);
  useHotkeys('Space', submitWithKey, [currentGuess, isOver]);

  return (
    <>
      <Modal
        gameStatus={gameStatus}
        game={game}
        turn={turn}
        showModal={showModal}
        setShowModal={setShowModal}
        guesses={guesses}
        playerStats={playerStats}
        shouldUpdateStats={shouldUpdateStats}
      />
      <div
        className={`cg-game ${
          gameStatus === GameStatus.FAILED ? 'cg-game-failed' : ''
        }`}
      >
        <header className="cg-game-header">
          <h1 className="text-sm sm:text-lg lg:text-2xl font-semibold leading-snug">
            {wTitle && (
              <span className="text-accent">{wTitle} </span>
            )}
            {white} {wRating && `(${wRating})`}
            <span className="mx-1">–</span>
            {bTitle && (
              <span className="text-accent">{bTitle} </span>
            )}
            {black} {bRating && `(${bRating})`}
          </h1>
          <div className="flex justify-between items-center gap-2 mt-1">
            {!isOver || !shouldUpdateStats ? (
              <p className="flex shrink-0 items-center gap-1.5 text-sm font-semibold sm:gap-2 sm:text-lg">
                <span
                  className={`cg-side ${
                    colorToPlay === 'b' ? 'bg-black' : 'bg-white'
                  }`}
                  aria-hidden="true"
                />
                {colorToPlay === 'b' ? 'Black' : 'White'} to play
              </p>
            ) : (
              <p className="shrink-0 text-sm sm:text-lg font-semibold">
                New game in{' '}
                <span className="tabular-nums">
                  <Countdown
                    date={midnightUtcTomorrow()}
                    renderer={countdownRenderer}
                    onComplete={reloadForNewPuzzle}
                  />
                </span>
              </p>
            )}
            <p
              className="min-w-0 break-words rounded-md bg-primary/10 px-2 py-0.5 text-right text-xs font-medium text-primary sm:text-sm"
              title="Event or website where the game was played"
            >
              {variant && `${variant} · `}
              {event || 'lichess.org'}
            </p>
          </div>
        </header>

        <div
          className="cg-game-board"
          style={{ touchAction: 'manipulation' }}
          onPointerDownCapture={() => {
            // The board keeps focus where it was, so after a click on Undo,
            // Enter would undo again instead of submitting.
            if (document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
          }}
        >
          {position && (
            <ChessgroundBoard
              fen={position.fen()}
              orientation={colorToPlay === 'b' ? 'black' : 'white'}
              draggable={
                currentGuess.length < 5 &&
                gameStatus === GameStatus.IN_PROGRESS
              }
              onDrop={(from, to, promotion) => {
                onDrop(from, to, promotion);
              }}
            />
          )}
        </div>

        <div className="cg-game-guesses">
          {gameStatus === GameStatus.FAILED && (
            <div className="mb-3">
              <div className="flex justify-between items-baseline gap-2 mb-1">
                <p className="font-semibold">Solution</p>
                <span className="text-sm">
                  See game <GameLink game={game} />
                </span>
              </div>
              <Row guess={guessifySolution(game)} />
            </div>
          )}
          <Grid
            currentGuess={currentGuess}
            guesses={guesses}
            turn={isOver ? -1 : turn}
            insufficientMoves={insufficientMoves}
          />
        </div>

        <div
          className="cg-game-actions bg-base-100"
          style={{ touchAction: 'manipulation' }}
        >
          {isOver ? (
            <button
              type="button"
              className="btn btn-primary col-span-2 text-base"
              onClick={() => setShowModal(true)}
            >
              View result
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-secondary text-base"
                disabled={currentGuess.length === 0}
                onClick={takeback}
              >
                Undo
              </button>
              <button
                type="button"
                className="btn btn-primary text-base"
                disabled={currentGuess.length < 5}
                onClick={submit}
              >
                Submit
              </button>
            </>
          )}
        </div>

        <div className="cg-game-link">
          <button
            type="button"
            className="btn btn-ghost gap-2 font-normal"
            onClick={async () => {
              if (!(await copy(gameLink))) toast(gameLink, { duration: 8000 });
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
              />
            </svg>
            <span aria-live="polite">
              {linkValue ? 'Link copied' : 'Copy puzzle link'}
            </span>
          </button>
        </div>
      </div>
    </>
  );
};
