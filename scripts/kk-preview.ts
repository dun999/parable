/**
 * Dev tool: render every knick-knack part and preset, every top on every body, and the
 * presets beside the Boxbot at table scale, then screenshot the sheets.
 *   npx tsx scripts/kk-preview.ts            → test-results/kk-preview/*.svg, *.html, *.png
 *   npx tsx scripts/kk-preview.ts --no-shots  (skip the Playwright screenshots)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import * as kk from "../src/lib/knickknack/catalog";
import { PRESET_BY_ID } from "../src/lib/costume/catalog";
import { renderFigureSvg, renderKnickknackSvg, renderPartSvg, renderPlinthSvg } from "../src/lib/art/render";

const out = join(process.cwd(), "test-results", "kk-preview");
mkdirSync(out, { recursive: true });
const write = (name: string, svg: string) => {
  writeFileSync(join(out, name), svg);
  return name;
};
const bg = "#100e0b";
const page = (title: string, body: string) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>
  body{margin:0;background:${bg};color:#c2b8a3;font:13px system-ui;padding:16px}
  .row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}
  figure{margin:0;text-align:center} figcaption{padding:4px 0 10px}
  img{display:block} .cell{background:#18150f}
  </style></head><body>${body}</body></html>`;

// 1. every part alone, plus the plinth
const parts = kk.PARTS.map((p) => {
  const svg = renderPartSvg(p.id);
  if (!svg) throw new Error(`no drawing for ${p.id}`);
  return { id: p.id, file: write(`part-${p.id}.svg`, svg), bytes: svg.length };
});
write("plinth.svg", renderPlinthSvg());
writeFileSync(join(out, "parts.html"), page("parts", `<div class="row">${[{ id: "plinth", file: "plinth.svg", bytes: 0 }, ...parts]
  .map((p) => `<figure class="cell"><img src="${p.file}" width="300" height="300"><figcaption>${p.id} ${(p.bytes / 1024).toFixed(0)} KB</figcaption></figure>`).join("")}</div>`));

// 2. presets, lit and unlit
const presets = kk.PRESETS.flatMap((p) => {
  const lit = write(`preset-${p.id}.svg`, renderKnickknackSvg(p.id, p.look, { title: p.name }));
  const dark = write(`preset-${p.id}-unlit.svg`, renderKnickknackSvg(`${p.id}u`, { ...p.look, parts: { ...p.look.parts, light: kk.NONE } }));
  return [{ name: p.name, file: lit }, { name: `${p.name} (no light)`, file: dark }];
});
writeFileSync(join(out, "presets.html"), page("presets", `<div class="row">${presets.map((p) => `<figure><img src="${p.file}" width="400" height="400"><figcaption>${p.name}</figcaption></figure>`).join("")}</div>`));

// 3. every top on every body (defaults colours, no decor, lit)
const bodies = kk.partsForSlot("body");
const tops = kk.partsForSlot("top");
let grid = "";
for (const b of bodies) {
  grid += `<div class="row">`;
  for (const t of tops) {
    const look = { parts: { body: b.id, top: t.id, decor: kk.NONE, light: "kk-tealight" }, colors: { body: b.defaults, top: t.defaults, decor: { main: "#888888", trim: "#444444" }, light: kk.PART_BY_ID["kk-tealight"]!.defaults } };
    const f = write(`mix-${b.id}-${t.id}.svg`, renderKnickknackSvg(`m${b.id}${t.id}`, look));
    grid += `<figure><img src="${f}" width="260" height="260"><figcaption>${b.name} + ${t.name}</figcaption></figure>`;
  }
  grid += `</div>`;
}
writeFileSync(join(out, "mix.html"), page("tops on bodies", grid));

// 4. table scale: Boxbot beside every preset at the same px per unit, bases on one line
const boxbot = write("boxbot.svg", renderFigureSvg("boxbot", PRESET_BY_ID.boxbot.look));
const K = 0.62; // px per unit, roughly the hero table at 1440
const baseFig = 706 * K;
const baseKk = 350 * K;
const table = [`<img src="${boxbot}" width="${400 * K}" height="${760 * K}">`, ...kk.PRESETS.map((p) => `<img src="preset-${p.id}.svg" width="${400 * K}" height="${400 * K}" style="margin-top:${baseFig - baseKk}px">`)].join("");
writeFileSync(join(out, "table.html"), page("table scale", `<div class="row" style="gap:0">${table}</div>`));

for (const p of parts) console.log(`${p.id.padEnd(20)} ${(p.bytes / 1024).toFixed(0).padStart(4)} KB`);

async function shots() {
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: { width: 1640, height: 900 } });
  for (const name of ["parts", "presets", "mix", "table"]) {
    await tab.goto(`file://${join(out, `${name}.html`)}`);
    await tab.waitForTimeout(300);
    await tab.screenshot({ path: join(out, `${name}.png`), fullPage: true });
    console.log(`→ ${join("test-results/kk-preview", `${name}.png`)}`);
  }
  await browser.close();
}
if (!process.argv.includes("--no-shots")) void shots();
