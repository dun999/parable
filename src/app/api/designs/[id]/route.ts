import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEFAULT_SIZE, type KnickknackSize } from "@/lib/knickknack/catalog";
import { KnickknackSizeSchema } from "@/lib/knickknack/look";
import type { AnyLook } from "@/lib/make/catalog";
import { parseLook } from "@/lib/make/design";
import { type MakeKind, MakeKindSchema, isMakeKind } from "@/lib/make/kind";
import { parseJson, savedLook } from "@/lib/make/saved";
import { DesignIdSchema, SessionIdSchema } from "@/lib/schemas";
import type { ApiResponse, MeasurementsInput } from "@/lib/types";

const SaveLookSchema = z.object({
  kind: MakeKindSchema,
  look: z.unknown(),
  sessionId: SessionIdSchema,
});

interface SaveResult {
  id: string;
  updatedAt: string;
}

const notFound = () => NextResponse.json({ error: { code: "NOT_FOUND", message: "Design not found" } }, { status: 404 });

/** Save the customised look on a design. Only its owner (user or browser session) may. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<ApiResponse<SaveResult>>> {
  try {
    const body: unknown = await req.json().catch(() => null);
    const parsed = SaveLookSchema.safeParse(body);
    // The look is checked against its own kind's catalog before the database is touched.
    const look = parsed.success ? parseLook(parsed.data.kind, parsed.data.look) : null;
    if (!parsed.success || !look) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.success ? { look: ["Invalid look for this kind"] } : parsed.error.flatten() } },
        { status: 400 }
      );
    }
    const { kind, sessionId } = parsed.data;
    const id = DesignIdSchema.safeParse(params.id);
    if (!id.success) return notFound();
    const session = await auth();
    const userId = session?.user?.id ?? null;

    const design = await db.costumeDesign.findUnique({
      where: { id: id.data },
      select: { id: true, userId: true, sessionId: true, kind: true },
    });
    // Same answer for "missing" and "not yours", so ids can't be probed.
    const owns = !!design && ((userId !== null && design.userId === userId) || design.sessionId === sessionId);
    if (!design || !owns) return notFound();
    if ((design.kind ?? "costume") !== kind) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "That look belongs to a different kind of design" } }, { status: 400 });
    }

    const saved = await db.costumeDesign.update({
      where: { id: design.id },
      data: { customizationJson: JSON.stringify(look) },
      select: { id: true, updatedAt: true },
    });
    return NextResponse.json({ data: { id: saved.id, updatedAt: saved.updatedAt.toISOString() } });
  } catch (err) {
    console.error("Save look error:", err);
    return NextResponse.json(
      { error: { code: "SAVE_FAILED", message: "Couldn't save your changes. They're still here; we'll try again." } },
      { status: 500 }
    );
  }
}

interface SavedDesign {
  id: string;
  kind: MakeKind;
  name: string;
  concept: string;
  components: { name: string; material: string; dimensions: string; cuttingInstructions: string; quantity: number }[];
  assemblySteps: { stepNumber: number; title: string; description: string; tips?: string[] }[];
  safetyNotes: string[];
  wasteDivertedKg: number;
  estimatedTimeHours: number;
  difficultyLevel: string;
  renderImageUrl: string | null;
  look: AnyLook;
  /** Empty for anyone but the owner: a shared design shows its cutting list, not the wearer's measurements. */
  measurements: MeasurementsInput;
  size: KnickknackSize;
  /** The caller may keep editing (autosave). Public designs open read-only for everyone else. */
  owned: boolean;
  /** Shared in the public gallery. */
  isPublic: boolean;
}

const list = <T,>(v: unknown, keep: (x: unknown) => boolean): T[] => (Array.isArray(v) ? (v.filter(keep) as T[]) : []);
const isObj = (x: unknown) => !!x && typeof x === "object";

/** Open a saved design: its owner (user or browser session) or anyone when it's public. */
export async function GET(req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse<ApiResponse<SavedDesign>>> {
  try {
    const id = DesignIdSchema.safeParse(params.id);
    if (!id.success) return notFound();
    const sessionId = SessionIdSchema.safeParse(req.nextUrl.searchParams.get("sessionId")).data ?? null;
    const session = await auth();
    const userId = session?.user?.id ?? null;
    const d = await db.costumeDesign.findUnique({
      where: { id: id.data },
      include: { measurements: true, materialAnalysis: { select: { identifiedMaterialsJson: true } } },
    });
    const owns = !!d && ((userId !== null && d.userId === userId) || (sessionId !== null && d.sessionId === sessionId));
    if (!d || (!owns && !d.isPublic)) return notFound();

    const kind: MakeKind = isMakeKind(d.kind) ? d.kind : "costume";
    const components = list<SavedDesign["components"][number]>(parseJson(d.componentsJson), isObj);
    const materials = list<{ name: string; color: string[] }>(parseJson(d.materialAnalysis?.identifiedMaterialsJson), (m) => isObj(m) && typeof (m as { name?: unknown }).name === "string" && Array.isArray((m as { color?: unknown }).color));
    // Designs made before the studio have no saved look: rebuild one from the parts list.
    const look = savedLook(kind, d.customizationJson, components, d.costumeName, materials);
    const size = KnickknackSizeSchema.safeParse(parseJson(d.sizeJson)).data ?? DEFAULT_SIZE;
    // Body measurements are personal: only the owner gets them back.
    const m = owns ? d.measurements : null;
    const measurements: MeasurementsInput = m
      ? Object.fromEntries(
          (["heightCm", "chestCm", "waistCm", "hipsCm", "inseamCm", "armLengthCm", "headCircumferenceCm"] as const)
            .filter((k) => typeof m[k] === "number")
            .map((k) => [k, m[k] as number]),
        )
      : {};

    return NextResponse.json({
      data: {
        id: d.id,
        kind,
        name: d.costumeName,
        concept: d.concept,
        components,
        assemblySteps: list(parseJson(d.assemblyStepsJson), isObj),
        safetyNotes: list<string>(parseJson(d.safetyNotesJson), (n) => typeof n === "string"),
        wasteDivertedKg: d.wasteDivertedKg,
        estimatedTimeHours: d.estimatedTimeHours,
        difficultyLevel: d.difficultyLevel,
        renderImageUrl: d.renderImageUrl,
        look,
        measurements,
        size,
        owned: owns,
        isPublic: d.isPublic,
      },
    });
  } catch (err) {
    console.error("Open design error:", err);
    return NextResponse.json({ error: { code: "LOAD_FAILED", message: "Couldn't open that design. Please try again." } }, { status: 500 });
  }
}
