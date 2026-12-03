/**
 * Battery lights. They draw last, over everything, so every glow here is a soft low-opacity
 * layer: the openings in the body light up through GLOW, not through paint laid over them.
 */
import { ellipseD, polyD, polyline, quad, smoothD } from "@/lib/art/core/engrave";
import { NIGHT, PAPER } from "@/lib/art/core/ink";
import { type Pt, add, clamp, lerp, lerpPt } from "@/lib/art/core/math";
import { tape } from "@/lib/art/core/materials";
import { PathWriter } from "@/lib/art/core/svg";
import type { PartCtx } from "@/lib/art/figure/anchors";
import { KA } from "@/lib/art/knickknack/anchors";
import { arcPts, mix, onCyl, softGlow } from "@/lib/art/knickknack/shared";

const TILT = 0.226;

// ─── LED tea light ───────────────────────────────────────────────────────────

export function tealight(c: PartCtx): void {
  const { pen, main, trim } = c;
  const glow = main.color;
  // soft halo round the whole piece, and a warm pool on the lid
  softGlow(pen, [200, 236], 190, 160, glow, 0.1);
  const lid = pen.s.clip(ellipseD(KA.plinthC, KA.plinthRx, KA.plinthRy));
  softGlow(pen, [252, 360], 120, 26, glow, 0.1, lid);
  softGlow(pen, [262, 362], 54, 13, glow, 0.1, lid);

  // the tea light: a white plastic cup with an LED in the middle, on the lid at front right
  const cx = 264, base = 366, rx = 20, ht = 12, ry = rx * TILT;
  const top = base - ht;
  pen.fill(ellipseD([cx + 4, base + 1], rx + 5, ry + 2), NIGHT, 0.55);
  const side = [...arcPts([cx, base], rx, ry, 0, Math.PI, 20), ...arcPts([cx, top], rx, ry, Math.PI, 0, 20)];
  const sc = pen.engrave(polyD(side), trim, [
    { field: { map: (u, v) => onCyl(cx, lerp(top, base, v), rx, ry, (u - 0.5) * Math.PI), lenU: rx * 2.6, lenV: ht }, tone: (_x, _y, u) => clamp(Math.cos((u - 0.62) * 2.2) * 0.9), spacing: 2, width: 1.5 },
  ], { outline: 0.8, outlineColor: trim.hi, outlineOpacity: 0.6 });
  pen.inClip(sc, () => {
    // pleated cup ridges
    const ridges = new PathWriter();
    for (let i = 1; i < 22; i++) {
      const th = lerp(-Math.PI / 2, Math.PI / 2, i / 22);
      ridges.move(onCyl(cx, top + 1, rx, ry, th)).line(onCyl(cx, base - 0.5, rx, ry, th));
    }
    pen.line(ridges.toString(), NIGHT, 0.6, 0.45);
    // the on/off slider
    const sw = onCyl(cx, top + ht * 0.55, rx, ry, -0.55);
    pen.fill(polyD([add(sw, [-3.5, -1.6]), add(sw, [3.5, -1.2]), add(sw, [3.5, 1.6]), add(sw, [-3.5, 1.2])]), NIGHT, 0.85);
    pen.fill(ellipseD(add(sw, [1.6, 0.1]), 1.3, 1.1), trim.hi);
    // warm light falling on the cup from its own LED
    pen.fill(ellipseD([cx + 2, top + 2], rx * 0.8, 4), glow, 0.25);
  });
  // top face: a shallow dish, the LED standing in the middle
  pen.engrave(ellipseD([cx, top], rx, ry), trim, [
    { field: { map: (u, v) => [cx - rx + u * rx * 2, top - ry + v * ry * 2], lenU: rx * 2, lenV: ry * 2 }, tone: (x) => clamp(0.85 - (x - cx + rx) / (rx * 3)), spacing: 1.8, width: 1.2 },
  ], { fill: trim.mid, outline: 0.8, outlineColor: trim.hi, outlineOpacity: 0.8 });
  pen.fill(ellipseD([cx, top + 0.3], rx - 3, ry - 0.8), mix(glow, 35, trim.color), 0.6);
  // LED: a little cylinder with a domed lens — a bulb, not a flame
  const lc: Pt = [cx, top - 1];
  softGlow(pen, [cx, top - 6], 34, 30, glow, 0.1);
  softGlow(pen, [cx, top - 6], 14, 13, glow, 0.1);
  pen.fill(polyD([add(lc, [-3.4, 0]), add(lc, [-3.4, -5]), add(lc, [3.4, -5]), add(lc, [3.4, 0])]), mix(glow, 70, PAPER));
  pen.fill(ellipseD(add(lc, [0, -5]), 3.4, 3.6), mix(glow, 55, "#fffaf0"));
  pen.fill(ellipseD(add(lc, [-0.9, -6]), 1.5, 1.6), "#fffaf0", 0.9);
  pen.line(polyline([add(lc, [-3.4, 0]), add(lc, [-3.4, -5])]), mix(glow, 60, NIGHT), 0.6, 0.6);
  pen.fill(ellipseD(lc, 4.6, 1.4), mix(trim.color, 60, NIGHT));
  // rays of light from the lens, engraved
  const rays = new PathWriter();
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI / 2 + (k - 4) * 0.32;
    const p0 = add(lc, [Math.cos(a) * 7, -5 + Math.sin(a) * 7]);
    rays.move(p0).line(add(lc, [Math.cos(a) * (12 + (k % 2) * 5), -5 + Math.sin(a) * (12 + (k % 2) * 5)]));
  }
  pen.line(rays.toString(), mix(glow, 60, PAPER), 0.7, 0.45);
}

// ─── Fairy lights ────────────────────────────────────────────────────────────

export function fairyLights(c: PartCtx): void {
  const { pen, main, trim } = c;
  const glow = main.color;
  softGlow(pen, [204, 252], 120, 70, glow, 0.08);

  // battery box on the lid at front left
  const bb: Pt[] = [[116, 352], [146, 354], [146, 368], [116, 366]];
  const dep: Pt = [9, -6];
  pen.fill(polyD([add(bb[3]!, [-3, 2]), add(bb[2]!, [6, 3]), add(bb[2]!, [14, -4]), add(bb[3]!, [6, -5])]), NIGHT, 0.55);
  const topF: Pt[] = [bb[0]!, add(bb[0]!, dep), add(bb[1]!, dep), bb[1]!];
  const sideF: Pt[] = [bb[1]!, add(bb[1]!, dep), add(bb[2]!, dep), bb[2]!];
  pen.engrave(polyD(sideF), trim, [{ field: quad(sideF[0]!, sideF[1]!, sideF[2]!, sideF[3]!), tone: () => 0.25, width: 1.2, spacing: 2 }], { outline: 0.7 });
  pen.engrave(polyD(topF), trim, [{ field: quad(topF[3]!, topF[0]!, topF[1]!, topF[2]!), tone: () => 0.75, width: 1.2, spacing: 2 }], { outline: 0.7, outlineColor: trim.hi });
  const fc = pen.engrave(polyD(bb), trim, [{ field: quad(bb[0]!, bb[1]!, bb[2]!, bb[3]!), tone: (_x, _y, u, v) => clamp(0.62 - u * 0.3 - v * 0.2), width: 1.5, spacing: 2.2 }], { outline: 0.8, outlineColor: trim.hi });
  pen.inClip(fc, () => {
    pen.fill(polyD([[121, 357], [131, 357.5], [131, 362], [121, 361.5]]), NIGHT, 0.85);
    pen.fill(polyD([[122, 357.5], [126, 357.7], [126, 361.7], [122, 361.5]]), PAPER, 0.8);
    pen.s.text(134, 362, "ON", `font:700 4px ui-monospace,monospace;fill:${PAPER};opacity:.7`);
  });
  pen.fill(ellipseD([140, 359], 1.6, 1.6), glow, 0.9);

  // the wire: up the left side, two swags across the front, round the right
  const route: Pt[] = [
    [142, 352], [138, 330], [136, 300], [139, 262], [142, 228],
    [150, 246], [162, 258], [176, 262], [190, 254], [203, 236],
    [212, 252], [224, 266], [238, 270], [252, 260], [262, 240], [266, 236],
  ];
  const wire = smoothD(route, false, 0.5);
  // sample the smooth wire for bulb positions
  const dense: Pt[] = [];
  for (let i = 0; i < route.length - 1; i++) {
    const p0 = route[Math.max(0, i - 1)]!, p1 = route[i]!, p2 = route[i + 1]!, p3 = route[Math.min(route.length - 1, i + 2)]!;
    for (let k = 0; k < 8; k++) {
      const t = k / 8;
      const t2 = t * t, t3 = t2 * t;
      dense.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  dense.push(route[route.length - 1]!);
  pen.line(wire, NIGHT, 2.6, 0.4);
  pen.line(wire, trim.base, 1.7);
  pen.line(wire, trim.line, 0.7, 0.9);
  // twisted pair: little ticks along the wire
  const tw = new PathWriter();
  for (let i = 2; i < dense.length - 1; i += 3) {
    const p = dense[i]!;
    tw.move(add(p, [-0.8, 0.8])).line(add(p, [0.8, -0.8]));
  }
  pen.line(tw.toString(), trim.hi, 0.5, 0.7);
  // taped on at three points
  for (const [a, b] of [[[136, 224], [148, 232]], [[198, 232], [210, 240]], [[257, 236], [268, 244]]] as [Pt, Pt][]) tape(pen, a, b, 6);

  // bulbs at even steps along the wire
  let total = 0;
  const acc: number[] = [0];
  for (let i = 1; i < dense.length; i++) acc.push((total += Math.hypot(dense[i]![0] - dense[i - 1]![0], dense[i]![1] - dense[i - 1]![1])));
  const bulbs: Pt[] = [];
  const count = 11;
  for (let k = 0; k < count; k++) {
    const target = lerp(total * 0.1, total * 0.97, k / (count - 1));
    let i = 1;
    while (i < acc.length - 1 && acc[i]! < target) i++;
    const t = clamp((target - acc[i - 1]!) / (acc[i]! - acc[i - 1]! || 1));
    bulbs.push(lerpPt(dense[i - 1]!, dense[i]!, t));
  }
  for (const b of bulbs) softGlow(pen, add(b, [0, 3]), 18, 18, glow, 0.1);
  const halo = new PathWriter(), joint = new PathWriter();
  for (const b of bulbs) {
    joint.dot(b);
    halo.dot(add(b, [0, 3]));
  }
  pen.s.path(halo.toString(), { stroke: glow, width: 10, cap: "round", opacity: 0.1 });
  pen.s.path(joint.toString(), { stroke: trim.deep, width: 3.6, cap: "round" });
  bulbs.forEach((b, i) => {
    // rice bulbs hang off the wire at slightly different angles
    const a = (i % 2 ? 0.25 : -0.2) + Math.sin(i * 1.7) * 0.15;
    const tip = add(b, [Math.sin(a) * 6, Math.cos(a) * 6]);
    const mid = lerpPt(b, tip, 0.55);
    pen.fill(ellipseD(mid, 2.4, 3.3), glow);
    pen.fill(ellipseD(add(mid, [-0.5, -0.6]), 1.1, 1.6), mix(glow, 35, "#fffaf0"));
    pen.line(polyline([b, lerpPt(b, tip, 0.22)]), trim.base, 1.6);
  });
  // the wire catches a little of its own light
  pen.line(wire, mix(glow, 40, trim.color), 0.5, 0.6);
}
