"use client";

import { ChipButton } from "@/components/ui/Chip";
import { TextAreaField } from "@/components/ui/Field";
import type { MakeKind } from "@/lib/make/kind";

const WISHES: Record<MakeKind, string[]> = {
  costume: ["Spooky", "Funny", "Easy to walk in", "For a child", "Face uncovered", "Under two hours"],
  knickknack: ["Spooky", "Cute", "Everyday", "Lights up", "Kid can make it", "Under an hour"],
};

const PLACEHOLDER: Record<MakeKind, string> = {
  costume: "A friendly robot, something the dog won't bark at…",
  knickknack: "Something for the hall table, a gift for a neighbour…",
};

/** Free-text wishes plus one-tap chips that toggle phrases in the same text. */
export function WishField({ kind, value, onChange }: { kind: MakeKind; value: string; onChange: (s: string) => void }) {
  const list = value.split(",").map((s) => s.trim()).filter(Boolean);
  const has = (w: string) => list.some((x) => x.toLowerCase() === w.toLowerCase());
  const toggle = (w: string) => onChange((has(w) ? list.filter((x) => x.toLowerCase() !== w.toLowerCase()) : [...list, w]).join(", "));

  return (
    <div>
      <TextAreaField id="wishes" label="Anything in mind?" hint="Optional. Wishes steer the design: pick a few or write your own." value={value} onChange={(e) => onChange(e.target.value)} maxLength={300} rows={2} placeholder={PLACEHOLDER[kind]} />
      <div className="mt-3 flex flex-wrap gap-2">
        {WISHES[kind].map((w) => (
          <ChipButton key={w} pressed={has(w)} onClick={() => toggle(w)}>
            {w}
          </ChipButton>
        ))}
      </div>
    </div>
  );
}
