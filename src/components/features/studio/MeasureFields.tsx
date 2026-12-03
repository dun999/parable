"use client";

import type { MeasurementsInput } from "@/lib/types";
import { Field } from "@/components/ui/Field";

const FIELDS: { key: keyof Omit<MeasurementsInput, "label" | "hipsCm">; label: string; hint: string; avg: number }[] = [
  { key: "heightCm", label: "Height", hint: "Head to floor", avg: 170 },
  { key: "chestCm", label: "Chest", hint: "Around the fullest part", avg: 92 },
  { key: "waistCm", label: "Waist", hint: "Around the navel", avg: 80 },
  { key: "headCircumferenceCm", label: "Head", hint: "Around the forehead", avg: 57 },
  { key: "armLengthCm", label: "Arm", hint: "Shoulder to wrist", avg: 60 },
  { key: "inseamCm", label: "Inseam", hint: "Crotch to floor", avg: 78 },
];

/** Who's wearing it: six optional measurements. Placeholders show the average adult. */
export function MeasureFields({ value, onChange }: { value: MeasurementsInput; onChange: (m: MeasurementsInput) => void }) {
  const set = (key: (typeof FIELDS)[number]["key"], raw: string) => {
    const n = raw === "" ? undefined : Number(raw);
    onChange({ ...value, [key]: n !== undefined && Number.isFinite(n) && n > 0 && n <= 300 ? n : undefined });
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
        {FIELDS.map((f) => (
          <Field
            key={f.key}
            id={`m-${f.key}`}
            label={f.label}
            hint={f.hint}
            unit="cm"
            type="number"
            inputMode="decimal"
            min={1}
            max={300}
            step={0.5}
            value={value[f.key] ?? ""}
            onChange={(e) => set(f.key, e.target.value)}
            placeholder={String(f.avg)}
            className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        ))}
      </div>
      <p className="mt-4 text-caption text-ink-muted">All optional. Blank fields use an average adult.</p>
    </div>
  );
}
