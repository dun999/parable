"use client";

import { useCallback, useState } from "react";
import type { CostumeLook } from "@/lib/costume/catalog";
import { sameLook } from "@/lib/costume/look";

interface History {
  past: CostumeLook[];
  present: CostumeLook;
  future: CostumeLook[];
}

/** Undo/redo for costume edits. Consecutive identical looks are not recorded. */
export function useLookHistory(initial: CostumeLook) {
  const [h, setH] = useState<History>({ past: [], present: initial, future: [] });

  const set = useCallback((next: CostumeLook) => {
    setH((cur) => (sameLook(cur.present, next) ? cur : { past: [...cur.past, cur.present].slice(-80), present: next, future: [] }));
  }, []);

  const undo = useCallback(() => {
    setH((cur) => {
      const prev = cur.past[cur.past.length - 1];
      return prev ? { past: cur.past.slice(0, -1), present: prev, future: [cur.present, ...cur.future] } : cur;
    });
  }, []);

  const redo = useCallback(() => {
    setH((cur) => {
      const next = cur.future[0];
      return next ? { past: [...cur.past, cur.present], present: next, future: cur.future.slice(1) } : cur;
    });
  }, []);

  /** Replace everything (new design arrived); history starts over. */
  const replace = useCallback((look: CostumeLook) => setH({ past: [], present: look, future: [] }), []);

  return { look: h.present, set, undo, redo, replace, canUndo: h.past.length > 0, canRedo: h.future.length > 0 };
}
