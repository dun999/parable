"use client";

import { useState, useCallback } from "react";
import { Upload, Layers, Ruler, Sparkles, CheckCircle2 } from "lucide-react";
import { MaterialUpload } from "@/components/features/MaterialUpload";
import { MaterialGrid } from "@/components/features/MaterialGrid";
import { MeasurementsForm } from "@/components/features/MeasurementsForm";
import { CostumeCard } from "@/components/features/CostumeCard";
import { Button } from "@/components/ui/Button";
import { cn, getSessionId } from "@/lib/utils";
import type { IdentifiedMaterial, MeasurementsInput, CostumeDesignResponse, DesignStep } from "@/lib/types";

const STEPS: { id: DesignStep; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "upload", label: "Upload", icon: Upload },
  { id: "materials", label: "Materials", icon: Layers },
  { id: "measurements", label: "Measurements", icon: Ruler },
  { id: "generate", label: "Generate", icon: Sparkles },
  { id: "result", label: "Result", icon: CheckCircle2 },
];

function StepIndicator({ current }: { current: DesignStep }) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);

  return (
    <nav aria-label="Design progress" className="mb-8">
      <ol className="flex items-center justify-center gap-0">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          const done = i < currentIndex;
          const active = step.id === current;

          return (
            <li key={step.id} className="flex items-center">
              <div className="flex flex-col items-center gap-1.5">
                <div className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all duration-300",
                  done
                    ? "border-orange-500 bg-orange-500 text-white"
                    : active
                    ? "border-orange-500 bg-orange-500/10 text-orange-400 shadow-lg shadow-orange-500/20"
                    : "border-zinc-700 bg-zinc-900 text-zinc-600"
                )}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className={cn(
                  "hidden sm:block text-xs font-medium transition-colors",
                  active ? "text-orange-400" : done ? "text-zinc-400" : "text-zinc-600"
                )}>
                  {step.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={cn(
                  "mx-1 h-0.5 w-8 sm:w-16 transition-colors duration-300",
                  i < currentIndex ? "bg-orange-500" : "bg-zinc-800"
                )} aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default function DesignPage() {
  const [step, setStep] = useState<DesignStep>("upload");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [analysisId, setAnalysisId] = useState<string>("");
  const [materials, setMaterials] = useState<IdentifiedMaterial[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementsInput>({});
  const [preferences, setPreferences] = useState("");
  const [generatedDesign, setGeneratedDesign] = useState<CostumeDesignResponse | null>(null);
  const [renderImageUrl, setRenderImageUrl] = useState<string | null>(null);
  const [designId, setDesignId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sessionId = typeof window !== "undefined" ? getSessionId() : "server";

  const handleUploadComplete = useCallback(async (urls: string[]) => {
    setImageUrls(urls);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrls: urls, sessionId }),
      });
      const json = await res.json() as {
        data?: { materials: IdentifiedMaterial[]; analysisId: string };
        error?: { message: string };
      };

      if (!res.ok || json.error) throw new Error(json.error?.message ?? "Analysis failed");

      setMaterials(json.data?.materials ?? []);
      setAnalysisId(json.data?.analysisId ?? "");
      setStep("materials");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setStep("generate");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materials,
          measurements,
          analysisId,
          sessionId,
          preferences: preferences || undefined,
        }),
      });
      const json = await res.json() as {
        data?: { design: CostumeDesignResponse; designId: string; renderImageUrl: string | null };
        error?: { message: string };
      };

      if (!res.ok || json.error) throw new Error(json.error?.message ?? "Generation failed");

      setGeneratedDesign(json.data?.design ?? null);
      setRenderImageUrl(json.data?.renderImageUrl ?? null);
      setDesignId(json.data?.designId ?? "");
      setStep("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
      setStep("measurements");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 py-10 px-4">
      <div className="mx-auto max-w-2xl">
        {/* Page title */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-zinc-100">Design Your Costume</h1>
          <p className="mt-2 text-sm text-zinc-500">
            Upload photos of your household materials and we&apos;ll create a unique Halloween costume just for you
          </p>
        </div>

        <StepIndicator current={step} />

        {/* Error banner */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400" role="alert">
            {error}
          </div>
        )}

        {/* Step: Upload */}
        {step === "upload" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-zinc-100">Upload your materials</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Take photos of recycled household items you have available — cardboard, fabric scraps, old clothing, newspaper, foil, etc.
              </p>
            </div>
            <MaterialUpload onUploadComplete={handleUploadComplete} isLoading={loading} />
            {loading && (
              <div className="flex items-center justify-center gap-3 py-6 text-sm text-zinc-400">
                <svg className="h-5 w-5 animate-spin text-orange-500" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Analysing your materials with AI…
              </div>
            )}
          </div>
        )}

        {/* Step: Materials */}
        {step === "materials" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-zinc-100">Your identified materials</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Review what AI found in your photos. You can edit, remove, or add materials.
              </p>
            </div>
            <MaterialGrid materials={materials} onChange={setMaterials} />
            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={() => setStep("upload")} className="flex-1 sm:flex-none">
                ← Back
              </Button>
              <Button
                onClick={() => setStep("measurements")}
                disabled={materials.length === 0}
                className="flex-1"
                size="lg"
              >
                Continue to measurements →
              </Button>
            </div>
          </div>
        )}

        {/* Step: Measurements */}
        {step === "measurements" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-zinc-100">Your measurements</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Enter your measurements for accurately sized cutting patterns. All fields are optional.
              </p>
            </div>

            <MeasurementsForm value={measurements} onChange={setMeasurements} />

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Costume preferences <span className="text-zinc-600 font-normal">(optional)</span>
              </label>
              <textarea
                value={preferences}
                onChange={(e) => setPreferences(e.target.value)}
                placeholder="e.g. scary, funny, animal, superhero, avoid glitter…"
                maxLength={500}
                rows={3}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 resize-none focus:border-orange-500/50 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              <p className="mt-1 text-xs text-zinc-600 text-right">{preferences.length}/500</p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={() => setStep("materials")} className="flex-1 sm:flex-none">
                ← Back
              </Button>
              <Button
                onClick={() => void handleGenerate()}
                className="flex-1"
                size="lg"
              >
                <Sparkles className="h-4 w-4" />
                Generate costume →
              </Button>
            </div>
          </div>
        )}

        {/* Step: Generating */}
        {step === "generate" && (
          <div className="flex flex-col items-center justify-center gap-6 py-16 text-center">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-orange-500/20 to-purple-600/20 border border-orange-500/20">
                <Sparkles className="h-9 w-9 text-orange-400 animate-pulse" aria-hidden="true" />
              </div>
              <div className="absolute inset-0 rounded-full border border-orange-500/20 animate-ping" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-zinc-100">Designing your costume…</h2>
              <p className="mt-2 text-sm text-zinc-500 max-w-sm">
                Our AI is crafting a unique Halloween costume from your materials.
                Generating visual render with DALL-E 3…
              </p>
            </div>
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-2 w-2 rounded-full bg-orange-500 animate-bounce"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Step: Result */}
        {step === "result" && generatedDesign && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-zinc-100">Your costume is ready! 🎃</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Here&apos;s your personalised sustainable Halloween costume design
              </p>
            </div>
            <CostumeCard
              design={generatedDesign}
              renderImageUrl={renderImageUrl}
              designId={designId}
            />
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                setStep("upload");
                setMaterials([]);
                setMeasurements({});
                setGeneratedDesign(null);
                setRenderImageUrl(null);
                setImageUrls([]);
                setError(null);
              }}
            >
              ← Start a new design
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
