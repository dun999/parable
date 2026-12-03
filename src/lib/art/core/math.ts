/** Small numeric toolkit shared by the engraving engine. Pure and deterministic. */

export type Pt = [number, number];
export type Box = [x0: number, y0: number, x1: number, y1: number];
export type Rand = () => number;

/** mulberry32 — fast seeded PRNG so every drawing is identical on every build. */
export function createRand(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a string hash → seed. */
export function hashSeed(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

export const lerpPt = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const scale = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
export const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function norm(a: Pt): Pt {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
}
export const perp = (a: Pt): Pt => [-a[1], a[0]];
export const rad = (deg: number): number => (deg * Math.PI) / 180;

/** Quadratic bezier point. */
export function qbez(a: Pt, c: Pt, b: Pt, t: number): Pt {
  const m = 1 - t;
  return [m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]];
}

/** Light direction used by every drawing: upper-left key light, toward the viewer. */
export const LIGHT: [number, number, number] = (() => {
  const v: [number, number, number] = [-0.52, -0.62, 0.58];
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
})();

/** Lambert shading for a surface normal (x right, y down, z toward viewer). */
export function lambert(nx: number, ny: number, nz: number, ambient = 0.12): number {
  const l = Math.hypot(nx, ny, nz) || 1;
  const d = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / l;
  return clamp(ambient + (1 - ambient) * Math.max(0, d));
}

/** Tone across a cylinder: u ∈ [0,1] maps to the visible half (-90° … 90°). */
export function cylinderTone(u: number, tilt = 0, ambient = 0.1): number {
  const a = (u - 0.5) * Math.PI;
  return lambert(Math.sin(a), tilt, Math.cos(a), ambient);
}
