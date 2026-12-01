import Image from "next/image";
import Link from "next/link";
import { Clock, Leaf, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { db } from "@/lib/db";
import { formatWaste, formatDuration, difficultyBg } from "@/lib/utils";
import type { CostumeDesignResponse } from "@/lib/types";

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
  } catch {
    return [];
  }
}

export default async function GalleryPage() {
  const designs = await getPublicDesigns();

  return (
    <div className="min-h-screen bg-zinc-950 py-12 px-4">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-zinc-100">Community Gallery</h1>
            <p className="mt-1 text-sm text-zinc-500">
              {designs.length} sustainable costume{designs.length !== 1 ? "s" : ""} designed by the community
            </p>
          </div>
          <Link href="/design">
            <Button>
              <Sparkles className="h-4 w-4" />
              Create yours
            </Button>
          </Link>
        </div>

        {designs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
            <div className="text-6xl">🎃</div>
            <h2 className="text-xl font-semibold text-zinc-300">No public designs yet</h2>
            <p className="text-zinc-500 max-w-sm">
              Be the first to design and share a sustainable Halloween costume!
            </p>
            <Link href="/design">
              <Button size="lg">
                <Sparkles className="h-4 w-4" />
                Start designing
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {designs.map((design: {
            id: string;
            costumeName: string;
            concept: string;
            renderImageUrl: string | null;
            wasteDivertedKg: number;
            estimatedTimeHours: number;
            difficultyLevel: string;
            likes: number;
            createdAt: Date;
          }) => (
              <Link
                key={design.id}
                href={`/design/${design.id}`}
                className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden hover:border-zinc-600 transition-all duration-200 hover:shadow-xl hover:shadow-black/30"
              >
                {/* Image */}
                <div className="relative aspect-square bg-zinc-800">
                  {design.renderImageUrl ? (
                    <Image
                      src={design.renderImageUrl}
                      alt={`${design.costumeName} costume`}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-5xl">🎃</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2">
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border ${difficultyBg(design.difficultyLevel)}`}>
                      {design.difficultyLevel}
                    </span>
                  </div>
                </div>

                {/* Info */}
                <div className="p-4">
                  <h3 className="font-semibold text-zinc-100 truncate group-hover:text-orange-400 transition-colors">
                    {design.costumeName}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                    {design.concept}
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500">
                    <span className="flex items-center gap-1 text-emerald-500">
                      <Leaf className="h-3 w-3" />
                      {formatWaste(design.wasteDivertedKg)}
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDuration(design.estimatedTimeHours)}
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
