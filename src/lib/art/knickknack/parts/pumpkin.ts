/** Newsprint Pumpkin: papier-mâché over a balloon, painted, carved; a twisted card-tube stem. */
import { type Field, ellipseD, polyD, polyline, roughen, smoothD } from "@/lib/art/core/engrave";
import { NIGHT } from "@/lib/art/core/ink";
import { type Pt, add, clamp, lambert, lerp, lerpPt, qbez, smoothstep } from "@/lib/art/core/math";
import { newsprintLayer } from "@/lib/art/core/materials";
import type { PartCtx } from "@/lib/art/figure/anchors";
import { spineShape } from "@/lib/art/parts/shared";
import { GLOW, KA } from "@/lib/art/knickknack/anchors";
import { contactShadow, glowOpening, mix } from "@/lib/art/knickknack/shared";

// ─── The pumpkin surface ─────────────────────────────────────────────────────

const SIN_T = 0.226;
const COS_T = Math.sqrt(1 - SIN_T * SIN_T);
const R_MAX = 103;
const DIMPLE = 8;
const LOBES = 10;
const GROOVE = 0.085;
/** Half height, chosen so the dimple sits at topC and the base on the plinth. */
const HH = ((KA.floorY - KA.topC[1]) / COS_T + DIMPLE) / 2;
const CY = KA.topC[1] + (HH - DIMPLE) * COS_T;
const CX = KA.topC[0];

type V3 = [number, number, number];

/** Surface point: α from the top pole (0) to the bottom (π), θ round the axis (0 faces us). */
function surf(a: number, th: number): V3 {
  const s = Math.sin(a), co = Math.cos(a);
  let r = R_MAX * Math.pow(Math.max(0, s), 0.72);
  let z = HH * Math.sign(co) * Math.pow(Math.abs(co), 0.82);
  z -= DIMPLE * Math.exp(-((a / 0.3) ** 2));
  const k = (th * LOBES) / (Math.PI * 2);
  const f = Math.abs(k - Math.round(k)) * 2; // 0 at a lobe centre, 1 in a groove
  r *= 1 - GROOVE * Math.pow(f, 1.7) * smoothstep(0.08, 0.5, a);
  return [r * Math.sin(th), r * Math.cos(th), z];
}

const project = (p: V3): Pt => [CX + p[0], CY + p[1] * SIN_T - p[2] * COS_T];
const at = (a: number, th: number): Pt => project(surf(a, th));

/** Outward normal in view space (x right, y down, z toward the viewer). */
function normal(a: number, th: number): V3 {
  const e = 1e-3;
  const p0 = surf(a, th);
  const pa = surf(a + e, th), pt = surf(a, th + e);
  const da: V3 = [pa[0] - p0[0], pa[1] - p0[1], pa[2] - p0[2]];
  const dt: V3 = [pt[0] - p0[0], pt[1] - p0[1], pt[2] - p0[2]];
  let n: V3 = [da[1] * dt[2] - da[2] * dt[1], da[2] * dt[0] - da[0] * dt[2], da[0] * dt[1] - da[1] * dt[0]];
  if (n[0] * p0[0] + n[1] * p0[1] + n[2] * (p0[2] + (a < 0.5 ? -40 : 0)) < 0) n = [-n[0], -n[1], -n[2]];
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  n = [n[0] / l, n[1] / l, n[2] / l];
  return [n[0], n[1] * SIN_T - n[2] * COS_T, n[1] * COS_T + n[2] * SIN_T];
}

const A0 = 0.03, A1 = Math.PI - 0.05;

/** Field over one lobe: lines run down the lobe (u = α), stacked across it (v = θ). */
function lobeField(th0: number, th1: number): Field {
  const map = (u: number, v: number): Pt => at(lerp(A0, A1, u), lerp(th0, th1, v));
  let lenV = 0, lenU = 0;
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    lenV = Math.max(lenV, Math.hypot(map(u, 1)[0] - map(u, 0)[0], map(u, 1)[1] - map(u, 0)[1]));
  }
  for (let i = 1; i <= 24; i++) {
    const p = map(i / 24, 0.5), q = map((i - 1) / 24, 0.5);
    lenU += Math.hypot(p[0] - q[0], p[1] - q[1]);
  }
  return { map, lenU, lenV: Math.max(lenV, 1) };
}

/** Silhouette of the pumpkin: polar maximum of the projected surface round its centre. */
function silhouette(): Pt[] {
  const c: Pt = [CX, CY + 4];
  const bins = 240;
  const best = new Array<number>(bins).fill(0);
  for (let i = 0; i <= 120; i++) {
    const a = lerp(0, Math.PI, i / 120);
    for (let j = 0; j < 240; j++) {
      const p = at(a, (j / 240) * Math.PI * 2);
      const dx = p[0] - c[0], dy = p[1] - c[1];
      const b = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * bins) % bins;
      best[b] = Math.max(best[b]!, Math.hypot(dx, dy));
    }
  }
  return best.map((r, b) => {
    const ang = (b / bins) * Math.PI * 2 - Math.PI;
    return [c[0] + Math.cos(ang) * (r + 0.6), c[1] + Math.sin(ang) * (r + 0.6)] as Pt;
  });
}

// ─── Body ────────────────────────────────────────────────────────────────────

export function pumpkinBody(c: PartCtx): void {
  const { pen, main } = c;
  contactShadow(pen, [CX + 8, KA.floorY + 2], 80, 15, 0.85);
  const outline = smoothD(silhouette(), true, 0.4);
  const step = (Math.PI * 2) / LOBES;
  const tone = (u: number, v: number, th0: number, th1: number): number => {
    const a = lerp(A0, A1, u), th = lerp(th0, th1, v);
    const n = normal(a, th);
    if (n[2] < 0.03) return 0;
    return lambert(n[0], n[1], n[2], 0.06) * smoothstep(0.03, 0.2, n[2]);
  };
  const lobes: [number, number][] = [];
  for (let k = 0; k < LOBES; k++) lobes.push([(k - 0.5) * step, (k + 0.5) * step]);
  const clip = pen.engrave(outline, main, lobes.map(([t0, t1]) => ({
    field: lobeField(t0, t1),
    tone: (x: number, y: number, u: number, v: number) => clamp(tone(u, v, t0, t1) * 1.02 + pen.noise(x * 0.05, y * 0.05) * 0.06),
    width: 2.5, gamma: 1.2, wobble: 0.55, step: 3,
  })), { outline: 1, outlineColor: main.line, outlineOpacity: 0.5 });

  pen.inClip(clip, () => {
    newsprintPatches(c);
    // grooves between the lobes
    const g: string[] = [];
    for (let k = 0; k < LOBES; k++) {
      const th = (k + 0.5) * step;
      let run: Pt[] = [];
      for (let i = 0; i <= 60; i++) {
        const a = lerp(0.05, Math.PI - 0.08, i / 60);
        const vis = normal(a, th)[2] > 0.08;
        if (vis) run.push(at(a, th));
        if ((!vis || i === 60) && run.length > 1) { g.push(polyline(run)); run = []; }
        if (!vis) run = [];
      }
    }
    pen.line(g.join(""), NIGHT, 1.7, 0.75);
    // the far side of each groove catches a little light
    const h: string[] = [];
    for (let k = 0; k < LOBES; k++) {
      const th = (k + 0.5) * step + 0.035;
      const run: Pt[] = [];
      for (let i = 0; i <= 40; i++) {
        const a = lerp(0.35, 2.4, i / 40);
        const n = normal(a, th);
        if (n[2] > 0.15 && n[0] < 0.2) run.push(at(a, th));
      }
      if (run.length > 1) h.push(polyline(run));
    }
    pen.line(h.join(""), main.hi, 0.7, 0.5);
    // shadow under the belly where it turns away from the light
    pen.s.path(pen.hatchD({ field: lobeField(-Math.PI * 0.5, Math.PI * 0.5), tone: (_x, _y, u, v) => smoothstep(0.62, 0.95, u) * (0.6 + v * 0.4), width: 2.4, spacing: 3 }), { fill: NIGHT, opacity: 0.55 });
  });
  // candle rim along the right flank
  for (const [t0, t1] of lobes.filter(([t0]) => t0 > 0.2 && t0 < 1.7)) {
    pen.rim(clip, lobeField(t0, t1), (_x, _y, u, v) => {
      const n = normal(lerp(A0, A1, u), lerp(t0, t1, v));
      return n[2] > 0 ? smoothstep(0.62, 0.92, n[0]) * smoothstep(0.08, 0.3, u) : 0;
    }, 0.85);
  }

  carvedFace(c);

  // the stem hole in the dimple
  pen.fill(ellipseD(KA.topC, 10, 2.6), NIGHT, 0.9);
}

/** Torn newspaper strips showing through where the paint is thin. */
function newsprintPatches(c: PartCtx): void {
  const { pen, main, trim } = c;
  const patches: [number, number, number, number, number][] = [
    // α, θ, angle, length (rad of arc), width (rad)
    [0.95, -0.95, 0.5, 0.55, 0.2],
    [1.55, -1.1, -0.3, 0.6, 0.22],
    [0.62, -0.25, -0.15, 0.5, 0.16],
    [2.2, -0.55, 0.25, 0.6, 0.2],
    [1.05, 0.62, 0.4, 0.4, 0.17],
    [2.05, 0.7, -0.5, 0.45, 0.18],
    [0.7, -1.55, 0.1, 0.45, 0.2],
  ];
  patches.forEach(([a, th, ang, len, wid], i) => {
    const P = (s: number, t: number): Pt => {
      const ds = (s - 0.5) * len, dt = (t - 0.5) * wid;
      return at(a + Math.sin(ang) * ds + Math.cos(ang) * dt, th + (Math.cos(ang) * ds - Math.sin(ang) * dt) * 1.1);
    };
    const ring: Pt[] = [];
    for (let k = 0; k <= 8; k++) ring.push(P(k / 8, 0));
    for (let k = 0; k <= 4; k++) ring.push(P(1, k / 4));
    for (let k = 8; k >= 0; k--) ring.push(P(k / 8, 1));
    for (let k = 4; k >= 0; k--) ring.push(P(0, k / 4));
    const torn = roughen(ring, 1.6, pen.rand, 4);
    const field: Field = { map: (u, v) => P(u, v), lenU: Math.hypot(P(1, 0.5)[0] - P(0, 0.5)[0], P(1, 0.5)[1] - P(0, 0.5)[1]), lenV: Math.max(4, Math.hypot(P(0.5, 1)[0] - P(0.5, 0)[0], P(0.5, 1)[1] - P(0.5, 0)[1])) };
    const lit = (_x: number, _y: number, u: number, v: number): number => {
      const ds = (u - 0.5) * len, dt = (v - 0.5) * wid;
      const n = normal(a + Math.sin(ang) * ds + Math.cos(ang) * dt, th + (Math.cos(ang) * ds - Math.sin(ang) * dt) * 1.1);
      return n[2] > 0 ? lambert(n[0], n[1], n[2], 0.08) : 0;
    };
    pen.engrave(polyD(torn), trim, [
      newsprintLayer(pen, field, { cols: 2 + (i % 2), color: NIGHT, spacing: 2.2, light: () => 1 }),
      { field, tone: (x, y, u, v) => clamp(0.75 - lit(x, y, u, v)) * 1.3, spacing: 2.6, width: 2.2, color: NIGHT, opacity: 0.6 },
    ], { fill: trim.line, outline: 0.6, outlineColor: trim.hi, outlineOpacity: 0.6 });
    // a thin coat of paint over the paper
    pen.fill(polyD(torn), main.color, 0.2);
  });
}

/** Triangle eyes, a nose and a toothy grin, cut through so the light shows. */
function carvedFace(c: PartCtx): void {
  const { pen, main } = c;
  const shape = (pts: [number, number][]): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]!, q = pts[(i + 1) % pts.length]!;
      for (let k = 0; k < 4; k++) out.push(at(lerp(p[1], q[1], k / 4), lerp(p[0], q[0], k / 4)));
    }
    return out;
  };
  // [θ, α]
  const eyeL: [number, number][] = [[-0.62, 1.2], [-0.16, 1.17], [-0.3, 0.8]];
  const eyeR: [number, number][] = [[0.16, 1.17], [0.62, 1.2], [0.3, 0.8]];
  const nose: [number, number][] = [[-0.1, 1.48], [0.1, 1.48], [0, 1.32]];
  const grin: [number, number][] = [
    [-0.78, 1.56], [-0.55, 1.68], [-0.42, 1.7], [-0.42, 1.8], [-0.28, 1.8], [-0.28, 1.72], [0.12, 1.73], [0.12, 1.82], [0.26, 1.82], [0.26, 1.72], [0.5, 1.68], [0.78, 1.56],
    [0.62, 1.84], [0.4, 1.95], [0.08, 2.0], [0.08, 1.9], [-0.06, 1.9], [-0.06, 2.0], [-0.4, 1.96], [-0.62, 1.86],
  ];
  for (const f of [eyeL, eyeR, nose, grin]) {
    const pts = shape(f);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const box: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const d = polyD(pts);
    const clip = glowOpening(pen, d, box, { bloom: 0.9, rim: 1.4 });
    pen.inClip(clip, () => {
      // the cut edge of the paper shell along the bottom, lit from inside
      pen.s.path(`${d}${polyD(pts.map((p) => add(p, [0.8, -2.8])))}`, { fill: mix(main.mid, 60, GLOW), rule: "evenodd" });
    });
    pen.line(d, main.hi, 0.6, 0.45);
  }
}

// ─── Stem ────────────────────────────────────────────────────────────────────

export function pumpkinStem(c: PartCtx): void {
  const { pen, main, trim } = c;
  const base = KA.topC;
  // glue collar shadow where the stem goes into the top
  pen.fill(ellipseD(add(base, [1, 2]), 16, 4.2), NIGHT, 0.55);
  // paper leaf lying back over the top, to the left
  const leafSpine = (t: number): Pt => qbez(add(base, [-6, -2]), [base[0] - 40, base[1] - 30], [base[0] - 78, base[1] - 16], t);
  const leaf = spineShape(leafSpine, (t) => 30 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.8) * (1 + 0.12 * Math.sin(t * 24)), 30);
  const lc = pen.engrave(smoothD(leaf.pts, true, 0.3), trim, [
    { field: leaf.across, tone: (_x, _y, u, v) => clamp((u < 0.5 ? 0.85 - u * 0.4 : 0.45 - (u - 0.5) * 0.6) * (0.8 + v * 0.2)), width: 1.8, spacing: 2.6, wobble: 0.5 },
  ], { outline: 0.9 });
  pen.inClip(lc, () => {
    // the fold down the middle and veins
    const mid: Pt[] = Array.from({ length: 16 }, (_, i) => leafSpine(i / 15));
    pen.line(polyline(mid), NIGHT, 1.4, 0.7);
    pen.line(polyline(mid.map((p) => add(p, [0, -1]))), trim.hi, 0.6, 0.7);
    for (let k = 1; k < 7; k++) {
      const t = k / 7;
      const p = leafSpine(t);
      pen.line(polyline([p, lerpPt(p, leaf.left(Math.min(1, t + 0.08)), 0.75)]), NIGHT, 0.8, 0.55);
      pen.line(polyline([p, lerpPt(p, leaf.right(Math.min(1, t + 0.08)), 0.75)]), NIGHT, 0.8, 0.55);
    }
  });
  // stem: a twisted piece of card tube, leaning right, cut end on top
  const spine = (t: number): Pt => qbez(add(base, [0, 4]), [base[0] - 4, base[1] - 34], [base[0] + 14, base[1] - 56], t);
  const st = spineShape(spine, (t) => lerp(25, 16, t) * (1 + 0.05 * Math.sin(t * 20)), 24);
  const sc = pen.engrave(polyD(st.pts), main, [
    { field: st.along, tone: (_x, _y, _u, v) => clamp(lambert(-(v - 0.5) * 1.8, -0.2, 1, 0.08) * 0.95), width: 2, spacing: 2.6, wobble: 0.4 },
  ], { outline: 0.9 });
  pen.inClip(sc, () => {
    // twist ridges spiralling round
    for (let k = 0; k < 7; k++) {
      const t0 = k / 7;
      const a = st.left(t0), b = st.right(Math.min(1, t0 + 0.16));
      pen.line(smoothD([a, lerpPt(a, b, 0.5), b], false), NIGHT, 1.3, 0.7);
      pen.line(smoothD([add(a, [0, -1.2]), add(lerpPt(a, b, 0.5), [0, -1.2]), add(b, [0, -1.2])], false), main.hi, 0.6, 0.6);
    }
  });
  pen.rim(sc, st.along, (_x, _y, _u, v) => smoothstep(0.75, 1, v), 0.8);
  const end = spine(1);
  pen.engrave(ellipseD(end, 8.2, 3.4), main, [{ field: { map: (u, v) => [end[0] - 8 + u * 16, end[1] - 3 + v * 6], lenU: 16, lenV: 6 }, tone: () => 0.6, width: 1, spacing: 1.8 }], { fill: main.mid, outline: 0.8, outlineColor: main.hi });
  pen.fill(ellipseD(add(end, [0.4, 0.3]), 4.6, 1.7), NIGHT, 0.9);
  // curled paper tendril springing off to the right
  const curl: Pt[] = [];
  for (let i = 0; i <= 70; i++) {
    const t = i / 70;
    const ang = t * Math.PI * 5.2;
    const r = lerp(2, 11, t);
    curl.push([base[0] + 14 + t * 40 + Math.cos(ang) * r, base[1] - 18 - t * 22 + Math.sin(ang) * r * 0.8]);
  }
  pen.line(smoothD(curl, false, 0.5), trim.base, 3.2);
  pen.line(smoothD(curl, false, 0.5), trim.line, 1.5, 0.9);
  pen.line(smoothD(curl.slice(0, 40).map((p) => add(p, [-0.6, -0.6])), false, 0.5), trim.hi, 0.6, 0.6);
}
