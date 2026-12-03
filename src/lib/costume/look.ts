/**
 * Costume looks: validation, editing, palettes, keyword inference and the build plan
 * derived from a look. Pure functions, shared by client and server. The slot-generic
 * logic lives in lib/make/look.ts (shared with knick-knacks); these wrappers keep the
 * costume names and types.
 */
import { z } from "zod";
import {
  type CostumeLook,
  type LookParts,
  NONE,
  OPTIONAL_SLOTS,
  PART_BY_ID,
  PARTS,
  SLOTS,
  type Slot,
} from "./catalog";
import type { MeasurementsInput } from "@/lib/types";
import { CATALOGS } from "@/lib/make/catalog";
import { PartColorsSchema, type Palette } from "@/lib/make/colors";
import * as make from "@/lib/make/look";

export { ColorSchema, PALETTES, PAINT_POTS, binColors, colorFromName, colorWord, type Palette } from "@/lib/make/colors";

const COSTUME = CATALOGS.costume;

const partId = (slot: Slot) =>
  z.string().refine((id) => (id === NONE && OPTIONAL_SLOTS.includes(slot)) || PART_BY_ID[id]?.slot === slot, {
    message: `Unknown ${slot} part`,
  });

export const LookSchema = z.object({
  parts: z.object({
    head: partId("head"),
    torso: partId("torso"),
    arms: partId("arms"),
    legs: partId("legs"),
    back: partId("back"),
    prop: partId("prop"),
  }),
  colors: z.object({
    head: PartColorsSchema,
    torso: PartColorsSchema,
    arms: PartColorsSchema,
    legs: PartColorsSchema,
    back: PartColorsSchema,
    prop: PartColorsSchema,
  }),
});

export function defaultColorsFor(id: string): { main: string; trim: string } {
  return make.defaultColorsFor(id);
}

export function cloneLook(l: CostumeLook): CostumeLook {
  return make.cloneLook(l);
}

/** Swap a part. Colors reset to the new part's defaults unless `keepColors`. */
export function withPart(l: CostumeLook, slot: Slot, id: string, keepColors = false): CostumeLook {
  return make.withPart(l, slot, id, keepColors);
}

export function withColor(l: CostumeLook, slot: Slot, role: "main" | "trim", hex: string): CostumeLook {
  return make.withColor(l, slot, role, hex);
}

/** Apply one palette across every slot. */
export function withPalette(l: CostumeLook, palette: Palette): CostumeLook {
  return make.withPaletteIn(COSTUME, l, palette);
}

export function shuffleLook(rand: () => number = Math.random): CostumeLook {
  return make.shuffleLookIn<CostumeLook>(COSTUME, rand);
}

export function lookFromParts(parts: LookParts): CostumeLook {
  return make.lookFromPartsIn<CostumeLook>(COSTUME, parts);
}

export function sameLook(a: CostumeLook, b: CostumeLook): boolean {
  return make.sameLook(a, b);
}

// ─── Inference from an AI design ─────────────────────────────────────────────

interface Named { name?: string; material?: string }

/**
 * Pick the catalog part for each slot whose recipe keywords best match the design's
 * components and the user's materials. Used when the model's own `look` is missing.
 */
export function inferLook(components: Named[], materials: { name: string; color: string[] }[], hint = ""): CostumeLook {
  return make.inferLookIn<CostumeLook>(COSTUME, components, materials, hint);
}

/**
 * Read the `look` a model returned. Each slot is checked on its own: a valid part id is
 * kept (with its colors if they are valid hex, else the part's defaults); anything
 * missing or unknown falls back to the same slot of `fallback`.
 */
export function lookFromModel(raw: unknown, fallback: CostumeLook): { look: CostumeLook; slotsFromModel: number } {
  return make.lookFromModelIn(COSTUME, raw, fallback);
}

// ─── Build plan ──────────────────────────────────────────────────────────────

export interface PlanComponent {
  slot: Slot;
  partId: string;
  name: string;
  material: string;
  dimensions: string;
  cuttingInstructions: string;
  quantity: number;
  /** Whether the user's scanned materials cover this part. */
  inBin: boolean;
}

export interface BuildPlan {
  components: PlanComponent[];
  hours: number;
  wasteKg: number;
  difficulty: "easy" | "medium" | "hard";
}

const r5 = (n: number) => Math.round(n / 5) * 5;
const r1 = (n: number) => Math.round(n);

/** Fill a recipe's {placeholders} from measurements (falling back to an average adult). */
export function sizeRecipe(template: string, m: MeasurementsInput): string {
  const height = m.heightCm ?? 170;
  const chest = m.chestCm ?? 92;
  const waist = m.waistCm ?? 80;
  const head = m.headCircumferenceCm ?? 57;
  const arm = m.armLengthCm ?? 60;
  const inseam = m.inseamCm ?? 78;
  const vals: Record<string, number | string> = {
    height: r1(height),
    chest: r1(chest),
    waist: r1(waist),
    inseam: r1(inseam),
    arm: r1(arm),
    headCirc: r1(head + 4),
    headWidth: r1(head / Math.PI + 6),
    headHeight: r1(head / Math.PI + 10),
    chestWidth: r1(chest / 2 + 6),
    torsoLength: r1(height * 0.3),
    armHalf: r1(arm / 2),
    forearm: r1(arm * 0.45),
    shin: r1(inseam * 0.45),
    strap: r1(chest * 0.6),
    capeLength: r5(height * 0.72),
    capeWidth: r5(chest * 1.4),
    skirtLength: r5(inseam + 6),
    wingspan: r5(arm * 2 + chest * 0.4),
    broom: r5(height * 0.75),
  };
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vals[k] ?? "?"));
}

export function buildPlan(look: CostumeLook, m: MeasurementsInput, materials: { name: string }[] = []): BuildPlan {
  const bin = materials.map((x) => x.name.toLowerCase()).join(" ");
  const components: PlanComponent[] = [];
  let hours = 0;
  let kg = 0;
  let diff = 0;
  for (const slot of SLOTS) {
    const def = PART_BY_ID[look.parts[slot]];
    if (!def) continue;
    const r = def.recipe;
    components.push({
      slot,
      partId: def.id,
      name: r.component,
      material: r.material,
      dimensions: sizeRecipe(r.dimensions, m),
      cuttingInstructions: r.cutting,
      quantity: r.quantity,
      inBin: !bin || r.keywords.some((k) => bin.includes(k)),
    });
    hours += r.hours;
    kg += r.kg;
    diff = Math.max(diff, r.difficulty);
  }
  return {
    components,
    hours: Math.round(hours * 4) / 4,
    wasteKg: Math.round(kg * 100) / 100,
    difficulty: diff >= 3 ? "hard" : diff === 2 ? "medium" : "easy",
  };
}

export interface PlanStep {
  stepNumber: number;
  title: string;
  description: string;
  tips: string[];
}

/** Assembly steps for a mixed look, built from its parts' recipes. */
export function assemblyFromPlan(plan: BuildPlan): PlanStep[] {
  const steps: Omit<PlanStep, "stepNumber">[] = [
    {
      title: "Lay everything out",
      description: `Gather ${plan.components.map((c) => c.material.toLowerCase()).join("; ")}. Flatten the boxes, wash any fabric and peel off labels.`,
      tips: ["Work on a cut mat or an old box so you can score and cut without scratching the table."],
    },
    ...plan.components.map((c) => ({
      title: `Make the ${c.name.toLowerCase()}`,
      description: c.cuttingInstructions,
      tips: [`Size: ${c.dimensions}${c.quantity > 1 ? ` · make ${c.quantity}` : ""}`],
    })),
    {
      title: "Fit and finish",
      description: "Put every piece on together. Trim anything that rubs, tape over cut edges, and check you can see, walk and sit down.",
      tips: ["Paint or colour the pieces last, once you know they fit."],
    },
  ];
  return steps.map((s, i) => ({ stepNumber: i + 1, ...s }));
}

/** Safety notes that apply to every Parable costume. */
export const DEFAULT_SAFETY = [
  "Use battery lights only. Never put a real flame near paper, card or fabric.",
  "Keep eye holes wide enough to see the ground and to both sides.",
  "Tape over cut card and foil edges so they can't scratch.",
  "Keep the nose and mouth clear so breathing is easy.",
  "Add reflective tape or carry a torch after dark.",
];

/** Plain-language description of a look, for the image model. No user free text. */
export function describeLook(look: CostumeLook): string {
  return make.describeLookIn(COSTUME, look);
}

export const ALL_PART_IDS = PARTS.map((p) => p.id);
