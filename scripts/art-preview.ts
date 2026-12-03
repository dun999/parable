/**
 * Dev tool: render parts, figures and scenes to test-results/art-preview so they can be
 * screenshotted and inspected without running Next.
 *   npx tsx scripts/art-preview.ts [figure|part|scene] [ids...]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PRESETS, PRESET_BY_ID, type CostumeId } from "../src/lib/costume/catalog";
import { renderFigureSvg, renderPartSvg } from "../src/lib/art/render";
import { SCENES } from "../src/lib/art/scenes";

const out = join(process.cwd(), "test-results", "art-preview");
mkdirSync(out, { recursive: true });

const [kind = "figure", ...ids] = process.argv.slice(2);
const files: { name: string; svg: string; bytes: number; ms: number }[] = [];

function time<T>(fn: () => T): [T, number] {
  const t = performance.now();
  const v = fn();
  return [v, Math.round(performance.now() - t)];
}

if (kind === "figure") {
  const list = ids.length ? ids : PRESETS.map((p) => p.id);
  for (const id of list) {
    const p = PRESET_BY_ID[id as CostumeId];
    if (!p) continue;
    const [svg, ms] = time(() => renderFigureSvg(id, p.look, { title: p.name }));
    files.push({ name: `figure-${id}.svg`, svg, bytes: svg.length, ms });
  }
} else if (kind === "part") {
  for (const id of ids) {
    const [svg, ms] = time(() => renderPartSvg(id));
    if (svg) files.push({ name: `part-${id}.svg`, svg, bytes: svg.length, ms });
  }
} else if (kind === "scene") {
  for (const id of ids.length ? ids : Object.keys(SCENES)) {
    const scene = SCENES[id];
    if (!scene) continue;
    const [svg, ms] = time(() => scene());
    files.push({ name: `scene-${id}.svg`, svg, bytes: svg.length, ms });
  }
}

for (const f of files) {
  writeFileSync(join(out, f.name), f.svg);
  console.log(`${f.name.padEnd(34)} ${(f.bytes / 1024).toFixed(0).padStart(5)} KB  ${f.ms} ms`);
}

const html = `<!doctype html><html><body style="margin:0;background:#0a0a0f;display:flex;flex-wrap:wrap;gap:0">
${files.map((f) => `<img src="${f.name}" style="height:${kind === "scene" ? "auto;width:100%" : "760px"}">`).join("")}
</body></html>`;
writeFileSync(join(out, `index-${kind}.html`), html);
