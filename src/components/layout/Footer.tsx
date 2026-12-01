import Link from "next/link";
import { Leaf, ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-zinc-800/60 bg-zinc-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-purple-600">
                <Leaf className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-bold text-zinc-100">Parable</span>
            </div>
            <p className="text-sm text-zinc-500 max-w-sm leading-relaxed">
              Transform your household waste into creative Halloween costumes with AI. 
              Sustainable, creative, and unique — every costume tells a story.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <a
                href="https://github.com"
                className="text-zinc-500 hover:text-zinc-300 transition-colors"
                aria-label="GitHub repository"
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-zinc-300 mb-3">Product</h3>
            <ul className="space-y-2">
              {[
                ["Start Designing", "/design"],
                ["Gallery", "/gallery"],
                ["How It Works", "/#how-it-works"],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-zinc-300 mb-3">About</h3>
            <ul className="space-y-2">
              {[
                ["Sustainability", "/#impact"],
                ["Open Source", "https://github.com"],
                ["Kiroween 2026", "https://kiro.dev"],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-zinc-800/60 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-zinc-600">
            © {new Date().getFullYear()} Parable · useparable.xyz · Built for Kiroween 2026
          </p>
          <div className="flex items-center gap-1 text-xs text-zinc-600">
            <Leaf className="h-3 w-3 text-emerald-600" />
            <span>Turning waste into wonder</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
