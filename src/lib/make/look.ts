/**
 * Looks of any kind: cloning, editing, palettes, shuffling, keyword inference and reading
 * a model's `look`. One implementation, parameterised by the kind's catalog; the costume
 * module's functions are thin wrappers over these.
 */
import { z } from "zod";
import { type AnyLook, type CatalogPart, type MakeCatalog, NONE, anyPart } from "./catalog";
import { type Palette, PartColorsSchema, binColors, colorWord } from "./colors";

export function defaultColorsFor(id: string): { main: string; trim: string } {
  const p = anyPart(id);
  return p ? { ...p.defaults } : { main: "#7a7488", trim: "#3a3644" };
}

export function cloneLook<L extends AnyLook>(l: L): L {
  return {
    parts: { ...l.parts },
    colors: Object.fromEntries(Object.keys(l.parts).map((s) => [s, { ...l.colors[s]! }])),
  } as L;
}

/** Swap a part. Colors reset to the new part's defaults unless `keepColors`. */
export function withPart<L extends AnyLook>(l: L, slot: string, id: string, keepColors = false): L {
  const next = cloneLook(l);
  next.parts[slot] = id;
  if (!keepColors && id !== NONE) next.colors[slot] = defaultColorsFor(id);
  return next;
}

export function withColor<L extends AnyLook>(l: L, slot: string, role: "main" | "trim", hex: string): L {
  const next = cloneLook(l);
  next.colors[slot] = { ...next.colors[slot]!, [role]: hex };
  return next;
}

/** Apply one palette across the catalog's palette slots (slot i takes colour i). */
export function withPaletteIn<L extends AnyLook>(cat: MakeCatalog, l: L, palette: Palette): L {
  const next = cloneLook(l);
  cat.paletteSlots.forEach((s, i) => {
    next.colors[s] = { main: palette.main[i % palette.main.length]!, trim: palette.trim[i % palette.trim.length]! };
  });
  return next;
}

export function lookFromPartsIn<L extends AnyLook>(cat: MakeCatalog, parts: Record<string, string>): L {
  const colors = Object.fromEntries(cat.slots.map((s) => [s, defaultColorsFor(parts[s] ?? NONE)]));
  return { parts: Object.fromEntries(cat.slots.map((s) => [s, parts[s] ?? NONE])), colors } as L;
}

export function shuffleLookIn<L extends AnyLook>(cat: MakeCatalog, rand: () => number = Math.random): L {
  const parts: Record<string, string> = {};
  for (const s of cat.slots) {
    const options = cat.partsForSlot(s).map((p) => p.id);
    if (cat.optionalSlots.includes(s)) options.push(NONE);
    parts[s] = options[Math.floor(rand() * options.length)] ?? NONE;
  }
  return lookFromPartsIn<L>(cat, parts);
}

export function sameLook(a: AnyLook, b: AnyLook): boolean {
  const slots = Object.keys(a.parts);
  if (slots.length !== Object.keys(b.parts).length) return false;
  return slots.every((s) => a.parts[s] === b.parts[s] && a.colors[s]?.main === b.colors[s]?.main && a.colors[s]?.trim === b.colors[s]?.trim);
}

/** Zod schema for a look of this kind: every slot present, ids valid for their slot. */
export function lookSchemaFor(cat: MakeCatalog) {
  const partId = (slot: string) =>
    z.string().refine((id) => (id === NONE && cat.optionalSlots.includes(slot)) || cat.partById[id]?.slot === slot, {
      message: `Unknown ${slot} part`,
    });
  return z.object({
    parts: z.object(Object.fromEntries(cat.slots.map((s) => [s, partId(s)]))),
    colors: z.object(Object.fromEntries(cat.slots.map((s) => [s, PartColorsSchema]))),
  });
}

// ─── Inference from an AI design ─────────────────────────────────────────────

interface Named { name?: string; material?: string }

/**
 * Pick the catalog part for each slot whose recipe keywords best match the design's
 * components and the user's materials. Used when the model's own `look` is missing.
 */
export function inferLookIn<L extends AnyLook>(cat: MakeCatalog, components: Named[], materials: { name: string; color: string[] }[], hint = ""): L {
  const text = [hint, ...components.map((c) => `${c.name ?? ""} ${c.material ?? ""}`), ...materials.map((m) => m.name)].join(" ").toLowerCase();
  const score = (p: CatalogPart): number => {
    let s = 0;
    for (const k of p.recipe.keywords) if (text.includes(k)) s += 2;
    for (const word of p.name.toLowerCase().split(/\W+/)) if (word.length > 3 && text.includes(word)) s += 3;
    if (text.includes(p.set)) s += 4;
    return s;
  };
  const parts: Record<string, string> = {};
  for (const slot of cat.slots) {
    let best: CatalogPart | null = null;
    let bestScore = 0;
    for (const p of cat.partsForSlot(slot)) {
      const sc = score(p);
      if (sc > bestScore) { best = p; bestScore = sc; }
    }
    if (best && bestScore >= 2) parts[slot] = best.id;
    else parts[slot] = cat.optionalSlots.includes(slot) ? NONE : cat.presets[0]!.look.parts[slot]!;
  }
  const look = lookFromPartsIn<L>(cat, parts);
  // tint the main pieces with the user's own material colors
  const bin = binColors(materials);
  if (bin.length) {
    cat.tintSlots.forEach((s, i) => {
      const c = bin[i];
      if (c && look.parts[s] !== NONE) look.colors[s] = { ...look.colors[s]!, main: c };
    });
  }
  return look;
}

/**
 * Read the `look` a model returned. Each slot is checked on its own: a valid part id is
 * kept (with its colors if they are valid hex, else the part's defaults); anything
 * missing or unknown falls back to the same slot of `fallback`.
 */
export function lookFromModelIn<L extends AnyLook>(cat: MakeCatalog, raw: unknown, fallback: L): { look: L; slotsFromModel: number } {
  const look = cloneLook(fallback);
  let slotsFromModel = 0;
  if (!raw || typeof raw !== "object") return { look, slotsFromModel };
  const r = raw as { parts?: unknown; colors?: unknown };
  const parts = r.parts && typeof r.parts === "object" ? (r.parts as Record<string, unknown>) : {};
  const colors = r.colors && typeof r.colors === "object" ? (r.colors as Record<string, unknown>) : {};
  for (const slot of cat.slots) {
    const id = parts[slot];
    if (typeof id !== "string") continue;
    const valid = (id === NONE && cat.optionalSlots.includes(slot)) || cat.partById[id]?.slot === slot;
    if (!valid) continue;
    look.parts[slot] = id;
    const c = PartColorsSchema.safeParse(colors[slot]);
    look.colors[slot] = c.success ? { main: c.data.main.toLowerCase(), trim: c.data.trim.toLowerCase() } : defaultColorsFor(id);
    slotsFromModel++;
  }
  return { look, slotsFromModel };
}

/** Plain-language description of a look, for the image model. No user free text. */
export function describeLookIn(cat: MakeCatalog, look: AnyLook): string {
  const bits: string[] = [];
  for (const slot of cat.slots) {
    const def = cat.partById[look.parts[slot] ?? NONE];
    if (!def) continue;
    const c = look.colors[slot]!;
    bits.push(`${def.name.toLowerCase()} (${def.recipe.material.toLowerCase()}) in ${colorWord(c.main)} with ${colorWord(c.trim)} details`);
  }
  return bits.join("; ");
}
