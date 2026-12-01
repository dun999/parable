"use client";

import { useState } from "react";
import { Ruler, HelpCircle } from "lucide-react";
import { Input } from "@/components/ui/Input";
import type { MeasurementsInput } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MeasurementsFormProps {
  value: MeasurementsInput;
  onChange: (m: MeasurementsInput) => void;
}

const FIELDS = [
  { key: "heightCm" as const, label: "Height", hint: "Top of head to floor", icon: "↕" },
  { key: "chestCm" as const, label: "Chest", hint: "Measure around the fullest part of your chest", icon: "⊙" },
  { key: "waistCm" as const, label: "Waist", hint: "Natural waist, narrowest part of your torso", icon: "⊙" },
  { key: "hipsCm" as const, label: "Hips", hint: "Fullest part of your hips and buttocks", icon: "⊙" },
  { key: "inseamCm" as const, label: "Inseam", hint: "Inner leg from crotch to ankle", icon: "↕" },
  { key: "armLengthCm" as const, label: "Arm Length", hint: "Shoulder to wrist, arm slightly bent", icon: "↗" },
  { key: "headCircumferenceCm" as const, label: "Head Circumference", hint: "Around the widest part of your head", icon: "⊙" },
];

export function MeasurementsForm({ value, onChange }: MeasurementsFormProps) {
  const [showGuide, setShowGuide] = useState(false);

  const handleChange = (key: keyof MeasurementsInput, raw: string) => {
    const num = raw === "" ? undefined : parseFloat(raw);
    onChange({ ...value, [key]: isNaN(num ?? NaN) ? undefined : num });
  };

  const filledCount = FIELDS.filter((f) => value[f.key] != null).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ruler className="h-4 w-4 text-orange-400" aria-hidden="true" />
          <span className="text-sm font-medium text-zinc-300">
            {filledCount}/{FIELDS.length} measurements entered
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowGuide(!showGuide)}
          className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
          aria-expanded={showGuide}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          How to measure
        </button>
      </div>

      {/* Measurement guide */}
      {showGuide && (
        <div className="rounded-xl border border-zinc-700 bg-zinc-800/50 p-4 text-xs text-zinc-400 space-y-2">
          <p className="font-medium text-zinc-300">Measuring tips:</p>
          <ul className="space-y-1 list-disc list-inside">
            <li>Use a soft measuring tape for body measurements</li>
            <li>Measure in centimetres for the most accurate patterns</li>
            <li>Breathe naturally — don&apos;t suck in or puff out</li>
            <li>Have someone help for back measurements</li>
            <li>All measurements are optional — provide as many as you can</li>
          </ul>
        </div>
      )}

      {/* Fields */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {FIELDS.map((field) => (
          <div key={field.key} className="relative">
            <Input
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
          </div>
        ))}
      </div>

      {/* Progress indicator */}
      <div className="relative h-1.5 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-purple-600 transition-all duration-500"
          style={{ width: `${(filledCount / FIELDS.length) * 100}%` }}
          role="progressbar"
          aria-valuenow={filledCount}
          aria-valuemin={0}
          aria-valuemax={FIELDS.length}
          aria-label="Measurements completed"
        />
      </div>
      <p className={cn(
        "text-xs transition-colors",
        filledCount === 0 ? "text-zinc-600" : filledCount < 3 ? "text-amber-500" : "text-emerald-500"
      )}>
        {filledCount === 0
          ? "No measurements yet — add at least a few for better-fitting patterns"
          : filledCount < 3
          ? "Add more measurements for more accurate cutting patterns"
          : "Great! Your patterns will be sized to your measurements"}
      </p>
    </div>
  );
}
