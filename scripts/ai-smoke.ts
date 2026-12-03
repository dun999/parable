/**
 * Dev tool: live check of the OpenRouter pipeline with real calls (costs a few cents).
 *   npx tsx --env-file=.env.local scripts/ai-smoke.ts [vision|text|image|all] [model ids...]
 * Writes inputs and outputs to test-results/ai-smoke/.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { OPENROUTER_DEFAULTS, getOpenRouterClient } from "../src/lib/ai/client";
import { MATERIAL_ANALYSIS_SYSTEM_PROMPT, buildLookRenderPrompt, buildMaterialAnalysisPrompt } from "../src/lib/ai/prompts";
import { repairMaterial, stripFences, type IdentifiedMaterial } from "../src/lib/ai/materialAnalysis";
import { generateCostume } from "../src/lib/ai/costumeGeneration";
import { generateImageOpenRouter } from "../src/lib/ai/openrouterImages";
import { figurePng } from "../src/lib/art/raster";
import { flattenSvgColors } from "../src/lib/art/flatten";
import { SCENES } from "../src/lib/art/scenes";
import { describeLook, withColor, withPart } from "../src/lib/costume/look";
import { PRESET_BY_ID } from "../src/lib/costume/catalog";

const out = join(process.cwd(), "test-results", "ai-smoke");
mkdirSync(out, { recursive: true });
const [job = "all", ...models] = process.argv.slice(2);

interface Usage { total_tokens?: number; cost?: number }
const fmt = (u?: Usage) => `${u?.total_tokens ?? "?"} tok${typeof u?.cost === "number" ? `, $${u.cost.toFixed(5)}` : ""}`;

async function binPhoto(): Promise<string> {
  const render = SCENES.bin;
  if (!render) throw new Error("bin scene missing");
  const svg = flattenSvgColors(render());
  const jpg = await sharp(Buffer.from(svg), { density: 110 }).flatten({ background: "#1a1712" }).resize({ width: 1200 }).jpeg({ quality: 85 }).toBuffer();
  writeFileSync(join(out, "bin-input.jpg"), jpg);
  return `data:image/jpeg;base64,${jpg.toString("base64")}`;
}

async function vision(ids: string[]): Promise<IdentifiedMaterial[]> {
  const url = await binPhoto();
  let best: IdentifiedMaterial[] = [];
  for (const model of ids) {
    const t = performance.now();
    try {
      const res = await getOpenRouterClient().chat.completions.create({
        model,
        messages: [
          { role: "system", content: MATERIAL_ANALYSIS_SYSTEM_PROMPT },
          { role: "user", content: [{ type: "image_url", image_url: { url } }, { type: "text", text: buildMaterialAnalysisPrompt() }] },
        ],
        response_format: { type: "json_object" },
        max_tokens: 2000,
        temperature: 0.2,
      });
      const content = res.choices[0]?.message?.content ?? "{}";
      writeFileSync(join(out, `vision-raw-${model.replace(/\W+/g, "_")}.txt`), content);
      const raw = JSON.parse(stripFences(content)) as { materials?: unknown[] } | unknown[];
      const list = Array.isArray(raw) ? raw : (raw.materials ?? Object.values(raw).find(Array.isArray) ?? []);
      const mats = (list as unknown[]).map(repairMaterial).filter((m): m is IdentifiedMaterial => !!m);
      console.log(`\n[vision] ${model}: ${mats.length} materials in ${((performance.now() - t) / 1000).toFixed(1)} s (${fmt(res.usage as Usage)})`);
      mats.forEach((m) => console.log(`   - ${m.name} · ${m.color.join("/")} · ${m.condition} · ${m.costumeUsefulness}`));
      writeFileSync(join(out, `vision-${model.replace(/\W+/g, "_")}.json`), JSON.stringify(mats, null, 2));
      if (mats.length > best.length) best = mats;
    } catch (err) {
      console.log(`\n[vision] ${model}: FAILED ${(err as Error).message}`);
    }
  }
  return best;
}

async function text(materials: IdentifiedMaterial[]) {
  const t = performance.now();
  const { design, tokensUsed, model } = await generateCostume(materials, { heightCm: 165, chestCm: 88, headCircumferenceCm: 56 }, "spooky but friendly");
  console.log(`\n[text] ${model}: "${design.costumeName}" in ${((performance.now() - t) / 1000).toFixed(1)} s, ${tokensUsed} tokens`);
  console.log(`   ${design.concept}`);
  console.log(`   ${design.components.length} components, ${design.assemblySteps.length} steps, ${design.difficultyLevel}, ${design.estimatedTimeHours} h, ${design.wasteDivertedKg} kg`);
  console.log(`   look: ${Object.entries(design.look.parts).map(([s, p]) => `${s}=${p}`).join(" ")}`);
  writeFileSync(join(out, "text-design.json"), JSON.stringify(design, null, 2));
}

async function image(ids: string[]) {
  // a mixed look, recoloured, so we can see whether the reference is followed
  let look = withPart(PRESET_BY_ID.knight.look, "torso", "boxbot-chest");
  look = withPart(look, "legs", "scarecrow-jeans");
  look = withColor(look, "back", "main", "#3c8a55");
  const ref = await figurePng(look, 768);
  writeFileSync(join(out, "image-reference.png"), ref);
  const prompt = buildLookRenderPrompt("The Tin Recycler", describeLook(look), true);
  for (const model of ids) {
    const t = performance.now();
    try {
      const img = await generateImageOpenRouter({ model, prompt, references: [{ bytes: ref, mediaType: "image/png" }] });
      const file = join(out, `image-${model.replace(/\W+/g, "_")}.webp`);
      writeFileSync(file, await sharp(img.bytes).resize({ width: 768 }).webp({ quality: 85 }).toBuffer());
      console.log(`\n[image] ${model}: ${((performance.now() - t) / 1000).toFixed(1)} s, ${img.cost !== null ? `$${img.cost.toFixed(4)}` : "cost n/a"} -> ${file}`);
    } catch (err) {
      console.log(`\n[image] ${model}: FAILED ${(err as Error).message}`);
    }
  }
}

async function main() {
  const visionIds = job === "vision" && models.length ? models : [OPENROUTER_DEFAULTS.vision];
  const imageIds = job === "image" && models.length ? models : [OPENROUTER_DEFAULTS.image];
  let mats: IdentifiedMaterial[] = [];
  if (job === "vision" || job === "all" || job === "text") mats = await vision(visionIds);
  if (job === "text" || job === "all") await text(mats.length ? mats : [{ id: "1", name: "Moving box", color: ["brown"], texture: "corrugated", estimatedQuantity: "1", condition: "good", costumeUsefulness: "high", suggestedUses: [] }]);
  if (job === "image" || job === "all") await image(imageIds);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
