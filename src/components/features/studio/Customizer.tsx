"use client";

import { useEffect, useId, useState } from "react";
import { Dices, Pipette, Redo2, RotateCcw, Undo2 } from "lucide-react";
import { type CostumeLook, NONE, OPTIONAL_SLOTS, PART_BY_ID, SLOTS, SLOT_LABEL, type Slot, partsForSlot } from "@/lib/costume/catalog";
import { PAINT_POTS, PALETTES, sameLook, shuffleLook, withColor, withPalette, withPart } from "@/lib/costume/look";
import { FigurePreview, preloadParts } from "../FigurePreview";
import { cn } from "@/lib/utils";

/** Region of the 400×760 figure canvas to show in each slot's thumbnails. */
const CROP: Record<Slot, [number, number, number, number]> = {
  head: [100, 0, 200, 250],
  torso: [90, 200, 220, 270],
  arms: [60, 210, 280, 300],
  legs: [70, 380, 260, 320],
  back: [0, 140, 400, 560],
  prop: [200, 260, 200, 460],
};

function PartThumb({ id, slot, size = 76 }: { id: string; slot: Slot; size?: number }) {
  const [cx, cy, cw, ch] = CROP[slot];
  const k = size / Math.max(cw, ch);
  const left = -cx * k + (size - cw * k) / 2;
  const top = -cy * k + (size - ch * k) / 2;
  return (
    <span className="relative block overflow-hidden" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/art/part/${id}.svg`} alt="" loading="lazy" decoding="async" draggable={false} className="absolute max-w-none" style={{ width: 400 * k, height: 760 * k, left, top }} />
    </span>
  );
}

interface CustomizerProps {
  look: CostumeLook;
  onChange: (look: CostumeLook) => void;
  /** Colors identified in the user's scanned materials. */
  binColors?: string[];
  /** Reset target (the AI's original pick). */
  original?: CostumeLook | null;
  history?: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean };
  compact?: boolean;
  className?: string;
}

export function Customizer({ look, onChange, binColors = [], original, history, compact, className }: CustomizerProps) {
  const [slot, setSlot] = useState<Slot>("head");
  const [peek, setPeek] = useState<{ slot: Slot; id: string } | null>(null);
  const colorId = useId();

  useEffect(() => {
    // warm the cache so hovering a thumbnail previews instantly
    const t = window.setTimeout(() => preloadParts(partsForSlot(slot).map((p) => p.id)), 120);
    return () => window.clearTimeout(t);
  }, [slot]);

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

  const current = look.parts[slot];
  const def = PART_BY_ID[current];
  const options = partsForSlot(slot);
  const colors = look.colors[slot];

  const cycle = (s: Slot, dir: 1 | -1) => {
    const ids = partsForSlot(s).map((p) => p.id);
    if (OPTIONAL_SLOTS.includes(s)) ids.push(NONE);
    const i = ids.indexOf(look.parts[s]);
    onChange(withPart(look, s, ids[(i + dir + ids.length) % ids.length] ?? NONE));
    setSlot(s);
  };

  const figure = (
    <div className="relative mx-auto w-full">
      <div className="pointer-events-none absolute inset-x-[8%] bottom-[2%] top-[18%] rounded-[50%] bg-[radial-gradient(ellipse_at_50%_60%,rgba(255,170,90,0.14),transparent_65%)]" />
      <FigurePreview
        look={look}
        peek={peek}
        selected={slot}
        onSelectSlot={setSlot}
        className="relative mx-auto w-full max-w-[250px] sm:max-w-[300px] md:max-w-[360px]"
        label={`Costume preview: ${SLOTS.map((s) => PART_BY_ID[look.parts[s]]?.name).filter(Boolean).join(", ")}`}
      />
      <p className="mt-1 text-center font-mono text-[10px] uppercase tracking-[0.24em] text-bone-faint">Tap a part on the figure to edit it</p>
    </div>
  );

  const swatchRow = (role: "main" | "trim") => {
    const value = colors[role];
    const choices = [...binColors.filter((c) => !PAINT_POTS.includes(c)), ...PAINT_POTS];
    return (
      <div>
        <p className="mb-2.5 flex items-baseline gap-2 text-xs text-bone-muted">
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-bone-faint">{role === "main" ? "Main" : "Trim"}</span>
          {def?.roles[role]}
        </p>
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={`${SLOT_LABEL[slot]} ${role} colour`}>
          {choices.map((c, i) => (
            <button
              key={c + i}
              type="button"
              role="radio"
              aria-checked={value.toLowerCase() === c.toLowerCase()}
              aria-label={`${i < binColors.length ? "From your bin, " : ""}${c}`}
              onClick={() => onChange(withColor(look, slot, role, c))}
              className={cn(
                "relative h-7 w-7 rounded-full transition-transform hover:scale-110",
                value.toLowerCase() === c.toLowerCase() && "ring-2 ring-paper ring-offset-2 ring-offset-night",
              )}
              style={{ backgroundColor: c, boxShadow: "inset 0 -3px 6px rgba(0,0,0,.35), inset 0 2px 2px rgba(255,255,255,.18)" }}
            >
              {i < binColors.filter((b) => !PAINT_POTS.includes(b)).length && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-moss-light ring-2 ring-night" aria-hidden="true" />}
            </button>
          ))}
          <label className="relative grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-paper/[0.06] text-bone-muted transition hover:bg-paper/[0.12] hover:text-paper" title="Any colour">
            <Pipette className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">Pick any {role} colour</span>
            <input id={`${colorId}-${role}`} type="color" value={value} onChange={(e) => onChange(withColor(look, slot, role, e.target.value))} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
        </div>
      </div>
    );
  };

  if (compact) {
    return (
      <div className={cn("grid items-center gap-10 md:grid-cols-[1fr_1.1fr]", className)}>
        <div className="mx-auto w-full max-w-[340px]">{figure}</div>
        <div>
          <ul className="space-y-1">
            {SLOTS.map((s) => {
              const p = PART_BY_ID[look.parts[s]];
              const on = s === slot;
              return (
                <li key={s} className={cn("flex items-center gap-3 rounded-2xl px-3 py-2 transition-colors", on ? "bg-paper/[0.06]" : "hover:bg-paper/[0.03]")}>
                  <button type="button" onClick={() => setSlot(s)} className="flex min-w-0 flex-1 items-baseline gap-3 text-left" aria-pressed={on}>
                    <span className="w-12 shrink-0 font-mono text-[10px] uppercase tracking-[0.22em] text-bone-faint">{SLOT_LABEL[s]}</span>
                    <span className={cn("truncate font-display text-xl", on ? "text-paper" : "text-bone-soft")}>{p?.name ?? "Nothing"}</span>
                  </button>
                  <button type="button" onClick={() => cycle(s, -1)} className="grid h-8 w-8 place-items-center rounded-full text-bone-muted hover:bg-paper/10 hover:text-paper" aria-label={`Previous ${SLOT_LABEL[s].toLowerCase()}`}>‹</button>
                  <button type="button" onClick={() => cycle(s, 1)} className="grid h-8 w-8 place-items-center rounded-full text-bone-muted hover:bg-paper/10 hover:text-paper" aria-label={`Next ${SLOT_LABEL[s].toLowerCase()}`}>›</button>
                </li>
              );
            })}
          </ul>
          {def && <div className="mt-6 space-y-5 px-3">{swatchRow("main")}</div>}
          <div className="mt-7 flex flex-wrap gap-2 px-3">
            <button type="button" onClick={() => onChange(shuffleLook())} className="inline-flex items-center gap-2 rounded-full bg-paper/[0.07] px-4 py-2 text-sm text-paper transition hover:bg-paper/[0.12]">
              <Dices className="h-4 w-4" aria-hidden="true" /> Shuffle everything
            </button>
            {original && !sameLook(look, original) && (
              <button type="button" onClick={() => onChange(original)} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-bone-muted transition hover:text-paper">
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Back to the original
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("grid gap-10 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]", className)}>
      <div className="xl:sticky xl:top-24 xl:self-start">{figure}</div>
      <div className="min-w-0">
        {/* slot tabs */}
        <div role="tablist" aria-label="Costume parts" className="-mx-1 grid grid-cols-6 gap-1 sm:flex sm:flex-wrap">
          {SLOTS.map((s) => (
            <button
              key={s}
              role="tab"
              type="button"
              aria-selected={s === slot}
              onClick={() => setSlot(s)}
              className={cn("relative rounded-full px-1 py-2 text-sm transition-colors sm:px-4", s === slot ? "bg-paper text-night" : "text-bone-muted hover:bg-paper/[0.06] hover:text-paper")}
            >
              {SLOT_LABEL[s]}
            </button>
          ))}
        </div>

        <div role="tabpanel" aria-label={SLOT_LABEL[slot]} className="mt-7">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-display text-3xl text-paper">{def?.name ?? "Nothing here"}</h3>
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-bone-faint">{options.length} options</span>
          </div>
          <p className="mt-1.5 min-h-[1.5rem] text-sm text-bone-muted">{def?.blurb ?? "Leave this slot empty for a cleaner silhouette."}</p>

          {/* part picker */}
          <div className="mt-5 flex flex-wrap gap-2" onPointerLeave={() => setPeek(null)}>
            {options.map((p) => {
              const on = p.id === current;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${p.name}: ${p.blurb}`}
                  onPointerEnter={() => setPeek(on ? null : { slot, id: p.id })}
                  onFocus={() => setPeek(on ? null : { slot, id: p.id })}
                  onBlur={() => setPeek(null)}
                  onClick={() => { setPeek(null); onChange(withPart(look, slot, p.id)); }}
                  className={cn(
                    "group relative flex w-[104px] flex-col items-center rounded-2xl p-2 pb-2.5 transition-colors",
                    on ? "bg-paper/[0.1]" : "hover:bg-paper/[0.05]",
                  )}
                >
                  <PartThumb id={p.id} slot={slot} size={84} />
                  <span className={cn("mt-1 line-clamp-2 text-center text-[11px] leading-tight", on ? "text-paper" : "text-bone-muted group-hover:text-bone-soft")}>{p.name}</span>
                  {on && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-ember" aria-hidden="true" />}
                </button>
              );
            })}
            {OPTIONAL_SLOTS.includes(slot) && (
              <button
                type="button"
                aria-pressed={current === NONE}
                onPointerEnter={() => setPeek(null)}
                onClick={() => onChange(withPart(look, slot, NONE))}
                className={cn("flex w-[104px] flex-col items-center justify-center rounded-2xl p-2 text-[11px] transition-colors", current === NONE ? "bg-paper/[0.1] text-paper" : "text-bone-muted hover:bg-paper/[0.05]")}
              >
                <span className="grid h-[84px] w-[84px] place-items-center font-display text-3xl italic text-bone-faint">—</span>
                Nothing
              </button>
            )}
          </div>

          {/* colours */}
          {def && (
            <div className="mt-9 space-y-6">
              {swatchRow("main")}
              {swatchRow("trim")}
              {binColors.length > 0 && (
                <p className="flex items-center gap-2 text-[11px] text-bone-faint">
                  <span className="h-2 w-2 rounded-full bg-moss-light" aria-hidden="true" /> Colours found in your bin come first
                </p>
              )}
            </div>
          )}

          {/* whole-costume palettes */}
          <div className="mt-9">
            <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-bone-faint">Repaint everything</p>
            <div className="flex flex-wrap gap-2">
              {PALETTES.map((p) => (
                <button key={p.id} type="button" onClick={() => onChange(withPalette(look, p))} className="group inline-flex items-center gap-2.5 rounded-full bg-paper/[0.05] py-1.5 pl-1.5 pr-3.5 text-xs text-bone-soft transition hover:bg-paper/[0.1] hover:text-paper">
                  <span className="flex -space-x-1.5" aria-hidden="true">
                    {[p.main[0], p.trim[0], p.main[1]].map((c, i) => <span key={i} className="h-5 w-5 rounded-full ring-2 ring-night" style={{ backgroundColor: c }} />)}
                  </span>
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* actions */}
          <div className="mt-9 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => onChange(shuffleLook())} className="inline-flex items-center gap-2 rounded-full bg-paper/[0.07] px-4 py-2 text-sm text-paper transition hover:bg-paper/[0.12]">
              <Dices className="h-4 w-4" aria-hidden="true" /> Shuffle
            </button>
            {history && (
              <>
                <button type="button" onClick={history.undo} disabled={!history.canUndo} className="grid h-9 w-9 place-items-center rounded-full text-bone-muted transition hover:bg-paper/[0.08] hover:text-paper disabled:opacity-30" aria-label="Undo">
                  <Undo2 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={history.redo} disabled={!history.canRedo} className="grid h-9 w-9 place-items-center rounded-full text-bone-muted transition hover:bg-paper/[0.08] hover:text-paper disabled:opacity-30" aria-label="Redo">
                  <Redo2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
            {original && !sameLook(look, original) && (
              <button type="button" onClick={() => onChange(original)} className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-bone-muted transition hover:text-paper">
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset to the original
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
