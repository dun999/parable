"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signIn, signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { Mark } from "./Mark";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/design", label: "Design" },
  { href: "/gallery", label: "Gallery" },
  { href: "/#how-it-works", label: "How it works", wide: true },
];

export function Header() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => (href.startsWith("/#") ? false : pathname.startsWith(href));

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-5">
      <div
        className={cn(
          "pointer-events-auto flex w-full max-w-[880px] items-center gap-1 rounded-full py-1.5 pl-2 pr-1.5 transition-[background-color,box-shadow,backdrop-filter] duration-500",
          scrolled
            ? "bg-[#0d0c12]/80 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8),inset_0_0_0_1px_rgba(239,227,200,0.06)] backdrop-blur-xl"
            : "bg-[#0d0c12]/40 backdrop-blur-md",
        )}
      >
        <Link href="/" className="group flex shrink-0 items-center gap-2 rounded-full py-1 pl-1.5 pr-3" aria-label="Parable, home">
          <Mark className="h-7 w-7 transition-transform duration-500 group-hover:-rotate-12" />
          <span className="font-display text-[1.35rem] leading-none text-paper">Parable</span>
        </Link>

        <nav className="flex flex-1 items-center justify-center gap-0.5" aria-label="Main navigation">
          {NAV.map(({ href, label, wide }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-1.5 text-[13px] transition-colors sm:px-4",
                wide && "hidden md:block",
                isActive(href) ? "bg-paper/[0.08] text-paper" : "text-bone-muted hover:text-paper",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          {status === "loading" ? (
            <div className="h-8 w-20 animate-pulse rounded-full bg-paper/5" />
          ) : session ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-[13px] text-bone-muted transition-colors hover:text-paper"
                aria-expanded={open}
                aria-haspopup="menu"
              >
                {session.user?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={session.user.image} alt="" className="h-7 w-7 rounded-full" />
                ) : (
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-ember/20 text-xs font-semibold text-ember">
                    {session.user?.name?.[0] ?? "?"}
                  </span>
                )}
                <span className="hidden sm:inline">{session.user?.name?.split(" ")[0]}</span>
              </button>
              {open && (
                <div role="menu" className="absolute right-0 top-full mt-3 w-44 overflow-hidden rounded-2xl bg-[#14121b] py-1.5 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.9)]">
                  <Link role="menuitem" href="/profile" className="block px-4 py-2 text-sm text-bone-muted transition-colors hover:bg-paper/5 hover:text-paper" onClick={() => setOpen(false)}>
                    Your designs
                  </Link>
                  <button role="menuitem" className="block w-full px-4 py-2 text-left text-sm text-bone-muted transition-colors hover:bg-paper/5 hover:text-paper" onClick={() => { setOpen(false); void signOut(); }}>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={() => void signIn()} className="hidden rounded-full px-3 py-1.5 text-[13px] text-bone-muted transition-colors hover:text-paper sm:block">
              Sign in
            </button>
          )}
          <Link
            href="/design"
            className="whitespace-nowrap rounded-full bg-ember px-4 py-2 text-[13px] font-semibold text-night transition-[background-color,transform] hover:bg-ember-light active:scale-[0.97]"
          >
            Start
          </Link>
        </div>
      </div>
    </header>
  );
}
