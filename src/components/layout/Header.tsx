"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Menu as MenuIcon, X } from "lucide-react";
import { Mark } from "./Mark";
import { Button } from "@/components/ui/Button";
import { CONTAINER } from "@/components/ui/Container";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/gallery", label: "Gallery" },
  { href: "/#how-it-works", label: "How it works" },
];

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="-ml-1 flex h-11 shrink-0 items-center gap-2.5 rounded-lg px-1" aria-label="Parable, home">
      <Mark className="h-7 w-7" />
      <span className="font-display text-[23px] leading-none text-ink">Parable</span>
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [scrolled, setScrolled] = useState(false);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // a link in the sheet navigates; close the sheet when the page changes
  useEffect(() => setSheet(false), [pathname]);

  const active = (href: string) => !href.startsWith("/#") && pathname.startsWith(href);
  // in the studio the page's own button is the primary action; a second "Start designing" would compete
  const inStudio = pathname.startsWith("/design");
  const signInHref = `/auth/signin?callbackUrl=${encodeURIComponent(pathname || "/")}`;
  const firstName = session?.user?.name?.split(" ")[0] ?? "Account";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-colors duration-200",
        scrolled || sheet ? "border-line bg-ground" : "border-transparent bg-transparent",
      )}
    >
      <div className={cn(CONTAINER, "flex h-16 items-center gap-6")}>
        <Logo />

        {/* wide screens: the links sit on the right with the account and the one CTA */}
        <nav aria-label="Main navigation" className="ml-auto hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active(l.href) ? "page" : undefined}
              className={cn(
                "link-underline rounded-lg px-3 py-2.5 text-small",
                active(l.href) ? "text-ink decoration-current" : "text-ink-body hover:text-ink",
              )}
            >
              {l.label}
            </Link>
          ))}
          {status === "loading" ? (
            <span className="mx-3 h-5 w-14 rounded-lg bg-ink/[0.06]" aria-hidden="true" />
          ) : session ? (
            <Menu.Root modal={false}>
              <Menu.Trigger asChild>
                <button type="button" className="flex h-11 items-center gap-2 rounded-lg px-2 text-small text-ink-body transition-colors hover:text-ink" aria-label={`Account: ${firstName}`}>
                  {session.user?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={session.user.image} alt="" className="h-7 w-7 rounded-full" />
                  ) : (
                    <span className="grid h-7 w-7 place-items-center rounded-full border border-line-strong text-caption text-ink">{firstName[0]}</span>
                  )}
                  <span className="hidden lg:inline">{firstName}</span>
                </button>
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content align="end" sideOffset={8} className="z-[60] min-w-44 rounded-lg border border-line bg-ground-raised p-1 shadow-xl shadow-black/50">
                  <Menu.Item asChild>
                    <Link href="/profile" className="block rounded-lg px-3 py-2.5 text-small text-ink-body outline-none data-[highlighted]:bg-ink/[0.07] data-[highlighted]:text-ink">
                      Your designs
                    </Link>
                  </Menu.Item>
                  <Menu.Item
                    onSelect={() => void signOut()}
                    className="cursor-pointer rounded-lg px-3 py-2.5 text-small text-ink-body outline-none data-[highlighted]:bg-ink/[0.07] data-[highlighted]:text-ink"
                  >
                    Sign out
                  </Menu.Item>
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
          ) : (
            <Link href={signInHref} className="link-underline rounded-lg px-3 py-2.5 text-small text-ink-body hover:text-ink">
              Sign in
            </Link>
          )}
          {!inStudio && (
            <Button asChild className="ml-2">
              <Link href="/design">Start designing</Link>
            </Button>
          )}
        </nav>

        {/* narrow screens: one menu button opens a sheet with every link */}
        <Dialog.Root open={sheet} onOpenChange={setSheet}>
          <Dialog.Trigger asChild>
            <Button variant="icon" className="-mr-2 ml-auto md:hidden" aria-label="Menu">
              <MenuIcon className="h-5 w-5" aria-hidden="true" />
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[60] bg-ground/80 animate-fade md:hidden" />
            <Dialog.Content aria-describedby={undefined} className="fixed inset-x-0 top-0 z-[70] max-h-[100svh] overflow-y-auto border-b border-line bg-ground pb-6 shadow-2xl shadow-black/60 animate-fade md:hidden">
              <Dialog.Title className="sr-only">Menu</Dialog.Title>
              <div className={cn(CONTAINER, "flex h-16 items-center")}>
                <Logo onClick={() => setSheet(false)} />
                <Dialog.Close asChild>
                  <Button variant="icon" className="-mr-2 ml-auto" aria-label="Close menu">
                    <X className="h-5 w-5" aria-hidden="true" />
                  </Button>
                </Dialog.Close>
              </div>
              <nav aria-label="Main navigation" className={cn(CONTAINER, "pt-2")}>
                <ul className="divide-y divide-line border-y border-line">
                  {[...LINKS, ...(session ? [{ href: "/profile", label: "Your designs" }] : [])].map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        onClick={() => setSheet(false)}
                        aria-current={active(l.href) ? "page" : undefined}
                        className="flex h-14 items-center text-lead-sm text-ink-body hover:text-ink aria-[current=page]:text-ink"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    {session ? (
                      <button type="button" onClick={() => { setSheet(false); void signOut(); }} className="flex h-14 w-full items-center text-left text-lead-sm text-ink-body hover:text-ink">
                        Sign out
                      </button>
                    ) : (
                      <Link href={signInHref} onClick={() => setSheet(false)} className="flex h-14 items-center text-lead-sm text-ink-body hover:text-ink">
                        Sign in
                      </Link>
                    )}
                  </li>
                </ul>
                {!inStudio && (
                  <Button asChild className="mt-6 w-full">
                    <Link href="/design" onClick={() => setSheet(false)}>Start designing</Link>
                  </Button>
                )}
              </nav>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </header>
  );
}
