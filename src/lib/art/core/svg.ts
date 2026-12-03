import type { Pt } from "./math";

/** Compact number formatting for path data: one decimal, no leading zero, no "-0". */
export function num(n: number): string {
  const v = Math.round(n * 10) / 10;
  if (v === 0) return "0";
  let s = v.toString();
  if (s.startsWith("0.")) s = s.slice(1);
  else if (s.startsWith("-0.")) s = "-" + s.slice(2);
  return s;
}

/** Join two numbers with the shortest valid separator. */
export function pair(a: number, b: number): string {
  const sb = num(b);
  return num(a) + (sb.startsWith("-") ? "" : " ") + sb;
}

/**
 * Builds path data with relative segments computed from rounded absolute positions,
 * so long paths stay small without accumulating rounding drift.
 */
export class PathWriter {
  private parts: string[] = [];
  private cx = 0;
  private cy = 0;
  private r(n: number): number {
    return Math.round(n * 10) / 10;
  }
  move(p: Pt): this {
    const x = this.r(p[0]);
    const y = this.r(p[1]);
    this.parts.push("M" + pair(x, y));
    this.cx = x;
    this.cy = y;
    return this;
  }
  line(p: Pt): this {
    const x = this.r(p[0]);
    const y = this.r(p[1]);
    const dx = x - this.cx;
    const dy = y - this.cy;
    if (dx === 0 && dy === 0) return this;
    this.parts.push("l" + pair(dx, dy));
    this.cx = x;
    this.cy = y;
    return this;
  }
  /** Zero-length segment: renders as a round dot when stroked with round caps. */
  dot(p: Pt): this {
    this.move(p);
    this.parts.push("h0");
    return this;
  }
  close(): this {
    this.parts.push("z");
    return this;
  }
  raw(d: string): this {
    this.parts.push(d);
    return this;
  }
  toString(): string {
    return this.parts.join("");
  }
  get empty(): boolean {
    return this.parts.length === 0;
  }
}

export interface Paint {
  fill?: string;
  stroke?: string;
  width?: number;
  opacity?: number;
  cap?: "round" | "butt" | "square";
  join?: "round" | "miter" | "bevel";
  dash?: string;
  rule?: "evenodd" | "nonzero";
}

function styleOf(p: Paint): string {
  const s: string[] = [`fill:${p.fill ?? "none"}`];
  if (p.stroke) {
    s.push(`stroke:${p.stroke}`, `stroke-width:${p.width ?? 1}`);
    if (p.cap) s.push(`stroke-linecap:${p.cap}`);
    if (p.join) s.push(`stroke-linejoin:${p.join}`);
    if (p.dash) s.push(`stroke-dasharray:${p.dash}`);
  }
  if (p.opacity != null && p.opacity < 1) s.push(`opacity:${Math.round(p.opacity * 100) / 100}`);
  if (p.rule) s.push(`fill-rule:${p.rule}`);
  return s.join(";");
}

export interface GroupOpts {
  clip?: string;
  opacity?: number;
  transform?: string;
  filter?: string;
  className?: string;
  /** Inline CSS, e.g. per-element animation timing for scenes that are inlined and animated. */
  style?: string;
  data?: Record<string, string>;
}

const escapeText = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Collects SVG markup and defs. Ids are prefixed so several sheets can be inlined together. */
export class Sheet {
  private defs: string[] = [];
  private body: string[] = [];
  private n = 0;

  constructor(readonly id: string) {}

  uid(tag = "i"): string {
    return `${this.id}-${tag}${(this.n++).toString(36)}`;
  }

  clip(d: string): string {
    const id = this.uid("c");
    this.defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
    return id;
  }

  def(markup: string): void {
    this.defs.push(markup);
  }

  path(d: string, paint: Paint): void {
    if (!d) return;
    this.body.push(`<path d="${d}" style="${styleOf(paint)}"/>`);
  }

  text(x: number, y: number, content: string, style: string, transform?: string): void {
    const t = transform ? ` transform="${transform}"` : "";
    this.body.push(`<text x="${num(x)}" y="${num(y)}" style="${style}"${t}>${escapeText(content)}</text>`);
  }

  raw(markup: string): void {
    this.body.push(markup);
  }

  begin(o: GroupOpts = {}): void {
    const a: string[] = [];
    if (o.clip) a.push(`clip-path="url(#${o.clip})"`);
    if (o.transform) a.push(`transform="${o.transform}"`);
    if (o.filter) a.push(`filter="url(#${o.filter})"`);
    if (o.className) a.push(`class="${o.className}"`);
    if (o.style) a.push(`style="${escapeText(o.style)}"`);
    if (o.opacity != null && o.opacity < 1) a.push(`opacity="${Math.round(o.opacity * 100) / 100}"`);
    if (o.data) for (const [k, v] of Object.entries(o.data)) a.push(`data-${k}="${escapeText(v)}"`);
    this.body.push(a.length ? `<g ${a.join(" ")}>` : "<g>");
  }

  end(): void {
    this.body.push("</g>");
  }

  group(o: GroupOpts, fn: () => void): void {
    this.begin(o);
    fn();
    this.end();
  }

  /** Inner markup (defs + body) without the outer <svg>. */
  inner(): string {
    const defs = this.defs.length ? `<defs>${this.defs.join("")}</defs>` : "";
    return defs + this.body.join("");
  }

  render(viewBox: [number, number, number, number], o: { title?: string; preserve?: string } = {}): string {
    const [x, y, w, h] = viewBox;
    const title = o.title ? `<title>${escapeText(o.title)}</title>` : "";
    const par = o.preserve ? ` preserveAspectRatio="${o.preserve}"` : "";
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}"${par}>` +
      title +
      this.inner() +
      "</svg>"
    );
  }
}
