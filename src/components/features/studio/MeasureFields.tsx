"use client";

import type { MeasurementsInput } from "@/lib/types";
import { cn } from "@/lib/utils";

const FIELDS: { key: keyof Omit<MeasurementsInput, "label" | "hipsCm">; label: string; hint: string; avg: number }[] = [
  { key: "heightCm", label: "Height", hint: "Head to floor", avg: 170 },
  { key: "chestCm", label: "Chest", hint: "Around the fullest part", avg: 92 },
  { key: "waistCm", label: "Waist", hint: "Around the navel", avg: 80 },
  { key: "headCircumferenceCm", label: "Head", hint: "Around the forehead", avg: 57 },
  { key: "armLengthCm", label: "Arm", hint: "Shoulder to wrist", avg: 60 },
  { key: "inseamCm", label: "Inseam", hint: "Crotch to floor", avg: 78 },
];

const WISHES = ["Spooky", "Funny", "Easy to walk in", "For a child", "Face uncovered", "Under two hours"];

interface MeasureFieldsProps {
  value: MeasurementsInput;
  onChange: (m: MeasurementsInput) => void;
  wishes: string;
  onWishes: (s: string) => void;
}

export function MeasureFields({ value, onChange, wishes, onWishes }: MeasureFieldsProps) {
  const filled = FIELDS.filter((f) => value[f.key] != null).length;

  const set = (key: (typeof FIELDS)[number]["key"], raw: string) => {
    const n = raw === "" ? undefined : Number(raw);
    onChange({ ...value, [key]: n !== undefined && Number.isFinite(n) && n > 0 && n <= 300 ? n : undefined });
  };

  const toggleWish = (w: string) => {
    const list = wishes.split(",").map((s) => s.trim()).filter(Boolean);
    const has = list.some((x) => x.toLowerCase() === w.toLowerCase());
    onWishes((has ? list.filter((x) => x.toLowerCase() !== w.toLowerCase()) : [...list, w]).join(", "));
  };
  const hasWish = (w: string) => wishes.toLowerCase().split(",").map((s) => s.trim()).includes(w.toLowerCase());

  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {FIELDS.map((f) => {
          const id = `m-${f.key}`;
          return (
            <label
              key={f.key}
              htmlFor={id}
              className="group block cursor-text rounded-2xl bg-paper/[0.04] px-4 pb-3 pt-3.5 transition focus-within:bg-paper/[0.07] focus-within:shadow-[inset_0_0_0_1px_rgba(249,115,22,0.45)] hover:bg-paper/[0.06]"
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-bone-muted">{f.label}</span>
                <span className="truncate text-[10px] text-bone-faint">{f.hint}</span>
              </span>
              <span className="mt-1.5 flex items-baseline gap-1">
                <input
                  id={id}
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={300}
                  step={0.5}
                  value={value[f.key] ?? ""}
                  onChange={(e) => set(f.key, e.target.value)}
                  placeholder={String(f.avg)}
                  className="w-full min-w-0 bg-transparent font-display text-3xl text-paper placeholder:text-bone-faint/50 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <span className="text-xs text-bone-faint">cm</span>
              </span>
            </label>
          );
        })}
      </div>
      <p className={cn("mt-3 text-xs", filled >= 3 ? "text-moss-light" : "text-bone-faint")}>
        {filled === 0
          ? "All optional. Blank fields use an average adult, shown faintly."
          : filled < 3
            ? `${filled} of ${FIELDS.length}. A few more and every piece fits you.`
            : "Every piece will be sized to you."}
      </p>

      <div className="mt-10">
        <label htmlFor="wishes" className="font-mono text-[11px] uppercase tracking-[0.24em] text-bone-faint">Anything in mind?</label>
        <textarea
          id="wishes"
          value={wishes}
          onChange={(e) => onWishes(e.target.value)}
          maxLength={300}
          rows={2}
          placeholder="A friendly robot, something the dog won't bark at…"
          className="mt-3 w-full resize-none rounded-2xl bg-paper/[0.04] px-4 py-3 text-sm leading-relaxed text-paper placeholder:text-bone-faint transition focus:bg-paper/[0.07] focus:outline-none focus:shadow-[inset_0_0_0_1px_rgba(249,115,22,0.45)]"
        />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {WISHES.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => toggleWish(w)}
              aria-pressed={hasWish(w)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs transition",
                hasWish(w) ? "bg-paper text-night" : "bg-paper/[0.05] text-bone-soft hover:bg-paper/[0.1] hover:text-paper",
              )}
            >
              {w}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
