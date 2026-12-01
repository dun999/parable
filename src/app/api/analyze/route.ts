import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeMaterials } from "@/lib/ai/materialAnalysis";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import type { ApiResponse, IdentifiedMaterial } from "@/lib/types";

const AnalyzeRequestSchema = z.object({
  imageUrls: z.array(z.string().min(1)).min(1).max(10),
  sessionId: z.string().min(1),
});

export async function POST(
  req: NextRequest
): Promise<NextResponse<ApiResponse<{ materials: IdentifiedMaterial[]; analysisId: string }>>> {
  try {
    const session = await auth();
    const body = await req.json();

    const parsed = AnalyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.error.flatten() } },
        { status: 400 }
      );
    }

    const { imageUrls, sessionId } = parsed.data;

    const { materials, tokensUsed } = await analyzeMaterials(imageUrls);

    // Persist the analysis
    const analysis = await db.materialAnalysis.create({
      data: {
        userId: session?.user?.id ?? null,
        sessionId,
        imageUrls,
        identifiedMaterials: materials,
      },
    });

    console.info(`Material analysis ${analysis.id}: ${materials.length} materials, ${tokensUsed} tokens`);

    return NextResponse.json({ data: { materials, analysisId: analysis.id } });
  } catch (err) {
    console.error("Analysis error:", err);
    return NextResponse.json(
      { error: { code: "ANALYSIS_FAILED", message: "Material analysis failed. Please try again." } },
      { status: 500 }
    );
  }
}
