"use client";

import { Brush, RotateCw } from "lucide-react";
import type { CostumeLook } from "@/lib/costume/catalog";
import { FigurePreview } from "../FigurePreview";
import { cn } from "@/lib/utils";

export type RenderStatus = "idle" | "painting" | "done" | "failed";

interface RenderPanelProps {
  look: CostumeLook;
  status: RenderStatus;
  imageUrl: string | null;
  error: string | null;
  /** The look changed after the last painting. */
  stale: boolean;
  remaining: number | null;
  costumeName: string;
  modelName?: string;
  onRender: () => void;
}

export function RenderPanel({ look, status, imageUrl, error, stale, remaining, costumeName, modelName = "The image model", onRender }: RenderPanelProps) {
  const painting = status === "painting";
  return (
    <div>
      <h3 className="font-display text-4xl text-paper md:text-5xl">
        See it <em className="text-ember">worn</em>
      </h3>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-bone-muted">
        When the mix looks right, {modelName} paints it on a person, following the parts and colours on your figure. It
        takes about fifteen seconds.
      </p>

      <div className="relative mt-8 aspect-square overflow-hidden rounded-[32px] bg-[#0e0d14]">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- a data: or Blob URL from the render route
          <img src={imageUrl} alt={`Painting of a person wearing ${costumeName}`} className={cn("h-full w-full object-cover transition duration-700", painting && "scale-[1.02] blur-sm brightness-50")} />
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(249,115,22,0.12),transparent_60%)]" />
            <FigurePreview look={look} className={cn("relative h-[78%] w-auto transition duration-700", painting ? "opacity-60" : "opacity-35")} />
          </div>
        )}
        {painting && (
          <div className="absolute inset-0 grid place-items-center" role="status" aria-live="polite">
            <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 animate-[sweep_1.8s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-paper/10 to-transparent" aria-hidden="true" />
            <p className="relative rounded-full bg-night/70 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.24em] text-paper backdrop-blur">Painting…</p>
          </div>
        )}
        {!painting && !imageUrl && (
          <p className="absolute inset-x-0 bottom-6 text-center font-mono text-[10px] uppercase tracking-[0.24em] text-bone-faint">Not painted yet</p>
        )}
        {imageUrl && stale && !painting && (
          <p className="absolute left-4 top-4 rounded-full bg-night/75 px-3 py-1.5 text-xs text-paper backdrop-blur">Painted before your last change</p>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-[#f0a58a]" role="alert">{error}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onRender}
          disabled={painting}
          className="group inline-flex items-center gap-2.5 rounded-full bg-ember px-6 py-3 text-sm font-semibold text-night shadow-[0_0_40px_-12px_rgba(249,115,22,0.9)] transition hover:bg-ember-light active:scale-[0.98] disabled:cursor-progress disabled:opacity-70"
        >
          {imageUrl || status === "failed" ? <RotateCw className="h-4 w-4" aria-hidden="true" /> : <Brush className="h-4 w-4" aria-hidden="true" />}
          {painting ? "Painting…" : imageUrl ? "Paint it again" : status === "failed" ? "Try again" : "Paint it"}
        </button>
        {remaining !== null && <span className="text-xs text-bone-faint">{remaining} painting{remaining === 1 ? "" : "s"} left this hour</span>}
      </div>
      <p className="mt-4 max-w-md text-xs leading-relaxed text-bone-faint">
        Paintings are a guide. Yours will look handmade, which is the point.
      </p>
    </div>
  );
}
