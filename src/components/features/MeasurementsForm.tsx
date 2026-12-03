"use client";

import { useState } from "react";
import { Input } from "@/components/ui/Input";
import type { MeasurementsInput } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MeasurementsFormProps {
  value: MeasurementsInput;
  onChange: (m: MeasurementsInput) => void;
}

const FIELDS = [
  { key: "heightCm" as const, label: "Height", hint: "Top of head to floor" },
  { key: "chestCm" as const, label: "Chest", hint: "Fullest part of chest" },
  { key: "waistCm" as const, label: "Waist", hint: "Natural waist" },
  { key: "hipsCm" as const, label: "Hips", hint: "Fullest part of hips" },
  { key: "inseamCm" as const, label: "Inseam", hint: "Inner leg length" },
  { key: "armLengthCm" as const, label: "Arm", hint: "Shoulder to wrist" },
  { key: "headCircumferenceCm" as const, label: "Head", hint: "Around widest part" },
];

export function MeasurementsForm({ value, onChange }: MeasurementsFormProps) {
  const [showGuide, setShowGuide] = useState(false);
  const filledCount = FIELDS.filter((f) => value[f.key] != null).length;

  const handleChange = (key: keyof MeasurementsInput, raw: string) => {
    const num = raw === "" ? undefined : parseFloat(raw);
    onChange({ ...value, [key]: isNaN(num ?? NaN) ? undefined : num });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-1.5 w-24 rounded-full bg-bone/10 overflow-hidden">
            <div
              className="h-full rounded-md bg-ember transition-all duration-500"
              style={{ width: `${(filledCount / FIELDS.length) * 100}%` }}
            />
          </div>
          <span className="text-xs font-mono text-bone-faint">{filledCount}/{FIELDS.length}</span>
        </div>
        <button
          type="button"
          onClick={() => setShowGuide(!showGuide)}
          className="text-xs font-mono text-bone-muted hover:text-bone transition-colors uppercase tracking-widest"
        >
          {showGuide ? "Hide guide" : "How to measure"}
        </button>
      </div>

      {showGuide && (
        <div className="rounded-md border border-bone/12 bg-night-raised p-4 text-xs text-bone-muted space-y-1.5">
          <p className="font-mono uppercase tracking-widest text-bone-soft mb-2">Tips</p>
          {["Use a soft measuring tape", "Measure in centimetres", "Breathe naturally", "All fields are optional"].map(tip => (
            <p key={tip} className="flex items-start gap-2"><span className="text-ember">—</span>{tip}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {FIELDS.map((field) => (
          <Input
            key={field.key}
            label={field.label}
            type="number"
            min={1}
            max={300}
            step={0.5}
            unit="cm"
            value={value[field.key]?.toString() ?? ""}
            onChange={(e) => handleChange(field.key, e.target.value)}
            placeholder="—"
            hint={field.hint}
          />
        ))}
      </div>

      <p className={cn(
        "text-xs font-mono transition-colors",
        filledCount === 0 ? "text-bone-faint"
        : filledCount < 3 ? "text-amber-300"
        : "text-moss-light"
      )}>
        {filledCount === 0
          ? "All optional — patterns will use standard sizing"
          : filledCount < 3
          ? "Add more for better-fitting patterns"
          : "Patterns will be sized to your measurements ✓"}
      </p>
    </div>
  );
}
