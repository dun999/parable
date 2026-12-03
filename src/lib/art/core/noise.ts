import { createRand, lerp } from "./math";

export type Noise2 = (x: number, y: number) => number;

/** Seeded 2D gradient (Perlin) noise. Output is roughly in [-1, 1]. */
export function createNoise(seed: number): Noise2 {
  const r = createRand(seed);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const t = p[i] as number;
    p[i] = p[j] as number;
    p[j] = t;
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255] as number;

  const grad = (h: number, x: number, y: number): number => {
    switch (h & 7) {
      case 0: return x + y;
      case 1: return -x + y;
      case 2: return x - y;
      case 3: return -x - y;
      case 4: return x;
      case 5: return -x;
      case 6: return y;
      default: return -y;
    }
  };
  const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

  return (x: number, y: number): number => {
    const fx = Math.floor(x);
    const fy = Math.floor(y);
    const X = fx & 255;
    const Y = fy & 255;
    const xf = x - fx;
    const yf = y - fy;
    const u = fade(xf);
    const v = fade(yf);
    const aa = perm[(perm[X] as number) + Y] as number;
    const ab = perm[(perm[X] as number) + Y + 1] as number;
    const ba = perm[(perm[X + 1] as number) + Y] as number;
    const bb = perm[(perm[X + 1] as number) + Y + 1] as number;
    const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
    const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
    return lerp(x1, x2, v) * 0.75;
  };
}

/** Fractal sum of noise octaves. */
export function fbm(n: Noise2, x: number, y: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let f = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * n(x * f, y * f);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}

/**
 * Cellular noise for crumpled foil and stone. Returns the random value of the nearest
 * feature point and the edge factor (0 at cell borders, 1 at centers).
 */
export function createCells(seed: number, cell: number): (x: number, y: number) => { id: number; edge: number } {
  const hash = (ix: number, iy: number, k: number): number => {
    let h = (ix * 374761393 + iy * 668265263 + k * 2147483647 + seed * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  return (x: number, y: number) => {
    const gx = Math.floor(x / cell);
    const gy = Math.floor(y / cell);
    let d1 = Infinity;
    let d2 = Infinity;
    let id = 0;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const cx = gx + ox;
        const cy = gy + oy;
        const px = (cx + hash(cx, cy, 1)) * cell;
        const py = (cy + hash(cx, cy, 2)) * cell;
        const d = (px - x) * (px - x) + (py - y) * (py - y);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = hash(cx, cy, 3);
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
    const edge = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) / (cell * 0.35));
    return { id, edge };
  };
}
