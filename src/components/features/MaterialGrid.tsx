"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, Check, X, Leaf } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { IdentifiedMaterial } from "@/lib/types";
import { cn } from "@/lib/utils";

const USEFULNESS_COLORS = {
  high: "eco" as const,
  medium: "orange" as const,
  low: "default" as const,
};

const CONDITION_LABELS = {
  good: { label: "Good", color: "text-emerald-400" },
  fair: { label: "Fair", color: "text-amber-400" },
  limited: { label: "Limited", color: "text-red-400" },
};

interface MaterialGridProps {
  materials: IdentifiedMaterial[];
  onChange: (materials: IdentifiedMaterial[]) => void;
}

function MaterialCard({
  material,
  onEdit,
  onRemove,
}: {
  material: IdentifiedMaterial;
  onEdit: (m: IdentifiedMaterial) => void;
  onRemove: (id: string) => void;
}) {
  const conditionInfo = CONDITION_LABELS[material.condition];

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 hover:border-zinc-700 transition-colors group">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-zinc-100 truncate">{material.name}</h3>
            <Badge variant={USEFULNESS_COLORS[material.costumeUsefulness]}>
              {material.costumeUsefulness} use
            </Badge>
          </div>
          <p className="mt-1 text-xs text-zinc-500">{material.texture}</p>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={() => onEdit(material)}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300 transition-colors"
            aria-label={`Edit ${material.name}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onRemove(material.id)}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors"
            aria-label={`Remove ${material.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500">
        <div className="flex items-center gap-1">
          <div
            className="h-3 w-3 rounded-full border border-zinc-600"
            style={{ backgroundColor: material.color[0] }}
            aria-hidden="true"
          />
          <span>{material.color.join(", ")}</span>
        </div>
        <span>·</span>
        <span>{material.estimatedQuantity}</span>
        <span>·</span>
        <span className={conditionInfo.color}>{conditionInfo.label}</span>
      </div>

      {material.suggestedUses.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {material.suggestedUses.map((use) => (
            <span key={use} className="inline-flex items-center gap-1 text-xs text-zinc-600">
              <Leaf className="h-2.5 w-2.5 text-emerald-600" />
              {use}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function AddMaterialForm({
  onAdd,
  onCancel,
}: {
  onAdd: (m: IdentifiedMaterial) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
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
    setName("");
    setQty("");
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4">
      <p className="text-xs font-medium text-orange-400 mb-3">Add a material manually</p>
      <div className="grid grid-cols-2 gap-2">
        <Input
          label="Material name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. cardboard box"
          autoFocus
        />
        <Input
          label="Quantity"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          placeholder="e.g. 2 large pieces"
        />
      </div>
      <div className="mt-3 flex gap-2">
        <Button type="submit" size="sm" disabled={!name.trim()}>
          <Check className="h-3.5 w-3.5" />
          Add
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          <X className="h-3.5 w-3.5" />
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function MaterialGrid({ materials, onChange }: MaterialGridProps) {
  const [adding, setAdding] = useState(false);

  const handleRemove = (id: string) => {
    onChange(materials.filter((m) => m.id !== id));
  };

  const handleEdit = (updated: IdentifiedMaterial) => {
    onChange(materials.map((m) => (m.id === updated.id ? updated : m)));
  };

  const handleAdd = (m: IdentifiedMaterial) => {
    onChange([...materials, m]);
    setAdding(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-400">
          <span className="font-semibold text-zinc-100">{materials.length}</span>{" "}
          material{materials.length !== 1 ? "s" : ""} identified
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setAdding(true)}
          disabled={adding}
        >
          <Plus className="h-3.5 w-3.5" />
          Add material
        </Button>
      </div>

      <div className={cn(
        "grid gap-3",
        materials.length <= 2 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
      )}>
        {materials.map((m) => (
          <MaterialCard
            key={m.id}
            material={m}
            onEdit={handleEdit}
            onRemove={handleRemove}
          />
        ))}
        {adding && (
          <div className="sm:col-span-2">
            <AddMaterialForm onAdd={handleAdd} onCancel={() => setAdding(false)} />
          </div>
        )}
      </div>
    </div>
  );
}
