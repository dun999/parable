import { NextResponse } from "next/server";
import { PARTS, PRESETS, PRESET_BY_ID, type CostumeId } from "@/lib/costume/catalog";
import * as kk from "@/lib/knickknack/catalog";
import { renderBaseSvg, renderFigureSvg, renderKnickknackSvg, renderPartSvg, renderPlinthSvg } from "@/lib/art/render";
import { SCENES } from "@/lib/art/scenes";
import { env } from "@/lib/env";

/**
 * Engraved artwork, generated from code at build time.
 *   /art/figure/{costume}.svg       complete costume miniature
 *   /art/knickknack/{id}.svg        complete knick-knack on its plinth
 *   /art/part/{partId}.svg          one recolorable part (figure or shelf canvas)
 *   /art/scene/{sceneId}.svg        backgrounds and illustrations
 *   /art/base.svg, /art/plinth.svg  the jar-lid bases
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams(): { slug: string[] }[] {
  return [
    ...PRESETS.map((p) => ({ slug: ["figure", `${p.id}.svg`] })),
    ...kk.PRESETS.map((p) => ({ slug: ["knickknack", `${p.id}.svg`] })),
    ...PARTS.map((p) => ({ slug: ["part", `${p.id}.svg`] })),
    ...kk.PARTS.map((p) => ({ slug: ["part", `${p.id}.svg`] })),
    ...Object.keys(SCENES).map((id) => ({ slug: ["scene", `${id}.svg`] })),
    { slug: ["base.svg"] },
    { slug: ["plinth.svg"] },
  ];
}

function render(slug: string[]): string | null {
  const [kind, file] = slug;
  if (kind === "base.svg" && !file) return renderBaseSvg();
  if (kind === "plinth.svg" && !file) return renderPlinthSvg();
  if (!file?.endsWith(".svg")) return null;
  const id = file.slice(0, -4);
  if (kind === "figure") {
    const preset = PRESET_BY_ID[id as CostumeId];
    return preset ? renderFigureSvg(id, preset.look, { title: preset.name }) : null;
  }
  if (kind === "knickknack") {
    const preset = kk.PRESET_BY_ID[id as kk.KnickknackId];
    return preset ? renderKnickknackSvg(id, preset.look, { title: preset.name }) : null;
  }
  if (kind === "part") return renderPartSvg(id);
  if (kind === "scene") return SCENES[id]?.() ?? null;
  return null;
}

// Pages link the art with ?v=<hash of the art code> (lib/art/url.ts), so a new drawing gets
// a new URL and the long cache never serves an old one. In development the drawings change
// on every save, so they are never cached there.
const CACHE_CONTROL =
  env.NODE_ENV === "production" ? "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800" : "no-store";

export function GET(_req: Request, { params }: { params: { slug: string[] } }): NextResponse {
  const svg = render(params.slug);
  if (!svg) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": CACHE_CONTROL,
      // Our SVGs never need scripts; lock them down in case one is opened directly.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
