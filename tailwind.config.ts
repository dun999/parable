import type { Config } from "tailwindcss";

/**
 * "Lantern-lit workshop": warm workbench black, cream ink, one ember accent.
 * Every text colour here passes WCAG AA on `ground` and `ground-raised`
 * (ink-faint is the floor: 5.1:1 on ground, 4.8:1 on raised; keep it off lighter surfaces).
 */
const ink = { DEFAULT: "#efe3c8", body: "#c2b8a3", muted: "#9a907c", faint: "#8c8270" };
const ground = { DEFAULT: "#100e0b", raised: "#18150f", sunken: "#0b0a08" };
const accent = { DEFAULT: "#d9702e", hover: "#e8843f" };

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
        ground,
        ink,
        accent,
        /** Hairlines (10%) and control borders that need 3:1 (40%). */
        line: { DEFAULT: "rgba(239,227,200,0.1)", strong: "rgba(239,227,200,0.4)" },
        /** Eco and impact numbers only. */
        sage: "#9fb087",
        danger: "#e59a82",
        // ── Legacy names, mapped onto the new palette while pages are rebuilt (removed in the copy pass)
        night: { DEFAULT: ground.DEFAULT, raised: ground.raised, deep: "#1d1b16", sunken: ground.sunken },
        bone: { DEFAULT: ink.DEFAULT, soft: ink.body, muted: ink.muted, faint: ink.faint, ghost: "#3b3529" },
        paper: { DEFAULT: ink.DEFAULT, dim: ink.body, ink: ink.muted },
        ember: { DEFAULT: accent.DEFAULT, light: accent.hover, dark: "#b85a20" },
        moss: { DEFAULT: "#9fb087", light: "#9fb087", dark: "#9fb087" },
        plum: { DEFAULT: ink.muted, light: ink.body, dark: ink.faint },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-geist)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "GeistMono", "ui-monospace", "monospace"],
      },
      // desktop / mobile pairs; the desktop size applies from `lg`
      fontSize: {
        display: ["88px", { lineHeight: "0.98" }],
        "display-sm": ["52px", { lineHeight: "1" }],
        h2: ["56px", { lineHeight: "1.02" }],
        "h2-sm": ["40px", { lineHeight: "1.05" }],
        h3: ["32px", { lineHeight: "1.1" }],
        "h3-sm": ["26px", { lineHeight: "1.15" }],
        lead: ["20px", { lineHeight: "1.55" }],
        "lead-sm": ["18px", { lineHeight: "1.55" }],
        body: ["16px", { lineHeight: "1.6" }],
        small: ["14px", { lineHeight: "1.55" }],
        caption: ["13px", { lineHeight: "1.5" }],
      },
      maxWidth: {
        page: "1200px",
      },
      animation: {
        "drop-in": "drop-in 900ms cubic-bezier(.3,.05,.4,1) both",
        "shadow-in": "shadow-in 900ms cubic-bezier(.3,.05,.4,1) both",
        dust: "dust 900ms ease-out both",
        "table-in": "table-in 1100ms cubic-bezier(.2,.8,.2,1) both",
        fade: "fade 180ms ease-out both",
      },
      keyframes: {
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
        fade: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        scan: {
          "0%, 100%": { top: "6%" },
          "50%": { top: "94%" },
        },
        sweep: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(300%)" },
        },
      },
      borderColor: {
        DEFAULT: "rgba(239,227,200,0.1)",
      },
    },
  },
  plugins: [],
};
export default config;
