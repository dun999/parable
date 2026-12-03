"use client";

import { useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Plus, RotateCw, X } from "lucide-react";
import type { IdentifiedMaterial } from "@/lib/types";
import { binColors, colorFromName } from "@/lib/costume/look";
import { cn } from "@/lib/utils";

export interface TrayPhoto {
  id: string;
  file: File;
  preview: string;
}

export type ScanStatus = "idle" | "uploading" | "reading" | "done" | "failed";

interface MaterialTrayProps {
  photos: TrayPhoto[];
  onPhotos: (photos: TrayPhoto[]) => void;
  onScan: () => void;
  status: ScanStatus;
  error: string | null;
  materials: IdentifiedMaterial[];
  onMaterials: (materials: IdentifiedMaterial[]) => void;
  visionName?: string;
}

const MAX_PHOTOS = 10;
const TONE = { high: "bg-moss-light", medium: "bg-amber-300", low: "bg-bone-faint" } as const;

export function MaterialTray({ photos, onPhotos, onScan, status, error, materials, onMaterials, visionName = "Vision model" }: MaterialTrayProps) {
  const [dropError, setDropError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const busy = status === "uploading" || status === "reading";

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: { "image/jpeg": [], "image/png": [], "image/webp": [] },
    maxSize: 10 * 1024 * 1024,
    disabled: busy,
    noClick: photos.length > 0,
    onDrop: (accepted) => {
      setDropError(null);
      const room = MAX_PHOTOS - photos.length;
      if (accepted.length > room) setDropError(`Up to ${MAX_PHOTOS} photos. We kept the first ${Math.max(room, 0)}.`);
      const next = accepted.slice(0, Math.max(room, 0)).map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file) }));
      if (next.length) onPhotos([...photos, ...next]);
    },
    onDropRejected: (rejected) => {
      const code = rejected[0]?.errors[0]?.code;
      setDropError(code === "file-too-large" ? "That photo is over 10 MB." : code === "file-invalid-type" ? "Use JPEG, PNG or WebP photos." : "That file couldn't be added.");
    },
  });

  // release object URLs when the tray unmounts
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  const removePhoto = (id: string) => {
    const target = photos.find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.preview);
    onPhotos(photos.filter((p) => p.id !== id));
  };

  const addMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.trim().slice(0, 80);
    if (!name) return;
    onMaterials([
      ...materials,
      { id: `manual-${crypto.randomUUID()}`, name, color: [name], texture: "unknown", estimatedQuantity: "some", condition: "good", costumeUsefulness: "medium", suggestedUses: [] },
    ]);
    setDraft("");
  };

  const colors = binColors(materials);

  return (
    <div>
      {/* drop zone: the bin itself, faintly engraved behind the prompt */}
      <div
        {...getRootProps({
          "aria-label": "Upload material photos",
          className: cn(
            "group relative isolate overflow-hidden rounded-[32px] bg-[#0e0d14] outline-none transition-[box-shadow,background-color] duration-300",
            photos.length ? "p-4 sm:p-5" : "cursor-pointer px-6 py-14 sm:py-20",
            isDragActive ? "shadow-[inset_0_0_0_2px_rgba(249,115,22,0.55),0_0_60px_-20px_rgba(249,115,22,0.6)]" : "hover:bg-[#11101a]",
            busy && "cursor-progress",
          ),
        })}
      >
        <input {...getInputProps()} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/scene/bin.svg" alt="" aria-hidden="true" className={cn("pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover object-center transition-opacity duration-500", photos.length ? "opacity-[0.07]" : "opacity-[0.16] group-hover:opacity-[0.22]")} />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_40%,transparent_20%,#0e0d14_85%)]" />

        {photos.length === 0 ? (
          <div className="text-center">
            <p className="font-display text-3xl text-paper sm:text-4xl">{isDragActive ? "Let go, we've got it." : "Drop photos of your bin"}</p>
            <p className="mt-3 text-sm text-bone-muted">
              or <span className="text-ember underline decoration-ember/40 underline-offset-4">browse</span> · JPEG, PNG or WebP · up to {MAX_PHOTOS}
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {photos.map((p) => (
              <div key={p.id} className="group/photo relative h-24 w-24 overflow-hidden rounded-2xl bg-night sm:h-28 sm:w-28">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt={p.file.name} className={cn("h-full w-full object-cover transition", busy && "brightness-75")} />
                {busy && (
                  <span className="pointer-events-none absolute inset-x-0 h-px animate-[scan_2.2s_ease-in-out_infinite] bg-ember shadow-[0_0_14px_3px_rgba(249,115,22,0.7)]" aria-hidden="true" />
                )}
                {!busy && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removePhoto(p.id); }}
                    className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-night/80 text-paper opacity-100 backdrop-blur transition hover:bg-ember hover:text-night sm:opacity-0 sm:group-hover/photo:opacity-100 sm:focus-visible:opacity-100"
                    aria-label={`Remove ${p.file.name}`}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
            {photos.length < MAX_PHOTOS && !busy && (
              <button type="button" onClick={open} className="grid h-24 w-24 place-items-center rounded-2xl bg-paper/[0.04] text-bone-muted transition hover:bg-paper/[0.08] hover:text-paper sm:h-28 sm:w-28" aria-label="Add more photos">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {(dropError || error) && (
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#f0a58a]" role="alert">
          {dropError ?? error}
          {error && status === "failed" && (
            <button type="button" onClick={onScan} className="inline-flex items-center gap-1.5 text-paper underline decoration-paper/30 underline-offset-4 hover:decoration-paper">
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
            </button>
          )}
        </p>
      )}

      {photos.length > 0 && status !== "done" && (
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onScan}
            disabled={busy}
            className="group inline-flex items-center gap-2.5 rounded-full bg-ember px-6 py-3 text-sm font-semibold text-night shadow-[0_0_40px_-12px_rgba(249,115,22,0.9)] transition hover:bg-ember-light active:scale-[0.98] disabled:cursor-progress disabled:opacity-80"
          >
            {status === "uploading" ? `Uploading ${photos.length} photo${photos.length > 1 ? "s" : ""}…` : status === "reading" ? "Reading your photos…" : `Name what's in ${photos.length > 1 ? "these photos" : "this photo"}`}
            {!busy && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />}
          </button>
          {status === "reading" && <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-faint">{visionName} · a few seconds</span>}
        </div>
      )}
      {photos.length > 0 && status === "done" && (
        <button type="button" onClick={onScan} className="mt-4 inline-flex items-center gap-1.5 text-sm text-bone-muted transition hover:text-paper">
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> Read the photos again
        </button>
      )}

      {/* what was found, in place */}
      <div className="mt-10" aria-live="polite">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-bone-faint">
            {materials.length ? `${materials.length} thing${materials.length > 1 ? "s" : ""} in your bin` : "Nothing in the bin yet"}
          </p>
          {materials.length > 0 && (
            <span className="hidden items-center gap-3 text-[11px] text-bone-faint sm:flex" aria-hidden="true">
              {(["high", "medium", "low"] as const).map((u) => (
                <span key={u} className="flex items-center gap-1.5"><span className={cn("h-1.5 w-1.5 rounded-full", TONE[u])} />{u}</span>
              ))}
            </span>
          )}
        </div>

        <ul className="mt-4 flex flex-wrap gap-2">
          <AnimatePresence initial={false}>
            {materials.map((m, i) => {
              const swatch = m.color.map(colorFromName).find(Boolean);
              return (
                <motion.li
                  key={m.id}
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: Math.min(i, 12) * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
                  className="group/chip inline-flex items-center gap-2 rounded-full bg-paper/[0.06] py-1.5 pl-2 pr-1.5 text-sm text-paper"
                  title={[m.texture !== "unknown" && m.texture, m.estimatedQuantity !== "some" && m.estimatedQuantity].filter(Boolean).join(" · ") || undefined}
                >
                  <span className="relative grid h-5 w-5 place-items-center rounded-full" style={{ backgroundColor: swatch ?? "#3b3848" }} aria-hidden="true">
                    <span className={cn("absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-[#1a1922]", TONE[m.costumeUsefulness])} />
                  </span>
                  <span>{m.name}</span>
                  <span className="font-mono text-[10px] text-bone-faint">{m.condition}</span>
                  <button
                    type="button"
                    onClick={() => onMaterials(materials.filter((x) => x.id !== m.id))}
                    className="grid h-6 w-6 place-items-center rounded-full text-bone-faint transition hover:bg-paper/10 hover:text-paper"
                    aria-label={`Remove ${m.name}`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        <form onSubmit={addMaterial} className="mt-4 flex max-w-md items-center gap-2 rounded-full bg-paper/[0.04] py-1 pl-4 pr-1 transition focus-within:bg-paper/[0.07]">
          <label htmlFor="add-material" className="sr-only">Add a material by name</label>
          <input
            id="add-material"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={80}
            placeholder={materials.length ? "Add something it missed" : "No photos? Type what you have, e.g. egg carton"}
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-paper placeholder:text-bone-faint focus:outline-none"
          />
          <button type="submit" disabled={!draft.trim()} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper/[0.08] text-paper transition hover:bg-paper/[0.16] disabled:opacity-30" aria-label="Add material">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        {colors.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-bone-faint">Colours in your bin</span>
            <span className="flex -space-x-1.5">
              {colors.map((c) => (
                <span key={c} className="h-6 w-6 rounded-full ring-2 ring-night" style={{ backgroundColor: c, boxShadow: "inset 0 -3px 6px rgba(0,0,0,.35)" }} title={c} />
              ))}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
