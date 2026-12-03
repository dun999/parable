"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { defaultLookFor, shuffleFor } from "@/lib/make/design";
import { KIND_LABEL, type MakeKind } from "@/lib/make/kind";
import { FigurePreview } from "@/components/features/FigurePreview";

const LINES: Record<MakeKind, string[]> = {
  costume: ["Matching parts to your materials", "Sizing every piece to you", "Working out the cuts", "Writing the build steps", "Checking it's safe to wear"],
  knickknack: ["Matching parts to your materials", "Sizing it for its spot", "Working out the cuts", "Writing the build steps", "Checking it's safe to light"],
};

/** While the model drafts: the dressing room tries things on by itself. */
export function DraftingFigure({ kind = "costume" }: { kind?: MakeKind }) {
  const [look, setLook] = useState(() => defaultLookFor(kind));
  const [line, setLine] = useState(0);
  const calm = useReducedMotion();

  useEffect(() => {
    if (calm || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = window.setInterval(() => setLook(shuffleFor(kind)), 900);
    const b = window.setInterval(() => setLine((n) => (n + 1) % LINES[kind].length), 2600);
    return () => { window.clearInterval(a); window.clearInterval(b); };
  }, [kind, calm]);

  return (
    <div className="flex flex-col items-center text-center" role="status" aria-live="polite">
      <div className={kind === "costume" ? "relative w-[210px] sm:w-[250px]" : "relative w-[260px] sm:w-[320px]"}>
        <FigurePreview kind={kind} look={look} className="relative w-full" />
      </div>
      <p className="mt-6 font-display text-h3-sm text-ink lg:text-h3">Drafting your {KIND_LABEL[kind].one}…</p>
      <div className="mt-2 h-6 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={line}
            initial={calm ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={calm ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0 }}
            transition={{ duration: calm ? 0 : 0.2 }}
            className="text-small text-ink-muted"
          >
            {LINES[kind][line]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
