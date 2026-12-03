"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight, Brush, EyeOff, Printer, RotateCcw, Share2 } from "lucide-react";
import { DEFAULT_SIZE, type KnickknackSize } from "@/lib/knickknack/catalog";
import { type AnyLook, type CatalogPreset, catalogFor, findPreset } from "@/lib/make/catalog";
import { binColors } from "@/lib/make/colors";
import { assemblyFor, buildPlanFor, defaultLookFor, defaultSafetyFor } from "@/lib/make/design";
import { KIND_LABEL, type MakeKind, kindFromParam } from "@/lib/make/kind";
import { cloneLook, sameLook } from "@/lib/make/look";
import type { DesignResponse, IdentifiedMaterial, MeasurementsInput } from "@/lib/types";
import { cn, getSessionId, scrollBehavior } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";
import { Label } from "@/components/ui/Label";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StepNumber } from "@/components/ui/StepNumber";
import { FigurePreview } from "@/components/features/FigurePreview";
import { Customizer } from "./Customizer";
import { useLookHistory } from "./useLookHistory";
import { MaterialTray, type ScanStatus, type TrayPhoto } from "./MaterialTray";
import { MeasureFields } from "./MeasureFields";
import { SizeFields } from "./SizeFields";
import { WishField } from "./WishField";
import { DraftingFigure } from "./DraftingFigure";
import { BuildPlanView, type PlanItem } from "./BuildPlanView";
import { RenderPanel, type RenderStatus, paintLabel } from "./RenderPanel";

type AiDesign = DesignResponse;

/** The piece currently on the page. */
interface Draft {
  kind: MakeKind;
  source: "ai" | "remix";
  /** Someone else's public design, opened read-only from the gallery. */
  shared?: boolean;
  name: string;
  concept: string;
  ai: AiDesign | null;
  designId: string | null;
  /** Shared in the public gallery. Only a design the user owns can be. */
  inGallery: boolean;
  /** What "reset" goes back to: the AI's pick or the preset. */
  original: AnyLook;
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
  look: AnyLook | null;
  remaining: number | null;
}

/** Everything below the inputs, kept per mode so flipping Costume | Knick-knack loses nothing. */
interface ResultState {
  phase: Phase;
  draft: Draft | null;
  genError: ApiError | null;
  render: RenderState;
  save: "idle" | "saving" | "saved" | "failed";
  look: AnyLook;
}

const NO_RENDER: RenderState = { status: "idle", url: null, error: null, look: null, remaining: null };
const JSON_HEADERS = { "Content-Type": "application/json" };
const MAKE_OPTIONS = [
  { value: "costume" as const, label: "Costume" },
  { value: "knickknack" as const, label: "Knick-knack" },
];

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

/** The kind's presets as a row of small figures. */
function PresetStarter({ kind, onPick, className }: { kind: MakeKind; onPick: (p: CatalogPreset) => void; className?: string }) {
  const cat = catalogFor(kind);
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", className)}>
      <Label as="span">Start from one of ours</Label>
      <ul className="flex flex-wrap gap-1">
        {cat.presets.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="group flex h-16 items-end rounded-lg px-1.5 pb-1 transition-colors hover:bg-ink/[0.06]"
              aria-label={`Start from ${p.name}`}
              title={p.name}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cat.presetArt(p.id)} alt="" className="h-14 w-auto transition-[filter] duration-200 group-hover:brightness-125" loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StepHead({ n, id, title, sub }: { n: number; id: string; title: string; sub: string }) {
  return (
    <div className="mb-5">
      {/* the number sits inside the heading (aria-hidden), so the heading's edge is the grid's edge */}
      <h2 id={id} className="flex items-center gap-3 font-display text-h3-sm text-ink lg:text-h3">
        <StepNumber n={n} />
        {title}
      </h2>
      <p className="mt-2 max-w-md text-small text-ink-body">{sub}</p>
    </div>
  );
}

const freshResult = (kind: MakeKind): ResultState => ({ phase: "idle", draft: null, genError: null, render: NO_RENDER, save: "idle", look: defaultLookFor(kind) });

export function Studio() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [kind, setKindState] = useState<MakeKind>(() => findPreset(params.get("remix"))?.kind ?? kindFromParam(params.get("make")));
  const [photos, setPhotos] = useState<TrayPhoto[]>([]);
  const [scan, setScan] = useState<{ status: ScanStatus; error: string | null }>({ status: "idle", error: null });
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const [materials, setMaterials] = useState<IdentifiedMaterial[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementsInput>({});
  const [size, setSize] = useState<KnickknackSize>(DEFAULT_SIZE);
  const [wishes, setWishes] = useState<Record<MakeKind, string>>({ costume: "", knickknack: "" });
  const [phase, setPhase] = useState<Phase>("idle");
  const [genError, setGenError] = useState<ApiError | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [render, setRender] = useState<RenderState>(NO_RENDER);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [sheetError, setSheetError] = useState<string | null>(null);
  /** The design whose gallery status is changing, and the last error, kept per design. */
  const [sharing, setSharing] = useState<string | null>(null);
  const [shareError, setShareError] = useState<{ id: string; message: string } | null>(null);
  const { status: authStatus } = useSession();
  const { look, set: setLook, replace, undo, redo, canUndo, canRedo } = useLookHistory(defaultLookFor(kind));
  const lastSaved = useRef<AnyLook | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  const stash = useRef<Partial<Record<MakeKind, ResultState>>>({});
  const cat = catalogFor(kind);
  const label = KIND_LABEL[kind];

  const sid = () => getSessionId();

  // bring the result into view when it starts drafting or arrives
  useEffect(() => {
    if (phase === "drafting" || phase === "ready") {
      const id = window.requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" }));
      return () => window.cancelAnimationFrame(id);
    }
  }, [phase, draft?.designId, draft?.name]);

  // ── mode ────────────────────────────────────────────────────────────────
  const restore = useCallback((r: ResultState) => {
    setPhase(r.phase);
    setDraft(r.draft);
    setGenError(r.genError);
    setRender(r.render);
    setSave(r.save);
    replace(r.look);
    lastSaved.current = r.draft?.designId ? r.look : null;
    setSheetError(null);
  }, [replace]);

  const setKind = useCallback((next: MakeKind) => {
    // a draft in flight belongs to the mode that asked for it
    if (next === kind || phase === "drafting") return;
    // keep this mode's result so switching back finds it where it was left
    stash.current[kind] = { phase, draft, genError, render, save, look };
    restore(stash.current[next] ?? freshResult(next));
    setKindState(next);
    const q = new URLSearchParams(params.toString());
    q.delete("remix");
    q.delete("design");
    if (next === "costume") q.delete("make");
    else q.set("make", next);
    const query = q.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [kind, phase, draft, genError, render, save, look, restore, params, pathname, router]);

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
    const preferences = wishes[kind].trim() || undefined;
    const res = await api<{ design: AiDesign; designId: string }>("/api/generate", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        kind,
        materials,
        ...(kind === "costume" ? { measurements } : { size }),
        analysisId: analysisId ?? undefined,
        sessionId: sid(),
        preferences,
      }),
    });
    if (!res.data) {
      setGenError(res.error ?? { code: "UNKNOWN", message: "Something went wrong. Please try again." });
      setPhase("failed");
      return;
    }
    const d = res.data.design;
    const original = cloneLook(d.look);
    setDraft({ kind, source: "ai", name: d.costumeName, concept: d.concept, ai: d, designId: res.data.designId, inGallery: false, original });
    replace(original);
    lastSaved.current = original;
    setSave("saved");
    setRender(NO_RENDER);
    setSheetError(null);
    setPhase("ready");
  };

  const remix = useCallback(
    (p: CatalogPreset) => {
      const original = cloneLook(p.look);
      setDraft({ kind: p.kind, source: "remix", name: p.name, concept: p.tagline, ai: null, designId: null, inGallery: false, original });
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

  // /design?remix=<preset> starts from a preset of either kind and sets the mode
  const remixParam = params.get("remix");
  useEffect(() => {
    const p = findPreset(remixParam);
    if (!p) return;
    setKindState(p.kind);
    remix(p);
  }, [remixParam, remix]);

  // /design?design=<id> opens a saved design (yours, or a public one read-only)
  const designParam = params.get("design");
  useEffect(() => {
    if (!designParam) return;
    let alive = true;
    void (async () => {
      const res = await api<{
        id: string; kind: MakeKind; name: string; concept: string; components: AiDesign["components"]; assemblySteps: AiDesign["assemblySteps"];
        safetyNotes: string[]; wasteDivertedKg: number; estimatedTimeHours: number; difficultyLevel: AiDesign["difficultyLevel"];
        renderImageUrl: string | null; look: AnyLook; measurements: MeasurementsInput; size: KnickknackSize; owned: boolean; isPublic: boolean;
      }>(`/api/designs/${encodeURIComponent(designParam)}?sessionId=${encodeURIComponent(sid())}`, { method: "GET" });
      if (!alive) return;
      if (!res.data) {
        setGenError({ code: "NOT_FOUND", message: "That design couldn't be opened. It may be private to the person who made it." });
        setPhase("failed");
        return;
      }
      const d = res.data;
      const original = cloneLook(d.look);
      setKindState(d.kind);
      if (d.kind === "costume") setMeasurements(d.measurements);
      else setSize(d.size);
      const ai: AiDesign = {
        costumeName: d.name, concept: d.concept, components: d.components, assemblySteps: d.assemblySteps.map((s) => ({ ...s, tips: s.tips ?? [] })),
        safetyNotes: d.safetyNotes, wasteDivertedKg: d.wasteDivertedKg, estimatedTimeHours: d.estimatedTimeHours, difficultyLevel: d.difficultyLevel, renderPrompt: "", look: original,
      };
      setDraft({ kind: d.kind, source: "ai", shared: !d.owned, name: d.name, concept: d.concept, ai, designId: d.owned ? d.id : null, inGallery: d.isPublic, original });
      replace(original);
      lastSaved.current = original;
      setSave(d.owned ? "saved" : "idle");
      setRender(d.renderImageUrl ? { status: "done", url: d.renderImageUrl, error: null, look: original, remaining: null } : NO_RENDER);
      setPhase("ready");
    })();
    return () => { alive = false; };
  }, [designParam, replace]);

  // ── autosave the look on generated designs ─────────────────────────────
  const designId = draft?.designId ?? null;
  useEffect(() => {
    if (!designId || phase !== "ready" || draft?.kind !== kind) return;
    if (lastSaved.current && sameLook(lastSaved.current, look)) return;
    setSave("saving");
    const t = window.setTimeout(async () => {
      const res = await api<{ id: string }>(`/api/designs/${encodeURIComponent(designId)}`, {
        method: "PATCH",
        headers: JSON_HEADERS,
        body: JSON.stringify({ kind, look, sessionId: sid() }),
      });
      if (res.data) {
        lastSaved.current = look;
        setSave("saved");
      } else setSave("failed");
    }, 900);
    return () => window.clearTimeout(t);
  }, [look, designId, phase, kind, draft?.kind]);

  // ── render ──────────────────────────────────────────────────────────────
  const paint = async () => {
    const snapshot = look;
    setRender((r) => ({ ...r, status: "painting", error: null }));
    const res = await api<{ imageUrl: string; remaining: number }>("/api/render", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ kind, look: snapshot, sessionId: sid(), designId: designId ?? undefined }),
    });
    if (!res.data) {
      setRender((r) => ({ ...r, status: "failed", error: res.error?.message ?? "The painting didn't come out. Please try again." }));
      return;
    }
    setRender({ status: "done", url: res.data.imageUrl, error: null, look: snapshot, remaining: res.data.remaining });
    if (designId) lastSaved.current = snapshot; // the render route stores the look too
  };

  // ── derived plan ────────────────────────────────────────────────────────
  const sizing = useMemo(() => ({ measurements, size }), [measurements, size]);
  const palette = useMemo(() => binColors(materials), [materials]);
  const plan = useMemo(() => buildPlanFor(kind, look, sizing, materials), [kind, look, sizing, materials]);
  const partsChanged = !!draft && cat.slots.some((s) => look.parts[s] !== draft.original.parts[s]);
  const ai = draft?.source === "ai" && !partsChanged ? draft.ai : null;
  const components: PlanItem[] = ai ? ai.components : plan.components.map((c) => ({ ...c, inBin: materials.length ? c.inBin : undefined }));
  const steps = ai ? ai.assemblySteps : assemblyFor(kind, plan, sizing);
  const safety = ai && ai.safetyNotes.length ? ai.safetyNotes : defaultSafetyFor(kind);
  const stats = ai
    ? { hours: ai.estimatedTimeHours, difficulty: ai.difficultyLevel, kg: ai.wasteDivertedKg }
    : { hours: plan.hours, difficulty: plan.difficulty, kg: plan.wasteKg };
  const measured = kind === "costume" ? Object.values(measurements).some((v) => typeof v === "number") : size.heightCm !== undefined || size.preset !== DEFAULT_SIZE.preset;
  const planNote =
    draft?.source === "ai" && partsChanged
      ? "You've swapped parts, so the list now follows your mix instead of the original design."
      : !ai
        ? kind === "costume"
          ? measured
            ? "Every size below comes from your measurements."
            : "Sized for an average adult. Add your measurements above and every number updates."
          : measured
            ? "Every size below comes from the size you picked."
            : "Sized for a 20 cm shelf piece. Pick a size above and every number updates."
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
            kind,
            look,
            ...(kind === "costume" ? { measurements } : { size }),
            costumeName: (draft?.name ?? `My Parable ${label.one}`).slice(0, 80),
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

  // ── gallery ─────────────────────────────────────────────────────────────
  const setInGallery = async (inGallery: boolean) => {
    const id = designId;
    if (!id || sharing) return;
    setSharing(id);
    setShareError(null);
    const res = await api<{ id: string; isPublic: boolean }>(`/api/designs/${encodeURIComponent(id)}/share`, {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify({ isPublic: inGallery, sessionId: sid() }),
    });
    setSharing(null);
    if (!res.data) {
      setShareError({ id, message: res.error?.message ?? "Couldn't update the gallery. Please try again." });
      return;
    }
    const isPublic = res.data.isPublic === true;
    // the reply belongs to design `id`, which may no longer be the one on the page
    setDraft((d) => (d?.designId === id ? { ...d, inGallery: isPublic } : d));
  };

  const startOver = () => {
    setPhase("idle");
    setDraft(null);
    setRender(NO_RENDER);
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  };

  const canDesign = materials.length > 0 && phase !== "drafting";
  const showResult = phase !== "idle" && (!draft || draft.kind === kind);

  return (
    // overflow-x-clip, not overflow-hidden: hidden would make this div the scroll
    // container and silently disable the sticky figure and render panel below.
    <div className="relative isolate overflow-x-clip pb-20 pt-16 lg:pb-28">
      <Container className="pt-8 lg:pt-10">
        {/* ── page header: one line and one sentence ─────────────────────── */}
        <h1 className="font-display text-h2-sm text-ink lg:text-h2">The workshop</h1>
        <p className="mt-2 max-w-2xl text-body text-ink-body">
          Photograph your recycling, tell us {kind === "costume" ? "who's wearing it" : "where it's going"}, and get a {label.one} with every piece planned and sized.
        </p>

        {/* ── what are you making, and the presets for it ────────────────── */}
        <div className="mt-6 flex flex-col gap-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Label as="span" id="make-label">What are you making?</Label>
            <SegmentedControl label="What are you making?" value={kind} onChange={setKind} options={MAKE_OPTIONS} />
          </div>
          <PresetStarter kind={kind} onPick={remix} />
        </div>

        {/* ── the bin, and who or where it's for ─────────────────────────── */}
        <div className="mt-8 grid gap-14 lg:grid-cols-12 lg:gap-6">
          <section aria-labelledby="step-bin" className="lg:col-span-7">
            <StepHead n={1} id="step-bin" title="What's in the bin" sub="One photo is enough; a few angles help. Fix anything it gets wrong, or type things in by hand." />
            <MaterialTray
              photos={photos}
              onPhotos={setPhotos}
              onScan={() => void runScan()}
              status={scan.status}
              error={scan.error}
              materials={materials}
              onMaterials={setMaterials}
            />
          </section>
          <section aria-labelledby="step-who" className="lg:col-span-5 lg:pl-8">
            {kind === "costume" ? (
              <>
                <StepHead n={2} id="step-who" title="Who's wearing it" sub="Measurements size every piece in the cutting list." />
                <MeasureFields value={measurements} onChange={setMeasurements} />
              </>
            ) : (
              <>
                <StepHead n={2} id="step-who" title="Where it's going" sub="The size sets every measurement in the cutting list." />
                <SizeFields value={size} onChange={setSize} />
              </>
            )}
          </section>
        </div>

        {/* wishes and the button run under both steps, the full width of the page */}
        <div className="mt-14 lg:mt-12">
          <WishField kind={kind} value={wishes[kind]} onChange={(v) => setWishes((w) => ({ ...w, [kind]: v }))} />
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button onClick={() => void generate()} disabled={!canDesign}>
              {phase === "drafting" ? "Drafting…" : draft?.source === "ai" && !draft.shared && draft.kind === kind ? "Design another" : `Design my ${label.one}`}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <p className="text-caption text-ink-muted">
              {materials.length ? "It takes about ten seconds. Three free designs before you need an account." : "Scan or add at least one material first."}
            </p>
          </div>
        </div>
      </Container>

      {/* ── the result, in place ─────────────────────────────────────────── */}
      {showResult && (
        <section ref={resultRef} id="result" aria-labelledby="result-title" className="mt-24 scroll-mt-20 border-t border-line pt-16 lg:mt-32 lg:pt-20">
          <Container>
            {phase === "drafting" && (
              <div className="py-10">
                <DraftingFigure kind={kind} />
              </div>
            )}

            {phase === "failed" && genError && (
              <div className="mx-auto max-w-xl py-10 text-center" role="alert">
                <h2 id="result-title" className="font-display text-h3-sm text-ink lg:text-h3">
                  {genError.code === "LIMIT_REACHED" ? "That's your three free designs." : genError.code === "NOT_FOUND" ? "That design isn't here." : "We couldn't finish that design."}
                </h2>
                <p className="mt-3 text-small text-ink-body">
                  {genError.code === "LIMIT_REACHED" ? "Sign in to keep designing. Everything you've entered stays on this page." : genError.message}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {genError.code === "LIMIT_REACHED" ? (
                    <Button asChild>
                      <Link href={`/auth/signin?callbackUrl=${encodeURIComponent("/design")}`}>Sign in</Link>
                    </Button>
                  ) : genError.code !== "NOT_FOUND" ? (
                    <Button onClick={() => void generate()}>Try again</Button>
                  ) : null}
                </div>
                <PresetStarter kind={kind} onPick={remix} className="mt-10 justify-center" />
              </div>
            )}

            {phase === "ready" && draft && (
              <>
                <div className="flex items-center gap-3">
                  <StepNumber n={3} />
                  <Label as="span">{draft.shared ? "From the gallery" : draft.source === "ai" ? `Your ${label.one}` : "Your remix"}</Label>
                </div>
                <div className="mt-3 grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-6">
                  <div className="lg:col-span-7">
                    <Heading level={2} id="result-title">{draft.name}</Heading>
                    <p className="mt-4 max-w-2xl text-lead-sm text-ink-body lg:text-lead">{draft.concept}</p>
                  </div>
                  <dl className="nums flex flex-wrap gap-x-8 gap-y-4 lg:col-span-5 lg:justify-end">
                    {[
                      { k: "Build", v: `${stats.hours} h` },
                      { k: "Difficulty", v: stats.difficulty.charAt(0).toUpperCase() + stats.difficulty.slice(1) },
                      { k: "Kept from landfill", v: `${stats.kg.toFixed(2)} kg`, tone: "text-sage" },
                    ].map((s) => (
                      <div key={s.k}>
                        <dt className="text-caption text-ink-muted">{s.k}</dt>
                        <dd className={cn("mt-1 text-lead-sm font-medium text-ink", s.tone)}>{s.v}</dd>
                      </div>
                    ))}
                    {draft.designId && (
                      <div aria-live="polite">
                        <dt className="text-caption text-ink-muted">Status</dt>
                        <dd className="mt-1 text-lead-sm font-medium text-ink">{save === "saving" ? "Saving…" : save === "failed" ? "Not saved yet" : "Saved"}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="mt-14">
                  <Customizer kind={kind} look={look} onChange={setLook} binColors={palette} original={draft.original} history={historyCtl} />
                </div>

                <div className="mt-20 grid gap-16 lg:grid-cols-12 lg:gap-6">
                  <div className="lg:col-span-7">
                    <BuildPlanView kind={kind} components={components} steps={steps} safety={safety} note={planNote} />
                  </div>
                  <div className="lg:sticky lg:top-24 lg:col-span-5 lg:self-start lg:pl-8">
                    <RenderPanel
                      kind={kind}
                      look={look}
                      status={render.status}
                      imageUrl={render.url}
                      error={render.error}
                      stale={!!render.look && !sameLook(render.look, look)}
                      remaining={render.remaining}
                      costumeName={draft.name}
                      onRender={() => void paint()}
                    />
                  </div>
                </div>

                <div className="mt-16 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-8">
                  <Button variant="outline" onClick={() => void printSheet()}>
                    <Printer className="h-4 w-4" aria-hidden="true" /> Print the cutting sheet
                  </Button>
                  {/* sharing needs an account, so every public design has someone who can take it down */}
                  {draft.designId && authStatus === "authenticated" && (
                    <>
                      <Button variant="outline" onClick={() => void setInGallery(!draft.inGallery)} disabled={sharing === draft.designId}>
                        {draft.inGallery ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Share2 className="h-4 w-4" aria-hidden="true" />}
                        {sharing === draft.designId
                          ? draft.inGallery ? "Taking it out…" : "Sharing…"
                          : draft.inGallery ? "Take it out of the gallery" : "Share in the gallery"}
                      </Button>
                      {draft.inGallery && (
                        <Link href="/gallery" className="link-underline text-small text-ink-body hover:text-ink">
                          See it in the gallery
                        </Link>
                      )}
                    </>
                  )}
                  {draft.designId && authStatus === "unauthenticated" && (
                    <Button asChild variant="outline">
                      <Link href={`/auth/signin?callbackUrl=${encodeURIComponent(`/design?design=${draft.designId}`)}`}>
                        <Share2 className="h-4 w-4" aria-hidden="true" /> Sign in to share it
                      </Link>
                    </Button>
                  )}
                  <Button variant="secondary" onClick={startOver}>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start a new {label.one}
                  </Button>
                  {sheetError && <p className="w-full text-small text-danger" role="alert">{sheetError}</p>}
                  {shareError && shareError.id === draft.designId && (
                    <p className="w-full text-small text-danger" role="alert">{shareError.message}</p>
                  )}
                </div>
              </>
            )}
          </Container>

          {/* phones: the painting stays one tap away while the plan scrolls past */}
          {phase === "ready" && draft && (
            <div className="sticky bottom-0 z-30 mt-12 border-t border-line bg-ground lg:hidden">
              <Container className="flex items-center gap-3 py-2.5">
                <FigurePreview kind={kind} look={look} base={false} className={kind === "costume" ? "h-12 shrink-0" : "h-11 shrink-0"} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-small text-ink">{draft.name}</p>
                  <p className="text-caption text-ink-muted">{render.status === "painting" ? "Painting…" : render.url ? "Painted" : "Not painted yet"}</p>
                </div>
                <Button
                  onClick={() => {
                    // paint, and bring the panel up so the painting arrives in view
                    document.getElementById("painting")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
                    void paint();
                  }}
                  disabled={render.status === "painting"}
                >
                  <Brush className="h-4 w-4" aria-hidden="true" /> {paintLabel(render.status, !!render.url)}
                </Button>
              </Container>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
