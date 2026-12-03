/** The Newsprint Witch — pasted newspaper, an old tee, a tattered skirt, a twig broom. */
import { ellipseD, linear, polyD, polyline, rings, smoothD, spokes } from "@/lib/art/core/engrave";
import { NIGHT, PAPER, inkOf } from "@/lib/art/core/ink";
import { type Pt, add, clamp, cylinderTone, lerp, lerpPt, qbez, smoothstep } from "@/lib/art/core/math";
import { bottleCap, newsprintLayer, stitches, strawTuft } from "@/lib/art/core/materials";
import { A, type PartCtx, faceMatrix } from "@/lib/art/figure/anchors";
import { emptyEyes, folds, profileAcross, profileDown, profilePts, spineShape } from "./shared";

const YARN = inkOf("#4a4052");
const STRING = "#d8cba8";
const HEADLINES = [
  "MOON RISES EARLY",
  "LOCAL GHOST SIGHTED",
  "PUMPKIN PRICES FALL",
  "BAT COLONY RETURNS",
  "FOG WARNING TONIGHT",
];

// ─── Hat ─────────────────────────────────────────────────────────────────────

export function witchHat(c: PartCtx): void {
  const { pen, main, trim } = c;
  const tilt = -0.09; // the brim sits crooked
  const bc: Pt = [200, 186];
  const brimRx = 96, brimRy = 23;
  const rot = (p: Pt): Pt => {
    const dx = p[0] - bc[0], dy = p[1] - bc[1];
    return [bc[0] + dx * Math.cos(tilt) - dy * Math.sin(tilt), bc[1] + dx * Math.sin(tilt) + dy * Math.cos(tilt)];
  };

  // Yarn hair hanging from under the brim, behind everything else.
  pen.strands(YARN.mid, (add2) => {
    for (let i = 0; i < 70; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x0 = 200 + side * (30 + pen.rand() * 44);
      const f: Pt = [x0, 192 + pen.rand() * 6];
      const to: Pt = [x0 + side * (6 + pen.rand() * 20), 250 + pen.rand() * 70];
      const ctrl: Pt = [x0 + side * pen.rand() * 18 - side * 8, lerp(f[1], to[1], 0.5)];
      add2(f, ctrl, to, 2.4);
    }
  });
  pen.strands(YARN.line, (add2) => {
    for (let i = 0; i < 46; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x0 = 200 + side * (34 + pen.rand() * 40);
      const f: Pt = [x0, 194];
      const to: Pt = [x0 + side * (4 + pen.rand() * 18), 240 + pen.rand() * 70];
      const ctrl: Pt = [x0 - side * 10, lerp(f[1], to[1], 0.45)];
      add2(f, ctrl, to, 1);
    }
  }, 0.85);

  // Empty face: dark under the brim, two ember eyes.
  pen.fill(ellipseD([200, 214], 46, 30), NIGHT, 0.95);
  emptyEyes(pen, [186, 214], [214, 212]);

  // Brim back half (behind the cone).
  const brim = ellipseD(bc, brimRx, brimRy);
  const brimT = `rotate(${((tilt * 180) / Math.PI).toFixed(2)} ${bc[0]} ${bc[1]})`;
  pen.s.begin({ transform: brimT });
  const brimClip = pen.engrave(brim, main, [
    newsprintLayer(pen, rings(bc, 50, brimRx - 3, 12, brimRy - 1, 180, 360), { cols: 9, spacing: 2.5, color: `color-mix(in oklab,${main.color} 30%,${NIGHT})`, seed: 3 }),
    { field: rings(bc, 40, brimRx, 9, brimRy, 0, 360), tone: (x, y) => clamp(0.62 - (x - bc[0]) / 260 - (y - bc[1]) / 60), width: 1.5, spacing: 3.4, color: main.line, opacity: 0.55 },
  ], { fill: main.mid, outline: 1.1 });
  pen.inClip(brimClip, () => {
    // shadow of the cone on the far brim
    pen.fill(ellipseD([214, 178], 50, 12), NIGHT, 0.5);
  });
  // brim edge: rolled newspaper
  pen.line(ellipseD(bc, brimRx - 1.5, brimRy - 1), PAPER, 1.4, 0.55);
  pen.s.end();

  // Cone: a crooked spine with a kink.
  const spine = (t: number): Pt => {
    const p = qbez([200, 178], [196, 80], [270, 22], t);
    const kink = smoothstep(0.42, 0.62, t) * 14;
    return [p[0] + kink, p[1]];
  };
  const width = (t: number) => lerp(108, 3, Math.pow(t, 0.85)) * (1 - 0.06 * Math.sin(t * 9));
  const cone = spineShape(spine, width, 44);
  const coneD = smoothD(cone.pts, true, 0.25);
  const light = (_x: number, _y: number, u: number) => cylinderTone(1 - u, 0, 0.12);
  const coneClip = pen.engrave(coneD, main, [
    newsprintLayer(pen, cone.across, { cols: 3, spacing: 2.6, color: `color-mix(in oklab,${main.color} 22%,${NIGHT})`, light: (x, y, u) => 1 - light(x, y, u) * 0.4, seed: 7 }),
    { field: cone.along, tone: (x, y, _u, v) => clamp(light(x, y, v) * 0.9 - 0.12), width: 1.6, spacing: 3.6, color: main.line, opacity: 0.6 },
  ], { fill: main.mid, outline: 1.1 });
  pen.inClip(coneClip, () => {
    // shading on the far side so the cone turns
    pen.s.path(pen.hatchD({ field: cone.along, tone: (_x, _y, _u, v) => smoothstep(0.55, 1, v) * 0.9, width: 2.6, spacing: 3 }), { fill: NIGHT, opacity: 0.8 });
    // paste creases
    for (let k = 0; k < 6; k++) {
      const t0 = 0.12 + k * 0.12 + pen.rand() * 0.05;
      const a = lerpPt(cone.left(t0), cone.right(t0 + 0.05), 0.15);
      const b = lerpPt(cone.left(t0 + 0.08), cone.right(t0 + 0.02), 0.85);
      pen.line(polyline([a, b]), NIGHT, 1.3, 0.7);
      pen.line(polyline([add(a, [0, 1.3]), add(b, [0, 1.3])]), PAPER, 0.6, 0.6);
    }
    // a headline running around the cone
    const o = lerpPt(cone.left(0.3), cone.right(0.3), 0.08);
    const m = faceMatrix(o, lerpPt(cone.left(0.3), cone.right(0.3), 1), lerpPt(cone.left(0.24), cone.right(0.24), 0.08));
    pen.s.text(2, 0, HEADLINES[0] as string, `font:900 8.5px Georgia,serif;letter-spacing:.2px;fill:${NIGHT};opacity:.72`, m);
    const o2 = lerpPt(cone.left(0.56), cone.right(0.56), 0.05);
    const m2 = faceMatrix(o2, lerpPt(cone.left(0.56), cone.right(0.56), 1), lerpPt(cone.left(0.5), cone.right(0.5), 0.05));
    pen.s.text(1, 0, "EXTRA", `font:900 7px Georgia,serif;letter-spacing:.6px;fill:${NIGHT};opacity:.7`, m2);
  });

  // Band around the cone base with a bottle-cap buckle.
  const b0 = 0.06, b1 = 0.14;
  const band: Pt[] = [];
  for (let i = 0; i <= 20; i++) band.push(lerpPt(cone.left(b1), cone.right(b1), i / 20));
  for (let i = 20; i >= 0; i--) band.push(lerpPt(cone.left(b0), cone.right(b0), i / 20));
  const bandD = polyD(band.map(([x, y], i) => [x, y + Math.sin(((i % 21) / 20) * Math.PI) * 4] as Pt));
  pen.engrave(bandD, trim, [
    { field: linear([140, 150, 260, 185], 90), tone: (x) => cylinderTone(clamp((x - 146) / 108)) * 0.95, width: 2, spacing: 2.6 },
    { field: linear([140, 150, 260, 185], 0), tone: () => 0.45, width: 0.6, spacing: 2.2, color: trim.hi },
  ], { outline: 0.9 });
  bottleCap(pen, add(lerpPt(cone.left(0.1), cone.right(0.1), 0.42), [0, 4]), 8, inkOf("#c9ccd3"), { mark: "ring" });

  // Brim front half, over the cone base.
  pen.s.begin({ transform: brimT });
  const front = `M${bc[0] - brimRx} ${bc[1]}a${brimRx} ${brimRy} 0 0 0 ${brimRx * 2} 0l-24 0a${brimRx - 24} ${brimRy - 9} 0 0 1 ${-(brimRx - 24) * 2} 0z`;
  pen.engrave(front, main, [
    newsprintLayer(pen, rings(bc, 72, brimRx - 3, 14, brimRy - 1, 0, 180), { cols: 7, spacing: 2.5, color: `color-mix(in oklab,${main.color} 26%,${NIGHT})`, seed: 5 }),
    { field: rings(bc, 70, brimRx, 14, brimRy, 0, 180), tone: (x) => clamp(0.85 - (x - bc[0] + brimRx) / 240), width: 1.8, spacing: 3.2, color: main.line, opacity: 0.6 },
  ], { fill: main.mid, outline: 1.1 });
  pen.line(`M${bc[0] - brimRx + 1} ${bc[1]}a${brimRx - 1} ${brimRy - 1} 0 0 0 ${(brimRx - 1) * 2} 0`, PAPER, 1.6, 0.6);
  pen.s.end();
  void rot;
}

// ─── Bodice ──────────────────────────────────────────────────────────────────

export function witchBodice(c: PartCtx): void {
  const { pen, main, trim } = c;
  const top = 236, bottom = 410;
  const L = (t: number) => lerp(134, 162, smoothstep(0, 0.8, t)) - (t > 0.86 ? (t - 0.86) * 90 : 0);
  const R = (t: number) => lerp(266, 238, smoothstep(0, 0.8, t)) + (t > 0.86 ? (t - 0.86) * 90 : 0);
  const neck = (x: number) => top + 18 * Math.exp(-(((x - 200) / 26) ** 2));
  const hem = (x: number, i: number) => bottom + (i % 2 === 0 ? 0 : 9) + Math.sin(x * 0.3) * 2;

  // Pleated newspaper collar fanning up behind the neck.
  const cc: Pt = [200, 236];
  for (let i = 0; i < 15; i++) {
    const a0 = 195 + i * 10, a1 = a0 + 10;
    const r1 = 62 + (i % 2) * 6;
    const p0: Pt = [cc[0] + Math.cos((a0 * Math.PI) / 180) * 14, cc[1] + Math.sin((a0 * Math.PI) / 180) * 9];
    const p1: Pt = [cc[0] + Math.cos((a0 * Math.PI) / 180) * r1, cc[1] + Math.sin((a0 * Math.PI) / 180) * r1 * 0.72];
    const p2: Pt = [cc[0] + Math.cos((a1 * Math.PI) / 180) * r1, cc[1] + Math.sin((a1 * Math.PI) / 180) * r1 * 0.72];
    const p3: Pt = [cc[0] + Math.cos((a1 * Math.PI) / 180) * 14, cc[1] + Math.sin((a1 * Math.PI) / 180) * 9];
    const lit = i % 2 === 0 ? 0.85 - i * 0.02 : 0.32;
    pen.engrave(polyD([p0, p1, add(p1, [0, 0]), p2, p3]), trim, [
      newsprintLayer(pen, spokes(cc, 16, r1, a0 + 1, a1 - 1, 0.72), { cols: 1, spacing: 2.3, color: `color-mix(in oklab,${trim.color} 25%,${NIGHT})`, seed: i }),
      { field: spokes(cc, 14, r1, a0, a1, 0.72), tone: () => lit, width: 1.2, spacing: 2.4, color: trim.line, opacity: 0.55 },
    ], { fill: i % 2 === 0 ? trim.mid : trim.base, outline: 0.7 });
  }

  const body = profilePts(top, bottom, L, R, 28, neck, hem);
  const fold = folds(pen, 2.6, 0.6, 12);
  const clip = pen.engrave(polyD(body), main, [
    { field: profileDown(top, bottom + 9, L, R), tone: (_x, _y, u, v) => clamp(fold(u, v) * 0.95 + 0.05), width: 2.4, gamma: 1.15, wobble: 0.9 },
    { field: profileAcross(top, bottom, L, R, 5), tone: (_x, _y, u, v) => clamp(fold(v, u) - 0.6) * 2, width: 1, spacing: pen.spacing * 1.3, color: main.hi },
  ], { outline: 1 });

  pen.inClip(clip, () => {
    // princess seams
    for (const s of [-1, 1]) {
      const seam: Pt[] = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        seam.push([200 + s * lerp(40, 22, smoothstep(0, 0.8, t)), lerp(top + 20, bottom, t)]);
      }
      pen.line(polyline(seam), NIGHT, 1.6, 0.6);
      stitches(pen, seam.map(([x, y]) => [x + s * 2, y] as Pt), main.hi, { style: "run", gap: 4.5, width: 0.6 });
    }
    // laced front: dark opening, eyelets, criss-cross string
    const lace: Pt[] = [];
    for (let i = 0; i <= 8; i++) lace.push([200, lerp(top + 20, bottom - 30, i / 8)]);
    pen.fill(polyD([[196, top + 16], [204, top + 16], [202, bottom - 26], [198, bottom - 26]]), NIGHT);
    const eyelets: Pt[][] = [[], []];
    for (let i = 0; i <= 7; i++) {
      const y = lerp(top + 26, bottom - 34, i / 7);
      const w = lerp(9, 6, i / 7);
      eyelets[0]!.push([200 - w, y]);
      eyelets[1]!.push([200 + w, y]);
    }
    const x: Pt[] = [];
    for (let i = 0; i < 8; i++) {
      x.push((eyelets[i % 2]![i])!, (eyelets[(i + 1) % 2]![Math.min(7, i + 1)])!);
    }
    pen.line(polyline(x), STRING, 1.4, 0.95);
    for (const e of [...eyelets[0]!, ...eyelets[1]!]) {
      pen.fill(ellipseD(e, 1.9, 1.9), NIGHT);
      pen.line(ellipseD(e, 2.2, 2.2), "#c9ccd3", 0.7, 0.8);
    }
    // bow at the bottom
    const bw: Pt = [200, bottom - 30];
    pen.line(smoothD([bw, [188, bw[1] - 6], [186, bw[1] + 4], bw, [212, bw[1] - 6], [214, bw[1] + 4], bw], false), STRING, 1.3, 0.95);
    pen.line(polyline([bw, [194, bw[1] + 16]]), STRING, 1.2, 0.9);
    pen.line(polyline([bw, [207, bw[1] + 18]]), STRING, 1.2, 0.9);
  });
  // a moth brooch made from a bottle cap
  bottleCap(pen, [168, 262], 7.5, trim, { mark: "star" });
}

// ─── Sleeves ─────────────────────────────────────────────────────────────────

export function witchSleeves(c: PartCtx): void {
  const { pen, main, trim } = c;
  for (const side of [-1, 1] as const) {
    const sh: Pt = side < 0 ? [A.shL[0] - 2, A.shL[1] + 6] : [A.shR[0] + 2, A.shR[1] + 6];
    const cuff: Pt = side < 0 ? [A.handL[0] - 14, A.handL[1] + 10] : [A.handR[0] + 14, A.handR[1] + 10];
    const spine = (t: number): Pt => qbez(sh, [sh[0] + side * 22, lerp(sh[1], cuff[1], 0.45)], cuff, t);
    const width = (t: number) => lerp(34, 74, Math.pow(t, 1.6));
    const sl = spineShape(spine, width, 30);
    const fold = folds(pen, 2.2, 0.8, side * 5);
    const clip = pen.engrave(smoothD(sl.pts, true, 0.2), main, [
      { field: sl.along, tone: (_x, _y, u, v) => fold(u, side < 0 ? v : 1 - v), width: 2.4, wobble: 0.9 },
    ], { outline: 1 });
    pen.rim(clip, sl.along, (_x, _y, _u, v) => smoothstep(0.82, 1, side < 0 ? v : 1 - v), side > 0 ? 0.9 : 0.4);
    // the dark mouth of the bell
    const l = sl.left(1), r = sl.right(1);
    const mid = lerpPt(l, r, 0.5);
    pen.fill(ellipseD(add(mid, [0, -2]), Math.hypot(r[0] - l[0], r[1] - l[1]) / 2 - 3, 9), NIGHT);
    // fringed newsprint cuff: strips hanging from the bell edge
    for (let i = 0; i < 13; i++) {
      const t = (i + 0.5) / 13;
      const p = add(lerpPt(l, r, t), [0, Math.sin(t * Math.PI) * 6 - 2]);
      const len = 20 + pen.rand() * 14;
      const sway = (pen.rand() - 0.5) * 8;
      const strip = spineShape((u) => qbez(p, add(p, [sway, len * 0.5]), add(p, [sway * 1.6, len]), u), () => 4.6, 6);
      pen.engrave(polyD(strip.pts), trim, [
        newsprintLayer(pen, strip.across, { cols: 1, spacing: 2.1, color: `color-mix(in oklab,${trim.color} 24%,${NIGHT})`, seed: i * 3 + side }),
      ], { fill: i % 3 === 0 ? trim.base : trim.mid, outline: 0.5 });
    }
  }
}

// ─── Skirt ───────────────────────────────────────────────────────────────────

export function witchSkirt(c: PartCtx): void {
  const { pen, main, trim } = c;
  const top = 384, bottom = 676;
  const L = (t: number) => lerp(152, 92, Math.pow(t, 0.9));
  const R = (t: number) => lerp(248, 308, Math.pow(t, 0.9));
  // pointed shoe tips peeking out
  for (const side of [-1, 1]) {
    const toe: Pt[] = [[200 + side * 14, 668], [200 + side * 46, 662], [200 + side * 70, 650], [200 + side * 62, 676], [200 + side * 12, 680]];
    pen.engrave(smoothD(toe), YARN, [{ field: linear([130, 648, 270, 682], 0), tone: (x) => clamp(0.7 - Math.abs(x - 200) / 140), width: 1.6, spacing: 2.6 }], { outline: 0.8 });
  }
  const hem = (x: number, i: number) => bottom - 8 + (i % 2 === 0 ? 10 : -6) + pen.noise(x * 0.08, 4) * 8;
  const skirt = profilePts(top, bottom, L, R, 30, undefined, hem);
  const fold = folds(pen, 5.5, 1, 22);
  const clip = pen.engrave(polyD(skirt), main, [
    { field: profileDown(top, bottom + 6, L, R), tone: (_x, _y, u, v) => fold(u, v) * (0.6 + u * 0.3), width: 2.5, gamma: 1.15, wobble: 1, step: 4.5 },
  ], { outline: 1 });
  pen.inClip(clip, () => {
    // tears in the fabric showing the dark beneath
    for (let k = 0; k < 4; k++) {
      const x = lerp(120, 280, pen.rand());
      const y = lerp(590, 640, pen.rand());
      pen.fill(polyD([[x, y], [x + 4, y + 22], [x + 1, y + 30], [x - 3, y + 18]]), NIGHT, 0.85);
    }
  });
  // Two tiers of newspaper strips over the fabric.
  for (const tier of [1, 0]) {
    const y0 = tier === 0 ? top - 4 : top + 92;
    const len0 = tier === 0 ? 120 : 112;
    const n = tier === 0 ? 15 : 19;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const wAt = lerp(L(tier === 0 ? 0 : 0.32), R(tier === 0 ? 0 : 0.32), t);
      const x0 = wAt + (pen.rand() - 0.5) * 3;
      const len = len0 * (0.8 + pen.rand() * 0.35);
      const flare = (t - 0.5) * (tier === 0 ? 34 : 46);
      const w = tier === 0 ? 10 : 12;
      const strip = spineShape((u) => qbez([x0, y0], [x0 + flare * 0.4, y0 + len * 0.5], [x0 + flare, y0 + len], u), (u) => w * (1 - u * 0.15), 10);
      // ragged cut end
      const pts = strip.pts.slice();
      const tipL = strip.left(1), tipR = strip.right(1);
      pts.splice(11, 0, lerpPt(tipL, tipR, 0.35), add(lerpPt(tipL, tipR, 0.55), [0, 6 + pen.rand() * 5]), lerpPt(tipL, tipR, 0.7));
      const lit = clamp(0.95 - t * 0.6);
      const sc = pen.engrave(polyD(pts), trim, [
        newsprintLayer(pen, strip.across, { cols: 1, spacing: 2.4, color: `color-mix(in oklab,${trim.color} 24%,${NIGHT})`, seed: i + tier * 40 }),
        { field: strip.along, tone: (_x, _y, _u, v) => (v > 0.75 ? 0.9 : 0) * (1 - lit), width: 2, spacing: 2.4, color: NIGHT, opacity: 0.7 },
      ], { fill: `color-mix(in oklab,${trim.color} ${Math.round(40 + lit * 40)}%,${NIGHT})`, outline: 0.55 });
      if (i % 5 === 2) {
        pen.inClip(sc, () => {
          const o = strip.left(0.2);
          const m = faceMatrix(o, strip.left(0.95), strip.right(0.2));
          pen.s.text(0, -2, HEADLINES[(i + tier) % HEADLINES.length]!.split(" ")[0]!, `font:900 7px Georgia,serif;fill:${NIGHT};opacity:.75`, m);
        });
      }
    }
  }
  // waistband of string with staples
  pen.line(polyline([[L(0) - 2, top + 2], [200, top + 6], [R(0) + 2, top + 2]]), STRING, 3, 0.9);
  for (let i = 0; i < 9; i++) {
    const x = lerp(L(0) + 6, R(0) - 6, i / 8);
    pen.line(polyline([[x - 2.5, top + 4], [x + 2.5, top + 4]]), "#c9ccd3", 1.1, 0.85);
  }
}

// ─── Back: umbrella bat wings ────────────────────────────────────────────────

export function witchWings(c: PartCtx): void {
  const { pen, main, trim } = c;
  for (const side of [-1, 1] as const) {
    const hub: Pt = [200 + side * 34, 252];
    const ribs = 5;
    const tips: Pt[] = [];
    for (let i = 0; i < ribs; i++) {
      const t = i / (ribs - 1);
      const a = lerp(-48, 42, t);
      const r = lerp(150, 120, t) * (1 + Math.sin(t * Math.PI) * 0.06);
      const ang = (a * Math.PI) / 180;
      tips.push([hub[0] + side * Math.cos(ang) * r, hub[1] + Math.sin(ang) * r]);
    }
    // the canopy as one shape: hub, then scallops between rib tips
    const ctrls: Pt[] = [];
    const outline: Pt[] = [hub, tips[0]!];
    for (let i = 0; i < ribs - 1; i++) {
      const t0 = tips[i]!, t1 = tips[i + 1]!;
      const ctrl = lerpPt(lerpPt(t0, t1, 0.5), hub, 0.3);
      ctrls.push(ctrl);
      for (let k = 1; k <= 8; k++) outline.push(qbez(t0, ctrl, t1, k / 8));
    }
    const d = smoothD(outline, true, 0.05);
    // engrave each panel with lines parallel to its scallop
    pen.fill(d, main.base);
    const clip = pen.s.clip(d);
    pen.s.begin({ clip });
    for (let i = 0; i < ribs - 1; i++) {
      const t0 = tips[i]!, t1 = tips[i + 1]!, ctrl = ctrls[i]!;
      const lit = 0.78 - i * 0.14;
      pen.s.path(pen.hatchD({
        field: { map: (u, v) => lerpPt(hub, qbez(t0, ctrl, t1, u), v), lenU: 140, lenV: 130 },
        tone: (_x, _y, u, v) => clamp(lit * (0.35 + 0.65 * Math.sin(u * Math.PI)) * (0.25 + v * 0.85)),
        width: 2.2,
        wobble: 0.5,
      }), { fill: main.line });
    }
    pen.s.end();
    pen.line(d, main.line, 0.9, 0.6);
    // ribs, tips and the stretchers that once opened it
    for (const tp of tips) {
      pen.line(polyline([hub, tp]), trim.line, 1.6, 0.95);
      pen.fill(ellipseD(tp, 2.4, 2.4), trim.hi);
      const s0 = lerpPt(hub, tp, 0.42);
      pen.line(polyline([add(hub, [side * -6, 46]), s0]), trim.mid, 1, 0.75);
    }
    bottleCap(pen, hub, 6.5, trim, { mark: "none" });
  }
}

// ─── Prop: twig-and-newsprint broom ──────────────────────────────────────────

export function witchBroom(c: PartCtx): void {
  const { pen, main, trim } = c;
  const top: Pt = [282, 286], bindY = 596, foot: Pt = [306, 690];
  const handle = spineShape((t) => lerpPt(top, [298, bindY], t), (t) => lerp(8, 10, t), 20);
  const hc = pen.engrave(polyD(handle.pts), main, [
    { field: handle.along, tone: (_x, _y, _u, v) => cylinderTone(v) * 0.9, width: 1.8, spacing: 2.4, wobble: 0.6, breaks: 0.3 },
  ], { outline: 0.8 });
  pen.inClip(hc, () => {
    for (const t of [0.25, 0.62]) {
      const p = lerpPt(top, [298, bindY], t);
      pen.fill(ellipseD(p, 3.5, 2.4), NIGHT, 0.8);
      pen.line(ellipseD(p, 4.6, 3.2), main.hi, 0.6, 0.7);
    }
  });
  // bristle bundle: newspaper strips + twigs flaring to the base
  const bristles = (layer: number) => {
    const n = layer === 0 ? 34 : 26;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const from: Pt = [lerp(290, 306, t), bindY - 10];
      const to: Pt = [lerp(256, 352, t) + (pen.rand() - 0.5) * 6, foot[1] - 6 + (pen.rand() - 0.5) * 10];
      const s = spineShape((u) => qbez(from, [lerp(from[0], to[0], 0.3), lerp(from[1], to[1], 0.55)], to, u), (u) => (layer === 0 ? 5 : 2.4) * (1 - u * 0.4), 8);
      const lit = clamp(0.95 - t * 0.7);
      if (layer === 0) {
        pen.engrave(polyD(s.pts), trim, [
          newsprintLayer(pen, s.across, { cols: 1, spacing: 2.2, color: `color-mix(in oklab,${trim.color} 25%,${NIGHT})`, seed: i }),
        ], { fill: `color-mix(in oklab,${trim.color} ${Math.round(28 + lit * 50)}%,${NIGHT})`, outline: 0.4 });
      } else {
        pen.fill(polyD(s.pts), `color-mix(in oklab,#8a6a44 ${Math.round(40 + lit * 50)}%,${NIGHT})`);
      }
    }
  };
  bristles(0);
  bristles(1);
  // string binding
  for (let k = 0; k < 6; k++) {
    const y = bindY - 12 + k * 3.2;
    pen.line(polyline([[287, y], [298, y + 1.6], [309, y]]), STRING, 1.6, 0.95);
  }
  strawTuft(pen, [298, bindY - 12], -90, { count: 6, length: 10, spread: 50, width: 0.8, ink: inkOf(STRING) });
}
