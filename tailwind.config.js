/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F1F3EE",
        "paper-raised": "#FFFFFF",
        ink: "#1B2A28",
        muted: "#6B7268",
        line: "#C9CFC5",
        covered: "#2F6F62",
        "covered-soft": "#E3ECE7",
        owe: "#B5563C",
        "owe-soft": "#F3E4DD",
        warn: "#9C6B14",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "serif"],
        body: ["var(--font-plex-sans)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "monospace"],
      },
      boxShadow: {
        ledger: "0 1px 0 0 rgba(27,42,40,0.06)",
      },
    },
  },
  plugins: [],
};
