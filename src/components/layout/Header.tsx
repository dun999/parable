"use client";

import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";
import { Leaf, Sparkles, LogIn, LogOut, User, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function Header() {
  const { data: session, status } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-purple-600 shadow-lg shadow-orange-500/20 group-hover:shadow-orange-500/40 transition-shadow">
            <Leaf className="h-4 w-4 text-white" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold text-zinc-100 tracking-tight">
            Parable
          </span>
        </Link>

        {/* Nav */}
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/gallery" className="text-sm text-zinc-400 hover:text-zinc-100 transition-colors">
            Gallery
          </Link>
          <Link href="/design" className="text-sm text-zinc-400 hover:text-zinc-100 transition-colors">
            Design
          </Link>
          <Link href="/#how-it-works" className="text-sm text-zinc-400 hover:text-zinc-100 transition-colors">
            How it works
          </Link>
        </nav>

        {/* Auth */}
        <div className="flex items-center gap-3">
          {status === "loading" ? (
            <div className="h-8 w-24 animate-pulse rounded-lg bg-zinc-800" />
          ) : session ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
                aria-expanded={menuOpen}
                aria-haspopup="true"
              >
                {session.user?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={session.user.image}
                    alt={session.user.name ?? "User"}
                    className="h-6 w-6 rounded-full"
                  />
                ) : (
                  <User className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="hidden sm:block max-w-24 truncate">
                  {session.user?.name?.split(" ")[0] ?? "Account"}
                </span>
                <ChevronDown className={cn("h-3 w-3 transition-transform", menuOpen && "rotate-180")} />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/50 py-1"
                  role="menu"
                >
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    <User className="h-4 w-4" />
                    Profile
                  </Link>
                  <hr className="my-1 border-zinc-800" />
                  <button
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); void signOut(); }}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void signIn()}
                className="hidden sm:flex"
              >
                <LogIn className="h-4 w-4" />
                Sign in
              </Button>
              <Link href="/design">
                <Button size="sm">
                  <Sparkles className="h-4 w-4" />
                  Start designing
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
