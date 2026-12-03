import { db } from "@/lib/db";
import { KIND_LABEL, type MakeKind, isMakeKind } from "@/lib/make/kind";
import { DESIGN_CARD_SELECT, type DesignCardData, toDesignCard } from "@/lib/make/saved";
import { DesignCard } from "@/components/features/DesignCard";
import { PresetShelf } from "@/components/features/PresetShelf";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

export const metadata = {
  title: "Gallery",
  description: "Halloween costumes and knick-knacks made from household recycling, shared by the people who made them.",
};

const FILTERS = [
  { value: "all", label: "All", href: "/gallery" },
  { value: "costume", label: "Costumes", href: "/gallery?kind=costume" },
  { value: "knickknack", label: "Knick-knacks", href: "/gallery?kind=knickknack" },
];

async function getPublicDesigns(kind: MakeKind | null): Promise<DesignCardData[]> {
  try {
    const rows = await db.costumeDesign.findMany({
      where: { isPublic: true, ...(kind ? { kind } : {}) },
      orderBy: { createdAt: "desc" },
      take: 24,
      select: DESIGN_CARD_SELECT,
    });
    return rows.map(toDesignCard);
  } catch (err) {
    console.error("Gallery query failed:", err);
    return [];
  }
}

export default async function GalleryPage({ searchParams }: { searchParams: { kind?: string } }) {
  const kind = isMakeKind(searchParams.kind) ? searchParams.kind : null;
  const designs = await getPublicDesigns(kind);

  return (
    <div className="pb-20 pt-16 lg:pb-28">
      <Container className="pt-8 lg:pt-10">
        <Heading level={1} size="h2">The gallery</Heading>
        <p className="mt-2 max-w-2xl text-body text-ink-body">Costumes and knick-knacks made from household recycling, shared by the people who made them.</p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-line py-3">
          <SegmentedControl label="Show" value={kind ?? "all"} options={FILTERS} />
          {designs.length > 0 && (
            <p className="nums text-small text-ink-muted">
              {designs.length} {designs.length === 1 ? "design" : "designs"}
            </p>
          )}
        </div>

        {designs.length > 0 ? (
          <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {designs.map((d) => (
              <li key={d.id}>
                <DesignCard design={d} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-10 grid gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-4">
              <h2 className="font-display text-h3-sm text-ink lg:text-h3">{kind ? `No ${KIND_LABEL[kind].many} shared yet` : "Nothing shared yet"}</h2>
              <p className="mt-3 max-w-sm text-body text-ink-body">
                When people share what they&apos;ve made, it shows up here. Until then, open one of ours in the studio and make it yours.
              </p>
            </div>
            <PresetShelf className="lg:col-span-8" kinds={kind ? [kind] : undefined} />
          </div>
        )}
      </Container>
    </div>
  );
}
