import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * primary: solid accent, 44px, ground text (5.8:1). One per screen.
 * outline: hairline-bordered, for weighty secondary actions (print, sign-in providers).
 * secondary: plain text that underlines on hover.
 * icon: a 40px square for a single glyph; give it an aria-label.
 * Disabled states keep AA contrast instead of fading out.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-sans font-medium transition-colors duration-150 disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-ground hover:bg-accent-hover disabled:border disabled:border-line-strong disabled:bg-ground-raised disabled:text-ink-muted",
        outline:
          "border border-line-strong bg-transparent text-ink hover:border-ink/60 hover:bg-ink/[0.05] disabled:text-ink-muted disabled:hover:bg-transparent",
        secondary: "link-underline px-1 text-ink-body hover:text-ink disabled:text-ink-muted disabled:no-underline",
        icon: "text-ink-body hover:bg-ink/[0.07] hover:text-ink disabled:text-ink-faint disabled:hover:bg-transparent",
      },
      size: {
        md: "h-11 px-5 text-[15px]",
        sm: "h-10 px-4 text-small",
        icon: "h-10 w-10",
      },
    },
    compoundVariants: [
      { variant: "secondary", size: "md", className: "px-1" },
      { variant: "secondary", size: "sm", className: "px-1" },
    ],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a Next <Link>) with button styling. */
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, type, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants({ variant, size: size ?? (variant === "icon" ? "icon" : "md") }), className)}
      {...(asChild ? {} : { type: type ?? "button" })}
      {...props}
    />
  );
});
Button.displayName = "Button";

export { Button, buttonVariants };
