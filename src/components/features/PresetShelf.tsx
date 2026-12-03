import Link from "next/link";
import { ALL_PRESETS, catalogFor } from "@/lib/make/catalog";
import { KIND_LABEL, type MakeKind } from "@/lib/make/kind";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/utils";

interface PresetShelfProps {
  /** Which kinds to show; both by default. */
  kinds?: MakeKind[];
  className?: string;
}

/** "Start from one of ours": our presets as starting points, each opening in the studio. */
export function PresetShelf({ kinds = ["costume", "knickknack"], className }: PresetShelfProps) {
  const presets = ALL_PRESETS.filter((p) => kinds.includes(p.kind));
  return (
    <div className={className}>
      <Label>Start from one of ours</Label>
      <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
        {presets.map((p) => (
          <li key={p.id}>
            <Link href={`/design?remix=${p.id}`} className="group block rounded-lg">
              {/* knick-knacks sit on a lower shelf: smaller than the figures, as on the work table, without an empty band above */}
              <span className={cn("flex items-end justify-center border-b border-line pb-2", p.kind === "costume" ? "h-40" : "h-28")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={catalogFor(p.kind).presetArt(p.id)}
                  alt=""
                  className="h-full w-auto max-w-full object-contain object-bottom transition-transform duration-200 group-hover:-translate-y-1"
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <span className="link-underline mt-3 block text-small text-ink group-hover:decoration-current">{p.name}</span>
              <span className="block text-caption text-ink-muted">{KIND_LABEL[p.kind].title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
