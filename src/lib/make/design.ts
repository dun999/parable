/**
 * Kind-aware entry points: the schema, plan, steps, safety notes and description for a
 * look of either kind. Costume calls go straight to the costume module, unchanged.
 */
import type { CostumeLook } from "@/lib/costume/catalog";
import * as costume from "@/lib/costume/look";
import { DEFAULT_SIZE, type KnickknackLook, type KnickknackSize } from "@/lib/knickknack/catalog";
import * as knickknack from "@/lib/knickknack/look";
import type { MeasurementsInput } from "@/lib/types";
import { type AnyLook, CATALOGS } from "./catalog";
import type { MakeKind } from "./kind";
import { cloneLook, shuffleLookIn } from "./look";

/** What sizes the pieces: body measurements for costumes, size and place for knick-knacks. */
export interface Sizing {
  measurements?: MeasurementsInput;
  size?: KnickknackSize;
}

export interface PlanComponent {
  slot: string;
  partId: string;
  name: string;
  material: string;
  dimensions: string;
  cuttingInstructions: string;
  quantity: number;
  inBin: boolean;
}

export interface BuildPlan {
  components: PlanComponent[];
  hours: number;
  wasteKg: number;
  difficulty: "easy" | "medium" | "hard";
}

export interface PlanStep {
  stepNumber: number;
  title: string;
  description: string;
  tips: string[];
}

export function lookSchemaFor(kind: MakeKind) {
  return kind === "knickknack" ? knickknack.KnickknackLookSchema : costume.LookSchema;
}

/** Validate a look against its kind's catalog. */
export function parseLook(kind: MakeKind, raw: unknown): AnyLook | null {
  const r = lookSchemaFor(kind).safeParse(raw);
  return r.success ? (r.data as AnyLook) : null;
}

export function buildPlanFor(kind: MakeKind, look: AnyLook, sizing: Sizing, materials: { name: string }[] = []): BuildPlan {
  return kind === "knickknack"
    ? knickknack.buildKnickknackPlan(look as KnickknackLook, sizing.size ?? DEFAULT_SIZE, materials)
    : costume.buildPlan(look as CostumeLook, sizing.measurements ?? {}, materials);
}

export function assemblyFor(kind: MakeKind, plan: BuildPlan, sizing: Sizing): PlanStep[] {
  return kind === "knickknack"
    ? knickknack.assemblyFromKnickknackPlan(plan as knickknack.KnickknackPlan, sizing.size ?? DEFAULT_SIZE)
    : costume.assemblyFromPlan(plan as costume.BuildPlan);
}

export function defaultSafetyFor(kind: MakeKind): string[] {
  return kind === "knickknack" ? knickknack.KNICKKNACK_SAFETY : costume.DEFAULT_SAFETY;
}

export function describeFor(kind: MakeKind, look: AnyLook): string {
  return kind === "knickknack" ? knickknack.describeKnickknack(look as KnickknackLook) : costume.describeLook(look as CostumeLook);
}

export function shuffleFor(kind: MakeKind, rand: () => number = Math.random): AnyLook {
  return kind === "knickknack" ? shuffleLookIn(CATALOGS.knickknack, rand) : costume.shuffleLook(rand);
}

/** The look a fresh studio starts from: the kind's first preset. */
export function defaultLookFor(kind: MakeKind): AnyLook {
  return cloneLook(CATALOGS[kind].presets[0]!.look);
}
