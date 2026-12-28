import { Chessguessr } from "../components/Chessguessr";
import { Message } from "~/components/Message";
import type {
  HeadersFunction,
  LoaderFunction,
  MetaFunction,
} from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useOutletContext } from "@remix-run/react";
import { getGames } from "~/models/game.server";
import type { OutletContextType } from "~/utils/types";
import type { CatchBoundaryComponent } from "@remix-run/react/routeModules";
import { midnightUtcTomorrow } from "~/utils/utils";

export const meta: MetaFunction = ({ data }) => {
  if (!data?.game) return {};

  const g = data.game;
  const white = g.wAka || g.white;
  const black = g.bAka || g.black;
  const description = `Today's puzzle: guess the next five moves ${white} played against ${black}. A new puzzle from a real chess game every day.`;

  // og:image falls back to the static card in root.tsx: the per-puzzle
  // /api/og renderer 404s in production (docs/audit-2026-10.md, H1).
  return {
    description,
    "og:description": description,
    "twitter:description": description,
  };
};

export const loader: LoaderFunction = async () => {
  const d = new Date().toISOString().split("T")[0];

  const games = await getGames();

  const dailyGame = games.find((game) => {
    return game.date === d;
  });

  if (!dailyGame) {
    throw new Response("No game found for today", { status: 404 });
  }

  const untilMidnight = Math.floor(
    (midnightUtcTomorrow().getTime() - Date.now()) / 1000
  );

  return json(
    { game: dailyGame },
    {
      headers: {
        "Cache-Control": `public, max-age=0, s-maxage=${Math.max(
          0,
          untilMidnight
        )}`,
      },
    }
  );
};

export const headers: HeadersFunction = ({ loaderHeaders }) => {
  const headers: Record<string, string> = {};
  const cacheControl = loaderHeaders.get("Cache-Control");
  if (cacheControl) headers["Cache-Control"] = cacheControl;
  return headers;
};

export const CatchBoundary: CatchBoundaryComponent = () => (
  <Message title="No puzzle today (yet!)" today={false}>
    Today's puzzle hasn't been added yet. Please{" "}
    <a
      className="link"
      href="https://lichess.org/inbox/Assios"
      target="_blank"
      rel="noopener noreferrer"
    >
      message Assios on Lichess
    </a>{" "}
    to let me know!
  </Message>
);

export default function Index() {
  const { game } = useLoaderData();
  const { showModal, setShowModal } = useOutletContext<OutletContextType>();

  return (
    <div className="mb-8">
      {game && (
        <Chessguessr
          showModal={showModal}
          setShowModal={setShowModal}
          game={game}
          shouldUpdateStats={true}
        />
      )}
    </div>
  );
}
