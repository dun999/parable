"use client";

import { useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { ArrowRight, Plus, RotateCw, X } from "lucide-react";
import type { IdentifiedMaterial } from "@/lib/types";
import { binColors, colorFromName } from "@/lib/make/colors";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { INPUT } from "@/components/ui/Field";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/utils";
import { artUrl } from "@/lib/art/url";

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
}

const MAX_PHOTOS = 10;

/** Only what changes a decision, said quietly: a worn material, or one that's little use. */
function quietTag(m: IdentifiedMaterial): string | null {
  if (m.condition !== "good") return m.condition;
  if (m.costumeUsefulness === "low") return "little use";
  return null;
}

export function MaterialTray({ photos, onPhotos, onScan, status, error, materials, onMaterials }: MaterialTrayProps) {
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
            "group relative isolate overflow-hidden rounded-lg border border-dashed bg-ground-raised transition-colors duration-150",
            photos.length ? "p-3 sm:p-4" : "cursor-pointer px-6 py-12",
            isDragActive ? "border-accent" : "border-line-strong hover:border-ink/60",
            busy && "cursor-progress",
          ),
        })}
      >
        <input {...getInputProps()} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={artUrl("/art/scene/bin.svg")} alt="" aria-hidden="true" className={cn("pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover object-center", photos.length ? "opacity-[0.06]" : "opacity-[0.14]")} />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_45%,transparent_15%,theme(colors.ground.raised)_80%)]" />

        {photos.length === 0 ? (
          <div className="text-center">
            <p className="text-lead-sm font-medium text-ink lg:text-lead">{isDragActive ? "Drop to add them" : "Drop photos of your recycling"}</p>
            <p className="mt-2 text-small text-ink-body">
              or <span className="text-ink underline decoration-ink/40 underline-offset-4">browse</span>. JPEG, PNG or WebP, up to {MAX_PHOTOS} photos.
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {photos.map((p) => (
              <div key={p.id} className="group/photo relative h-24 w-24 overflow-hidden rounded-lg bg-ground sm:h-28 sm:w-28">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt={p.file.name} className={cn("h-full w-full object-cover", busy && "brightness-75")} />
                {busy && <span className="pointer-events-none absolute inset-x-0 h-px animate-[scan_2.2s_ease-in-out_infinite] bg-ink" aria-hidden="true" />}
                {!busy && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removePhoto(p.id); }}
                    className="absolute right-0 top-0 grid h-10 w-10 place-items-center"
                    aria-label={`Remove ${p.file.name}`}
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-ground/90 text-ink transition-colors hover:bg-ink hover:text-ground">
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </button>
                )}
              </div>
            ))}
            {photos.length < MAX_PHOTOS && !busy && (
              <button type="button" onClick={open} className="grid h-24 w-24 place-items-center rounded-lg border border-line-strong text-ink-body transition-colors hover:border-ink/60 hover:text-ink sm:h-28 sm:w-28" aria-label="Add more photos">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {(dropError || error) && (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-danger" role="alert">
          {dropError ?? error}
          {error && status === "failed" && (
            <button type="button" onClick={onScan} className="inline-flex h-10 items-center gap-1.5 text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink">
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
            </button>
          )}
        </p>
      )}

      {photos.length > 0 && status !== "done" && (
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button onClick={onScan} disabled={busy}>
            {status === "uploading" ? `Uploading ${photos.length} photo${photos.length > 1 ? "s" : ""}…` : status === "reading" ? "Reading your photos…" : `Name what's in ${photos.length > 1 ? "these photos" : "this photo"}`}
            {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </Button>
          {status === "reading" && <span className="text-small text-ink-muted">This takes a few seconds.</span>}
        </div>
      )}
      {photos.length > 0 && status === "done" && (
        <Button variant="secondary" size="sm" onClick={onScan} className="mt-3">
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> Read the photos again
        </Button>
      )}

      {/* what was found, in place */}
      <div className="mt-8" aria-live="polite">
        <Label>
          {materials.length ? (
            <>
              {/* counts are data: lining sans figures, never Fell's old-style ones */}
              <span className="nums font-sans text-[15px] not-italic text-ink-body">{materials.length}</span> thing{materials.length > 1 ? "s" : ""} in your bin
            </>
          ) : (
            "Nothing in the bin yet"
          )}
        </Label>

        {materials.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {materials.map((m) => {
              const swatch = m.color.map(colorFromName).find(Boolean);
              const tag = quietTag(m);
              return (
                <li key={m.id}>
                  <Chip title={[m.texture !== "unknown" && m.texture, m.estimatedQuantity !== "some" && m.estimatedQuantity].filter(Boolean).join(", ") || undefined}>
                    <span className={cn("h-4 w-4 shrink-0 rounded-full border border-ink/25", !swatch && "bg-ink/15")} style={swatch ? { backgroundColor: swatch } : undefined} aria-hidden="true" />
                    <span>{m.name}</span>
                    {tag && <span className="text-caption text-ink-muted">{tag}</span>}
                    <button
                      type="button"
                      onClick={() => onMaterials(materials.filter((x) => x.id !== m.id))}
                      className="-ml-1 grid h-10 w-9 place-items-center rounded-r-lg text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink"
                      aria-label={`Remove ${m.name}`}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </Chip>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={addMaterial} className="mt-3 flex max-w-md items-center gap-2">
          <label htmlFor="add-material" className="sr-only">Add a material by name</label>
          <input
            id="add-material"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={80}
            placeholder={materials.length ? "Add something it missed" : "No photos? Type what you have"}
            className={cn(INPUT, "h-11 min-w-0 flex-1")}
          />
          <Button type="submit" variant="outline" disabled={!draft.trim()} className="w-11 px-0" aria-label="Add material">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>

        {colors.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Label as="span">Colours in your bin</Label>
            <span className="flex -space-x-1">
              {colors.map((c) => (
                <span key={c} className="h-6 w-6 rounded-full border-2 border-ground" style={{ backgroundColor: c }} title={c} />
              ))}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
