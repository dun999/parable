/**
 * Resolve the CSS color expressions in an engraved SVG to plain hex, so renderers without
 * CSS custom properties or color-mix() (librsvg, used by sharp) draw the right colors.
 */
import { NONE } from "@/lib/costume/catalog";

/** A look of either kind (costume or knick-knack): part id and colours per slot. */
interface LookColors {
  parts: Record<string, string>;
  colors: Record<string, { main: string; trim: string }>;
}

type Rgb = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function hexToRgb(hex: string): Rgb | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1]!;
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;
}

function rgbToHex([r, g, b]: Rgb): string {
  return "#" + [r, g, b].map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, "0")).join("");
}

function rgbToOklab([r, g, b]: Rgb): Rgb {
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToRgb([L, a, b]: Rgb): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    toGamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toGamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toGamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

/** color-mix(in oklab, a p%, b) for two hex colors. */
export function mixOklab(a: string, pct: number, b: string): string | null {
  const ra = hexToRgb(a), rb = hexToRgb(b);
  if (!ra || !rb) return null;
  const t = Math.min(100, Math.max(0, pct)) / 100;
  const la = rgbToOklab(ra), lb = rgbToOklab(rb);
  return rgbToHex(oklabToRgb([0, 1, 2].map((i) => la[i]! * t + lb[i]! * (1 - t)) as Rgb));
}

const VAR = /var\(--([a-z]+)-(main|trim),\s*(#[0-9a-fA-F]{3,6})\)/g;
const MIX = /color-mix\(in oklab,\s*(#[0-9a-fA-F]{3,6})\s+([\d.]+)%,\s*(#[0-9a-fA-F]{3,6})\)/g;

/**
 * Replace slot variables with the look's colors and evaluate every color-mix(). A slot
 * left empty keeps the inline fallback, as in the browser (an unset --light-main leaves a
 * knick-knack's windows dark).
 */
export function flattenSvgColors(svg: string, look?: LookColors): string {
  let out = svg.replace(VAR, (_, slot: string, role: "main" | "trim", fallback: string) => {
    const filled = !!look && !!look.parts[slot] && look.parts[slot] !== NONE;
    return filled ? look!.colors[slot]?.[role] ?? fallback : fallback;
  });
  // innermost first: a mix of mixes resolves over a few passes
  for (let pass = 0; pass < 6; pass++) {
    const next = out.replace(MIX, (whole, a: string, p: string, b: string) => mixOklab(a, Number(p), b) ?? whole);
    if (next === out) break;
    out = next;
  }
  return out;
}
