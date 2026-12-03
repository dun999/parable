import type { Metadata } from "next";
import { Suspense } from "react";
import { Studio } from "@/components/features/studio/Studio";
import { modelLabel } from "@/lib/ai/client";

export const metadata: Metadata = {
  title: "The workshop",
  description: "Scan your recycling, add your measurements, then mix and repaint a costume built from it.",
};

export default function DesignPage() {
  const models = { vision: modelLabel("vision").name, text: modelLabel("text").name, image: modelLabel("image").name };
  return (
    // useSearchParams (?remix=) needs a boundary for static rendering
    <Suspense fallback={<div className="min-h-screen" />}>
      <Studio models={models} />
    </Suspense>
  );
}
