/** Tin Lantern: a food tin punched with stars and a moon, and a foil cone lid with a wire bail. */
import { ellipseD, polyD, polyline, rings, smoothD } from "@/lib/art/core/engrave";
import { NIGHT, PAPER } from "@/lib/art/core/ink";
import { type Pt, add, clamp, lambert, lerp, lerpPt, rad, smoothstep } from "@/lib/art/core/math";
import { foilLayers } from "@/lib/art/core/materials";
import { PathWriter } from "@/lib/art/core/svg";
import type { PartCtx } from "@/lib/art/figure/anchors";
import { metal, spineShape } from "@/lib/art/parts/shared";
import { GLOW, KA } from "@/lib/art/knickknack/anchors";
import { arcPts, contactShadow, cylinderOutline, onCyl } from "@/lib/art/knickknack/shared";


/** The tin: a vertical cylinder standing on the plinth with its closed end up at topC. */
export const TIN = { cx: KA.topC[0], top: KA.topC[1], bottom: KA.floorY, rx: 74, ry: 74 * 0.226 } as const;

/** Lambert tone of a vertical cylinder at angle θ (0 = facing us), seen from slightly above. */
const cylTone = (th: number, ambient = 0.1): number => lambert(Math.sin(th), 0.04, Math.cos(th), ambient);

// ─── Body ────────────────────────────────────────────────────────────────────

export function lanternBody(c: PartCtx): void {
  const { pen, main, trim } = c;
  const { cx, top, bottom, rx, ry } = TIN;
  contactShadow(pen, [cx + 8, bottom + 3], rx + 10, ry + 5, 0.85);

  // Bead rows pressed into the tin, and the painted band near the foot.
  const beads = [0.075, 0.115, 0.155, 0.7, 0.74, 0.78];
  const bandV0 = 0.83, bandV1 = 0.935;
  const H = bottom - top;
  const bead = (v: number): number => {
    let s = 0;
    for (const b of beads) {
      const d = (v - b) * H;
      if (Math.abs(d) < 5) s += Math.sin((d / 5) * Math.PI) * -1;
    }
    return s; // > 0 on the lit upper flank of a bead, < 0 underneath
  };
  const sideField = {
    map: (u: number, v: number): Pt => onCyl(cx, lerp(top, bottom, v), rx, ry, (u - 0.5) * Math.PI),
    lenU: rx * 2.6,
    lenV: H,
  };
  const outline = polyD(cylinderOutline(cx, top, bottom, rx, ry));
  const sideTone = (x: number, y: number, u: number, v: number) => {
    const th = (u - 0.5) * Math.PI;
    const t = cylTone(th) * 0.92 + bead(v) * 0.22 + pen.noise(x * 0.03, y * 0.08) * 0.05;
    return metal(clamp(t), 0.74);
  };
  const clip = pen.engrave(outline, main, [
    { field: sideField, tone: sideTone, width: 2.3, wobble: 0.35, gamma: 1.1 },
    // fine vertical brushing in the light
    { field: { map: (u, v) => onCyl(cx, lerp(top, bottom, u), rx, ry, (v - 0.5) * Math.PI), lenU: H, lenV: rx * 2.4 }, tone: (x, y, u, v) => clamp(sideTone(x, y, v, u) - 0.55) * 1.6, width: 0.9, spacing: pen.spacing * 1.25, color: main.hi, breaks: 0.3 },
  ], { outline: 1, outlineColor: main.hi, outlineOpacity: 0.5 });

  pen.inClip(clip, () => {
    // painted band: red enamel, a little worn
    const b0 = lerp(top, bottom, bandV0), b1 = lerp(top, bottom, bandV1);
    const band = [...arcPts([cx, b0], rx + 1, ry, Math.PI, 0, 30), ...arcPts([cx, b1], rx + 1, ry, 0, Math.PI, 30)];
    pen.fill(polyD(band), trim.base);
    pen.s.path(pen.hatchD({
      field: { map: (u, v) => onCyl(cx, lerp(b0, b1, v), rx, ry, (u - 0.5) * Math.PI), lenU: rx * 2.6, lenV: b1 - b0 },
      tone: (x, y, u) => clamp(cylTone((u - 0.5) * Math.PI) * 0.95 + pen.noise(x * 0.2, y * 0.2) * 0.08),
      spacing: 2.6, width: 1.9, wobble: 0.3,
    }), { fill: trim.line });
    // folk-painted wave and dots
    const wave: Pt[] = [];
    for (let i = 0; i <= 60; i++) {
      const th = lerp(-1.45, 1.45, i / 60);
      wave.push(onCyl(cx, lerp(b0, b1, 0.5) + Math.sin(th * 9) * 2.6, rx, ry, th));
    }
    pen.line(polyline(wave), trim.hi, 1.1, 0.8);
    // chips where the tin shows through
    for (let k = 0; k < 9; k++) {
      const th = lerp(-1.2, 1.2, pen.rand());
      const p = onCyl(cx, lerp(b0 + 2, b1 - 2, pen.rand()), rx, ry, th);
      pen.line(polyline([p, add(p, [2 + pen.rand() * 3, (pen.rand() - 0.5) * 1.2])]), main.hi, 1, 0.7);
    }
    pen.line(polyline(arcPts([cx, b0], rx, ry, Math.PI, 0, 30)), NIGHT, 1, 0.6);
    pen.line(polyline(arcPts([cx, b1], rx, ry, Math.PI, 0, 30)), NIGHT, 1, 0.6);
    // bead rows: a lit upper flank and a dark groove under each rib
    for (const b of beads) {
      const y = lerp(top, bottom, b);
      pen.line(polyline(arcPts([cx, y - 2.2], rx, ry, Math.PI * 0.97, Math.PI * 0.03, 36)), main.hi, 1.1, 0.75);
      pen.line(polyline(arcPts([cx, y + 2.4], rx, ry, Math.PI * 0.99, Math.PI * 0.01, 36)), NIGHT, 1.5, 0.6);
    }
    // welded side seam
    const seamTh = -0.95;
    pen.line(polyline([onCyl(cx, top + 6, rx, ry, seamTh), onCyl(cx, bottom - 6, rx, ry, seamTh)]), NIGHT, 1.2, 0.55);
    pen.line(polyline([onCyl(cx, top + 6, rx, ry, seamTh + 0.03), onCyl(cx, bottom - 6, rx, ry, seamTh + 0.03)]), main.hi, 0.6, 0.6);
    // rolled seams top and bottom
    for (const [y, dir] of [[top, 1], [bottom, -1]] as [number, number][]) {
      const lip = [...arcPts([cx, y], rx, ry, Math.PI, 0, 30), ...arcPts([cx, y + dir * 6], rx, ry, 0, Math.PI, 30)];
      pen.fill(polyD(lip), main.mid, 0.9);
      pen.line(polyline(arcPts([cx, y + dir * 1.5], rx, ry, Math.PI * 0.95, Math.PI * 0.2, 24)), main.hi, 1.2, 0.8);
      pen.line(polyline(arcPts([cx, y + dir * 6], rx, ry, Math.PI, 0, 30)), NIGHT, 1.1, 0.7);
    }
  });
  pen.rim(clip, sideField, (_x, _y, u) => smoothstep(0.8, 1, u), 0.9);

  punchedHoles(c);

  // Closed end on top: rolled rim, recessed panel with pressed rings.
  const tc: Pt = [cx, top];
  pen.fill(ellipseD(tc, rx, ry), main.mid);
  pen.engrave(ellipseD([cx, top + 1.2], rx - 4, ry - 1.2), main, [
    {
      field: rings([cx, top + 1.6], 3, rx - 4, 1, ry - 1.2),
      tone: (x, y) => {
        const dx = (x - cx) / (rx - 4), dy = (y - top - 1.6) / (ry - 1.2);
        const r = Math.hypot(dx, dy);
        const ring = r > 0.86 ? 0.25 : (r > 0.62 && r < 0.68) || (r > 0.36 && r < 0.42) ? 0.9 : 0.5;
        return clamp(ring * (0.85 - dx * 0.3 - dy * 0.2));
      },
      spacing: 2.4, width: 1.5,
    },
  ], { outline: 0.8, outlineColor: NIGHT, outlineOpacity: 0.7 });
  pen.line(ellipseD(tc, rx, ry), main.hi, 1.2, 0.8);
  pen.line(polyline(arcPts(tc, rx - 1.5, ry - 0.6, Math.PI * 1.05, Math.PI * 1.6, 16)), PAPER, 1.3, 0.55);
}

/** Holes punched with a nail: a crescent moon, stars and scattered pricks. Each one lets light out. */
function punchedHoles(c: PartCtx): void {
  const { pen, main } = c;
  const { cx, top, bottom, rx, ry } = TIN;
  const holes: [number, number, number][] = []; // X (arc length from front), y, radius
  const add2 = (X: number, y: number, r: number) => holes.push([X, y, r]);
  // crescent moon, upper left
  const mc: Pt = [-34, 214];
  for (let i = 0; i < 22; i++) {
    const a = rad(lerp(60, 300, i / 21));
    add2(mc[0] + Math.cos(a) * 22, mc[1] + Math.sin(a) * 22, 2.3);
  }
  for (let i = 0; i < 13; i++) {
    const a = rad(lerp(118, 242, i / 12));
    add2(mc[0] + 9 + Math.cos(a) * 15.5, mc[1] - 3 + Math.sin(a) * 15.5, 2);
  }
  // stars: dots on the five points and along the edges
  const star = (sc: Pt, R: number, r0: number, rot = -90) => {
    const v: Pt[] = [];
    for (let i = 0; i < 10; i++) {
      const a = rad(rot + i * 36);
      const rr = i % 2 === 0 ? R : R * 0.42;
      v.push([sc[0] + Math.cos(a) * rr, sc[1] + Math.sin(a) * rr]);
    }
    for (let i = 0; i < 10; i++) {
      const a = v[i]!, b = v[(i + 1) % 10]!;
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (r0 * 2.6)));
      for (let k = 0; k < n; k++) {
        const p = lerpPt(a, b, k / n);
        add2(p[0], p[1], i % 2 === 0 ? r0 : r0 * 0.85);
      }
    }
    add2(sc[0], sc[1], r0 * 1.1);
  };
  star([30, 218], 17, 1.9);
  star([-6, 262], 10, 1.5, -80);
  star([58, 270], 9, 1.4, -100);
  star([-72, 268], 8, 1.3);
  // scattered pricks: little stars with four rays
  const tw: Pt[] = [[2, 196], [-60, 186], [80, 200], [44, 182], [-20, 236], [20, 292], [-46, 296], [88, 240], [-90, 230], [6, 228]];
  for (const [X, y] of tw) {
    add2(X, y, 1.6);
    for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]] as Pt[]) add2(X + dx, y + dy, 0.9);
  }
  // a dotted border above the painted band
  const yb = lerp(top, bottom, 0.81);
  for (let X = -120; X <= 120; X += 7) add2(X, yb, 1.2);

  const lit = new PathWriter();
  const sizes: { k: number; pw: PathWriter }[] = [];
  const writer = (k: number): PathWriter => {
    let g = sizes.find((e) => e.k === k);
    if (!g) sizes.push((g = { k, pw: new PathWriter() }));
    return g.pw;
  };
  for (const [X, y, r] of holes) {
    const th = X / rx;
    if (Math.abs(th) > 1.38) continue;
    const p = onCyl(cx, y, rx, ry, th);
    const k = Math.round(r * 2 * Math.max(0.45, Math.cos(th)) * 2) / 2;
    writer(k).dot(p);
    lit.dot(add(p, [k * 0.32, k * 0.34]));
  }
  for (const g of sizes) pen.s.path(g.pw.toString(), { stroke: GLOW, width: g.k + 6, cap: "round", opacity: 0.12 });
  for (const g of sizes) pen.s.path(g.pw.toString(), { stroke: NIGHT, width: g.k + 2.2, cap: "round", opacity: 0.9 });
  pen.s.path(lit.toString(), { stroke: main.hi, width: 1.1, cap: "round", opacity: 0.75 });
  for (const g of sizes) pen.s.path(g.pw.toString(), { stroke: GLOW, width: g.k, cap: "round" });
}

// ─── Lid ─────────────────────────────────────────────────────────────────────

const LID = { rx: 80, ry: 80 * 0.226, apexY: 113, lip: 6 } as const;

export function lanternLid(c: PartCtx): void {
  const { pen, main, trim } = c;
  const cc = KA.topC;
  const { rx, ry, apexY, lip } = LID;
  const apex: Pt = [cc[0], apexY];
  const rimAt = (phi: number): Pt => onCyl(cc[0], cc[1], rx, ry, phi);
  // tangent points of the cone's silhouette on the rim (searched numerically, back half)
  const tangent = (from: number, to: number): number => {
    let best = from, bestErr = Infinity;
    for (let i = 0; i <= 400; i++) {
      const phi = lerp(from, to, i / 400);
      const e = rimAt(phi);
      const t: Pt = [Math.cos(phi) * rx, -Math.sin(phi) * ry];
      const err = Math.abs((e[0] - apex[0]) * t[1] - (e[1] - apex[1]) * t[0]);
      if (err < bestErr) { bestErr = err; best = phi; }
    }
    return best;
  };
  const phiL = tangent(-Math.PI * 0.5, -Math.PI * 0.98);
  const phiR = tangent(Math.PI * 0.5, Math.PI * 0.98);

  // a little shadow where the lid sits
  pen.fill(ellipseD([cc[0] + 5, cc[1] + lip + 1], rx - 6, ry * 0.8), NIGHT, 0.4);

  // lip: a short turned-down band, crimped
  const lipPts = [...arcPts(cc, rx, ry, 0, Math.PI, 36), ...arcPts([cc[0], cc[1] + lip], rx, ry, Math.PI, 0, 36)];
  const lipClip = pen.engrave(polyD(lipPts), main, [
    { field: { map: (u, v) => onCyl(cc[0], cc[1] + lerp(-1, lip + 1, v), rx, ry, (u - 0.5) * Math.PI), lenU: rx * 2.6, lenV: lip + 2 }, tone: (_x, _y, u) => metal(cylTone((u - 0.5) * Math.PI) * 0.9, 0.7), spacing: 2.2, width: 1.7 },
  ], { outline: 0.8 });
  pen.inClip(lipClip, () => {
    const cr = new PathWriter();
    for (let i = 1; i < 48; i++) {
      const phi = lerp(-Math.PI / 2, Math.PI / 2, i / 48);
      const a = onCyl(cc[0], cc[1], rx, ry, phi);
      cr.move(add(a, [0, 1])).line(add(a, [0, lip]));
    }
    pen.line(cr.toString(), NIGHT, 0.8, 0.5);
  });
  // holes for the bail
  const holeL = onCyl(cc[0], cc[1] + lip * 0.5, rx, ry, -1.38), holeR = onCyl(cc[0], cc[1] + lip * 0.5, rx, ry, 1.38);

  // cone: front of the rim from one tangent point round to the other, up to the apex
  const conePts: Pt[] = [apex];
  for (let i = 0; i <= 60; i++) conePts.push(rimAt(lerp(phiL, phiR, i / 60)));
  const coneD = polyD(conePts);
  const slopeA = Math.atan2(cc[1] - apexY + ry * 0.4, rx);
  const coneTone = (x: number, y: number) => {
    // azimuth of the point from the axis, via the rim point it lies toward
    const rel: Pt = [(x - apex[0]) / rx, 0];
    const f = clamp((y - apex[1]) / (cc[1] + ry - apex[1]), 0.05, 1);
    const sphi = clamp(rel[0] / f, -1, 1);
    const phi = Math.asin(sphi);
    const s = slopeA;
    const nx = Math.sin(phi) * Math.sin(s), nyUp = Math.cos(s), nz = Math.cos(phi) * Math.sin(s);
    const tau = rad(13);
    return lambert(nx, -(nyUp * Math.cos(tau) - nz * Math.sin(tau)), nyUp * Math.sin(tau) + nz * Math.cos(tau), 0.12);
  };
  const box: [number, number, number, number] = [cc[0] - rx - 2, apexY - 2, cc[0] + rx + 2, cc[1] + ry + 2];
  const coneClip = pen.engrave(coneD, main, foilLayers(box, (x, y) => clamp(coneTone(x, y) * 0.74), main, 41, 14), { fill: main.base, outline: 0.9, outlineColor: main.hi, outlineOpacity: 0.6 });
  pen.inClip(coneClip, () => {
    // the overlap where the slit card circle was closed into a cone
    const seamEnd = rimAt(-0.55);
    pen.line(polyline([apex, seamEnd]), NIGHT, 1.6, 0.7);
    pen.line(polyline([add(apex, [-0.8, 0.4]), add(seamEnd, [-1.2, -0.4])]), main.hi, 0.7, 0.8);
    // shading toward the right, under the candle rim
    pen.s.path(pen.hatchD({ field: { map: (u, v) => lerpPt(apex, rimAt(lerp(0.1, phiR, v)), u), lenU: rx, lenV: rx * 1.2 }, tone: (_x, _y, _u, v) => smoothstep(0.2, 1, v) * 0.8, width: 2.2, spacing: 3 }), { fill: NIGHT, opacity: 0.5 });
  });
  pen.rim(coneClip, { map: (u, v) => lerpPt(apex, rimAt(lerp(0.6, phiR, v)), u), lenU: rx, lenV: rx * 0.8 }, (_x, _y, _u, v) => smoothstep(0.5, 1, v), 0.8);
  // the foil gathered and twisted into a little nub at the top
  const nub = spineShape((t) => lerpPt(add(apex, [0, 2]), add(apex, [2.5, -11]), t), (t) => lerp(8, 2.2, t), 10);
  pen.engrave(polyD(nub.pts), main, [{ field: nub.across, tone: (_x, _y, u) => clamp(0.95 - u * 0.8), width: 1.3, spacing: 1.9 }], { outline: 0.7, outlineColor: main.hi });
  for (let k = 0; k < 4; k++) {
    const t = 0.15 + k * 0.2;
    pen.line(polyline([nub.left(t), nub.right(t + 0.12)]), NIGHT, 0.7, 0.7);
  }

  // coat-hanger bail, hooked through the two holes
  pen.fill(ellipseD(holeL, 1.8, 1.6), NIGHT);
  pen.fill(ellipseD(holeR, 1.8, 1.6), NIGHT);
  const bail: Pt[] = [
    add(holeL, [-1, 0]), add(holeL, [-6, -6]), add(holeL, [-6, -22]), [129, 100], [147, 77], [172, 63], [200, 58], [228, 62], [254, 76], [271, 98], add(holeR, [6, -22]), add(holeR, [6, -6]), add(holeR, [1, 0]),
  ];
  const bd = smoothD(bail, false, 0.5);
  pen.line(bd, NIGHT, 4.2, 0.45);
  pen.line(bd, trim.base, 3);
  pen.line(bd, trim.line, 1.4, 0.9);
  pen.line(smoothD(bail.slice(2, 8).map((p) => add(p, [-0.7, -0.8])), false, 0.5), PAPER, 0.7, 0.6);
  pen.line(smoothD(bail.slice(8, 11).map((p) => add(p, [0.8, 0])), false, 0.5), "#ff9a4a", 1, 0.6);
  // the old hanger's twist, kept as a grip
  for (let k = 0; k < 6; k++) {
    const p: Pt = [190 + k * 3.6, 58.5 + Math.abs(k - 2.5) * 0.4];
    pen.line(polyline([add(p, [-1.2, -2.2]), add(p, [1.2, 2.2])]), trim.hi, 1, 0.8);
  }
  // hook ends curling back under the rim
  for (const [h, dir] of [[holeL, -1], [holeR, 1]] as [Pt, number][]) {
    pen.line(smoothD([add(h, [dir, 0]), add(h, [dir * -3, 3]), add(h, [dir * -6, 1])], false), trim.base, 2.6);
    pen.line(smoothD([add(h, [dir, 0]), add(h, [dir * -3, 3]), add(h, [dir * -6, 1])], false), trim.line, 1.1, 0.9);
  }
}
