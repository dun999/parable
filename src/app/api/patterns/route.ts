import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LookSchema, DEFAULT_SAFETY, assemblyFromPlan, buildPlan } from "@/lib/costume/look";
import { MeasurementsSchema } from "@/lib/schemas";
import { patternFileName, patternSheetHtml } from "@/lib/patternSheet";
import type { ApiResponse } from "@/lib/types";

// Printable cutting sheet for any look (remixes and customised designs). The plan is
// rebuilt here from the catalog, so the client only sends part ids, colors and sizes.

const PatternRequestSchema = z.object({
  look: LookSchema,
  measurements: MeasurementsSchema.default({}),
  costumeName: z.string().trim().min(1).max(80).default("My Parable costume"),
  materials: z.array(z.object({ name: z.string().max(120) })).max(60).default([]),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body: unknown = await req.json().catch(() => null);
    const parsed = PatternRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json<ApiResponse<never>>(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.error.flatten() } },
        { status: 400 }
      );
    }
    const { look, measurements, costumeName, materials } = parsed.data;
    const plan = buildPlan(look, measurements, materials);
    const html = patternSheetHtml({
      costumeName,
      components: plan.components,
      assemblySteps: assemblyFromPlan(plan),
      safetyNotes: DEFAULT_SAFETY,
      wasteDivertedKg: plan.wasteKg,
    });
    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="${patternFileName(costumeName)}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("Pattern sheet error:", err);
    return NextResponse.json<ApiResponse<never>>(
      { error: { code: "PATTERN_FAILED", message: "Could not build the cutting sheet. Please try again." } },
      { status: 500 }
    );
  }
}
