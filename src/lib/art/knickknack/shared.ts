/** Helpers shared by the knick-knack parts: boxes, openings that glow, ellipse arcs, shadows. */
import { type Field, ellipseD, linear, polyD, quad, quadV } from "../core/engrave";
import { NIGHT } from "../core/ink";
import { type Box, type Pt, clamp, lerp, lerpPt } from "../core/math";
import { rightRim } from "../core/materials";
import type { Pen } from "../core/pen";
import type { PartCtx } from "../figure/anchors";
import { ao } from "../parts/shared";
import { GLOW } from "./anchors";

export const mix = (a: string, pct: number, b: string): string => `color-mix(in oklab,${a} ${pct}%,${b})`;

/** GLOW pushed toward the night: cut walls and far corners of a lit opening. */
export const GLOW_DIM = mix(GLOW, 55, NIGHT);
export const GLOW_DEEP = mix(GLOW, 28, NIGHT);

/** Point on an ellipse. Angle in radians, 0 = right, π/2 = front (bottom of the ellipse). */
export const onEllipse = (c: Pt, rx: number, ry: number, a: number): Pt => [c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry];

/** Points along an ellipse arc from a0 to a1 (radians). */
export function arcPts(c: Pt, rx: number, ry: number, a0: number, a1: number, n = 24): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) out.push(onEllipse(c, rx, ry, lerp(a0, a1, i / n)));
  return out;
}

/** Point on a vertical cylinder: θ = 0 faces the viewer, −π/2 is the left silhouette. */
export const onCyl = (cx: number, y: number, rx: number, ry: number, th: number): Pt => [cx + Math.sin(th) * rx, y + Math.cos(th) * ry];

/** Outline of a vertical cylinder (front half of the bottom ellipse, full top ellipse not included). */
export function cylinderOutline(cx: number, top: number, bottom: number, rx: number, ry: number): Pt[] {
  return [...arcPts([cx, bottom], rx, ry, 0, Math.PI, 30), ...arcPts([cx, top], rx, ry, Math.PI, Math.PI * 2, 30)];
}

/** Mottled cardboard tone: panel light + fibrous noise. */
export function kraft(pen: Pen, base: (x: number, y: number) => number, mottle = 0.18): (x: number, y: number) => number {
  return (x, y) => clamp(base(x, y) + pen.noise(x * 0.045, y * 0.045) * mottle + pen.noise(x * 0.3, y * 0.08) * 0.06);
}

/** A quad field whose lines are tilted by `tilt` (fraction of face height), for a second pass. */
export function warpQuad(q: [Pt, Pt, Pt, Pt], tilt: number): Field {
  const [tl, tr, br, bl] = q;
  const f = quad(tl, tr, br, bl);
  return {
    ...f,
    lenV: f.lenV * (1 + tilt),
    map: (u, v) => {
      const vv = v * (1 + tilt) - tilt * u;
      return lerpPt(lerpPt(tl, tr, u), lerpPt(bl, br, u), vv);
    },
  };
}

/**
 * An engraved 3/4-view cardboard box face set (front, right side, top), in the Boxbot's
 * language: lines across the lit front, dark vertical lines and a candle rim on the side.
 */
export function engraveBox(
  c: PartCtx,
  front: [Pt, Pt, Pt, Pt],
  side: [Pt, Pt, Pt, Pt] | null,
  top: [Pt, Pt, Pt, Pt] | null,
  o: { frontTone?: number; sideTone?: number; topTone?: number } = {},
): { frontClip: string; sideClip: string | null; topClip: string | null } {
  const { pen, main } = c;
  const ft = o.frontTone ?? 0.86;
  const st = o.sideTone ?? 0.22;
  const tt = o.topTone ?? 0.8;
  const mottle = (x: number, y: number) => pen.noise(x * 0.04, y * 0.04) * 0.16 + pen.noise(x * 0.22, y * 0.05) * 0.07;
  const fTone = (x: number, y: number, u: number, v: number) => clamp((ft - u * 0.42 - v * 0.34 + mottle(x, y)) * ao(u, v));
  const frontClip = pen.engrave(polyD(front), main, [
    { field: quad(...front), tone: fTone, width: 2.7, gamma: 1.25, wobble: 0.8, breaks: 0.06 },
    {
      field: warpQuad(front, 0.18),
      tone: (x, y, u, v) => clamp(fTone(x, y, u, v) - 0.62) * 2.4,
      width: 1.3,
      color: main.hi,
      spacing: pen.spacing * 1.2,
      wobble: 0.6,
    },
  ], { outline: 0.9 });
  let sideClip: string | null = null;
  if (side) {
    const sTone = (x: number, y: number, u: number, v: number) => clamp((st + mottle(x, y) * 0.6 - v * 0.08) * ao(v, u, 0.06));
    sideClip = pen.engrave(polyD(side), main, [
      { field: quadV(...side), tone: sTone, width: 1.9, wobble: 0.7, breaks: 0.08 },
    ], { outline: 0.8, outlineOpacity: 0.4 });
    const sx0 = Math.min(side[0][0], side[3][0]);
    const sx1 = Math.max(side[1][0], side[2][0]);
    pen.rim(sideClip, quadV(...side), rightRim(sx0, sx1, 0.35), 0.95);
  }
  let topClip: string | null = null;
  if (top) {
    const tTone = (x: number, y: number, u: number, v: number) => clamp((tt - v * 0.2 + mottle(x, y)) * ao(u, v, 0.07));
    topClip = pen.engrave(polyD(top), main, [
      { field: quad(top[3], top[0], top[1], top[2]), tone: tTone, width: 2.4, wobble: 0.6 },
    ], { outline: 0.8 });
  }
  return { frontClip, sideClip, topClip };
}

/**
 * An opening that shows the light inside. Filled with GLOW; an engraved band of shadow
 * hangs under the top edge (the light sits low inside), a soft bloom spills round it
 * and a dark cut rim frames it. Dark when no light part is chosen.
 */
export function glowOpening(pen: Pen, d: string, box: Box, o: { bloom?: number; rim?: number; shade?: number; angle?: number } = {}): string {
  const bloom = o.bloom ?? 1;
  if (bloom > 0) {
    pen.line(d, GLOW, 10 * bloom, 0.07);
    pen.line(d, GLOW, 5 * bloom, 0.12);
  }
  pen.fill(d, GLOW);
  const clip = pen.s.clip(d);
  const shade = o.shade ?? 1;
  if (shade > 0) {
    const [, y0, , y1] = box;
    pen.inClip(clip, () => {
      pen.s.path(
        pen.hatchD({
          field: linear([box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2], o.angle ?? 0),
          tone: (_x, y) => clamp(1 - (y - y0) / ((y1 - y0) * 0.75 || 1)) * shade,
          spacing: 2.6,
          width: 2.2,
          min: 0.3,
          wobble: 0.3,
        }),
        { fill: NIGHT, opacity: 0.7 },
      );
    });
  }
  pen.line(d, NIGHT, o.rim ?? 1.3, 0.85);
  return clip;
}

/** Soft dark contact patch under something standing on a surface. */
export function contactShadow(pen: Pen, c: Pt, rx: number, ry: number, strength = 0.7): void {
  pen.fill(ellipseD(c, rx, ry), NIGHT, strength * 0.55);
  pen.fill(ellipseD([c[0], c[1] - ry * 0.1], rx * 0.82, ry * 0.62), NIGHT, strength * 0.6);
}

/**
 * A soft radial glow filling an ellipse, peaking at `peak` opacity in the middle. The
 * colour may be a CSS variable expression (it is set through style, which resolves vars).
 */
export function softGlow(pen: Pen, c: Pt, rx: number, ry: number, color: string, peak = 0.1, clip?: string): void {
  const id = pen.s.uid("glow");
  const r = (n: number) => Math.round(n * 1000) / 1000;
  pen.s.def(
    `<radialGradient id="${id}">` +
      `<stop offset="0" style="stop-color:${color};stop-opacity:${r(peak)}"/>` +
      `<stop offset=".45" style="stop-color:${color};stop-opacity:${r(peak * 0.55)}"/>` +
      `<stop offset="1" style="stop-color:${color};stop-opacity:0"/>` +
      `</radialGradient>`,
  );
  const el = `<ellipse cx="${r(c[0])}" cy="${r(c[1])}" rx="${r(rx)}" ry="${r(ry)}" style="fill:url(#${id})"/>`;
  if (clip) {
    pen.s.begin({ clip });
    pen.s.raw(el);
    pen.s.end();
  } else pen.s.raw(el);
}
