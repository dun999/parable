import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { modelLabel } from "@/lib/ai/client";
import { Workbench } from "@/components/features/Workbench";
import { WorkshopStory } from "@/components/features/WorkshopStory";
import { DressingRoomDemo } from "@/components/features/DressingRoomDemo";
import { Reveal } from "@/components/ui/Reveal";

async function getGlobalStats() {
  try {
    const stats = await db.globalStats.findUnique({ where: { id: "singleton" } });
    return { totalWasteKg: stats?.totalWasteDivertedKg ?? 0, totalDesigns: stats?.totalDesignsCreated ?? 0 };
  } catch {
    return { totalWasteKg: 0, totalDesigns: 0 };
  }
}

/** The three stages, named after whichever models are configured. */
function stages() {
  const eye = modelLabel("vision");
  const hand = modelLabel("text");
  const brush = modelLabel("image");
  return [
    {
      fig: "Fig. 1",
      name: "The eye",
      model: eye.name,
      note: eye.via,
      body: "Reads your photos and names every material, with its colour, condition and how useful it is for a costume.",
    },
    {
      fig: "Fig. 2",
      name: "The hand",
      model: hand.name,
      note: hand.via,
      body: "Plans the costume around your materials and your measurements, then picks parts from the dressing room.",
    },
    {
      fig: "Fig. 3",
      name: "The brush",
      model: brush.name,
      note: brush.via,
      body: "Paints your customised look once you've finished mixing, following the parts and colours you chose, so you can see it before you cut a single box.",
    },
  ];
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-bone-faint">{children}</p>;
}

export default async function HomePage() {
  const { totalWasteKg, totalDesigns } = await getGlobalStats();

  return (
    <div className="bg-night">
      {/* ── Hero: the work table ─────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_60%_at_78%_18%,#1d1b36_0%,#121122_45%,#0a0a0f_80%)]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/scene/hero-sky.svg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-bottom opacity-90" fetchPriority="high" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-night to-transparent" />
        {/* keeps the copy legible over the sky's clouds and hills */}
        <div className="absolute inset-y-0 left-0 -z-10 w-full bg-gradient-to-b from-night/40 via-night/60 to-night/20 lg:w-[55%] lg:bg-gradient-to-r lg:from-night/85 lg:via-night/50 lg:to-transparent" />

        <div className="mx-auto grid min-h-[100svh] max-w-[1440px] gap-6 px-5 pb-10 pt-28 md:px-10 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-4 lg:pt-32">
          <div className="relative z-10 flex flex-col justify-center lg:pb-24">
            <p className="animate-rise font-mono text-[11px] uppercase tracking-[0.3em] text-bone-muted [animation-delay:100ms]">
              Kiroween 2026 · A costume workshop
            </p>
            <h1 className="mt-6 animate-rise font-display text-[3.4rem] leading-[0.94] text-paper [animation-delay:180ms] sm:text-7xl xl:text-[5.6rem]">
              Costumes raised <em className="text-ember">from the recycling bin.</em>
            </h1>
            <p className="mt-7 max-w-md animate-rise text-base leading-relaxed text-bone-soft [animation-delay:280ms] md:text-lg">
              Photograph the cardboard, foil and old clothes in your home. Parable names every material, designs a costume
              that fits you, and lets you swap parts and colours until it&apos;s yours.
            </p>
            <div className="mt-9 flex animate-rise flex-wrap items-center gap-3 [animation-delay:380ms]">
              <Link
                href="/design"
                className="group inline-flex items-center gap-2.5 rounded-full bg-ember px-6 py-3.5 text-sm font-semibold text-night shadow-[0_0_44px_-10px_rgba(249,115,22,0.85)] transition-[background-color,transform] hover:bg-ember-light active:scale-[0.98]"
              >
                Scan your materials
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link href="#dressing-room" className="rounded-full px-5 py-3.5 text-sm text-bone-soft transition-colors hover:text-paper">
                Try the dressing room
              </Link>
            </div>
            {totalDesigns > 0 && (
              <p className="mt-10 animate-rise font-mono text-[11px] uppercase tracking-[0.2em] text-bone-muted [animation-delay:480ms]">
                <span className="font-display text-xl normal-case tracking-normal text-paper">{totalDesigns.toLocaleString()}</span> {totalDesigns === 1 ? "costume" : "costumes"} designed ·{" "}
                <span className="font-display text-xl normal-case tracking-normal text-moss-light">{totalWasteKg.toFixed(1)} kg</span> kept from landfill
              </p>
            )}
          </div>

          <div className="relative h-[560px] sm:h-[680px] lg:h-auto lg:min-h-[640px]">
            <Workbench />
          </div>
        </div>
      </section>

      {/* ── How it works: a sticky, scroll-told workshop ─────────────────── */}
      <section id="how-it-works" className="relative px-5 pb-16 pt-28 md:px-10 md:pt-40">
        <div className="mx-auto max-w-[1280px]">
          <Reveal className="max-w-2xl">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-5 font-display text-5xl leading-[0.98] text-paper md:text-7xl">
              From the bin to the doorbell <em className="text-ember">in an afternoon.</em>
            </h2>
          </Reveal>
          <div className="mt-10 lg:mt-4">
            <WorkshopStory visionName={modelLabel("vision").name} />
          </div>
        </div>
      </section>

      {/* ── The dressing room: playable mix-and-match ─────────────────────── */}
      <section id="dressing-room" className="relative overflow-hidden px-5 pb-28 pt-16 md:px-10 md:pb-40 md:pt-20">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[900px] w-[1200px] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(109,58,140,0.16),transparent_60%)]" />
        <div className="relative mx-auto max-w-[1180px]">
          <Reveal className="mx-auto max-w-2xl text-center">
            <Eyebrow>The dressing room</Eyebrow>
            <h2 className="mt-5 font-display text-5xl leading-[0.98] text-paper md:text-7xl">
              Mix the parts. <em className="text-ember">Keep the stitches.</em>
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-bone-muted">
              Every costume is built from the same six parts, so a witch&apos;s hat fits a robot&apos;s body. Swap anything, then
              repaint it with the colours in your bin. Go on, try it.
            </p>
          </Reveal>
          <Reveal className="mt-16" delay={120}>
            <DressingRoomDemo />
          </Reveal>
        </div>
      </section>

      {/* ── The pipeline: three models in specimen jars ───────────────────── */}
      <section id="pipeline" className="relative px-5 py-28 md:px-10 md:py-36">
        <div className="mx-auto max-w-[1200px]">
          <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <Eyebrow>Frankenstein category</Eyebrow>
              <h2 className="mt-5 font-display text-5xl leading-[0.98] text-paper md:text-7xl">
                Three models, <em className="text-ember">stitched together.</em>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-bone-muted">
              Each model does one job. Parable sews them into a single pipeline and checks every hand-off with a schema, so a
              bad answer never reaches you.
            </p>
          </Reveal>
          <Reveal className="mt-14" delay={80}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/scene/jars.svg" alt="Three specimen jars on a shelf, joined by a stitched red thread: an eye, a pen nib in a coiled tape measure, and a paintbrush." className="w-full" loading="lazy" decoding="async" />
          </Reveal>
          <div className="mt-8 grid gap-10 md:grid-cols-3 md:gap-8">
            {stages().map((s, i) => (
              <Reveal key={s.fig} delay={i * 90} className="md:px-6">
                <p className="font-display text-lg italic text-ember">{s.fig} — {s.name}</p>
                <h3 className="mt-2 font-display text-3xl text-paper">{s.model}</h3>
                {s.note && <p className="mt-1 font-mono text-[11px] text-bone-faint">{s.note}</p>}
                <p className="mt-3 text-sm leading-relaxed text-bone-muted">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Impact ───────────────────────────────────────────────────────── */}
      <section id="impact" className="relative px-5 pb-10 pt-24 md:px-10 md:pt-32">
        <div className="mx-auto max-w-[1200px]">
          <Reveal className="max-w-xl">
            <Eyebrow>Why it matters</Eyebrow>
            <h2 className="mt-5 font-display text-5xl leading-[0.98] text-paper md:text-7xl">
              Zero new <em className="text-moss-light">materials.</em>
            </h2>
          </Reveal>
          <div className="mt-16 grid gap-14 md:grid-cols-3 md:gap-10">
            {[
              { stat: "0", unit: "g", label: "of new material goes into a Parable costume. Everything comes out of your bin.", tone: "text-moss-light" },
              { stat: "6", label: "interchangeable parts per costume, so one box of scraps can become dozens of looks.", tone: "text-paper" },
              { stat: "83", unit: "%", label: "of the material in store-bought Halloween costumes is oil-based plastic.", tone: "text-ember", source: { href: "https://www.fairylandtrust.org/wp-content/uploads/2019/10/Halloween-Plastics-Clothing-and-Costumes-Report-2019.pdf", label: "Fairyland Trust & Hubbub, 2019" } },
            ].map((x, i) => (
              <Reveal key={x.stat} delay={i * 90}>
                <p className={`font-display text-8xl leading-none md:text-[7.5rem] ${x.tone}`}>
                  {x.stat}
                  {x.unit && <span className="ml-1 text-5xl md:text-6xl">{x.unit}</span>}
                </p>
                <p className="mt-5 max-w-xs text-sm leading-relaxed text-bone-muted">{x.label}</p>
                {x.source && (
                  <a href={x.source.href} target="_blank" rel="noreferrer" className="ink-link mt-3 inline-block font-mono text-[10px] uppercase tracking-[0.2em] text-bone-faint hover:text-bone-soft">
                    Source: {x.source.label}
                  </a>
                )}
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
