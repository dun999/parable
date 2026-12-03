/**
 * URL for an engraved SVG served by /art/[...slug], with a version query. The version is a
 * hash of the code that draws the art (computed in next.config.mjs), so a browser keeps a
 * drawing cached until the drawing itself changes, then fetches the new one at once instead
 * of showing an older render. Safe to import from client components, which is why this reads
 * process.env instead of lib/env.ts: Next inlines NEXT_PUBLIC_ values into the browser bundle
 * only where the code says process.env.NEXT_PUBLIC_… literally.
 */
export const ART_VERSION = process.env.NEXT_PUBLIC_ART_VERSION || "dev";

export function artUrl(path: string): string {
  return `${path}?v=${ART_VERSION}`;
}
