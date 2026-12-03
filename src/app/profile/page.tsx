import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatWaste, formatDuration } from "@/lib/utils";

export const metadata = { title: "Profile" };

type DesignRow = {
  id: string;
  costumeName: string;
  concept: string;
  renderImageUrl: string | null;
  wasteDivertedKg: number;
  estimatedTimeHours: number;
  difficultyLevel: string;
  createdAt: Date;
};

async function getUserDesigns(userId: string): Promise<DesignRow[]> {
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
      <div className="min-h-screen bg-night pt-28 flex flex-col items-center justify-center gap-8 px-4 text-center">
        <span className="text-6xl">👻</span>
        <div>
          <h1 className="font-display uppercase tracking-wide text-3xl text-bone">Sign in to continue</h1>
          <p className="mt-2 text-xs text-bone-muted">Save your designs and track your sustainability impact</p>
        </div>
        <Link
          href="/auth/signin"
          className="inline-flex items-center gap-2 rounded-md bg-ember px-6 py-3 text-sm font-semibold text-night hover:bg-ember-light transition-colors shadow-md shadow-ember/25"
        >
          Sign in →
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
    <div className="min-h-screen bg-night pt-28 pb-20 px-6 md:px-12">
      <div className="mx-auto max-w-4xl">

        {/* Profile header */}
        <div className="mb-16 flex items-start gap-5">
          {user.image ? (
            <Image
              src={user.image}
              alt={user.name ?? "User"}
              width={56}
              height={56}
              className="rounded-md border border-bone/15 shrink-0"
            />
          ) : (
            <div className="h-14 w-14 rounded-md border border-bone/15 bg-night-raised flex items-center justify-center text-xl shrink-0">
              👻
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-display uppercase tracking-wide text-3xl text-bone">
              {user.name ?? "Anonymous"}
            </h1>
            <p className="text-xs text-bone-muted mt-0.5">{user.email}</p>
            <p className="text-xs text-bone-faint mt-1">
              Since {new Date(user.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </p>
          </div>
          <Link
            href="/design"
            className="inline-flex items-center gap-2 rounded-md bg-ember px-5 py-2.5 text-xs font-semibold text-night hover:bg-ember-light transition-colors shrink-0 shadow-md shadow-ember/25"
          >
            New design
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-px bg-bone/10 rounded-lg overflow-hidden border border-bone/10 mb-16">
          <div className="bg-night p-8">
            <p className="text-xs font-mono uppercase tracking-widest text-bone-faint mb-3">Waste diverted</p>
            <p className="font-display uppercase tracking-wide text-5xl text-moss-light">{formatWaste(user.totalWasteDivertedKg)}</p>
            <p className="text-xs text-bone-muted mt-1">kept from landfill</p>
          </div>
          <div className="bg-night p-8">
            <p className="text-xs font-mono uppercase tracking-widest text-bone-faint mb-3">Costumes made</p>
            <p className="font-display uppercase tracking-wide text-5xl text-ember">{user.generationsUsed}</p>
            <p className="text-xs text-bone-muted mt-1">total designs</p>
          </div>
        </div>

        {/* Designs */}
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.25em] text-bone-faint mb-6">Your designs</p>

          {designs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-5 py-20 text-center border border-dashed border-bone/20 rounded-lg">
              <span className="text-5xl">🎃</span>
              <p className="text-xs font-mono text-bone-muted">No designs yet</p>
              <Link
                href="/design"
                className="inline-flex items-center gap-2 rounded-md bg-ember px-5 py-2.5 text-xs font-semibold text-night hover:bg-ember-light transition-colors shadow-md shadow-ember/25"
              >
                Create your first →
              </Link>
            </div>
          ) : (
            <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-3 bg-bone/10 rounded-lg overflow-hidden border border-bone/10">
              {designs.map((design: DesignRow) => (
                <Link
                  key={design.id}
                  href={`/design/${design.id}`}
                  className="group bg-night hover:bg-night-raised transition-colors"
                >
                  <div className="relative aspect-video bg-night-deep overflow-hidden">
                    {design.renderImageUrl ? (
                      <Image
                        src={design.renderImageUrl}
                        alt={design.costumeName}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="400px"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-4xl">🎃</div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-night/80 to-transparent" />
                  </div>
                  <div className="p-5">
                    <h3 className="font-display uppercase tracking-wide text-lg text-bone group-hover:text-ember transition-colors">
                      {design.costumeName}
                    </h3>
                    <div className="mt-2 flex items-center gap-3 text-[10px] font-mono text-bone-faint uppercase">
                      <span className="text-moss-light">{formatWaste(design.wasteDivertedKg)}</span>
                      <span>{formatDuration(design.estimatedTimeHours)}</span>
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
