"use client";

import { cn } from "@/lib/utils";

export interface PlanItem {
  name: string;
  material: string;
  dimensions: string;
  cuttingInstructions: string;
  quantity: number;
  /** Undefined when we have no scan to compare against. */
  inBin?: boolean;
}

export interface PlanStepItem {
  stepNumber: number;
  title: string;
  description: string;
  tips?: string[];
}

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv", "xv"];

interface BuildPlanViewProps {
  components: PlanItem[];
  steps: PlanStepItem[];
  safety: string[];
  /** Shown above the list, e.g. when the plan follows the user's own mix. */
  note?: string | null;
}

export function BuildPlanView({ components, steps, safety, note }: BuildPlanViewProps) {
  return (
    <div>
      <h3 className="font-display text-4xl text-paper md:text-5xl">The cutting list</h3>
      {note && <p className="mt-3 max-w-lg text-sm text-bone-muted">{note}</p>}
      <ul className="mt-10 space-y-10">
        {components.map((c, i) => (
          <li key={`${c.name}-${i}`} className="grid gap-x-6 gap-y-2 sm:grid-cols-[3rem_1fr]">
            <span className="font-display text-2xl italic leading-none text-ember/80">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h4 className="font-display text-2xl text-paper">{c.name}</h4>
                {c.quantity > 1 && <span className="font-mono text-xs text-bone-muted">×{c.quantity}</span>}
                {c.inBin !== undefined && (
                  <span className={cn("inline-flex items-center gap-1.5 text-[11px]", c.inBin ? "text-moss-light" : "text-amber-300")}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", c.inBin ? "bg-moss-light" : "bg-amber-300")} aria-hidden="true" />
                    {c.inBin ? "In your bin" : "Find this"}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-bone-soft">{c.material}</p>
              <p className="mt-2 font-mono text-xs text-paper-dim">{c.dimensions}</p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-bone-muted">{c.cuttingInstructions}</p>
            </div>
          </li>
        ))}
      </ul>

      <h3 className="mt-24 font-display text-4xl text-paper md:text-5xl">Putting it together</h3>
      <ol className="mt-10 space-y-9">
        {steps.map((s, i) => (
          <li key={s.stepNumber} className="grid gap-x-6 gap-y-2 sm:grid-cols-[3rem_1fr]">
            <span className="font-display text-2xl italic leading-none text-ember/80">{ROMAN[i] ?? s.stepNumber}.</span>
            <div>
              <h4 className="font-display text-2xl text-paper">{s.title}</h4>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-bone-muted">{s.description}</p>
              {s.tips && s.tips.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {s.tips.map((t, ti) => (
                    <li key={ti} className="max-w-xl text-xs leading-relaxed text-bone-faint">{t}</li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>

      {safety.length > 0 && (
        <div className="mt-24">
          <h3 className="font-display text-4xl text-paper md:text-5xl">
            Before you <em className="text-ember">go out</em>
          </h3>
          <ul className="mt-8 space-y-3">
            {safety.map((n, i) => (
              <li key={i} className="flex max-w-xl gap-3 text-sm leading-relaxed text-bone-soft">
                <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" aria-hidden="true" />
                {n}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
