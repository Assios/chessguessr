import type {
  ErrorBoundaryComponent,
  LinksFunction,
  MetaFunction,
} from "@remix-run/node";
import {
  Links,
  LiveReload,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useCatch,
  useLocation,
  useMatches,
} from "@remix-run/react";
import styles from "./tailwind.css";
import chessgroundBase from "chessground/assets/chessground.base.css";
import chessgroundTheme from "chessground/assets/chessground.brown.css";
import chessgroundPieces from "chessground/assets/chessground.cburnett.css";
import chessgroundOverrides from "./styles/chessground.overrides.css";
import tileAnimations from "./styles/tile-animations.css";
import ui from "./styles/ui.css";
import { Navbar } from "./components/Navbar/Navbar";
import toast, { Toaster } from "react-hot-toast";
import { Footer } from "./components/Footer";
import { Message } from "./components/Message";
import TutorialModal from "./components/TutorialModal";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocalStorage } from "./hooks/useLocalStorage";
import Plausible from "plausible-tracker";
import { CatchBoundaryComponent } from "@remix-run/react/routeModules";
import type { OutletContextType, PlayerStats } from "./utils/types";
import { ImportDialog, SignInDialog } from "./components/Account";
import { fetchAccount, importProgress } from "./utils/account";
import type { Account, AccountState } from "./utils/account";
import { mergeHistory, readHistory } from "./utils/history";

const missingHistory = (account: Account) =>
  Object.fromEntries(
    Object.entries(readHistory()).filter(([date]) => !account.history[date])
  );

// What this device can still add to the account: its counters (taken once,
// and only while they cover more games than the account has) plus results.
const findImportOffer = (account: Account | null) => {
  if (!account || account.importedAt) return null;
  const stats = readLocalStats();
  if (!stats?.gamesPlayed || stats.gamesPlayed <= (account.stats?.gamesPlayed ?? 0)) {
    return null;
  }
  return { stats, history: missingHistory(account) };
};

const readLocalStats = (): PlayerStats | null => {
  try {
    return JSON.parse(localStorage.getItem("cg-stats") || "null");
  } catch {
    return null;
  }
};

const SIGN_IN_SEEN = "cg-signin-seen";
const SIGN_IN_NEWS_UNTIL = Date.UTC(2026, 11, 20);
const SAVE_PROMPT_GAMES = 30;

export const CANONICAL_ORIGIN = "https://www.chessguessr.com";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${CANONICAL_ORIGIN}/#website`,
      url: `${CANONICAL_ORIGIN}/`,
      name: "Chessguessr",
      description:
        "Solve chess puzzles from real games, with the help of Wordle-like hints.",
    },
    {
      "@type": "VideoGame",
      name: "Chessguessr",
      url: `${CANONICAL_ORIGIN}/`,
      applicationCategory: "GameApplication",
      genre: "Puzzle",
      gamePlatform: "Web browser",
      operatingSystem: "Any",
      description:
        "A daily Wordle-inspired chess game: guess the next five moves played in a real game.",
      author: { "@type": "Person", name: "Assios" },
    },
  ],
};

// Escape "<" so the JSON can't break out of the <script> tag.
const jsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");

// Applies the saved theme before first paint.
const themeInit = `(function(){try{var t=localStorage.getItem('theme');if(t==='corporate'||t==='lichess-dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`;

export const links: LinksFunction = () => [
  {
    rel: "icon",
    href: "/favicon.png",
    type: "image/png",
  },
  { rel: "stylesheet", href: styles },
  { rel: "stylesheet", href: chessgroundBase },
  { rel: "stylesheet", href: chessgroundTheme },
  { rel: "stylesheet", href: chessgroundPieces },
  { rel: "stylesheet", href: chessgroundOverrides },
  { rel: "stylesheet", href: tileAnimations },
  { rel: "stylesheet", href: ui },
];

const ErrorDocument = ({ title, children }: { title: string; children: ReactNode }) => (
  <html data-theme="corporate" lang="en">
    <head>
      <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      <Meta />
      <Links />
    </head>
    <body>
      <div className="navbar min-h-[3.25rem] justify-center bg-neutral py-0 text-neutral-content sm:min-h-[4rem]">
        <a className="btn btn-ghost px-2 text-base font-bold sm:text-lg md:text-xl" href="/">
          Chessguessr
        </a>
      </div>
      <Message title={title}>
        {children}
      </Message>
    </body>
  </html>
);

const ServerError = ({ text }: { text: string }) => (
  <ErrorDocument title="Something went wrong">
    <p>{text}</p>
    <p>
      If this keeps happening, please{" "}
      <a
        className="link"
        href="https://github.com/Assios/chessguessr/issues"
        target="_blank"
        rel="noopener noreferrer"
      >
        file an issue on GitHub
      </a>{" "}
      or{" "}
      <a
        className="link"
        href="https://lichess.org/inbox/Assios"
        target="_blank"
        rel="noopener noreferrer"
      >
        contact Assios on Lichess
      </a>
      .
    </p>
  </ErrorDocument>
);

export const ErrorBoundary: ErrorBoundaryComponent = ({ error }: { error: Error }) => (
  <ServerError text={error.message} />
);

export const CatchBoundary: CatchBoundaryComponent = () => {
  const caught = useCatch();

  return caught.status === 404 ? (
    <ErrorDocument title="Page not found">
      There's nothing at this address.
    </ErrorDocument>
  ) : (
    <ServerError text={`${caught.status} ${caught.statusText}`} />
  );
};

export const meta: MetaFunction = ({ location }) => ({
  charset: "utf-8",
  title: "Chessguessr – Wordle for Chess Games",
  description:
    "Solve chess puzzles from real games, with the help of Wordle-like hints.",
  "og:title": "Chessguessr – Wordle for Chess Games",
  "og:description":
    "In this Wordle-inspired game, your task is to guess the continuation of a chess game.",
  "og:image": `${CANONICAL_ORIGIN}/og-image.png`,
  "og:url": `${CANONICAL_ORIGIN}${location?.pathname ?? "/"}`,
  "og:type": "website",
  "og:site_name": "Chessguessr",
  "twitter:title": "Chessguessr – Wordle for Chess Games",
  "twitter:description":
    "Solve chess puzzles from real games, with the help of Wordle-like hints.",
  "twitter:image": `${CANONICAL_ORIGIN}/og-image.png`,
  "twitter:card": "summary_large_image",
  "twitter:site": "@chessguessr",
  "alldle-verify": "73oQuT5sNm9zKHvR9gJpUPoUK51tb1q7",
  viewport: "width=device-width,initial-scale=1",
});

export default function App() {
  const location = useLocation();
  const canonical = `${CANONICAL_ORIGIN}${location.pathname}`;

  const [showModal, setShowModal] = useState(false);
  const [tutorial, setTutorial] = useLocalStorage("cg-tutorial", false);

  const hasPuzzle = useMatches().some((match) => match.data?.game);

  const [wrongTheme, setWrongTheme] = useState(false);

  // Starts closed on the server and the client alike; first-time visitors get
  // it after hydration, so returning players no longer see it flash.
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    if (hasPuzzle && !tutorial) {
      setShowTutorial(true);
      setTutorial(true);
    }
  }, [hasPuzzle]);

  const [accountState, setAccountState] = useState<AccountState>({
    loaded: false,
    account: null,
    providers: ["lichess"],
  });
  const [showAccount, setShowAccount] = useState(false);
  const [importDismissed, setImportDismissed] = useState(false);
  const importOffer = useMemo(
    () => findImportOffer(accountState.account),
    [accountState.account]
  );

  const setAccount = useCallback((account: Account | null) => {
    setAccountState((prev) => ({ ...prev, loaded: true, account }));
    if (account) mergeHistory(account.history);
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("signin") === "failed") {
      toast.error("Sign-in didn't work. Please try again.", { duration: 4000 });
      url.searchParams.delete("signin");
      window.history.replaceState(window.history.state, "", url.pathname + url.search);
    }

    fetchAccount()
      .then(({ account, providers }) => {
        setAccountState({ loaded: true, account, providers });
        if (!account) return;

        mergeHistory(account.history);
        const missing = missingHistory(account);
        if (!findImportOffer(account) && Object.keys(missing).length > 0) {
          importProgress({ history: missing })
            .then((result) => setAccount(result.account))
            .catch(() => {});
        }
      })
      .catch(() => setAccountState((prev) => ({ ...prev, loaded: true })));
  }, [setAccount]);

  const [signInDot, setSignInDot] = useState(false);
  const [savePrompt, setSavePrompt] = useState<PlayerStats | null>(null);

  useEffect(() => {
    if (!accountState.loaded || accountState.account) return;
    try {
      if (localStorage.getItem(SIGN_IN_SEEN)) return;
    } catch {
      return;
    }
    const stats = readLocalStats();
    if (!stats?.gamesPlayed) return;
    if (stats.gamesPlayed >= SAVE_PROMPT_GAMES) setSavePrompt(stats);
    else if (Date.now() < SIGN_IN_NEWS_UNTIL) setSignInDot(true);
  }, [accountState.loaded, accountState.account]);

  const markSignInSeen = () => {
    setSignInDot(false);
    try {
      localStorage.setItem(SIGN_IN_SEEN, "1");
    } catch {}
  };

  const showSavePrompt =
    !!savePrompt && !accountState.account && !showModal && !showTutorial && !showAccount;

  useEffect(() => {
    if (showSavePrompt) markSignInSeen();
  }, [showSavePrompt]);

  const { trackPageview, trackEvent } = useMemo(
    () =>
      Plausible({
        domain: "chessguessr.com",
      }),
    []
  );

  const showImportDialog =
    !!importOffer && !importDismissed && !showModal && !showTutorial && !showAccount;

  const context: OutletContextType = {
    showModal,
    setShowModal,
    trackPageview,
    trackEvent,
    accountState,
    setAccount,
    setShowAccount,
    canImport: !!importOffer,
    showImport: () => setImportDismissed(false),
  };

  // Client-side navigations (archive, /games/:id) don't remount the root,
  // so track on every path change rather than once.
  useEffect(() => {
    trackPageview();
  }, [location.pathname]);

  useEffect(() => {
    if (localStorage.getItem("theme") === "light") {
      localStorage.setItem("theme", "corporate");
      setWrongTheme(true);

      trackEvent("Wrong theme");
    }
  }, []);

  // Hide BMC widget when modals are open
  useEffect(() => {
    const bmcWidget = document.getElementById("bmc-wbtn");
    if (bmcWidget) {
      if (showModal || showTutorial || showAccount || showImportDialog || showSavePrompt) {
        bmcWidget.style.visibility = "hidden";
      } else {
        bmcWidget.style.removeProperty("visibility");
      }
    }
  }, [showModal, showTutorial, showAccount, showImportDialog, showSavePrompt]);

  return (
    <html data-theme="corporate" lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <Meta />
        <link rel="canonical" href={canonical} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
        />
        <Links />
              </head>
      <body className="min-h-screen flex flex-col">
        <div className="flex-1">
          <Toaster />
          <Navbar
            setShowTutorial={setShowTutorial}
            setShowModal={setShowModal}
            showStats={hasPuzzle}
            onSignIn={() => {
              markSignInSeen();
              setShowAccount(true);
            }}
            signedIn={!!accountState.account}
            signInDot={signInDot}
          />
          <TutorialModal
            showTutorial={showTutorial}
            setShowTutorial={setShowTutorial}
          />
          <SignInDialog
            open={showAccount && !accountState.account}
            onClose={() => setShowAccount(false)}
            providers={accountState.providers}
            trackEvent={trackEvent}
          />
          <SignInDialog
            open={showSavePrompt}
            onClose={() => setSavePrompt(null)}
            providers={accountState.providers}
            trackEvent={trackEvent}
            stats={savePrompt}
          />
          <ImportDialog
            open={showImportDialog}
            stats={importOffer?.stats ?? null}
            history={importOffer?.history ?? {}}
            onImport={async () => {
              if (!importOffer) return;
              const result = await importProgress(importOffer);
              setAccount(result.account);
              toast.success("Your progress is now in your account.");
              trackEvent("Import progress");
            }}
            onDismiss={() => {
              if (showImportDialog) setImportDismissed(true);
            }}
          />

          {wrongTheme && (
            <div className="alert alert-warning shadow-lg">
              <div>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="stroke-current flex-shrink-0 h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <span>
                  Warning: Wrong theme detected. Please refresh the page to fix
                  this.
                </span>
              </div>
            </div>
          )}

          <Outlet context={context} />
          <ScrollRestoration />
          <Scripts />
          <LiveReload />
        </div>
        <Footer />
        <script
          data-name="BMC-Widget"
          data-cfasync="false"
          src="https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js"
          data-id="assios"
          data-description="Support me on Buy me a coffee!"
          data-message=""
          data-color="#FF813F"
          data-position="Right"
          data-x_margin="18"
          data-y_margin="18"
        />
      </body>
    </html>
  );
}
