import type { HistoryEntry } from '~/utils/history';

export const ResultLabel = ({ entry }: { entry: HistoryEntry }) =>
  entry.s === 'W' ? (
    <span className="whitespace-nowrap font-semibold text-success">
      <span aria-hidden="true">✓ </span>
      <span className="sr-only">Solved in </span>
      {entry.t}/5
    </span>
  ) : (
    <span className="whitespace-nowrap opacity-70">
      <span aria-hidden="true">X/5</span>
      <span className="sr-only">Not solved</span>
    </span>
  );
