"use client";

import { PLACES, SIZES, type KnickknackSize } from "@/lib/knickknack/catalog";
import { resolveSize } from "@/lib/knickknack/look";
import { ChipButton } from "@/components/ui/Chip";
import { Field } from "@/components/ui/Field";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

/** Where it's going: a size (with optional exact cm) and the place it will sit. */
export function SizeFields({ value, onChange }: { value: KnickknackSize; onChange: (s: KnickknackSize) => void }) {
  const preset = resolveSize({ preset: value.preset, place: value.place });
  const cm = (key: "heightCm" | "widthCm", raw: string) => {
    const n = raw === "" ? undefined : Number(raw);
    onChange({ ...value, [key]: n !== undefined && Number.isFinite(n) && n > 0 && n <= 200 ? n : undefined });
  };

  return (
    <div className="space-y-6">
      <div>
        <p id="kk-size-label" className="text-small font-medium text-ink">Size</p>
        <SegmentedControl
          className="mt-2"
          label="Size"
          value={value.preset}
          onChange={(preset) => onChange({ ...value, preset })}
          // below 380px the unit is read out but not shown, so three sizes fit; the fields below show "cm"
          options={SIZES.map((s) => ({ value: s.id, label: <span>{s.label} <span className="nums opacity-70">{s.heightCm}<span className="max-[379px]:sr-only"> cm</span></span></span> }))}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field id="kk-height" label="Exact height" hint="Optional" unit="cm" type="number" inputMode="decimal" min={1} max={200} step={0.5} value={value.heightCm ?? ""} onChange={(e) => cm("heightCm", e.target.value)} placeholder={String(preset.heightCm)} />
        <Field id="kk-width" label="Exact width" hint="Optional" unit="cm" type="number" inputMode="decimal" min={1} max={200} step={0.5} value={value.widthCm ?? ""} onChange={(e) => cm("widthCm", e.target.value)} placeholder={String(preset.widthCm)} />
      </div>
      <div>
        <p id="kk-place-label" className="text-small font-medium text-ink">Where it goes</p>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="kk-place-label">
          {PLACES.map((p) => (
            <ChipButton key={p.id} mode="radio" pressed={value.place === p.id} onClick={() => onChange({ ...value, place: p.id })}>
              {p.label}
            </ChipButton>
          ))}
        </div>
      </div>
    </div>
  );
}
