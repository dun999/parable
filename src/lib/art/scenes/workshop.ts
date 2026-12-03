/** "How it works" illustrations: the recycling-bin pile, the pattern sheet, the specimen jars. */
import { ellipseD, linear, polyD, polyline, quad, quadV, rings, smoothD, tubeLong } from "@/lib/art/core/engrave";
import { NIGHT, PAPER, inkOf } from "@/lib/art/core/ink";
import { type Pt, add, clamp, cylinderTone, lerp, lerpPt, qbez, smoothstep } from "@/lib/art/core/math";
import { bottleCap, burlapLayers, corrugatedEdge, newsprintLayer, plaidLayers, tape } from "@/lib/art/core/materials";
import { Pen } from "@/lib/art/core/pen";
import { Sheet } from "@/lib/art/core/svg";
import { bulge, folds, spineShape } from "@/lib/art/parts/shared";
import { WOOD } from "./kit";

const KRAFT = inkOf("#a87645");
const NEWS = inkOf("#d6ccb4");
const PET = inkOf("#9cc3cf");
const FOIL = inkOf("#c3c7cf");
const FLANNEL = inkOf("#a83a2c");
const NAVY = inkOf("#24314a");
const BURLAP = inkOf("#a88d5e");
const EGG = inkOf("#c9b48e");
const STRING = "#d8cba8";

export const BIN_W = 900;
export const BIN_H = 640;

export function renderBinPile(): string {
  const s = new Sheet("bin");
  const pen = new Pen(s, "bin-pile");
  pen.fill(ellipseD([450, 590], 420, 46), NIGHT, 0.75);

  // burlap sack slumped on the right, behind
  const sack: Pt[] = [[700, 590], [690, 470], [720, 380], [770, 350], [830, 372], [856, 460], [860, 590]];
  const sb = bulge([760, 440], 110, 160, 0.12);
  const sc = pen.engrave(smoothD(sack, true, 0.4), BURLAP, burlapLayers([680, 340, 870, 600], (x, y) => sb(x, y), BURLAP, 3.6), { outline: 1 });
  pen.inClip(sc, () => {
    pen.s.text(728, 480, "No. 7", `font:700 18px Georgia,serif;fill:${NIGHT};opacity:.45`);
    pen.s.text(722, 500, "ARABICA", `font:700 12px ui-monospace,monospace;letter-spacing:2px;fill:${NIGHT};opacity:.4`);
  });
  pen.line(smoothD([[722, 372], [770, 382], [818, 368]], false), STRING, 3, 0.9);

  // the open moving box
  const ftl: Pt[] = [[300, 260], [560, 270], [556, 560], [304, 552]];
  const side: Pt[] = [[560, 270], [650, 230], [646, 510], [556, 560]];
  const kr = (x: number, y: number) => pen.noise(x * 0.03, y * 0.03) * 0.15;
  const inside: Pt[] = [[300, 260], [390, 214], [650, 230], [560, 270]];
  pen.fill(polyD(inside), NIGHT);
  // contents peeking out: tubes and rolled newspaper
  for (const [x, w, h] of [[400, 26, 74], [440, 22, 96], [520, 30, 60]] as [number, number, number][]) {
    const top: Pt = [x, 252 - h], bot: Pt = [x, 262];
    pen.engrave(polyD([[x - w / 2, bot[1]], [x - w / 2, top[1]], [x + w / 2, top[1]], [x + w / 2, bot[1]]]), x === 440 ? NEWS : KRAFT, [
      x === 440
        ? newsprintLayer(pen, tubeLong(top, bot, w / 2, w / 2), { cols: 1, color: NIGHT })
        : { field: tubeLong(top, bot, w / 2, w / 2), tone: (_x, _y, _u, v) => cylinderTone(v), width: 1.8 },
    ], { outline: 0.8 });
    pen.engrave(ellipseD(top, w / 2, w / 6), x === 440 ? NEWS : KRAFT, [{ field: rings(top, 2, w / 2, 1, w / 6), tone: () => 0.75, width: 1, spacing: 2 }], { outline: 0.6 });
    if (x !== 440) pen.fill(ellipseD(top, w / 2 - 3, w / 6 - 1.2), NIGHT);
  }
  const fc = pen.engrave(polyD(ftl), KRAFT, [
    { field: quad(ftl[0]!, ftl[1]!, ftl[2]!, ftl[3]!), tone: (x, y, u, v) => clamp(0.82 - u * 0.4 - v * 0.3 + kr(x, y)), width: 2.6, gamma: 1.2, wobble: 0.8 },
  ], { outline: 1 });
  pen.inClip(fc, () => {
    pen.s.text(330, 340, "THIS SIDE UP", `font:700 20px Georgia,serif;letter-spacing:2px;fill:${NIGHT};opacity:.35`);
    for (const x of [360, 392]) pen.fill(polyD([[x - 10, 380], [x, 362], [x + 10, 380], [x + 4, 380], [x + 4, 396], [x - 4, 396], [x - 4, 380]]), NIGHT, 0.35);
    pen.s.text(420, 520, "MOVING CO. · 45 × 45", `font:700 12px ui-monospace,monospace;letter-spacing:1.4px;fill:${NIGHT};opacity:.35`);
  });
  const scl = pen.engrave(polyD(side), KRAFT, [
    { field: quadV(side[0]!, side[1]!, side[2]!, side[3]!), tone: (x, y) => clamp(0.24 + kr(x, y)), width: 2 },
  ], { outline: 0.9, outlineOpacity: 0.4 });
  pen.rim(scl, quadV(side[0]!, side[1]!, side[2]!, side[3]!), (x) => smoothstep(0.7, 1, (x - 556) / 94), 0.9);
  // open flaps
  const flaps: Pt[][] = [
    [[300, 260], [560, 270], [580, 214], [316, 196]],
    [[560, 270], [650, 230], [700, 186], [612, 220]],
    [[300, 260], [390, 214], [338, 176], [252, 222]],
  ];
  flaps.forEach((f, i) => {
    pen.engrave(polyD(f), KRAFT, [
      { field: quadV(f[0]!, f[1]!, f[2]!, f[3]!), tone: (x, y) => clamp([0.7, 0.3, 0.55][i]! + kr(x, y)), width: 2 },
    ], { outline: 0.9 });
  });
  corrugatedEdge(pen, [316, 196], [580, 214], 3, KRAFT);
  corrugatedEdge(pen, [612, 220], [700, 186], 3, KRAFT);
  tape(pen, [420, 262], [436, 330], 22);

  // flannel shirt draped over the box's side
  const shirt: Pt[] = [[520, 268], [600, 246], [650, 262], [664, 330], [640, 420], [610, 470], [578, 430], [560, 360], [530, 330]];
  const sf = folds(pen, 3, 0.9, 3);
  pen.engrave(smoothD(shirt, true, 0.4), FLANNEL, plaidLayers([510, 240, 670, 480], (x, y) => clamp(sf((y - 240) / 240, (x - 510) / 160) * 1.1), FLANNEL, NAVY, 24, -18), { fill: FLANNEL.base, outline: 1 });
  bottleCap(pen, [602, 300], 5, inkOf("#c9ccd3"), { mark: "none" });
  bottleCap(pen, [612, 340], 5, inkOf("#c9ccd3"), { mark: "none" });

  // newspaper stack tied with string, front left
  for (let k = 0; k < 9; k++) {
    const y = 560 - k * 9;
    pen.fill(polyD([[60 + k * 1.5, y], [260 - k, y - 4], [262 - k, y + 6], [58 + k * 1.5, y + 9]]), k % 2 ? NEWS.mid : NEWS.base);
    pen.line(polyline([[60 + k * 1.5, y + 1], [260 - k, y - 3]]), NEWS.line, 0.8, 0.8);
  }
  const top: Pt[] = [[56, 478], [262, 470], [282, 400], [92, 404]];
  const tc = pen.engrave(polyD(top), NEWS, [
    newsprintLayer(pen, quad(add(top[3]!, [8, 22]), add(top[2]!, [-10, 22]), add(top[1]!, [-6, -4]), add(top[0]!, [6, -4])), { cols: 4, color: NIGHT, spacing: 2.8 }),
  ], { fill: NEWS.mid, outline: 1 });
  pen.inClip(tc, () => pen.s.text(104, 420, "THE EVENING SCRAP", `font:900 17px Georgia,serif;fill:${NIGHT};opacity:.8`, "skewX(-8) translate(60 0)"));
  pen.line(polyline([[170, 404], [160, 478], [156, 560]]), STRING, 2.4, 0.95);
  pen.line(polyline([[74, 440], [272, 436]]), STRING, 2.4, 0.95);

  // soda bottles: one standing, one lying
  bottle(pen, [700, 300], [700, 560], 34);
  bottleLying(pen, [560, 572], [760, 556], 30);

  // egg carton front right
  const ec: Pt[] = [[640, 610], [860, 600], [870, 560], [650, 566]];
  pen.engrave(polyD(ec), EGG, [{ field: quad(ec[3]!, ec[2]!, ec[1]!, ec[0]!), tone: () => 0.35, width: 1.6 }], { outline: 0.9 });
  for (let i = 0; i < 6; i++) {
    const c: Pt = [668 + i * 34, 562 - i * 0.6];
    const b = bulge(add(c, [-5, -5]), 18, 16, 0.1);
    pen.engrave(ellipseD(c, 16, 13), EGG, [{ field: rings(c, 1, 16, 1, 13), tone: (x, y) => b(x, y), width: 1.4, spacing: 2.4 }], { outline: 0.8 });
  }

  // crumpled foil ball
  const fcn: Pt = [300, 580];
  const pts: Pt[] = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const r = 46 * (0.82 + pen.rand() * 0.3);
    return [fcn[0] + Math.cos(a) * r, fcn[1] + Math.sin(a) * r * 0.86] as Pt;
  });
  const fb = bulge([280, 560], 56, 50, 0.08);
  const fcl = pen.engrave(polyD(pts), FOIL, [], { fill: FOIL.deep, outline: 1, outlineColor: FOIL.hi });
  pen.inClip(fcl, () => {
    for (let k = 0; k < 40; k++) {
      const a = pen.rand() * Math.PI * 2;
      const d = Math.sqrt(pen.rand()) * 44;
      const p: Pt = [fcn[0] + Math.cos(a) * d, fcn[1] + Math.sin(a) * d * 0.86];
      const facet: Pt[] = Array.from({ length: 4 }, (_, i) => {
        const aa = a + (i / 4) * Math.PI * 2 + pen.rand();
        return [p[0] + Math.cos(aa) * (7 + pen.rand() * 9), p[1] + Math.sin(aa) * (7 + pen.rand() * 9)] as Pt;
      });
      const t = fb(p[0], p[1]);
      pen.fill(polyD(facet), pen.rand() < t ? PAPER : FOIL.mid, 0.25 + t * 0.6);
    }
  });
  // paper towel tubes
  for (const [c, a] of [[[440, 600], 0], [[490, 612], 0.2]] as [Pt, number][]) {
    const l = 70;
    const b: Pt = [c[0] + Math.cos(a) * l, c[1] + Math.sin(a) * l * 0.3];
    pen.engrave(polyD([[c[0], c[1] - 12], [b[0], b[1] - 12], [b[0], b[1] + 12], [c[0], c[1] + 12]]), KRAFT, [
      { field: tubeLong(c, b, 12, 12), tone: (_x, _y, _u, v) => cylinderTone(1 - v), width: 1.6 },
    ], { outline: 0.8 });
    pen.engrave(ellipseD(c, 5, 12), KRAFT, [], { fill: NIGHT, outline: 0.9, outlineColor: KRAFT.hi });
  }
  for (const [x, y, col] of [[380, 620, "#c8463a"], [610, 622, "#3c8a55"], [214, 600, "#d9b44a"]] as [number, number, string][]) {
    bottleCap(pen, [x, y], 11, inkOf(col), { mark: "star", tilt: 0.5 });
  }
  return s.render([0, 0, BIN_W, BIN_H], { title: "A recycling bin's worth of materials" });
}

function bottle(pen: Pen, top: Pt, bottom: Pt, r: number): void {
  const prof = (t: number): number => {
    if (t < 0.1) return lerp(r * 0.28, r * 0.32, t / 0.1);
    if (t < 0.3) return lerp(r * 0.32, r, smoothstep(0.1, 0.3, t));
    return r * (1 + Math.sin(t * 40) * 0.03);
  };
  const pts: Pt[] = [];
  const N = 40;
  for (let i = 0; i <= N; i++) pts.push([top[0] - prof(i / N), lerp(top[1], bottom[1], i / N)]);
  for (let i = N; i >= 0; i--) pts.push([top[0] + prof(i / N), lerp(top[1], bottom[1], i / N)]);
  const clip = pen.engrave(polyD(pts), PET, [
    { field: tubeLong(top, bottom, r, r), tone: (_x, _y, _u, v) => clamp(cylinderTone(v) * 0.55 + (Math.abs(v - 0.28) < 0.05 ? 0.6 : 0)), width: 1.4 },
  ], { fill: `color-mix(in oklab,${PET.color} 18%,${NIGHT})`, outline: 1 });
  pen.inClip(clip, () => {
    const y0 = lerp(top[1], bottom[1], 0.5), y1 = lerp(top[1], bottom[1], 0.68);
    pen.fill(polyD([[top[0] - r - 2, y0], [top[0] + r + 2, y0], [top[0] + r + 2, y1], [top[0] - r - 2, y1]]), "#b0402f", 0.85);
    pen.s.text(top[0] - r * 0.7, (y0 + y1) / 2 + 4, "FIZZ", `font:900 13px Georgia,serif;fill:${PAPER};opacity:.85`);
    pen.line(polyline([[top[0] - r * 0.5, lerp(top[1], bottom[1], 0.32)], [top[0] - r * 0.45, lerp(top[1], bottom[1], 0.95)]]), PAPER, 2.4, 0.55);
  });
  bottleCap(pen, [top[0], top[1] - 4], r * 0.36, inkOf("#3c8a55"), { tilt: 0.45, mark: "none" });
}

function bottleLying(pen: Pen, a: Pt, b: Pt, r: number): void {
  const sp = spineShape((t) => lerpPt(a, b, t), (t) => (t > 0.82 ? lerp(r * 2, r * 0.6, smoothstep(0.82, 0.95, t)) : r * 2), 30);
  const clip = pen.engrave(polyD(sp.pts), PET, [
    { field: sp.along, tone: (_x, _y, _u, v) => clamp(cylinderTone(1 - v) * 0.5 + (Math.abs(v - 0.25) < 0.05 ? 0.6 : 0)), width: 1.4 },
  ], { fill: `color-mix(in oklab,${PET.color} 18%,${NIGHT})`, outline: 1 });
  pen.inClip(clip, () => pen.line(polyline([lerpPt(sp.left(0.05), sp.right(0.05), 0.25), lerpPt(sp.left(0.8), sp.right(0.8), 0.25)]), PAPER, 2.2, 0.5));
  bottleCap(pen, add(b, [6, 0]), r * 0.34, inkOf("#c8463a"), { tilt: 0.9, mark: "none" });
}

// ─── Pattern sheet ───────────────────────────────────────────────────────────

export const PATTERN_W = 900;
export const PATTERN_H = 640;

export function renderPatternSheet(): string {
  const s = new Sheet("pat");
  const pen = new Pen(s, "pattern-sheet");
  const chalk = "#efe6d2";
  // flattened carton, seen from above, slightly rotated
  s.begin({ transform: "rotate(-3 450 320)" });
  const sheet: Pt[] = [[70, 70], [830, 54], [846, 580], [60, 596]];
  pen.fill(polyD(sheet.map((p) => add(p, [10, 14]))), NIGHT, 0.7);
  const sc = pen.engrave(polyD(sheet), KRAFT, [
    { field: quad(sheet[0]!, sheet[1]!, sheet[2]!, sheet[3]!), tone: (x, y) => clamp(0.42 + pen.noise(x * 0.01, y * 0.01) * 0.12), width: 1.3, spacing: 4.2 },
  ], { outline: 1.2 });
  pen.inClip(sc, () => {
    // fold scores of the old box
    pen.line(polyline([[330, 60], [326, 590]]), NIGHT, 2, 0.4);
    pen.line(polyline([[332, 60], [328, 590]]), KRAFT.hi, 0.8, 0.5);
    // helmet net: a cross of five squares
    const u = 92;
    const o: Pt = [400, 120];
    const sq = (cx: number, cy: number): Pt[] => [[o[0] + cx * u, o[1] + cy * u], [o[0] + (cx + 1) * u, o[1] + cy * u], [o[0] + (cx + 1) * u, o[1] + (cy + 1) * u], [o[0] + cx * u, o[1] + (cy + 1) * u]];
    const cells: [number, number][] = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [3, 1]];
    for (const [cx, cy] of cells) pen.fill(polyD(sq(cx, cy)), chalk, 0.035);
    // outer cut line (dashed), inner folds (dotted)
    const outline: Pt[] = [[1, 0], [2, 0], [2, 1], [4, 1], [4, 2], [2, 2], [2, 3], [1, 3], [1, 2], [0, 2], [0, 1], [1, 1]].map(([x, y]) => [o[0] + x! * u, o[1] + y! * u] as Pt);
    pen.line(polyD(outline), chalk, 2, 0.85, { dash: "10 6" });
    for (const [a, b] of [[[1, 1], [2, 1]], [[1, 2], [2, 2]], [[1, 1], [1, 2]], [[2, 1], [2, 2]], [[3, 1], [3, 2]]] as [Pt, Pt][]) {
      pen.line(polyline([[o[0] + a[0] * u, o[1] + a[1] * u], [o[0] + b[0] * u, o[1] + b[1] * u]]), chalk, 1.6, 0.7, { dash: "2 5" });
    }
    // visor window, hatched to show it's cut away
    const vx = o[0] + 1.2 * u, vy = o[1] + 1.3 * u;
    pen.line(polyD([[vx, vy], [vx + 0.6 * u, vy], [vx + 0.6 * u, vy + 0.28 * u], [vx, vy + 0.28 * u]]), chalk, 1.8, 0.85);
    pen.s.path(pen.hatchD({ field: linear([vx, vy, vx + 0.6 * u, vy + 0.28 * u], 45), tone: () => 0.8, width: 1, spacing: 5 }), { fill: chalk, opacity: 0.55 });
    pen.s.text(o[0] + 1.5 * u, o[1] + 0.55 * u, "TOP", `font:italic 15px Georgia,serif;text-anchor:middle;fill:${chalk};opacity:.8`);
    pen.s.text(o[0] + 1.5 * u, o[1] + 1.82 * u, "FRONT · visor", `font:italic 14px Georgia,serif;text-anchor:middle;fill:${chalk};opacity:.8`);
    pen.s.text(o[0] + 0.5 * u, o[1] + 1.55 * u, "L", `font:italic 15px Georgia,serif;text-anchor:middle;fill:${chalk};opacity:.8`);
    pen.s.text(o[0] + 2.5 * u, o[1] + 1.55 * u, "R", `font:italic 15px Georgia,serif;text-anchor:middle;fill:${chalk};opacity:.8`);
    pen.s.text(o[0] + 3.5 * u, o[1] + 1.55 * u, "BACK", `font:italic 14px Georgia,serif;text-anchor:middle;fill:${chalk};opacity:.8`);
    // dimension line
    const dy = o[1] + 3.25 * u;
    pen.line(polyline([[o[0] + u, dy], [o[0] + 2 * u, dy]]), chalk, 1.2, 0.8);
    pen.line(polyline([[o[0] + u, dy - 6], [o[0] + u, dy + 6]]), chalk, 1.2, 0.8);
    pen.line(polyline([[o[0] + 2 * u, dy - 6], [o[0] + 2 * u, dy + 6]]), chalk, 1.2, 0.8);
    pen.s.text(o[0] + 1.5 * u, dy + 18, "head 56 + 4 ease = 15 cm", `font:italic 13px Georgia,serif;text-anchor:middle;fill:${chalk};opacity:.75`);
    // a sleeve piece on the left panel
    const sl: Pt[] = [[110, 150], [290, 130], [300, 420], [130, 440]];
    pen.line(smoothD(sl, true, 0.1), chalk, 1.8, 0.8, { dash: "10 6" });
    pen.line(polyline([[200, 180], [210, 400]]), chalk, 1.3, 0.75);
    pen.fill(polyD([[194, 186], [200, 170], [206, 186]]), chalk, 0.75);
    pen.fill(polyD([[204, 394], [210, 410], [216, 394]]), chalk, 0.75);
    pen.s.text(150, 480, "ARM TUBE · cut 2", `font:italic 15px Georgia,serif;fill:${chalk};opacity:.8`);
  });
  s.end();
  // steel ruler along the bottom
  const ru: Pt[] = [[90, 560], [700, 548], [702, 584], [92, 596]];
  const rc = pen.engrave(polyD(ru), inkOf("#b9bec8"), [{ field: quad(ru[0]!, ru[1]!, ru[2]!, ru[3]!), tone: (_x, _y, _u, v) => clamp(0.85 - v * 0.6), width: 1.4, spacing: 2.6 }], { outline: 1 });
  pen.inClip(rc, () => {
    for (let i = 0; i <= 60; i++) {
      const p = lerpPt(ru[0]!, ru[1]!, i / 60);
      pen.line(polyline([p, add(p, [0, i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5])]), NIGHT, 0.9, 0.8);
      if (i % 10 === 0) pen.s.text(p[0] + 3, p[1] + 26, String(i / 2), `font:700 10px ui-monospace,monospace;fill:${NIGHT};opacity:.8`);
    }
  });
  // pencil and a bottle-cap weight
  const pc: Pt = [760, 470];
  pen.fill(polyD([add(pc, [-10, -150]), add(pc, [6, -150]), add(pc, [6, 30]), add(pc, [-10, 30])]), inkOf("#3e6e4a").base);
  pen.engrave(polyD([add(pc, [-10, -150]), add(pc, [6, -150]), add(pc, [6, 30]), add(pc, [-10, 30])]), inkOf("#3e6e4a"), [{ field: linear([pc[0] - 10, pc[1] - 150, pc[0] + 6, pc[1] + 30], 90), tone: (x) => clamp(0.9 - (x - pc[0] + 10) / 14), width: 1.4, spacing: 2.4 }], { outline: 0.8 });
  pen.fill(polyD([add(pc, [-10, 30]), add(pc, [-2, 56]), add(pc, [6, 30])]), "#d8b98a");
  bottleCap(pen, [790, 140], 18, inkOf("#c8463a"), { mark: "star", tilt: 1 });
  // chalk dust
  pen.dots([360, 100, 780, 460], 500, (x, y) => clamp(0.3 * (1 - Math.hypot(x - 560, y - 280) / 300)), chalk, 1, 0.3);
  return s.render([0, 0, PATTERN_W, PATTERN_H], { title: "A cutting pattern chalked on cardboard" });
}

// ─── Specimen jars: the three models ─────────────────────────────────────────

// The page shows the jars at 1200×450; the empty sky above the lids (y < 110) is cut off,
// so the <img> and the inlined, animated copy (LiveJars) line up without any cropping.
export const JARS_W = 1200;
export const JARS_H = 450;
const JARS_TOP = 110;

/**
 * Three specimen jars on a shelf. The moving parts carry classes for the landing page's
 * animation (globals.css, `.jars-live`): `jar-liquid` sloshes, `jar-ripple` drifts,
 * `jar-bubble` rises (its timing and `--rise` distance inline) and `jar-specimen` floats.
 * As a plain image nothing moves.
 */
export function renderJars(): string {
  const s = new Sheet("jar");
  const pen = new Pen(s, "jars");
  // shelf
  const shelf: Pt[] = [[20, 470], [1180, 470], [1180, 500], [20, 500]];
  pen.engrave(polyD(shelf), WOOD, [{ field: linear([20, 470, 1180, 500], 0), tone: (x) => clamp(0.6 - Math.abs(x - 600) / 1600 + pen.noise(x * 0.02, 1) * 0.15), width: 1.8, spacing: 2.6, breaks: 0.2 }], { outline: 1 });
  pen.fill(polyD([[20, 500], [1180, 500], [1160, 530], [40, 530]]), "#0f0c0a");
  const centers: Pt[] = [[220, 470], [600, 470], [980, 470]];
  centers.forEach((c, i) => jar(pen, c, i));
  return s.render([0, JARS_TOP, JARS_W, JARS_H], { title: "Three specimen jars on a shelf" });
}

function jar(pen: Pen, base: Pt, kind: number): void {
  const w = 120, h = 280;
  const x0 = base[0] - w, x1 = base[0] + w, top = base[1] - h;
  const glass = inkOf("#a9c4bd");
  const liquid = inkOf(["#7fa08a", "#8a7fa0", "#a08a6e"][kind]!);
  pen.fill(ellipseD([base[0] + 14, base[1] + 4], w * 1.05, 16), NIGHT, 0.7);
  const body = `M${x0} ${top + 30}Q${x0} ${top + 10} ${x0 + 20} ${top + 6}L${x1 - 20} ${top + 6}Q${x1} ${top + 10} ${x1} ${top + 30}L${x1} ${base[1] - 14}Q${x1} ${base[1]} ${base[0]} ${base[1] + 6}Q${x0} ${base[1]} ${x0} ${base[1] - 14}z`;
  pen.fill(body, `color-mix(in oklab,${glass.color} 10%,${NIGHT})`);
  const clip = pen.s.clip(body);
  // Animation timing is derived from the jar and bubble index (not pen.rand), so the drawing
  // itself is unchanged; each jar runs out of step with the others.
  const lag = (n: number) => `${(n % 7) * 0.45 + kind * 0.9}s`;
  pen.inClip(clip, () => {
    // liquid: drawn past the walls and below the floor, so it can tilt without gaps (the jar clips it)
    const ly = top + 70;
    pen.s.begin({ className: "jar-liquid", style: `animation-delay:${lag(0)}` });
    pen.fill(`M${x0 - 30} ${ly}L${x0} ${ly}Q${base[0]} ${ly + 10} ${x1} ${ly}L${x1 + 30} ${ly}V${base[1] + 40}H${x0 - 30}z`, liquid.deep, 0.9);
    pen.s.path(pen.hatchD({ field: linear([x0 - 12, ly, x1 + 12, base[1] + 20], 0), tone: (x, y) => clamp(0.25 + (1 - Math.abs(x - base[0]) / w) * 0.25 - (y - ly) / 900), width: 1.4, spacing: 3.2 }), { fill: liquid.line, opacity: 0.6 });
    pen.line(`M${x0} ${ly}Q${base[0]} ${ly + 10} ${x1} ${ly}`, liquid.hi, 1.4, 0.8);
    // light ripples just under the surface
    for (let k = 0; k < 3; k++) {
      const rx = base[0] + [-46, 22, -8][k]!, ry = ly + [9, 16, 26][k]!, half = [34, 26, 18][k]!;
      pen.s.group({ className: "jar-ripple", style: `animation-delay:${lag(k * 3 + 1)}` }, () => {
        pen.line(`M${rx - half} ${ry}Q${rx} ${ry + 2.5} ${rx + half} ${ry}`, liquid.hi, 1, 0.45);
      });
    }
    pen.s.end();
    // bubbles, each rising to just under the surface
    for (let k = 0; k < 14; k++) {
      const p: Pt = [lerp(x0 + 20, x1 - 20, pen.rand()), lerp(ly + 20, base[1] - 20, pen.rand())];
      const rise = Math.round(ly + 14 - p[1]);
      const style = `--rise:${rise}px;--drift:${((k * 5) % 9) - 4}px;animation-duration:${(2.6 + -rise / 45).toFixed(1)}s;animation-delay:${lag(k * 3)}`;
      pen.s.group({ className: "jar-bubble", style }, () => pen.line(ellipseD(p, 1.5 + pen.rand() * 3, 1.5 + pen.rand() * 3), PAPER, 0.7, 0.5));
    }
    pen.s.group({ className: "jar-specimen", style: `animation-delay:${lag(2)}` }, () => {
      if (kind === 0) eye(pen, [base[0], base[1] - 120]);
      if (kind === 1) quill(pen, [base[0], base[1] - 120]);
      if (kind === 2) brush(pen, [base[0], base[1] - 120]);
    });
    // glass highlights
    pen.line(polyline([[x0 + 22, top + 40], [x0 + 22, base[1] - 30]]), PAPER, 5, 0.25);
    pen.line(polyline([[x0 + 34, top + 50], [x0 + 34, base[1] - 60]]), PAPER, 1.2, 0.4);
    pen.line(polyline([[x1 - 18, top + 40], [x1 - 18, base[1] - 40]]), "#ff9a4a", 2, 0.35);
  });
  pen.line(body, glass.line, 1.4, 0.75);
  // lid: a big bottle cap
  pen.engrave(`M${x0 + 8} ${top + 8}L${x1 - 8} ${top + 8}L${x1 - 8} ${top - 26}L${x0 + 8} ${top - 26}z`, inkOf("#8a8478"), [
    { field: linear([x0, top - 26, x1, top + 8], 90), tone: (x) => cylinderTone((x - x0) / (2 * w)) * 0.9, width: 2, spacing: 3.2 },
  ], { outline: 1 });
  pen.engrave(ellipseD([base[0], top - 26], w - 8, 12), inkOf("#8a8478"), [{ field: rings([base[0], top - 26], 4, w - 8, 1, 12), tone: () => 0.6, width: 1.2, spacing: 3 }], { outline: 1 });
  // paper label tied on with string
  const lx = base[0] - 70, ly = base[1] - 64;
  const lab: Pt[] = [[lx, ly], [lx + 140, ly - 4], [lx + 142, ly + 44], [lx + 2, ly + 48]];
  pen.engrave(polyD(lab), NEWS, [{ field: quad(lab[0]!, lab[1]!, lab[2]!, lab[3]!), tone: () => 0.3, width: 0.7, spacing: 3, color: NEWS.hi }], { fill: NEWS.mid, outline: 0.9 });
  pen.s.text(lx + 12, ly + 20, `Fig. ${kind + 1}`, `font:italic 15px Georgia,serif;fill:${NIGHT};opacity:.85`);
  pen.s.text(lx + 12, ly + 38, ["the eye", "the hand", "the brush"][kind]!, `font:700 12px ui-monospace,monospace;letter-spacing:1px;fill:${NIGHT};opacity:.7`);
}

function eye(pen: Pen, c: Pt): void {
  const r = 52;
  const b = bulge([c[0] - 14, c[1] - 16], r * 1.2, r * 1.2, 0.2);
  pen.engrave(ellipseD(c, r, r), inkOf("#e8e0cc"), [{ field: rings(c, 1, r, 1, r), tone: (x, y) => b(x, y), width: 2, spacing: 2.8 }], { outline: 1 });
  // veins
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + 0.3;
    const p0: Pt = [c[0] + Math.cos(a) * r * 0.95, c[1] + Math.sin(a) * r * 0.95];
    const p1: Pt = [c[0] + Math.cos(a + 0.3) * r * 0.45, c[1] + Math.sin(a + 0.3) * r * 0.45];
    pen.line(smoothD([p0, lerpPt(p0, p1, 0.5), p1], false), "#b9473c", 0.9, 0.7);
  }
  const ic: Pt = [c[0] + 10, c[1] + 6];
  pen.engrave(ellipseD(ic, 24, 22), inkOf("#5f8f9a"), [
    { field: { map: (u, v) => [ic[0] + Math.cos(v * Math.PI * 2) * lerp(8, 24, u), ic[1] + Math.sin(v * Math.PI * 2) * lerp(8, 22, u)], lenU: 16, lenV: 140 }, tone: (x, y) => clamp(0.8 - Math.hypot(x - ic[0] + 6, y - ic[1] + 6) / 40), width: 1.6, spacing: 3 },
  ], { outline: 1.2, outlineColor: NIGHT, outlineOpacity: 0.8 });
  pen.fill(ellipseD(ic, 9, 9), NIGHT);
  pen.fill(ellipseD([ic[0] - 7, ic[1] - 8], 4, 3), PAPER, 0.95);
}

function quill(pen: Pen, c: Pt): void {
  // a coiled tape measure with a pen nib standing in it
  for (let k = 0; k < 5; k++) pen.line(ellipseD([c[0], c[1] + 70], 60 - k * 8, 16 - k * 2), "#d9b44a", 5, 0.9 - k * 0.1);
  const nib = spineShape((t) => qbez([c[0] - 20, c[1] - 90], [c[0] - 2, c[1]], [c[0] + 4, c[1] + 64], t), (t) => (t < 0.7 ? 14 : lerp(14, 1, (t - 0.7) / 0.3)), 20);
  pen.engrave(polyD(nib.pts), inkOf("#c9a24a"), [{ field: nib.along, tone: (_x, _y, _u, v) => cylinderTone(v) * 0.9, width: 1.5, spacing: 2.4 }], { outline: 1 });
  pen.line(polyline([nib.left(0.75).map((v, i) => lerp(v, nib.right(0.75)[i]!, 0.5)) as Pt, lerpPt(nib.left(1), nib.right(1), 0.5)]), NIGHT, 1.2, 0.9);
  pen.fill(ellipseD(lerpPt(nib.left(0.72), nib.right(0.72), 0.5), 2.6, 2.6), NIGHT);
}

function brush(pen: Pen, c: Pt): void {
  const handle = spineShape((t) => lerpPt([c[0] + 30, c[1] - 120], [c[0] - 6, c[1] + 40], t), (t) => lerp(10, 14, t), 12);
  pen.engrave(polyD(handle.pts), inkOf("#b0402f"), [{ field: handle.along, tone: (_x, _y, _u, v) => cylinderTone(v), width: 1.6, spacing: 2.4 }], { outline: 1 });
  const fer = spineShape((t) => lerpPt([c[0] - 6, c[1] + 40], [c[0] - 10, c[1] + 64], t), () => 16, 4);
  pen.engrave(polyD(fer.pts), inkOf("#c9ccd3"), [{ field: fer.along, tone: (_x, _y, _u, v) => cylinderTone(v), width: 1.6, spacing: 2.2 }], { outline: 1 });
  const tuft = spineShape((t) => qbez([c[0] - 10, c[1] + 64], [c[0] - 14, c[1] + 84], [c[0] - 8, c[1] + 100], t), (t) => 16 * Math.sin(Math.PI * Math.min(1, 0.5 + t * 0.6)), 10);
  pen.fill(polyD(tuft.pts), "#e8792b");
  pen.line(polyD(tuft.pts), "#ffb46a", 1, 0.8);
  // a ribbon of paint curling up through the liquid
  pen.line(smoothD([[c[0] - 8, c[1] + 100], [c[0] + 30, c[1] + 70], [c[0] - 20, c[1] + 20], [c[0] + 26, c[1] - 30], [c[0] - 10, c[1] - 80]], false), "#e8792b", 3, 0.5);
}
