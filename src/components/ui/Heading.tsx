import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Type scale (mobile → desktop at lg): display 52/88 (hero h1 only), h2 40/56, h3 26/32. */
export const HEADING_SIZE = {
  display: "text-display-sm lg:text-display",
  h2: "text-h2-sm lg:text-h2",
  h3: "text-h3-sm lg:text-h3",
} as const;

export type HeadingSize = keyof typeof HEADING_SIZE;

interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  level?: 1 | 2 | 3;
  size?: HeadingSize;
  children?: ReactNode;
}

/** IM Fell headings, in ink, no coloured phrases. */
export function Heading({ level = 2, size, className, children, ...rest }: HeadingProps) {
  const Tag = `h${level}` as const;
  const s = size ?? (level === 1 ? "display" : level === 2 ? "h2" : "h3");
  return (
    <Tag className={cn("font-display font-normal text-ink", HEADING_SIZE[s], className)} {...rest}>
      {children}
    </Tag>
  );
}
