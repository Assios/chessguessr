import { useEffect, useRef } from 'react';
import type { HistoryEntry } from '~/utils/history';

const DAY = 24 * 60 * 60 * 1000;
const WEEKS = 53;

// Same colours as the solved and wrong game tiles.
const SOLVED = '#12B980';
const FAILED = '#9CA3AF';

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const label = (date: string, entry?: HistoryEntry) => {
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  if (!entry) return day;
  return `${day}: ${entry.s === 'W' ? `solved in ${entry.t}/5` : 'not solved'}${
    entry.a ? ' (archive)' : ''
  }`;
};

// One square per puzzle date over the last year, weeks as columns (Monday on
// top), like a contribution graph.
const ResultCalendar = ({ history }: { history: Record<string, HistoryEntry> }) => {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const mondayOffset = (new Date(today).getUTCDay() + 6) % 7;
  const start = today - (mondayOffset + (WEEKS - 1) * 7) * DAY;

  const weeks = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => start + (w * 7 + d) * DAY)
  );

  const inRange = Object.entries(history).filter(
    ([date]) => date >= iso(start) && date <= iso(today)
  );
  const solved = inRange.filter(([, entry]) => entry.s === 'W').length;

  return (
    <div className="mb-4">
      <div ref={scroller} className="overflow-x-auto pb-1">
        <div className="inline-flex gap-[3px]">
          {weeks.map((days, w) => {
            const month = new Date(days[0]).getUTCMonth();
            const showMonth =
              w === 0 ? false : new Date(weeks[w - 1][0]).getUTCMonth() !== month;
            return (
              <div key={w} className="flex flex-col gap-[3px]">
                <span className="relative h-4 w-[11px]">
                  {showMonth && (
                    <span className="absolute left-0 text-[10px] leading-4 opacity-60 whitespace-nowrap">
                      {new Date(days[0]).toLocaleDateString('en-US', {
                        month: 'short',
                        timeZone: 'UTC',
                      })}
                    </span>
                  )}
                </span>
                {days.map((ms) => {
                  const date = iso(ms);
                  const entry = history[date];
                  if (ms > today) return <span key={date} className="h-[11px] w-[11px]" />;
                  return (
                    <span
                      key={date}
                      title={label(date, entry)}
                      className={`h-[11px] w-[11px] rounded-sm ${entry ? '' : 'bg-base-content/10'}`}
                      style={entry ? { background: entry.s === 'W' ? SOLVED : FAILED } : undefined}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm opacity-70">
        <span className="mr-auto">
          {inRange.length} {inRange.length === 1 ? 'puzzle' : 'puzzles'} in the last year,{' '}
          {solved} solved
        </span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-[11px] w-[11px] rounded-sm" style={{ background: SOLVED }} />
            Solved
          </span>
          <span className="flex items-center gap-1">
            <span className="h-[11px] w-[11px] rounded-sm" style={{ background: FAILED }} />
            Not solved
          </span>
        </span>
      </div>
    </div>
  );
};

export default ResultCalendar;
