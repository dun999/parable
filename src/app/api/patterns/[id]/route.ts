import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { patternFileName, patternSheetHtml } from "@/lib/patternSheet";
import type { CostumeDesignResponse } from "@/lib/types";

// Printable HTML cutting sheet for a saved design (the AI's original components).
// Remixed looks use POST /api/patterns instead.

function parseList<T>(json: string): T[] {
  try {
    const v = JSON.parse(json) as unknown;
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const design = await db.costumeDesign.findUnique({
      where: { id: params.id },
      select: {
        kind: true,
        costumeName: true,
        componentsJson: true,
        assemblyStepsJson: true,
        safetyNotesJson: true,
        wasteDivertedKg: true,
      },
    });

    if (!design) {
      return new NextResponse("Design not found", { status: 404 });
    }

    const html = patternSheetHtml({
      kind: design.kind === "knickknack" ? "knickknack" : "costume",
      costumeName: design.costumeName,
      components: parseList<CostumeDesignResponse["components"][number]>(design.componentsJson),
      assemblySteps: parseList<CostumeDesignResponse["assemblySteps"][number]>(design.assemblyStepsJson),
      safetyNotes: parseList<string>(design.safetyNotesJson).filter((n) => typeof n === "string"),
      wasteDivertedKg: design.wasteDivertedKg,
    });

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="${patternFileName(design.costumeName)}"`,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("Pattern generation error:", err);
    return new NextResponse("Failed to generate pattern", { status: 500 });
  }
}
