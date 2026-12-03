/** Server-side renderers that turn catalog ids into engraved SVG documents. */
import { type CostumeLook, DRAW_ORDER, NONE, PART_BY_ID, type Slot } from "@/lib/costume/catalog";
import { slotInk } from "./core/ink";
import { Pen } from "./core/pen";
import { Sheet } from "./core/svg";
import { FIG_H, FIG_W, type PartDraw } from "./figure/anchors";
import { drawBase } from "./figure/base";
import { PART_DRAW } from "./parts";

function drawPartInto(sheet: Sheet, partId: string, slot: Slot): boolean {
  const def = PART_BY_ID[partId];
  const draw: PartDraw | undefined = PART_DRAW[partId];
  if (!def || !draw) return false;
  const pen = new Pen(sheet, partId);
  sheet.begin({ data: { slot, part: partId } });
  draw({
    pen,
    main: slotInk(slot, "main", def.defaults.main),
    trim: slotInk(slot, "trim", def.defaults.trim),
  });
  sheet.end();
  return true;
}

/** One part alone on the figure canvas (transparent background). */
export function renderPartSvg(partId: string): string | null {
  const def = PART_BY_ID[partId];
  if (!def) return null;
  const sheet = new Sheet(`p${partId.replace(/[^a-z0-9]/gi, "")}`);
  if (!drawPartInto(sheet, partId, def.slot)) return null;
  return sheet.render([0, 0, FIG_W, FIG_H], { title: def.name });
}

/** The miniature's jar-lid base on its own. */
export function renderBaseSvg(): string {
  const sheet = new Sheet("base");
  drawBase(new Pen(sheet, "base"));
  return sheet.render([0, 0, FIG_W, FIG_H]);
}

/** A complete figure: base, then parts in draw order. */
export function renderFigureSvg(id: string, look: CostumeLook, o: { title?: string; base?: boolean } = {}): string {
  const sheet = new Sheet(`f${id.replace(/[^a-z0-9]/gi, "")}`);
  if (o.base !== false) drawBase(new Pen(sheet, "base"));
  const style: string[] = [];
  for (const slot of DRAW_ORDER) {
    const pid = look.parts[slot];
    if (!pid || pid === NONE) continue;
    const col = look.colors[slot];
    if (col) style.push(`--${slot}-main:${col.main};--${slot}-trim:${col.trim}`);
    drawPartInto(sheet, pid, slot);
  }
  const svg = sheet.render([0, 0, FIG_W, FIG_H], { title: o.title });
  // Bake the look's colors into the root so <img> rendering uses them.
  return style.length ? svg.replace("<svg ", `<svg style="${style.join(";")}" `) : svg;
}
