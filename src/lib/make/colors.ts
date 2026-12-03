/**
 * Colour helpers shared by every kind of make: hex validation, palettes, paint pots and
 * reading colour words from scanned materials. Pure, shared by client and server.
 */
import { z } from "zod";

export const HEX = /^#[0-9a-fA-F]{6}$/;

export const ColorSchema = z.string().regex(HEX, "Expected a #rrggbb color");
export const PartColorsSchema = z.object({ main: ColorSchema, trim: ColorSchema });

export interface Palette {
  id: string;
  name: string;
  main: string[];
  trim: string[];
}

export const PALETTES: Palette[] = [
  { id: "pumpkin", name: "Pumpkin patch", main: ["#d9742b", "#2f3a2a", "#c45a22", "#3a2f22", "#2a2433", "#7d5634"], trim: ["#2f3a2a", "#e8a33c", "#26301f", "#d9742b", "#d9742b", "#e8a33c"] },
  { id: "graveyard", name: "Graveyard moss", main: ["#8f9a86", "#4b5a45", "#6f7a66", "#3b4636", "#2a3326", "#8a8478"], trim: ["#c9ccd3", "#a8b38f", "#c9ccd3", "#7f9a5a", "#4b5a45", "#c9ccd3"] },
  { id: "moonlit", name: "Moonlit", main: ["#c9ccd3", "#3b3f5c", "#9ea7c4", "#2a2d45", "#1f2135", "#c9ccd3"], trim: ["#6d6ab0", "#c9ccd3", "#efe3c8", "#9ea7c4", "#6d6ab0", "#efe3c8"] },
  { id: "bloodmoon", name: "Blood moon", main: ["#7a2333", "#2a1f24", "#9b2f3f", "#1f1a1d", "#5a1622", "#c9ccd3"], trim: ["#d9b45a", "#7a2333", "#d9b45a", "#9b2f3f", "#d9b45a", "#7a2333"] },
  { id: "kraft", name: "Plain kraft", main: ["#b3814a", "#a87645", "#b88b55", "#b07b46", "#8fb7c4", "#b3814a"], trim: ["#e0662f", "#c8463a", "#e0662f", "#e0662f", "#e0662f", "#6b4a2e"] },
];

/** Paint pots offered for every slot, after the colors from the user's bin. */
export const PAINT_POTS = ["#efe3c8", "#c9ccd3", "#1f1d26", "#3a2f46", "#6d3a8c", "#7a2333", "#c8463a", "#e0662f", "#d9b45a", "#7f9a5a", "#3c8a55", "#4b5d7d", "#24314a", "#b3814a", "#7d5634"];

/** Colours a battery light can glow in (knick-knack light slot). */
export const GLOW_POTS = ["#ffd9a0", "#ffc46b", "#ff9a4a", "#ff6b5a", "#f2f0e6", "#b9f5d6", "#9fd4ff", "#c9b8ff"];

const NAMED: [RegExp, string][] = [
  [/black|charcoal|jet/, "#1f1d26"],
  [/white|cream|ivory/, "#efe3c8"],
  [/silver|foil|metal|grey|gray/, "#c3c7cf"],
  [/gold|yellow|mustard/, "#d9b45a"],
  [/orange|amber|pumpkin/, "#e0662f"],
  [/red|crimson|scarlet/, "#c8463a"],
  [/maroon|burgundy|wine/, "#7a2333"],
  [/pink|rose/, "#d98aa0"],
  [/purple|violet|plum/, "#6d3a8c"],
  [/navy|indigo/, "#24314a"],
  [/blue|denim/, "#4b5d7d"],
  [/teal|turquoise|aqua/, "#3f8c8a"],
  [/olive|khaki/, "#7a7a42"],
  [/green|lime|moss/, "#3c8a55"],
  [/tan|beige|kraft|cardboard|brown|natural|burlap|wood/, "#b3814a"],
  [/newsprint|newspaper|paper/, "#d6ccb4"],
];

/** Turn a material's color description ("dark green", "#3a2f46") into a hex. */
export function colorFromName(name: string): string | null {
  const n = name.trim().toLowerCase();
  if (HEX.test(n)) return n;
  for (const [re, hex] of NAMED) if (re.test(n)) return hex;
  return null;
}

/** Two hexes a viewer would call the same swatch (RGB distance under 16 of 441). */
export function nearColor(a: string, b: string): boolean {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return Math.hypot(ch(a, 0) - ch(b, 0), ch(a, 1) - ch(b, 1), ch(a, 2) - ch(b, 2)) < 16;
}

/** Unique colors found among the scanned materials. */
export function binColors(materials: { color: string[] }[]): string[] {
  const out: string[] = [];
  for (const m of materials) for (const c of m.color) {
    const hex = colorFromName(c);
    if (hex && !out.includes(hex)) out.push(hex);
  }
  return out.slice(0, 8);
}

/** A plain colour word for a hex ("dark red", "silver grey"), for prompts and accessible names. */
export function colorWord(hex: string): string {
  const v = hex.replace("#", "");
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const g = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d < 0.08) return l > 0.8 ? "off-white" : l > 0.55 ? "silver grey" : l > 0.25 ? "charcoal" : "black";
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  const tone = l < 0.3 ? "dark " : l > 0.7 ? "pale " : "";
  const name = h < 15 ? "red" : h < 40 ? "orange" : h < 55 ? "ochre" : h < 70 ? "yellow" : h < 160 ? "green" : h < 200 ? "teal" : h < 250 ? "blue" : h < 290 ? "purple" : h < 335 ? "plum" : "red";
  return tone + name;
}
