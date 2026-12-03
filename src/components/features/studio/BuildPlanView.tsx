"use client";

import type { MakeKind } from "@/lib/make/kind";
import { StepNumber } from "@/components/ui/StepNumber";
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

interface BuildPlanViewProps {
  kind?: MakeKind;
  components: PlanItem[];
  steps: PlanStepItem[];
  safety: string[];
  /** Shown above the list, e.g. when the plan follows the user's own mix. */
  note?: string | null;
}

const H3 = "font-display text-h3-sm text-ink lg:text-h3";

/** The cutting list, the build steps and the safety notes, numbered one way throughout. */
export function BuildPlanView({ kind = "costume", components, steps, safety, note }: BuildPlanViewProps) {
  return (
    <div>
      <h3 className={H3}>The cutting list</h3>
      {note && <p className="mt-2 max-w-lg text-small text-ink-body">{note}</p>}
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {components.map((c, i) => (
          <li key={`${c.name}-${i}`} className="grid grid-cols-[2.5rem_1fr] gap-x-3 py-6">
            <StepNumber n={i + 1} className="mt-0.5" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h4 className="text-lead-sm font-medium text-ink">{c.name}</h4>
                {c.quantity > 1 && <span className="nums text-small text-ink-body">×{c.quantity}</span>}
                {c.inBin !== undefined && (
                  <span className={cn("text-caption", c.inBin ? "text-sage" : "text-ink-muted")}>{c.inBin ? "In your bin" : "Find this"}</span>
                )}
              </div>
              <p className="mt-1 text-small text-ink-body">{c.material}</p>
              <p className="nums mt-2 font-mono text-[13px] text-ink">{c.dimensions}</p>
              <p className="mt-2 max-w-xl text-small text-ink-body">{c.cuttingInstructions}</p>
            </div>
          </li>
        ))}
      </ul>

      <h3 className={cn(H3, "mt-16")}>Putting it together</h3>
      <ol className="mt-8 space-y-7">
        {steps.map((s, i) => (
          <li key={`${s.stepNumber}-${i}`} className="grid grid-cols-[2.5rem_1fr] gap-x-3">
            <StepNumber n={i + 1} className="mt-0.5" />
            <div className="min-w-0">
              <h4 className="text-body font-medium text-ink">{s.title}</h4>
              <p className="mt-1 max-w-xl text-small text-ink-body">{s.description}</p>
              {s.tips && s.tips.length > 0 && (
                <ul className="mt-1.5 space-y-1">
                  {s.tips.map((t, ti) => (
                    <li key={ti} className="max-w-xl text-caption text-ink-muted">{t}</li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>

      {safety.length > 0 && (
        <div className="mt-16">
          <h3 className={H3}>{kind === "knickknack" ? "Before it goes on show" : "Before you go out"}</h3>
          <ul className="mt-6 space-y-3">
            {safety.map((n, i) => (
              <li key={i} className="flex max-w-xl gap-3 text-small text-ink-body">
                <span className="mt-[0.7em] h-px w-3 shrink-0 bg-ink-muted" aria-hidden="true" />
                {n}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
