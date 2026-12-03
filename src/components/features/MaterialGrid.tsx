"use client";

import { useState } from "react";
import { Plus, Trash2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { IdentifiedMaterial } from "@/lib/types";
import { cn } from "@/lib/utils";

const USEFULNESS_DOT: Record<string, string> = {
  high: "bg-moss",
  medium: "bg-amber-400",
  low: "bg-bone-ghost",
};

const CONDITION_COLOR: Record<string, string> = {
  good: "text-moss-light",
  fair: "text-amber-300",
  limited: "text-red-400",
};

interface MaterialGridProps {
  materials: IdentifiedMaterial[];
  onChange: (materials: IdentifiedMaterial[]) => void;
}

function MaterialRow({
  material,
  onRemove,
}: {
  material: IdentifiedMaterial;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="group flex items-start gap-4 py-3.5 border-b border-bone/10 last:border-0">
      {/* Usefulness dot */}
      <div className="mt-1.5 shrink-0">
        <div className={cn("h-2 w-2 rounded-full", USEFULNESS_DOT[material.costumeUsefulness])} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-3">
          <p className="text-sm font-mono text-bone truncate">{material.name}</p>
          <span className={cn("text-xs font-mono", CONDITION_COLOR[material.condition])}>
            {material.condition}
          </span>
        </div>
        <div className="mt-0.5 flex items-center gap-3 text-xs text-bone-faint">
          <span>{material.texture}</span>
          <span>·</span>
          <span>{material.estimatedQuantity}</span>
          {material.color[0] && (
            <>
              <span>·</span>
              <span className="flex items-center gap-1">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-md border border-bone/15"
                  style={{ backgroundColor: material.color[0] }}
                />
                {material.color.join(", ")}
              </span>
            </>
          )}
        </div>
      </div>

      <button
        onClick={() => onRemove(material.id)}
        className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-bone-faint hover:text-red-400 p-1"
        aria-label={`Remove ${material.name}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function AddForm({ onAdd, onCancel }: { onAdd: (m: IdentifiedMaterial) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onAdd({
          id: crypto.randomUUID(),
          name: name.trim(),
          color: ["unknown"],
          texture: "unknown",
          estimatedQuantity: qty || "1 piece",
          condition: "good",
          costumeUsefulness: "medium",
          suggestedUses: [],
        });
        setName(""); setQty("");
      }}
      className="border-t border-bone/10 pt-4 mt-2"
    >
      <div className="grid grid-cols-2 gap-3 mb-3">
        <Input label="Material" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. cardboard box" autoFocus />
        <Input label="Quantity" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="e.g. 2 large pieces" />
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!name.trim()}><Check className="h-3 w-3" />Add</Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}><X className="h-3 w-3" />Cancel</Button>
      </div>
    </form>
  );
}

export function MaterialGrid({ materials, onChange }: MaterialGridProps) {
  const [adding, setAdding] = useState(false);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs uppercase tracking-widest text-bone-muted">
            {materials.length} material{materials.length !== 1 ? "s" : ""}
          </span>
          <div className="flex items-center gap-1.5">
            {["high","medium","low"].map(u => (
              <div key={u} className="flex items-center gap-1">
                <div className={cn("h-1.5 w-1.5 rounded-full", USEFULNESS_DOT[u])} />
                <span className="text-[10px] text-bone-faint">{u}</span>
              </div>
            ))}
          </div>
        </div>
        <button
          onClick={() => setAdding(true)}
          disabled={adding}
          className="flex items-center gap-1.5 text-xs font-mono text-bone-muted hover:text-bone transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      <div className="rounded-lg border border-bone/12 bg-night-raised px-4">
        {materials.map((m) => (
          <MaterialRow key={m.id} material={m} onRemove={(id) => onChange(materials.filter((x) => x.id !== id))} />
        ))}
        {materials.length === 0 && !adding && (
          <p className="py-6 text-center text-xs font-mono text-bone-faint">No materials yet</p>
        )}
        {adding && <AddForm onAdd={(m) => { onChange([...materials, m]); setAdding(false); }} onCancel={() => setAdding(false)} />}
      </div>
    </div>
  );
}
