import type { Config } from "tailwindcss";

// Colors route through CSS variables so whole sections can re-theme by scope:
// :root = the Sentinal "readout" light theme (standalone tool + printed reports)
// .theme-webly = the Webly dark theme (the console) — see globals.css
const v = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: v("paper"),
        ink: v("ink"),
        panel: v("panel"),
        signal: v("signal"),
        warn: v("warn"),
        good: v("good"),
        bad: v("bad"),
        muted: v("muted"),
        hairline: v("hairline"),
        card: v("card"),
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
