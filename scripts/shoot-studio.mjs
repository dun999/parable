// Dev tool: drive the studio with mocked AI responses and screenshot each stage.
//   node scripts/shoot-studio.mjs <outPrefix> [width] [height]
import { chromium } from "@playwright/test";

const [prefix = "test-results/studio/flow", w = "1440", h = "900"] = process.argv.slice(2);
const base = process.env.BASE ?? "http://localhost:3200";

const look = {
  parts: { head: "knight-helm", torso: "boxbot-chest", arms: "knight-vambraces", legs: "scarecrow-jeans", back: "knight-cape", prop: "none" },
  colors: {
    head: { main: "#c3c7cf", trim: "#c8463a" }, torso: { main: "#b3814a", trim: "#c8463a" }, arms: { main: "#c3c7cf", trim: "#7d5634" },
    legs: { main: "#4b5d7d", trim: "#b3814a" }, back: { main: "#7a2333", trim: "#d9b45a" }, prop: { main: "#888888", trim: "#444444" },
  },
};
const materials = [
  ["Moving box", ["brown"], "high"], ["Kitchen foil", ["silver"], "high"], ["Newspaper ×14", ["white", "black"], "high"],
  ["Flannel shirt", ["red", "black"], "high"], ["Soda bottles", ["green"], "medium"], ["Coffee sack", ["tan"], "medium"], ["Old curtain", ["maroon"], "high"],
].map(([name, color, u], i) => ({ id: `m${i}`, name, color, texture: "smooth", estimatedQuantity: "1", condition: i === 5 ? "limited" : "good", costumeUsefulness: u, suggestedUses: [] }));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
await page.route("**/api/upload", (r) => r.fulfill({ json: { data: [{ url: "data:image/png;base64,AA==", filename: "bin.png", size: 2 }] } }));
await page.route("**/api/analyze", async (r) => { await new Promise((res) => setTimeout(res, 600)); await r.fulfill({ json: { data: { materials, analysisId: "a1" } } }); });
await page.route("**/api/generate", async (r) => {
  await new Promise((res) => setTimeout(res, 2500));
  await r.fulfill({ json: { data: { designId: "d1", renderImageUrl: null, design: {
    costumeName: "The Tin Recycler", concept: "A knight who sorts the recycling, armoured in kitchen foil over an old moving box, with a curtain for a cape.",
    components: [{ name: "Foil helm", material: "Cereal box + kitchen foil", dimensions: "61 cm around, 26 cm tall", cuttingInstructions: "Roll a band to head size and wrap it in foil.", quantity: 1 }],
    assemblySteps: [{ stepNumber: 1, title: "Helm first", description: "Fit the helm before anything else.", tips: ["Pad it with a sock."] }],
    safetyNotes: ["Tape every cut edge."], wasteDivertedKg: 1.2, estimatedTimeHours: 3, difficultyLevel: "medium", renderPrompt: "x", look,
  } } } });
});
await page.route("**/api/designs/**", (r) => r.fulfill({ json: { data: { id: "d1", updatedAt: new Date().toISOString() } } }));
await page.route("**/api/render", async (r) => {
  await new Promise((res) => setTimeout(res, 800));
  await r.fulfill({ json: { data: { imageUrl: "/art/figure/knight.svg", model: "mock", remaining: 2 } } });
});

await page.goto(base + "/design", { waitUntil: "networkidle" });
await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
await page.locator('input[type="file"]').setInputFiles([{ name: "bin.png", mimeType: "image/png", buffer: png }]);
await page.getByRole("button", { name: /name what's in/i }).click();
await page.getByText("7 things in your bin").waitFor();
await page.evaluate(() => window.scrollTo(0, 560));
await page.waitForTimeout(900);
await page.screenshot({ path: `${prefix}-1-scanned.png` });
await page.getByRole("button", { name: /design my costume/i }).click();
await page.waitForTimeout(1200);
await page.screenshot({ path: `${prefix}-2-drafting.png` });
await page.getByRole("heading", { level: 2, name: "The Tin Recycler" }).waitFor();
await page.waitForTimeout(1500);
await page.screenshot({ path: `${prefix}-3-ready.png` });
const y = await page.evaluate(() => document.querySelector('[role="tablist"]').getBoundingClientRect().top + window.scrollY - 120);
await page.evaluate((top) => window.scrollTo(0, top), y);
await page.waitForTimeout(900);
await page.screenshot({ path: `${prefix}-4-customizer.png` });
// The render panel should stay pinned below the header while the plan scrolls past.
// Swap a part first so the plan is rebuilt from the catalog and is long enough to scroll.
await page.getByRole("tab", { name: "Body" }).click();
await page.getByRole("button", { name: /^Laced bodice/ }).click();
await page.waitForTimeout(400);
await page.getByRole("button", { name: /^Paint it$/ }).click();
await page.getByRole("img", { name: /painting of a person wearing/i }).waitFor();
const scrolled = await page.evaluate(() => {
  const h = [...document.querySelectorAll("h3")].find((el) => el.textContent?.includes("See it"));
  const grid = h.closest(".lg\\:sticky").parentElement;
  const room = Math.round(grid.getBoundingClientRect().height - h.closest(".lg\\:sticky").getBoundingClientRect().height);
  const by = Math.min(500, room - 50);
  window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY + by);
  return { by, room };
});
await page.waitForTimeout(600);
const pinned = await page.evaluate(() => {
  const h = [...document.querySelectorAll("h3")].find((el) => el.textContent?.includes("See it"));
  return Math.round(h.getBoundingClientRect().top);
});
console.log(`plan is ${scrolled.room}px taller than the panel; scrolled ${scrolled.by}px past the heading, heading now at ${pinned}px (96 = pinned)`);
await page.screenshot({ path: `${prefix}-5-pinned.png` });
await browser.close();
