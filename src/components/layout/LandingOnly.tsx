"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Renders its children on the landing page only: the site footer lives there and nowhere else. */
export function LandingOnly({ children }: { children: ReactNode }) {
  return usePathname() === "/" ? <>{children}</> : null;
}
