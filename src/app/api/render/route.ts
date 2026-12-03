import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { RenderUnavailableError, renderLook } from "@/lib/ai/lookRender";
import { parseLook } from "@/lib/make/design";
import { MakeKindSchema } from "@/lib/make/kind";
import { clientKey, rateLimit } from "@/lib/rateLimit";
import { DesignIdSchema, SessionIdSchema } from "@/lib/schemas";
import type { ApiResponse } from "@/lib/types";

const RenderRequestSchema = z.object({
  /** Costume (default) or knick-knack; the look is validated against that kind's catalog. */
  kind: MakeKindSchema,
  look: z.unknown(),
  sessionId: SessionIdSchema,
  /** When set and owned by the caller, the image is saved on the design. */
  designId: DesignIdSchema.optional(),
});

/** Used when there is no saved design to take the name from. */
const DEFAULT_NAME = { costume: "a homemade Halloween costume", knickknack: "a homemade Halloween decoration" } as const;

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
    const look = parsed.success ? parseLook(parsed.data.kind, parsed.data.look) : null;
    if (!parsed.success || !look) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request", details: parsed.success ? { look: ["Invalid look for this kind"] } : parsed.error.flatten() } },
        { status: 400 }
      );
    }
    const { kind, sessionId, designId } = parsed.data;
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
    let costumeName: string = DEFAULT_NAME[kind];
    let ownedDesignId: string | null = null;
    if (designId) {
      const design = await db.costumeDesign.findUnique({
        where: { id: designId },
        select: { id: true, costumeName: true, userId: true, sessionId: true, kind: true },
      });
      const sameKind = (design?.kind ?? "costume") === kind;
      if (design && sameKind && ((userId && design.userId === userId) || design.sessionId === sessionId)) {
        costumeName = design.costumeName;
        ownedDesignId = design.id;
      }
    }

    const imageUrl = (await renderLook(look, costumeName, kind)).imageUrl;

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
