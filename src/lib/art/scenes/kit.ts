/** Scene building blocks: moon, clouds, hills, trees, pumpkins, stones, bats, grass. */
import { type Field, ellipseD, linear, polyD, polyline, rings, smoothD, spokes } from "@/lib/art/core/engrave";
import { type Ink, NIGHT, PAPER, inkOf } from "@/lib/art/core/ink";
import { type Box, type Pt, clamp, lerp, lerpPt, qbez, smoothstep } from "@/lib/art/core/math";
import type { Pen } from "@/lib/art/core/pen";
import { PathWriter } from "@/lib/art/core/svg";
import { bulge, spineShape } from "@/lib/art/parts/shared";

export const MOON = inkOf("#efe3c4");
export const HILL = inkOf("#7f8aa6");
export const BARK = inkOf("#8c7a66");
export const STONE = inkOf("#a7a49c");
export const PUMPKIN = inkOf("#e8792b");
export const LEAF = inkOf("#7f9a5a");
export const WOOD = inkOf("#9a7a55");

/** Engraved moon: concentric rings, maria as stipple, a soft halo. */
export function moon(pen: Pen, c: Pt, r: number, halo = true): void {
  if (halo) {
    const id = pen.s.uid("halo");
    pen.s.def(`<radialGradient id="${id}"><stop offset="0.3" stop-color="#e9dcb8" stop-opacity=".22"/><stop offset="0.55" stop-color="#e9dcb8" stop-opacity=".07"/><stop offset="1" stop-color="#e9dcb8" stop-opacity="0"/></radialGradient>`);
    pen.s.raw(`<circle cx="${c[0]}" cy="${c[1]}" r="${r * 3.2}" fill="url(#${id})"/>`);
  }
  const b = bulge([c[0] - r * 0.25, c[1] - r * 0.2], r * 1.2, r * 1.2, 0.35);
  const clip = pen.engrave(ellipseD(c, r, r), MOON, [
    { field: rings(c, 1, r, 1, r), tone: (x, y) => clamp(b(x, y) * 1.05), width: 2.4, spacing: 2.9 },
  ], { fill: MOON.mid });
  pen.inClip(clip, () => {
    // maria: dark patches with a soft stipple edge
    const maria: [Pt, number][] = [
      [[c[0] - r * 0.3, c[1] - r * 0.25], r * 0.32],
      [[c[0] + r * 0.18, c[1] - r * 0.05], r * 0.26],
      [[c[0] - r * 0.05, c[1] + r * 0.32], r * 0.22],
      [[c[0] + r * 0.4, c[1] + r * 0.36], r * 0.14],
    ];
    for (const [mc, mr] of maria) {
      pen.fill(smoothD(Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const rr = mr * (0.75 + pen.noise(mc[0] + i, mc[1]) * 0.5);
        return [mc[0] + Math.cos(a) * rr, mc[1] + Math.sin(a) * rr * 0.85] as Pt;
      })), "#6f6a5e", 0.42);
    }
    // craters
    for (let i = 0; i < 26; i++) {
      const a = pen.rand() * Math.PI * 2;
      const d = Math.sqrt(pen.rand()) * r * 0.9;
      const p: Pt = [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d];
      const cr = (0.02 + pen.rand() * 0.05) * r;
      pen.line(ellipseD(p, cr, cr * 0.9), NIGHT, 0.7, 0.35);
      pen.line(`M${p[0] - cr * 0.7} ${p[1] + cr * 0.5}a${cr} ${cr} 0 0 0 ${cr * 1.4} 0`, PAPER, 0.6, 0.6);
    }
    // terminator shading on the lower right
    pen.s.path(pen.hatchD({ field: linear([c[0] - r, c[1] - r, c[0] + r, c[1] + r], 35), tone: (x, y) => smoothstep(0.3, 1.1, ((x - c[0]) + (y - c[1])) / (r * 1.4)) * 0.8, width: 2.6, spacing: 2.8 }), { fill: NIGHT, opacity: 0.55 });
  });
}

/** An engraved cloud: soft puffs, moonlit along their tops, dark underneath. */
export function cloud(pen: Pen, c: Pt, w: number, h: number, ink: Ink = HILL, lit = 0.7): void {
  const n = Math.max(3, Math.round(w / (h * 1.1)));
  const puffs: { c: Pt; rx: number; ry: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const mid = 1 - Math.abs(t - 0.5) * 2;
    const rx = (w / n) * (0.75 + pen.rand() * 0.5);
    const ry = h * (0.35 + mid * 0.55) * (0.8 + pen.rand() * 0.4);
    puffs.push({ c: [c[0] - w / 2 + t * w, c[1] + h * 0.35 - ry * 0.6 + (pen.rand() - 0.5) * h * 0.2], rx, ry });
  }
  const d = puffs.map((p) => ellipseD(p.c, p.rx, p.ry)).join("");
  const bottom = c[1] + h * 0.42;
  const topAt = (x: number): number => {
    let top = Infinity;
    for (const p of puffs) {
      const dx = (x - p.c[0]) / p.rx;
      if (Math.abs(dx) < 1) top = Math.min(top, p.c[1] - p.ry * Math.sqrt(1 - dx * dx));
    }
    return top;
  };
  // flat-ish base, as clouds have
  const clipBase = pen.s.clip(`M${c[0] - w} ${c[1] - h * 3}H${c[0] + w}V${bottom}H${c[0] - w}z`);
  pen.s.begin({ clip: clipBase });
  pen.fill(d, "#15141f", 0.92);
  const clip = pen.s.clip(d);
  pen.s.begin({ clip });
  pen.s.path(pen.hatchD({
    field: linear([c[0] - w * 0.6, c[1] - h * 1.5, c[0] + w * 0.6, bottom], 0),
    tone: (x, y) => {
      const top = topAt(x);
      if (!Number.isFinite(top)) return 0;
      return clamp(lit * (1 - (y - top) / (h * 0.55)) + pen.noise(x * 0.02, y * 0.05) * 0.15);
    },
    spacing: 3,
    width: 2,
    wobble: 0.8,
    step: 5,
  }), { fill: ink.line });
  pen.s.end();
  pen.s.end();
}

/** Rolling hill with contour hatching that follows the slope. */
export function hill(pen: Pen, ridge: (x: number) => number, x0: number, x1: number, bottom: number, ink: Ink, light: (x: number, y: number) => number, spacing = 3.4): string {
  const pts: Pt[] = [];
  for (let x = x0; x <= x1; x += 12) pts.push([x, ridge(x)]);
  pts.push([x1, ridge(x1)], [x1, bottom], [x0, bottom]);
  const d = polyD(pts);
  const field: Field = {
    map: (u, v) => {
      const x = lerp(x0, x1, u);
      const r = ridge(x);
      return [x, lerp(r, bottom, v)];
    },
    lenU: x1 - x0,
    lenV: bottom - Math.min(...pts.map((p) => p[1])),
  };
  return pen.engrave(d, ink, [{ field, tone: (x, y) => light(x, y), spacing, width: 1.9, wobble: 0.9, step: 6, breaks: 0.15 }], { fill: ink.deep });
}

/** A gnarled bare tree, recursive tapered branches. */
export function tree(pen: Pen, root: Pt, height: number, ink: Ink = BARK, lean = 0, depth = 6): void {
  const w = new PathWriter();
  const hi = new PathWriter();
  const branch = (p: Pt, ang: number, len: number, wid: number, d: number) => {
    const end: Pt = [p[0] + Math.cos(ang) * len, p[1] + Math.sin(ang) * len];
    const ctrl: Pt = [lerp(p[0], end[0], 0.5) + (pen.rand() - 0.5) * len * 0.35, lerp(p[1], end[1], 0.5) + (pen.rand() - 0.5) * len * 0.2];
    const s = spineShape((t) => qbez(p, ctrl, end, t), (t) => lerp(wid, wid * 0.62, t), 8);
    w.raw(polyD(s.pts));
    if (wid > 2.4) {
      // a lit edge on the left of each limb
      const lit = Array.from({ length: 6 }, (_, i) => s.left(i / 5));
      hi.raw(polyline(lit));
    }
    if (d <= 0 || len < 6) return;
    const kids = d > depth - 2 ? 2 : 2 + (pen.rand() < 0.4 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const spread = lerp(-0.7, 0.7, kids === 1 ? 0.5 : k / (kids - 1)) + (pen.rand() - 0.5) * 0.4;
      branch(end, ang + spread, len * (0.62 + pen.rand() * 0.18), wid * 0.62, d - 1);
    }
  };
  branch(root, -Math.PI / 2 + lean, height * 0.32, height * 0.06, depth);
  pen.fill(w.toString(), ink.base);
  pen.line(w.toString(), ink.mid, 0.6, 0.6);
  pen.line(hi.toString(), ink.line, 0.9, 0.65);
}

/** Ribbed pumpkin, optionally carved and glowing. */
export function pumpkin(pen: Pen, c: Pt, rx: number, ry: number, o: { carved?: boolean; tilt?: number } = {}): void {
  const ribs = 7;
  // shadow
  pen.fill(ellipseD([c[0] + rx * 0.15, c[1] + ry * 0.85], rx * 1.1, ry * 0.3), NIGHT, 0.6);
  const lobes: string[] = [];
  for (let i = ribs - 1; i >= 0; i--) {
    const t = (i + 0.5) / ribs;
    const off = (t - 0.5) * 2;
    const lc: Pt = [c[0] + off * rx * 0.72, c[1] + Math.abs(off) * ry * 0.05];
    const lrx = rx * (0.32 + (1 - Math.abs(off)) * 0.12);
    const lry = ry * (0.92 - Math.abs(off) * 0.12);
    lobes.push(ellipseD(lc, lrx, lry));
  }
  // draw outer lobes first so the front ones sit on top
  const order = Array.from({ length: ribs }, (_, i) => i).sort((a, b) => Math.abs(b - (ribs - 1) / 2) - Math.abs(a - (ribs - 1) / 2));
  for (const i of order) {
    const t = (i + 0.5) / ribs;
    const off = (t - 0.5) * 2;
    const lc: Pt = [c[0] + off * rx * 0.72, c[1]];
    const lrx = rx * (0.32 + (1 - Math.abs(off)) * 0.12);
    const lry = ry * (0.92 - Math.abs(off) * 0.12);
    const b = bulge([lc[0] - lrx * 0.35, lc[1] - lry * 0.3], lrx * 1.25, lry * 1.15, 0.08);
    const g = clamp(1 - off * 0.35);
    pen.engrave(ellipseD(lc, lrx, lry), PUMPKIN, [
      { field: { map: (u, v) => [lerp(lc[0] - lrx, lc[0] + lrx, v) + Math.sin(u * Math.PI) * 0, lerp(lc[1] - lry, lc[1] + lry, u)], lenU: lry * 2, lenV: lrx * 2 }, tone: (x, y) => b(x, y) * g, width: 2, spacing: 3, wobble: 0.6 },
    ], { outline: 0.8, outlineColor: NIGHT, outlineOpacity: 0.6 });
  }
  // stem
  const st = spineShape((t) => qbez([c[0], c[1] - ry * 0.85], [c[0] + 2, c[1] - ry * 1.15], [c[0] + rx * 0.18, c[1] - ry * 1.3], t), (t) => lerp(rx * 0.16, rx * 0.08, t), 8);
  pen.engrave(polyD(st.pts), LEAF, [{ field: st.along, tone: (_x, _y, _u, v) => clamp(0.8 - v * 0.7), width: 1.4, spacing: 2.2 }], { outline: 0.6 });
  if (o.carved) {
    const glow = "#ffd27a";
    pen.fill(ellipseD(c, rx * 1.6, ry * 1.6), "#ff8a2a", 0.06);
    const eye = (dx: number): Pt[] => [[c[0] + dx - rx * 0.16, c[1] - ry * 0.12], [c[0] + dx + rx * 0.16, c[1] - ry * 0.12], [c[0] + dx, c[1] - ry * 0.42]];
    pen.fill(polyD(eye(-rx * 0.3)), glow);
    pen.fill(polyD(eye(rx * 0.3)), glow);
    const m: Pt[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      m.push([c[0] + lerp(-rx * 0.5, rx * 0.5, t), c[1] + ry * 0.2 + (i % 2 ? ry * 0.12 : 0)]);
    }
    for (let i = 8; i >= 0; i--) {
      const t = i / 8;
      m.push([c[0] + lerp(-rx * 0.5, rx * 0.5, t), c[1] + ry * 0.48 - Math.sin(t * Math.PI) * ry * 0.1 - (i % 2 ? ry * 0.1 : 0)]);
    }
    pen.fill(polyD(m), glow);
    pen.line(polyD(m), "#ff8a2a", 1, 0.8);
  }
}

/** A curly vine with leaves, along a path. */
export function vine(pen: Pen, pts: Pt[], o: { leaves?: number } = {}): void {
  const path = smoothD(pts, false, 0.5);
  pen.line(path, LEAF.mid, 2.2, 0.9);
  pen.line(path, LEAF.line, 0.8, 0.6);
  const count = o.leaves ?? 4;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const idx = t * (pts.length - 1);
    const p = lerpPt(pts[Math.floor(idx)]!, pts[Math.min(pts.length - 1, Math.ceil(idx))]!, idx % 1);
    const s = 8 + pen.rand() * 8;
    const ang = pen.rand() * Math.PI * 2;
    const leaf: Pt[] = [];
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const rr = s * (0.7 + (k % 2 ? 0.35 : 0));
      leaf.push([p[0] + Math.cos(a + ang) * rr, p[1] + Math.sin(a + ang) * rr * 0.75]);
    }
    pen.engrave(smoothD(leaf), LEAF, [{ field: spokes(p, 1, s * 1.1, 0, 360), tone: () => 0.6, width: 1.1, spacing: 2.4 }], { outline: 0.6 });
    // tendril
    const tdr: Pt[] = [];
    for (let k = 0; k <= 16; k++) {
      const a = k * 0.6;
      const rr = 7 - k * 0.38;
      tdr.push([p[0] + s + Math.cos(a) * rr, p[1] - 4 + Math.sin(a) * rr]);
    }
    pen.line(smoothD(tdr, false), LEAF.line, 0.7, 0.75);
  }
}

/** Gravestone with an epitaph. */
export function gravestone(pen: Pen, base: Pt, w: number, h: number, lines: string[], lean = 0): void {
  const x0 = base[0] - w / 2;
  const top = base[1] - h;
  const pts: Pt[] = [[x0, base[1]], [x0, top + w * 0.5], ...Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI + (i / 10) * Math.PI;
    return [base[0] + Math.cos(a) * w * 0.5, top + w * 0.5 + Math.sin(a) * w * 0.5] as Pt;
  }), [x0 + w, base[1]]];
  const rot = `rotate(${lean} ${base[0]} ${base[1]})`;
  pen.s.begin({ transform: rot });
  pen.fill(ellipseD([base[0] + 8, base[1]], w * 0.7, 6), NIGHT, 0.6);
  const clip = pen.engrave(polyD(pts), STONE, [
    { field: linear([x0, top, x0 + w, base[1]], 0), tone: (x, y) => clamp(0.78 - (x - x0) / (w * 1.4) - (y - top) / (h * 4) + pen.noise(x * 0.05, y * 0.05) * 0.2), width: 2, spacing: 3 },
  ], { outline: 0.9 });
  pen.inClip(clip, () => {
    pen.dots([x0, top, x0 + w, base[1]], Math.round(w * h * 0.08), (x, y) => clamp(0.3 + pen.noise(x * 0.08, y * 0.08)), NIGHT, 1.2, 0.5);
    // moss creeping up from the ground
    pen.dots([x0, base[1] - h * 0.3, x0 + w, base[1]], Math.round(w * h * 0.06), (_x, y) => smoothstep(base[1] - h * 0.3, base[1], y), LEAF.line, 1.4, 0.6);
    lines.forEach((ln, i) => {
      pen.s.text(base[0], top + w * 0.42 + i * 11, ln, `font:${i === 0 ? "700 9px" : "italic 7px"} Georgia,serif;text-anchor:middle;letter-spacing:.6px;fill:${NIGHT};opacity:.75`);
    });
  });
  pen.s.end();
}

/** A small flapping bat silhouette. */
export function bat(pen: Pen, c: Pt, s: number, flap = 0.5): void {
  const up = lerp(-0.6, 0.4, flap);
  const wing = (dir: number): Pt[] => [
    [c[0], c[1]],
    [c[0] + dir * s * 0.5, c[1] + s * up * 0.6 - s * 0.2],
    [c[0] + dir * s * 1.1, c[1] + s * up - s * 0.15],
    [c[0] + dir * s * 0.9, c[1] + s * 0.1],
    [c[0] + dir * s * 0.7, c[1] + s * 0.02],
    [c[0] + dir * s * 0.5, c[1] + s * 0.16],
    [c[0] + dir * s * 0.3, c[1] + s * 0.06],
    [c[0] + dir * s * 0.12, c[1] + s * 0.18],
  ];
  pen.fill(polyD([...wing(-1), ...wing(1).reverse()]), "#141219");
  pen.fill(ellipseD(c, s * 0.12, s * 0.18), "#141219");
  pen.line(polyline(wing(-1).slice(1, 4)), PAPER, 0.5, 0.25);
}

/** Grass tufts along a line. */
export function grass(pen: Pen, box: Box, count: number, ink: Ink = LEAF, height = 18): void {
  pen.strands(ink.mid, (add2) => {
    for (let i = 0; i < count; i++) {
      const x = lerp(box[0], box[2], pen.rand());
      const y = lerp(box[1], box[3], pen.rand());
      const h = height * (0.5 + pen.rand());
      const lean = (pen.rand() - 0.5) * h * 0.8;
      add2([x, y], [x + lean * 0.3, y - h * 0.6], [x + lean, y - h], 1.6);
    }
  });
  pen.strands(ink.line, (add2) => {
    for (let i = 0; i < count * 0.5; i++) {
      const x = lerp(box[0], box[2], pen.rand());
      const y = lerp(box[1], box[3], pen.rand());
      const h = height * (0.5 + pen.rand());
      const lean = (pen.rand() - 0.5) * h * 0.8;
      add2([x, y], [x + lean * 0.3, y - h * 0.6], [x + lean, y - h], 1);
    }
  }, 0.8);
}


/** A crooked little house: clapboard, shingled roof, chimney, a lit window. `k` scales it. */
export function house(pen: Pen, base: Pt, k = 1): void {
  const P = (x: number, y: number): Pt => [base[0] + x * k, base[1] + y * k];
  const wall: Pt[] = [P(-38, 0), P(-36, -48), P(30, -52), P(34, 0)];
  const roof: Pt[] = [P(-46, -44), P(-4, -92), P(40, -48), P(32, -50), P(-4, -80), P(-36, -42)];
  pen.engrave(polyD(wall), BARK, [
    { field: linear([base[0] - 40 * k, base[1] - 54 * k, base[0] + 36 * k, base[1]], 2), tone: (x) => clamp(0.42 - (x - base[0]) / (160 * k)), width: 1.5, spacing: 3.2 * k },
  ], { fill: "#14131b", outline: 0.8 });
  pen.fill(polyD([P(-46, -44), P(-4, -92), P(40, -48), P(-4, -70)]), "#14131b");
  pen.engrave(polyD([P(-46, -44), P(-4, -92), P(-4, -72)]), STONE, [
    { field: linear([base[0] - 46 * k, base[1] - 92 * k, base[0], base[1] - 40 * k], -48), tone: () => 0.35, width: 1.4, spacing: 3 * k },
  ], { fill: "none", outline: 0.8 });
  pen.engrave(polyD([P(-4, -92), P(40, -48), P(-4, -72)]), STONE, [
    { field: linear([base[0] - 4 * k, base[1] - 92 * k, base[0] + 40 * k, base[1] - 46 * k], 48), tone: () => 0.16, width: 1.4, spacing: 3 * k },
  ], { fill: "none", outline: 0.6 });
  pen.line(polyline([P(-46, -44), P(-4, -92), P(40, -48)]), STONE.line, 1.2, 0.7);
  void roof;
  pen.fill(polyD([P(14, -66), P(14, -96), P(24, -98), P(24, -58)]), "#14131b");
  pen.line(polyline([P(14, -96), P(24, -98)]), STONE.line, 1, 0.6);
  // smoke curl
  const smoke: Pt[] = Array.from({ length: 12 }, (_, i) => P(19 + Math.sin(i * 0.8) * 6 + i * 2, -100 - i * 6));
  pen.line(smoothD(smoke, false), STONE.line, 1, 0.25);
  pen.fill(polyD([P(-20, -34), P(-6, -35), P(-6, -18), P(-20, -17)]), "#ffc670", 0.95);
  pen.line(polyline([P(-13, -35), P(-13, -17)]), "#14131b", 1.2);
  pen.line(polyline([P(-20, -26), P(-6, -26)]), "#14131b", 1.2);
  pen.fill(ellipseD(P(-13, -26), 34 * k, 26 * k), "#ffb24a", 0.07);
  pen.fill(polyD([P(8, 0), P(8, -26), P(20, -27), P(20, 0)]), NIGHT);
}
