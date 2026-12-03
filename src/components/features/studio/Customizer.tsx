"use client";

import { type CSSProperties, useEffect, useId, useState } from "react";
import { Check, Dices, Pipette, Redo2, RotateCcw, Undo2 } from "lucide-react";
import { type AnyLook, NONE, anyPart, catalogFor } from "@/lib/make/catalog";
import { GLOW_POTS, PAINT_POTS, PALETTES, colorWord, nearColor } from "@/lib/make/colors";
import { shuffleFor } from "@/lib/make/design";
import type { MakeKind } from "@/lib/make/kind";
import { defaultColorsFor, sameLook, withColor, withPaletteIn, withPart } from "@/lib/make/look";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { Swatch } from "@/components/ui/Swatch";
import { FigurePreview, preloadParts } from "@/components/features/FigurePreview";
import { cn } from "@/lib/utils";
import { artUrl } from "@/lib/art/url";

/** Region of each kind's canvas to show in a slot's thumbnails: x, y, w, h. */
const CROP: Record<string, [number, number, number, number]> = {
  // costume figure canvas, 400×760
  head: [100, 0, 200, 250],
  torso: [90, 200, 220, 270],
  arms: [60, 210, 280, 300],
  legs: [70, 380, 260, 320],
  back: [0, 140, 400, 560],
  prop: [200, 260, 200, 460],
  // knick-knack shelf canvas, 400×400
  body: [78, 118, 244, 250],
  top: [58, 16, 284, 196],
  decor: [10, 10, 380, 380],
  light: [40, 120, 320, 270],
};

/** A slot's crop of a part, sized in percentages so the thumbnail can be any width. */
function PartThumb({ id, slot, canvas }: { id: string; slot: string; canvas: { w: number; h: number } }) {
  const [cx, cy, cw, ch] = CROP[slot] ?? [0, 0, canvas.w, canvas.h];
  const m = Math.max(cw, ch);
  const pct = (v: number) => `${(v / m) * 100}%`;
  return (
    <span className="relative block aspect-square w-full overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={artUrl(`/art/part/${id}.svg`)}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute max-w-none"
        style={{ width: pct(canvas.w), height: pct(canvas.h), left: pct((m - cw) / 2 - cx), top: pct((m - ch) / 2 - cy) }}
      />
    </span>
  );
}

/**
 * Columns for a wrapped swatch row so the rows come out even (9 + 8, not 15 + 2), for each
 * row width the .swatch-grid container queries allow: at most 7, 8, 10 or 15 per row.
 */
function evenColumns(n: number): CSSProperties {
  const cols = (max: number) => Math.ceil(n / Math.ceil(n / max));
  return { "--c7": cols(7), "--c8": cols(8), "--c10": cols(10), "--c15": cols(15) } as CSSProperties;
}

interface CustomizerProps {
  kind?: MakeKind;
  look: AnyLook;
  onChange: (look: AnyLook) => void;
  /** Colors identified in the user's scanned materials. */
  binColors?: string[];
  /** Reset target (the AI's original pick or the preset). */
  original?: AnyLook | null;
  history?: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean };
  /** "demo" is the landing page's smaller version: same controls, fewer of them. */
  variant?: "studio" | "demo";
  className?: string;
}

export function Customizer({ kind = "costume", look, onChange, binColors = [], original, history, variant = "studio", className }: CustomizerProps) {
  const cat = catalogFor(kind);
  const demo = variant === "demo";
  const [slot, setSlot] = useState<string>(cat.slots[0]!);
  const [peek, setPeek] = useState<{ slot: string; id: string } | null>(null);
  const colorId = useId();

  // switching between costume and knick-knack starts on the first slot of the new kind
  useEffect(() => {
    setSlot(cat.slots[0]!);
    setPeek(null);
  }, [cat]);

  useEffect(() => {
    // warm the cache so hovering a thumbnail previews instantly
    const t = window.setTimeout(() => preloadParts(cat.partsForSlot(slot).map((p) => p.id)), 120);
    return () => window.clearTimeout(t);
  }, [cat, slot]);

  useEffect(() => {
    if (!history) return;
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod || (e.target as HTMLElement)?.closest("input,textarea")) return;
      if (e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); history.undo(); }
      if ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y") { e.preventDefault(); history.redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [history]);

  const active = cat.slots.includes(slot) ? slot : cat.slots[0]!;
  const current = look.parts[active] ?? NONE;
  const def = anyPart(current);
  const options = cat.partsForSlot(active);
  const colors = look.colors[active] ?? defaultColorsFor(current);
  const optional = cat.optionalSlots.includes(active);
  const bin = binColors.map((c) => c.toLowerCase());
  const changed = !!original && !sameLook(look, original);

  const figure = (
    <div className="relative mx-auto w-full">
      <div className="pointer-events-none absolute inset-x-[8%] bottom-[2%] top-[18%] rounded-[50%] bg-[radial-gradient(ellipse_at_50%_60%,rgba(255,170,90,0.10),transparent_65%)]" />
      <FigurePreview
        kind={kind}
        look={look}
        peek={peek}
        selected={active}
        onSelectSlot={setSlot}
        className={cn("relative mx-auto w-full", kind === "costume" ? "max-w-[250px] sm:max-w-[300px] md:max-w-[340px]" : "max-w-[340px] sm:max-w-[420px]")}
        label={`${kind === "costume" ? "Costume" : "Knick-knack"} preview: ${cat.slots.map((s) => anyPart(look.parts[s] ?? NONE)?.name).filter(Boolean).join(", ")}`}
      />
      <p className="mt-2 text-center text-caption text-ink-muted">Tap a part to edit it</p>
    </div>
  );

  const swatchRow = (role: "main" | "trim") => {
    const value = colors[role].toLowerCase();
    // a light's main colour is its glow: offer glow colours, not paint
    const glow = kind === "knickknack" && active === "light" && role === "main";
    const pots = glow ? GLOW_POTS : PAINT_POTS;
    // the bin's own colours come first and carry the bin marker, then the paint pots
    const fromBin = glow ? [] : bin;
    const choices = [...fromBin, ...pots.filter((c) => !fromBin.some((b) => nearColor(b, c)))];
    const custom = !choices.includes(value);
    return (
      <div className="swatch-row">
        <p className="mb-1.5 flex items-baseline gap-2 text-small text-ink-body">
          <span className="font-medium text-ink">{role === "main" ? "Main" : "Trim"}</span>
          {def?.roles[role]}
        </p>
        <div
          className="swatch-grid"
          style={evenColumns(choices.length + 1)}
          role="radiogroup"
          aria-label={`${cat.slotLabel[active]} ${role} colour`}
        >
          {choices.map((c, i) => (
            <Swatch
              key={c}
              color={c}
              selected={value === c}
              fromBin={i < fromBin.length}
              label={`${i < fromBin.length ? "From your bin: " : ""}${colorWord(c)}`}
              onClick={() => onChange(withColor(look, active, role, c))}
            />
          ))}
          {/* any colour: shows the picked colour, ringed, once it isn't one of the pots */}
          <label className="group relative grid h-10 w-10 cursor-pointer place-items-center rounded-full text-ink-body hover:text-ink" title="Any colour">
            <span
              className={cn(
                "grid h-7 w-7 place-items-center rounded-full border transition-colors duration-150",
                custom ? "border-ink/25 ring-2 ring-ink ring-offset-2 ring-offset-ground" : "border-line-strong group-hover:bg-ink/[0.07]",
              )}
              style={custom ? { backgroundColor: value } : undefined}
              aria-hidden="true"
            >
              {!custom && <Pipette className="h-3.5 w-3.5" />}
            </span>
            <span className="sr-only">{custom ? `Custom ${role} colour, ${colorWord(value)}. Pick another` : `Pick any ${role} colour`}</span>
            <input id={`${colorId}-${role}`} type="color" value={value} onChange={(e) => onChange(withColor(look, active, role, e.target.value))} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
        </div>
      </div>
    );
  };

  const tabs = (
    <div role="tablist" aria-label={`${kind === "costume" ? "Costume" : "Knick-knack"} parts`} className="grid grid-flow-col auto-cols-fr gap-1 lg:flex lg:flex-wrap">
      {cat.slots.map((s) => (
        <button
          key={s}
          role="tab"
          type="button"
          aria-selected={s === active}
          onClick={() => setSlot(s)}
          className={cn("h-10 min-w-0 rounded-lg px-2 text-small transition-colors lg:px-4", s === active ? "bg-ink text-ground" : "text-ink-body hover:bg-ink/[0.07] hover:text-ink")}
        >
          {cat.slotLabel[s]}
        </button>
      ))}
    </div>
  );

  const picker = (
    <div className={cn("mt-4 grid grid-cols-4 gap-2", demo ? "sm:max-w-[25rem]" : "sm:max-w-[28rem]")} onPointerLeave={() => setPeek(null)}>
      {options.map((p) => {
        const on = p.id === current;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={on}
            aria-label={`${p.name}: ${p.blurb}`}
            onPointerEnter={() => setPeek(on ? null : { slot: active, id: p.id })}
            onFocus={() => setPeek(on ? null : { slot: active, id: p.id })}
            onBlur={() => setPeek(null)}
            onClick={() => { setPeek(null); onChange(withPart(look, active, p.id)); }}
            className={cn(
              "group relative flex min-w-0 flex-col items-center rounded-lg border p-1 pb-2 transition-colors sm:p-1.5 sm:pb-2",
              on ? "border-ink bg-ink/[0.08]" : "border-line hover:border-ink/40 hover:bg-ink/[0.04]",
            )}
          >
            <PartThumb id={p.id} slot={active} canvas={cat.canvas} />
            <span className={cn("mt-1 line-clamp-3 text-center text-caption leading-tight lg:line-clamp-2", on ? "text-ink" : "text-ink-body")}>{p.name}</span>
            {on && (
              <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-ground" aria-hidden="true">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
      {optional && (
        <button
          type="button"
          aria-pressed={current === NONE}
          onPointerEnter={() => setPeek(null)}
          onClick={() => onChange(withPart(look, active, NONE))}
          className={cn(
            "relative flex min-w-0 flex-col items-center rounded-lg border p-1 pb-2 text-caption leading-tight transition-colors sm:p-1.5 sm:pb-2",
            current === NONE ? "border-ink bg-ink/[0.08] text-ink" : "border-line text-ink-body hover:border-ink/40",
          )}
        >
          <span className="grid aspect-square w-full place-items-center text-h3-sm text-ink-muted" aria-hidden="true">–</span>
          <span className="mt-1">Nothing</span>
          {current === NONE && (
            <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-ground" aria-hidden="true">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
          )}
        </button>
      )}
    </div>
  );

  const actions = (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
      <div className="flex items-center gap-1" role="group" aria-label="Change the whole look">
        <Button variant="outline" size="sm" onClick={() => onChange(shuffleFor(kind))}>
          <Dices className="h-4 w-4" aria-hidden="true" /> Shuffle
        </Button>
        {history && (
          <>
            <Button variant="icon" onClick={history.undo} disabled={!history.canUndo} aria-label="Undo">
              <Undo2 className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button variant="icon" onClick={history.redo} disabled={!history.canRedo} aria-label="Redo">
              <Redo2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
      {changed && (
        <Button variant="secondary" size="sm" onClick={() => onChange(original!)}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> {demo ? "Back to the original" : "Reset to the original"}
        </Button>
      )}
    </div>
  );

  return (
    <div className={cn("grid gap-10 md:grid-cols-12 md:gap-6", className)}>
      <div className={cn("md:col-span-5", !demo && "md:sticky md:top-24 md:self-start")}>{figure}</div>
      <div className="min-w-0 md:col-span-7 lg:pl-6">
        {tabs}
        <div role="tabpanel" aria-label={cat.slotLabel[active]} className="mt-6">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-display text-h3-sm text-ink lg:text-h3">{def?.name ?? "Nothing here"}</h3>
            <span className="nums shrink-0 text-caption text-ink-muted">{options.length} options</span>
          </div>
          <p className="mt-1 min-h-[1.5rem] text-small text-ink-body">{def?.blurb ?? "Leave this slot empty for a cleaner silhouette."}</p>
          {picker}

          {def && (
            <div className="mt-8 space-y-5">
              {swatchRow("main")}
              {!demo && swatchRow("trim")}
              {!demo && bin.length > 0 && <p className="text-caption text-ink-muted">A green bar under a swatch means the colour came from your bin.</p>}
            </div>
          )}

          {!demo && (
            <div className="mt-8">
              <Label as="p" className="mb-2">Repaint everything</Label>
              <div className="flex flex-wrap gap-2">
                {PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onChange(withPaletteIn(cat, look, p))}
                    className="inline-flex h-10 items-center gap-2.5 rounded-lg border border-line pl-2 pr-3.5 text-small text-ink-body transition-colors hover:border-ink/40 hover:text-ink"
                  >
                    <span className="flex -space-x-1.5" aria-hidden="true">
                      {[p.main[0], p.trim[0], p.main[1]].map((c, i) => <span key={i} className="h-5 w-5 rounded-full border border-ground" style={{ backgroundColor: c }} />)}
                    </span>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8">{actions}</div>
        </div>
      </div>
    </div>
  );
}
