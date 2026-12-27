import { Link } from '@remix-run/react';

export const Footer = () => {
  return (
    <footer className="footer p-4 bg-primary text-primary-content">
      <div className="flex w-full flex-wrap sm:flex-nowrap items-center justify-between">
        {/* Left: Privacy + Credit + Support */}
        <div className="flex items-center gap-1 sm:gap-2 text-xs">
          <Link to="/privacy" className="py-3 sm:py-0 opacity-60 hover:opacity-100">
            Privacy
          </Link>
          <span className="opacity-60">·</span>
          <a
            href="https://assios.no"
            target="_blank"
            rel="noopener noreferrer"
            className="py-3 sm:py-0 opacity-60 hover:opacity-100"
          >
            By Assios
          </a>
          <span className="opacity-60">·</span>
          <a
            href="https://www.buymeacoffee.com/assios"
            target="_blank"
            rel="noopener noreferrer"
            className="py-3 sm:py-0 opacity-60 hover:opacity-100"
          >
            Support ☕
          </a>
        </div>

        {/* Center: Social icons */}
        <div className="flex flex-row gap-1 sm:gap-3 items-center">
          <a
            href="https://twitter.com/chessguessr"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Twitter"
            className="p-3 sm:p-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              className="fill-current"
            >
              <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z" />
            </svg>
          </a>
          <a
            href="https://github.com/Assios/chessguessr"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="p-3 sm:p-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              className="fill-current"
            >
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
            </svg>
          </a>
          <a
            href="https://lichess.org/team/chessguessr"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Lichess"
            className="p-3 sm:p-0"
          >
            <svg
              viewBox="0 0 50 54"
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              className="fill-current"
            >
              <path d="M38.956.5c-3.53.418-6.452.902-9.286 2.984C5.534 1.786-.692 18.533.68 29.364 3.493 50.214 31.918 55.785 41.329 41.7c-7.444 7.696-19.276 8.752-28.323 3.084S-.506 27.392 4.683 17.567C9.873 7.742 18.996 4.535 29.03 6.405c2.43-1.418 5.225-3.22 7.655-3.187l-1.694 4.86 12.752 21.37c-.439 5.654-5.459 6.112-5.459 6.112-.574-1.47-1.634-2.942-4.842-6.036-3.207-3.094-17.465-10.177-15.788-16.207-2.001 6.967 10.311 14.152 14.04 17.663 3.73 3.51 5.426 6.04 5.795 6.756 0 0 9.392-2.504 7.838-8.927L37.4 7.171z" />
            </svg>
          </a>
        </div>

        {/* Right: Alldle badge. Own row on phones; wider than the badge on
            desktop to clear the floating Buy Me a Coffee button. */}
        <div className="flex w-full justify-center pt-1 sm:w-44 sm:justify-start sm:pt-0">
          <a
            href="https://www.alldle.net/game/chessguessr?ref=badge"
            target="_blank"
            rel="noopener"
            aria-label="Play on Alldle"
            className="opacity-80 hover:opacity-100"
          >
            <img
              src="https://www.alldle.net/badge.svg?g=d2fem9a0zdh10j1nd0y1xwuz&variant=dark&size=compact&content=text"
              alt="Play on Alldle"
              width="90"
              height="24"
              loading="lazy"
            />
          </a>
        </div>
      </div>
    </footer>
  );
};
