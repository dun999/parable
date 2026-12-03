/** Decor that goes on any knick-knack: paper bats on wires, a string cobweb, a paper tag. */
import { ellipseD, linear, polyD, polyline, smoothD, spokes } from "@/lib/art/core/engrave";
import { EMBER, NIGHT, PAPER } from "@/lib/art/core/ink";
import { type Pt, add, clamp, lerp, lerpPt, qbez, rad } from "@/lib/art/core/math";
import { bottleCap } from "@/lib/art/core/materials";
import { PathWriter } from "@/lib/art/core/svg";
import { type PartCtx, faceMatrix } from "@/lib/art/figure/anchors";
import { mix } from "@/lib/art/knickknack/shared";

const rot = (p: Pt, c: Pt, deg: number): Pt => {
  const a = rad(deg), s = Math.sin(a), co = Math.cos(a);
  return [c[0] + (p[0] - c[0]) * co - (p[1] - c[1]) * s, c[1] + (p[0] - c[0]) * s + (p[1] - c[1]) * co];
};

// ─── Paper bats ──────────────────────────────────────────────────────────────

export function bats(c: PartCtx): void {
  const flock: { at: Pt; s: number; tilt: number; from: Pt; flap: number }[] = [
    { at: [70, 72], s: 30, tilt: -14, from: [192, 141], flap: 0.7 },
    { at: [168, 42], s: 25, tilt: 6, from: [199, 137], flap: 0.35 },
    { at: [334, 98], s: 28, tilt: 16, from: [207, 141], flap: 0.55 },
  ];
  // twist-tie wires first, so the bats sit on their tips
  for (const b of flock) twistTie(c, b.from, add(b.at, [0, 5]));
  for (const b of flock) bat(c, b.at, b.s, b.tilt, b.flap);
}

function twistTie(c: PartCtx, a: Pt, b: Pt): void {
  const { pen, trim } = c;
  const ctrl: Pt = [lerp(a[0], b[0], 0.35) + (b[0] - a[0]) * 0.05, lerp(a[1], b[1], 0.62)];
  const pts: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const p = qbez(a, ctrl, b, i / 24);
    pts.push(add(p, [Math.sin(i * 1.3) * 0.5, Math.cos(i * 1.7) * 0.4]));
  }
  const d = smoothD(pts, false, 0.5);
  pen.line(d, trim.base, 2.6);
  pen.line(d, trim.line, 1.2, 0.95);
  pen.line(smoothD(pts.map((p) => add(p, [-0.6, -0.6])), false, 0.5), PAPER, 0.45, 0.55);
  // the paper wrapping twisted round the wire
  const tw = new PathWriter();
  for (let i = 2; i < pts.length - 1; i += 2) {
    const p = pts[i]!;
    tw.move(add(p, [-1.1, 1])).line(add(p, [1.1, -1]));
  }
  pen.line(tw.toString(), trim.hi, 0.6, 0.6);
  // pushed into the top: a dab of glue at the foot
  pen.fill(ellipseD(a, 2.2, 1.4), trim.deep, 0.9);
}

/** A folded black-paper bat: two flat wings on a centre crease, ears, a lit edge. */
function bat(c: PartCtx, at: Pt, s: number, tilt: number, flap: number): void {
  const { pen, main } = c;
  const up = lerp(-0.45, 0.2, flap);
  const wing = (dir: number): Pt[] => {
    const tip: Pt = [at[0] + dir * s, at[1] + s * up - s * 0.18];
    const wrist: Pt = [at[0] + dir * s * 0.5, at[1] + s * up * 0.6 - s * 0.3];
    const pts: Pt[] = [add(at, [dir * 2, -3]), wrist, tip];
    // scalloped trailing edge back to the body
    const fingers: Pt[] = [tip, [at[0] + dir * s * 0.72, at[1] + s * 0.1], [at[0] + dir * s * 0.42, at[1] + s * 0.12], [at[0] + dir * s * 0.14, at[1] + s * 0.2]];
    for (let k = 0; k < fingers.length - 1; k++) {
      const p = fingers[k]!, q = fingers[k + 1]!;
      const mid = lerpPt(p, q, 0.5);
      const bowIn: Pt = [mid[0] - dir * 0.5, mid[1] - s * 0.11];
      for (let i = 1; i <= 6; i++) pts.push(qbez(p, bowIn, q, i / 6));
    }
    pts.push(add(at, [dir * 1, s * 0.16]));
    return pts.map((p) => rot(p, at, tilt));
  };
  for (const dir of [-1, 1]) {
    const pts = wing(dir);
    const lit = dir < 0;
    const root = rot(add(at, [0, 2]), at, tilt);
    const clip = pen.engrave(polyD(pts), main, [
      { field: spokes(root, 1, s * 1.15, dir < 0 ? 150 : -30, dir < 0 ? 250 : 70), tone: (x, y) => clamp((lit ? 0.75 : 0.32) - Math.hypot(x - root[0], y - root[1]) / (s * 4) + pen.noise(x * 0.2, y * 0.2) * 0.08), width: 1.5, spacing: 2.3 },
    ], { outline: 0.9, outlineColor: lit ? main.hi : main.line, outlineOpacity: lit ? 0.75 : 0.6 });
    // finger creases of the folded paper
    pen.inClip(clip, () => {
      for (const k of [3, 9, 15]) if (pts[k]) pen.line(polyline([root, pts[k]!]), NIGHT, 0.8, 0.55);
    });
    // a lit edge so it reads against the night
    pen.line(smoothD(pts.slice(0, 3), false), lit ? mix(main.color, 30, PAPER) : mix(EMBER, 70, PAPER), 0.9, lit ? 0.75 : 0.85);
  }
  // body, head and ears
  const bodyD = smoothD([add(at, [-2.8, -3]), add(at, [2.8, -3]), add(at, [2.2, 6]), add(at, [0, 9]), add(at, [-2.2, 6])].map((p) => rot(p, at, tilt)), true, 0.4);
  pen.fill(bodyD, main.base);
  pen.line(bodyD, main.hi, 0.6, 0.6);
  const ears = [[-3.4, -4], [-2.4, -10], [-0.6, -5.4], [0.6, -5.4], [2.4, -10], [3.4, -4]].map(([x, y]) => rot(add(at, [x!, y!]), at, tilt));
  pen.fill(polyD([...ears, rot(add(at, [0, -1]), at, tilt)]), main.base);
  pen.line(polyline(ears.slice(0, 3)), main.hi, 0.6, 0.7);
  for (const dx of [-1.3, 1.3]) pen.fill(ellipseD(rot(add(at, [dx, -4.2]), at, tilt), 0.7, 0.7), mix(EMBER, 60, PAPER), 0.9);
}

// ─── String cobweb ───────────────────────────────────────────────────────────

export function cobweb(c: PartCtx): void {
  const { pen, main } = c;
  // Frame threads tied to the top, the body's side and the lid.
  const T: Pt = [194, 118], U: Pt = [100, 108], L: Pt = [92, 226], S: Pt = [150, 244];
  const frame: Pt[] = [T, U, L, S];
  const hub: Pt = [140, 168];
  const thread = main.line;
  const fine = new PathWriter();
  const bold = new PathWriter();
  // mooring threads: up to the top, down to the lid
  bold.move(L).line([84, 338]);
  bold.move(T).line([197, 132]);
  bold.move(S).line([156, 252]);
  for (let i = 0; i < frame.length; i++) {
    const a = frame[i]!, b = frame[(i + 1) % frame.length]!;
    const mid = lerpPt(lerpPt(a, b, 0.5), hub, 0.06);
    const pts: Pt[] = [];
    for (let k = 0; k <= 12; k++) pts.push(qbez(a, mid, b, k / 12));
    bold.raw(polyline(pts));
  }
  // spokes from the knot to the frame
  const hit = (ang: number): Pt => {
    const d: Pt = [Math.cos(ang), Math.sin(ang)];
    let best = 400;
    for (let i = 0; i < frame.length; i++) {
      const a = frame[i]!, b = frame[(i + 1) % frame.length]!;
      const e: Pt = [b[0] - a[0], b[1] - a[1]];
      const den = d[0] * e[1] - d[1] * e[0];
      if (Math.abs(den) < 1e-6) continue;
      const w: Pt = [a[0] - hub[0], a[1] - hub[1]];
      const t = (w[0] * e[1] - w[1] * e[0]) / den;
      const s = (w[0] * d[1] - w[1] * d[0]) / den;
      if (t > 0 && s >= 0 && s <= 1) best = Math.min(best, t);
    }
    return [hub[0] + d[0] * best, hub[1] + d[1] * best];
  };
  const n = 11;
  const angs = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + 0.2 + Math.sin(i * 2.1) * 0.08);
  const ends = angs.map(hit);
  for (const e of ends) bold.move(hub).line(e);
  // the spiral, wound outwards, looping once round each spoke and sagging between
  const turns = 9;
  for (let k = 0; k < turns * n; k++) {
    const i = k % n, j = (k + 1) % n;
    const f0 = 0.08 + 0.86 * (k / (turns * n)) ** 0.92, f1 = 0.08 + 0.86 * ((k + 1) / (turns * n)) ** 0.92;
    const p = lerpPt(hub, ends[i]!, f0);
    const q = lerpPt(hub, ends[j]!, f1);
    const sag = lerpPt(lerpPt(p, q, 0.5), hub, 0.08);
    fine.move(p);
    for (let s = 1; s <= 4; s++) fine.line(qbez(p, sag, q, s / 4));
  }
  pen.line(bold.toString(), NIGHT, 2, 0.35);
  pen.line(bold.toString(), thread, 0.8, 0.9);
  pen.line(fine.toString(), thread, 0.55, 0.8);
  // dew of light on the threads near the lit side
  pen.line(polyline([hub, ends[5]!]), PAPER, 0.5, 0.4);
  pen.fill(ellipseD(hub, 1.8, 1.6), thread);

  // bottle-cap spider dangling on a thread
  const sp: Pt = [116, 214];
  pen.line(polyline([lerpPt(hub, ends[6]!, 0.4), add(sp, [0, -6])]), thread, 0.6, 0.9);
  spider(c, sp);
}

function spider(c: PartCtx, at: Pt): void {
  const { pen, trim } = c;
  const legs = new PathWriter();
  for (const dir of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const y = at[1] - 2 + k * 1.8;
      const knee: Pt = [at[0] + dir * (11 + k * 0.8), y - 7 + k * 2.6];
      const foot: Pt = [at[0] + dir * (16 + k * 1.4), y + 5 + k * 2.8];
      legs.move([at[0] + dir * 4, y]).line(knee).line(foot);
    }
  }
  pen.line(legs.toString(), trim.base, 1.9);
  pen.line(legs.toString(), trim.line, 0.8, 0.9);
  bottleCap(pen, at, 9, trim, { tilt: 0.7, mark: "none" });
  for (const dx of [-2.2, 2.2]) {
    pen.fill(ellipseD(add(at, [dx, 2.6]), 1.7, 1.7), PAPER);
    pen.fill(ellipseD(add(at, [dx + 0.4, 3]), 0.8, 0.8), NIGHT);
  }
}

// ─── Paper tag ───────────────────────────────────────────────────────────────

export function tag(c: PartCtx): void {
  const { pen, main, trim } = c;
  const knot: Pt = [209, 150];
  const hole: Pt = [234, 206];
  const ang = -16;
  const w = 34, h = 54;
  // local tag outline, hole end at the top
  const local: Pt[] = [[-w / 2 + 8, 0], [w / 2 - 8, 0], [w / 2, 9], [w / 2, h], [-w / 2, h], [-w / 2, 9]];
  const P = (p: Pt): Pt => rot(add(hole, [p[0], p[1] - 6]), hole, ang);
  const pts = local.map(P);
  // shadow of the tag on whatever it rests against
  pen.fill(polyD(pts.map((p) => add(p, [3, 2.5]))), NIGHT, 0.4);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const box: [number, number, number, number] = [Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2];
  const clip = pen.engrave(polyD(pts), main, [
    { field: linear(box, ang + 90), tone: (x, y) => clamp(0.82 - (x - box[0]) / (box[2] - box[0]) * 0.45 - (y - box[1]) / (box[3] - box[1]) * 0.2 + pen.noise(x * 0.08, y * 0.08) * 0.08), width: 1.6, spacing: 2.4, color: main.hi },
  ], { fill: main.line, outline: 0.9, outlineColor: main.deep, outlineOpacity: 0.7 });
  pen.inClip(clip, () => {
    const m = faceMatrix(P([-w / 2 + 4, 24]), P([w / 2, 24]), P([-w / 2 + 4, 34]));
    pen.s.text(0, 0, "Boo!", `font:italic 700 13px Georgia,serif;fill:${NIGHT};opacity:.85`, m);
    const m2 = faceMatrix(P([-w / 2 + 5, 38]), P([w / 2, 38]), P([-w / 2 + 5, 46]));
    pen.s.text(0, 0, "31 · X", `font:italic 7px Georgia,serif;letter-spacing:.8px;fill:${NIGHT};opacity:.7`, m2);
    pen.line(polyline([P([-w / 2 + 4, 41.5]), P([w / 2 - 6, 41.5])]), NIGHT, 0.5, 0.5);
    // a curl at the bottom corner where the card has been handled
    pen.fill(polyD([P([w / 2 - 7, h]), P([w / 2, h]), P([w / 2, h - 7])]), NIGHT, 0.35);
  });
  // punched hole with a reinforcing ring
  const hc = P([0, 7]);
  pen.fill(ellipseD(hc, 4.4, 4.4), trim.mid);
  pen.line(ellipseD(hc, 4.4, 4.4), trim.hi, 0.6, 0.7);
  pen.fill(ellipseD(hc, 2.1, 2.1), NIGHT);
  // the thread: tied on above, looped through the hole
  const a: Pt = add(hc, [0, -2]);
  pen.line(smoothD([knot, [220, 170], [228, 190], a], false, 0.5), NIGHT, 2, 0.35);
  pen.line(smoothD([knot, [220, 170], [228, 190], a], false, 0.5), trim.line, 1, 0.95);
  pen.line(smoothD([knot, [214, 172], [226, 194], add(a, [-1.5, 0])], false, 0.5), trim.line, 0.9, 0.9);
  pen.fill(ellipseD(knot, 2.4, 2), trim.mid);
  pen.line(smoothD([knot, add(knot, [-6, 5]), add(knot, [-8, 12])], false), trim.line, 0.8, 0.9);
  pen.line(smoothD([knot, add(knot, [5, 6]), add(knot, [4, 13])], false), trim.line, 0.8, 0.9);
}
