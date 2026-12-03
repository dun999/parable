import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { LookSchema } from "@/lib/costume/look";
import { RenderUnavailableError, renderLook } from "@/lib/ai/lookRender";
import { clientKey, rateLimit } from "@/lib/rateLimit";
import { SessionIdSchema } from "@/lib/schemas";
import type { ApiResponse } from "@/lib/types";

const RenderRequestSchema = z.object({
  look: LookSchema,
  sessionId: SessionIdSchema,
  /** When set and owned by the caller, the image is saved on the design. */
  designId: z.string().min(1).max(100).optional(),
});

/** Renders per window: anonymous sessions get a few, signed-in users more. */
const LIMITS = { anon: 3, user: 12, windowMs: 60 * 60_000 };

interface RenderResult {
  imageUrl: string;
  remaining: number;
}

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse<RenderResult>>> {
  try {
    const body: unknown = await req.json().catch(() => null);
    const parsed = RenderRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.error.flatten() } },
        { status: 400 }
      );
    }
    const { look, sessionId, designId } = parsed.data;
    const session = await auth();
    const userId = session?.user?.id ?? null;

    // Count against both the person (user or session) and the address, so clearing
    // sessionStorage does not reset the allowance.
    const limit = userId ? LIMITS.user : LIMITS.anon;
    const who = rateLimit(`render:${userId ?? sessionId}`, limit, LIMITS.windowMs);
    const where = who.ok ? rateLimit(`render-ip:${clientKey(req.headers)}`, LIMITS.user, LIMITS.windowMs) : who;
    if (!who.ok || !where.ok) {
      const retry = Math.max(who.retryAfterSec, where.retryAfterSec);
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: userId
              ? "That's a lot of paintings. Try again in a little while."
              : "You've used the free renders for now. Sign in for more, or try again later.",
          },
        },
        { status: 429, headers: { "Retry-After": String(retry) } }
      );
    }

    // The design's name comes from our own database, never from the request body.
    let costumeName = "a homemade Halloween costume";
    let ownedDesignId: string | null = null;
    if (designId) {
      const design = await db.costumeDesign.findUnique({
        where: { id: designId },
        select: { id: true, costumeName: true, userId: true, sessionId: true },
      });
      if (design && ((userId && design.userId === userId) || design.sessionId === sessionId)) {
        costumeName = design.costumeName;
        ownedDesignId = design.id;
      }
    }

    const imageUrl = (await renderLook(look, costumeName)).imageUrl;

    if (ownedDesignId) {
      await db.costumeDesign.update({
        where: { id: ownedDesignId },
        data: { renderImageUrl: imageUrl, customizationJson: JSON.stringify(look) },
      });
    }

    return NextResponse.json({ data: { imageUrl, remaining: who.remaining } });
  } catch (err) {
    if (err instanceof RenderUnavailableError) {
      return NextResponse.json(
        { error: { code: "RENDER_UNAVAILABLE", message: "Painting isn't switched on here yet. Your live preview is still yours to keep." } },
        { status: 503 }
      );
    }
    console.error("Render error:", err);
    return NextResponse.json(
      { error: { code: "RENDER_FAILED", message: "The painting didn't come out. Please try again." } },
      { status: 502 }
    );
  }
}
