import * as React from "react";
import { cn } from "@/lib/utils";

interface SwatchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color"> {
  color: string;
  selected: boolean;
  /** Found among the scanned materials: a sage bar under the swatch, never a dot. */
  fromBin?: boolean;
  label: string;
}

/** A paint swatch radio: 40px target, a clear ink ring when selected, a separate bin marker. */
export const Swatch = React.forwardRef<HTMLButtonElement, SwatchProps>(({ color, selected, fromBin, label, className, ...rest }, ref) => (
  <button
    ref={ref}
    type="button"
    role="radio"
    aria-checked={selected}
    aria-label={label}
    title={label}
    className={cn("group relative grid h-10 w-10 shrink-0 place-items-center rounded-full", className)}
    {...rest}
  >
    <span
      className={cn(
        "h-7 w-7 rounded-full border border-ink/25 transition-transform duration-150 group-hover:scale-110",
        selected && "ring-2 ring-ink ring-offset-2 ring-offset-ground",
      )}
      // shading as a gradient, not an inset box-shadow: box-shadow is where the selected ring lives
      style={{ backgroundColor: color, backgroundImage: "linear-gradient(to top, rgba(0,0,0,.28), transparent 55%)" }}
      aria-hidden="true"
    />
    {fromBin && <span className="absolute bottom-0 left-1/2 h-[3px] w-3.5 -translate-x-1/2 rounded-full bg-sage" aria-hidden="true" />}
  </button>
));
Swatch.displayName = "Swatch";
