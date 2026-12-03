import { NextResponse } from "next/server";
import { PARTS, PRESETS, PRESET_BY_ID, type CostumeId } from "@/lib/costume/catalog";
import { renderBaseSvg, renderFigureSvg, renderPartSvg } from "@/lib/art/render";
import { SCENES } from "@/lib/art/scenes";

/**
 * Engraved artwork, generated from code at build time.
 *   /art/figure/{costume}.svg   complete miniature
 *   /art/part/{partId}.svg      one recolorable part on the figure canvas
 *   /art/scene/{sceneId}.svg    backgrounds and illustrations
 *   /art/base.svg               the jar-lid base
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams(): { slug: string[] }[] {
  return [
    ...PRESETS.map((p) => ({ slug: ["figure", `${p.id}.svg`] })),
    ...PARTS.map((p) => ({ slug: ["part", `${p.id}.svg`] })),
    ...Object.keys(SCENES).map((id) => ({ slug: ["scene", `${id}.svg`] })),
    { slug: ["base.svg"] },
  ];
}

function render(slug: string[]): string | null {
  const [kind, file] = slug;
  if (kind === "base.svg" && !file) return renderBaseSvg();
  if (!file?.endsWith(".svg")) return null;
  const id = file.slice(0, -4);
  if (kind === "figure") {
    const preset = PRESET_BY_ID[id as CostumeId];
    return preset ? renderFigureSvg(id, preset.look, { title: preset.name }) : null;
  }
  if (kind === "part") return renderPartSvg(id);
  if (kind === "scene") return SCENES[id]?.() ?? null;
  return null;
}

export function GET(_req: Request, { params }: { params: { slug: string[] } }): NextResponse {
  const svg = render(params.slug);
  if (!svg) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800",
      // Our SVGs never need scripts; lock them down in case one is opened directly.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
