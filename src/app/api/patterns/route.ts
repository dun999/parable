import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DEFAULT_SIZE } from "@/lib/knickknack/catalog";
import { KnickknackSizeSchema } from "@/lib/knickknack/look";
import { assemblyFor, buildPlanFor, defaultSafetyFor, parseLook } from "@/lib/make/design";
import { MakeKindSchema } from "@/lib/make/kind";
import { MeasurementsSchema } from "@/lib/schemas";
import { patternFileName, patternSheetHtml } from "@/lib/patternSheet";
import type { ApiResponse } from "@/lib/types";

// Printable cutting sheet for any look (remixes and customised designs). The plan is
// rebuilt here from the catalog, so the client only sends part ids, colors and sizes.

const PatternRequestSchema = z.object({
  kind: MakeKindSchema,
  look: z.unknown(),
  measurements: MeasurementsSchema.default({}),
  size: KnickknackSizeSchema.default(DEFAULT_SIZE),
  costumeName: z.string().trim().min(1).max(80).optional(),
  materials: z.array(z.object({ name: z.string().max(120) })).max(60).default([]),
});

const DEFAULT_NAME = { costume: "My Parable costume", knickknack: "My Parable knick-knack" } as const;

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body: unknown = await req.json().catch(() => null);
    const parsed = PatternRequestSchema.safeParse(body);
    const look = parsed.success ? parseLook(parsed.data.kind, parsed.data.look) : null;
    if (!parsed.success || !look) {
      return NextResponse.json<ApiResponse<never>>(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.success ? { look: ["Invalid look for this kind"] } : parsed.error.flatten() } },
        { status: 400 }
      );
    }
    const { kind, measurements, size, materials } = parsed.data;
    const costumeName = parsed.data.costumeName ?? DEFAULT_NAME[kind];
    const sizing = { measurements, size };
    const plan = buildPlanFor(kind, look, sizing, materials);
    const html = patternSheetHtml({
      kind,
      costumeName,
      components: plan.components,
      assemblySteps: assemblyFor(kind, plan, sizing),
      safetyNotes: defaultSafetyFor(kind),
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
