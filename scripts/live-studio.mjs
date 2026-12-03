// Dev tool: run the real studio flow against the live AI (no mocks; costs about a cent).
//   node scripts/live-studio.mjs <photo.jpg> [outPrefix]
import { chromium } from "@playwright/test";

const [photo = "test-results/ai-smoke/bin-input.jpg", prefix = "test-results/studio/live"] = process.argv.slice(2);
const base = process.env.BASE ?? "http://localhost:3200";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const t0 = Date.now();
const lap = (label) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s  ${label}`);

await page.goto(base + "/design", { waitUntil: "networkidle", timeout: 180000 });
await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
await page.locator('input[type="file"]').setInputFiles(photo);
await page.getByRole("button", { name: /name what's in/i }).click();
lap("scanning");
await page.getByText(/things? in your bin/).waitFor({ timeout: 90000 });
const chips = await page.locator("ul li").filter({ has: page.getByRole("button", { name: /^Remove / }) }).allInnerTexts();
lap(`scanned: ${chips.length} materials`);
await page.getByLabel("Height").fill("165");
await page.getByLabel("Chest").fill("88");
await page.getByRole("button", { name: /design my costume/i }).click();
lap("designing");
const title = page.locator("#costume h2").first();
await title.waitFor({ timeout: 120000 });
lap(`designed: ${await title.innerText()}`);
await page.waitForTimeout(1200);
await page.screenshot({ path: `${prefix}-1-design.png` });
await page.getByRole("tab", { name: "Body" }).click();
await page.getByRole("button", { name: /^Control-panel chest/ }).click();
await page.getByText(/list now follows your mix/i).waitFor();
lap("swapped the body for the Boxbot chest");
await page.getByText("Saved", { exact: true }).waitFor({ timeout: 15000 });
lap("autosaved");
await page.getByRole("button", { name: /^paint it$/i }).click();
lap("painting");
const painting = page.getByRole("img", { name: /painting of a person wearing/i });
await painting.waitFor({ timeout: 150000 });
await painting.scrollIntoViewIfNeeded();
await page.waitForTimeout(800);
lap("painted");
await page.screenshot({ path: `${prefix}-2-painted.png` });
if (errors.length) console.log("PAGE ERRORS:\n" + errors.join("\n"));
await browser.close();
