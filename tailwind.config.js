const shape = {
  "--rounded-box": "0.75rem",
  "--rounded-btn": "0.5rem",
  "--rounded-badge": "0.5rem",
  "--btn-text-case": "none",
  "--animation-btn": "0",
  "--animation-input": "0",
  "--btn-focus-scale": "1",
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx,jsx,js}"],
  plugins: [require("daisyui")],
  daisyui: {
    // The theme names are stored in players' browsers. The colours are neutral
    // on purpose: the board and the tiles carry the colour. `accent` is only
    // used for chess titles.
    themes: [
      {
        corporate: {
          "color-scheme": "light",
          primary: "#24211E",
          "primary-content": "#FFFFFF",
          secondary: "#EBE8E3",
          "secondary-content": "#24211E",
          accent: "#B45309",
          neutral: "#24211E",
          "base-100": "#FFFFFF",
          "base-200": "#F7F6F3",
          "base-300": "#EBE8E3",
          "base-content": "#24211E",
          info: "#4B6BFC",
          success: "#0B7A55",
          warning: "#FBBF23",
          error: "#B42318",
          ...shape,
        },
      },
      {
        "lichess-dark": {
          "color-scheme": "dark",
          primary: "#EEEAE4",
          "primary-content": "#161512",
          secondary: "#393632",
          "secondary-content": "#EEEAE4",
          accent: "#FCD34D",
          neutral: "#2E2C29",
          "base-100": "#161512",
          "base-200": "#242220",
          "base-300": "#393632",
          "base-content": "#EEEAE4",
          info: "#87C6EE",
          success: "#2CC98F",
          warning: "#BF811E",
          error: "#FF9999",
          ...shape,
        },
      },
    ],
  },
};
