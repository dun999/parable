// Dev tool: screenshot a page at several scroll positions in one browser session.
//   node scripts/shoot-scroll.mjs <path> <outPrefix> <width> <height> <y1,y2,...|auto>
//   "auto" steps through the page one viewport at a time.
import { chromium } from "@playwright/test";

const [path = "/", prefix = "test-results/scroll", w = "1440", h = "900", ys = "auto"] = process.argv.slice(2);
const base = process.env.BASE ?? "http://localhost:3200";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(base + path, { waitUntil: "networkidle", timeout: 180000 });
// the site uses smooth scrolling; jump precisely instead
await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
await page.waitForTimeout(1500);
const total = await page.evaluate(() => document.documentElement.scrollHeight);
const positions = ys === "auto"
  ? Array.from({ length: Math.ceil(total / Number(h)) }, (_, i) => i * Number(h))
  : ys.split(",").map(Number);
console.log(`height ${total}; shots at ${positions.join(", ")}`);
for (const [i, y] of positions.entries()) {
  // scroll in small steps so scroll-driven effects and reveals run as they would for a person
  await page.evaluate(async (target) => {
    const start = window.scrollY;
    const steps = 12;
    for (let s = 1; s <= steps; s++) {
      window.scrollTo({ top: start + ((target - start) * s) / steps, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 30));
    }
  }, y);
  await page.waitForTimeout(1300);
  await page.screenshot({ path: `${prefix}-${String(i).padStart(2, "0")}.png` });
}
if (errors.length) console.log("ERRORS:\n" + errors.slice(0, 10).join("\n"));
await browser.close();
