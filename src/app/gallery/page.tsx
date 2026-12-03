import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatWaste, formatDuration } from "@/lib/utils";

export const metadata = {
  title: "Gallery",
  description: "Browse community-designed sustainable Halloween costumes",
};

async function getPublicDesigns() {
  try {
    return await db.costumeDesign.findMany({
      where: { isPublic: true },
      orderBy: { createdAt: "desc" },
      take: 24,
      select: {
        id: true,
        costumeName: true,
        concept: true,
        renderImageUrl: true,
        wasteDivertedKg: true,
        estimatedTimeHours: true,
        difficultyLevel: true,
        likes: true,
        createdAt: true,
      },
    });
  } catch { return []; }
}

type Design = {
  id: string;
  costumeName: string;
  concept: string;
  renderImageUrl: string | null;
  wasteDivertedKg: number;
  estimatedTimeHours: number;
  difficultyLevel: string;
  likes: number;
  createdAt: Date;
};

export default async function GalleryPage() {
  const designs = await getPublicDesigns();

  return (
    <div className="min-h-screen bg-night pt-28 pb-20 px-6 md:px-12">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-16 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-bone-faint mb-3">Community</p>
            <h1 className="font-display uppercase tracking-wide text-5xl md:text-6xl text-bone leading-none">
              The <em className="text-ember">gallery</em>
            </h1>
            <p className="mt-3 text-xs text-bone-muted font-mono">
              {designs.length} costume{designs.length !== 1 ? "s" : ""} shared
            </p>
          </div>
          <Link
            href="/design"
            className="inline-flex items-center gap-2 rounded-md bg-ember px-5 py-2.5 text-xs font-semibold text-night hover:bg-ember-light transition-colors shrink-0 shadow-md shadow-ember/25"
          >
            Create yours →
          </Link>
        </div>

        {designs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-6 py-32 text-center">
            <span className="text-6xl">🎃</span>
            <div>
              <h2 className="font-display uppercase tracking-wide text-3xl text-bone">Empty for now</h2>
              <p className="mt-2 text-xs text-bone-muted">Be the first to design and share a costume</p>
            </div>
            <Link
              href="/design"
              className="inline-flex items-center gap-2 rounded-md bg-ember px-6 py-3 text-sm font-semibold text-night hover:bg-ember-light transition-colors shadow-md shadow-ember/25"
            >
              Start designing
            </Link>
          </div>
        ) : (
          <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-3 bg-bone/10 rounded-lg overflow-hidden border border-bone/10">
            {designs.map((design: Design) => (
              <Link
                key={design.id}
                href={`/design/${design.id}`}
                className="group relative bg-night hover:bg-night-raised transition-colors"
              >
                {/* Image */}
                <div className="relative aspect-square bg-night-deep overflow-hidden">
                  {design.renderImageUrl ? (
                    <Image
                      src={design.renderImageUrl}
                      alt={design.costumeName}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 640px) 100vw, 33vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-5xl">🎃</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-night via-night/20 to-transparent" />
                </div>

                {/* Info */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display uppercase tracking-wide text-lg text-bone group-hover:text-ember transition-colors leading-tight">
                        {design.costumeName}
                      </h3>
                      <p className="mt-1 text-xs text-bone-muted line-clamp-2 leading-relaxed">{design.concept}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-4 text-[10px] font-mono text-bone-faint uppercase tracking-wide">
                    <span className="text-moss-light">{formatWaste(design.wasteDivertedKg)}</span>
                    <span>{formatDuration(design.estimatedTimeHours)}</span>
                    <span className={
                      design.difficultyLevel === "easy" ? "text-moss-light"
                      : design.difficultyLevel === "medium" ? "text-amber-300"
                      : "text-red-400"
                    }>
                      {design.difficultyLevel}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
