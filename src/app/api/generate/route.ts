import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateCostume, generateKnickknack } from "@/lib/ai/costumeGeneration";
import { AiUnavailableError } from "@/lib/ai/client";
import { IdentifiedMaterialSchema } from "@/lib/ai/materialAnalysis";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { MeasurementsSchema, SessionIdSchema } from "@/lib/schemas";
import { clientKey, rateLimit } from "@/lib/rateLimit";
import { DEFAULT_SIZE } from "@/lib/knickknack/catalog";
import { KnickknackSizeSchema } from "@/lib/knickknack/look";
import { type MakeKind, KIND_LABEL } from "@/lib/make/kind";
import type { ApiResponse, DesignResponse } from "@/lib/types";

const Shared = {
  materials: z.array(IdentifiedMaterialSchema).min(1).max(60),
  /** Missing when the user typed their materials in by hand instead of scanning. */
  analysisId: z.string().min(1).optional(),
  measurementsId: z.string().optional(),
  sessionId: SessionIdSchema,
  preferences: z.string().max(500).optional(),
};

/** `kind` defaults to "costume", so older clients keep working unchanged. */
const GenerateRequestSchema = z.preprocess(
  (v) => (v && typeof v === "object" && !("kind" in v) ? { ...v, kind: "costume" } : v),
  z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("costume"), measurements: MeasurementsSchema, ...Shared }),
    z.object({ kind: z.literal("knickknack"), size: KnickknackSizeSchema.default(DEFAULT_SIZE), ...Shared }),
  ]),
);

interface GenerateResult {
  kind: MakeKind;
  design: DesignResponse;
  designId: string;
  /** Always null now: the studio renders the customised look on demand (POST /api/render). */
  renderImageUrl: string | null;
}

export async function POST(
  req: NextRequest
): Promise<NextResponse<ApiResponse<GenerateResult>>> {
  let kind: MakeKind = "costume";
  try {
    const limited = rateLimit(`generate:${clientKey(req.headers)}`, 8, 10 * 60_000);
    if (!limited.ok) {
      return NextResponse.json(
        { error: { code: "RATE_LIMITED", message: "Too many designs at once. Give it a few minutes and try again." } },
        { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } }
      );
    }

    const session = await auth();
    const body: unknown = await req.json().catch(() => null);

    const parsed = GenerateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.error.flatten() } },
        { status: 400 }
      );
    }

    const request = parsed.data;
    kind = request.kind;
    const { materials, sessionId, preferences } = request;

    // Check generation limits for unauthenticated users (both kinds count together)
    if (!session?.user) {
      const anonCount = await db.costumeDesign.count({ where: { sessionId } });
      if (anonCount >= 3) {
        return NextResponse.json(
          { error: { code: "LIMIT_REACHED", message: "Sign in to generate unlimited designs" } },
          { status: 429 }
        );
      }
    }

    // Hand-typed materials have no scan; record them so the design keeps its provenance.
    const analysisId =
      request.analysisId ??
      (
        await db.materialAnalysis.create({
          data: {
            userId: session?.user?.id ?? null,
            sessionId,
            imageUrlsJson: "[]",
            identifiedMaterialsJson: JSON.stringify(materials),
          },
        })
      ).id;

    let design: DesignResponse;
    let tokensUsed: number;
    let model: string;
    let measurementsId: string | null = null;
    let sizeJson: string | null = null;

    if (request.kind === "costume") {
      const { measurements } = request;
      // Upsert measurements
      const dbMeasurements = await db.bodyMeasurements.create({
        data: {
          userId: session?.user?.id ?? null,
          sessionId,
          heightCm: measurements.heightCm ?? null,
          chestCm: measurements.chestCm ?? null,
          waistCm: measurements.waistCm ?? null,
          hipsCm: measurements.hipsCm ?? null,
          inseamCm: measurements.inseamCm ?? null,
          armLengthCm: measurements.armLengthCm ?? null,
          headCircumferenceCm: measurements.headCircumferenceCm ?? null,
        },
      });
      measurementsId = dbMeasurements.id;
      ({ design, tokensUsed, model } = await generateCostume(materials, measurements, preferences));
    } else {
      // Knick-knacks have no wearer: the size and place travel with the design instead.
      sizeJson = JSON.stringify(request.size);
      ({ design, tokensUsed, model } = await generateKnickknack(materials, request.size, preferences));
    }

    // Persist design
    const dbDesign = await db.costumeDesign.create({
      data: {
        kind,
        userId: session?.user?.id ?? null,
        sessionId,
        materialAnalysisId: analysisId,
        measurementsId,
        sizeJson,
        costumeName: design.costumeName,
        concept: design.concept,
        componentsJson: JSON.stringify(design.components),
        assemblyStepsJson: JSON.stringify(design.assemblySteps),
        safetyNotesJson: JSON.stringify(design.safetyNotes),
        wasteDivertedKg: design.wasteDivertedKg,
        estimatedTimeHours: design.estimatedTimeHours,
        difficultyLevel: design.difficultyLevel,
        renderImageUrl: null,
        customizationJson: JSON.stringify(design.look),
      },
    });

    // Update global stats
    await db.globalStats.upsert({
      where: { id: "singleton" },
      update: {
        totalWasteDivertedKg: { increment: design.wasteDivertedKg },
        totalDesignsCreated: { increment: 1 },
      },
      create: {
        id: "singleton",
        totalWasteDivertedKg: design.wasteDivertedKg,
        totalDesignsCreated: 1,
      },
    });

    // Update user stats if authenticated
    if (session?.user?.id) {
      await db.user.update({
        where: { id: session.user.id },
        data: {
          totalWasteDivertedKg: { increment: design.wasteDivertedKg },
          generationsUsed: { increment: 1 },
        },
      });
    }

    console.info(`Design ${dbDesign.id} (${kind}) generated: ${design.costumeName}, ${model}, ${tokensUsed} tokens`);

    return NextResponse.json({
      data: { kind, design, designId: dbDesign.id, renderImageUrl: null },
    });
  } catch (err) {
    const what = KIND_LABEL[kind].title;
    if (err instanceof AiUnavailableError) {
      return NextResponse.json(
        { error: { code: "AI_UNAVAILABLE", message: `${what} design isn't switched on here yet. Try a preset below.` } },
        { status: 503 }
      );
    }
    console.error("Generation error:", err);
    return NextResponse.json(
      { error: { code: "GENERATION_FAILED", message: `${what} generation failed. Please try again.` } },
      { status: 500 }
    );
  }
}
