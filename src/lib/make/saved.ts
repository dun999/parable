/**
 * Reading saved designs back out of the database: tolerant JSON, the look (customised, or
 * rebuilt from the parts list for designs made before the studio) and the gallery card shape.
 */
import { inferLook } from "@/lib/costume/look";
import { inferKnickknackLook } from "@/lib/knickknack/look";
import type { AnyLook } from "./catalog";
import { parseLook } from "./design";
import { type MakeKind, isMakeKind } from "./kind";

/** JSON from a text column; null when it's empty or broken. */
export function parseJson(json: string | null | undefined): unknown {
  if (!json) return null;
  try {
    return JSON.parse(json) as unknown;
  } catch {
    return null;
  }
}

type Named = { name?: string; material?: string };
type Material = { name: string; color: string[] };

/** A saved design's look: the one the user customised, else one inferred from its components. */
export function savedLook(kind: MakeKind, customizationJson: string | null, components: Named[], name: string, materials: Material[] = []): AnyLook {
  return (
    parseLook(kind, parseJson(customizationJson)) ??
    (kind === "knickknack" ? inferKnickknackLook(components, materials, name) : inferLook(components, materials, name))
  );
}

/** The columns a design card needs. */
export const DESIGN_CARD_SELECT = {
  id: true,
  kind: true,
  costumeName: true,
  concept: true,
  renderImageUrl: true,
  customizationJson: true,
  componentsJson: true,
  wasteDivertedKg: true,
  estimatedTimeHours: true,
  difficultyLevel: true,
} as const;

export interface DesignCardRow {
  id: string;
  kind: string;
  costumeName: string;
  concept: string;
  renderImageUrl: string | null;
  customizationJson: string | null;
  componentsJson: string;
  wasteDivertedKg: number;
  estimatedTimeHours: number;
  difficultyLevel: string;
}

export interface DesignCardData {
  id: string;
  kind: MakeKind;
  name: string;
  concept: string;
  renderImageUrl: string | null;
  look: AnyLook;
  wasteDivertedKg: number;
  estimatedTimeHours: number;
  difficultyLevel: string;
}

export function toDesignCard(row: DesignCardRow): DesignCardData {
  const kind: MakeKind = isMakeKind(row.kind) ? row.kind : "costume";
  const raw = parseJson(row.componentsJson);
  const components = Array.isArray(raw) ? (raw.filter((c) => !!c && typeof c === "object") as Named[]) : [];
  return {
    id: row.id,
    kind,
    name: row.costumeName,
    concept: row.concept,
    renderImageUrl: row.renderImageUrl,
    look: savedLook(kind, row.customizationJson, components, row.costumeName),
    wasteDivertedKg: row.wasteDivertedKg,
    estimatedTimeHours: row.estimatedTimeHours,
    difficultyLevel: row.difficultyLevel,
  };
}
