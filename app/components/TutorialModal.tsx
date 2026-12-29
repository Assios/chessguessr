import { Dialog } from './Dialog';
import { Tile } from './Tile';

const FEEDBACK = [
  { move: 'Nd5', color: 'green', text: 'The right move in the right spot.' },
  {
    move: 'Bxb6',
    color: 'yellow',
    text: 'This move is played, but in a different spot.',
  },
  {
    move: 'Nxf6',
    color: 'grey',
    pieceColor: 'blue',
    text: 'The wrong move, but the right type of piece.',
  },
  {
    move: 'Qd6',
    color: 'yellow',
    pieceColor: 'blue',
    text: 'Both: played in a different spot, and the right type of piece here.',
  },
  { move: 'Kg1', color: 'grey', text: 'Not played, and the wrong type of piece.' },
];

export default function TutorialModal({
  setShowTutorial,
  showTutorial,
}: {
  setShowTutorial: (show: boolean) => void;
  showTutorial: boolean;
}) {
  return (
    <Dialog
      open={showTutorial}
      onClose={() => setShowTutorial(false)}
      title="How to play"
      labelId="tutorial-title"
    >
      <p className="leading-relaxed">
        Guess the next five moves of a real chess game by playing them on the
        board. You have five tries. After each one, the tiles show how close you
        were.
      </p>

      <ul className="mt-4 space-y-2">
        {FEEDBACK.map(({ move, color, pieceColor, text }, i) => (
          <li key={move} className="flex items-center gap-3">
            <div className="shrink-0" aria-hidden="true">
              <Tile
                color={color}
                pieceColor={pieceColor}
                flipTile={true}
                animationIndex={i}
                tutorial={true}
              >
                {move}
              </Tile>
            </div>
            <span className="leading-snug">{text}</span>
          </li>
        ))}
      </ul>

      <p className="mt-4 leading-relaxed">
        Moves must match exactly: <i>Nxf7</i> and <i>Nxf7+</i> are different. A
        new puzzle comes out every day at midnight UTC.
      </p>

      <button
        type="button"
        className="btn btn-primary btn-block mt-5 text-base"
        onClick={() => setShowTutorial(false)}
      >
        Got it
      </button>
    </Dialog>
  );
}
