import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The custom type scale (tailwind.config.ts fontSize) must be known to tailwind-merge,
// otherwise `text-small` reads as a colour and is dropped next to `text-ink`.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "display-sm", "h2", "h2-sm", "h3", "h3-sm", "lead", "lead-sm", "body", "small", "caption"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "smooth" unless the reader asked for reduced motion: script scrolling ignores the CSS setting. */
export function scrollBehavior(): ScrollBehavior {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

export function formatWaste(kg: number): string {
  if (kg >= 1) return `${kg.toFixed(1)} kg`;
  return `${(kg * 1000).toFixed(0)} g`;
}

export function formatDuration(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours === 1) return "1 hour";
  return `${hours} hours`;
}

export function difficultyColor(level: string): string {
  switch (level) {
    case "easy": return "text-emerald-400";
    case "medium": return "text-amber-400";
    case "hard": return "text-red-400";
    default: return "text-zinc-400";
  }
}

export function difficultyBg(level: string): string {
  switch (level) {
    case "easy": return "bg-emerald-400/10 text-emerald-400 border-emerald-400/20";
    case "medium": return "bg-amber-400/10 text-amber-400 border-amber-400/20";
    case "hard": return "bg-red-400/10 text-red-400 border-red-400/20";
    default: return "bg-zinc-400/10 text-zinc-400";
  }
}

export function generateSessionId(): string {
  return crypto.randomUUID();
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  const key = "parable_session";
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(key, id);
  }
  return id;
}
