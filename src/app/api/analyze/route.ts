import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeMaterials } from "@/lib/ai/materialAnalysis";
import { AiUnavailableError } from "@/lib/ai/client";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rateLimit";
import { SessionIdSchema } from "@/lib/schemas";
import type { ApiResponse, IdentifiedMaterial } from "@/lib/types";

/** Only our own uploads: Blob URLs or the dev fallback's inline images. */
const ImageUrlSchema = z
  .string()
  .min(1)
  .refine((u) => /^data:image\/(png|jpe?g|webp);base64,/.test(u) || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//.test(u), {
    message: "Unsupported image source",
  });

const AnalyzeRequestSchema = z.object({
  imageUrls: z.array(ImageUrlSchema).min(1).max(10),
  sessionId: SessionIdSchema,
});

export async function POST(
  req: NextRequest
): Promise<NextResponse<ApiResponse<{ materials: IdentifiedMaterial[]; analysisId: string }>>> {
  try {
    const limited = rateLimit(`analyze:${clientKey(req.headers)}`, 20, 10 * 60_000);
    if (!limited.ok) {
      return NextResponse.json(
        { error: { code: "RATE_LIMITED", message: "Too many scans at once. Give it a few minutes and try again." } },
        { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } }
      );
    }

    const session = await auth();
    const body: unknown = await req.json().catch(() => null);

    const parsed = AnalyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.error.flatten() } },
        { status: 400 }
      );
    }

    const { imageUrls, sessionId } = parsed.data;

    const { materials, tokensUsed } = await analyzeMaterials(imageUrls);

    // Persist the analysis. Inline dev images are not stored: they can be megabytes each.
    const analysis = await db.materialAnalysis.create({
      data: {
        userId: session?.user?.id ?? null,
        sessionId,
        imageUrlsJson: JSON.stringify(imageUrls.filter((u) => u.startsWith("https://"))),
        identifiedMaterialsJson: JSON.stringify(materials),
      },
    });

    console.info(`Material analysis ${analysis.id}: ${materials.length} materials, ${tokensUsed} tokens`);

    return NextResponse.json({ data: { materials, analysisId: analysis.id } });
  } catch (err) {
    if (err instanceof AiUnavailableError) {
      return NextResponse.json(
        { error: { code: "AI_UNAVAILABLE", message: "Photo scanning isn't switched on here yet. Type your materials in instead." } },
        { status: 503 }
      );
    }
    console.error("Analysis error:", err);
    return NextResponse.json(
      { error: { code: "ANALYSIS_FAILED", message: "Material analysis failed. Please try again." } },
      { status: 500 }
    );
  }
}
