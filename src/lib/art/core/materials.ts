/**
 * Material details: the small things that make the drawings read as real recycled
 * objects (corrugated cut edges, tape, crimped bottle caps, newsprint, foil facets,
 * burlap weave, flannel plaid, straw, stitches).
 */
import { type Field, type Tone, ellipseD, linear, polyD, polyline, rings } from "./engrave";
import { type Ink, NIGHT, PAPER } from "./ink";
import { type Box, type Pt, add, clamp, dist, lerp, lerpPt, norm, perp, rad, scale, smoothstep, sub } from "./math";
import { createCells } from "./noise";
import type { Layer, Pen } from "./pen";
import { PathWriter } from "./svg";

/** The cut edge of corrugated cardboard: two liners with the wavy flute between. */
export function corrugatedEdge(pen: Pen, a: Pt, b: Pt, thick: number, ink: Ink, period = 3.4): void {
  const d = norm(sub(b, a));
  const n = perp(d);
  const L = dist(a, b);
  const strip: Pt[] = [a, b, add(b, scale(n, thick)), add(a, scale(n, thick))];
  pen.fill(polyD(strip), ink.deep);
  pen.line(polyline([a, b]), ink.hi, 0.7, 0.9);
  pen.line(polyline([add(a, scale(n, thick)), add(b, scale(n, thick))]), ink.line, 0.6, 0.8);
  const wave: Pt[] = [];
  const steps = Math.max(4, Math.ceil(L / (period / 4)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s = Math.sin((t * L * Math.PI * 2) / period);
    const off = thick / 2 + s * thick * 0.36;
    wave.push(add(lerpPt(a, b, t), scale(n, off)));
  }
  pen.line(polyline(wave), ink.line, 0.55, 0.85);
}

/** A strip of packing tape between a and b: translucent, crinkled, torn ends. */
export function tape(pen: Pen, a: Pt, b: Pt, width: number, tint = PAPER): void {
  const d = norm(sub(b, a));
  const n = perp(d);
  const h = width / 2;
  const teeth = (p: Pt, dir: number): Pt[] => {
    const out: Pt[] = [];
    const k = 5;
    for (let i = 0; i <= k; i++) {
      const t = i / k;
      const jag = (i % 2 === 0 ? 0 : 1.6) * dir;
      out.push(add(add(p, scale(n, lerp(-h, h, t))), scale(d, jag + (pen.rand() - 0.5))));
    }
    return out;
  };
  const start = teeth(a, -1);
  const end = teeth(b, 1).reverse();
  const poly = [...start, ...end];
  pen.fill(polyD(poly), tint, 0.16);
  // long crinkles
  for (let i = 0; i < 3; i++) {
    const off = lerp(-h * 0.7, h * 0.7, pen.rand());
    const s = lerp(0.05, 0.35, pen.rand());
    const e = lerp(0.6, 0.95, pen.rand());
    pen.line(polyline([add(lerpPt(a, b, s), scale(n, off)), add(lerpPt(a, b, e), scale(n, off + (pen.rand() - 0.5) * 2))]), tint, 0.5, 0.45);
  }
  // glossy band
  pen.line(polyline([add(lerpPt(a, b, 0.08), scale(n, -h * 0.35)), add(lerpPt(a, b, 0.7), scale(n, -h * 0.3))]), PAPER, 1.1, 0.35);
  pen.line(polyD(poly), tint, 0.5, 0.4);
}

/** A crimped bottle cap seen face on, slightly tilted (ry < rx). */
export function bottleCap(pen: Pen, c: Pt, r: number, ink: Ink, opts: { tilt?: number; mark?: "star" | "ring" | "none" } = {}): void {
  const tilt = opts.tilt ?? 0.92;
  const teeth = 21;
  const outer: Pt[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.9;
    outer.push([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * tilt]);
  }
  const od = polyD(outer);
  const clip = pen.engrave(od, ink, [
    {
      field: rings(c, r * 0.72, r, r * 0.72 * tilt, r * tilt),
      tone: (x, y) => clamp(0.95 - ((x - c[0]) * 0.5 + (y - c[1]) * 0.8) / r * 0.6) * 0.9,
      spacing: Math.max(1.6, r / 6),
      width: 1.1,
    },
  ]);
  // radial crimp ridges
  const rid = new PathWriter();
  for (let i = 0; i < teeth; i++) {
    const a = ((i + 0.5) / teeth) * Math.PI * 2;
    rid.move([c[0] + Math.cos(a) * r * 0.74, c[1] + Math.sin(a) * r * 0.74 * tilt]);
    rid.line([c[0] + Math.cos(a) * r * 0.97, c[1] + Math.sin(a) * r * 0.97 * tilt]);
  }
  pen.inClip(clip, () => pen.line(rid.toString(), NIGHT, 0.7, 0.7));
  // flat top
  const top = ellipseD(c, r * 0.7, r * 0.7 * tilt);
  pen.engrave(top, ink, [
    {
      field: linear([c[0] - r, c[1] - r, c[0] + r, c[1] + r], -35),
      tone: (x, y) => clamp(0.7 - ((x - c[0]) + (y - c[1])) / (r * 2.2)),
      spacing: Math.max(1.4, r / 7),
      width: 0.9,
    },
  ], { fill: ink.mid, outline: 0.6 });
  if (opts.mark === "star") {
    const st: Pt[] = [];
    for (let i = 0; i < 10; i++) {
      const a = rad(-90 + i * 36);
      const rr = i % 2 === 0 ? r * 0.36 : r * 0.15;
      st.push([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * tilt]);
    }
    pen.fill(polyD(st), PAPER, 0.75);
  } else if (opts.mark === "ring") {
    pen.line(ellipseD(c, r * 0.42, r * 0.42 * tilt), PAPER, 0.8, 0.6);
  }
  // specular glint
  pen.line(polyline([[c[0] - r * 0.5, c[1] - r * 0.2 * tilt], [c[0] - r * 0.25, c[1] - r * 0.5 * tilt]]), PAPER, 1.2, 0.8);
}

/** A brass paper fastener head. */
export function brad(pen: Pen, c: Pt, r = 2.6, color = "#c9a24a"): void {
  pen.fill(ellipseD(c, r, r * 0.9), `color-mix(in oklab,${color} 40%,${NIGHT})`);
  pen.line(ellipseD(c, r, r * 0.9), color, 0.6, 0.9);
  pen.fill(ellipseD([c[0] - r * 0.3, c[1] - r * 0.3], r * 0.35, r * 0.3), PAPER, 0.9);
}

/** Stitches along a polyline. */
export function stitches(pen: Pen, pts: Pt[], color: string, o: { gap?: number; size?: number; style?: "cross" | "run" | "whip"; width?: number } = {}): void {
  const gap = o.gap ?? 7;
  const size = o.size ?? 3.2;
  const style = o.style ?? "cross";
  const w = new PathWriter();
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1] as Pt, pts[i] as Pt);
  const count = Math.max(1, Math.floor(total / gap));
  let segI = 1;
  let acc = 0;
  for (let k = 0; k <= count; k++) {
    const target = (k / count) * total;
    while (segI < pts.length - 1 && acc + dist(pts[segI - 1] as Pt, pts[segI] as Pt) < target) {
      acc += dist(pts[segI - 1] as Pt, pts[segI] as Pt);
      segI++;
    }
    const a = pts[segI - 1] as Pt;
    const b = pts[segI] as Pt;
    const sl = dist(a, b) || 1;
    const p = lerpPt(a, b, clamp((target - acc) / sl));
    const d = norm(sub(b, a));
    const n = perp(d);
    const j = (pen.rand() - 0.5) * 0.8;
    if (style === "cross") {
      w.move(add(add(p, scale(n, -size)), scale(d, -size * 0.6 + j)));
      w.line(add(add(p, scale(n, size)), scale(d, size * 0.6 + j)));
      w.move(add(add(p, scale(n, -size)), scale(d, size * 0.6 + j)));
      w.line(add(add(p, scale(n, size)), scale(d, -size * 0.6 + j)));
    } else if (style === "whip") {
      w.move(add(add(p, scale(n, -size)), scale(d, -size * 0.5)));
      w.line(add(add(p, scale(n, size)), scale(d, size * 0.5 + j)));
    } else {
      w.move(add(p, scale(d, -gap * 0.28)));
      w.line(add(p, scale(d, gap * 0.28 + j)));
    }
  }
  pen.line(w.toString(), color, o.width ?? 1.1, 0.95);
}

/** A tuft of straw strands fanning from a root point. */
export function strawTuft(
  pen: Pen,
  root: Pt,
  angle: number,
  o: { count?: number; length?: number; spread?: number; width?: number; ink: Ink; droop?: number },
): void {
  const count = o.count ?? 14;
  const len = o.length ?? 30;
  const spread = o.spread ?? 40;
  const wid = o.width ?? 1.5;
  const droop = o.droop ?? 0.25;
  const build = (add2: (f: Pt, c: Pt, t: Pt, w: number) => void, shade: boolean) => {
    for (let i = 0; i < count; i++) {
      const a = rad(angle + (pen.rand() - 0.5) * spread);
      const l = len * (0.55 + pen.rand() * 0.6);
      const f: Pt = [root[0] + (pen.rand() - 0.5) * 6, root[1] + (pen.rand() - 0.5) * 4];
      const to: Pt = [f[0] + Math.cos(a) * l, f[1] + Math.sin(a) * l + l * droop * pen.rand()];
      const c: Pt = [lerp(f[0], to[0], 0.5) + (pen.rand() - 0.5) * l * 0.35, lerp(f[1], to[1], 0.5) + (pen.rand() - 0.5) * l * 0.2];
      if ((i % 3 === 0) === shade) add2(f, c, to, wid * (0.7 + pen.rand() * 0.6));
    }
  };
  pen.strands(o.ink.mid, (a) => build(a, true));
  pen.strands(o.ink.line, (a) => build(a, false));
}

/**
 * Newsprint: columns of tiny words following a field. Returns a Layer to pass to
 * Pen.engrave so the text bends with the surface (cones, folds).
 */
export function newsprintLayer(pen: Pen, field: Field, o: { cols?: number; color?: string; light?: Tone; spacing?: number; seed?: number } = {}): Layer {
  const cols = o.cols ?? 3;
  const seed = o.seed ?? pen.rand() * 50;
  const light = o.light ?? (() => 1);
  const spacing = o.spacing ?? 2.7;
  const nLines = Math.max(1, field.lenV / spacing);
  return {
    field,
    spacing,
    width: 1.05,
    min: 0.3,
    wobble: 0.15,
    jitter: 0.02,
    step: 1.4,
    color: o.color,
    tone: (x, y, u, v) => {
      const col = Math.floor(u * cols);
      const cu = u * cols - col;
      if (cu < 0.06 || cu > 0.94) return 0;
      const li = Math.floor(v * nLines);
      // paragraph gaps and a headline band
      const h = Math.sin(li * 12.9898 + col * 78.233 + seed) * 43758.5453;
      const r = h - Math.floor(h);
      if (r < 0.07) return 0;
      const word = pen.noise(u * 70 + col * 9.1 + seed, li * 3.3);
      const lastLine = r > 0.93 && cu > 0.55;
      if (lastLine) return 0;
      return word > -0.28 ? 0.85 * light(x, y, u, v) + 0.15 : 0;
    },
  };
}

/**
 * Crumpled foil: every facet of a cellular partition gets one of five hatch angles and
 * its own brightness, so facets read as small flat planes catching the light.
 */
export function foilLayers(box: Box, base: Tone, ink: Ink, seed: number, cell = 9): Layer[] {
  const cells = createCells(seed, cell);
  const ANGLES = [18, 62, 104, 140, 172];
  const layers: Layer[] = ANGLES.map((angle, k) => ({
    field: linear(box, angle),
    spacing: 3,
    width: 2.6,
    wobble: 0.15,
    min: 0.34,
    step: 2.4,
    jitter: 0.05,
    tone: (x: number, y: number, u: number, v: number) => {
      const c = cells(x, y);
      if (Math.floor(c.id * ANGLES.length) !== k) return 0;
      const b = base(x, y, u, v);
      const facet = (c.id * 7.3) % 1;
      // a thin dark seam at every crease
      if (c.edge < 0.08) return 0;
      return clamp(Math.pow(b, 0.6) * (0.55 + facet * 0.7));
    },
  }));
  // bright creases on the lit side
  layers.push({
    field: linear(box, 45),
    spacing: 2.2,
    width: 1.1,
    min: 0.3,
    step: 1.6,
    color: ink.hi,
    tone: (x, y, u, v) => {
      const c = cells(x, y);
      const b = base(x, y, u, v);
      return c.edge > 0.08 && c.edge < 0.2 && b > 0.5 ? 1 : 0;
    },
  });
  return layers;
}

/** Burlap: an open basket weave with slubs, lit by `light`. */
export function burlapLayers(box: Box, light: Tone, ink: Ink, cell = 3.4): Layer[] {
  const weave = (x: number, y: number, flip: boolean): number => {
    const a = Math.floor(x / cell);
    const b = Math.floor(y / cell);
    return ((a + b) % 2 === 0) !== flip ? 1 : 0.25;
  };
  return [
    {
      field: linear(box, 0),
      spacing: cell,
      width: cell * 0.78,
      wobble: 0.7,
      step: 1.7,
      min: 0.3,
      tone: (x, y, u, v) => light(x, y, u, v) * weave(x, y, false),
    },
    {
      field: linear(box, 90),
      spacing: cell,
      width: cell * 0.62,
      wobble: 0.6,
      step: 1.7,
      min: 0.3,
      color: ink.hi,
      tone: (x, y, u, v) => light(x, y, u, v) * weave(x, y, true) * 0.8,
    },
  ];
}

/** Flannel plaid: vertical and horizontal bands in two inks. */
export function plaidLayers(box: Box, light: Tone, main: Ink, trim: Ink, period = 30, shear = 0): Layer[] {
  const band = (t: number): number => {
    const p = ((t % period) + period) % period;
    if (p < period * 0.34) return 1;
    if (p > period * 0.52 && p < period * 0.6) return 0.85;
    if (p > period * 0.75 && p < period * 0.79) return 0.7;
    return 0.18;
  };
  return [
    {
      field: linear(box, 0 + shear),
      spacing: 2.6,
      width: 1.9,
      min: 0.28,
      color: trim.line,
      tone: (x, y, u, v) => light(x, y, u, v) * band(y + x * 0.04),
    },
    {
      field: linear(box, 90 + shear),
      spacing: 2.6,
      width: 1.7,
      min: 0.28,
      color: main.hi,
      tone: (x, y, u, v) => light(x, y, u, v) * band(x - 7 + y * 0.03) * 0.9,
    },
    {
      // twill diagonal texture
      field: linear(box, 45),
      spacing: 3.4,
      width: 0.7,
      min: 0.2,
      color: main.line,
      opacity: 0.45,
      tone: (x, y, u, v) => light(x, y, u, v) * 0.8,
    },
  ];
}

/** Wood grain along a direction, with noise warping and darker latewood bands. */
export function woodLayer(pen: Pen, box: Box, angle: number, light: Tone, o: { spacing?: number; warpAmp?: number; color?: string } = {}): Layer {
  const f = linear(box, angle);
  const amp = o.warpAmp ?? 6;
  const a = rad(angle);
  const n: Pt = [-Math.sin(a), Math.cos(a)];
  return {
    field: {
      ...f,
      map: (u, v) => {
        const p = f.map(u, v);
        const off = pen.noise(p[0] * 0.012, p[1] * 0.012) * amp + pen.noise(p[0] * 0.05, p[1] * 0.05) * amp * 0.25;
        return [p[0] + n[0] * off, p[1] + n[1] * off];
      },
    },
    spacing: o.spacing ?? 3.2,
    width: 1.9,
    min: 0.25,
    breaks: 0.25,
    color: o.color,
    tone: (x, y, u, v) => {
      const grain = 0.55 + 0.45 * Math.sin(pen.noise(x * 0.02, y * 0.02) * 9 + v * 40);
      return light(x, y, u, v) * (0.45 + grain * 0.55);
    },
  };
}

/** Soft cast shadow made of horizontal strokes (keeps the engraved look). */
export function castShadow(pen: Pen, c: Pt, rx: number, ry: number, strength = 0.7): void {
  pen.fill(ellipseD(c, rx, ry), NIGHT, strength * 0.75);
  pen.fill(ellipseD(c, rx * 0.7, ry * 0.65), NIGHT, strength * 0.6);
}

/** Lit-from-upper-left tone for a flat panel spanning a box (soft gradient). */
export function panelTone(box: Box, k = 1, bias = 0): (x: number, y: number) => number {
  const [x0, y0, x1, y1] = box;
  return (x, y) => {
    const tx = (x - x0) / (x1 - x0 || 1);
    const ty = (y - y0) / (y1 - y0 || 1);
    return clamp((0.95 - tx * 0.45 - ty * 0.35) * k + bias);
  };
}

/** Rim tone: light near the right silhouette of a region (use with Pen.rim). */
export function rightRim(x0: number, x1: number, width = 0.18): (x: number) => number {
  return (x) => smoothstep(1 - width, 1, (x - x0) / (x1 - x0 || 1));
}
