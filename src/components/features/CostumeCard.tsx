"use client";

import { useState } from "react";
import Image from "next/image";
import { Clock, Leaf, ChevronDown, ChevronUp, Shield, Scissors, Download } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { CostumeDesignResponse } from "@/lib/types";
import { formatWaste, formatDuration, difficultyBg } from "@/lib/utils";

interface CostumeCardProps {
  design: CostumeDesignResponse;
  renderImageUrl: string | null;
  designId: string;
}

export function CostumeCard({ design, renderImageUrl, designId }: CostumeCardProps) {
  const [showInstructions, setShowInstructions] = useState(false);
  const [showSafety, setShowSafety] = useState(false);

  const handleDownloadPDF = async () => {
    const res = await fetch(`/api/patterns/${designId}`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${design.costumeName.replace(/\s+/g, "-").toLowerCase()}-pattern.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700">
        {renderImageUrl ? (
          <div className="relative aspect-square">
            <Image
              src={renderImageUrl}
              alt={`${design.costumeName} costume render`}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 640px"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
          </div>
        ) : (
          <div className="flex aspect-square items-center justify-center">
            <div className="text-center space-y-2">
              <div className="text-6xl">🎃</div>
              <p className="text-sm text-zinc-500">Visual render generating…</p>
            </div>
          </div>
        )}

        {/* Overlay info */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h2 className="text-2xl font-bold text-white drop-shadow-lg">{design.costumeName}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant={design.difficultyLevel as "easy" | "medium" | "hard"}
              className={difficultyBg(design.difficultyLevel)}>
              {design.difficultyLevel}
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
              <Leaf className="h-3 w-3" />
              {formatWaste(design.wasteDivertedKg)} diverted
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-zinc-300">
              <Clock className="h-3 w-3" />
              {formatDuration(design.estimatedTimeHours)}
            </span>
          </div>
        </div>
      </div>

      {/* Concept */}
      <Card>
        <CardContent className="pt-4">
          <p className="text-sm text-zinc-300 leading-relaxed">{design.concept}</p>
        </CardContent>
      </Card>

      {/* Components */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Scissors className="h-4 w-4 text-orange-400" aria-hidden="true" />
            Materials & Components ({design.components.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {design.components.map((comp, i) => (
              <div key={i} className="rounded-lg border border-zinc-800 bg-zinc-800/40 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-zinc-100">{comp.name}</p>
                    <p className="text-xs text-zinc-500">{comp.material} · {comp.dimensions}</p>
                  </div>
                  {comp.quantity > 1 && (
                    <Badge variant="default">×{comp.quantity}</Badge>
                  )}
                </div>
                {comp.cuttingInstructions && (
                  <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                    {comp.cuttingInstructions}
                  </p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Assembly Instructions */}
      <Card>
        <CardHeader>
          <button
            className="flex w-full items-center justify-between text-left"
            onClick={() => setShowInstructions(!showInstructions)}
            aria-expanded={showInstructions}
          >
            <CardTitle className="text-sm">
              Assembly Instructions ({design.assemblySteps.length} steps)
            </CardTitle>
            {showInstructions ? (
              <ChevronUp className="h-4 w-4 text-zinc-500 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-zinc-500 shrink-0" />
            )}
          </button>
        </CardHeader>
        {showInstructions && (
          <CardContent>
            <ol className="space-y-4">
              {design.assemblySteps.map((step) => (
                <li key={step.stepNumber} className="flex gap-3">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500/20 text-xs font-bold text-orange-400">
                    {step.stepNumber}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-200">{step.title}</p>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{step.description}</p>
                    {step.tips && step.tips.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {step.tips.map((tip, ti) => (
                          <li key={ti} className="text-xs text-zinc-500 flex items-start gap-1.5">
                            <span className="text-orange-500 mt-0.5">→</span>
                            {tip}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        )}
      </Card>

      {/* Safety Notes */}
      {design.safetyNotes.length > 0 && (
        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardHeader>
            <button
              className="flex w-full items-center justify-between text-left"
              onClick={() => setShowSafety(!showSafety)}
              aria-expanded={showSafety}
            >
              <CardTitle className="flex items-center gap-2 text-sm text-amber-400">
                <Shield className="h-4 w-4" />
                Safety Notes ({design.safetyNotes.length})
              </CardTitle>
              {showSafety ? (
                <ChevronUp className="h-4 w-4 text-amber-500/60 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-amber-500/60 shrink-0" />
              )}
            </button>
          </CardHeader>
          {showSafety && (
            <CardContent>
              <ul className="space-y-2">
                {design.safetyNotes.map((note, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-amber-200/80">
                    <Shield className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
                    {note}
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
        </Card>
      )}

      {/* Impact */}
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/20">
            <Leaf className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-emerald-400">
              🌱 {formatWaste(design.wasteDivertedKg)} diverted from landfill
            </p>
            <p className="text-xs text-emerald-600">
              Every Parable costume keeps materials out of the waste stream
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          variant="eco"
          size="lg"
          className="flex-1"
          onClick={() => void handleDownloadPDF()}
        >
          <Download className="h-4 w-4" />
          Download Pattern PDF
        </Button>
      </div>
    </div>
  );
}
