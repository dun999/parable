import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Leaf, Sparkles, Clock, LogIn } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/Button";
import { formatWaste, formatDuration, difficultyBg } from "@/lib/utils";

export const metadata = { title: "Profile" };

async function getUserDesigns(userId: string) {
  return db.costumeDesign.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      costumeName: true,
      concept: true,
      renderImageUrl: true,
      wasteDivertedKg: true,
      estimatedTimeHours: true,
      difficultyLevel: true,
      createdAt: true,
    },
  });
}

export default async function ProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4 text-center">
        <div className="text-6xl">👻</div>
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Sign in to see your profile</h1>
          <p className="mt-2 text-zinc-500">Save your designs and track your sustainability impact</p>
        </div>
        <Link href="/auth/signin">
          <Button size="lg">
            <LogIn className="h-4 w-4" />
            Sign in
          </Button>
        </Link>
      </div>
    );
  }

  const [user, designs] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id as string },
      select: { name: true, email: true, image: true, totalWasteDivertedKg: true, generationsUsed: true, createdAt: true },
    }),
    getUserDesigns(session.user.id as string),
  ]);

  if (!user) redirect("/auth/signin");

  return (
    <div className="min-h-screen bg-zinc-950 py-12 px-4">
      <div className="mx-auto max-w-4xl">
        {/* Profile header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 mb-10">
          <div className="relative">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name ?? "User"}
                width={80}
                height={80}
                className="rounded-2xl border-2 border-zinc-700"
              />
            ) : (
              <div className="h-20 w-20 rounded-2xl border-2 border-zinc-700 bg-zinc-800 flex items-center justify-center text-3xl">
                👻
              </div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-zinc-100">{user.name ?? "Anonymous"}</h1>
            <p className="text-sm text-zinc-500">{user.email}</p>
            <p className="text-xs text-zinc-600 mt-1">
              Member since {new Date(user.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </p>
          </div>
          <Link href="/design">
            <Button>
              <Sparkles className="h-4 w-4" />
              New design
            </Button>
          </Link>
        </div>

        {/* Impact stats */}
        <div className="grid grid-cols-2 gap-4 mb-10">
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6">
            <div className="flex items-center gap-2 mb-2">
              <Leaf className="h-5 w-5 text-emerald-400" />
              <span className="text-sm text-emerald-400 font-medium">Waste diverted</span>
            </div>
            <p className="text-3xl font-black text-emerald-400">{formatWaste(user.totalWasteDivertedKg)}</p>
            <p className="text-xs text-zinc-600 mt-1">kept from landfill</p>
          </div>
          <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-6">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-5 w-5 text-orange-400" />
              <span className="text-sm text-orange-400 font-medium">Costumes created</span>
            </div>
            <p className="text-3xl font-black text-orange-400">{user.generationsUsed}</p>
            <p className="text-xs text-zinc-600 mt-1">total designs</p>
          </div>
        </div>

        {/* Designs */}
        <div>
          <h2 className="text-xl font-semibold text-zinc-100 mb-5">Your designs</h2>

          {designs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-16 text-center rounded-2xl border border-dashed border-zinc-800">
              <div className="text-5xl">🎃</div>
              <p className="text-zinc-500">No designs yet — create your first sustainable costume!</p>
              <Link href="/design">
                <Button size="lg">
                  <Sparkles className="h-4 w-4" />
                  Design now
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {designs.map((design: {
                id: string;
                costumeName: string;
                concept: string;
                renderImageUrl: string | null;
                wasteDivertedKg: number;
                estimatedTimeHours: number;
                difficultyLevel: string;
                createdAt: Date;
              }) => (
                <Link
                  key={design.id}
                  href={`/design/${design.id}`}
                  className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden hover:border-zinc-600 transition-all"
                >
                  <div className="relative aspect-video bg-zinc-800">
                    {design.renderImageUrl ? (
                      <Image
                        src={design.renderImageUrl}
                        alt={design.costumeName}
                        fill
                        className="object-cover"
                        sizes="400px"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-4xl">🎃</div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <div className="absolute bottom-2 left-2">
                      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border ${difficultyBg(design.difficultyLevel)}`}>
                        {design.difficultyLevel}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-zinc-100 truncate group-hover:text-orange-400 transition-colors">
                      {design.costumeName}
                    </h3>
                    <div className="mt-2 flex items-center gap-3 text-xs text-zinc-500">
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
    </div>
  );
}
