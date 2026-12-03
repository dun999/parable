import * as React from "react";
import { cn } from "@/lib/utils";

/** A static chip, e.g. one material: swatch, name and a remove button. 40px tall. */
export function Chip({ className, children, ...rest }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn("inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-ground-raised pl-3 text-small text-ink", className)} {...rest}>
      {children}
    </span>
  );
}

interface ChipButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  pressed: boolean;
  /** "radio" for one-of-many groups (inside role="radiogroup"), else a toggle. */
  mode?: "toggle" | "radio";
}

/** A toggle chip (wishes) or a radio chip (place). Pressed reads as a filled ink chip. */
export const ChipButton = React.forwardRef<HTMLButtonElement, ChipButtonProps>(({ pressed, mode = "toggle", className, children, ...rest }, ref) => (
  <button
    ref={ref}
    type="button"
    {...(mode === "radio" ? { role: "radio", "aria-checked": pressed } : { "aria-pressed": pressed })}
    className={cn(
      "inline-flex h-10 items-center rounded-lg border px-3.5 text-small transition-colors duration-150",
      pressed ? "border-ink bg-ink text-ground" : "border-line-strong text-ink-body hover:border-ink/60 hover:text-ink",
      className,
    )}
    {...rest}
  >
    {children}
  </button>
));
ChipButton.displayName = "ChipButton";
