/**
 * Dev tool: rasterize a look the way the render route does (reference image for the
 * image model) and report any color expressions librsvg would not understand.
 *   npx tsx scripts/figure-png.ts [presetId] [out.png]
 */
import { writeFileSync } from "node:fs";
import { PRESET_BY_ID, type CostumeId } from "../src/lib/costume/catalog";
import { renderFigureSvg } from "../src/lib/art/render";
import { flattenSvgColors } from "../src/lib/art/flatten";
import { figurePng } from "../src/lib/art/raster";

const [id = "knight", out = "test-results/figure-ref.png"] = process.argv.slice(2);
const look = PRESET_BY_ID[id as CostumeId]?.look;
if (!look) throw new Error(`Unknown preset ${id}`);
async function main() {
  const flat = flattenSvgColors(renderFigureSvg("ref", look!, { base: false }), look);
  const leftovers = flat.match(/(var\(|color-mix\()[^"]{0,60}/g) ?? [];
  console.log(`unresolved color expressions: ${leftovers.length}`, leftovers.slice(0, 3));
  const t = performance.now();
  const png = await figurePng(look!, 1024);
  writeFileSync(out, png);
  console.log(`${out}: ${(png.length / 1024).toFixed(0)} KB in ${(performance.now() - t).toFixed(0)} ms`);
}

void main();
