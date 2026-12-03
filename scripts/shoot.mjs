// Dev tool: screenshot pages from the dev server.
//   node scripts/shoot.mjs <path> <out.png> [width] [height] [scrollY] [waitMs] [fullPage]
import { chromium } from "@playwright/test";

const [path = "/", out = "test-results/shot.png", w = "1440", h = "900", scrollY = "0", wait = "2500", full = "0"] = process.argv.slice(2);
const base = process.env.BASE ?? "http://localhost:3200";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(base + path, { waitUntil: "networkidle", timeout: 180000 });
if (Number(scrollY)) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Number(scrollY));
}
await page.waitForTimeout(Number(wait));
await page.screenshot({ path: out, fullPage: full === "1" });
if (errors.length) console.log("ERRORS:\n" + errors.slice(0, 10).join("\n"));
await browser.close();
