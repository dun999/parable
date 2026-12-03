/** Potion Bottle: a soda bottle of something purple in a coffee-sack jacket, and a waxed cork. */
import { ellipseD, polyD, polyline, smoothD } from "@/lib/art/core/engrave";
import { NIGHT, PAPER, inkOf } from "@/lib/art/core/ink";
import { type Pt, add, clamp, lambert, lerp, smoothstep } from "@/lib/art/core/math";
import { PathWriter } from "@/lib/art/core/svg";
import type { PartCtx } from "@/lib/art/figure/anchors";
import { GLOW, KA } from "@/lib/art/knickknack/anchors";
import { arcPts, contactShadow, mix, onCyl } from "@/lib/art/knickknack/shared";

const PET = inkOf("#9cc3cf");
const LABEL = inkOf("#d9cfb6");
const STRING = "#d8cba8";
const TILT = 0.226;

/** Bottle radius at screen height y (axis at topC.x). */
export function bottleR(y: number): number {
  const top = KA.topC[1];
  if (y < top + 4) return 15.5;
  if (y < top + 16) return 14.6; // threads
  if (y < top + 19) return 16.6; // tamper ring
  if (y < top + 22) return 15; 
  if (y < top + 25) return 20.5; // support ring
  if (y < top + 32) return 15.2;
  if (y < 236) return lerp(15.2, 64, smoothstep(top + 32, 236, y) ** 0.8);
  if (y < 330) return 64;
  return lerp(64, 58, smoothstep(330, 348, y));
}

const cylTone = (th: number, ambient = 0.1): number => lambert(Math.sin(th), 0.04, Math.cos(th), ambient);

/** Outline of the bottle from the lip down to the petal feet. */
function bottleOutline(inset = 0): Pt[] {
  const cx = KA.topC[0], top = KA.topC[1];
  const left: Pt[] = [], right: Pt[] = [];
  for (let y = top; y <= 340; y += 1.5) {
    const r = bottleR(y) - inset;
    left.push([cx - r, y]);
    right.push([cx + r, y]);
  }
  // petal base: five feet, three of them facing us
  const feet: Pt[] = [
    [cx - 57 + inset, 350], [cx - 50, 356 - inset], [cx - 34, 351 - inset], [cx - 14, 360 - inset], [cx, 362 - inset],
    [cx + 14, 360 - inset], [cx + 34, 351 - inset], [cx + 50, 356 - inset], [cx + 57 - inset, 350],
  ];
  return [...left, ...feet, ...right.reverse()];
}

// ─── Body ────────────────────────────────────────────────────────────────────

export function potionBody(c: PartCtx): void {
  const { pen, main } = c;
  const cx = KA.topC[0], top = KA.topC[1];
  contactShadow(pen, [cx + 8, KA.floorY + 3], 70, 15, 0.85);

  const outline = smoothD(bottleOutline(), true, 0.3);
  // the clear plastic: a faint tint over the dark
  const pet = pen.engrave(outline, PET, [], { fill: mix(PET.color, 16, NIGHT) });

  // Liquid up into the shoulder.
  const level = 200;
  const lr = bottleR(level) - 1.5;
  const liquid = smoothD([...arcPts([cx, level], lr, lr * TILT, Math.PI, Math.PI * 2, 16), ...bottleOutline(1.6).filter((p) => p[1] > level + 0.5).reverse()], true, 0.3);
  const H = 362 - level;
  const lclip = pen.engrave(liquid, main, [
    {
      field: { map: (u, v) => onCyl(cx, lerp(level, 362, v), bottleR(lerp(level, 362, v)) - 1.6, (bottleR(lerp(level, 362, v)) - 1.6) * TILT, (u - 0.5) * Math.PI), lenU: 64 * 2.6, lenV: H },
      tone: (x, y, u) => {
        const th = (u - 0.5) * Math.PI;
        // light passes through: dim on the lit side, a bright caustic inside the right wall
        const caustic = Math.exp(-(((u - 0.72) / 0.11) ** 2)) * 0.55;
        return clamp(0.18 + cylTone(th) * 0.22 + caustic + pen.noise(x * 0.04, y * 0.03) * 0.06);
      },
      width: 2.2, wobble: 0.3,
    },
  ], { fill: main.deep });
  pen.inClip(lclip, () => {
    // the glow inside the potion
    // lit from inside: GLOW stirred into the potion (dark and murky with no light chosen)
    for (const [rx, ry, k, o] of [[56, 70, 30, 0.4], [38, 50, 55, 0.4], [20, 28, 80, 0.45]] as [number, number, number, number][]) {
      pen.fill(ellipseD([cx - 4, 286], rx, ry), mix(GLOW, k, main.color), o);
    }
    // bubbles
    for (let k = 0; k < 16; k++) {
      const p: Pt = [cx + (pen.rand() - 0.5) * 90, lerp(level + 14, 340, pen.rand())];
      const r = 0.9 + pen.rand() * 2.2;
      pen.line(ellipseD(p, r, r), main.hi, 0.6, 0.7);
      pen.fill(ellipseD(add(p, [-r * 0.35, -r * 0.35]), r * 0.3, r * 0.3), PAPER, 0.7);
    }
  });
  // surface of the potion, seen from above
  const surf = ellipseD([cx, level], lr, lr * TILT);
  pen.fill(surf, main.mid);
  pen.line(polyline(arcPts([cx, level], lr, lr * TILT, Math.PI * 1.1, Math.PI * 1.9, 16)), main.hi, 0.9, 0.8);
  pen.line(polyline(arcPts([cx, level], lr, lr * TILT, 0.1, Math.PI - 0.1, 16)), main.line, 1.1, 0.9);

  // moulded ribs on the body and the shoulder
  pen.inClip(pet, () => {
    for (const y of [306, 314]) {
      pen.line(polyline(arcPts([cx, y], 64, 64 * TILT, Math.PI * 0.98, Math.PI * 0.02, 30)), NIGHT, 1.6, 0.5);
      pen.line(polyline(arcPts([cx, y + 1.8], 64, 64 * TILT, Math.PI * 0.95, Math.PI * 0.05, 30)), PET.hi, 0.6, 0.6);
    }
  });

  burlapBand(c, 230, 262);
  label(c);

  // glossy plastic: highlights in front of everything inside
  pen.inClip(pet, () => {
    const hl = (x: number, y0: number, y1: number, w: number, o: number) => pen.line(polyline([[x, y0], [x + 0.5, y1]]), PAPER, w, o);
    hl(cx - 44, 238, 334, 6, 0.16);
    hl(cx - 47, 242, 330, 1.4, 0.5);
    hl(cx - 30, 300, 330, 1, 0.3);
    pen.line(smoothD([[cx - 12, top + 34], [cx - 24, 206], [cx - 44, 230]], false), PAPER, 1.4, 0.45);
    pen.line(polyline([[cx + 58, 240], [cx + 58, 330]]), "#ff9a4a", 1.8, 0.45);
    pen.line(smoothD([[cx + 10, top + 34], [cx + 30, 208], [cx + 55, 234]], false), "#ff9a4a", 1, 0.35);
    // neck finish: threads, tamper ring, support ring
    for (let k = 0; k < 3; k++) {
      const y = top + 5 + k * 4;
      pen.line(polyline([[cx - 14.6, y + 1.6], [cx + 14.6, y - 0.4]]), PET.hi, 0.9, 0.7);
      pen.line(polyline([[cx - 14.6, y + 2.6], [cx + 14.6, y + 0.6]]), NIGHT, 0.8, 0.6);
    }
    for (const [y, r] of [[top + 17.5, 16.6], [top + 23.5, 20.5]] as [number, number][]) {
      pen.fill(polyD([...arcPts([cx, y - 1.5], r, r * TILT, Math.PI, 0, 16), ...arcPts([cx, y + 1.5], r, r * TILT, 0, Math.PI, 16)]), PET.mid, 0.9);
      pen.line(polyline(arcPts([cx, y - 1.2], r, r * TILT, Math.PI * 0.9, Math.PI * 0.1, 12)), PET.hi, 0.8, 0.8);
    }
  });
  pen.line(outline, PET.line, 1, 0.7);
  // the open mouth at the top
  pen.fill(ellipseD([cx, top], 15.5, 3.6), PET.mid);
  pen.fill(ellipseD([cx, top + 0.6], 12, 2.6), NIGHT);
  pen.line(ellipseD([cx, top], 15.5, 3.6), PET.hi, 0.8, 0.8);
}

/** A strip of coffee sack round the bottle, frayed at the edges, tied with string. */
function burlapBand(c: PartCtx, y0: number, y1: number): void {
  const { pen, trim } = c;
  const cx = KA.topC[0];
  const r = 65.5;
  const band = [...arcPts([cx, y0], r, r * TILT, Math.PI, 0, 40), ...arcPts([cx, y1], r, r * TILT, 0, Math.PI, 40)];
  const d = polyD(band);
  const cell = 3.2;
  const weave = (th: number, y: number, flip: boolean): number => {
    const a = Math.floor((th * r) / cell), b = Math.floor((y - y0) / cell);
    return ((a + b) % 2 === 0) !== flip ? 1 : 0.3;
  };
  const light = (th: number): number => clamp(cylTone(th) * 1.05);
  const clip = pen.engrave(d, trim, [
    {
      field: { map: (u, v) => onCyl(cx, lerp(y0, y1, v), r, r * TILT, (u - 0.5) * Math.PI), lenU: r * 2.6, lenV: y1 - y0 },
      spacing: cell, width: cell * 0.78, wobble: 0.6, step: 1.8, min: 0.3,
      tone: (x, y, u, v) => {
        const th = (u - 0.5) * Math.PI;
        return light(th) * weave(th, lerp(y0, y1, v), false) * (0.85 + pen.noise(x * 0.3, y * 0.3) * 0.3);
      },
    },
    {
      field: { map: (u, v) => onCyl(cx, lerp(y0 - 2, y1 + 2, u), r, r * TILT, (v - 0.5) * Math.PI), lenU: y1 - y0 + 4, lenV: r * 2 },
      spacing: cell * 0.9, width: cell * 0.6, wobble: 0.5, step: 1.8, min: 0.3, color: trim.hi,
      tone: (_x, _y, u, v) => {
        const th = (v - 0.5) * Math.PI;
        return light(th) * weave(th, lerp(y0 - 2, y1 + 2, u), true) * 0.8 * Math.cos(th) ** 0.5;
      },
    },
  ], { outline: 0.8 });
  pen.rim(clip, { map: (u, v) => onCyl(cx, lerp(y0, y1, v), r, r * TILT, (u - 0.5) * Math.PI), lenU: r * 2.6, lenV: y1 - y0 }, (_x, _y, u) => smoothstep(0.82, 1, u), 0.8);
  // frayed edges
  const fray = new PathWriter();
  for (const [y, dir] of [[y0, -1], [y1, 1]] as [number, number][]) {
    for (let i = 0; i < 46; i++) {
      const th = lerp(-1.45, 1.45, i / 45) + (pen.rand() - 0.5) * 0.04;
      const p = onCyl(cx, y, r, r * TILT, th);
      const l = 1.5 + pen.rand() * 3.5;
      fray.move(p).line(add(p, [(pen.rand() - 0.5) * 1.6, dir * l]));
    }
  }
  pen.line(fray.toString(), trim.line, 0.8, 0.85);
  // two turns of string and a bow at the front right
  const ym = lerp(y0, y1, 0.55);
  for (const off of [-2.2, 2.2]) {
    pen.line(polyline(arcPts([cx, ym + off], r + 1, (r + 1) * TILT, Math.PI * 0.99, Math.PI * 0.01, 40)), NIGHT, 2.8, 0.5);
    pen.line(polyline(arcPts([cx, ym + off], r + 1, (r + 1) * TILT, Math.PI * 0.99, Math.PI * 0.01, 40)), STRING, 1.5, 0.95);
  }
  const k = onCyl(cx, ym, r + 1, (r + 1) * TILT, 0.55);
  const loops: Pt[][] = [
    [k, add(k, [-12, -9]), add(k, [-15, -2]), add(k, [-3, 1])],
    [k, add(k, [11, -10]), add(k, [15, -3]), add(k, [3, 1])],
  ];
  for (const l of loops) {
    pen.line(smoothD(l, true, 0.5), NIGHT, 2.6, 0.45);
    pen.line(smoothD(l, true, 0.5), STRING, 1.4, 0.95);
  }
  for (const e of [[k, add(k, [-6, 12]), add(k, [-4, 24])], [k, add(k, [5, 11]), add(k, [9, 21])]] as Pt[][]) {
    pen.line(smoothD(e, false), STRING, 1.3, 0.95);
  }
  pen.fill(ellipseD(k, 3, 2.6), STRING);
  pen.fill(ellipseD(add(k, [0.8, 0.6]), 1.4, 1.2), NIGHT, 0.4);
}

/** A hand-lettered paper label glued on below the band. */
function label(c: PartCtx): void {
  const { pen } = c;
  const cx = KA.topC[0];
  const r = 64.5;
  const y0 = 272, y1 = 302, a0 = -0.6, a1 = 0.56;
  const f = r * TILT; // front of the label sits this much lower on screen
  const pts: Pt[] = [];
  for (let i = 0; i <= 20; i++) pts.push(onCyl(cx, y0 + Math.sin(i * 1.7) * 0.4, r, r * TILT, lerp(a0, a1, i / 20)));
  for (let i = 20; i >= 0; i--) pts.push(onCyl(cx, y1 + Math.sin(i * 2.3) * 0.6, r, r * TILT, lerp(a0, a1, i / 20)));
  const d = polyD(pts);
  pen.fill(polyD(pts.map((p) => add(p, [1.5, 1.5]))), NIGHT, 0.4);
  const clip = pen.engrave(d, LABEL, [
    { field: { map: (u, v) => onCyl(cx, lerp(y0, y1, v), r, r * TILT, lerp(a0, a1, u)), lenU: r * (a1 - a0), lenV: y1 - y0 }, tone: (_x, _y, u) => clamp(cylTone(lerp(a0, a1, u)) * 0.95), spacing: 2.4, width: 1.6, color: LABEL.hi },
  ], { fill: LABEL.line, outline: 0.7, outlineColor: LABEL.deep, outlineOpacity: 0.6 });
  pen.inClip(clip, () => {
    pen.s.text(cx - 2, y0 + f + 15, "No. 13", `font:italic 700 15px Georgia,serif;text-anchor:middle;fill:${NIGHT};opacity:.85`);
    pen.line(polyline([[cx - 24, y0 + f + 19], [cx + 20, y0 + f + 18.5]]), NIGHT, 0.7, 0.6);
    pen.s.text(cx - 2, y0 + f + 26, "night tonic", `font:italic 6.5px Georgia,serif;text-anchor:middle;letter-spacing:.6px;fill:${NIGHT};opacity:.7`);
    // shading round the cylinder
    pen.s.path(pen.hatchD({ field: { map: (u, v) => onCyl(cx, lerp(y0, y1, u), r, r * TILT, lerp(a0, a1, v)), lenU: y1 - y0, lenV: r * (a1 - a0) }, tone: (_x, _y, _u, v) => smoothstep(0.55, 1, v) * 0.9, width: 2, spacing: 2.6 }), { fill: NIGHT, opacity: 0.45 });
  });
}

// ─── Cork ────────────────────────────────────────────────────────────────────

export function potionCork(c: PartCtx): void {
  const { pen, main, trim } = c;
  const cx = KA.topC[0], base = KA.topC[1];
  const h = 27, rb = 13.6, rt = 16;
  const topY = base - h;
  // shadow where the cork goes in
  pen.fill(ellipseD([cx + 1, base + 1], rb + 3, (rb + 3) * TILT + 0.6), NIGHT, 0.6);
  const body = [...arcPts([cx, base], rb, rb * TILT, 0, Math.PI, 20), ...arcPts([cx, topY], rt, rt * TILT, Math.PI, Math.PI * 2, 20)];
  const clip = pen.engrave(polyD(body), main, [
    { field: { map: (u, v) => { const y = lerp(topY, base, v); const r = lerp(rt, rb, v); return onCyl(cx, y, r, r * TILT, (u - 0.5) * Math.PI); }, lenU: rt * 2.6, lenV: h }, tone: (_x, _y, u) => clamp(cylTone((u - 0.5) * Math.PI) * 0.95), spacing: 2.4, width: 1.9, wobble: 0.5 },
  ], { outline: 0.9 });
  pen.inClip(clip, () => {
    pen.dots([cx - rt, topY, cx + rt, base + 4], 120, () => 0.8, main.deep, 1.3, 0.8);
    pen.dots([cx - rt, topY, cx + rt, base + 4], 60, (x) => clamp(0.8 - (x - cx + rt) / (rt * 2)), main.hi, 1, 0.7);
  });
  pen.rim(clip, { map: (u, v) => [lerp(cx - rt, cx + rt, u), lerp(topY, base, v)], lenU: rt * 2, lenV: h }, (x) => smoothstep(0.7, 1, (x - cx + rt) / (rt * 2)), 0.8);
  // sealing wax over the top, running down in drips
  const wax: Pt[] = [];
  const drips: [number, number][] = [[-1.05, 9], [-0.5, 18], [0.02, 7], [0.42, 25], [0.95, 12]];
  const lipY = (th: number) => topY + 7 + Math.sin(th * 5) * 1.2;
  for (let i = 0; i <= 64; i++) {
    const th = lerp(-Math.PI / 2, Math.PI / 2, i / 64);
    let y = lipY(th);
    for (const [dth, len] of drips) y += len * Math.exp(-(((th - dth) / 0.17) ** 4));
    const rr = lerp(rt, rb, clamp((y - topY) / h)) + 0.9;
    wax.push(onCyl(cx, y, rr, rr * TILT, th));
  }
  wax.push(...arcPts([cx, topY - 0.5], rt + 0.9, (rt + 0.9) * TILT, Math.PI * 2, Math.PI, 20));
  const wclip = pen.engrave(smoothD(wax, true, 0.4), trim, [
    { field: { map: (u, v) => [lerp(cx - rt - 2, cx + rt + 2, u), lerp(topY - 5, base + 20, v)], lenU: rt * 2 + 4, lenV: h + 25 }, tone: (x) => clamp(Math.sin(Math.acos(clamp((x - cx) / (rt + 1), -0.99, 0.99))) * 0.55 + (cx - x) / (rt * 3) + 0.2), spacing: 2, width: 1.9, wobble: 0.3 },
  ], { outline: 0.9, outlineColor: trim.line, outlineOpacity: 0.7 });
  pen.inClip(wclip, () => {
    // glossy streaks down the drips
    for (const [dth, len] of drips) {
      const p = onCyl(cx, lipY(dth) + 2, rt, rt * TILT, dth - 0.05);
      pen.line(polyline([p, add(p, [0, len * 0.6])]), PAPER, 1, 0.55);
    }
  });
  // the seal on top, stamped with a star
  const sc: Pt = [cx, topY - 0.8];
  pen.engrave(ellipseD(sc, rt + 1.6, (rt + 1.6) * TILT + 0.8), trim, [
    { field: { map: (u, v) => [lerp(cx - rt - 2, cx + rt + 2, u), lerp(sc[1] - 5, sc[1] + 5, v)], lenU: rt * 2 + 4, lenV: 10 }, tone: (x) => clamp(0.85 - (x - cx + rt) / (rt * 2.4)), spacing: 1.6, width: 1.2 },
  ], { fill: trim.mid, outline: 0.9, outlineColor: trim.hi, outlineOpacity: 0.7 });
  pen.line(ellipseD(sc, rt * 0.62, rt * 0.62 * TILT), NIGHT, 0.9, 0.6);
  const star: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? 6 : 2.6;
    star.push([sc[0] + Math.cos(a) * rr, sc[1] + Math.sin(a) * rr * TILT * 1.4]);
  }
  pen.fill(polyD(star), NIGHT, 0.55);
  pen.line(polyline([add(sc, [-rt * 0.7, -1]), add(sc, [-rt * 0.2, -2.6])]), PAPER, 1, 0.6);
}
