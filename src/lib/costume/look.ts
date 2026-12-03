/**
 * Costume looks: validation, editing, palettes, keyword inference and the build plan
 * derived from a look. Pure functions, shared by client and server.
 */
import { z } from "zod";
import {
  type CostumeLook,
  type LookColors,
  type LookParts,
  NONE,
  OPTIONAL_SLOTS,
  PART_BY_ID,
  PARTS,
  type PartDef,
  PRESETS,
  SLOTS,
  type Slot,
  partsForSlot,
} from "./catalog";
import type { MeasurementsInput } from "@/lib/types";

const HEX = /^#[0-9a-fA-F]{6}$/;

export const ColorSchema = z.string().regex(HEX, "Expected a #rrggbb color");
const PartColorsSchema = z.object({ main: ColorSchema, trim: ColorSchema });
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
  const p = PART_BY_ID[id];
  return p ? { ...p.defaults } : { main: "#7a7488", trim: "#3a3644" };
}

export function cloneLook(l: CostumeLook): CostumeLook {
  return {
    parts: { ...l.parts },
    colors: Object.fromEntries(SLOTS.map((s) => [s, { ...l.colors[s] }])) as LookColors,
  };
}

/** Swap a part. Colors reset to the new part's defaults unless `keepColors`. */
export function withPart(l: CostumeLook, slot: Slot, id: string, keepColors = false): CostumeLook {
  const next = cloneLook(l);
  next.parts[slot] = id;
  if (!keepColors && id !== NONE) next.colors[slot] = defaultColorsFor(id);
  return next;
}

export function withColor(l: CostumeLook, slot: Slot, role: "main" | "trim", hex: string): CostumeLook {
  const next = cloneLook(l);
  next.colors[slot] = { ...next.colors[slot], [role]: hex };
  return next;
}

/** Apply one palette across every slot. */
export function withPalette(l: CostumeLook, palette: Palette): CostumeLook {
  const next = cloneLook(l);
  SLOTS.forEach((s, i) => {
    next.colors[s] = { main: palette.main[i % palette.main.length]!, trim: palette.trim[i % palette.trim.length]! };
  });
  return next;
}

export function shuffleLook(rand: () => number = Math.random): CostumeLook {
  const parts = {} as LookParts;
  for (const s of SLOTS) {
    const options = partsForSlot(s).map((p) => p.id);
    if (OPTIONAL_SLOTS.includes(s)) options.push(NONE);
    parts[s] = options[Math.floor(rand() * options.length)] ?? NONE;
  }
  return lookFromParts(parts);
}

export function lookFromParts(parts: LookParts): CostumeLook {
  const colors = Object.fromEntries(SLOTS.map((s) => [s, defaultColorsFor(parts[s])])) as LookColors;
  return { parts: { ...parts }, colors };
}

export function sameLook(a: CostumeLook, b: CostumeLook): boolean {
  return SLOTS.every((s) => a.parts[s] === b.parts[s] && a.colors[s].main === b.colors[s].main && a.colors[s].trim === b.colors[s].trim);
}

// ─── Palettes ────────────────────────────────────────────────────────────────

export interface Palette {
  id: string;
  name: string;
  main: string[];
  trim: string[];
}

export const PALETTES: Palette[] = [
  { id: "pumpkin", name: "Pumpkin patch", main: ["#d9742b", "#2f3a2a", "#c45a22", "#3a2f22", "#2a2433", "#7d5634"], trim: ["#2f3a2a", "#e8a33c", "#26301f", "#d9742b", "#d9742b", "#e8a33c"] },
  { id: "graveyard", name: "Graveyard moss", main: ["#8f9a86", "#4b5a45", "#6f7a66", "#3b4636", "#2a3326", "#8a8478"], trim: ["#c9ccd3", "#a8b38f", "#c9ccd3", "#7f9a5a", "#4b5a45", "#c9ccd3"] },
  { id: "moonlit", name: "Moonlit", main: ["#c9ccd3", "#3b3f5c", "#9ea7c4", "#2a2d45", "#1f2135", "#c9ccd3"], trim: ["#6d6ab0", "#c9ccd3", "#efe3c8", "#9ea7c4", "#6d6ab0", "#efe3c8"] },
  { id: "bloodmoon", name: "Blood moon", main: ["#7a2333", "#2a1f24", "#9b2f3f", "#1f1a1d", "#5a1622", "#c9ccd3"], trim: ["#d9b45a", "#7a2333", "#d9b45a", "#9b2f3f", "#d9b45a", "#7a2333"] },
  { id: "kraft", name: "Plain kraft", main: ["#b3814a", "#a87645", "#b88b55", "#b07b46", "#8fb7c4", "#b3814a"], trim: ["#e0662f", "#c8463a", "#e0662f", "#e0662f", "#e0662f", "#6b4a2e"] },
];

/** Paint pots offered for every slot, after the colors from the user's bin. */
export const PAINT_POTS = ["#efe3c8", "#c9ccd3", "#1f1d26", "#3a2f46", "#6d3a8c", "#7a2333", "#c8463a", "#e0662f", "#d9b45a", "#7f9a5a", "#3c8a55", "#4b5d7d", "#24314a", "#b3814a", "#7d5634"];

const NAMED: [RegExp, string][] = [
  [/black|charcoal|jet/, "#1f1d26"],
  [/white|cream|ivory/, "#efe3c8"],
  [/silver|foil|metal|grey|gray/, "#c3c7cf"],
  [/gold|yellow|mustard/, "#d9b45a"],
  [/orange|amber|pumpkin/, "#e0662f"],
  [/red|crimson|scarlet/, "#c8463a"],
  [/maroon|burgundy|wine/, "#7a2333"],
  [/pink|rose/, "#d98aa0"],
  [/purple|violet|plum/, "#6d3a8c"],
  [/navy|indigo/, "#24314a"],
  [/blue|denim/, "#4b5d7d"],
  [/teal|turquoise|aqua/, "#3f8c8a"],
  [/olive|khaki/, "#7a7a42"],
  [/green|lime|moss/, "#3c8a55"],
  [/tan|beige|kraft|cardboard|brown|natural|burlap|wood/, "#b3814a"],
  [/newsprint|newspaper|paper/, "#d6ccb4"],
];

/** Turn a material's color description ("dark green", "#3a2f46") into a hex. */
export function colorFromName(name: string): string | null {
  const n = name.trim().toLowerCase();
  if (HEX.test(n)) return n;
  for (const [re, hex] of NAMED) if (re.test(n)) return hex;
  return null;
}

/** Unique colors found among the scanned materials. */
export function binColors(materials: { color: string[] }[]): string[] {
  const out: string[] = [];
  for (const m of materials) for (const c of m.color) {
    const hex = colorFromName(c);
    if (hex && !out.includes(hex)) out.push(hex);
  }
  return out.slice(0, 8);
}

// ─── Inference from an AI design ─────────────────────────────────────────────

interface Named { name?: string; material?: string }

/**
 * Pick the catalog part for each slot whose recipe keywords best match the design's
 * components and the user's materials. Used when the model's own `look` is missing.
 */
export function inferLook(components: Named[], materials: { name: string; color: string[] }[], hint = ""): CostumeLook {
  const text = [hint, ...components.map((c) => `${c.name ?? ""} ${c.material ?? ""}`), ...materials.map((m) => m.name)].join(" ").toLowerCase();
  const score = (p: PartDef): number => {
    let s = 0;
    for (const k of p.recipe.keywords) if (text.includes(k)) s += 2;
    for (const word of p.name.toLowerCase().split(/\W+/)) if (word.length > 3 && text.includes(word)) s += 3;
    if (text.includes(p.costume)) s += 4;
    return s;
  };
  const parts = {} as LookParts;
  for (const slot of SLOTS) {
    const options = partsForSlot(slot);
    let best: PartDef | null = null;
    let bestScore = 0;
    for (const p of options) {
      const sc = score(p);
      if (sc > bestScore) { best = p; bestScore = sc; }
    }
    if (best && bestScore >= 2) parts[slot] = best.id;
    else parts[slot] = OPTIONAL_SLOTS.includes(slot) ? NONE : (PRESETS[0]!.look.parts[slot]);
  }
  const look = lookFromParts(parts);
  // tint the main pieces with the user's own material colors
  const bin = binColors(materials);
  if (bin.length) {
    (["torso", "head", "legs"] as Slot[]).forEach((s, i) => {
      const c = bin[i];
      if (c && look.parts[s] !== NONE) look.colors[s] = { ...look.colors[s], main: c };
    });
  }
  return look;
}

/**
 * Read the `look` a model returned. Each slot is checked on its own: a valid part id is
 * kept (with its colors if they are valid hex, else the part's defaults); anything
 * missing or unknown falls back to the same slot of `fallback`.
 */
export function lookFromModel(raw: unknown, fallback: CostumeLook): { look: CostumeLook; slotsFromModel: number } {
  const look = cloneLook(fallback);
  let slotsFromModel = 0;
  if (!raw || typeof raw !== "object") return { look, slotsFromModel };
  const r = raw as { parts?: unknown; colors?: unknown };
  const parts = r.parts && typeof r.parts === "object" ? (r.parts as Record<string, unknown>) : {};
  const colors = r.colors && typeof r.colors === "object" ? (r.colors as Record<string, unknown>) : {};
  for (const slot of SLOTS) {
    const id = parts[slot];
    if (typeof id !== "string") continue;
    const valid = (id === NONE && OPTIONAL_SLOTS.includes(slot)) || PART_BY_ID[id]?.slot === slot;
    if (!valid) continue;
    look.parts[slot] = id;
    const c = PartColorsSchema.safeParse(colors[slot]);
    look.colors[slot] = c.success ? { main: c.data.main.toLowerCase(), trim: c.data.trim.toLowerCase() } : defaultColorsFor(id);
    slotsFromModel++;
  }
  return { look, slotsFromModel };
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
  const bits: string[] = [];
  for (const slot of SLOTS) {
    const def = PART_BY_ID[look.parts[slot]];
    if (!def) continue;
    const c = look.colors[slot];
    bits.push(`${def.name.toLowerCase()} (${def.recipe.material.toLowerCase()}) in ${colorWord(c.main)} with ${colorWord(c.trim)} details`);
  }
  return bits.join("; ");
}

function colorWord(hex: string): string {
  const v = hex.replace("#", "");
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const g = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d < 0.08) return l > 0.8 ? "off-white" : l > 0.55 ? "silver grey" : l > 0.25 ? "charcoal" : "black";
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  const tone = l < 0.3 ? "dark " : l > 0.7 ? "pale " : "";
  const name = h < 15 ? "red" : h < 40 ? "orange" : h < 55 ? "ochre" : h < 70 ? "yellow" : h < 160 ? "green" : h < 200 ? "teal" : h < 250 ? "blue" : h < 290 ? "purple" : h < 335 ? "plum" : "red";
  return tone + name;
}

export const ALL_PART_IDS = PARTS.map((p) => p.id);
