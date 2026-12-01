import Link from "next/link";
import { Sparkles, Upload, Scissors, Leaf, ArrowRight, Recycle, Shield } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { db } from "@/lib/db";

async function getGlobalStats() {
  try {
    const stats = await db.globalStats.findUnique({ where: { id: "singleton" } });
    return {
      totalWasteKg: stats?.totalWasteDivertedKg ?? 0,
      totalDesigns: stats?.totalDesignsCreated ?? 0,
    };
  } catch {
    return { totalWasteKg: 0, totalDesigns: 0 };
  }
}

const HOW_IT_WORKS = [
  {
    icon: Upload,
    step: "01",
    title: "Upload material photos",
    description: "Photograph the household items you have available — cardboard, fabric, newspaper, foil, old clothes.",
  },
  {
    icon: Sparkles,
    step: "02",
    title: "AI identifies materials",
    description: "GPT-4o vision analyses your photos, identifies each material, and assesses its costume potential.",
  },
  {
    icon: Scissors,
    step: "03",
    title: "Get your design",
    description: "Receive a complete costume concept with DALL-E 3 render, cutting patterns, and step-by-step instructions.",
  },
  {
    icon: Leaf,
    step: "04",
    title: "Make & measure impact",
    description: "Build your costume and see exactly how much waste you kept out of the landfill.",
  },
];

export default async function HomePage() {
  const { totalWasteKg, totalDesigns } = await getGlobalStats();

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden py-24 sm:py-32 px-4">
        {/* Background gradient */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/4 h-96 w-96 rounded-full bg-orange-500/10 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-purple-600/10 blur-3xl" />
        </div>

        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-1.5 text-sm text-emerald-400 mb-6">
            <Recycle className="h-3.5 w-3.5" aria-hidden="true" />
            Sustainable Halloween · Kiroween 2026
          </div>

          <h1 className="text-5xl sm:text-7xl font-black text-zinc-100 leading-tight tracking-tight">
            Turn your{" "}
            <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-purple-500 bg-clip-text text-transparent">
              waste
            </span>
            {" "}into a{" "}
            <span className="bg-gradient-to-r from-purple-400 to-orange-500 bg-clip-text text-transparent">
              costume
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Parable uses AI to transform your household recyclables into unique, personalised Halloween costumes —
            complete with visual renders, cutting patterns, and step-by-step instructions.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/design">
              <Button size="xl">
                <Sparkles className="h-5 w-5" />
                Start designing free
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/gallery">
              <Button variant="secondary" size="xl">
                Browse gallery
              </Button>
            </Link>
          </div>

          {/* Stats */}
          {(totalDesigns > 0) && (
            <div className="mt-12 flex items-center justify-center gap-8 text-sm text-zinc-500">
              <div className="text-center">
                <p className="text-2xl font-bold text-zinc-100">{totalDesigns.toLocaleString()}</p>
                <p>costumes designed</p>
              </div>
              <div className="h-8 w-px bg-zinc-800" />
              <div className="text-center">
                <p className="text-2xl font-bold text-emerald-400">{totalWasteKg.toFixed(1)} kg</p>
                <p>waste diverted</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 px-4 bg-zinc-900/30">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-zinc-100">How Parable works</h2>
            <p className="mt-3 text-zinc-500 max-w-xl mx-auto">
              Four steps from household waste to Halloween wonder
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map(({ icon: Icon, step, title, description }) => (
              <div key={step} className="relative rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 hover:border-zinc-700 transition-colors">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 border border-orange-500/20">
                    <Icon className="h-5 w-5 text-orange-400" aria-hidden="true" />
                  </div>
                  <span className="text-3xl font-black text-zinc-800">{step}</span>
                </div>
                <h3 className="font-semibold text-zinc-100 mb-2">{title}</h3>
                <p className="text-sm text-zinc-500 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI capabilities */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-4xl">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 overflow-hidden">
            <div className="p-8 sm:p-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500/20 to-purple-500/20 border border-orange-500/20">
                  <Sparkles className="h-5 w-5 text-orange-400" />
                </div>
                <span className="text-sm font-medium text-orange-400 uppercase tracking-widest">AI-Powered</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-zinc-100 mb-4">
                Frankenstein-assembled AI
              </h2>
              <p className="text-zinc-400 leading-relaxed mb-8">
                Parable stitches together multiple AI capabilities into one cohesive platform.
                Computer vision identifies your materials. Generative AI designs the costume.
                DALL-E 3 renders the concept. Together, they turn household waste into Halloween magic.
              </p>
              <div className="grid sm:grid-cols-3 gap-4">
                {[
                  { label: "GPT-4o Vision", desc: "Identifies materials from your photos" },
                  { label: "GPT-4o Design", desc: "Generates complete costume blueprints" },
                  { label: "DALL-E 3", desc: "Renders the finished costume visually" },
                ].map(({ label, desc }) => (
                  <div key={label} className="rounded-xl border border-zinc-700 bg-zinc-800/40 p-4">
                    <p className="text-sm font-semibold text-zinc-200">{label}</p>
                    <p className="text-xs text-zinc-500 mt-1">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Impact section */}
      <section id="impact" className="py-20 px-4 bg-zinc-900/30">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-1.5 text-sm text-emerald-400 mb-6">
            <Leaf className="h-3.5 w-3.5" />
            Sustainability
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-zinc-100 mb-4">
            Every costume makes a difference
          </h2>
          <p className="text-zinc-400 max-w-xl mx-auto leading-relaxed mb-10">
            The average Halloween costume generates 83g of plastic waste and ends up in landfill after one use.
            Parable costumes divert existing household materials — no new materials purchased, no waste created.
          </p>
          <div className="grid sm:grid-cols-3 gap-4 text-left">
            {[
              { icon: Recycle, title: "Zero new materials", desc: "Every costume uses only what you already have at home" },
              { icon: Leaf, title: "Waste tracked", desc: "See exactly how many kg of waste your costume diverted" },
              { icon: Shield, title: "Safe & verified", desc: "AI safety notes flag any materials that may need special handling" },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-emerald-500/10 bg-emerald-500/5 p-6">
                <Icon className="h-6 w-6 text-emerald-400 mb-3" aria-hidden="true" />
                <p className="font-semibold text-zinc-200 mb-1">{title}</p>
                <p className="text-sm text-zinc-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-zinc-100 mb-4">
            Ready to create your costume?
          </h2>
          <p className="text-zinc-400 mb-8">
            Free to use. No materials to buy. Just upload, design, and make.
          </p>
          <Link href="/design">
            <Button size="xl">
              <Sparkles className="h-5 w-5" />
              Design your costume now
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </main>
  );
}
