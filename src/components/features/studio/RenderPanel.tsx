"use client";

import { Brush, RotateCw } from "lucide-react";
import type { AnyLook } from "@/lib/make/catalog";
import type { MakeKind } from "@/lib/make/kind";
import { Button } from "@/components/ui/Button";
import { FigurePreview } from "@/components/features/FigurePreview";
import { cn } from "@/lib/utils";

export type RenderStatus = "idle" | "painting" | "done" | "failed";

interface RenderPanelProps {
  kind?: MakeKind;
  look: AnyLook;
  status: RenderStatus;
  imageUrl: string | null;
  error: string | null;
  /** The look changed after the last painting. */
  stale: boolean;
  remaining: number | null;
  costumeName: string;
  onRender: () => void;
}

const COPY: Record<MakeKind, { title: string; body: string; alt: (n: string) => string }> = {
  costume: {
    title: "See it worn",
    body: "When the mix looks right, paint it on a person. The painting follows the parts and colours on your figure and takes about fifteen seconds.",
    alt: (n) => `Painting of a person wearing ${n}`,
  },
  knickknack: {
    title: "See it on the shelf",
    body: "When the mix looks right, paint it on a shelf at dusk. The painting follows the parts and colours on your piece and takes about fifteen seconds.",
    alt: (n) => `Painting of ${n} on a shelf`,
  },
};

export const paintLabel = (status: RenderStatus, hasImage: boolean) =>
  status === "painting" ? "Painting…" : hasImage ? "Paint it again" : status === "failed" ? "Try again" : "Paint it";

/** The render: the engraved figure until it's painted, then the painting. */
export function RenderPanel({ kind = "costume", look, status, imageUrl, error, stale, remaining, costumeName, onRender }: RenderPanelProps) {
  const painting = status === "painting";
  const copy = COPY[kind];
  return (
    <div id="painting" className="scroll-mt-24">
      <h3 className="font-display text-h3-sm text-ink lg:text-h3">{copy.title}</h3>
      <p className="mt-2 max-w-md text-small text-ink-body">{copy.body}</p>

      <div className="relative mt-6 aspect-square overflow-hidden rounded-lg border border-line bg-ground-raised">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- a data: or Blob URL from the render route
          <img src={imageUrl} alt={copy.alt(costumeName)} className={cn("h-full w-full object-cover transition duration-700", painting && "brightness-50")} />
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <FigurePreview kind={kind} look={look} className={cn("relative w-auto transition-opacity duration-700", kind === "costume" ? "h-[78%]" : "h-[86%]", painting ? "opacity-70" : "opacity-40")} />
          </div>
        )}
        {painting && (
          <div className="absolute inset-0 grid place-items-center" role="status" aria-live="polite">
            <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 animate-[sweep_1.8s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-ink/10 to-transparent" aria-hidden="true" />
            <p className="relative rounded-lg border border-line bg-ground px-4 py-2 text-small text-ink">Painting…</p>
          </div>
        )}
        {!painting && !imageUrl && <p className="absolute inset-x-0 bottom-5 text-center text-caption text-ink-muted">Not painted yet</p>}
        {imageUrl && stale && !painting && (
          <p className="absolute left-3 top-3 rounded-lg border border-line bg-ground px-3 py-1.5 text-caption text-ink">Painted before your last change</p>
        )}
      </div>

      {error && <p className="mt-4 text-small text-danger" role="alert">{error}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-4">
        {/* phones get the same button in the sticky bar at the bottom of the screen */}
        <Button onClick={onRender} disabled={painting} className="hidden lg:inline-flex">
          {imageUrl || status === "failed" ? <RotateCw className="h-4 w-4" aria-hidden="true" /> : <Brush className="h-4 w-4" aria-hidden="true" />}
          {paintLabel(status, !!imageUrl)}
        </Button>
        {remaining !== null && <span className="nums text-small text-ink-body">{remaining} painting{remaining === 1 ? "" : "s"} left this hour</span>}
      </div>
      <p className="mt-4 max-w-md text-caption text-ink-muted">The painting is a guide. Yours will look handmade.</p>
    </div>
  );
}
