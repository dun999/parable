import Link from "next/link";
import { KIND_LABEL } from "@/lib/make/kind";
import type { DesignCardData } from "@/lib/make/saved";
import { Label } from "@/components/ui/Label";
import { cn, formatDuration, formatWaste } from "@/lib/utils";
import { FigurePreview } from "./FigurePreview";

interface DesignCardProps {
  design: DesignCardData;
  /** Heading level of the card title in the page outline. */
  as?: "h2" | "h3";
}

/** A saved design: its painting (or the engraved piece until it's painted), kind, name and numbers. */
export function DesignCard({ design, as: Title = "h2" }: DesignCardProps) {
  const difficulty = design.difficultyLevel.charAt(0).toUpperCase() + design.difficultyLevel.slice(1);
  return (
    <Link href={`/design?design=${encodeURIComponent(design.id)}`} className="group block rounded-lg">
      <div className="relative aspect-square overflow-hidden rounded-lg border border-line bg-ground-raised transition-colors duration-150 group-hover:border-ink/40">
        {design.renderImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- stored renders are data: or Blob URLs
          <img src={design.renderImageUrl} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <FigurePreview kind={design.kind} look={design.look} className={cn("relative w-auto", design.kind === "costume" ? "h-[86%]" : "h-[78%]")} />
          </div>
        )}
      </div>
      <Label as="p" className="mt-4 text-[16px]">{KIND_LABEL[design.kind].title}</Label>
      <Title className="mt-1 font-display text-[26px] font-normal leading-tight text-ink decoration-ink/40 underline-offset-4 group-hover:underline">
        {design.name}
      </Title>
      <p className="mt-2 line-clamp-2 text-small text-ink-body">{design.concept}</p>
      <p className="nums mt-3 flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-muted">
        <span className="text-sage">{formatWaste(design.wasteDivertedKg)} kept from landfill</span>
        <span>{formatDuration(design.estimatedTimeHours)}</span>
        <span>{difficulty}</span>
      </p>
    </Link>
  );
}
