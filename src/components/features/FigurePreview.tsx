"use client";

import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { type AnyLook, NONE, anyPart, catalogFor } from "@/lib/make/catalog";
import type { MakeKind } from "@/lib/make/kind";
import { cn } from "@/lib/utils";
import { artUrl } from "@/lib/art/url";

const cache = new Map<string, Promise<string>>();

/** Part SVGs are static, generated at build time; fetch each once per session. */
function loadPart(id: string): Promise<string> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(artUrl(`/art/part/${encodeURIComponent(id)}.svg`))
      .then((r) => (r.ok ? r.text() : ""))
      .then((t) => (t.startsWith("<svg") ? t.replace(/<title>[\s\S]*?<\/title>/, "") : ""))
      .catch(() => "");
    cache.set(id, p);
  }
  return p;
}

export function preloadParts(ids: string[]): void {
  ids.forEach((id) => { if (id !== NONE) void loadPart(id); });
}

function usePartMarkup(ids: string[]): Record<string, string> {
  const [map, setMap] = useState<Record<string, string>>({});
  const key = ids.join("|");
  useEffect(() => {
    let alive = true;
    ids.filter((id) => id !== NONE && !(id in map)).forEach((id) => {
      void loadPart(id).then((svg) => { if (alive) setMap((m) => (id in m ? m : { ...m, [id]: svg })); });
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the id list
  }, [key]);
  return map;
}

interface FigurePreviewProps {
  /** Costume (400×760 figure canvas, the default) or knick-knack (400×400 shelf canvas). */
  kind?: MakeKind;
  look: AnyLook;
  /** Temporarily show this part in a slot (hover preview). */
  peek?: { slot: string; id: string } | null;
  selected?: string | null;
  onSelectSlot?: (slot: string) => void;
  className?: string;
  /** Show the jar-lid base. */
  base?: boolean;
  label?: string;
}

/** A costume or knick-knack built from inline, recolorable part layers. */
export function FigurePreview({ kind = "costume", look, peek, selected, onSelectSlot, className, base = true, label }: FigurePreviewProps) {
  const cat = catalogFor(kind);
  const reduced = useReducedMotion();
  const parts = useMemo(() => {
    const p = { ...look.parts };
    if (peek) p[peek.slot] = peek.id;
    return p;
  }, [look.parts, peek]);
  const ids = cat.drawOrder.map((s) => parts[s]).filter((id): id is string => !!id && id !== NONE);
  const markup = usePartMarkup(ids);
  const [hover, setHover] = useState<string | null>(null);

  const style = useMemo(() => {
    const st: Record<string, string> = {};
    for (const s of cat.drawOrder) {
      // An empty slot sets nothing, so a knick-knack's windows stay dark without a light.
      if (!parts[s] || parts[s] === NONE) continue;
      const c = peek?.slot === s ? anyPart(peek.id)?.defaults ?? look.colors[s] : look.colors[s];
      if (!c) continue;
      st[`--${s}-main`] = c.main;
      st[`--${s}-trim`] = c.trim;
    }
    return st as CSSProperties;
  }, [cat.drawOrder, parts, look.colors, peek]);

  const interactive = !!onSelectSlot;
  const slotFromEvent = (e: React.SyntheticEvent): string | null => {
    const el = (e.target as Element).closest?.("[data-slot]");
    return el?.getAttribute("data-slot") ?? null;
  };

  return (
    <div
      className={cn("figure-colors relative select-none", className)}
      style={{ ...style, aspectRatio: `${cat.canvas.w} / ${cat.canvas.h}` }}
      role={label ? "img" : undefined}
      aria-label={label}
      onPointerOver={interactive ? (e) => setHover(slotFromEvent(e)) : undefined}
      onPointerLeave={interactive ? () => setHover(null) : undefined}
      onClick={interactive ? (e) => { const s = slotFromEvent(e); if (s) onSelectSlot?.(s); } : undefined}
    >
      {base && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cat.baseArt} alt="" className="pointer-events-none absolute inset-0 h-full w-full" draggable={false} />
      )}
      {cat.drawOrder.map((slot) => {
        const id = parts[slot];
        if (!id || id === NONE) return null;
        const svg = markup[id];
        const lit = interactive && (hover === slot || selected === slot);
        return (
          <AnimatePresence key={slot} initial={false} mode="popLayout">
            <motion.div
              key={id}
              initial={reduced ? false : { opacity: 0, y: -10, scale: 0.985 }}
              animate={{ opacity: svg ? 1 : 0, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 6, transition: { duration: 0.18 } }}
              transition={reduced ? { duration: 0 } : { duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className={cn("fig-layer absolute inset-0", interactive && "cursor-pointer", lit && "fig-layer-lit")}
              aria-hidden="true"
              dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
            />
          </AnimatePresence>
        );
      })}
      {interactive && hover && (
        <span className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-ground-raised px-3 py-1.5 text-caption text-ink shadow-lg shadow-black/40">
          {cat.slotLabel[hover]}: {anyPart(parts[hover] ?? NONE)?.name}
        </span>
      )}
    </div>
  );
}
