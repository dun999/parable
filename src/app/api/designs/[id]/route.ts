import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { LookSchema } from "@/lib/costume/look";
import { SessionIdSchema } from "@/lib/schemas";
import type { ApiResponse } from "@/lib/types";

const SaveLookSchema = z.object({
  look: LookSchema,
  sessionId: SessionIdSchema,
});

interface SaveResult {
  id: string;
  updatedAt: string;
}

/** Save the customised look on a design. Only its owner (user or browser session) may. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<ApiResponse<SaveResult>>> {
  try {
    const body: unknown = await req.json().catch(() => null);
    const parsed = SaveLookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.error.flatten() } },
        { status: 400 }
      );
    }
    const { look, sessionId } = parsed.data;
    const session = await auth();
    const userId = session?.user?.id ?? null;

    const design = await db.costumeDesign.findUnique({
      where: { id: params.id },
      select: { id: true, userId: true, sessionId: true },
    });
    // Same answer for "missing" and "not yours", so ids can't be probed.
    const owns = !!design && ((userId !== null && design.userId === userId) || design.sessionId === sessionId);
    if (!design || !owns) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Design not found" } }, { status: 404 });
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
