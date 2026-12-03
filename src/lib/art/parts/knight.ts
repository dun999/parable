/** The Foil Knight — kitchen foil over card, paper-plate pauldrons, a curtain cape. */
import { ellipseD, linear, polyD, polyline, rings, smoothD, spanning, spokes, tubeLong } from "@/lib/art/core/engrave";
import { type Ink, NIGHT, PAPER, inkOf } from "@/lib/art/core/ink";
import { type Pt, add, clamp, cylinderTone, lerp, lerpPt, smoothstep } from "@/lib/art/core/math";
import { bottleCap, brad, foilLayers, stitches, strawTuft } from "@/lib/art/core/materials";
import { A, type PartCtx } from "@/lib/art/figure/anchors";
import { bulge, folds, metal, profileAcross, profileDown, profilePts, tubeOutline } from "./shared";

const LEATHER = inkOf("#6b4a2e");

/** Foil-covered surface: facets over a metallic base tone. */
function foil(c: PartCtx, d: string, box: [number, number, number, number], base: (x: number, y: number) => number, seed: number, ink: Ink = c.main): string {
  const clip = c.pen.engrave(d, ink, foilLayers(box, (x, y) => metal(base(x, y)), ink, seed, 12), { outline: 0.9, outlineOpacity: 0.75, fill: ink.deep });
  // sparkle where the foil catches the light
  c.pen.inClip(clip, () =>
    c.pen.dots(box, 220, (x, y) => (base(x, y) > 0.72 ? 0.5 : 0.02), PAPER, 1.4, 0.9),
  );
  return clip;
}

function foilTube(c: PartCtx, a: Pt, b: Pt, r0: number, r1: number, seed: number, flip = false): string {
  const d = tubeOutline(a, b, r0, r1, 0.3);
  const box: [number, number, number, number] = [Math.min(a[0], b[0]) - r0, Math.min(a[1], b[1]) - r0, Math.max(a[0], b[0]) + r0, Math.max(a[1], b[1]) + r0];
  const ax = (a[0] + b[0]) / 2;
  const r = Math.max(r0, r1);
  return foil(c, d, box, (x) => {
    const u = clamp((x - (ax - r)) / (2 * r));
    return cylinderTone(flip ? 1 - u : u, 0, 0.12);
  }, seed);
}

// ─── Helm ────────────────────────────────────────────────────────────────────

export function knightHelm(c: PartCtx): void {
  const { pen, main, trim } = c;
  const top = 96, bottom = 214;
  const L = (t: number) => 141 - 6 * Math.sin(t * Math.PI) + t * 3;
  const R = (t: number) => 259 + 6 * Math.sin(t * Math.PI) - t * 3;
  const rx = 59;
  const cy = (x: number, y0: number, ry: number) => y0 + ry * Math.sqrt(clamp(1 - ((x - 200) / rx) ** 2));

  // Plume first (it sweeps behind the crown): newspaper shreds dyed in the trim color.
  const sock: Pt = [204, 80];
  pen.strands(trim.deep, (add2) => {
    for (let i = 0; i < 46; i++) {
      const t = i / 45;
      const f: Pt = [sock[0] + (pen.rand() - 0.5) * 10, sock[1] + (pen.rand() - 0.5) * 4];
      const to: Pt = [lerp(236, 330, t) + (pen.rand() - 0.5) * 16, lerp(36, 196, t * t) + (pen.rand() - 0.5) * 18];
      const ctrl: Pt = [lerp(220, 300, t), lerp(-8, 40, t) + (pen.rand() - 0.5) * 20];
      add2(f, ctrl, to, 4.2);
    }
  });
  pen.strands(trim.line, (add2) => {
    for (let i = 0; i < 70; i++) {
      const t = pen.rand();
      const f: Pt = [sock[0] + (pen.rand() - 0.5) * 8, sock[1] + (pen.rand() - 0.5) * 4];
      const to: Pt = [lerp(232, 322, t) + (pen.rand() - 0.5) * 14, lerp(34, 186, t * t) + (pen.rand() - 0.5) * 16];
      const ctrl: Pt = [lerp(216, 296, t), lerp(-10, 36, t) + (pen.rand() - 0.5) * 18];
      add2(f, ctrl, to, 2.2);
    }
  });
  pen.strands(trim.hi, (add2) => {
    for (let i = 0; i < 26; i++) {
      const t = pen.rand() * 0.7;
      const f: Pt = [sock[0] + (pen.rand() - 0.5) * 6, sock[1] - 1];
      const to: Pt = [lerp(230, 300, t), lerp(30, 140, t * t)];
      const ctrl: Pt = [lerp(214, 280, t), lerp(-14, 26, t)];
      add2(f, ctrl, to, 1.1);
    }
  }, 0.8);

  // Bucket body.
  const outline = profilePts(top, bottom, L, R, 28, (x) => cy(x, top, 17), (x) => cy(x, bottom, 11));
  const body = polyD(outline);
  const clip = foil(c, body, [136, 78, 266, 228], (x, y) => {
    const u = clamp((x - 136) / 130);
    const band = Math.abs(u - 0.31) < 0.035 ? 0.35 : 0; // specular stripe
    const dark = Math.abs(u - 0.64) < 0.06 ? -0.25 : 0; // reflected dark sky
    return clamp(cylinderTone(u, 0, 0.1) + band + dark - (y - top) * 0.0012);
  }, 11);

  // Crown dome.
  const crown = ellipseD([200, top], rx + 1, 17);
  pen.engrave(crown, main, [
    { field: rings([200, top], 6, rx, 2, 17), tone: (x) => clamp(0.92 - (x - 141) / 160), width: 1.8, spacing: 2.8 },
    { field: spokes([200, top], 4, rx, 0, 360, 17 / rx), tone: (x, y) => (pen.noise(x * 0.2, y * 0.3) > 0.25 ? 0.7 : 0), width: 0.8, color: main.hi },
  ], { outline: 1, outlineColor: main.hi, outlineOpacity: 0.8 });
  bottleCap(pen, add(sock, [0, 4]), 7.5, trim, { tilt: 0.45, mark: "none" });

  pen.inClip(clip, () => {
    // central ridge where the card was folded
    pen.line(polyline([[200, cy(200, top, 17)], [200.5, cy(200, bottom, 11)]]), NIGHT, 2.2, 0.7);
    pen.line(polyline([[198.6, cy(200, top, 17) + 2], [199, cy(200, bottom, 11) - 2]]), PAPER, 1, 0.85);
    // brow band with rivets
    const bandY = (x: number) => cy(x, 118, 9);
    const band: Pt[] = [];
    for (let i = 0; i <= 24; i++) band.push([lerp(136, 264, i / 24), bandY(lerp(136, 264, i / 24))]);
    const band2 = band.map(([x, y]) => [x, y + 12] as Pt).reverse();
    pen.fill(polyD([...band, ...band2]), NIGHT, 0.35);
    pen.line(polyline(band), PAPER, 0.9, 0.7);
    pen.line(polyline(band2), main.hi, 0.8, 0.6);
    for (let i = 0; i < 7; i++) {
      const x = lerp(148, 252, i / 6);
      brad(pen, [x, bandY(x) + 6], 2.4, "#cfd3da");
    }
  });

  // Cross-shaped vision slit: dark, with lit lower lip.
  const slitY = (x: number) => cy(x, 140, 7);
  const slit: Pt[] = [];
  for (let i = 0; i <= 20; i++) {
    const x = lerp(150, 250, i / 20);
    slit.push([x, slitY(x) - 4]);
  }
  for (let i = 20; i >= 0; i--) {
    const x = lerp(150, 250, i / 20);
    slit.push([x, slitY(x) + 4]);
  }
  pen.fill(polyD(slit), NIGHT);
  pen.line(polyline(slit.slice(21)), PAPER, 0.9, 0.8);
  const vs: Pt[] = [[196, slitY(196) + 3], [204, slitY(204) + 3], [203.5, 190], [196.5, 190]];
  pen.fill(polyD(vs), NIGHT);
  pen.line(polyline([[196.5, 190], [203.5, 190]]), PAPER, 0.9, 0.8);
  // faint ember inside
  pen.fill(ellipseD([214, slitY(214)], 12, 2.4), "#ff7a2a", 0.22);

  // Breathing holes, right cheek.
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 3; k++) {
      const x = 224 + k * 9 + (r % 2) * 4;
      const y = 160 + r * 9;
      pen.fill(ellipseD([x, y], 2.1, 2), NIGHT);
      pen.line(polyline([[x - 1.8, y + 1.6], [x + 1.8, y + 1.6]]), PAPER, 0.6, 0.8);
    }
  }
  // Rolled lower edge.
  const edge: Pt[] = [];
  for (let i = 0; i <= 30; i++) {
    const x = lerp(L(1) + 1, R(1) - 1, i / 30);
    edge.push([x, cy(x, bottom, 11) - 2]);
  }
  pen.line(polyline(edge), PAPER, 1.6, 0.6);
  pen.line(polyline(edge.map(([x, y]) => [x, y + 3] as Pt)), NIGHT, 1.4, 0.7);
}

// ─── Cuirass: breastplate, tabard with crest, gorget, paper-plate pauldrons ──

export function knightCuirass(c: PartCtx): void {
  const { pen, trim } = c;
  const top = 238, bottom = 402;
  const L = (t: number) => lerp(128, 142, smoothstep(0, 0.7, t)) - (t > 0.85 ? (t - 0.85) * 30 : 0);
  const R = (t: number) => lerp(272, 258, smoothstep(0, 0.7, t)) + (t > 0.85 ? (t - 0.85) * 30 : 0);
  const outline = profilePts(top, bottom, L, R, 28, (x) => top + 14 * Math.exp(-(((x - 200) / 34) ** 2)), (x) => bottom + 10 * Math.exp(-(((x - 200) / 60) ** 2)));
  const chest = bulge([186, 292], 96, 130, 0.12);
  foil(c, polyD(outline), [124, 230, 276, 416], (x, y) => clamp(chest(x, y) + (x < 200 && x > 196 ? 0.2 : 0)), 21);

  // Faulds: overlapping lames below the waist.
  for (let k = 2; k >= 0; k--) {
    const y0 = bottom - 6 + k * 13;
    const w = 66 + k * 5;
    const lame: Pt[] = [];
    for (let i = 0; i <= 20; i++) {
      const x = lerp(200 - w, 200 + w, i / 20);
      lame.push([x, y0 + 6 * Math.sin((i / 20) * Math.PI)]);
    }
    for (let i = 20; i >= 0; i--) {
      const x = lerp(200 - w, 200 + w, i / 20);
      lame.push([x, y0 + 16 + 6 * Math.sin((i / 20) * Math.PI)]);
    }
    foil(c, polyD(lame), [200 - w, y0, 200 + w, y0 + 24], (x) => cylinderTone(clamp((x - (200 - w)) / (2 * w))), 30 + k);
  }

  // Tabard: an old pillowcase over the plate, with side slits and a ragged hem.
  const tt = 250, tb = 468;
  const TL = (t: number) => lerp(160, 150, t) + pen.noise(t * 4, 1) * 2;
  const TR = (t: number) => lerp(240, 252, t) + pen.noise(t * 4, 2) * 2;
  const hem = (x: number, i: number) => tb + (i % 2 === 0 ? 0 : -7) + pen.noise(x * 0.1, 3) * 4;
  const neck = (x: number) => tt + 22 * Math.exp(-(((x - 200) / 22) ** 2));
  const tab = profilePts(tt, tb, TL, TR, 24, neck, hem);
  const fold = folds(pen, 3.2, 0.7, 4);
  const tabClip = pen.engrave(polyD(tab), trim, [
    { field: profileDown(tt, tb, TL, TR), tone: (_x, _y, u, v) => fold(u, v), width: 2.4, gamma: 1.1, wobble: 0.9 },
    { field: profileAcross(tt, tb, TL, TR, 3), tone: (_x, _y, u, v) => clamp(fold(v, u) - 0.55) * 1.8, width: 1, color: trim.hi, spacing: pen.spacing * 1.25 },
  ], { outline: 1 });
  pen.inClip(tabClip, () => {
    // heraldic crest: a jack-o'-lantern in gold thread
    const cc: Pt = [200, 320];
    const gold = "#d9b45a";
    pen.fill(ellipseD(cc, 25, 21), `color-mix(in oklab,${gold} 30%,${NIGHT})`);
    pen.s.path(pen.hatchD({ field: rings(cc, 2, 25, 2, 21), tone: bulge(cc, 25, 21, 0.2), width: 1.5, spacing: 2.6 }), { fill: gold });
    for (const dx of [-12, 0, 12]) pen.line(polyline([[cc[0] + dx * 0.6, cc[1] - 19], [cc[0] + dx, cc[1]], [cc[0] + dx * 0.6, cc[1] + 19]]), NIGHT, 1, 0.5);
    pen.line(polyline([[cc[0], cc[1] - 20], [cc[0] + 3, cc[1] - 28]]), gold, 2.4);
    pen.fill(polyD([[cc[0] - 13, cc[1] - 5], [cc[0] - 5, cc[1] - 9], [cc[0] - 6, cc[1] - 2]]), NIGHT);
    pen.fill(polyD([[cc[0] + 13, cc[1] - 5], [cc[0] + 5, cc[1] - 9], [cc[0] + 6, cc[1] - 2]]), NIGHT);
    pen.fill(polyD([[cc[0] - 14, cc[1] + 5], [cc[0] - 7, cc[1] + 9], [cc[0] - 2, cc[1] + 5], [cc[0] + 3, cc[1] + 10], [cc[0] + 8, cc[1] + 6], [cc[0] + 14, cc[1] + 5], [cc[0] + 6, cc[1] + 14], [cc[0] - 6, cc[1] + 14]]), NIGHT);
    // embroidered border
    stitches(pen, Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      return [TL(t) + 6, lerp(tt + 8, tb - 10, t)] as Pt;
    }), gold, { style: "run", gap: 5, width: 0.9 });
    stitches(pen, Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      return [TR(t) - 6, lerp(tt + 8, tb - 10, t)] as Pt;
    }), gold, { style: "run", gap: 5, width: 0.9 });
  });
  // Belt over the tabard.
  const belt: Pt[] = [[146, 384], [254, 384], [256, 398], [144, 398]];
  pen.engrave(polyD(belt), LEATHER, [{ field: linear([144, 384, 256, 398], 0), tone: (x) => clamp(0.6 - (x - 144) / 300), width: 1.5, spacing: 2.6 }], { outline: 0.8 });
  pen.fill(polyD([[190, 382], [210, 382], [210, 400], [190, 400]]), "none");
  pen.line(polyD([[191, 382.5], [209, 382.5], [209, 399.5], [191, 399.5]]), "#cfd3da", 1.8, 0.9);
  pen.line(polyline([[200, 384], [200, 398]]), "#cfd3da", 1.4, 0.9);

  // Gorget: two lames around the neck.
  for (let k = 1; k >= 0; k--) {
    const y0 = 220 + k * 11;
    const w = 40 + k * 8;
    const g: Pt[] = [];
    for (let i = 0; i <= 16; i++) g.push([lerp(200 - w, 200 + w, i / 16), y0 + 9 * Math.sin((i / 16) * Math.PI)]);
    for (let i = 16; i >= 0; i--) g.push([lerp(200 - w, 200 + w, i / 16), y0 + 13 + 9 * Math.sin((i / 16) * Math.PI)]);
    foil(c, polyD(g), [200 - w, y0, 200 + w, y0 + 24], (x) => cylinderTone(clamp((x - (200 - w)) / (2 * w))), 40 + k);
  }

  // Pauldrons: paper plates covered in foil, fluted rim, with two lames below.
  for (const side of [-1, 1] as const) {
    const pc: Pt = [200 + side * 70, 250];
    for (let k = 2; k >= 1; k--) {
      const lc: Pt = [pc[0] + side * 4, pc[1] + 18 + k * 11];
      foil(c, ellipseD(lc, 30 - k * 2, 12), [lc[0] - 30, lc[1] - 12, lc[0] + 30, lc[1] + 12], (x) => cylinderTone(clamp((x - lc[0] + 30) / 60)), 50 + k + side);
    }
    const plate = ellipseD(pc, 38, 27);
    const pb = bulge(add(pc, [-8, -6]), 40, 30, 0.12);
    foil(c, plate, [pc[0] - 38, pc[1] - 27, pc[0] + 38, pc[1] + 27], (x, y) => pb(x, y), 60 + side);
    // the plate's fluted rim
    const fl: string[] = [];
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      fl.push(polyline([[pc[0] + Math.cos(a) * 30, pc[1] + Math.sin(a) * 21], [pc[0] + Math.cos(a) * 37, pc[1] + Math.sin(a) * 26.3]]));
    }
    pen.line(fl.join(""), NIGHT, 0.9, 0.55);
    pen.line(ellipseD(pc, 29.5, 20.5), PAPER, 0.8, 0.7);
    brad(pen, pc, 3, "#cfd3da");
  }
}

// ─── Arms: rerebrace, couter, vambrace with straps, gauntlet ─────────────────

export function knightVambraces(c: PartCtx): void {
  const { pen, trim } = c;
  for (const side of [-1, 1] as const) {
    const sh: Pt = side < 0 ? [A.shL[0] - 4, A.shL[1] + 14] : [A.shR[0] + 4, A.shR[1] + 14];
    const hand: Pt = side < 0 ? [A.handL[0] - 2, A.handL[1] - 8] : [A.handR[0] + 2, A.handR[1] - 8];
    const elbow: Pt = add(lerpPt(sh, hand, 0.48), [side * 7, 0]);
    foilTube(c, sh, elbow, 15, 13, 70 + side, side > 0);
    foilTube(c, elbow, hand, 14, 12, 72 + side, side > 0);
    // straps: old belt strips with buckles
    for (const t of [0.35, 0.72]) {
      const p = lerpPt(elbow, hand, t);
      const strap: Pt[] = [[p[0] - 15, p[1] - 3], [p[0] + 15, p[1] + 1], [p[0] + 15, p[1] + 7], [p[0] - 15, p[1] + 3]];
      pen.engrave(polyD(strap), trim, [{ field: linear([p[0] - 15, p[1] - 3, p[0] + 15, p[1] + 7], 4), tone: (x) => clamp(0.65 - (x - p[0] + 15) / 50), width: 1.3, spacing: 2.4 }], { outline: 0.7 });
      const bx = p[0] + side * 7;
      pen.line(polyD([[bx - 3, p[1] - 3], [bx + 3, p[1] - 2], [bx + 3, p[1] + 6], [bx - 3, p[1] + 5]]), "#cfd3da", 1.2, 0.9);
    }
    // couter: round elbow disc with a fan wing
    const wing: Pt[] = [add(elbow, [-side * 4, -12]), add(elbow, [side * 22, -16]), add(elbow, [side * 26, 2]), add(elbow, [side * 18, 14]), add(elbow, [-side * 2, 12])];
    foil(c, smoothD(wing), [elbow[0] - 26, elbow[1] - 16, elbow[0] + 26, elbow[1] + 16], (x, y) => bulge(add(elbow, [side * 8, -4]), 26, 18)(x, y), 80 + side);
    bottleCap(pen, elbow, 8, inkOf("#cfd3da"), { mark: "none" });
    // gauntlet: flared cuff and plated hand
    const cuff: Pt[] = [add(hand, [-14, -6]), add(hand, [14, -6]), add(hand, [20, 12]), add(hand, [-20, 12])];
    foil(c, polyD(cuff), [hand[0] - 20, hand[1] - 6, hand[0] + 20, hand[1] + 12], (x) => cylinderTone(clamp((x - hand[0] + 20) / 40)), 90 + side);
    const h0 = add(hand, [0, 12]);
    const mitt: Pt[] = [add(h0, [-12, 0]), add(h0, [12, 0]), add(h0, [13, 16]), add(h0, [8, 30]), add(h0, [-6, 31]), add(h0, [-13, 18])];
    const mc = foil(c, smoothD(mitt), [h0[0] - 13, h0[1], h0[0] + 13, h0[1] + 31], (x, y) => bulge(add(h0, [-3, 10]), 15, 20)(x, y), 95 + side);
    pen.inClip(mc, () => {
      for (let k = 1; k < 5; k++) pen.line(polyline([[h0[0] - 13, h0[1] + k * 6.5], [h0[0], h0[1] + k * 6.5 + 2], [h0[0] + 13, h0[1] + k * 6.5]]), NIGHT, 1, 0.6);
    });
    // thumb
    const th: Pt[] = [add(h0, [side * -10, 4]), add(h0, [side * -18, 14]), add(h0, [side * -14, 22]), add(h0, [side * -8, 14])];
    foil(c, smoothD(th), [h0[0] - 18, h0[1], h0[0] + 18, h0[1] + 22], () => 0.55, 99 + side);
  }
}

// ─── Legs: tunic skirt, hose, knee cops, greaves, sabatons ───────────────────

export function knightGreaves(c: PartCtx): void {
  const { pen, trim } = c;
  // dark hose
  for (const side of [-1, 1] as const) {
    const cx = 200 + side * 32;
    const hip: Pt = [cx, A.hipY], ank: Pt = [cx + side * 2, A.ankleY];
    const d = tubeOutline(hip, ank, 22, 15, 0.1);
    pen.engrave(d, trim, [
      { field: tubeLong(hip, ank, 22, 15), tone: (_x, _y, _u, v) => cylinderTone(v) * 0.7, width: 1.6 },
    ], { outline: 0.8 });
  }
  // tunic skirt with dagged hem
  const st = 398, sb = 486;
  const SL = (t: number) => lerp(146, 126, t);
  const SR = (t: number) => lerp(254, 274, t);
  const fold = folds(pen, 4, 0.8, 9);
  const skirt = profilePts(st, sb, SL, SR, 16, undefined, (x, i) => sb + (i % 3 === 0 ? 10 : 0) + pen.noise(x * 0.2, 1) * 3);
  pen.engrave(polyD(skirt), trim, [
    { field: profileDown(st, sb + 10, SL, SR), tone: (_x, _y, u, v) => fold(u, v), width: 2.4, wobble: 0.8 },
  ], { outline: 0.9 });
  for (const side of [-1, 1] as const) {
    const cx = 200 + side * 32;
    // greave
    const k: Pt = [cx + side, A.kneeY + 4], an: Pt = [cx + side * 2, A.ankleY - 2];
    foilTube(c, k, an, 19, 15, 110 + side, side > 0);
    // knee cop
    const kc: Pt = [cx + side, A.kneeY - 6];
    const kb = bulge(add(kc, [-5, -5]), 22, 20);
    foil(c, ellipseD(kc, 21, 19), [kc[0] - 21, kc[1] - 19, kc[0] + 21, kc[1] + 19], kb, 120 + side);
    const fan: Pt[] = [add(kc, [side * 14, -10]), add(kc, [side * 32, -4]), add(kc, [side * 30, 10]), add(kc, [side * 16, 12])];
    foil(c, smoothD(fan), [kc[0] - 32, kc[1] - 10, kc[0] + 32, kc[1] + 12], () => 0.5, 125 + side);
    brad(pen, kc, 2.8, "#cfd3da");
    // sabaton lames over the shoe
    const fy = A.footY;
    for (let i = 3; i >= 0; i--) {
      const y = fy - 26 + i * 6;
      const w = 18 + i * 2.5;
      const x0 = cx + side * (4 + i * 3);
      const lame: Pt[] = [[x0 - w, y + 6], [x0 - w + 4, y], [x0 + w - 4, y], [x0 + w, y + 6], [x0 + w, y + 10], [x0 - w, y + 10]];
      foil(c, smoothD(lame), [x0 - w, y, x0 + w, y + 10], (x) => cylinderTone(clamp((x - x0 + w) / (2 * w))), 130 + i + side);
    }
    const toe: Pt[] = [[cx + side * 10 - 22, fy - 4], [cx + side * 10 + 22, fy - 4], [cx + side * 34, fy + 2], [cx + side * 10 - 24, fy + 3]];
    foil(c, smoothD(toe), [cx - 34, fy - 4, cx + 34, fy + 3], () => 0.45, 140 + side);
  }
}

// ─── Back: curtain cape ──────────────────────────────────────────────────────

export function knightCape(c: PartCtx): void {
  const { pen, main, trim } = c;
  const shoulder = (t: number): Pt => [lerp(122, 278, t), 236 + Math.sin(t * Math.PI) * -8];
  const hem = (t: number): Pt => {
    const x = lerp(74, 330, t);
    return [x, 664 + Math.sin(t * 19) * 7 + pen.noise(t * 6, 2) * 10 - Math.sin(t * Math.PI) * 6];
  };
  const pts: Pt[] = [];
  for (let i = 0; i <= 24; i++) pts.push(shoulder(i / 24));
  for (let i = 24; i >= 0; i--) {
    const t = i / 24;
    const p = hem(t);
    pts.push([p[0] + (i % 2 ? 4 : -2), p[1] + (i % 2 ? 0 : 9)]);
  }
  const fold = folds(pen, 5, 1, 2);
  const outline = smoothD(pts, true, 0.3);
  // lining turned out at the hem corners
  for (const t of [0, 1]) {
    const h = hem(t);
    const dir = t === 0 ? 1 : -1;
    pen.fill(smoothD([add(h, [0, -40]), add(h, [dir * 26, -6]), add(h, [dir * 6, 6])], true), trim.mid);
  }
  const clip = pen.engrave(outline, main, [
    { field: spanning(shoulder, hem, 430, 260), tone: (_x, _y, u, v) => fold(u, v) * (0.5 + u * 0.35), width: 2.7, gamma: 1.2, wobble: 1.1, step: 4.5 },
    { field: spanning(shoulder, hem, 430, 260), tone: (_x, _y, u, v) => clamp(fold(u, v) - 0.62) * 2, width: 1.2, color: main.hi, spacing: pen.spacing * 1.7 },
  ], { outline: 1 });
  pen.inClip(clip, () => {
    // curtain hooks' holes along the top hem
    for (let i = 0; i < 9; i++) {
      const p = shoulder(0.1 + i * 0.1);
      pen.fill(ellipseD(add(p, [0, 7]), 2, 2), NIGHT);
      pen.line(ellipseD(add(p, [0, 7]), 2.6, 2.6), "#cfd3da", 0.8, 0.7);
    }
  });
  // frayed threads at the hem
  for (let i = 0; i < 8; i++) {
    const p = hem(pen.rand());
    strawTuft(pen, p, 90, { count: 3, length: 9, spread: 30, width: 0.8, ink: main });
  }
}

// ─── Prop: card-and-foil sword ───────────────────────────────────────────────

export function knightSword(c: PartCtx): void {
  const { pen, main, trim } = c;
  const x = A.handR[0] + 4;
  const pommelY = 400, guardY = 476, tipY = 690;
  // blade
  const blade: Pt[] = [[x - 8, guardY + 4], [x + 8, guardY + 4], [x + 7, tipY - 34], [x, tipY], [x - 7, tipY - 34]];
  foil(c, polyD(blade), [x - 8, guardY, x + 8, tipY], (bx, by) => {
    const u = clamp((bx - x + 8) / 16);
    return clamp((u < 0.5 ? 0.85 - u * 0.3 : 0.35 - (u - 0.5) * 0.3) + Math.sin(by * 0.05) * 0.05);
  }, 150, main);
  pen.line(polyline([[x, guardY + 10], [x, tipY - 30]]), NIGHT, 1.6, 0.7);
  pen.line(polyline([[x - 1.4, guardY + 10], [x - 1.4, tipY - 30]]), PAPER, 0.8, 0.8);
  // crossguard
  const guard: Pt[] = [[x - 34, guardY - 4], [x + 34, guardY - 4], [x + 38, guardY + 4], [x - 38, guardY + 4]];
  foil(c, smoothD(guard), [x - 38, guardY - 4, x + 38, guardY + 4], (gx) => clamp(0.9 - (gx - x + 38) / 90), 152, main);
  bottleCap(pen, [x - 38, guardY], 5.5, inkOf("#cfd3da"), { mark: "none", tilt: 1 });
  bottleCap(pen, [x + 38, guardY], 5.5, inkOf("#cfd3da"), { mark: "none", tilt: 1 });
  // string-wrapped grip
  const grip: Pt[] = [[x - 6, pommelY + 8], [x + 6, pommelY + 8], [x + 6, guardY - 4], [x - 6, guardY - 4]];
  pen.engrave(polyD(grip), trim, [
    { field: linear([x - 6, pommelY + 8, x + 6, guardY - 4], -62), tone: (gx) => clamp(0.85 - (gx - x + 6) / 16), width: 2.2, spacing: 3 },
  ], { outline: 0.8 });
  // pommel: a bottle cap
  bottleCap(pen, [x, pommelY + 2], 10, trim, { mark: "star" });
  void LEATHER;
}
