import { z } from "zod";

/** What the workshop is making. Costume is the default everywhere. */
export type MakeKind = "costume" | "knickknack";

export const MAKE_KINDS = ["costume", "knickknack"] as const satisfies readonly MakeKind[];
export const DEFAULT_KIND: MakeKind = "costume";

const KindSchema = z.enum(MAKE_KINDS);

/** Request field: optional, defaults to "costume" so older clients keep working. */
export const MakeKindSchema = KindSchema.default(DEFAULT_KIND);

/** For values from URLs and the database: only the known kinds pass. */
export function isMakeKind(v: unknown): v is MakeKind {
  return KindSchema.safeParse(v).success;
}

/** `?make=` value → kind; anything unknown is a costume. */
export function kindFromParam(v: string | null | undefined): MakeKind {
  return isMakeKind(v) ? v : DEFAULT_KIND;
}

export const KIND_LABEL: Record<MakeKind, { one: string; many: string; title: string }> = {
  costume: { one: "costume", many: "costumes", title: "Costume" },
  knickknack: { one: "knick-knack", many: "knick-knacks", title: "Knick-knack" },
};
