/**
 * Knick-knack looks: validation, size-driven recipes, the build plan, assembly steps,
 * safety notes and the plain description sent to the image model. Editing, palettes and
 * inference are shared with costumes (lib/make/look.ts).
 */
import { z } from "zod";
import {
  DEFAULT_SIZE,
  type KnickknackLook,
  type KnickknackSize,
  NONE,
  OPTIONAL_SLOTS,
  PART_BY_ID,
  PLACES,
  SIZES,
  SLOTS,
  type Slot,
} from "./catalog";
import { CATALOGS } from "@/lib/make/catalog";
import { PartColorsSchema, colorWord } from "@/lib/make/colors";
import * as make from "@/lib/make/look";

const KK = CATALOGS.knickknack;

const partId = (slot: Slot) =>
  z.string().refine((id) => (id === NONE && OPTIONAL_SLOTS.includes(slot)) || PART_BY_ID[id]?.slot === slot, {
    message: `Unknown ${slot} part`,
  });

export const KnickknackLookSchema = z.object({
  parts: z.object({ body: partId("body"), top: partId("top"), decor: partId("decor"), light: partId("light") }),
  colors: z.object({ body: PartColorsSchema, top: PartColorsSchema, decor: PartColorsSchema, light: PartColorsSchema }),
});

const cm = z.number().positive().max(200);

/** Where it's going and how big. Every field has a default, so `{}` is a shelf piece. */
export const KnickknackSizeSchema = z.object({
  preset: z.enum(["mini", "shelf", "showpiece"] satisfies (typeof SIZES)[number]["id"][]).default(DEFAULT_SIZE.preset),
  heightCm: cm.optional(),
  widthCm: cm.optional(),
  place: z.enum(["shelf", "desk", "windowsill", "doorstep", "centrepiece"] satisfies (typeof PLACES)[number]["id"][]).default(DEFAULT_SIZE.place),
});

// ─── Editing (shared implementation, knick-knack types) ──────────────────────

export const shuffleKnickknack = (rand: () => number = Math.random): KnickknackLook => make.shuffleLookIn<KnickknackLook>(KK, rand);
export const inferKnickknackLook = (components: { name?: string; material?: string }[], materials: { name: string; color: string[] }[], hint = ""): KnickknackLook =>
  make.inferLookIn<KnickknackLook>(KK, components, materials, hint);
export const knickknackLookFromModel = (raw: unknown, fallback: KnickknackLook) => make.lookFromModelIn(KK, raw, fallback);

// ─── Size ────────────────────────────────────────────────────────────────────

/** Height and width in cm: exact numbers when given, else the preset (width ~0.7 of height). */
export function resolveSize(size: KnickknackSize = DEFAULT_SIZE): { heightCm: number; widthCm: number } {
  const preset = SIZES.find((s) => s.id === size.preset) ?? SIZES[1];
  const heightCm = size.heightCm ?? preset.heightCm;
  const widthCm = size.widthCm ?? Math.round(heightCm * 0.7);
  return { heightCm, widthCm };
}

export function placeLabel(size: KnickknackSize = DEFAULT_SIZE): string {
  return (PLACES.find((p) => p.id === size.place) ?? PLACES[0]).label.toLowerCase();
}

const r1 = (n: number) => Math.max(1, Math.round(n));

/** Lower-case a name for use mid-sentence, keeping acronyms such as LED. */
export function midSentence(s: string): string {
  return s.replace(/[A-Za-z][A-Za-z'-]*/g, (w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase()));
}

/** Fill a recipe's {placeholders} from the size (defaults to a 20 cm shelf piece). */
export function sizeKnickknackRecipe(template: string, size: KnickknackSize = DEFAULT_SIZE): string {
  const { heightCm: h, widthCm: w } = resolveSize(size);
  const vals: Record<string, number | string> = {
    height: r1(h),
    width: r1(w),
    depth: r1(w * 0.8),
    wallHeight: r1(h * 0.62),
    roofW: r1(Math.hypot(w / 2, h * 0.38) * 1.1),
    roofD: r1(w * 0.8 * 1.15),
    chimney: r1(h * 0.18),
    lid: r1(w * 1.08),
    handle: r1(w * 1.6),
    stem: r1(h * 0.18),
    cork: h < 14 ? "1.5" : "2.5",
    bottle: h <= 14 ? "250 ml" : h <= 24 ? "500 ml" : h <= 32 ? "1.5 litre" : "2 litre",
    band: r1(Math.PI * w + 4),
    bat: r1(w * 0.4),
    web: r1(w * 0.8),
    tag: r1(Math.max(4, w * 0.3)),
    lights: h >= 30 ? 2 : 1,
  };
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vals[k] ?? "?"));
}

// ─── Build plan ──────────────────────────────────────────────────────────────

export interface KnickknackPlanComponent {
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

export interface KnickknackPlan {
  components: KnickknackPlanComponent[];
  hours: number;
  wasteKg: number;
  difficulty: "easy" | "medium" | "hard";
}

export function buildKnickknackPlan(look: KnickknackLook, size: KnickknackSize = DEFAULT_SIZE, materials: { name: string }[] = []): KnickknackPlan {
  const bin = materials.map((x) => x.name.toLowerCase()).join(" ");
  const components: KnickknackPlanComponent[] = [];
  let hours = 0;
  let kg = 0;
  let diff = 0;
  // a bigger piece takes a little longer and saves a little more
  const scale = Math.max(0.6, Math.min(1.8, resolveSize(size).heightCm / 20));
  for (const slot of SLOTS) {
    const def = PART_BY_ID[look.parts[slot]];
    if (!def) continue;
    const r = def.recipe;
    components.push({
      slot,
      partId: def.id,
      name: r.component,
      material: r.material,
      dimensions: sizeKnickknackRecipe(r.dimensions, size),
      cuttingInstructions: r.cutting,
      quantity: r.quantity,
      inBin: !bin || r.keywords.some((k) => bin.includes(k)),
    });
    hours += r.hours * (0.75 + scale * 0.25);
    kg += r.kg * scale;
    diff = Math.max(diff, r.difficulty);
  }
  return {
    components,
    hours: Math.max(0.25, Math.round(hours * 4) / 4),
    wasteKg: Math.round(kg * 100) / 100,
    difficulty: diff >= 3 ? "hard" : diff === 2 ? "medium" : "easy",
  };
}

const PLACE_TIP: Record<string, string> = {
  shelf: "Set it back from the edge, where a sleeve can't catch it.",
  desk: "Set it back from the edge, where an elbow can't catch it.",
  windowsill: "Keep it off the radiator and clear of the curtains.",
  doorstep: "Outdoors, put a stone inside so the wind can't tip it over.",
  centrepiece: "Stand it on a plate or tray so it's easy to move when dinner arrives.",
};

/** Assembly steps for a mixed look, built from its parts' recipes. */
export function assemblyFromKnickknackPlan(plan: KnickknackPlan, size: KnickknackSize = DEFAULT_SIZE) {
  const steps: { title: string; description: string; tips: string[] }[] = [
    {
      title: "Lay everything out",
      description: `Gather ${plan.components.map((c) => midSentence(c.material)).join("; ")}. Rinse tins and bottles, flatten the boxes and peel off labels.`,
      tips: ["Cover the table with newspaper before you paste or paint."],
    },
    ...plan.components.map((c) => ({
      title: c.slot === "light" || c.slot === "decor" ? `Add the ${midSentence(c.name)}` : `Make the ${midSentence(c.name)}`,
      description: c.cuttingInstructions,
      tips: [`Size: ${c.dimensions}${c.quantity > 1 ? ` · make ${c.quantity}` : ""}`],
    })),
    {
      title: "Finish and place it",
      description: `Fit the pieces together and check it stands steady. Paint or colour it last, let it dry, then set it on the ${placeLabel(size)}.`,
      tips: [PLACE_TIP[size.place] ?? PLACE_TIP.shelf!],
    },
  ];
  return steps.map((s, i) => ({ stepNumber: i + 1, ...s }));
}

/** The light rule every knick-knack carries: battery LEDs only, never a flame. */
export const LED_RULE = "Light it with battery LED tea lights or fairy lights only. Never put a real flame near paper, card or fabric.";

/** Safety notes that apply to every Parable knick-knack. */
export const KNICKKNACK_SAFETY = [
  LED_RULE,
  "Punching tin and cutting cans is an adult's job. File or tape over every sharp edge.",
  "Let paste and paint dry completely before you add the lights.",
  "Keep bottle caps and other small parts away from small children and pets.",
  "Keep it off radiators and away from curtains.",
];

/** Generated designs keep the model's notes but always lead with the LED rule. */
export function withLedRule(notes: string[]): string[] {
  const rest = notes.filter((n) => n.trim() && n.trim() !== LED_RULE);
  return [LED_RULE, ...rest];
}

/** Plain-language description of a look, for the image model. No user free text. */
export function describeKnickknack(look: KnickknackLook): string {
  const bits: string[] = [];
  for (const slot of SLOTS) {
    const def = PART_BY_ID[look.parts[slot]];
    if (!def) continue;
    const c = look.colors[slot];
    if (slot === "light") bits.push(`lit by ${midSentence(def.name)} (battery powered) glowing ${colorWord(c.main)}`);
    else bits.push(`${midSentence(def.name)} (${midSentence(def.recipe.material)}) in ${colorWord(c.main)} with ${colorWord(c.trim)} details`);
  }
  return bits.join("; ");
}

export const ALL_KNICKKNACK_PART_IDS = KK.parts.map((p) => p.id);
