import type { Metadata } from "next";
import { Suspense } from "react";
import { Studio } from "@/components/features/studio/Studio";

export const metadata: Metadata = {
  title: "The workshop",
  description: "Scan your recycling, then design a costume to your measurements or a knick-knack for your shelf, and mix and repaint it.",
};

export default function DesignPage() {
  return (
    // useSearchParams (?make=, ?remix=, ?design=) needs a boundary for static rendering
    <Suspense fallback={<div className="min-h-screen" />}>
      <Studio />
    </Suspense>
  );
}
