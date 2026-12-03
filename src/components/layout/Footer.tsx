import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Mark } from "./Mark";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";
import { Label } from "@/components/ui/Label";
import { artUrl } from "@/lib/art/url";

const COLUMNS: { heading: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    heading: "Workshop",
    links: [
      { label: "Design a costume", href: "/design" },
      { label: "Make a knick-knack", href: "/design?make=knickknack" },
      { label: "Gallery", href: "/gallery" },
      { label: "Your designs", href: "/profile" },
    ],
  },
  {
    heading: "About",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Dressing room", href: "/#dressing-room" },
      { label: "Why it matters", href: "/#impact" },
      { label: "Privacy", href: "/privacy" },
    ],
  },
  {
    heading: "Kiroween 2026",
    links: [
      { label: "Built with Kiro", href: "https://kiro.dev", external: true },
      { label: "Source on GitHub", href: "https://github.com/dun999/parable", external: true },
      { label: "useparable.xyz", href: "https://useparable.xyz", external: true },
    ],
  },
];

const LINK = "link-underline text-small text-ink-body hover:text-ink";

/** The site footer, shown on the landing page only (see LandingOnly in the root layout). */
export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden border-t border-line">
      {/* closing call to action */}
      <Container className="pb-20 pt-20 lg:pb-28 lg:pt-32">
        <Heading level={2}>Make something this weekend.</Heading>
        <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-lead-sm text-ink-body lg:text-lead">A costume to wear or a knick-knack for the shelf, from things you already have.</p>
          <Button asChild>
            <Link href="/design">
              Open the workshop <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Container>

      {/* the link columns sit in the scene's empty night sky */}
      <div className="relative bg-[linear-gradient(180deg,theme(colors.ground.DEFAULT)_0%,#11111d_30%,#141430_62%,#10150f_100%)]">
        <Container className="relative z-10 grid grid-cols-2 gap-x-6 gap-y-10 pt-12 lg:grid-cols-12 lg:pt-14">
          <div className="col-span-2 lg:col-span-6">
            <Link href="/" className="inline-flex items-center gap-3 rounded-lg" aria-label="Parable, home" data-brand>
              <Mark className="h-9 w-9" />
              <span className="font-display text-[30px] leading-none text-ink">Parable</span>
            </Link>
            <p className="mt-4 max-w-sm text-small text-ink-body">
              Halloween costumes and knick-knacks from household recycling. Every drawing on this site is generated from code, line by line.
            </p>
            <p className="nums mt-5 text-caption text-ink-muted">© {new Date().getFullYear()} Parable</p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.heading} className="lg:col-span-2">
              <Label className="text-[20px] text-ink">{col.heading}</Label>
              <ul className="mt-4 space-y-3">
                {col.links.map(({ label, href, external }) => (
                  <li key={label}>
                    {external ? (
                      <a href={href} target="_blank" rel="noreferrer" className={LINK}>
                        {label}
                      </a>
                    ) : (
                      <Link href={href} className={LINK}>
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Container>

        {/* the engraved pumpkin patch */}
        <div className="relative -mt-4 aspect-[1920/820] min-h-[260px] w-full lg:-mt-24">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={artUrl("/art/scene/footer.svg")}
            alt="An engraved night scene: a scarecrow over a pumpkin patch, gravestones for single-use plastic and fast fashion, a witch crossing the moon."
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-bottom"
          />
        </div>
      </div>
    </footer>
  );
}
