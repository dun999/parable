"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { CostumeDesignResponse } from "@/lib/types";
import { formatWaste, formatDuration } from "@/lib/utils";

interface CostumeCardProps {
  design: CostumeDesignResponse;
  renderImageUrl: string | null;
  designId: string;
}

export function CostumeCard({ design, renderImageUrl, designId }: CostumeCardProps) {
  const [showInstructions, setShowInstructions] = useState(false);
  const [showSafety, setShowSafety] = useState(false);

  const handleDownload = async () => {
    const res = await fetch(`/api/patterns/${designId}`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${design.costumeName.replace(/\s+/g, "-").toLowerCase()}-pattern.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Hero render */}
      <div className="relative overflow-hidden rounded-lg bg-night-deep border border-bone/12 aspect-square">
        {renderImageUrl ? (
          <>
            <Image
              src={renderImageUrl}
              alt={`${design.costumeName} costume`}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 640px"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
          </>
        ) : (
          <div className="flex h-full items-center justify-center flex-col gap-3">
            <span className="text-6xl">🎃</span>
            <p className="text-xs font-mono text-bone-faint">Render generating…</p>
          </div>
        )}

        {/* Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-5">
          <h2 className={`font-display uppercase tracking-wide text-3xl leading-tight ${renderImageUrl ? "text-white drop-shadow-lg" : "text-bone"}`}>
            {design.costumeName}
          </h2>
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <Badge variant={design.difficultyLevel as "easy" | "medium" | "hard"}>
              {design.difficultyLevel}
            </Badge>
            <span className={`text-xs font-mono ${renderImageUrl ? "text-emerald-300" : "text-moss-light"}`}>
              {formatWaste(design.wasteDivertedKg)} diverted
            </span>
            <span className={`text-xs font-mono ${renderImageUrl ? "text-white/75" : "text-bone-muted"}`}>
              {formatDuration(design.estimatedTimeHours)}
            </span>
          </div>
        </div>
      </div>

      {/* Concept */}
      <div className="rounded-lg border border-bone/12 bg-night-raised p-5">
        <p className="text-xs font-mono uppercase tracking-widest text-bone-muted mb-3">Concept</p>
        <p className="text-sm text-bone-soft leading-relaxed">{design.concept}</p>
      </div>

      {/* Components */}
      <div className="rounded-lg border border-bone/12 bg-night-raised">
        <div className="p-5 pb-0">
          <p className="text-xs font-mono uppercase tracking-widest text-bone-muted mb-4">
            Components — {design.components.length} pieces
          </p>
        </div>
        <div className="px-5 pb-5 space-y-0">
          {design.components.map((comp, i) => (
            <div key={i} className="border-t border-dashed border-bone/15 py-3 first:border-0">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-mono text-bone">{comp.name}</p>
                  <p className="text-xs text-bone-faint mt-0.5">{comp.material} · {comp.dimensions}</p>
                </div>
                {comp.quantity > 1 && (
                  <span className="text-xs font-mono text-bone-muted shrink-0">×{comp.quantity}</span>
                )}
              </div>
              {comp.cuttingInstructions && (
                <p className="mt-2 text-xs text-bone-muted leading-relaxed pl-0">{comp.cuttingInstructions}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Assembly */}
      <div className="rounded-lg border border-bone/12 bg-night-raised">
        <button
          className="flex w-full items-center justify-between p-5 text-left"
          onClick={() => setShowInstructions(!showInstructions)}
          aria-expanded={showInstructions}
        >
          <p className="text-xs font-mono uppercase tracking-widest text-bone-muted">
            Assembly — {design.assemblySteps.length} steps
          </p>
          {showInstructions
            ? <ChevronUp className="h-3.5 w-3.5 text-bone-faint" />
            : <ChevronDown className="h-3.5 w-3.5 text-bone-faint" />}
        </button>
        {showInstructions && (
          <div className="px-5 pb-5 space-y-5">
            {design.assemblySteps.map((step) => (
              <div key={step.stepNumber} className="flex gap-4">
                <div className="shrink-0 font-display uppercase tracking-wide text-sm text-ember w-6 pt-0.5">
                  {String(step.stepNumber).padStart(2, "0")}
                </div>
                <div>
                  <p className="text-sm font-mono text-bone">{step.title}</p>
                  <p className="mt-1 text-xs text-bone-muted leading-relaxed">{step.description}</p>
                  {step.tips?.length ? (
                    <ul className="mt-2 space-y-0.5">
                      {step.tips.map((tip, ti) => (
                        <li key={ti} className="text-xs text-bone-faint flex gap-2">
                          <span className="text-ember/60">—</span>{tip}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Safety */}
      {design.safetyNotes.length > 0 && (
        <div className="rounded-lg border border-amber-400/20 bg-amber-400/5">
          <button
            className="flex w-full items-center justify-between p-5 text-left"
            onClick={() => setShowSafety(!showSafety)}
            aria-expanded={showSafety}
          >
            <p className="text-xs font-mono uppercase tracking-widest text-amber-300">
              Safety — {design.safetyNotes.length} notes
            </p>
            {showSafety
              ? <ChevronUp className="h-3.5 w-3.5 text-amber-300/50" />
              : <ChevronDown className="h-3.5 w-3.5 text-amber-300/50" />}
          </button>
          {showSafety && (
            <div className="px-5 pb-5 space-y-2">
              {design.safetyNotes.map((note, i) => (
                <p key={i} className="text-xs text-amber-200/70 flex gap-2">
                  <span className="text-amber-300/50 shrink-0">—</span>{note}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Impact bar */}
      <div className="flex items-center gap-4 py-4 border-t border-bone/10">
        <div className="text-2xl" aria-hidden="true">🌱</div>
        <div>
          <p className="text-sm font-mono text-moss-light font-semibold">
            {formatWaste(design.wasteDivertedKg)} kept from landfill
          </p>
          <p className="text-xs text-bone-faint">Every Parable costume diverts real waste</p>
        </div>
      </div>

      {/* Download */}
      <Button
        variant="eco"
        size="lg"
        className="w-full"
        onClick={() => void handleDownload()}
      >
        Download Cutting Patterns
      </Button>
    </div>
  );
}
