import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { modelLabel } from "@/lib/ai/client";
import { ALL_PRESETS, catalogFor } from "@/lib/make/catalog";
import { KIND_LABEL } from "@/lib/make/kind";
import { Workbench } from "@/components/features/Workbench";
import { DressingRoomDemo } from "@/components/features/DressingRoomDemo";
import { Button } from "@/components/ui/Button";
import { Container, Section } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";
import { Label } from "@/components/ui/Label";
import { StepNumber } from "@/components/ui/StepNumber";

async function getGlobalStats() {
  try {
    const stats = await db.globalStats.findUnique({ where: { id: "singleton" } });
    return { totalWasteKg: stats?.totalWasteDivertedKg ?? 0, totalDesigns: stats?.totalDesignsCreated ?? 0 };
  } catch {
    return { totalWasteKg: 0, totalDesigns: 0 };
  }
}

/** The three stages under the three jars. Model names appear here and nowhere else. */
function stages() {
  const models = (["vision", "text", "image"] as const).map((job) => {
    const m = modelLabel(job);
    return m.via ? `${m.name}, ${m.via}` : m.name;
  });
  return [
    { title: "Photograph", body: "Snap what you were going to throw out. The eye names each material, its colour and its condition.", model: models[0] },
    { title: "Plan and size", body: "The hand plans a costume or a knick-knack around it and sizes every piece to the wearer or the shelf.", model: models[1] },
    { title: "Paint", body: "Swap parts and colours until it's yours. The brush paints the finished piece before you cut anything.", model: models[2] },
  ];
}

const SOURCE = "https://www.fairylandtrust.org/wp-content/uploads/2019/10/Halloween-Plastics-Clothing-and-Costumes-Report-2019.pdf";

export default async function HomePage() {
  const { totalWasteKg, totalDesigns } = await getGlobalStats();

  return (
    <>
      {/* ── Hero: the work table is the image ─────────────────────────────── */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_60%_at_78%_18%,#1b1a30_0%,#121120_45%,#100e0b_80%)]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/art/scene/hero-sky.svg"
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover object-bottom opacity-90 [mask-image:linear-gradient(180deg,rgba(0,0,0,.08)_0%,rgba(0,0,0,.08)_48%,#000_72%)] lg:[mask-image:linear-gradient(90deg,rgba(0,0,0,.06)_0%,rgba(0,0,0,.06)_42%,#000_62%)]"
          fetchPriority="high"
        />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-ground to-transparent" />

        <Container className="grid gap-y-6 pb-10 pt-24 lg:min-h-[100svh] lg:grid-cols-12 lg:items-center lg:gap-x-6 lg:pb-8 lg:pt-20">
          <div className="relative z-10 lg:col-span-6">
            <Label>Halloween costumes and knick-knacks</Label>
            <h1 className="mt-3 font-display text-display-sm tracking-[-0.01em] text-ink lg:text-display">Raised from the recycling bin.</h1>
            <p className="mt-6 max-w-md text-lead-sm text-ink-body lg:text-lead">
              Photograph what you were going to throw away, and Parable plans a costume to wear or a knick-knack for the shelf around it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button asChild>
                <Link href="/design">
                  Scan your materials <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="#dressing-room">Try the dressing room</Link>
              </Button>
            </div>
            {totalDesigns >= 50 && (
              <p className="nums mt-10 text-small text-ink-body">
                {totalDesigns.toLocaleString()} designs so far, <span className="text-sage">{totalWasteKg.toFixed(1)} kg</span> kept from landfill
              </p>
            )}
          </div>

          {/* the table bleeds off the right edge; its caption stays on the container */}
          <div className="relative h-[520px] sm:h-[620px] lg:col-span-6 lg:h-[700px] lg:w-[calc(100%+max(40px,50vw-560px))]">
            <Workbench captionClassName="lg:pr-[max(40px,calc(50vw-560px))]" />
          </div>
        </Container>
      </section>

      {/* ── How it works: three models in specimen jars ───────────────────── */}
      <Section id="how-it-works">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <Heading level={2} className="lg:col-span-6">How it works</Heading>
          <p className="max-w-md text-body text-ink-body lg:col-span-5 lg:col-start-8">
            Three AI models, stitched into one pipeline. Every hand-off is checked against a schema, so a bad answer never reaches you.
          </p>
        </div>
        <figure className="mt-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/scene/jars.svg"
            alt="Three specimen jars on a shelf, joined by a stitched red thread: an eye, a pen nib in a coiled tape measure, and a paintbrush."
            className="aspect-[1200/450] w-full object-cover object-bottom"
            loading="lazy"
            decoding="async"
          />
        </figure>
        <ol className="mt-8 grid gap-10 md:grid-cols-3 md:gap-6">
          {stages().map((s, i) => (
            <li key={s.title} className="md:px-[4%]">
              <div className="flex items-center gap-3">
                <StepNumber n={i + 1} />
                <h3 className="font-display text-h3-sm text-ink lg:text-h3">{s.title}</h3>
              </div>
              <p className="mt-3 max-w-xs text-body text-ink-body">{s.body}</p>
              <p className="mt-3 text-caption text-ink-muted">{s.model}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* ── The dressing room: the studio customizer, playable ───────────────── */}
      <Section id="dressing-room">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <Heading level={2} className="lg:col-span-6">The dressing room</Heading>
          <p className="max-w-md text-body text-ink-body lg:col-span-5 lg:col-start-8">
            Every piece is built from parts that fit each other, so a witch&apos;s hat sits on a robot and a roof sits on a pumpkin. Try a few.
          </p>
        </div>
        <div className="mt-10">
          <DressingRoomDemo />
        </div>
      </Section>

      {/* ── Why it matters: one sourced number, and every starting point ───── */}
      <Section id="impact">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-4">
            <Heading level={2}>Why it matters</Heading>
            <p className="nums mt-8 font-sans text-[76px] font-light leading-none text-sage lg:text-[96px]">83%</p>
            <p className="mt-4 max-w-xs text-body text-ink-body">
              of the material in shop-bought Halloween costumes is oil-based plastic, mostly worn once.
            </p>
            <a href={SOURCE} target="_blank" rel="noreferrer" className="link-underline mt-3 inline-block text-caption text-ink-muted hover:text-ink">
              Source: Fairyland Trust and Hubbub, 2019
            </a>
          </div>
          <div className="lg:col-span-8">
            <Label>Start from one of ours</Label>
            <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
              {ALL_PRESETS.map((p) => (
                <li key={p.id}>
                  <Link href={`/design?remix=${p.id}`} className="group block rounded-lg">
                    <span className="flex h-40 items-end justify-center border-b border-line pb-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={catalogFor(p.kind).presetArt(p.id)} alt="" className="h-full w-auto transition-transform duration-200 group-hover:-translate-y-1" loading="lazy" decoding="async" />
                    </span>
                    <span className="link-underline mt-3 block text-small text-ink group-hover:decoration-current">{p.name}</span>
                    <span className="block text-caption text-ink-muted">{KIND_LABEL[p.kind].title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>
    </>
  );
}
