import { cn } from "@/lib/utils";

/** The one numbering style: a plain numeral in a hairline circle. Used for studio sections and build steps. */
export function StepNumber({ n, className }: { n: number; className?: string }) {
  return (
    <span
      // font-sans: the number often sits inside an IM Fell heading, and numbers are never set in Fell
      className={cn("nums inline-grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line-strong font-sans text-caption font-normal not-italic text-ink-body", className)}
      aria-hidden="true"
    >
      {n}
    </span>
  );
}
