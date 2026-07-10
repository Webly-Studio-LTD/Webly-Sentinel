import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F4F6F8",
        ink: "#0B1A2B",
        panel: "#0C1826",
        signal: "#0AA6B8",
        warn: "#F5A623",
        good: "#0F7A5A",
        bad: "#C0453B",
        hairline: "#DDE3E8",
        muted: "#5B6B7A",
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
