import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { DesignIdSchema, SessionIdSchema } from "@/lib/schemas";
import type { ApiResponse } from "@/lib/types";

const ShareSchema = z.object({
  /** true shares the design in the public gallery, false takes it out again. */
  isPublic: z.boolean(),
  sessionId: SessionIdSchema,
});

interface ShareResult {
  id: string;
  isPublic: boolean;
}

/**
 * Share a design in the public gallery, or take it out again. Signed-in people only, so
 * every public design belongs to an account that can remove it. A design made before
 * signing in can be shared from the browser session that made it; sharing then attaches
 * it to the account.
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<ApiResponse<ShareResult>>> {
  try {
    const body: unknown = await req.json().catch(() => null);
    const parsed = ShareSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.error.flatten() } },
        { status: 400 }
      );
    }

    const session = await auth();
    const userId = session?.user?.id ?? null;
    if (!userId) {
      return NextResponse.json(
        { error: { code: "SIGN_IN_REQUIRED", message: "Sign in to share designs in the gallery." } },
        { status: 401 }
      );
    }

    const { isPublic, sessionId } = parsed.data;
    const id = DesignIdSchema.safeParse(params.id);
    const design = id.success
      ? await db.costumeDesign.findUnique({
          where: { id: id.data },
          select: { id: true, userId: true, sessionId: true, wasteDivertedKg: true },
        })
      : null;
    // A design that belongs to an account answers to that account only, even on a shared browser.
    const owns = !!design && (design.userId ? design.userId === userId : design.sessionId === sessionId);
    // Same answer for "missing" and "not yours", so ids can't be probed.
    if (!design || !owns) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Design not found" } }, { status: 404 });
    }

    const select = { id: true, isPublic: true } as const;
    let saved: ShareResult;
    if (isPublic && !design.userId) {
      // The design joins the account, and its waste joins the profile total.
      [saved] = await db.$transaction([
        db.costumeDesign.update({ where: { id: design.id }, data: { isPublic, userId }, select }),
        db.user.update({ where: { id: userId }, data: { totalWasteDivertedKg: { increment: design.wasteDivertedKg } } }),
      ]);
    } else {
      saved = await db.costumeDesign.update({ where: { id: design.id }, data: { isPublic }, select });
    }

    return NextResponse.json({ data: { id: saved.id, isPublic: saved.isPublic } });
  } catch (err) {
    console.error("Share design error:", err);
    return NextResponse.json(
      { error: { code: "SHARE_FAILED", message: "Couldn't update the gallery. Please try again." } },
      { status: 500 }
    );
  }
}
