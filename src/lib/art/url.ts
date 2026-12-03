/**
 * URL for an engraved SVG served by /art/[...slug], with a version query. The version is a
 * hash of the code that draws the art (computed in next.config.mjs), so a browser keeps a
 * drawing cached until the drawing itself changes, then fetches the new one at once instead
 * of showing an older render. Safe to import from client components.
 */
export const ART_VERSION = process.env.NEXT_PUBLIC_ART_VERSION || "dev";

export function artUrl(path: string): string {
  return `${path}?v=${ART_VERSION}`;
}
