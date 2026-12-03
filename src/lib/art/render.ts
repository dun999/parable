/** Server-side renderers that turn catalog ids into engraved SVG documents. */
import { type CostumeLook, DRAW_ORDER, NONE, PART_BY_ID } from "@/lib/costume/catalog";
import * as kk from "@/lib/knickknack/catalog";
import { slotInk } from "@/lib/art/core/ink";
import { Pen } from "@/lib/art/core/pen";
import { Sheet } from "@/lib/art/core/svg";
import { FIG_H, FIG_W, type PartDraw } from "@/lib/art/figure/anchors";
import { drawBase } from "@/lib/art/figure/base";
import { KK_H, KK_PART_DRAW, KK_W, drawPlinth } from "./knickknack";
import { PART_DRAW } from "./parts";

/** Catalog entry and draw function for a costume or knick-knack part id. */
function partOf(partId: string): { slot: string; name: string; defaults: { main: string; trim: string }; draw: PartDraw; canvas: [number, number] } | null {
  const c = PART_BY_ID[partId];
  if (c && PART_DRAW[partId]) return { ...c, draw: PART_DRAW[partId]!, canvas: [FIG_W, FIG_H] };
  const k = kk.PART_BY_ID[partId];
  if (k && KK_PART_DRAW[partId]) return { ...k, draw: KK_PART_DRAW[partId]!, canvas: [KK_W, KK_H] };
  return null;
}

function drawPartInto(sheet: Sheet, partId: string, slot: string): boolean {
  const part = partOf(partId);
  if (!part) return false;
  const pen = new Pen(sheet, partId);
  sheet.begin({ data: { slot, part: partId } });
  part.draw({
    pen,
    main: slotInk(slot, "main", part.defaults.main),
    trim: slotInk(slot, "trim", part.defaults.trim),
  });
  sheet.end();
  return true;
}

/** One part alone on its canvas (transparent background). */
export function renderPartSvg(partId: string): string | null {
  const part = partOf(partId);
  if (!part) return null;
  const sheet = new Sheet(`p${partId.replace(/[^a-z0-9]/gi, "")}`);
  if (!drawPartInto(sheet, partId, part.slot)) return null;
  return sheet.render([0, 0, part.canvas[0], part.canvas[1]], { title: part.name });
}

/** The miniature's jar-lid base on its own. */
export function renderBaseSvg(): string {
  const sheet = new Sheet("base");
  drawBase(new Pen(sheet, "base"));
  return sheet.render([0, 0, FIG_W, FIG_H]);
}

/** The knick-knack's plinth on its own, on the shelf canvas. */
export function renderPlinthSvg(): string {
  const sheet = new Sheet("plinth");
  drawPlinth(new Pen(sheet, "plinth"));
  return sheet.render([0, 0, KK_W, KK_H]);
}

interface AnyLook {
  parts: Record<string, string>;
  colors: Record<string, { main: string; trim: string }>;
}

function renderLookSvg(
  sheet: Sheet,
  look: AnyLook,
  order: readonly string[],
  canvas: [number, number],
  base: (() => void) | null,
  title?: string,
): string {
  base?.();
  const style: string[] = [];
  for (const slot of order) {
    const pid = look.parts[slot];
    if (!pid || pid === NONE) continue;
    const col = look.colors[slot];
    if (col) style.push(`--${slot}-main:${col.main};--${slot}-trim:${col.trim}`);
    drawPartInto(sheet, pid, slot);
  }
  const svg = sheet.render([0, 0, canvas[0], canvas[1]], { title });
  // Bake the look's colors into the root so <img> rendering uses them.
  return style.length ? svg.replace("<svg ", `<svg style="${style.join(";")}" `) : svg;
}

/** A complete figure: base, then parts in draw order. */
export function renderFigureSvg(id: string, look: CostumeLook, o: { title?: string; base?: boolean } = {}): string {
  const sheet = new Sheet(`f${id.replace(/[^a-z0-9]/gi, "")}`);
  const base = o.base !== false ? () => drawBase(new Pen(sheet, "base")) : null;
  return renderLookSvg(sheet, look, DRAW_ORDER, [FIG_W, FIG_H], base, o.title);
}

/** A complete knick-knack: plinth, then parts in draw order. */
export function renderKnickknackSvg(id: string, look: kk.KnickknackLook, o: { title?: string; base?: boolean } = {}): string {
  const sheet = new Sheet(`k${id.replace(/[^a-z0-9]/gi, "")}`);
  const base = o.base !== false ? () => drawPlinth(new Pen(sheet, "plinth")) : null;
  return renderLookSvg(sheet, look, kk.DRAW_ORDER, [KK_W, KK_H], base, o.title);
}
