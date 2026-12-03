import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Mark } from "./Mark";

const columns: { heading: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    heading: "Workshop",
    links: [
      { label: "Design studio", href: "/design" },
      { label: "Remix a costume", href: "/design?remix=knight" },
      { label: "Gallery", href: "/gallery" },
      { label: "Your designs", href: "/profile" },
    ],
  },
  {
    heading: "About",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "The pipeline", href: "/#pipeline" },
      { label: "Why it matters", href: "/#impact" },
    ],
  },
  {
    heading: "Kiroween 2026",
    links: [
      { label: "Built with Kiro", href: "https://kiro.dev", external: true },
      { label: "useparable.xyz", href: "https://useparable.xyz", external: true },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#0a0a0f_0%,#100f1f_38%,#141433_62%,#0d1512_100%)]">
      <div className="relative z-10 mx-auto max-w-7xl px-6 pt-28 md:px-12 md:pt-36">
        {/* closing call to action */}
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="font-display text-5xl leading-[0.98] text-paper md:text-7xl">
            Raise something <em className="text-ember">from the bin.</em>
          </h2>
          <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-bone-muted">
            Your recycling has been waiting all year for this. Photograph it, design it, make it by Saturday.
          </p>
          <Link
            href="/design"
            className="group mt-9 inline-flex items-center gap-2.5 rounded-full bg-ember px-7 py-3.5 text-sm font-semibold text-night shadow-[0_0_50px_-10px_rgba(249,115,22,0.8)] transition-[background-color,transform] hover:bg-ember-light active:scale-[0.98]"
          >
            Open the workshop
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-28 grid gap-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <Mark className="h-9 w-9" />
              <span className="font-display text-3xl text-paper">Parable</span>
            </div>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-bone-muted">
              A costume workshop for your recycling bin. Every drawing on this site is generated from code, line by line.
            </p>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-bone-faint">© {new Date().getFullYear()} Parable</p>
          </div>
          {columns.map((col) => (
            <div key={col.heading}>
              <p className="mb-5 font-display text-xl italic text-paper/90">{col.heading}</p>
              <ul className="space-y-3">
                {col.links.map(({ label, href, external }) => (
                  <li key={label}>
                    {external ? (
                      <a href={href} target="_blank" rel="noreferrer" className="ink-link text-sm text-bone-soft hover:text-paper">
                        {label}
                      </a>
                    ) : (
                      <Link href={href} className="ink-link text-sm text-bone-soft hover:text-paper">
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* the engraved pumpkin patch */}
      <div className="relative -mt-8 aspect-[1920/820] min-h-[360px] w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/art/scene/footer.svg"
          alt="An engraved night scene: a scarecrow over a pumpkin patch, gravestones for single-use plastic and fast fashion, a witch crossing the moon."
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-bottom"
        />
      </div>
    </footer>
  );
}
