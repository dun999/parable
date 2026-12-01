import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateCostume } from "@/lib/ai/costumeGeneration";
import { IdentifiedMaterialSchema } from "@/lib/ai/materialAnalysis";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import type { ApiResponse, CostumeDesignResponse } from "@/lib/types";

const MeasurementsSchema = z.object({
  heightCm: z.number().positive().optional(),
  chestCm: z.number().positive().optional(),
  waistCm: z.number().positive().optional(),
  hipsCm: z.number().positive().optional(),
  inseamCm: z.number().positive().optional(),
  armLengthCm: z.number().positive().optional(),
  headCircumferenceCm: z.number().positive().optional(),
});

const GenerateRequestSchema = z.object({
  materials: z.array(IdentifiedMaterialSchema).min(1),
  measurements: MeasurementsSchema,
  analysisId: z.string().min(1),
  measurementsId: z.string().optional(),
  sessionId: z.string().min(1),
  preferences: z.string().max(500).optional(),
});

interface GenerateResult {
  design: CostumeDesignResponse;
  designId: string;
  renderImageUrl: string | null;
}

export async function POST(
  req: NextRequest
): Promise<NextResponse<ApiResponse<GenerateResult>>> {
  try {
    const session = await auth();
    const body = await req.json();

    const parsed = GenerateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.error.flatten() } },
        { status: 400 }
      );
    }

    const { materials, measurements, analysisId, sessionId, preferences } = parsed.data;

    // Check generation limits for unauthenticated users
    if (!session?.user) {
      const anonCount = await db.costumeDesign.count({ where: { sessionId } });
      if (anonCount >= 3) {
        return NextResponse.json(
          { error: { code: "LIMIT_REACHED", message: "Sign in to generate unlimited designs" } },
          { status: 429 }
        );
      }
    }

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

    const { design, renderImageUrl, tokensUsed } = await generateCostume(
      materials,
      measurements,
      preferences
    );

    // Persist design
    const dbDesign = await db.costumeDesign.create({
      data: {
        userId: session?.user?.id ?? null,
        sessionId,
        materialAnalysisId: analysisId,
        measurementsId: dbMeasurements.id,
        costumeName: design.costumeName,
        concept: design.concept,
        components: design.components,
        assemblySteps: design.assemblySteps,
        safetyNotes: design.safetyNotes,
        wasteDivertedKg: design.wasteDivertedKg,
        estimatedTimeHours: design.estimatedTimeHours,
        difficultyLevel: design.difficultyLevel,
        renderImageUrl,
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

    console.info(`Design ${dbDesign.id} generated: ${design.costumeName}, ${tokensUsed} tokens`);

    return NextResponse.json({
      data: { design, designId: dbDesign.id, renderImageUrl },
    });
  } catch (err) {
    console.error("Generation error:", err);
    return NextResponse.json(
      { error: { code: "GENERATION_FAILED", message: "Costume generation failed. Please try again." } },
      { status: 500 }
    );
  }
}
