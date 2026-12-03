/**
 * Ink colors. Every tint is a CSS expression so one SVG can be recolored live by
 * setting custom properties on its container. Static <img> SVGs fall back to defaults.
 */

/** Warm engraving ink used for highlights. */
export const PAPER = "#f1e6cc";
/** The "black" of the scratchboard. */
export const NIGHT = "#09080d";
/** Candle light used for rim highlights. */
export const EMBER = "#ff8f3f";

export interface Ink {
  /** Raw color expression. */
  color: string;
  /** Darkest fill under the hatching. */
  base: string;
  /** Mid fill, for flat shapes that need body. */
  mid: string;
  /** Main hatch line color. */
  line: string;
  /** Highlight line color (crosshatch in light). */
  hi: string;
  /** Deep shadow accents. */
  deep: string;
}

const mix = (a: string, pa: number, b: string): string => `color-mix(in oklab,${a} ${pa}%,${b})`;

export function inkOf(color: string): Ink {
  return {
    color,
    base: mix(color, 26, NIGHT),
    mid: mix(color, 52, NIGHT),
    line: mix(color, 74, PAPER),
    hi: mix(color, 34, PAPER),
    deep: mix(color, 12, NIGHT),
  };
}

/** A recolorable slot ink, e.g. slotInk("head", "main", "#b3814a"). */
export function slotInk(slot: string, role: "main" | "trim", fallback: string): Ink {
  return inkOf(`var(--${slot}-${role},${fallback})`);
}

/** Fixed inks for materials that keep their own color. */
export const PAPER_INK: Ink = inkOf("#d9cfb6");
export const STEEL_INK: Ink = inkOf("#b8bcc6");
export const EMBER_INK: Ink = inkOf(EMBER);
export const BONE_INK: Ink = inkOf("#e8dcc0");
