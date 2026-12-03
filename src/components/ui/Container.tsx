import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The one page container: 1200px max, 20px sides on mobile, 40px from md. Header, sections and footer all use it. */
export const CONTAINER = "mx-auto w-full max-w-page px-5 md:px-10";

interface ContainerProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  children?: ReactNode;
}

export function Container({ as: Tag = "div", className, children, ...rest }: ContainerProps) {
  return (
    <Tag className={cn(CONTAINER, className)} {...rest}>
      {children}
    </Tag>
  );
}

/** Vertical rhythm between sections: 128px desktop / 80px mobile between contents (compact: 96 / 64). */
const SPACING = {
  default: "py-10 lg:py-16",
  compact: "py-8 lg:py-12",
  none: "",
} as const;

interface SectionProps extends HTMLAttributes<HTMLElement> {
  spacing?: keyof typeof SPACING;
  /** Wrap the children in the container (default). */
  contained?: boolean;
  children?: ReactNode;
}

export function Section({ spacing = "default", contained = true, className, children, ...rest }: SectionProps) {
  return (
    <section className={cn(SPACING[spacing], className)} {...rest}>
      {contained ? <div className={CONTAINER}>{children}</div> : children}
    </section>
  );
}
