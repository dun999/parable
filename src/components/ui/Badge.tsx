import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded px-2 py-0.5 text-[11px] font-mono font-medium uppercase tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-bone/5 text-bone-muted border border-bone/10",
        orange: "bg-ember/10 text-ember border border-ember/25",
        eco: "bg-moss/10 text-moss-light border border-moss/25",
        easy: "bg-moss/10 text-moss-light border border-moss/25",
        medium: "bg-amber-400/10 text-amber-300 border border-amber-400/25",
        hard: "bg-red-400/10 text-red-300 border border-red-400/25",
        purple: "bg-plum/10 text-plum-light border border-plum/25",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
