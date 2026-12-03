/** Dev tool: render a few mixed looks to check that parts line up across costumes. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type CostumeLook, PART_BY_ID, SLOTS, type LookParts } from "../src/lib/costume/catalog";
import { renderFigureSvg } from "../src/lib/art/render";

const out = join(process.cwd(), "test-results", "art-preview");
mkdirSync(out, { recursive: true });
const looks: LookParts[] = [
  { head: "knight-helm", torso: "witch-bodice", arms: "scarecrow-sleeves", legs: "boxbot-legs", back: "witch-wings", prop: "knight-sword" },
  { head: "witch-hat", torso: "boxbot-chest", arms: "knight-vambraces", legs: "scarecrow-jeans", back: "knight-cape", prop: "scarecrow-lantern" },
  { head: "scarecrow-sack", torso: "knight-cuirass", arms: "witch-sleeves", legs: "witch-skirt", back: "boxbot-jetpack", prop: "witch-broom" },
  { head: "boxbot-helmet", torso: "scarecrow-flannel", arms: "boxbot-tubes", legs: "knight-greaves", back: "none", prop: "none" },
];
const names: string[] = [];
looks.forEach((parts, i) => {
  const colors = Object.fromEntries(SLOTS.map((s) => [s, PART_BY_ID[parts[s]]?.defaults ?? { main: "#888", trim: "#444" }])) as CostumeLook["colors"];
  const svg = renderFigureSvg(`mix${i}`, { parts, colors });
  const name = `mix-${i}.svg`;
  writeFileSync(join(out, name), svg);
  names.push(name);
});
writeFileSync(join(out, "index-mix.html"), `<!doctype html><html><body style="margin:0;background:#0a0a0f;display:flex">${names.map((n) => `<img src="${n}" style="height:760px">`).join("")}</body></html>`);
