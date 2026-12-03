/** The Burlap Scarecrow — coffee sack, retired flannel, patched jeans, milk-jug lantern. */
import { ellipseD, linear, polyD, polyline, rings, smoothD, spokes, tubeLong } from "@/lib/art/core/engrave";
import { NIGHT, PAPER, inkOf } from "@/lib/art/core/ink";
import { type Pt, add, clamp, cylinderTone, lerp, lerpPt, qbez, smoothstep } from "@/lib/art/core/math";
import { bottleCap, burlapLayers, plaidLayers, stitches, strawTuft } from "@/lib/art/core/materials";
import { A, type PartCtx, faceMatrix } from "@/lib/art/figure/anchors";
import { bulge, emptyEyes, folds, profileDown, profilePts, spineShape } from "./shared";

const STRAW = inkOf("#d2b45e");
const TWINE = "#c9b07a";
const YARN_DARK = "#2a2230";
const LEATHER = inkOf("#4e3a2a");
const BURLAP = inkOf("#a88d5e");

// ─── Head: sack mask + sun hat ───────────────────────────────────────────────

export function scarecrowSack(c: PartCtx): void {
  const { pen, main, trim } = c;
  // Straw sticking out under the hat, behind the sack.
  strawTuft(pen, [150, 112], 160, { count: 16, length: 34, spread: 50, ink: STRAW, width: 1.6 });
  strawTuft(pen, [252, 112], 20, { count: 16, length: 34, spread: 50, ink: STRAW, width: 1.6 });

  // Sack head: a soft bulging bag gathered at the neck.
  const head: Pt[] = [
    [150, 100], [176, 92], [224, 92], [252, 102], [262, 140], [256, 180], [236, 204], [222, 210],
    [178, 210], [162, 202], [144, 178], [140, 138],
  ];
  const hd = smoothD(head, true, 0.5);
  const hb = bulge([192, 146], 64, 68, 0.14);
  const clip = pen.engrave(hd, main, burlapLayers([136, 88, 266, 214], (x, y) => hb(x, y), main, 3.3), { outline: 1 });
  pen.inClip(clip, () => {
    // seam down the side, coarse whip stitches
    const seam: Pt[] = Array.from({ length: 12 }, (_, i) => [244 + Math.sin(i * 0.6) * 2, lerp(104, 200, i / 11)] as Pt);
    stitches(pen, seam, TWINE, { style: "whip", gap: 8, size: 3.6, width: 1.3 });
    // shading on the right
    pen.s.path(pen.hatchD({ field: linear([136, 88, 266, 214], 70), tone: (x) => smoothstep(0.62, 1, (x - 136) / 130) * 0.9, width: 2.6, spacing: 3 }), { fill: NIGHT, opacity: 0.6 });
  });
  // Face: cut eye holes outlined with big yarn stitches, a stitched grin.
  for (const [ex, ey] of [[180, 146], [222, 144]] as Pt[]) {
    pen.fill(ellipseD([ex, ey], 12, 10), NIGHT);
    const ring: Pt[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ring.push([ex + Math.cos(a) * 14, ey + Math.sin(a) * 12]);
    }
    stitches(pen, ring, YARN_DARK, { style: "whip", gap: 6, size: 3, width: 2 });
    stitches(pen, ring.map(([x, y]) => [x - 0.6, y - 0.6] as Pt), TWINE, { style: "whip", gap: 6, size: 3, width: 0.7 });
  }
  emptyEyes(pen, [181, 147], [222, 145], 2.2);
  const grin: Pt[] = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return [lerp(170, 232, t), 182 + Math.sin(t * Math.PI) * 10] as Pt;
  });
  pen.line(polyline(grin), YARN_DARK, 2.2, 0.9);
  stitches(pen, grin, YARN_DARK, { style: "cross", gap: 7, size: 4, width: 1.8 });
  stitches(pen, grin.map(([x, y]) => [x - 0.6, y - 0.6] as Pt), TWINE, { style: "cross", gap: 7, size: 4, width: 0.6 });
  // a sack print, half washed out
  const m = faceMatrix([166, 118], [208, 116], [166, 128]);
  pen.s.text(0, 0, "No. 7 · ARABICA", `font:700 6.5px ui-monospace,monospace;letter-spacing:.8px;fill:${NIGHT};opacity:.35`, m);

  // Gathered neck with a twine tie, and the frayed flare below.
  const flare: Pt[] = [[176, 208], [224, 208], [244, 236], [156, 236]];
  pen.engrave(polyD(flare), main, burlapLayers([150, 206, 250, 238], (x) => clamp(0.8 - (x - 156) / 120), main, 3), { outline: 0.8 });
  strawTuft(pen, [170, 234], 100, { count: 10, length: 12, spread: 30, width: 0.9, ink: BURLAP });
  strawTuft(pen, [228, 234], 80, { count: 10, length: 12, spread: 30, width: 0.9, ink: BURLAP });
  for (let k = 0; k < 3; k++) pen.line(polyline([[174, 210 + k * 3], [200, 213 + k * 3], [226, 210 + k * 3]]), TWINE, 2.2, 0.95);
  pen.line(smoothD([[214, 214], [226, 228], [222, 240]], false), TWINE, 1.8, 0.95);

  // Sun hat: crown with a pinch, floppy brim, frayed edge, stitched patch.
  const bc: Pt = [200, 106];
  const brimRx = 104, brimRy = 25;
  const brim = smoothD(Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const droop = Math.sin(a) > 0 ? Math.sin(a) * 6 + (Math.cos(a) > 0.6 ? 6 : 0) : 0;
    return [bc[0] + Math.cos(a) * brimRx, bc[1] + Math.sin(a) * brimRy + droop + pen.noise(i, 2) * 2] as Pt;
  }), true, 0.5);
  pen.engrave(brim, trim, [
    { field: rings(bc, 40, brimRx, 10, brimRy + 6), tone: (x, y) => clamp(0.85 - (x - bc[0] + 100) / 330 - (y - bc[1]) / 70), width: 2, spacing: 3, wobble: 0.6 },
    { field: spokes(bc, 40, brimRx + 4, 0, 360, 0.25), tone: (x, y) => clamp(0.6 - (x - bc[0] + 100) / 380 - (y - bc[1]) / 90), width: 1.1, spacing: 3.6, color: trim.hi },
  ], { outline: 1 });
  // frayed straw around the brim edge
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + pen.rand() * 0.1;
    const p: Pt = [bc[0] + Math.cos(a) * (brimRx - 2), bc[1] + Math.sin(a) * (brimRy - 1) + (Math.sin(a) > 0 ? 6 : 0)];
    strawTuft(pen, p, (a * 180) / Math.PI, { count: 3, length: 9, spread: 40, width: 0.8, ink: STRAW });
  }
  const crown: Pt[] = [[150, 108], [154, 64], [178, 46], [200, 54], [224, 44], [248, 62], [252, 108]];
  const crownD = smoothD([...crown, [200, 116]], true, 0.4);
  const cb = bulge([188, 76], 62, 46, 0.14);
  const cc = pen.engrave(crownD, trim, [
    { field: linear([146, 40, 256, 118], 0), tone: (x, y) => cb(x, y), width: 2.1, spacing: 3, wobble: 0.6 },
    { field: linear([146, 40, 256, 118], 90), tone: (x, y) => clamp(cb(x, y) - 0.5) * 1.6, width: 1, spacing: 3.2, color: trim.hi },
  ], { outline: 1 });
  pen.inClip(cc, () => {
    // the pinch
    pen.line(smoothD([[200, 54], [198, 72], [201, 92]], false), NIGHT, 2.4, 0.7);
    // band: a strip of flannel
    pen.fill(polyD([[150, 92], [252, 92], [252, 106], [150, 106]]), main.base);
    for (const l of plaidLayers([150, 92, 252, 106], (x) => clamp(0.85 - (x - 150) / 140), inkOf("#a83a2c"), inkOf("#24314a"), 22)) {
      pen.s.path(pen.hatchD(l), { fill: l.color ?? PAPER, opacity: l.opacity });
    }
  });
  // patch with cross stitches
  const patch: Pt[] = [[214, 58], [238, 62], [236, 84], [212, 80]];
  pen.engrave(polyD(patch), BURLAP, burlapLayers([210, 56, 240, 86], () => 0.6, BURLAP, 2.6), { outline: 0.8 });
  stitches(pen, [...patch, patch[0]!], YARN_DARK, { style: "cross", gap: 6, size: 2.2, width: 1.1 });
  // crow feather tucked into the band
  const fq = spineShape((t) => qbez([158, 96], [140, 60], [150, 30], t), (t) => 9 * Math.sin(Math.PI * Math.min(1, t * 1.1)), 16);
  pen.engrave(polyD(fq.pts), inkOf("#2c2834"), [{ field: fq.across, tone: (_x, _y, u) => clamp(0.8 - u * 0.6), width: 1.2, spacing: 2 }], { outline: 0.6 });
}

// ─── Torso: patched flannel ──────────────────────────────────────────────────

export function scarecrowFlannel(c: PartCtx): void {
  const { pen, main, trim } = c;
  const top = 234, bottom = 432;
  const L = (t: number) => lerp(130, 148, smoothstep(0, 0.6, t)) + pen.noise(t * 5, 1) * 2;
  const R = (t: number) => lerp(270, 252, smoothstep(0, 0.6, t)) + pen.noise(t * 5, 2) * 2;
  const neck = (x: number) => top + 20 * Math.exp(-(((x - 200) / 24) ** 2));
  const hem = (x: number) => bottom - 10 * Math.cos(((x - 200) / 60) * 1.3);
  const shirt = profilePts(top, bottom, L, R, 28, neck, (x) => hem(x));
  const fold = folds(pen, 2.4, 0.7, 31);
  const light = (_x: number, _y: number, u: number, v: number) => clamp(fold(u, v) * 1.05 + 0.08);
  const box: [number, number, number, number] = [126, 226, 274, 440];
  const toneAt = (x: number, y: number) => {
    const u = (y - top) / (bottom - top);
    const t = clamp(u);
    const v = clamp((x - L(t)) / (R(t) - L(t) || 1));
    return light(x, y, t, v);
  };
  const clip = pen.engrave(polyD(shirt), main, plaidLayers(box, toneAt, main, trim, 32, 2), { fill: main.base, outline: 1 });
  pen.inClip(clip, () => {
    // fold shadows
    pen.s.path(pen.hatchD({ field: profileDown(top, bottom, L, R), tone: (_x, _y, u, v) => clamp(0.55 - fold(u, v)) * 1.6, width: 2.6, spacing: 3 }), { fill: NIGHT, opacity: 0.7 });
    // placket and buttons (bottle caps)
    pen.line(polyline([[201, top + 20], [203, bottom - 6]]), NIGHT, 1.6, 0.7);
    pen.line(polyline([[206, top + 20], [208, bottom - 6]]), main.hi, 0.8, 0.5);
    // patches
    const p1: Pt[] = [[150, 300], [184, 296], [186, 332], [152, 336]];
    pen.engrave(polyD(p1), BURLAP, burlapLayers([148, 294, 188, 338], () => 0.7, BURLAP, 3), { outline: 0.8 });
    stitches(pen, [...p1, p1[0]!], YARN_DARK, { style: "cross", gap: 6.5, size: 2.4, width: 1.3 });
    const p2: Pt[] = [[214, 370], [244, 366], [246, 396], [216, 398]];
    pen.engrave(polyD(p2), inkOf("#5e6e4e"), [{ field: linear([212, 364, 248, 400], 30), tone: () => 0.55, width: 1.6, spacing: 2.8 }], { outline: 0.8 });
    stitches(pen, [...p2, p2[0]!], TWINE, { style: "run", gap: 5, width: 1.2 });
    // chest pocket
    pen.line(polyD([[218, 288], [246, 286], [247, 316], [219, 318]]), NIGHT, 1.4, 0.6);
    pen.line(polyline([[218, 296], [246, 294]]), NIGHT, 1.2, 0.6);
  });
  for (const y of [272, 316, 360]) bottleCap(pen, [204, y], 5.5, inkOf("#c9ccd3"), { mark: "none" });
  // collar points
  for (const s of [-1, 1]) {
    const col: Pt[] = [[200 + s * 6, top + 22], [200 + s * 34, top - 2], [200 + s * 30, top + 30]];
    pen.engrave(polyD(col), main, plaidLayers([160, 228, 240, 270], () => (s < 0 ? 0.85 : 0.45), main, trim, 20), { outline: 0.9 });
  }
  strawTuft(pen, [200, top + 18], -90, { count: 12, length: 22, spread: 70, ink: STRAW, width: 1.4 });
  // rope belt with a knot and straw pushing out above and below it
  const belt = (x: number): number => 398 + Math.sin((x - 140) * 0.02) * 2;
  const bp: Pt[] = Array.from({ length: 24 }, (_, i) => [lerp(146, 254, i / 23), belt(lerp(146, 254, i / 23))] as Pt);
  pen.line(polyline(bp), "#6e5a3a", 7, 1);
  for (let i = 0; i < 30; i++) {
    const x = lerp(147, 253, i / 29);
    pen.line(polyline([[x - 2.5, belt(x) - 3], [x + 2.5, belt(x) + 3]]), TWINE, 1.4, 0.9);
  }
  pen.line(smoothD([[178, 398], [170, 416], [176, 438]], false), "#6e5a3a", 5, 1);
  pen.line(smoothD([[184, 398], [190, 418], [186, 442]], false), "#6e5a3a", 5, 1);
  pen.fill(ellipseD([181, 399], 7, 6), "#7a6440");
  strawTuft(pen, [234, 392], -60, { count: 8, length: 14, spread: 50, width: 1, ink: STRAW });
  strawTuft(pen, [160, 404], 110, { count: 8, length: 16, spread: 50, width: 1, ink: STRAW });
}

// ─── Arms: flannel sleeves, twine ties, straw for hands ──────────────────────

export function scarecrowSleeves(c: PartCtx): void {
  const { pen, main, trim } = c;
  for (const side of [-1, 1] as const) {
    const sh: Pt = side < 0 ? [A.shL[0] - 2, A.shL[1] + 4] : [A.shR[0] + 2, A.shR[1] + 4];
    const wr: Pt = side < 0 ? [A.handL[0] - 4, A.handL[1] - 14] : [A.handR[0] + 4, A.handR[1] - 14];
    const spine = (t: number): Pt => qbez(sh, [sh[0] + side * 14, lerp(sh[1], wr[1], 0.5)], wr, t);
    const sl = spineShape(spine, (t) => lerp(36, 28, t) + Math.sin(t * 12) * 1.2, 26);
    const box: [number, number, number, number] = [Math.min(sh[0], wr[0]) - 26, sh[1] - 20, Math.max(sh[0], wr[0]) + 26, wr[1] + 20];
    const tone = (x: number) => cylinderTone(clamp((x - box[0]) / (box[2] - box[0])) * (side < 0 ? 1 : -1) + (side < 0 ? 0 : 1)) * 0.95;
    const clip = pen.engrave(smoothD(sl.pts, true, 0.2), main, plaidLayers(box, (x) => tone(x), main, trim, 26, side * 8), { fill: main.base, outline: 1 });
    pen.inClip(clip, () => {
      // wrinkles at the elbow
      for (let k = 0; k < 3; k++) {
        const t = 0.45 + k * 0.05;
        pen.line(polyline([lerpPt(sl.left(t), sl.right(t + 0.02), 0.1), lerpPt(sl.left(t), sl.right(t + 0.02), 0.7)]), NIGHT, 1.4, 0.6);
      }
      if (side > 0) {
        const pc = spine(0.42);
        const patch: Pt[] = [add(pc, [-10, -10]), add(pc, [11, -9]), add(pc, [10, 12]), add(pc, [-11, 11])];
        pen.engrave(polyD(patch), BURLAP, burlapLayers([pc[0] - 12, pc[1] - 12, pc[0] + 12, pc[1] + 12], () => 0.55, BURLAP, 2.6), { outline: 0.7 });
        stitches(pen, [...patch, patch[0]!], YARN_DARK, { style: "cross", gap: 5.5, size: 2, width: 1 });
      }
    });
    // rolled cuff + twine tie
    const l = sl.left(0.94), r = sl.right(0.94);
    pen.line(polyline([l, r]), NIGHT, 6, 0.6);
    pen.line(polyline([add(l, [0, -2]), add(r, [0, -2])]), main.hi, 1.4, 0.6);
    for (let k = 0; k < 3; k++) pen.line(polyline([add(l, [0, 3 + k * 2.4]), add(r, [0, 3 + k * 2.4])]), TWINE, 1.5, 0.95);
    // straw hands
    const wrist = spine(1);
    strawTuft(pen, wrist, 90 + side * 8, { count: 30, length: 44, spread: 46, ink: STRAW, width: 1.7, droop: 0.1 });
  }
}

// ─── Legs: patched jeans and worn boots ──────────────────────────────────────

export function scarecrowJeans(c: PartCtx): void {
  const { pen, main, trim } = c;
  for (const side of [-1, 1] as const) {
    const cx = 200 + side * 30;
    // leg
    const top = A.hipY - 16, bottom = A.ankleY - 6;
    const LL = (t: number) => lerp(cx - 30, cx - 22, t) + (side < 0 ? -t * 4 : 0);
    const RR = (t: number) => lerp(cx + 30, cx + 22, t) + (side > 0 ? t * 4 : 0);
    const leg = profilePts(top, bottom, LL, RR, 24, undefined, (x, i) => bottom + (i % 2 ? 4 : -2) + pen.noise(x * 0.3, 7) * 2);
    const fold = folds(pen, 1.6, 0.7, 40 + side);
    const clip = pen.engrave(polyD(leg), main, [
      { field: profileDown(top, bottom, LL, RR), tone: (_x, _y, u, v) => clamp(fold(u, side < 0 ? v : 1 - v * 0.9) * 0.95), width: 2.2, wobble: 0.6, gamma: 1.1 },
      { field: linear([cx - 36, top, cx + 36, bottom], 62), tone: (x, y) => clamp(0.55 - (x - cx + 30) / 120 + pen.noise(x * 0.05, y * 0.02) * 0.2), width: 0.8, spacing: 2.4, color: main.hi, opacity: 0.6 },
    ], { outline: 1 });
    pen.inClip(clip, () => {
      // knee wear: lighter stipple
      pen.dots([cx - 24, A.kneeY - 30, cx + 24, A.kneeY + 20], 340, (x, y) => clamp(1 - Math.hypot(x - cx, (y - A.kneeY) * 0.8) / 28), PAPER, 1, 0.5);
      // outseam with orange double stitch
      const seam: Pt[] = Array.from({ length: 14 }, (_, i) => [side < 0 ? LL(i / 13) + 5 : RR(i / 13) - 5, lerp(top, bottom, i / 13)] as Pt);
      stitches(pen, seam, "#d08a3c", { style: "run", gap: 4.4, width: 0.8 });
      stitches(pen, seam.map(([x, y]) => [x + side * -2.6, y] as Pt), "#d08a3c", { style: "run", gap: 4.4, width: 0.8 });
      // patch on one knee
      if (side < 0) {
        const pc: Pt = [cx + 2, A.kneeY - 4];
        const patch: Pt[] = [add(pc, [-17, -16]), add(pc, [16, -18]), add(pc, [18, 15]), add(pc, [-16, 17])];
        pen.engrave(polyD(patch), trim, [{ field: linear([pc[0] - 20, pc[1] - 20, pc[0] + 20, pc[1] + 20], -40), tone: () => 0.62, width: 1.8, spacing: 2.8 }], { outline: 0.8 });
        stitches(pen, [...patch, patch[0]!], YARN_DARK, { style: "whip", gap: 5, size: 2.4, width: 1.2 });
      } else {
        // a tear with threads across
        const t0: Pt = [cx - 6, A.kneeY - 50];
        pen.fill(smoothD([t0, add(t0, [16, -4]), add(t0, [18, 6]), add(t0, [2, 8])], true), NIGHT);
        for (let k = 0; k < 4; k++) pen.line(polyline([add(t0, [3 + k * 4, -2]), add(t0, [4 + k * 4, 7])]), PAPER, 0.7, 0.8);
      }
    });
    // worn boots, over the hem
    const fy = A.footY;
    const boot: Pt[] = [[cx - 20, fy - 50], [cx + 18, fy - 50], [cx + 20, fy - 14], [cx + side * 36 + (side > 0 ? 4 : -4), fy - 10], [cx + side * 40, fy], [cx - side * 22, fy + 2], [cx - side * 24, fy - 16]];
    const bb = bulge([cx - 6, fy - 30], 30, 34, 0.12);
    const bc = pen.engrave(smoothD(boot, true, 0.25), LEATHER, [
      { field: linear([cx - 44, fy - 52, cx + 44, fy + 4], 80), tone: (x, y) => bb(x, y), width: 2, spacing: 2.8 },
    ], { outline: 0.9 });
    pen.inClip(bc, () => {
      pen.line(polyline([[cx - 22, fy - 8], [cx + side * 38, fy - 5]]), NIGHT, 2.6, 0.8);
      stitches(pen, [[cx - 22, fy - 12], [cx + side * 36, fy - 9]], TWINE, { style: "run", gap: 5, width: 0.8 });
      pen.fill(ellipseD([cx + side * 26, fy - 18], 4, 2.6), NIGHT);
    });
    // straw out of the hem
    strawTuft(pen, [cx, bottom - 2], 90, { count: 16, length: 22, spread: 80, ink: STRAW, width: 1.3 });
  }
  // waistband and belt loops
  pen.engrave(polyD([[166, A.hipY - 22], [234, A.hipY - 22], [262, A.hipY - 8], [138, A.hipY - 8]]), main, [
    { field: linear([138, A.hipY - 22, 262, A.hipY - 8], 0), tone: (x) => clamp(0.8 - (x - 138) / 160), width: 1.6, spacing: 2.6 },
  ], { outline: 0.8 });
}

// ─── Prop: milk-jug jack-o'-lantern ──────────────────────────────────────────

export function scarecrowLantern(c: PartCtx): void {
  const { pen, main, trim } = c;
  const hand: Pt = [A.handR[0] + 4, A.handR[1] + 10];
  const jc: Pt = [hand[0] + 6, 552];
  // glow halo first
  for (let k = 0; k < 4; k++) pen.fill(ellipseD(jc, 70 - k * 14, 66 - k * 13), trim.color, 0.05 + k * 0.03);
  // twine handle
  pen.line(smoothD([hand, [hand[0] - 10, 478], [jc[0] - 22, 498]], false), TWINE, 1.8, 0.95);
  pen.line(smoothD([hand, [hand[0] + 16, 476], [jc[0] + 20, 500]], false), TWINE, 1.8, 0.95);
  // jug body: rounded box, handle loop, cap
  const body: Pt[] = [[jc[0] - 30, 506], [jc[0] + 22, 500], [jc[0] + 34, 520], [jc[0] + 36, 590], [jc[0] + 28, 604], [jc[0] - 30, 606], [jc[0] - 38, 590], [jc[0] - 38, 522]];
  const jb = bulge([jc[0] - 8, 540], 44, 60, 0.18);
  const clip = pen.engrave(smoothD(body, true, 0.3), main, [
    { field: linear([jc[0] - 40, 496, jc[0] + 38, 608], 90), tone: (x, y) => jb(x, y) * 0.75, width: 1.6, spacing: 2.8 },
  ], { fill: `color-mix(in oklab,${main.color} 30%,${trim.color} 25%)`, outline: 1.1, outlineColor: main.hi });
  pen.inClip(clip, () => {
    // inner glow through the translucent plastic
    pen.fill(ellipseD([jc[0] - 2, 566], 34, 30), trim.color, 0.35);
    pen.fill(ellipseD([jc[0] - 2, 572], 18, 14), "#ffe0a0", 0.35);
    // moulded ribs
    for (const y of [528, 590]) pen.line(polyline([[jc[0] - 38, y], [jc[0] + 36, y - 2]]), main.hi, 0.8, 0.5);
  });
  // carved face: holes glowing bright
  const glow = "#ffcf7a";
  const face: Pt[][] = [
    [[jc[0] - 22, 552], [jc[0] - 8, 548], [jc[0] - 14, 536]],
    [[jc[0] + 6, 548], [jc[0] + 20, 552], [jc[0] + 12, 535]],
    [[jc[0] - 4, 560], [jc[0] + 2, 560], [jc[0] - 1, 552]],
    [[jc[0] - 24, 570], [jc[0] - 16, 578], [jc[0] - 10, 572], [jc[0] - 4, 582], [jc[0] + 4, 574], [jc[0] + 10, 582], [jc[0] + 16, 572], [jc[0] + 24, 568], [jc[0] + 14, 590], [jc[0] - 14, 590]],
  ];
  for (const f of face) {
    pen.fill(polyD(f), glow);
    pen.line(polyD(f), trim.color, 1.2, 0.9);
  }
  // jug handle & cap
  const hd = smoothD([[jc[0] + 8, 502], [jc[0] + 34, 490], [jc[0] + 40, 514], [jc[0] + 30, 520], [jc[0] + 30, 508], [jc[0] + 14, 508]], true);
  pen.engrave(hd, main, [{ field: tubeLong([jc[0] + 10, 504], [jc[0] + 38, 504], 8, 8), tone: () => 0.5, width: 1.3, spacing: 2.4 }], { fill: `color-mix(in oklab,${main.color} 40%,${NIGHT})`, outline: 0.8 });
  bottleCap(pen, [jc[0] - 14, 500], 8, inkOf("#3c8a55"), { tilt: 0.45, mark: "none" });
  void rings;
}
