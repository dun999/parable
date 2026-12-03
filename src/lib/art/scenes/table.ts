/**
 * The hero's work table, drawn straight from above: a slice of an old tree trunk with
 * craft clutter on it. The client squashes and rotates it, so it carries no directional
 * light; light is added as a fixed overlay on screen.
 */
import { ellipseD, linear, polyD, polyline, rings, smoothD, spokes } from "@/lib/art/core/engrave";
import { NIGHT, PAPER, inkOf } from "@/lib/art/core/ink";
import { type Pt, add, clamp, lerp, lerpPt, rad, smoothstep } from "@/lib/art/core/math";
import { bottleCap, stitches, tape } from "@/lib/art/core/materials";
import { Pen } from "@/lib/art/core/pen";
import { Sheet } from "@/lib/art/core/svg";
import { spineShape } from "@/lib/art/parts/shared";

export const TABLE_SIZE = 1000;
const C: Pt = [500, 500];
const R = 486;

const WOOD = inkOf("#a07a52");
const BARK = inkOf("#5e4a3a");
const TAPE_Y = inkOf("#d9b44a");
const STEEL = inkOf("#b9bec8");
const PAPERI = inkOf("#d9cfb6");
const CHALK = "#e8e2d4";

/** Disc-local polar → px. φ = 0 points at the viewer (bottom of the drawing). */
export function onDisc(r: number, phiDeg: number): Pt {
  const a = rad(phiDeg);
  return [C[0] + Math.sin(a) * r * R, C[1] + Math.cos(a) * r * R];
}

export function renderTableTop(): string {
  const s = new Sheet("tbl");
  const pen = new Pen(s, "table-top");
  pen.spacing = 3.2;

  // Bark ring with a ragged edge.
  const edge: Pt[] = [];
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    const r = R * (0.985 + pen.noise(Math.cos(a) * 3, Math.sin(a) * 3) * 0.03);
    edge.push([C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]);
  }
  const barkD = polyD(edge);
  const barkClip = pen.engrave(barkD, BARK, [
    { field: spokes(C, R * 0.9, R, 0, 360), tone: (x, y) => clamp(0.45 + pen.noise(x * 0.06, y * 0.06) * 0.5), width: 2.6, spacing: 3.4, step: 2 },
  ], { fill: BARK.deep });
  void barkClip;

  // Sapwood + heartwood.
  const woodR = R * 0.925;
  const woodD = ellipseD(C, woodR, woodR);
  const warpR = (x: number, y: number) => {
    const dx = x - C[0], dy = y - C[1];
    const r = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx);
    return r + pen.noise(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6) * 16 + pen.noise(Math.cos(a) * 5, Math.sin(a) * 5) * 4;
  };
  const clip = pen.engrave(woodD, WOOD, [
    {
      field: rings(C, 6, woodR, 6, woodR),
      spacing: 3.1,
      width: 2.1,
      step: 4,
      wobble: 0.6,
      tone: (x, y) => {
        const r = warpR(x, y) / woodR;
        // growth rings: latewood bands every ~2.6% of the radius, varying year to year
        const ring = Math.sin(r * 240 + pen.noise(r * 8, 1) * 3);
        const band = smoothstep(0.55, 1, ring) * 0.55;
        const sap = smoothstep(0.86, 0.95, r) * 0.25;
        return clamp(0.32 + band + sap + pen.noise(x * 0.01, y * 0.01) * 0.12);
      },
    },
  ], { fill: WOOD.base });

  pen.inClip(clip, () => {
    // radial drying checks
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + pen.rand() * 0.6;
      const r0 = R * (0.05 + pen.rand() * 0.15);
      const r1 = R * (0.35 + pen.rand() * 0.45);
      const crack = spineShape((t) => {
        const r = lerp(r0, r1, t);
        const aa = a + pen.noise(t * 4, k) * 0.05;
        return [C[0] + Math.cos(aa) * r, C[1] + Math.sin(aa) * r];
      }, (t) => 5 * Math.sin(Math.PI * Math.pow(t, 0.7)) + 0.3, 20);
      pen.fill(polyD(crack.pts), NIGHT, 0.9);
      pen.line(polyline(Array.from({ length: 10 }, (_, i) => crack.left(i / 9))), WOOD.hi, 0.8, 0.7);
    }
    // the pith
    pen.fill(ellipseD(C, 7, 6), NIGHT, 0.7);
    // knife scores and old glue rings
    for (let k = 0; k < 14; k++) {
      const p = onDisc(0.2 + pen.rand() * 0.7, pen.rand() * 360);
      const a = pen.rand() * Math.PI;
      const l = 14 + pen.rand() * 40;
      pen.line(polyline([add(p, [Math.cos(a) * -l / 2, Math.sin(a) * -l / 2]), add(p, [Math.cos(a) * l / 2, Math.sin(a) * l / 2])]), NIGHT, 0.9, 0.6);
    }
    for (let k = 0; k < 3; k++) {
      const p = onDisc(0.3 + pen.rand() * 0.5, 40 + k * 120);
      pen.line(ellipseD(p, 30 + k * 6, 30 + k * 6), NIGHT, 2.2, 0.25);
    }
  });
  // carved initials and the year near the rim
  const initials = onDisc(0.84, 150);
  s.text(initials[0], initials[1], "P · 2026", `font:italic 700 20px Georgia,serif;fill:${NIGHT};opacity:.5`, `rotate(-30 ${initials[0]} ${initials[1]})`);

  // ── Clutter on the table (figure spots are kept clear) ──────────────────
  tapeMeasure(pen);
  patternPiece(pen, onDisc(0.3, 52), -18);
  scissors(pen, onDisc(0.8, 158), 38);
  tapeRoll(pen, onDisc(0.78, 232));
  pencil(pen, onDisc(0.5, 244), 64);
  spool(pen, onDisc(0.84, 335));
  newspaperScrap(pen, onDisc(0.74, 192), 24);
  foilBall(pen, onDisc(0.32, 322));
  chalkMarks(pen);
  for (const [r, phi] of [[0.2, 140], [0.86, 300], [0.92, 74], [0.18, 250], [0.66, 208]] as [number, number][]) {
    bottleCap(pen, onDisc(r, phi), 13, inkOf(pen.rand() < 0.5 ? "#c8463a" : "#3c8a55"), { mark: pen.rand() < 0.5 ? "star" : "ring", tilt: 1 });
  }
  for (let i = 0; i < 9; i++) pin(pen, onDisc(0.15 + pen.rand() * 0.8, pen.rand() * 360), pen.rand() * 360);
  // loose thread curling from the spool
  const thread: Pt[] = [];
  const sp = onDisc(0.84, 335);
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    thread.push([lerp(sp[0], sp[0] + 210, t) + Math.sin(t * 13) * 26 * t, lerp(sp[1], sp[1] + 60, t) + Math.cos(t * 11) * 22 * t]);
  }
  pen.line(smoothD(thread, false), "#b9473c", 1.5, 0.95);
  return s.render([0, 0, TABLE_SIZE, TABLE_SIZE], { title: "Work table" });
}

function tapeMeasure(pen: Pen): void {
  // a tailor's tape curling around the rim, numbers and ticks
  const path = (t: number): Pt => {
    const phi = lerp(12, 96, t);
    const r = 0.82 + Math.sin(t * Math.PI * 1.5) * 0.06;
    return onDisc(r, phi);
  };
  const band = spineShape(path, () => 22, 60);
  const clip = pen.engrave(polyD(band.pts), TAPE_Y, [
    { field: band.across, tone: () => 0.7, width: 0.6, spacing: 2.6, color: TAPE_Y.hi, opacity: 0.4 },
  ], { fill: TAPE_Y.mid, outline: 1, outlineColor: TAPE_Y.line });
  pen.inClip(clip, () => {
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const a = band.left(t), b = band.right(t);
      const major = i % 10 === 0;
      pen.line(polyline([a, lerpPt(a, b, major ? 0.45 : i % 5 === 0 ? 0.3 : 0.18)]), NIGHT, major ? 1.3 : 0.7, 0.85);
      if (major) {
        const p = lerpPt(a, b, 0.7);
        const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90;
        pen.s.text(p[0], p[1], String(30 + i / 10), `font:700 9px Georgia,serif;text-anchor:middle;fill:${NIGHT};opacity:.8`, `rotate(${ang.toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)})`);
      }
    }
  });
  // metal tip
  const e = path(1);
  pen.fill(ellipseD(e, 12, 12), STEEL.mid);
  pen.line(ellipseD(e, 12, 12), STEEL.hi, 1, 0.9);
}

function patternPiece(pen: Pen, c: Pt, rot: number): void {
  pen.s.begin({ transform: `rotate(${rot} ${c[0]} ${c[1]})` });
  const pts: Pt[] = [
    [c[0] - 110, c[1] - 60], [c[0] - 30, c[1] - 84], [c[0] + 46, c[1] - 78], [c[0] + 112, c[1] - 40],
    [c[0] + 100, c[1] + 70], [c[0] - 96, c[1] + 76],
  ];
  pen.fill(polyD(pts.map((p) => add(p, [6, 7]))), NIGHT, 0.5);
  const clip = pen.engrave(smoothD(pts, true, 0.15), PAPERI, [
    { field: linear([c[0] - 120, c[1] - 90, c[0] + 120, c[1] + 80], 0), tone: () => 0.35, width: 0.7, spacing: 3, color: PAPERI.hi, opacity: 0.5 },
  ], { fill: PAPERI.mid, outline: 1 });
  pen.inClip(clip, () => {
    // dashed cutting line inset, notches, grainline
    const inset = pts.map((p) => lerpPt(p, c, 0.1));
    pen.line(smoothD(inset, true, 0.15), NIGHT, 1.3, 0.85, { dash: "7 5" });
    pen.line(polyline([[c[0] - 60, c[1] + 8], [c[0] + 60, c[1] + 8]]), NIGHT, 1.2, 0.85);
    pen.fill(polyD([[c[0] + 60, c[1] + 3], [c[0] + 72, c[1] + 8], [c[0] + 60, c[1] + 13]]), NIGHT, 0.85);
    pen.fill(polyD([[c[0] - 60, c[1] + 3], [c[0] - 72, c[1] + 8], [c[0] - 60, c[1] + 13]]), NIGHT, 0.85);
    pen.s.text(c[0], c[1] - 22, "SLEEVE · CUT 2", `font:700 15px Georgia,serif;text-anchor:middle;letter-spacing:1px;fill:${NIGHT};opacity:.8`);
    pen.s.text(c[0], c[1] + 34, "fold line ↓  · 38 cm", `font:italic 12px Georgia,serif;text-anchor:middle;fill:${NIGHT};opacity:.7`);
  });
  pen.s.end();
}

function scissors(pen: Pen, c: Pt, rot: number): void {
  pen.s.begin({ transform: `rotate(${rot} ${c[0]} ${c[1]})` });
  pen.fill(ellipseD(add(c, [8, 10]), 90, 26), NIGHT, 0.45);
  for (const dir of [-1, 1]) {
    const blade: Pt[] = [add(c, [0, -4 * dir]), add(c, [120, -18 * dir]), add(c, [128, -12 * dir]), add(c, [4, 6 * dir])];
    pen.engrave(polyD(blade), STEEL, [
      { field: linear([c[0], c[1] - 20, c[0] + 130, c[1] + 20], 4 * dir), tone: (x) => clamp(0.9 - (x - c[0]) / 220), width: 1.6, spacing: 2.4 },
    ], { outline: 0.9, outlineColor: STEEL.hi });
    const ring = add(c, [-44, 24 * dir]);
    pen.fill(ellipseD(ring, 30, 20), "#2a2630");
    pen.fill(ellipseD(ring, 20, 12), WOOD.base);
    pen.line(ellipseD(ring, 30, 20), "#544c5a", 2, 0.9);
    pen.line(`M${ring[0] - 24} ${ring[1] - 8}a28 18 0 0 1 30 -10`, PAPER, 1.2, 0.5);
    pen.fill(polyD([add(c, [-18, 10 * dir]), add(c, [0, 4 * dir]), add(c, [0, -4 * dir]), add(c, [-20, 0])]), "#2a2630");
  }
  pen.fill(ellipseD(c, 6, 6), STEEL.hi);
  pen.s.end();
}

function tapeRoll(pen: Pen, c: Pt): void {
  pen.fill(ellipseD(add(c, [6, 8]), 64, 64), NIGHT, 0.45);
  pen.engrave(ellipseD(c, 62, 62), PAPERI, [
    { field: rings(c, 34, 62, 34, 62), tone: (x, y) => clamp(0.45 + Math.sin(Math.hypot(x - c[0], y - c[1]) * 0.9) * 0.2), width: 1.5, spacing: 2.4 },
  ], { fill: `color-mix(in oklab,#d9c9a0 45%,${NIGHT})`, outline: 1 });
  pen.fill(ellipseD(c, 34, 34), WOOD.base);
  pen.engrave(ellipseD(c, 34, 34), inkOf("#8a6a44"), [{ field: rings(c, 26, 34, 26, 34), tone: () => 0.6, width: 1.4, spacing: 2.6 }], { fill: "none", outline: 1 });
  pen.fill(ellipseD(c, 26, 26), NIGHT, 0.85);
  tape(pen, add(c, [50, 30]), add(c, [130, 80]), 26);
}

function pencil(pen: Pen, c: Pt, rot: number): void {
  pen.s.begin({ transform: `rotate(${rot} ${c[0]} ${c[1]})` });
  pen.fill(polyD([add(c, [-110, 10]), add(c, [110, 10]), add(c, [110, 18]), add(c, [-110, 18])]), NIGHT, 0.45);
  const body: Pt[] = [add(c, [-96, -7]), add(c, [86, -7]), add(c, [86, 7]), add(c, [-96, 7])];
  pen.engrave(polyD(body), inkOf("#3e6e4a"), [{ field: linear([c[0] - 96, c[1] - 7, c[0] + 86, c[1] + 7], 0), tone: (_x, y) => clamp(0.9 - (y - c[1] + 7) / 12), width: 1.6, spacing: 2.4 }], { outline: 0.8 });
  pen.fill(polyD([add(c, [86, -7]), add(c, [112, 0]), add(c, [86, 7])]), "#d8b98a");
  pen.fill(polyD([add(c, [104, -2]), add(c, [112, 0]), add(c, [104, 2])]), "#2a2630");
  pen.fill(polyD([add(c, [-110, -7]), add(c, [-96, -7]), add(c, [-96, 7]), add(c, [-110, 7])]), "#c97a6a");
  pen.line(polyline([add(c, [-97, -7]), add(c, [-97, 7])]), STEEL.hi, 2.4, 0.9);
  pen.s.text(c[0] - 40, c[1] + 3, "HB · No. 2", `font:700 8px Georgia,serif;fill:${PAPER};opacity:.7`);
  pen.s.end();
}

function spool(pen: Pen, c: Pt): void {
  pen.fill(ellipseD(add(c, [5, 7]), 44, 44), NIGHT, 0.45);
  pen.engrave(ellipseD(c, 42, 42), WOOD, [{ field: rings(c, 30, 42, 30, 42), tone: () => 0.75, width: 1.6, spacing: 2.6 }], { outline: 1 });
  pen.engrave(ellipseD(c, 30, 30), inkOf("#b9473c"), [{ field: rings(c, 9, 30, 9, 30), tone: (x, y) => clamp(0.6 + Math.sin(Math.atan2(y - c[1], x - c[0]) * 3) * 0.2), width: 1.8, spacing: 2.1 }], { outline: 0.8 });
  pen.fill(ellipseD(c, 7, 7), NIGHT);
  // needle stuck through the thread
  pen.line(polyline([add(c, [-40, -52]), add(c, [24, 20])]), STEEL.hi, 2, 0.95);
  pen.line(ellipseD(add(c, [-37, -49]), 2.4, 1.2), NIGHT, 0.8, 0.9);
}

function newspaperScrap(pen: Pen, c: Pt, rot: number): void {
  pen.s.begin({ transform: `rotate(${rot} ${c[0]} ${c[1]})` });
  const pts: Pt[] = [add(c, [-80, -56]), add(c, [78, -50]), add(c, [84, 10]), add(c, [60, 30]), add(c, [72, 58]), add(c, [-76, 54]), add(c, [-84, 0])];
  pen.fill(polyD(pts.map((p) => add(p, [5, 6]))), NIGHT, 0.45);
  const clip = pen.engrave(polyD(pts), PAPERI, [], { fill: PAPERI.mid, outline: 0.9 });
  pen.inClip(clip, () => {
    pen.s.text(c[0] - 70, c[1] - 30, "THE EVENING SCRAP", `font:900 17px Georgia,serif;letter-spacing:.4px;fill:${NIGHT};opacity:.82`);
    pen.line(polyline([add(c, [-72, -22]), add(c, [76, -20])]), NIGHT, 1, 0.7);
    for (let col = 0; col < 3; col++) {
      for (let ln = 0; ln < 11; ln++) {
        const y = c[1] - 12 + ln * 6;
        const x0 = c[0] - 72 + col * 50;
        let x = x0;
        while (x < x0 + 44) {
          const w = 4 + pen.rand() * 10;
          pen.line(polyline([[x, y], [Math.min(x0 + 44, x + w), y]]), NIGHT, 1.6, 0.55);
          x += w + 2.5;
        }
      }
    }
  });
  pen.s.end();
}

function foilBall(pen: Pen, c: Pt): void {
  pen.fill(ellipseD(add(c, [6, 8]), 38, 34), NIGHT, 0.5);
  const pts: Pt[] = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const r = 34 * (0.85 + pen.rand() * 0.25);
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r] as Pt;
  });
  const clip = pen.engrave(polyD(pts), STEEL, [], { fill: STEEL.base, outline: 1, outlineColor: STEEL.hi });
  pen.inClip(clip, () => {
    for (let k = 0; k < 22; k++) {
      const a = pen.rand() * Math.PI * 2;
      const d = pen.rand() * 30;
      const p: Pt = [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d];
      const facet: Pt[] = Array.from({ length: 4 }, (_, i) => {
        const aa = a + (i / 4) * Math.PI * 2 + pen.rand();
        return [p[0] + Math.cos(aa) * (6 + pen.rand() * 8), p[1] + Math.sin(aa) * (6 + pen.rand() * 8)] as Pt;
      });
      pen.fill(polyD(facet), pen.rand() < 0.4 ? PAPER : STEEL.mid, 0.35 + pen.rand() * 0.5);
    }
  });
}

function pin(pen: Pen, c: Pt, rotDeg: number): void {
  const a = rad(rotDeg);
  const e: Pt = [c[0] + Math.cos(a) * 26, c[1] + Math.sin(a) * 26];
  pen.line(polyline([c, e]), STEEL.hi, 1.1, 0.9);
  pen.fill(ellipseD(c, 4, 4), pen.rand() < 0.5 ? "#c8463a" : "#d9b44a");
}

function chalkMarks(pen: Pen): void {
  // tailor's chalk: a cross, a measurement, a curve
  const p = onDisc(0.55, 140);
  pen.line(polyline([add(p, [-14, -14]), add(p, [14, 14])]), CHALK, 2.4, 0.45);
  pen.line(polyline([add(p, [-14, 14]), add(p, [14, -14])]), CHALK, 2.4, 0.45);
  const q = onDisc(0.6, 290);
  pen.s.text(q[0], q[1], "chest 84", `font:italic 18px Georgia,serif;fill:${CHALK};opacity:.4`, `rotate(70 ${q[0].toFixed(0)} ${q[1].toFixed(0)})`);
  const arc: Pt[] = [];
  for (let i = 0; i <= 20; i++) arc.push(onDisc(0.68 + Math.sin((i / 20) * Math.PI) * 0.06, 175 + i * 3));
  stitches(pen, arc, CHALK, { style: "run", gap: 9, width: 2 });
}
