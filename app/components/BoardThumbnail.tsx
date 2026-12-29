import { memo } from 'react';

const ROLES: Record<string, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

// Static markup for chessground's stylesheets, so thumbnails match the board
// in the game. The side to move is at the bottom, as in the puzzle.
const boardHtml = (fen: string) => {
  const [placement, turn] = fen.split(' ');
  const flip = turn === 'b';
  let pieces = '';

  placement.split('/').forEach((rank, y) => {
    let x = 0;
    for (const char of rank) {
      const role = ROLES[char.toLowerCase()];
      if (!role) {
        x += Number(char);
        continue;
      }
      const color = char === char.toLowerCase() ? 'black' : 'white';
      const left = (flip ? 7 - x : x) * 12.5;
      const top = (flip ? 7 - y : y) * 12.5;
      pieces += `<piece class="${color} ${role}" style="left:${left}%;top:${top}%"></piece>`;
      x += 1;
    }
  });

  return `<cg-board>${pieces}</cg-board>`;
};

export const BoardThumbnail = memo(({ fen }: { fen: string }) => (
  <div
    className="cg-wrap cg-thumbnail"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: boardHtml(fen) }}
  />
));

BoardThumbnail.displayName = 'BoardThumbnail';
