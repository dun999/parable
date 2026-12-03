"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    n: "i.",
    title: "Photograph your bin",
    body: "Tip out the recycling. Cardboard, foil, newspaper, bottles, the shirt nobody wears. One photo is enough; a few angles help.",
    note: "JPEG, PNG or WebP · up to 10 photos",
  },
  {
    n: "ii.",
    title: "Every material, named",
    body: "{vision} reads the photo and labels each thing it finds with its colour, condition and how useful it is for a costume. Fix anything it got wrong.",
    note: "Typically 6–12 materials per photo",
  },
  {
    n: "iii.",
    title: "A pattern cut to you",
    body: "Add a few measurements. Parable plans the costume around what you have and sizes every piece to your body, down to the visor window.",
    note: "Printable cutting sheet · step-by-step build",
  },
  {
    n: "iv.",
    title: "Swap, recolour, wear it",
    body: "Mix parts between costumes and repaint each one with colours from your own bin. When it looks right, render the final look.",
    note: "Six slots · four costumes · every colour",
  },
];

const TAGS: { label: string; meta: string; x: number; y: number; tone: "moss" | "amber" | "ember" }[] = [
  { label: "Moving box", meta: "good · high", x: 47, y: 22, tone: "moss" },
  { label: "Newspaper ×14", meta: "good · high", x: 15, y: 54, tone: "moss" },
  { label: "Soda bottles", meta: "good · medium", x: 77, y: 38, tone: "amber" },
  { label: "Kitchen foil", meta: "fair · high", x: 33, y: 82, tone: "moss" },
  { label: "Flannel shirt", meta: "fair · high", x: 63, y: 60, tone: "moss" },
  { label: "Egg carton", meta: "good · medium", x: 84, y: 82, tone: "amber" },
  { label: "Coffee sack", meta: "limited · medium", x: 90, y: 56, tone: "ember" },
];

const DOT = { moss: "bg-moss-light", amber: "bg-amber-300", ember: "bg-ember" } as const;

export function WorkshopStory({ visionName = "A vision model" }: { visionName?: string }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const i = Number((e.target as HTMLElement).dataset.step);
            setActive(i);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
      {/* sticky illustration (wide screens); narrow screens get one per step */}
      <div className="hidden lg:sticky lg:top-24 lg:block lg:h-[calc(100svh-8rem)]">
        <StoryArt active={active} className="lg:top-1/2 lg:-translate-y-1/2" />
      </div>

      {/* steps */}
      <ol className="relative">
        {STEPS.map((s, i) => (
          <li key={s.n}>
            <div
              ref={(el) => { refs.current[i] = el; }}
              data-step={i}
              className={cn("flex flex-col justify-center py-10 transition-opacity duration-500 lg:min-h-[72svh]", active === i ? "opacity-100" : "lg:opacity-35")}
            >
              <StoryArt active={i} className="mb-8 lg:hidden" />
              <span className="font-display text-6xl italic leading-none text-ember/90 md:text-7xl">{s.n}</span>
              <h3 className="mt-5 font-display text-4xl leading-[1.02] text-paper md:text-5xl">{s.title}</h3>
              <p className="mt-5 max-w-md text-base leading-relaxed text-bone-muted">{s.body.replace("{vision}", visionName)}</p>
              <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.22em] text-bone-faint">{s.note}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StoryArt({ active, className }: { active: number; className?: string }) {
  return (
    <div className={cn("relative mx-auto aspect-[900/640] w-full max-w-[760px]", className)}>
      <Layer show={active <= 1}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/scene/bin.svg" alt="A recycling bin's worth of materials: a moving box, newspaper, soda bottles, foil, a flannel shirt, an egg carton and a coffee sack." className="h-full w-full" loading="lazy" decoding="async" />
      </Layer>
      {/* viewfinder */}
      <Layer show={active === 0} className="pointer-events-none">
        <div className="absolute inset-[4%_6%] rounded-[28px]">
          {["left-0 top-0 border-l-2 border-t-2 rounded-tl-[28px]", "right-0 top-0 border-r-2 border-t-2 rounded-tr-[28px]", "bottom-0 left-0 border-b-2 border-l-2 rounded-bl-[28px]", "bottom-0 right-0 border-b-2 border-r-2 rounded-br-[28px]"].map((c) => (
            <span key={c} className={cn("absolute h-8 w-8 border-paper/80 sm:h-12 sm:w-12", c)} />
          ))}
          <span className="absolute inset-x-6 top-0 h-px animate-[scan_2.8s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-ember to-transparent shadow-[0_0_18px_2px_rgba(249,115,22,0.6)]" />
          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.3em] text-paper/80">Hold still</span>
        </div>
      </Layer>
      {/* material tags */}
      <Layer show={active === 1} className="pointer-events-none">
        {TAGS.map((t, i) => (
          <span
            key={t.label}
            className={cn(
              "absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#0e0d14]/90 px-2 py-1 font-mono text-[9px] text-paper shadow-[0_8px_24px_-6px_rgba(0,0,0,0.9)] backdrop-blur transition-all duration-500 sm:gap-2 sm:px-2.5 sm:py-1.5 sm:text-[10px]",
              active === 1 ? "scale-100 opacity-100" : "scale-90 opacity-0",
            )}
            style={{ left: `${t.x}%`, top: `${t.y}%`, transitionDelay: `${active === 1 ? i * 90 : 0}ms` }}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", DOT[t.tone])} />
            <span className="uppercase tracking-[0.12em]">{t.label}</span>
            <span className="hidden text-bone-faint sm:inline">{t.meta}</span>
          </span>
        ))}
      </Layer>
      <Layer show={active === 2}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/scene/pattern.svg" alt="A helmet net and an arm tube chalked onto flattened cardboard, with a steel ruler and pencil." className="h-full w-full" loading="lazy" decoding="async" />
      </Layer>
      <Layer show={active === 3}>
        <div className="flex h-full items-end justify-center gap-[2%]">
          {["knight", "scarecrow"].map((id, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={id} src={`/art/figure/${id}.svg`} alt="" className={cn("h-[108%] w-auto drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)]", i === 1 && "h-[96%] opacity-80")} loading="lazy" decoding="async" />
          ))}
        </div>
      </Layer>
    </div>
  );
}

function Layer({ show, children, className }: { show: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "absolute inset-0 transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]",
        show ? "translate-y-0 opacity-100 blur-0" : "pointer-events-none translate-y-3 opacity-0 blur-[3px]",
        className,
      )}
      aria-hidden={!show}
    >
      {children}
    </div>
  );
}
