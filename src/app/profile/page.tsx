import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { KIND_LABEL, type MakeKind, isMakeKind } from "@/lib/make/kind";
import { DESIGN_CARD_SELECT, toDesignCard } from "@/lib/make/saved";
import { DesignCard } from "@/components/features/DesignCard";
import { PresetShelf } from "@/components/features/PresetShelf";
import { Mark } from "@/components/layout/Mark";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { cn, formatWaste } from "@/lib/utils";
import { artUrl } from "@/lib/art/url";

export const metadata = { title: "Your designs" };

const FILTERS = [
  { value: "all", label: "All", href: "/profile" },
  { value: "costume", label: "Costumes", href: "/profile?kind=costume" },
  { value: "knickknack", label: "Knick-knacks", href: "/profile?kind=knickknack" },
];

function SignedOut() {
  return (
    <div className="pb-20 pt-16 lg:pb-28">
      <Container className="grid gap-12 pt-8 lg:grid-cols-12 lg:gap-6 lg:pt-10">
        <div className="lg:col-span-5">
          <Heading level={1} size="h2">Your designs</Heading>
          <p className="mt-3 max-w-md text-body text-ink-body">
            Sign in to keep every costume and knick-knack you design in one place, and to see how much you&apos;ve kept from landfill.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button asChild>
              <Link href={`/auth/signin?callbackUrl=${encodeURIComponent("/profile")}`}>Sign in</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/design">Design something first</Link>
            </Button>
          </div>
        </div>
        <figure className="lg:col-span-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={artUrl("/art/scene/bin.svg")}
            alt="An engraved moving box spilling over with recycling: newspaper, a flannel shirt, a soda bottle, a coffee sack and an egg carton."
            className="aspect-[12/7] w-full object-contain"
            decoding="async"
          />
          <figcaption className="mt-2 border-t border-line pt-3 text-caption text-ink-muted">Fig. 1. A week of recycling, before the workshop.</figcaption>
        </figure>
      </Container>
    </div>
  );
}

export default async function ProfilePage({ searchParams }: { searchParams: { kind?: string } }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return <SignedOut />;

  const kind: MakeKind | null = isMakeKind(searchParams.kind) ? searchParams.kind : null;
  const [user, rows, costumes, knickknacks] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { name: true, email: true, image: true, totalWasteDivertedKg: true, createdAt: true } }),
    db.costumeDesign.findMany({ where: { userId, ...(kind ? { kind } : {}) }, orderBy: { createdAt: "desc" }, take: 24, select: DESIGN_CARD_SELECT }),
    db.costumeDesign.count({ where: { userId, kind: "costume" } }),
    db.costumeDesign.count({ where: { userId, kind: "knickknack" } }),
  ]);
  if (!user) redirect("/auth/signin?callbackUrl=%2Fprofile");
  const designs = rows.map(toDesignCard);
  const since = new Date(user.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="pb-20 pt-16 lg:pb-28">
      <Container className="pt-8 lg:pt-10">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-6">
          {/* min width: on phones the button drops under the name instead of squeezing it */}
          <div className="min-w-[12rem] flex-1">
            {user.image ? (
              <Image src={user.image} alt="" width={56} height={56} className="mb-5 h-14 w-14 rounded-full border border-line" />
            ) : (
              <span className="mb-5 grid h-14 w-14 place-items-center rounded-full border border-line bg-ground-raised" aria-hidden="true">
                <Mark className="h-8 w-8" />
              </span>
            )}
            <Heading level={1} size="h2">{user.name ?? "Your designs"}</Heading>
            {user.email && <p className="mt-1 truncate text-small text-ink-body">{user.email}</p>}
            <p className="mt-0.5 text-caption text-ink-muted">Joined {since}</p>
          </div>
          <Button asChild>
            <Link href="/design">
              New design <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <dl className="nums mt-10 grid grid-cols-[1.4fr_1fr_1fr] divide-x divide-line border-y border-line sm:grid-cols-3">
          {[
            { k: "Kept from landfill", v: formatWaste(user.totalWasteDivertedKg), tone: "text-sage" },
            { k: "Costumes", v: String(costumes) },
            { k: "Knick-knacks", v: String(knickknacks) },
          ].map((s, i) => (
            <div key={s.k} className={cn("flex flex-col py-5", i === 0 ? "pr-4" : "px-4 sm:px-6")}>
              <dt className="text-caption text-ink-muted">{s.k}</dt>
              <dd className={cn("mt-auto pt-1 text-h3-sm font-light text-ink lg:text-h3", s.tone)}>{s.v}</dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby="your-designs" className="mt-14">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
            <h2 id="your-designs" className="font-display text-h3-sm text-ink lg:text-h3">Your designs</h2>
            <SegmentedControl label="Show" value={kind ?? "all"} options={FILTERS} />
          </div>

          {designs.length > 0 ? (
            <ul className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {designs.map((d) => (
                <li key={d.id}>
                  <DesignCard design={d} as="h3" />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-6">
              <div className="lg:col-span-4">
                <p className="text-lead-sm text-ink lg:text-lead">No {kind ? KIND_LABEL[kind].many : "designs"} yet.</p>
                <p className="mt-2 max-w-sm text-body text-ink-body">Everything you design while signed in is kept here, painted or not.</p>
              </div>
              <PresetShelf className="lg:col-span-8" kinds={kind ? [kind] : undefined} />
            </div>
          )}
        </section>
      </Container>
    </div>
  );
}
