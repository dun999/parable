/** Box Manor: a moving box with glowing cut-out windows, and its cereal-box shingled roof. */
import { ellipseD, polyD, polyline, quad, quadV, smoothD } from "@/lib/art/core/engrave";
import { NIGHT, PAPER } from "@/lib/art/core/ink";
import { type Pt, add, clamp, lerp, lerpPt, smoothstep } from "@/lib/art/core/math";
import { brad, corrugatedEdge, tape } from "@/lib/art/core/materials";
import { type PartCtx, faceMatrix } from "@/lib/art/figure/anchors";
import { bilerp } from "@/lib/art/parts/shared";
import { GLOW, KA } from "@/lib/art/knickknack/anchors";
import { GLOW_DEEP, GLOW_DIM, engraveBox, glowOpening } from "@/lib/art/knickknack/shared";

/** The box, shared with the roof so the eaves land on its top face. */
export const BOX = (() => {
  const d: Pt = [46, -26];
  const half = 74;
  const m: Pt = [KA.topC[0] - d[0] / 2, KA.topC[1] - d[1] / 2];
  const f: Pt = [KA.plinthC[0] - d[0] / 2, KA.floorY - d[1] / 2];
  const tl: Pt = [m[0] - half, m[1] - 2], tr: Pt = [m[0] + half, m[1] + 2];
  const bl: Pt = [f[0] - half + 1, f[1] - 2], br: Pt = [f[0] + half, f[1] + 2];
  return { d, tl, tr, br, bl, str: add(tr, d), sbr: add(br, d), ttl: add(tl, d), sbl: add(bl, d) };
})();

/** Box coordinates → screen: u across the front, w into the depth, h up from the top face. */
export function boxPt(u: number, w: number, h = 0): Pt {
  const { tl, tr, d } = BOX;
  return [tl[0] + (tr[0] - tl[0]) * u + d[0] * w, tl[1] + (tr[1] - tl[1]) * u + d[1] * w - h];
}

// ─── Roof ────────────────────────────────────────────────────────────────────

const ROOF_H = 72;
const EAVE_U0 = -0.07, EAVE_U1 = 1.07, EAVE_W0 = -0.12, EAVE_W1 = 1.12, RIDGE_W = 0.5;

/** Height of the front slope above the eaves at depth w. */
const slopeH = (w: number): number => (ROOF_H * (w - EAVE_W0)) / (RIDGE_W - EAVE_W0);

export function manorRoof(c: PartCtx): void {
  const { pen, main, trim } = c;
  const eFL = boxPt(EAVE_U0, EAVE_W0), eFR = boxPt(EAVE_U1, EAVE_W0), eBR = boxPt(EAVE_U1, EAVE_W1);
  const rL = boxPt(EAVE_U0, RIDGE_W, ROOF_H), rR = boxPt(EAVE_U1, RIDGE_W, ROOF_H);
  /** Front slope: s along the eave (0 left → 1 right), t up the slope (0 eave → 1 ridge). */
  const S = (s: number, t: number): Pt => bilerp(eFL, eFR, rR, rL, s, t);

  // Shingle rows: scalloped cereal-box strips laid from the eaves up, alternate rows offset.
  const rows = 7, tabs = 13, rh = 0.94 / rows, depth = rh * 0.62;
  const edge = (k: number, s: number): number => {
    const p = s * tabs + (k % 2 ? 0.5 : 0);
    const x = 2 * (p - Math.floor(p)) - 1;
    return k * rh - 0.045 + depth * (1 - Math.sqrt(Math.max(0, 1 - x * x)));
  };
  const rowAt = (s: number, t: number): number => {
    let k = Math.floor((t + 0.045) / rh);
    if (k >= 0 && edge(k, s) > t) k--;
    return k;
  };

  // Gable end on the right: plain card in shadow, with a round attic vent.
  const gable: Pt[] = [eFR, eBR, rR];
  const gc = pen.engrave(polyD(gable), main, [
    { field: quadV(eFR, eBR, eBR, rR), tone: (x, y) => clamp(0.24 + pen.noise(x * 0.05, y * 0.05) * 0.12), width: 1.9, wobble: 0.6 },
  ], { outline: 0.8, outlineOpacity: 0.45 });
  pen.rim(gc, quadV(eFR, eBR, eBR, rR), (x) => smoothstep(0.55, 1, (x - eFR[0]) / (eBR[0] - eFR[0])), 0.9);
  const vc = lerpPt(lerpPt(eFR, eBR, 0.5), rR, 0.4);
  const vent = ellipseD(vc, 5.4, 7.4);
  glowOpening(pen, vent, [vc[0] - 5.4, vc[1] - 7.4, vc[0] + 5.4, vc[1] + 7.4], { bloom: 0.6, rim: 1 });
  pen.line(ellipseD(vc, 6.6, 8.8), trim.base, 2.6);
  pen.line(ellipseD(vc, 6.6, 8.8), trim.line, 1, 0.7);
  pen.line(polyline([[vc[0], vc[1] - 7.4], [vc[0], vc[1] + 7.4]]), trim.base, 1.6);
  pen.line(polyline([[vc[0] - 5.4, vc[1]], [vc[0] + 5.4, vc[1]]]), trim.base, 1.6);

  // Front slope outline: scalloped along the eave, straight up the rakes to the ridge.
  const out: Pt[] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    out.push(S(s, edge(0, s)));
  }
  out.push(S(1, 0.995), S(0, 0.995));
  const light = (s: number, t: number) => clamp(0.92 - s * 0.36 + t * 0.06);
  const slopeTone = (x: number, y: number, s: number, t: number) => {
    const k = rowAt(s, t);
    const above = edge(k + 1, s) - t;
    const below = t - edge(k, s);
    const shadow = smoothstep(0, rh * 0.55, above);
    const lip = 1 - smoothstep(0, rh * 0.16, below);
    const tab = 0.88 + pen.noise(Math.floor(s * tabs + (k % 2 ? 0.5 : 0)) * 3.7, k * 5.1) * 0.25;
    return clamp((light(s, t) * (0.22 + 0.78 * shadow) * tab + lip * 0.22) + pen.noise(x * 0.06, y * 0.06) * 0.06);
  };
  const field = {
    map: (u: number, v: number): Pt => S(u, lerp(-0.06, 1, v)),
    lenU: Math.max(eFR[0] - eFL[0], rR[0] - rL[0]),
    lenV: eFL[1] - rL[1] + 8,
  };
  const sc = pen.engrave(polyD(out), main, [
    { field, tone: (x, y, u, v) => slopeTone(x, y, u, lerp(-0.06, 1, v)), spacing: 2.7, width: 2.2, gamma: 1.15, wobble: 0.45 },
  ], { outline: 0.9 });
  // tab edges: a dark line under each scallop, a lit lip on its left half
  const dark: string[] = [];
  const lit: string[] = [];
  for (let k = 0; k < rows; k++) {
    for (let j = -1; j <= tabs; j++) {
      const pts: Pt[] = [], hi: Pt[] = [];
      for (let i = 0; i <= 10; i++) {
        const x = -1 + (i / 10) * 2;
        const s = (j + (x + 1) / 2 - (k % 2 ? 0.5 : 0)) / tabs;
        if (s < 0 || s > 1) continue;
        const t = edge(k, s);
        pts.push(S(s, t));
        if (x < 0.25) hi.push(S(s, t + 0.012));
      }
      if (pts.length > 1) dark.push(polyline(pts));
      if (hi.length > 1) lit.push(polyline(hi));
    }
  }
  pen.inClip(sc, () => {
    pen.line(dark.join(""), NIGHT, 1.2, 0.85);
    pen.line(lit.join(""), main.hi, 0.7, 0.75);
    // a few shingles still show the cereal box they were cut from
    const words: [number, number, string][] = [[0.18, 2, "OAT"], [0.55, 4, "★ CRUNCH"], [0.8, 1, "NET WT"]];
    for (const [s, k, w] of words) {
      const t = k * rh + depth * 0.9;
      const m = faceMatrix(S(s, t), S(s + 0.1, t), S(s, t - 0.1));
      pen.s.text(0, 0, w, `font:900 6px Georgia,serif;letter-spacing:.4px;fill:${PAPER};opacity:.16`, m);
    }
  });

  // Ridge cap: a folded strip along the top.
  const cap: Pt[] = [add(rL, [-1, -2.2]), add(rR, [1, -2.2]), S(1, 0.9), S(0, 0.9)];
  pen.engrave(polyD(cap), main, [
    { field: quad(cap[0]!, cap[1]!, cap[2]!, cap[3]!), tone: (_x, _y, u, v) => clamp(0.85 - u * 0.4 - v * 0.25), spacing: 2.4, width: 1.8 },
  ], { outline: 0.9 });
  pen.line(polyline([add(rL, [-1, -2.2]), add(rR, [1, -2.2])]), main.hi, 0.9, 0.85);
  // eave and rake edges: the thin card edge catching light
  pen.line(polyline([eFL, add(rL, [0, -1])]), main.hi, 0.8, 0.6);

  chimney(c, slopeH);
}

/** Toilet-roll chimney notched to sit on the slope. */
function chimney(c: PartCtx, h: (w: number) => number): void {
  const { pen, trim } = c;
  const u = 0.74, w = 0.15, r = 13, depthUnits = 148;
  const base = boxPt(u, w, h(w));
  const topY = 47;
  const ry = r * 0.27;
  const foot = (phi: number): Pt => {
    const dw = (-r * Math.cos(phi)) / depthUnits;
    const p = boxPt(u, w + dw, h(w + dw));
    return [base[0] + r * Math.sin(phi), p[1]];
  };
  const pts: Pt[] = [];
  for (let i = 0; i <= 24; i++) pts.push(foot(Math.PI / 2 - (i / 24) * Math.PI));
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI + (i / 16) * Math.PI;
    pts.push([base[0] + Math.cos(a) * r, topY + Math.sin(a) * ry]);
  }
  // shadow on the shingles, down and to the right
  const sh: Pt[] = [foot(Math.PI / 2), add(foot(Math.PI / 2), [20, 6]), add(foot(0), [22, 4]), foot(0.2)];
  pen.fill(smoothD(sh, true, 0.3), NIGHT, 0.45);
  const top: Pt = [base[0], topY];
  const clip = pen.engrave(polyD(pts), trim, [
    { field: { map: (uu, vv) => { const p: Pt = [base[0] + (uu - 0.5) * 2 * r, lerp(topY - ry, base[1] + 14, vv)]; return [p[0], p[1] + Math.sin(uu * Math.PI) * ry]; }, lenU: 2 * r, lenV: base[1] + 14 - topY }, tone: (x) => clamp(cylinderToneX((x - base[0]) / r) * 0.95 + pen.noise(x * 0.2, 3) * 0.05), width: 2.1, wobble: 0.5 },
  ], { outline: 0.9 });
  pen.inClip(clip, () => {
    // spiral seam of the paper roll
    const seam: Pt[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const ang = t * Math.PI * 1.6 + 0.6;
      seam.push([base[0] + Math.sin(ang) * r * 0.96, lerp(topY + 4, base[1] + 8, t) + Math.cos(ang) * 2.4]);
    }
    pen.line(polyline(seam), trim.deep, 0.9, 0.75);
  });
  pen.rim(clip, { map: (uu, vv) => [base[0] - r + uu * 2 * r, lerp(topY, base[1] + 12, vv)], lenU: 2 * r, lenV: base[1] + 12 - topY }, (x) => smoothstep(0.7, 1, (x - base[0] + r) / (2 * r)), 0.8);
  // open top: rolled edge, dark inside
  pen.fill(ellipseD(top, r, ry), trim.mid);
  pen.fill(ellipseD([top[0] + 0.4, top[1] + 0.3], r - 2, ry - 0.9), NIGHT);
  pen.fill(ellipseD([top[0] + 0.8, top[1] + 1], r - 5, ry - 1.8), GLOW_DEEP, 0.7);
  pen.line(ellipseD(top, r, ry), trim.hi, 0.8, 0.8);
}

/** cylinderTone from a normalised x across the tube (−1 left … 1 right). */
const cylinderToneX = (x: number): number => {
  const a = Math.asin(clamp(x, -1, 1));
  const l = Math.hypot(-0.52, -0.62, 0.58);
  return clamp(0.1 + 0.9 * Math.max(0, (Math.sin(a) * -0.52 + Math.cos(a) * 0.58) / l));
};

// ─── Body ────────────────────────────────────────────────────────────────────

export function manorBody(c: PartCtx): void {
  const { pen, main } = c;
  const { tl, tr, br, bl, str, sbr, ttl, sbl } = BOX;
  const F = (u: number, v: number): Pt => bilerp(tl, tr, br, bl, u, v);

  // contact shadow on the lid, falling back and to the right
  pen.fill(polyD([add(bl, [-6, 3]), add(br, [8, 5]), add(sbr, [14, 2]), add(sbl, [6, -2])]), NIGHT, 0.55);
  pen.fill(polyD([add(bl, [-2, 1.5]), add(br, [3, 2.5]), add(sbr, [5, 1]), add(sbl, [0, 0])]), NIGHT, 0.6);

  const { frontClip, sideClip, topClip } = engraveBox(c, [tl, tr, br, bl], [tr, str, sbr, br], [tl, ttl, str, tr], { frontTone: 0.8, topTone: 0.82 });

  // Top flaps: a seam down the middle, taped shut.
  const seamL = lerpPt(tl, ttl, 0.5), seamR = lerpPt(tr, str, 0.5);
  if (topClip) pen.inClip(topClip, () => {
    pen.line(polyline([seamL, seamR]), NIGHT, 1.4, 0.8);
    pen.line(polyline([add(seamL, [0.6, 1.2]), add(seamR, [0.6, 1.2])]), main.hi, 0.6, 0.6);
  });
  tape(pen, add(seamL, [4, 0]), add(seamR, [-4, 0]), 11);

  // Shadow along the top of the front face where the flaps fold over.
  pen.inClip(frontClip, () => {
    pen.fill(polyD([F(0, 0), F(1, 0), F(1, 0.035), F(0, 0.05)]), NIGHT, 0.35);
  });

  // Printed carton marks, half rubbed off.
  if (sideClip) pen.inClip(sideClip, () => {
    const sp = (u: number, w: number): Pt => bilerp(tr, str, sbr, br, u, w);
    const m = faceMatrix(sp(0.3, 0.94), sp(0.3, 0.1), sp(0.9, 0.94));
    pen.s.text(0, 0, "THIS SIDE UP", `font:700 8px Georgia,serif;letter-spacing:1px;fill:${main.hi};opacity:.38`, m);
    for (const w of [0.1, 0.2]) {
      const ar = sp(0.62, w);
      pen.fill(polyD([[ar[0] - 4, ar[1] + 4], [ar[0], ar[1] - 4], [ar[0] + 4, ar[1] + 2.5]]), main.hi, 0.36);
    }
    const m2 = faceMatrix(sp(0.7, 0.94), sp(0.7, 0.36), sp(1.2, 0.94));
    pen.s.text(0, 0, "MOVING CO. · 45×45", `font:700 6px ui-monospace,monospace;letter-spacing:.8px;fill:${main.hi};opacity:.3`, m2);
  });
  pen.inClip(frontClip, () => {
    const m = faceMatrix(F(0.1, 0.84), F(0.5, 0.845), F(0.1, 1.05));
    pen.s.text(0, 0, "FRAGILE", `font:italic 700 9px Georgia,serif;letter-spacing:1.4px;fill:${NIGHT};opacity:.32`, m);
    const g = F(0.16, 0.92);
    pen.line(ellipseD(g, 6, 5), NIGHT, 1.2, 0.3);
    pen.line(polyline([add(g, [-3, 2]), add(g, [0, -2.5]), add(g, [3, 2])]), NIGHT, 1, 0.3);
  });

  // Windows: two upstairs, one downstairs.
  windowCut(c, F, 0.13, 0.11, 0.39, 0.33, 0);
  windowCut(c, F, 0.61, 0.11, 0.87, 0.33, 1);
  windowCut(c, F, 0.13, 0.48, 0.41, 0.69, 2);

  // Door: cut on three sides, hinged on the left, standing ajar.
  door(c, F);

  // Tape down the front-right corner and across the side seam.
  tape(pen, add(F(1, 0.02), [-1, 2]), add(F(1, 0.4), [0, 0]), 10);
  tape(pen, add(lerpPt(tr, str, 0.5), [0, 10]), add(lerpPt(br, sbr, 0.5), [0, -60]), 8);

  // Corrugated cut along the bottom where the box was trimmed to sit flat.
  corrugatedEdge(pen, add(bl, [0, -3.2]), add(br, [0, -3.2]), 3.2, main);
  corrugatedEdge(pen, add(br, [0, -3.2]), add(sbr, [0, -3.2]), 3.2, main);
}

/** A cut window: GLOW inside, card thickness on the lower lip, cereal-box frame and bars. */
function windowCut(c: PartCtx, F: (u: number, v: number) => Pt, u0: number, v0: number, u1: number, v1: number, k: number): void {
  const { pen, main, trim } = c;
  const q: Pt[] = [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)];
  const box: [number, number, number, number] = [q[0]![0], q[0]![1], q[2]![0], q[2]![1]];
  const clip = glowOpening(pen, polyD(q), box);
  pen.inClip(clip, () => {
    // the left wall of the cut, lit from inside
    pen.fill(polyD([q[0]!, add(q[0]!, [3.2, 3]), add(q[3]!, [3.2, -3]), q[3]!]), GLOW_DIM);
    // something on the sill: a cat in the downstairs window
    if (k === 2) {
      const b = lerpPt(q[3]!, q[2]!, 0.66);
      const cat = smoothD([
        add(b, [-8, -3]), add(b, [-8, -12]), add(b, [-6, -17]), add(b, [-7, -23]), add(b, [-4.5, -20.5]),
        add(b, [-1.5, -20.5]), add(b, [1, -23]), add(b, [1, -17]), add(b, [3, -12]), add(b, [4, -3]),
      ], true, 0.3);
      pen.fill(cat, NIGHT, 0.95);
      pen.line(smoothD([add(b, [3, -4]), add(b, [9, -5]), add(b, [11, -11]), add(b, [8, -15])], false), NIGHT, 2.2, 0.95);
    }
  });
  // lower lip: the corrugated cut face catches the key light
  const lipL = add(q[3]!, [2.6, -3.4]), lipR = add(q[2]!, [-1, -3.4]);
  pen.fill(polyD([q[3]!, q[2]!, lipR, lipL]), main.mid);
  corrugatedEdge(pen, lipL, lipR, 3.2, main, 2.6);

  // Frame: cereal-box strips glued round the cut, a sill, and a cross of glazing bars.
  const strips: [Pt, Pt, number][] = [
    [add(q[0]!, [-3, -2.4]), add(q[1]!, [3, -2.4]), 4.6],
    [add(q[0]!, [-2.4, -4]), add(q[3]!, [-2.4, 3]), 4.2],
    [add(q[1]!, [2.4, -4]), add(q[2]!, [2.4, 3]), 4.2],
    [add(q[3]!, [-6, 3.2]), add(q[2]!, [6, 3.2]), 5.6],
  ];
  const midU = lerpPt(q[0]!, q[1]!, 0.5), midD = lerpPt(q[3]!, q[2]!, 0.5);
  const midL = lerpPt(q[0]!, q[3]!, 0.5), midR = lerpPt(q[1]!, q[2]!, 0.5);
  const bars: [Pt, Pt, number][] = [
    [midU, midD, 2.6],
    [midL, midR, 2.6],
  ];
  for (const [a, b, w] of [...bars, ...strips]) pen.line(polyline([add(a, [1.6, 1.8]), add(b, [1.6, 1.8])]), NIGHT, w, 0.45, { cap: "butt" });
  for (const [a, b, w] of [...bars, ...strips]) {
    pen.line(polyline([a, b]), trim.base, w, 1, { cap: "butt" });
    pen.line(polyline([a, b]), trim.line, w * 0.45, 0.75, { cap: "butt" });
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const horiz = Math.abs(dx) > Math.abs(dy);
    const off: Pt = horiz ? [0, -w * 0.38] : [-w * 0.38, 0];
    pen.line(polyline([add(a, off), add(b, off)]), trim.hi, 0.6, 0.8, { cap: "butt" });
  }
}

/** The door, standing a little open so a crack of light shows on the right. */
function door(c: PartCtx, F: (u: number, v: number) => Pt): void {
  const { pen, main, trim } = c;
  const u0 = 0.58, u1 = 0.84, v0 = 0.55, v1 = 0.985;
  const q: Pt[] = [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)];
  const box: [number, number, number, number] = [q[0]![0], q[0]![1], q[2]![0], q[2]![1]];
  // light spilling out of the crack onto the lid
  const sb = lerpPt(q[3]!, q[2]!, 0.7);
  pen.fill(polyD([sb, q[2]!, add(q[2]!, [30, 14]), add(sb, [-4, 15])]), GLOW, 0.3);
  pen.fill(polyD([lerpPt(sb, q[2]!, 0.3), q[2]!, add(q[2]!, [18, 9]), add(sb, [4, 9])]), GLOW, 0.3);
  const clip = glowOpening(pen, polyD(q), box, { bloom: 0.8 });
  pen.inClip(clip, () => {
    // the right jamb of the cut, lit from inside
    pen.fill(polyD([add(q[1]!, [-3, 1]), q[1]!, q[2]!, add(q[2]!, [-3, -1])]), GLOW_DEEP);
  });
  // the flap, swung ~35° out on its left hinge
  const swing: Pt = [(u1 - u0) * 148 * (Math.cos(0.61) - Math.sin(0.61) * 0.311), (u1 - u0) * 148 * Math.sin(0.61) * 0.176];
  const fl: Pt[] = [q[0]!, add(q[0]!, swing), add(q[3]!, swing), q[3]!];
  const flc = pen.engrave(polyD(fl), main, [
    { field: quad(fl[0]!, fl[1]!, fl[2]!, fl[3]!), tone: (x, y, u, v) => clamp((0.5 - u * 0.25 - v * 0.2 + pen.noise(x * 0.05, y * 0.05) * 0.12)), width: 2.4, gamma: 1.2, wobble: 0.7 },
  ], { outline: 0.9 });
  pen.inClip(flc, () => {
    // two cereal-box panels and a number
    for (const [a0, a1] of [[0.12, 0.42], [0.54, 0.88]] as [number, number][]) {
      const p: Pt[] = [bilerp(fl[0]!, fl[1]!, fl[2]!, fl[3]!, 0.18, a0), bilerp(fl[0]!, fl[1]!, fl[2]!, fl[3]!, 0.82, a0), bilerp(fl[0]!, fl[1]!, fl[2]!, fl[3]!, 0.82, a1), bilerp(fl[0]!, fl[1]!, fl[2]!, fl[3]!, 0.18, a1)];
      pen.line(polyD(p), NIGHT, 1.4, 0.55);
      pen.line(polyline([p[0]!, p[1]!]), main.hi, 0.6, 0.55);
    }
    const m = faceMatrix(bilerp(fl[0]!, fl[1]!, fl[2]!, fl[3]!, 0.3, 0.5), bilerp(fl[0]!, fl[1]!, fl[2]!, fl[3]!, 0.8, 0.5), bilerp(fl[0]!, fl[1]!, fl[2]!, fl[3]!, 0.3, 0.6));
    pen.s.text(0, 0, "13", `font:italic 700 8px Georgia,serif;fill:${trim.line};opacity:.8`, m);
  });
  // the flap's free edge: corrugated cut facing us
  corrugatedEdge(pen, fl[1]!, fl[2]!, 2.8, main, 2.6);
  // door knob: a brass fastener
  brad(pen, bilerp(fl[0]!, fl[1]!, fl[2]!, fl[3]!, 0.8, 0.55), 2.4);
  // frame strips round the top and sides of the doorway
  const fr: [Pt, Pt, number][] = [
    [add(q[0]!, [-4, -2.6]), add(q[1]!, [4, -2.6]), 5],
    [add(q[0]!, [-2.6, -4]), add(q[3]!, [-2.6, 0]), 4.4],
    [add(q[1]!, [2.6, -4]), add(q[2]!, [2.6, 0]), 4.4],
  ];
  for (const [a, b, w] of fr) pen.line(polyline([add(a, [1.6, 1.8]), add(b, [1.6, 1.8])]), NIGHT, w, 0.45, { cap: "butt" });
  for (const [a, b, w] of fr) {
    pen.line(polyline([a, b]), trim.base, w, 1, { cap: "butt" });
    pen.line(polyline([a, b]), trim.line, w * 0.45, 0.75, { cap: "butt" });
  }
}
