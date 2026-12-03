import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface LabelProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  htmlFor?: string;
  children?: ReactNode;
}

/** The italic label voice: IM Fell italic, sentence case, never spaced capitals. */
export function Label({ as: Tag = "p", className, children, ...rest }: LabelProps) {
  return (
    <Tag className={cn("font-display text-[18px] italic leading-snug text-ink-muted", className)} {...rest}>
      {children}
    </Tag>
  );
}
