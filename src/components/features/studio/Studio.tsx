"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowRight, Printer, RotateCcw } from "lucide-react";
import { PRESETS, PRESET_BY_ID, SLOTS, type CostumeId, type CostumeLook } from "@/lib/costume/catalog";
import { DEFAULT_SAFETY, assemblyFromPlan, binColors, buildPlan, cloneLook, sameLook } from "@/lib/costume/look";
import type { CostumeDesignResponse, IdentifiedMaterial, MeasurementsInput } from "@/lib/types";
import { cn, getSessionId } from "@/lib/utils";
import { Customizer } from "./Customizer";
import { useLookHistory } from "./useLookHistory";
import { MaterialTray, type ScanStatus, type TrayPhoto } from "./MaterialTray";
import { MeasureFields } from "./MeasureFields";
import { DraftingFigure } from "./DraftingFigure";
import { BuildPlanView, type PlanItem } from "./BuildPlanView";
import { RenderPanel, type RenderStatus } from "./RenderPanel";

type AiDesign = CostumeDesignResponse & { look: CostumeLook };

/** The costume currently on the page. */
interface Draft {
  source: "ai" | "remix";
  name: string;
  concept: string;
  ai: AiDesign | null;
  designId: string | null;
  /** What "reset" goes back to: the AI's pick or the preset. */
  original: CostumeLook;
}

type Phase = "idle" | "drafting" | "ready" | "failed";

interface ApiError {
  code: string;
  message: string;
}

interface RenderState {
  status: RenderStatus;
  url: string | null;
  error: string | null;
  look: CostumeLook | null;
  remaining: number | null;
}

const NO_RENDER: RenderState = { status: "idle", url: null, error: null, look: null, remaining: null };
const JSON_HEADERS = { "Content-Type": "application/json" };

async function api<T>(url: string, init: RequestInit): Promise<{ data?: T; error?: ApiError }> {
  try {
    const res = await fetch(url, init);
    const json = (await res.json().catch(() => ({}))) as { data?: T; error?: ApiError };
    if (!res.ok || json.error || json.data === undefined) {
      return { error: json.error ?? { code: `HTTP_${res.status}`, message: "Something went wrong. Please try again." } };
    }
    return { data: json.data };
  } catch {
    return { error: { code: "NETWORK", message: "Couldn't reach Parable. Check your connection and try again." } };
  }
}

const shortName = (id: CostumeId) => ({ boxbot: "Boxbot", knight: "Knight", witch: "Witch", scarecrow: "Scarecrow" })[id];

function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("font-mono text-[11px] uppercase tracking-[0.3em] text-bone-faint", className)}>{children}</p>;
}

function StepHead({ n, title, sub }: { n: string; title: string; sub: string }) {
  return (
    <div className="mb-8">
      <p className="font-display text-4xl italic leading-none text-ember/90">{n}</p>
      <h2 className="mt-3 font-display text-4xl leading-[1.02] text-paper md:text-5xl">{title}</h2>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-bone-muted">{sub}</p>
    </div>
  );
}

function PresetStarter({ onPick, className }: { onPick: (id: CostumeId) => void; className?: string }) {
  return (
    <div className={className}>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-bone-faint">No bin handy? Start from one of ours</p>
      <div className="-mx-2 mt-3 flex flex-wrap">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p.id)}
            className="group flex flex-col items-center rounded-2xl px-2.5 pb-2 pt-1 transition-colors hover:bg-paper/[0.05]"
            aria-label={`Start from ${p.name}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/art/figure/${p.id}.svg`} alt="" className="h-24 w-auto transition-transform duration-300 group-hover:-translate-y-1" loading="lazy" decoding="async" />
            <span className="mt-1 text-[11px] text-bone-muted transition-colors group-hover:text-paper">{shortName(p.id)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export interface StudioModels {
  vision: string;
  text: string;
  image: string;
}

export function Studio({ models }: { models: StudioModels }) {
  const params = useSearchParams();
  const [photos, setPhotos] = useState<TrayPhoto[]>([]);
  const [scan, setScan] = useState<{ status: ScanStatus; error: string | null }>({ status: "idle", error: null });
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const [materials, setMaterials] = useState<IdentifiedMaterial[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementsInput>({});
  const [wishes, setWishes] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [genError, setGenError] = useState<ApiError | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [render, setRender] = useState<RenderState>(NO_RENDER);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [sheetError, setSheetError] = useState<string | null>(null);
  const { look, set: setLook, replace, undo, redo, canUndo, canRedo } = useLookHistory(PRESETS[0]!.look);
  const lastSaved = useRef<CostumeLook | null>(null);
  const costumeRef = useRef<HTMLElement>(null);

  const sid = () => getSessionId();

  // bring the costume into view when it starts drafting or arrives
  useEffect(() => {
    if (phase === "drafting" || phase === "ready") {
      const id = window.requestAnimationFrame(() => costumeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      return () => window.cancelAnimationFrame(id);
    }
  }, [phase, draft?.designId, draft?.name]);

  // ── scan ────────────────────────────────────────────────────────────────
  const runScan = useCallback(async () => {
    if (!photos.length) return;
    setScan({ status: "uploading", error: null });
    const form = new FormData();
    photos.forEach((p) => form.append("files", p.file));
    const up = await api<{ url: string }[]>("/api/upload", { method: "POST", body: form });
    if (!up.data) {
      setScan({ status: "failed", error: up.error?.message ?? "Upload failed." });
      return;
    }
    setScan({ status: "reading", error: null });
    const res = await api<{ materials: IdentifiedMaterial[]; analysisId: string }>("/api/analyze", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ imageUrls: up.data.map((d) => d.url), sessionId: sid() }),
    });
    if (!res.data) {
      setScan({ status: "failed", error: "We couldn't read those photos. Try again, or type what you have below." });
      return;
    }
    const found = res.data.materials;
    setAnalysisId(res.data.analysisId);
    // a new scan replaces the last one; anything typed by hand stays
    setMaterials((cur) => [...found, ...cur.filter((m) => m.id.startsWith("manual-"))]);
    setScan(
      found.length
        ? { status: "done", error: null }
        : { status: "failed", error: "Nothing usable showed up. Try a brighter photo with things spread out, or type what you have below." },
    );
  }, [photos]);

  // ── design ──────────────────────────────────────────────────────────────
  const generate = async () => {
    if (!materials.length || phase === "drafting") return;
    setPhase("drafting");
    setGenError(null);
    const res = await api<{ design: AiDesign; designId: string }>("/api/generate", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        materials,
        measurements,
        analysisId: analysisId ?? undefined,
        sessionId: sid(),
        preferences: wishes.trim() || undefined,
      }),
    });
    if (!res.data) {
      setGenError(res.error ?? { code: "UNKNOWN", message: "Something went wrong. Please try again." });
      setPhase("failed");
      return;
    }
    const d = res.data.design;
    const original = cloneLook(d.look);
    setDraft({ source: "ai", name: d.costumeName, concept: d.concept, ai: d, designId: res.data.designId, original });
    replace(original);
    lastSaved.current = original;
    setSave("saved");
    setRender(NO_RENDER);
    setSheetError(null);
    setPhase("ready");
  };

  const remix = useCallback(
    (id: CostumeId) => {
      const p = PRESET_BY_ID[id];
      const original = cloneLook(p.look);
      setDraft({ source: "remix", name: p.name, concept: p.tagline, ai: null, designId: null, original });
      replace(original);
      lastSaved.current = null;
      setSave("idle");
      setRender(NO_RENDER);
      setGenError(null);
      setSheetError(null);
      setPhase("ready");
    },
    [replace],
  );

  // /design?remix=knight starts from a preset (the hero's "Remix this one")
  const remixParam = params.get("remix");
  useEffect(() => {
    if (remixParam && remixParam in PRESET_BY_ID) remix(remixParam as CostumeId);
  }, [remixParam, remix]);

  // ── autosave the look on generated designs ─────────────────────────────
  const designId = draft?.designId ?? null;
  useEffect(() => {
    if (!designId || phase !== "ready") return;
    if (lastSaved.current && sameLook(lastSaved.current, look)) return;
    setSave("saving");
    const t = window.setTimeout(async () => {
      const res = await api<{ id: string }>(`/api/designs/${encodeURIComponent(designId)}`, {
        method: "PATCH",
        headers: JSON_HEADERS,
        body: JSON.stringify({ look, sessionId: sid() }),
      });
      if (res.data) {
        lastSaved.current = look;
        setSave("saved");
      } else setSave("failed");
    }, 900);
    return () => window.clearTimeout(t);
  }, [look, designId, phase]);

  // ── render ──────────────────────────────────────────────────────────────
  const paint = async () => {
    const snapshot = look;
    setRender((r) => ({ ...r, status: "painting", error: null }));
    const res = await api<{ imageUrl: string; remaining: number }>("/api/render", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ look: snapshot, sessionId: sid(), designId: designId ?? undefined }),
    });
    if (!res.data) {
      setRender((r) => ({ ...r, status: "failed", error: res.error?.message ?? "The painting didn't come out. Please try again." }));
      return;
    }
    setRender({ status: "done", url: res.data.imageUrl, error: null, look: snapshot, remaining: res.data.remaining });
    if (designId) lastSaved.current = snapshot; // the render route stores the look too
  };

  // ── derived plan ────────────────────────────────────────────────────────
  const palette = useMemo(() => binColors(materials), [materials]);
  const plan = useMemo(() => buildPlan(look, measurements, materials), [look, measurements, materials]);
  const partsChanged = !!draft && SLOTS.some((s) => look.parts[s] !== draft.original.parts[s]);
  const ai = draft?.source === "ai" && !partsChanged ? draft.ai : null;
  const components: PlanItem[] = ai
    ? ai.components
    : plan.components.map((c) => ({ ...c, inBin: materials.length ? c.inBin : undefined }));
  const steps = ai ? ai.assemblySteps : assemblyFromPlan(plan);
  const safety = ai && ai.safetyNotes.length ? ai.safetyNotes : DEFAULT_SAFETY;
  const stats = ai
    ? { hours: ai.estimatedTimeHours, difficulty: ai.difficultyLevel, kg: ai.wasteDivertedKg }
    : { hours: plan.hours, difficulty: plan.difficulty, kg: plan.wasteKg };
  const measured = Object.values(measurements).some((v) => typeof v === "number");
  const planNote =
    draft?.source === "ai" && partsChanged
      ? "You've swapped parts, so the list now follows your mix instead of the original design."
      : !ai
        ? measured
          ? "Every size below comes from your measurements."
          : "Sized for an average adult. Add your measurements above and every number updates."
        : null;
  const historyCtl = useMemo(() => ({ undo, redo, canUndo, canRedo }), [undo, redo, canUndo, canRedo]);

  // ── cutting sheet ──────────────────────────────────────────────────────
  const printSheet = async () => {
    setSheetError(null);
    const win = window.open("", "_blank");
    let url: string;
    if (ai && designId) {
      url = `/api/patterns/${encodeURIComponent(designId)}`;
    } else {
      try {
        const res = await fetch("/api/patterns", {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({
            look,
            measurements,
            costumeName: (draft?.name ?? "My Parable costume").slice(0, 80),
            materials: materials.slice(0, 60).map((m) => ({ name: m.name.slice(0, 120) })),
          }),
        });
        if (!res.ok) throw new Error(String(res.status));
        url = URL.createObjectURL(new Blob([await res.text()], { type: "text/html" }));
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch {
        win?.close();
        setSheetError("Couldn't build the cutting sheet. Please try again.");
        return;
      }
    }
    if (win) win.location.href = url;
    else {
      const a = document.createElement("a");
      a.href = url;
      a.download = "parable-pattern.html";
      a.click();
    }
  };

  const startOver = () => {
    setPhase("idle");
    setDraft(null);
    setRender(NO_RENDER);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const canDesign = materials.length > 0 && phase !== "drafting";

  return (
    // overflow-x-clip, not overflow-hidden: hidden would make this div the scroll
    // container and silently disable the sticky figure and render panel below.
    <div className="relative isolate overflow-x-clip">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] bg-[radial-gradient(ellipse_60%_55%_at_75%_0%,rgba(109,58,140,0.2),transparent_70%)]" />

      {/* ── intro ─────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-[1280px] px-5 pt-32 md:px-10 md:pt-40">
        <Eyebrow>The workshop</Eyebrow>
        <h1 className="mt-5 max-w-4xl font-display text-[3.2rem] leading-[0.95] text-paper sm:text-7xl xl:text-[5.4rem]">
          Tip out <em className="text-ember">the bin.</em>
        </h1>
        <div className="mt-8 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-xl text-base leading-relaxed text-bone-soft md:text-lg">
            Photograph what you&apos;ve got. Parable names every material, sizes a costume to you, then hands you the
            parts to swap and repaint until it&apos;s yours.
          </p>
          <PresetStarter onPick={remix} />
        </div>
      </section>

      {/* ── the bin and the wearer, side by side ─────────────────────────── */}
      <section className="mx-auto mt-20 grid max-w-[1280px] gap-20 px-5 md:px-10 lg:mt-28 lg:grid-cols-[1.12fr_0.88fr] lg:gap-20">
        <div>
          <StepHead n="i." title="What's in the bin" sub="One photo is enough; a few angles help. Fix anything it gets wrong, or type things in by hand." />
          <MaterialTray
            photos={photos}
            onPhotos={setPhotos}
            onScan={() => void runScan()}
            status={scan.status}
            error={scan.error}
            materials={materials}
            onMaterials={setMaterials}
            visionName={models.vision}
          />
        </div>
        <div>
          <StepHead n="ii." title="Who's wearing it" sub="Measurements size every piece in the cutting list. Wishes steer the design." />
          <MeasureFields value={measurements} onChange={setMeasurements} wishes={wishes} onWishes={setWishes} />
          <div className="mt-12">
            <button
              type="button"
              onClick={() => void generate()}
              disabled={!canDesign}
              className="group inline-flex items-center gap-3 rounded-full bg-ember px-7 py-4 text-base font-semibold text-night shadow-[0_0_50px_-12px_rgba(249,115,22,0.9)] transition hover:bg-ember-light active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-paper/10 disabled:text-bone-faint disabled:shadow-none"
            >
              {phase === "drafting" ? "Drafting…" : draft?.source === "ai" ? "Design another" : "Design my costume"}
              <ArrowRight className="h-4 w-4 transition-transform group-enabled:group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
            <p className="mt-3 text-xs text-bone-faint">
              {materials.length ? `${models.text} drafts it in about ten seconds. Three free designs before you need an account.` : "Scan or add at least one material first."}
            </p>
          </div>
        </div>
      </section>

      {/* ── the costume, in place ────────────────────────────────────────── */}
      {phase !== "idle" && (
        <section ref={costumeRef} id="costume" className="mx-auto max-w-[1280px] scroll-mt-16 px-5 pb-32 pt-28 md:px-10 md:pt-40">
          {phase === "drafting" && (
            <div className="py-10">
              <DraftingFigure />
            </div>
          )}

          {phase === "failed" && genError && (
            <div className="mx-auto max-w-xl py-10 text-center" role="alert">
              <p className="font-display text-4xl text-paper">
                {genError.code === "LIMIT_REACHED" ? "That's your three free designs." : "The pattern tore."}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-bone-muted">
                {genError.code === "LIMIT_REACHED"
                  ? "Sign in to keep designing. Everything you've entered stays on this page."
                  : genError.message}
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {genError.code === "LIMIT_REACHED" ? (
                  <button type="button" onClick={() => void signIn()} className="rounded-full bg-ember px-6 py-3 text-sm font-semibold text-night transition hover:bg-ember-light">
                    Sign in
                  </button>
                ) : (
                  <button type="button" onClick={() => void generate()} className="rounded-full bg-ember px-6 py-3 text-sm font-semibold text-night transition hover:bg-ember-light">
                    Try again
                  </button>
                )}
              </div>
              <PresetStarter onPick={remix} className="mt-14 flex flex-col items-center" />
            </div>
          )}

          {phase === "ready" && draft && (
            <>
              <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                <div className="max-w-3xl">
                  <Eyebrow className="text-ember">{draft.source === "ai" ? "iii. Your costume" : "iii. Your remix"}</Eyebrow>
                  <h2 className="mt-5 font-display text-5xl leading-[0.95] text-paper md:text-7xl">{draft.name}</h2>
                  <p className="mt-6 max-w-2xl text-base leading-relaxed text-bone-soft md:text-lg">{draft.concept}</p>
                </div>
                <dl className="flex gap-10">
                  {[
                    { k: "Build", v: `${stats.hours} h` },
                    { k: "Difficulty", v: stats.difficulty.charAt(0).toUpperCase() + stats.difficulty.slice(1) },
                    { k: "Kept from landfill", v: `${stats.kg.toFixed(2)} kg`, tone: "text-moss-light" },
                  ].map((s) => (
                    <div key={s.k}>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.22em] text-bone-faint">{s.k}</dt>
                      <dd className={cn("mt-1.5 font-display text-3xl text-paper", s.tone)}>{s.v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              {draft.designId && (
                <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.22em] text-bone-faint" aria-live="polite">
                  {save === "saving" ? "Saving…" : save === "failed" ? "Not saved yet. We'll keep trying as you edit." : "Saved"}
                </p>
              )}

              <div className="mt-16">
                <Customizer look={look} onChange={(l) => setLook(l as CostumeLook)} binColors={palette} original={draft.original} history={historyCtl} />
              </div>

              <div className="mt-32 grid gap-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-20">
                <BuildPlanView components={components} steps={steps} safety={safety} note={planNote} />
                <div className="lg:sticky lg:top-24 lg:self-start">
                  <RenderPanel
                    look={look}
                    status={render.status}
                    imageUrl={render.url}
                    error={render.error}
                    stale={!!render.look && !sameLook(render.look, look)}
                    remaining={render.remaining}
                    costumeName={draft.name}
                    modelName={models.image}
                    onRender={() => void paint()}
                  />
                </div>
              </div>

              <div className="mt-24 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void printSheet()}
                  className="inline-flex items-center gap-2.5 rounded-full bg-paper px-6 py-3 text-sm font-semibold text-night transition hover:bg-white active:scale-[0.98]"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" /> Print the cutting sheet
                </button>
                <button type="button" onClick={startOver} className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm text-bone-muted transition hover:text-paper">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start a new costume
                </button>
                {sheetError && <p className="w-full text-sm text-[#f0a58a]" role="alert">{sheetError}</p>}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
