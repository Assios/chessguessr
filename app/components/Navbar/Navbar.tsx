import { NavLink } from "@remix-run/react";

interface NavbarProps {
  setShowModal: (value: boolean | ((prev: boolean) => boolean)) => void;
  setShowTutorial: (value: boolean | ((prev: boolean) => boolean)) => void;
  showStats: boolean;
  onSignIn: () => void;
  signedIn: boolean;
  signInDot: boolean;
}

const toggleTheme = () => {
  const root = document.documentElement;
  const theme =
    root.getAttribute("data-theme") === "lichess-dark"
      ? "corporate"
      : "lichess-dark";
  root.setAttribute("data-theme", theme);
  try {
    localStorage.setItem("theme", theme);
  } catch {}
};

const personIcon = (filled: boolean) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="w-5 h-5 md:w-6 md:h-6"
    fill={filled ? "currentColor" : "none"}
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
    />
  </svg>
);

export const Navbar = ({
  setShowModal,
  setShowTutorial,
  showStats,
  onSignIn,
  signedIn,
  signInDot,
}: NavbarProps) => {
  return (
    <div className="navbar px-[max(0px,calc((100%-73.5rem)/2))] min-h-[3.25rem] py-0 sm:min-h-[4rem] sm:py-2 border-b border-base-content/10 bg-neutral text-neutral-content">
      <div className="navbar-start">
        <button className="btn btn-ghost btn-circle" onClick={() => setShowTutorial(true)} aria-label="Help">
          <div className="indicator">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 md:w-6 md:h-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        </button>
        <NavLink
          prefetch="intent"
          to="games"
          className="btn btn-ghost btn-circle"
          aria-label="Archive"
        >
          <div className="indicator">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 md:w-6 md:h-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
              />
            </svg>
          </div>
        </NavLink>
      </div>
      <div className="navbar-center">
        <NavLink
          prefetch="intent"
          to="/"
          className="btn btn-ghost px-2 text-base font-bold sm:text-lg md:text-xl"
        >
          Chessguessr
        </NavLink>
      </div>
      <div className="navbar-end">
        <button
          type="button"
          className="btn btn-ghost btn-circle"
          onClick={toggleTheme}
          aria-label="Switch between light and dark theme"
        >
          <svg
            className="cg-icon-sun h-5 w-5 md:h-6 md:w-6 fill-current"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M5.64,17l-.71.71a1,1,0,0,0,0,1.41,1,1,0,0,0,1.41,0l.71-.71A1,1,0,0,0,5.64,17ZM5,12a1,1,0,0,0-1-1H3a1,1,0,0,0,0,2H4A1,1,0,0,0,5,12Zm7-7a1,1,0,0,0,1-1V3a1,1,0,0,0-2,0V4A1,1,0,0,0,12,5ZM5.64,7.05a1,1,0,0,0,.7.29,1,1,0,0,0,.71-.29,1,1,0,0,0,0-1.41l-.71-.71A1,1,0,0,0,4.93,6.34Zm12,.29a1,1,0,0,0,.7-.29l.71-.71a1,1,0,1,0-1.41-1.41L17,5.64a1,1,0,0,0,0,1.41A1,1,0,0,0,17.66,7.34ZM21,11H20a1,1,0,0,0,0,2h1a1,1,0,0,0,0-2Zm-9,8a1,1,0,0,0-1,1v1a1,1,0,0,0,2,0V20A1,1,0,0,0,12,19ZM18.36,17A1,1,0,0,0,17,18.36l.71.71a1,1,0,0,0,1.41,0,1,1,0,0,0,0-1.41ZM12,6.5A5.5,5.5,0,1,0,17.5,12,5.51,5.51,0,0,0,12,6.5Zm0,9A3.5,3.5,0,1,1,15.5,12,3.5,3.5,0,0,1,12,15.5Z" />
          </svg>
          <svg
            className="cg-icon-moon h-5 w-5 md:h-6 md:w-6 fill-current"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M21.64,13a1,1,0,0,0-1.05-.14,8.05,8.05,0,0,1-3.37.73A8.15,8.15,0,0,1,9.08,5.49a8.59,8.59,0,0,1,.25-2A1,1,0,0,0,8,2.36,10.14,10.14,0,1,0,22,14.05,1,1,0,0,0,21.64,13Zm-9.5,6.69A8.14,8.14,0,0,1,7.08,5.22v.27A10.15,10.15,0,0,0,17.22,15.63a9.79,9.79,0,0,0,2.1-.22A8.11,8.11,0,0,1,12.14,19.73Z" />
          </svg>
        </button>

        {signedIn ? (
          <NavLink
            prefetch="intent"
            to="/profile"
            className="btn btn-ghost btn-circle"
            aria-label="Profile"
          >
            {personIcon(true)}
          </NavLink>
        ) : (
          <button
            className="btn btn-ghost btn-circle"
            onClick={onSignIn}
            aria-label={signInDot ? "Sign in (new)" : "Sign in"}
          >
            <div className="indicator">
              {signInDot && (
                <span className="indicator-item h-2.5 w-2.5 rounded-full bg-warning" />
              )}
              {personIcon(false)}
            </div>
          </button>
        )}

        {showStats && (
          <button className="btn btn-ghost btn-circle" onClick={() => setShowModal(true)} aria-label="Statistics">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 md:w-6 md:h-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};
