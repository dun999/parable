"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The tear, top to bottom, in percent of the box: a slow wander with fine, uneven teeth like
 * torn paper fibres. Seeded, so the server and every browser draw the same edge.
 */
const TEAR: [number, number][] = (() => {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const n = 64;
  return Array.from({ length: n + 1 }, (_, i) => {
    const y = (i / n) * 100;
    const x = 50 + Math.sin(y * 0.045 + 0.6) * 4 + Math.sin(y * 0.19) * 1.1 + (rand() - 0.5) * 1.3;
    return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
  });
})();

const pts = (list: [number, number][]) => list.map(([x, y]) => `${x}% ${y}%`).join(", ");
const LEFT = `polygon(0% 0%, ${pts(TEAR)}, 0% 100%)`;
const RIGHT = `polygon(${pts(TEAR)}, 100% 100%, 100% 0%)`;
const EDGE = TEAR.map(([x, y]) => `${x},${y}`).join(" ");

type Phase = "open" | "covered" | "ripping";

/**
 * Covers its children with a sheet of engraved paper that rips in two and falls away when
 * they scroll into view. The sheet is only added after hydration, and only when the content
 * starts below the fold and the reader allows motion, so the content is never left hidden.
 */
export function TornReveal({ children, label, className }: { children: ReactNode; label?: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("open");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return; // already in view: no show
    setPhase("covered");
    let timer: number | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        setPhase("ripping");
        timer = window.setTimeout(() => setPhase("open"), 1400);
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={ref} className={cn("relative overflow-hidden", className)}>
      {children}
      {phase !== "open" && (
        <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", phase === "ripping" && "is-ripping")}>
          {(["torn-left", "torn-right"] as const).map((side) => (
            <div key={side} className={cn("torn-half", side)} style={{ clipPath: side === "torn-left" ? LEFT : RIGHT }}>
              {label && <div className="absolute inset-0 grid place-items-center text-center">{label}</div>}
              <svg className="torn-edge absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline points={EDGE} fill="none" stroke="#d9cdb0" strokeOpacity="0.55" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                <polyline points={EDGE} fill="none" stroke="#fff6dc" strokeOpacity="0.4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
