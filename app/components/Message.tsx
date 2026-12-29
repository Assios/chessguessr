import type { ReactNode } from 'react';

// Error and empty pages: what happened, and a way back to a puzzle.
export const Message = ({
  title,
  children,
  today = true,
}: {
  title: string;
  children?: ReactNode;
  today?: boolean;
}) => (
  <div className="mx-auto max-w-lg px-4 py-16 text-center">
    <h1 className="text-2xl font-bold">{title}</h1>
    {children && <div className="mt-3 leading-relaxed">{children}</div>}
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      {today && (
        <a className="btn btn-primary" href="/">
          Play today's puzzle
        </a>
      )}
      <a className={`btn ${today ? 'btn-secondary' : 'btn-primary'}`} href="/games">
        Browse the archive
      </a>
    </div>
  </div>
);
