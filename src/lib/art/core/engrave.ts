/**
 * Engraving primitives. Tone is expressed as line width: every hatch line is a filled
 * ribbon whose width follows a tone function, which is how scratchboard and copper
 * engravings build light. Lines taper where light fades and break where it is gone.
 */
import {
  type Box,
  type Pt,
  type Rand,
  add,
  clamp,
  dist,
  lerp,
  lerpPt,
  norm,
  perp,
  qbez,
  rad,
  scale,
  sub,
} from "./math";
import type { Noise2 } from "./noise";
import { PathWriter } from "./svg";

// ─── Fields: parametric families of lines ────────────────────────────────────

/** u runs along each line (0→1), v steps across lines (0→1). */
export interface Field {
  map: (u: number, v: number) => Pt;
  lenU: number;
  lenV: number;
}

/** Straight parallel lines at `angle` degrees covering a box. */
export function linear(b: Box, angle: number): Field {
  const a = rad(angle);
  const d: Pt = [Math.cos(a), Math.sin(a)];
  const n: Pt = [-d[1], d[0]];
  const corners: Pt[] = [
    [b[0], b[1]],
    [b[2], b[1]],
    [b[2], b[3]],
    [b[0], b[3]],
  ];
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const c of corners) {
    const pu = c[0] * d[0] + c[1] * d[1];
    const pv = c[0] * n[0] + c[1] * n[1];
    u0 = Math.min(u0, pu);
    u1 = Math.max(u1, pu);
    v0 = Math.min(v0, pv);
    v1 = Math.max(v1, pv);
  }
  return {
    map: (u, v) => {
      const U = lerp(u0, u1, u);
      const V = lerp(v0, v1, v);
      return [d[0] * U + n[0] * V, d[1] * U + n[1] * V];
    },
    lenU: u1 - u0,
    lenV: v1 - v0,
  };
}

/** Lines across a quad. Corners in order: top-left, top-right, bottom-right, bottom-left. Lines run left→right. */
export function quad(tl: Pt, tr: Pt, br: Pt, bl: Pt): Field {
  return {
    map: (u, v) => lerpPt(lerpPt(tl, tr, u), lerpPt(bl, br, u), v),
    lenU: Math.max(dist(tl, tr), dist(bl, br)),
    lenV: Math.max(dist(tl, bl), dist(tr, br)),
  };
}

/** Same quad, lines running top→bottom. */
export function quadV(tl: Pt, tr: Pt, br: Pt, bl: Pt): Field {
  return {
    map: (u, v) => lerpPt(lerpPt(tl, bl, u), lerpPt(tr, br, u), v),
    lenU: Math.max(dist(tl, bl), dist(tr, br)),
    lenV: Math.max(dist(tl, tr), dist(bl, br)),
  };
}

/** Lines that follow two guide curves, stacked from curve A (v=0) to curve B (v=1). */
export function between(a: (u: number) => Pt, b: (u: number) => Pt, lenU: number, lenV: number): Field {
  return { map: (u, v) => lerpPt(a(u), b(u), v), lenU, lenV };
}

/** Lines running from curve A to curve B (u), stacked along the curves (v). Good for drapery. */
export function spanning(a: (t: number) => Pt, b: (t: number) => Pt, lenU: number, lenV: number): Field {
  return { map: (u, v) => lerpPt(a(v), b(v), u), lenU, lenV };
}

/** Concentric arcs (u = angle, v = radius). Angles in degrees, 0 = right, clockwise in screen space. */
export function rings(c: Pt, rx0: number, rx1: number, ry0: number, ry1: number, a0 = 0, a1 = 360): Field {
  const A0 = rad(a0);
  const A1 = rad(a1);
  return {
    map: (u, v) => {
      const a = lerp(A0, A1, u);
      return [c[0] + Math.cos(a) * lerp(rx0, rx1, v), c[1] + Math.sin(a) * lerp(ry0, ry1, v)];
    },
    lenU: Math.abs(A1 - A0) * Math.max(rx1, ry1),
    lenV: Math.max(Math.abs(rx1 - rx0), Math.abs(ry1 - ry0)),
  };
}

/** Radial spokes (u = radius, v = angle). */
export function spokes(c: Pt, r0: number, r1: number, a0 = 0, a1 = 360, squash = 1): Field {
  const A0 = rad(a0);
  const A1 = rad(a1);
  return {
    map: (u, v) => {
      const a = lerp(A0, A1, v);
      const r = lerp(r0, r1, u);
      return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * squash];
    },
    lenU: r1 - r0,
    lenV: Math.abs(A1 - A0) * r1,
  };
}

/**
 * Cross-contour lines around a tube from a to b. Each line is a shallow arc across the
 * tube (u across, 0 = left silhouette), stacked along the axis (v). `bow` is how much
 * the cross-section ellipse shows (0 = flat, 0.35 = seen from above).
 */
export function tube(a: Pt, b: Pt, r0: number, r1: number, bow = 0.25): Field {
  const axis = norm(sub(b, a));
  const n = perp(axis);
  return {
    map: (u, v) => {
      const c = lerpPt(a, b, v);
      const r = lerp(r0, r1, v);
      const t = (u - 0.5) * Math.PI;
      return add(add(c, scale(n, -Math.sin(t) * r)), scale(axis, Math.cos(t) * r * bow));
    },
    lenU: Math.PI * Math.max(r0, r1) * 0.8,
    lenV: dist(a, b),
  };
}

/** Lines along a tube's axis (u along axis, v across). */
export function tubeLong(a: Pt, b: Pt, r0: number, r1: number): Field {
  const axis = norm(sub(b, a));
  const n = perp(axis);
  return {
    map: (u, v) => {
      const c = lerpPt(a, b, u);
      const r = lerp(r0, r1, u);
      const t = (v - 0.5) * Math.PI;
      return add(c, scale(n, -Math.sin(t) * r));
    },
    lenU: dist(a, b),
    lenV: Math.PI * Math.max(r0, r1) * 0.75,
  };
}

/** Warp any field with a displacement function (folds, wobble, bulges). */
export function warp(f: Field, fn: (p: Pt, u: number, v: number) => Pt): Field {
  return { ...f, map: (u, v) => fn(f.map(u, v), u, v) };
}

// ─── Ribbons ─────────────────────────────────────────────────────────────────

/** A filled variable-width line. Points and widths must have equal length ≥ 2. */
export function ribbonInto(w: PathWriter, pts: Pt[], ws: number[]): void {
  const n = pts.length;
  if (n < 2) return;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)] as Pt;
    const p1 = pts[Math.min(n - 1, i + 1)] as Pt;
    const t = norm(sub(p1, p0));
    const nn: Pt = [-t[1], t[0]];
    const h = (ws[i] as number) / 2;
    const p = pts[i] as Pt;
    left.push([p[0] + nn[0] * h, p[1] + nn[1] * h]);
    right.push([p[0] - nn[0] * h, p[1] - nn[1] * h]);
  }
  w.move(left[0] as Pt);
  for (let i = 1; i < n; i++) w.line(left[i] as Pt);
  for (let i = n - 1; i >= 0; i--) w.line(right[i] as Pt);
  w.close();
}

export function ribbon(pts: Pt[], ws: number[]): string {
  const w = new PathWriter();
  ribbonInto(w, pts, ws);
  return w.toString();
}

// ─── Hatching ────────────────────────────────────────────────────────────────

export type Tone = (x: number, y: number, u: number, v: number) => number;

export interface HatchOpts {
  field: Field;
  spacing: number;
  tone: Tone;
  rand: Rand;
  noise: Noise2;
  /** Max ribbon width. Defaults to 62% of spacing. */
  width?: number;
  /** Below this width a line breaks. */
  min?: number;
  /** Sample step along lines, px. */
  step?: number;
  /** Hand wobble amplitude, px. */
  wobble?: number;
  /** Random variation of line spacing (0–1). */
  jitter?: number;
  /** Tone curve exponent; >1 darkens midtones. */
  gamma?: number;
  /** Random breaks per line, like a burin lifting (0–1). */
  breaks?: number;
}

export function hatch(o: HatchOpts): string {
  const f = o.field;
  if (f.lenU <= 0 || f.lenV <= 0) return "";
  const nLines = Math.max(1, Math.round(f.lenV / o.spacing));
  const step = o.step ?? 3.5;
  const nS = Math.max(2, Math.ceil(f.lenU / step));
  const W = o.width ?? o.spacing * 0.62;
  const minW = o.min ?? 0.2;
  const wob = o.wobble ?? 0.5;
  const jit = o.jitter ?? 0.18;
  const gamma = o.gamma ?? 1;
  const brk = o.breaks ?? 0;
  const seed = o.rand() * 97;
  const out = new PathWriter();

  const pts: Pt[] = new Array(nS + 1);
  const ws: number[] = new Array(nS + 1);

  for (let k = 0; k < nLines; k++) {
    const v = clamp((k + 0.5 + (o.rand() - 0.5) * jit) / nLines);
    const lineGain = 0.86 + o.rand() * 0.28;
    // optional random lift of the burin
    const gapAt = brk > 0 && o.rand() < brk ? o.rand() : -1;
    const gapLen = 0.03 + o.rand() * 0.06;
    for (let i = 0; i <= nS; i++) {
      const u = i / nS;
      const p = f.map(u, v);
      pts[i] = p;
      let t = clamp(o.tone(p[0], p[1], u, v));
      if (gamma !== 1) t = Math.pow(t, gamma);
      let wv = W * t * lineGain;
      if (gapAt >= 0 && u > gapAt && u < gapAt + gapLen) wv = 0;
      ws[i] = wv;
    }
    // wobble along the line normal
    if (wob > 0) {
      for (let i = 0; i <= nS; i++) {
        const p0 = pts[Math.max(0, i - 1)] as Pt;
        const p1 = pts[Math.min(nS, i + 1)] as Pt;
        const t = norm(sub(p1, p0));
        const off = o.noise(i * 0.09 + seed, k * 0.37 + seed) * wob;
        const p = pts[i] as Pt;
        pts[i] = [p[0] - t[1] * off, p[1] + t[0] * off];
      }
    }
    emitRuns(out, pts, ws, nS + 1, minW);
  }
  return out.toString();
}

/** Split a sampled line into visible runs, taper the ends and drop redundant points. */
function emitRuns(out: PathWriter, pts: Pt[], ws: number[], n: number, minW: number): void {
  let i = 0;
  while (i < n) {
    while (i < n && (ws[i] as number) < minW) i++;
    const s = i;
    while (i < n && (ws[i] as number) >= minW) i++;
    const e = i - 1;
    if (e - s < 1) continue;
    const runP: Pt[] = [];
    const runW: number[] = [];
    let last = -1;
    for (let j = s; j <= e; j++) {
      const keep =
        j === s ||
        j === e ||
        j - last >= 4 ||
        Math.abs((ws[j] as number) - (ws[last] as number)) > 0.22 ||
        bend(pts, last, j, Math.min(e, j + 1)) > 0.06;
      if (!keep) continue;
      let wv = ws[j] as number;
      const fromStart = j - s;
      const fromEnd = e - j;
      if (fromStart === 0 || fromEnd === 0) wv *= 0.25;
      else if (fromStart === 1 || fromEnd === 1) wv *= 0.65;
      runP.push(pts[j] as Pt);
      runW.push(wv);
      last = j;
    }
    if (runP.length >= 2) ribbonInto(out, runP, runW);
  }
}

function bend(pts: Pt[], a: number, b: number, c: number): number {
  if (a < 0 || c === b) return 0;
  const d1 = norm(sub(pts[b] as Pt, pts[a] as Pt));
  const d2 = norm(sub(pts[c] as Pt, pts[b] as Pt));
  return 1 - (d1[0] * d2[0] + d1[1] * d2[1]);
}

// ─── Stipple and strands ─────────────────────────────────────────────────────

/** Dots where `tone` is high. Returns path data meant for round-capped strokes. */
export function stipple(box: Box, count: number, tone: (x: number, y: number) => number, rand: Rand): string {
  const w = new PathWriter();
  for (let i = 0; i < count; i++) {
    const p: Pt = [lerp(box[0], box[2], rand()), lerp(box[1], box[3], rand())];
    if (rand() < tone(p[0], p[1])) w.dot(p);
  }
  return w.toString();
}

/** A tapered curved stroke (hair, straw, grass, cracks). */
export function strand(
  out: PathWriter,
  from: Pt,
  ctrl: Pt,
  to: Pt,
  width: number,
  opts: { taperStart?: number; samples?: number } = {},
): void {
  const n = opts.samples ?? 7;
  const ts = opts.taperStart ?? 0.35;
  const pts: Pt[] = [];
  const ws: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(qbez(from, ctrl, to, t));
    const head = t < 0.15 ? lerp(ts, 1, t / 0.15) : 1;
    ws.push(width * head * Math.pow(1 - t, 0.8) + 0.05);
  }
  ribbonInto(out, pts, ws);
}

/** A stroked polyline (constant width). */
export function polyline(pts: Pt[]): string {
  const w = new PathWriter();
  if (!pts.length) return "";
  w.move(pts[0] as Pt);
  for (let i = 1; i < pts.length; i++) w.line(pts[i] as Pt);
  return w.toString();
}

// ─── Shape outlines ──────────────────────────────────────────────────────────

export function polyD(pts: Pt[], closed = true): string {
  const w = new PathWriter();
  if (!pts.length) return "";
  w.move(pts[0] as Pt);
  for (let i = 1; i < pts.length; i++) w.line(pts[i] as Pt);
  if (closed) w.close();
  return w.toString();
}

/** Catmull-Rom spline through points, emitted as cubic beziers (absolute coordinates). */
export function smoothD(pts: Pt[], closed = true, tension = 0.5): string {
  const n = pts.length;
  if (n < 3) return polyD(pts, closed);
  const P = (i: number): Pt => (closed ? (pts[(i + n) % n] as Pt) : (pts[Math.max(0, Math.min(n - 1, i))] as Pt));
  const k = tension / 3;
  const r = (v: number) => Math.round(v * 10) / 10;
  let d = `M${r(P(0)[0])} ${r(P(0)[1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
    d += `C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(p2[0])} ${r(p2[1])}`;
  }
  return closed ? d + "z" : d;
}

export function ellipsePts(c: Pt, rx: number, ry: number, n = 48, a0 = 0): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2;
    out.push([c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry]);
  }
  return out;
}

export function ellipseD(c: Pt, rx: number, ry: number): string {
  const r = (v: number) => Math.round(v * 10) / 10;
  return `M${r(c[0] - rx)} ${r(c[1])}a${r(rx)} ${r(ry)} 0 1 0 ${r(rx * 2)} 0a${r(rx)} ${r(ry)} 0 1 0 ${r(-rx * 2)} 0z`;
}

/** Subdivide a polygon and jitter it so cut edges look hand-made. */
export function roughen(pts: Pt[], amp: number, rand: Rand, seg = 9, closed = true): Pt[] {
  const out: Pt[] = [];
  const n = pts.length;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = pts[i] as Pt;
    const b = pts[(i + 1) % n] as Pt;
    const steps = Math.max(1, Math.round(dist(a, b) / seg));
    const nn = perp(norm(sub(b, a)));
    for (let s = 0; s < steps; s++) {
      const p = lerpPt(a, b, s / steps);
      const j = s === 0 ? 0 : (rand() - 0.5) * 2 * amp;
      out.push([p[0] + nn[0] * j, p[1] + nn[1] * j]);
    }
  }
  if (!closed) out.push(pts[n - 1] as Pt);
  return out;
}

/** Sample a cubic or quadratic curve into points. */
export function sampleQ(a: Pt, c: Pt, b: Pt, n = 12): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) out.push(qbez(a, c, b, i / n));
  return out;
}
