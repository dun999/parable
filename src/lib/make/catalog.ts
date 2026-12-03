/**
 * One registry over both catalogs, so the studio, the customizer, the APIs and the art
 * route can work with "the current kind" without caring which one it is.
 */
import * as costume from "@/lib/costume/catalog";
import * as knickknack from "@/lib/knickknack/catalog";
import { NONE, type PartColors, type PartRecipe } from "@/lib/costume/catalog";
import type { MakeKind } from "./kind";

export { NONE };

/** A look of either kind: a part id and two colours per slot. */
export interface AnyLook {
  parts: Record<string, string>;
  colors: Record<string, PartColors>;
}

export interface CatalogPart {
  id: string;
  slot: string;
  /** The preset this part comes from. */
  set: string;
  name: string;
  blurb: string;
  roles: { main: string; trim: string };
  defaults: PartColors;
  recipe: PartRecipe;
}

export interface CatalogPreset {
  id: string;
  kind: MakeKind;
  name: string;
  tagline: string;
  materials: string;
  hours: number;
  look: AnyLook;
}

export interface MakeCatalog {
  kind: MakeKind;
  slots: readonly string[];
  slotLabel: Record<string, string>;
  optionalSlots: readonly string[];
  /** Slots a whole-look palette repaints. */
  paletteSlots: readonly string[];
  /** Back to front. */
  drawOrder: readonly string[];
  parts: CatalogPart[];
  partById: Record<string, CatalogPart>;
  partsForSlot: (slot: string) => CatalogPart[];
  presets: CatalogPreset[];
  /** Slots tinted with the user's own material colours when a look is inferred. */
  tintSlots: readonly string[];
  /** Art canvas: width, height and the y of the base line, in art units. */
  canvas: { w: number; h: number; baseY: number };
  /** The jar-lid base drawn under every piece of this kind. */
  baseArt: string;
  /** Static art for a complete preset. */
  presetArt: (id: string) => string;
}

function build(
  kind: MakeKind,
  src: {
    SLOTS: readonly string[];
    SLOT_LABEL: Record<string, string>;
    OPTIONAL_SLOTS: readonly string[];
    DRAW_ORDER: readonly string[];
    PARTS: (Omit<CatalogPart, "set"> & { costume?: string; piece?: string })[];
    PRESETS: Omit<CatalogPreset, "kind">[];
  },
  extra: Pick<MakeCatalog, "paletteSlots" | "tintSlots" | "canvas" | "baseArt" | "presetArt">,
): MakeCatalog {
  const parts: CatalogPart[] = src.PARTS.map((p) => ({
    id: p.id,
    slot: p.slot,
    set: p.costume ?? p.piece ?? "",
    name: p.name,
    blurb: p.blurb,
    roles: p.roles,
    defaults: p.defaults,
    recipe: p.recipe,
  }));
  const partById = Object.fromEntries(parts.map((p) => [p.id, p]));
  return {
    kind,
    slots: src.SLOTS,
    slotLabel: src.SLOT_LABEL,
    optionalSlots: src.OPTIONAL_SLOTS,
    drawOrder: src.DRAW_ORDER,
    parts,
    partById,
    partsForSlot: (slot) => parts.filter((p) => p.slot === slot),
    presets: src.PRESETS.map((p) => ({ ...p, kind })),
    ...extra,
  };
}

export const CATALOGS: Record<MakeKind, MakeCatalog> = {
  costume: build("costume", costume, {
    paletteSlots: costume.SLOTS,
    tintSlots: ["torso", "head", "legs"],
    canvas: { w: 400, h: 760, baseY: 706 },
    baseArt: "/art/base.svg",
    presetArt: (id) => `/art/figure/${id}.svg`,
  }),
  knickknack: build("knickknack", knickknack, {
    paletteSlots: knickknack.PALETTE_SLOTS,
    tintSlots: ["body", "top"],
    canvas: { w: 400, h: 400, baseY: 350 },
    baseArt: "/art/plinth.svg",
    presetArt: (id) => `/art/knickknack/${id}.svg`,
  }),
};

export function catalogFor(kind: MakeKind): MakeCatalog {
  return CATALOGS[kind];
}

/** A part of either kind (ids never collide: knick-knack ids start with "kk-"). */
export function anyPart(id: string): CatalogPart | undefined {
  return CATALOGS.costume.partById[id] ?? CATALOGS.knickknack.partById[id];
}

/** A preset of either kind by id (`?remix=<id>`); ids never collide across kinds. */
export function findPreset(id: string | null | undefined): CatalogPreset | null {
  if (!id) return null;
  for (const cat of Object.values(CATALOGS)) {
    const p = cat.presets.find((x) => x.id === id);
    if (p) return p;
  }
  return null;
}

/** Every preset, costumes first. */
export const ALL_PRESETS: CatalogPreset[] = [...CATALOGS.costume.presets, ...CATALOGS.knickknack.presets];

/** Which kind a look belongs to, read from its slot names. */
export function kindOfLook(look: { parts: Record<string, unknown> }): MakeKind {
  return "body" in look.parts ? "knickknack" : "costume";
}

/** "Moving box · cereal boxes" → "Moving box, cereal boxes" (no dotted triplets in the UI). */
export function materialList(materials: string): string {
  return materials.split(" · ").join(", ");
}
