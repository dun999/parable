/** Helpers shared by costume parts: profiles, tubes, drapery and foil shading. */
import { type Field, polyD } from "@/lib/art/core/engrave";
import { type Pt, add, clamp, lambert, lerp, lerpPt, scale, smoothstep } from "@/lib/art/core/math";
import type { Pen } from "@/lib/art/core/pen";

export const bilerp = (tl: Pt, tr: Pt, br: Pt, bl: Pt, u: number, v: number): Pt =>
  lerpPt(lerpPt(tl, tr, u), lerpPt(bl, br, u), v);

/** Ambient occlusion toward the edges of a face, in face uv. */
export const ao = (u: number, v: number, k = 0.1): number =>
  0.5 + 0.5 * smoothstep(0, k, Math.min(u, 1 - u, v, 1 - v));

/** Outline of a tube from a to b with rounded caps. */
export function tubeOutline(a: Pt, b: Pt, r0: number, r1: number, bow = 0.28): string {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const n: Pt = [-dy / l, dx / l];
  const d: Pt = [dx / l, dy / l];
  const pts: Pt[] = [];
  const N = 10;
  for (let i = 0; i <= N; i++) {
    const t = Math.PI * (i / N);
    pts.push(add(add(a, scale(n, Math.cos(t) * r0)), scale(d, -Math.sin(t) * r0 * bow)));
  }
  for (let i = 0; i <= N; i++) {
    const t = Math.PI * (i / N);
    pts.push(add(add(b, scale(n, -Math.cos(t) * r1)), scale(d, Math.sin(t) * r1 * bow)));
  }
  return polyD(pts);
}

export type Contour = (t: number) => number;

/** Closed outline from left/right contour functions between two y values. */
export function profilePts(top: number, bottom: number, left: Contour, right: Contour, n = 32, topCurve?: (x: number) => number, bottomCurve?: (x: number, i: number) => number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([left(t), lerp(top, bottom, t)]);
  }
  if (bottomCurve) {
    const xl = left(1), xr = right(1);
    const m = 24;
    for (let i = 1; i < m; i++) {
      const x = lerp(xl, xr, i / m);
      pts.push([x, bottomCurve(x, i)]);
    }
  }
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    pts.push([right(t), lerp(top, bottom, t)]);
  }
  if (topCurve) {
    const xl = left(0), xr = right(0);
    const m = 16;
    for (let i = m - 1; i > 0; i--) {
      const x = lerp(xl, xr, i / m);
      pts.push([x, topCurve(x)]);
    }
  }
  return pts;
}

/** Lines running down a profile (u = top→bottom, v = left→right). */
export function profileDown(top: number, bottom: number, left: Contour, right: Contour): Field {
  return {
    map: (u, v) => [lerp(left(u), right(u), v), lerp(top, bottom, u)],
    lenU: bottom - top,
    lenV: Math.max(right(0) - left(0), right(1) - left(1), right(0.5) - left(0.5)),
  };
}

/** Lines running across a profile (u = left→right, v = top→bottom), bowed like a cross-contour. */
export function profileAcross(top: number, bottom: number, left: Contour, right: Contour, bow = 6): Field {
  return {
    map: (u, v) => [lerp(left(v), right(v), u), lerp(top, bottom, v) + Math.sin(u * Math.PI) * bow],
    lenU: Math.max(right(0) - left(0), right(1) - left(1), right(0.5) - left(0.5)),
    lenV: bottom - top,
  };
}

/**
 * Cloth fold shading across a garment. v = 0…1 across, u = 0…1 down. Folds open toward
 * the hem. Returns tone 0…1 lit from the upper left.
 */
export function folds(pen: Pen, count: number, strength = 0.55, seed = 0): (u: number, v: number) => number {
  const ph = Array.from({ length: 4 }, (_, i) => pen.noise(seed + i * 3.1, 0.5) * 6);
  return (u, v) => {
    const f = count * (0.8 + u * 0.4);
    const h =
      Math.cos(v * f * Math.PI + ph[0]! + u * 1.2) * 0.6 +
      Math.cos(v * f * 1.9 * Math.PI + ph[1]! - u * 2) * 0.25 +
      Math.cos(v * f * 3.3 * Math.PI + ph[2]!) * 0.1;
    const slope = -Math.sin(v * f * Math.PI + ph[0]! + u * 1.2) * 0.6 - Math.sin(v * f * 1.9 * Math.PI + ph[1]! - u * 2) * 0.45;
    const across = lambert(Math.sin((v - 0.5) * 2.6) + slope * strength, -0.25, Math.cos((v - 0.5) * 2.6), 0.08);
    return clamp(across * (0.75 + h * 0.25 * strength));
  };
}

/** Ellipsoid shading for a bulging surface centered at c with radii rx, ry. */
export function bulge(c: Pt, rx: number, ry: number, ambient = 0.1): (x: number, y: number) => number {
  return (x, y) => {
    const nx = (x - c[0]) / rx;
    const ny = (y - c[1]) / ry;
    const r2 = nx * nx + ny * ny;
    const nz = Math.sqrt(Math.max(0.05, 1 - Math.min(1, r2)));
    return lambert(nx, ny, nz, ambient);
  };
}

/** Polished-metal remap: compress mids, add a sharp specular band and dark reflections. */
export function metal(t: number, band = 0.78): number {
  const spec = smoothstep(band - 0.06, band, t) * (1 - smoothstep(band + 0.03, band + 0.12, t));
  const env = 0.1 + 0.78 * Math.pow(t, 1.35);
  return clamp(Math.max(env, spec * 1.05));
}

export interface SpineShape {
  pts: Pt[];
  left: (t: number) => Pt;
  right: (t: number) => Pt;
  /** Lines across the shape (u = left→right), stacked along the spine (v). */
  across: Field;
  /** Lines along the spine (u = start→end), stacked left→right (v). */
  along: Field;
}

/** A shape swept along a spine curve with a width profile (cones, sleeves, handles, strips). */
export function spineShape(spine: (t: number) => Pt, width: (t: number) => number, n = 36): SpineShape {
  const normal = (t: number): Pt => {
    const a = spine(Math.max(0, t - 0.01));
    const b = spine(Math.min(1, t + 0.01));
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  };
  const left = (t: number): Pt => {
    const p = spine(t), nn = normal(t), w = width(t) / 2;
    return [p[0] + nn[0] * w, p[1] + nn[1] * w];
  };
  const right = (t: number): Pt => {
    const p = spine(t), nn = normal(t), w = width(t) / 2;
    return [p[0] - nn[0] * w, p[1] - nn[1] * w];
  };
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) pts.push(left(i / n));
  for (let i = n; i >= 0; i--) pts.push(right(i / n));
  let length = 0;
  for (let i = 1; i <= n; i++) {
    const a = spine((i - 1) / n), b = spine(i / n);
    length += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  let maxW = 0;
  for (let i = 0; i <= 10; i++) maxW = Math.max(maxW, width(i / 10));
  return {
    pts,
    left,
    right,
    across: { map: (u, v) => lerpPt(left(v), right(v), u), lenU: maxW, lenV: length },
    along: { map: (u, v) => lerpPt(left(u), right(u), v), lenU: length, lenV: maxW },
  };
}

/** Two small ember eyes glowing inside an empty costume. */
export function emptyEyes(pen: Pen, a: Pt, b: Pt, r = 2.4): void {
  for (const p of [a, b]) {
    pen.fill(`M${p[0] - r * 3} ${p[1]}a${r * 3} ${r * 1.8} 0 1 0 ${r * 6} 0a${r * 3} ${r * 1.8} 0 1 0 ${-r * 6} 0z`, "#ff7a2a", 0.16);
    pen.fill(`M${p[0] - r} ${p[1]}a${r} ${r * 0.72} 0 1 0 ${r * 2} 0a${r} ${r * 0.72} 0 1 0 ${-r * 2} 0z`, "#ffd9a0", 0.95);
  }
}

