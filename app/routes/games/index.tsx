import { json } from "@remix-run/node";
import type { ShouldRevalidateFunction } from "@remix-run/react";
import type {
  HeadersFunction,
  LoaderFunction,
  MetaFunction,
} from "@remix-run/node";
import {
  Link,
  useLoaderData,
  useLocation,
  useOutletContext,
  useSearchParams,
} from "@remix-run/react";
import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { getGames } from "~/models/game.server";
import { isAdmin } from "~/server/admin.server";
import type { GameType, OutletContextType } from "~/utils/types";
import { readHistory } from "~/utils/history";
import type { HistoryEntry } from "~/utils/history";
import { BoardThumbnail } from "~/components/BoardThumbnail";
import { ResultLabel } from "~/components/ResultLabel";

export const meta: MetaFunction = () => ({
  title: "Chessguessr Archive – Unlimited Past Puzzles",
  description:
    "Play any past Chessguessr puzzle. Search by player or event, and guess the next five moves from real chess games.",
});

type ArchiveGame = Pick<
  GameType,
  "id" | "date" | "fen" | "white" | "black" | "wAka" | "bAka" | "event"
>;

export const loader: LoaderFunction = async ({ request }) => {
  const d = new Date().toISOString().split("T")[0];

  const [games, admin] = await Promise.all([getGames(), isAdmin(request)]);

  // Only what the cards need: no solutions, newest first.
  const previousGames: ArchiveGame[] = games
    .filter((game) => admin || game.date <= d)
    .map(({ id, date, fen, white, black, wAka, bAka, event }) => ({
      id,
      date,
      fen,
      white,
      black,
      wAka,
      bAka,
      event,
    }))
    .reverse();

  return json(
    { games: previousGames, today: d },
    admin ? { headers: { "Cache-Control": "private, no-store" } } : undefined
  );
};

export const headers: HeadersFunction = ({ loaderHeaders }) => {
  const headers: Record<string, string> = {};
  const cacheControl = loaderHeaders.get("Cache-Control");
  if (cacheControl) headers["Cache-Control"] = cacheControl;
  return headers;
};

// The search and "Show more" only change the query string, and the page
// already has every puzzle.
export const shouldRevalidate: ShouldRevalidateFunction = ({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}) => currentUrl.pathname !== nextUrl.pathname && defaultShouldRevalidate;

// Fills whole rows in the 2, 3 and 4 column grids.
const PAGE = 24;

const depth = (params: URLSearchParams) =>
  Math.max(PAGE, Number(params.get("n")) || 0);

const viewUrl = (search: string, shown = PAGE) => {
  const params = new URLSearchParams();
  if (search.trim()) params.set("q", search.trim());
  if (shown > PAGE) params.set("n", String(shown));
  const query = params.toString();
  return query ? `/games?${query}` : "/games";
};

const GameCard = ({
  game,
  today,
  entry,
}: {
  game: ArchiveGame;
  today: string;
  entry?: HistoryEntry;
}) => {
  const date = dayjs(game.date).format("MMM D, YYYY");
  const detail =
    game.event ||
    ((game.wAka || game.bAka) && `${game.white} – ${game.black}`);

  return (
    <Link
      to={game.date === today ? "/" : `/games/${game.id}`}
      className="group block rounded-lg"
    >
      <BoardThumbnail fen={game.fen} />
      <div className="mt-2 flex items-baseline justify-between gap-2 text-sm">
        <span
          className={
            game.date === today ? "font-semibold text-primary" : "opacity-70"
          }
        >
          {game.date === today
            ? "Today"
            : game.date > today
            ? `Upcoming · ${date}`
            : date}
        </span>
        {entry && <ResultLabel entry={entry} />}
      </div>
      <h2 className="break-words font-semibold leading-snug group-hover:underline">
        {game.wAka || game.white} – {game.bAka || game.black}
      </h2>
      {detail && (
        <p className="mt-0.5 break-words text-sm leading-snug opacity-70">
          {detail}
        </p>
      )}
    </Link>
  );
};

export default function Archive() {
  const { accountState } = useOutletContext<OutletContextType>();
  const { games, today } = useLoaderData<{
    games: ArchiveGame[];
    today: string;
  }>();
  const [params] = useSearchParams();

  // Read after mount: the server has no access to the player's history. Read
  // again when the account loads, which merges its results into this device.
  const [history, setHistory] = useState<Record<string, HistoryEntry>>({});

  useEffect(() => {
    setHistory(readHistory());
  }, [accountState]);

  // The URL holds the search and the depth, so Back restores them.
  const { key } = useLocation();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [shown, setShown] = useState(depth(params));

  useEffect(() => {
    setSearch(params.get("q") ?? "");
    setShown(depth(params));
  }, [key]);

  const updateSearch = (value: string) => {
    setSearch(value);
    setShown(PAGE);
    try {
      window.history.replaceState(window.history.state, "", viewUrl(value));
    } catch {
      // Safari limits how often this can be called.
    }
  };

  const filteredGames = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return games;
    return games.filter((game) => {
      const fields = [
        game.white,
        game.black,
        game.wAka,
        game.bAka,
        game.event,
      ];
      return fields.some((f) => f && f.toLowerCase().includes(q));
    });
  }, [games, search]);

  const isFiltering = search.trim().length > 0;

  return (
    <div className="mx-auto max-w-[74rem] px-4 py-8">
      <h1 className="text-2xl font-bold">Chessguessr archive</h1>
      <p className="mt-1">
        Play any past puzzle. Only{" "}
        <Link className="link" to="/">
          today's puzzle
        </Link>{" "}
        counts toward your stats.
      </p>

      <div className="relative mt-5 max-w-md">
        <input
          type="text"
          aria-label="Search by player or event"
          placeholder="Search by player or event"
          className="input input-bordered w-full pr-12 placeholder:text-base-content/60"
          value={search}
          onChange={(e) => updateSearch(e.target.value)}
        />
        {search && (
          <button
            type="button"
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center opacity-70 hover:opacity-100"
            onClick={() => updateSearch("")}
            aria-label="Clear search"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        )}
      </div>
      <p className="mt-2 text-sm opacity-70" aria-live="polite">
        {isFiltering &&
          (filteredGames.length === 0
            ? "No puzzles found."
            : `${filteredGames.length} ${
                filteredGames.length === 1 ? "puzzle" : "puzzles"
              }`)}
      </p>

      <div
        className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-8"
      >
        {filteredGames.slice(0, shown).map((game) => (
          <GameCard
            key={game.id}
            game={game}
            today={today}
            entry={history[game.date]}
          />
        ))}
      </div>

      {shown < filteredGames.length && (
        <div className="mt-8 text-center">
          <Link
            className="btn btn-secondary"
            to={viewUrl(search, shown + PAGE)}
            replace
            preventScrollReset
          >
            Show more
          </Link>
        </div>
      )}
    </div>
  );
}
