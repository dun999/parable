import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Parable — "Night Shift" palette (dark Halloween-meets-eco)
        night: {
          DEFAULT: "#0a0a0f",
          raised: "#12111a",
          deep: "#1a1824",
          sunken: "#0e0d14",
        },
        bone: {
          DEFAULT: "#ece8f2",
          soft: "#c9c3d6",
          muted: "#a19bb0",
          faint: "#807a92",
          ghost: "#3b3848",
        },
        ember: {
          DEFAULT: "#f97316",
          light: "#fb923c",
          dark: "#ea580c",
        },
        plum: {
          DEFAULT: "#a855f7",
          light: "#c084fc",
          dark: "#7e22ce",
        },
        paper: {
          DEFAULT: "#efe3c8",
          dim: "#cdbf9f",
          ink: "#9a8c70",
        },
        moss: {
          DEFAULT: "#22c55e",
          light: "#4ade80",
          dark: "#15803d",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-geist)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "GeistMono", "ui-monospace", "monospace"],
      },
      animation: {
        "float": "float 6s ease-in-out infinite",
        "flicker": "flicker 3s ease-in-out infinite",
        "drop-in": "drop-in 900ms cubic-bezier(.3,.05,.4,1) both",
        "shadow-in": "shadow-in 900ms cubic-bezier(.3,.05,.4,1) both",
        "dust": "dust 900ms ease-out both",
        "table-in": "table-in 1100ms cubic-bezier(.2,.8,.2,1) both",
        "rise": "rise 900ms cubic-bezier(.2,.8,.2,1) both",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        flicker: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
        // a miniature set down on the table: falls, squashes on contact, settles
        "drop-in": {
          "0%": { transform: "translateY(-115%) scale(.96)", opacity: "0" },
          "12%": { opacity: "1" },
          "62%": { transform: "translateY(0) scale(1.03, .93)" },
          "78%": { transform: "translateY(-3%) scale(.99, 1.02)" },
          "90%": { transform: "translateY(0) scale(1.01, .99)" },
          "100%": { transform: "translateY(0) scale(1)" },
        },
        "shadow-in": {
          "0%": { transform: "scale(.2)", opacity: "0" },
          "62%": { transform: "scale(1.08)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        dust: {
          "0%": { transform: "translateX(-50%) scale(.5)", opacity: "0" },
          "15%": { opacity: ".9" },
          "100%": { transform: "translateX(-50%) scale(1.5)", opacity: "0" },
        },
        "table-in": {
          "0%": { transform: "translateY(24px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        scan: {
          "0%, 100%": { top: "6%" },
          "50%": { top: "94%" },
        },
        sweep: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(300%)" },
        },
        rise: {
          "0%": { transform: "translateY(18px)", opacity: "0", filter: "blur(6px)" },
          "100%": { transform: "translateY(0)", opacity: "1", filter: "blur(0)" },
        },
      },
      borderColor: {
        DEFAULT: "rgba(236,232,242,0.1)",
      },
    },
  },
  plugins: [],
};
export default config;
