"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PRESETS, type CostumeLook } from "@/lib/costume/catalog";
import { shuffleLook } from "@/lib/costume/look";
import { FigurePreview } from "../FigurePreview";

const LINES = [
  "Matching parts to your materials",
  "Sizing every piece to you",
  "Working out the cuts",
  "Writing the build steps",
  "Checking it's safe to wear",
];

/** While the model drafts: the dressing room tries things on by itself. */
export function DraftingFigure() {
  const [look, setLook] = useState<CostumeLook>(() => PRESETS[0]!.look);
  const [line, setLine] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = window.setInterval(() => setLook(shuffleLook()), 900);
    const b = window.setInterval(() => setLine((n) => (n + 1) % LINES.length), 2600);
    return () => { window.clearInterval(a); window.clearInterval(b); };
  }, []);

  return (
    <div className="flex flex-col items-center text-center" role="status" aria-live="polite">
      <div className="relative w-[210px] sm:w-[250px]">
        <div className="pointer-events-none absolute inset-x-[-20%] bottom-0 top-[20%] rounded-[50%] bg-[radial-gradient(ellipse_at_50%_60%,rgba(249,115,22,0.16),transparent_65%)]" />
        <FigurePreview look={look} className="relative w-full" />
      </div>
      <p className="mt-6 font-display text-3xl text-paper">Drafting your costume…</p>
      <div className="mt-2 h-6 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={line}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="font-mono text-[11px] uppercase tracking-[0.24em] text-bone-faint"
          >
            {LINES[line]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
