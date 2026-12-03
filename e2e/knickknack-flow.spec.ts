import { test, expect, type Page } from "@playwright/test";

// Knick-knack mode end to end. The AI endpoints are mocked in the browser; the pattern
// sheet route is real (it builds the plan from the catalog, no AI involved).

const LOOK = {
  parts: { body: "kk-lantern-body", top: "kk-pumpkin-stem", decor: "kk-bats", light: "kk-tealight" },
  colors: {
    body: { main: "#c9ccd3", trim: "#7a2333" },
    top: { main: "#7d5634", trim: "#7f9a5a" },
    decor: { main: "#1f1d26", trim: "#c9ccd3" },
    light: { main: "#ffc46b", trim: "#efe3c8" },
  },
};

const LED = "Light it with battery LED tea lights or fairy lights only. Never put a real flame near paper, card or fabric.";

const DESIGN = {
  costumeName: "The Bean-Tin Beacon",
  concept: "A soup tin punched with bats and stars, glowing on the windowsill.",
  components: [
    { name: "Punched tin", material: "Tin can + kitchen foil", dimensions: "6 cm across, 10 cm tall", cuttingInstructions: "Freeze water in it, then punch the pattern.", quantity: 1 },
  ],
  assemblySteps: [{ stepNumber: 1, title: "Punch the tin", description: "Tape the pattern on and punch along it.", tips: [] }],
  safetyNotes: [LED],
  wasteDivertedKg: 0.2,
  estimatedTimeHours: 1,
  difficultyLevel: "easy",
  renderPrompt: "a punched tin lantern",
  look: LOOK,
};

const MATERIALS = [
  { id: "m1", name: "Tin can", color: ["silver"], texture: "smooth", estimatedQuantity: "1", condition: "good", costumeUsefulness: "high", suggestedUses: [] },
  { id: "m2", name: "Cereal box", color: ["brown"], texture: "card", estimatedQuantity: "2", condition: "good", costumeUsefulness: "high", suggestedUses: [] },
];

// a 1×1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

async function mockAi(page: Page) {
  const calls = { analyze: 0, generate: [] as unknown[], saves: [] as unknown[], render: [] as unknown[] };
  await page.route("**/api/upload", (route) => route.fulfill({ json: { data: [{ url: "https://example.test/bin.png", filename: "bin.png", size: PNG.length }] } }));
  await page.route("**/api/analyze", async (route) => {
    calls.analyze++;
    await route.fulfill({ json: { data: { materials: MATERIALS, analysisId: "analysis-e2e" } } });
  });
  await page.route("**/api/generate", async (route) => {
    calls.generate.push(route.request().postDataJSON());
    await route.fulfill({ json: { data: { kind: "knickknack", design: DESIGN, designId: "kk-e2e", renderImageUrl: null } } });
  });
  await page.route("**/api/designs/**", async (route) => {
    calls.saves.push(route.request().postDataJSON());
    await route.fulfill({ json: { data: { id: "kk-e2e", updatedAt: new Date().toISOString() } } });
  });
  await page.route("**/api/render", async (route) => {
    calls.render.push(route.request().postDataJSON());
    await route.fulfill({ json: { data: { imageUrl: "/art/knickknack/lantern.svg", remaining: 2 } } });
  });
  return calls;
}

test.describe("Knick-knacks", () => {
  test("happy path: scan, design, swap and recolour, paint, save and print", async ({ page }) => {
    const calls = await mockAi(page);
    await page.goto("/design");

    // costume is the default; the switch changes the second step and the URL
    await expect(page.getByRole("heading", { name: /who's wearing it/i })).toBeVisible();
    await page.getByRole("radio", { name: "Knick-knack" }).click();
    await expect(page).toHaveURL(/make=knickknack/);
    await expect(page.getByRole("heading", { name: /where it's going/i })).toBeVisible();

    // scan one photo of the bin
    await page.locator('input[type="file"]').setInputFiles({ name: "bin.png", mimeType: "image/png", buffer: PNG });
    await page.getByRole("button", { name: /name what's in this photo/i }).click();
    await expect(page.getByText("2 things in your bin")).toBeVisible();
    expect(calls.analyze).toBe(1);

    // where it's going
    await page.getByRole("radio", { name: /^Mini/ }).click();
    await page.getByRole("radio", { name: "Windowsill" }).click();
    await page.getByRole("button", { name: "Design my knick-knack" }).click();

    await expect(page.getByRole("heading", { level: 2, name: DESIGN.costumeName })).toBeVisible();
    expect(calls.generate).toHaveLength(1);
    expect(calls.generate[0]).toMatchObject({ kind: "knickknack", size: { preset: "mini", place: "windowsill" } });
    expect(calls.generate[0]).not.toHaveProperty("measurements");
    await expect(page.getByRole("heading", { name: "Punched tin" }).first()).toBeVisible();
    await expect(page.getByText(/battery LED tea lights or fairy lights only/i)).toBeVisible();

    // swap the stem for the shingled roof: the plan now follows the mix
    await page.getByRole("tab", { name: "Top" }).click();
    await page.getByRole("button", { name: /^Shingled roof/ }).click();
    await expect(page.getByText(/list now follows your mix/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Roof", exact: true })).toBeVisible();

    // recolour the roof with a colour from the bin
    const shingles = page.getByRole("radiogroup", { name: "Top main colour" }).getByRole("radio", { name: "From your bin: silver grey" });
    await shingles.click();
    await expect(shingles).toHaveAttribute("aria-checked", "true");

    // the change saves itself
    await expect
      .poll(() => calls.saves.at(-1), { timeout: 5000 })
      .toMatchObject({ kind: "knickknack", look: { parts: { top: "kk-manor-roof" }, colors: { top: { main: "#c3c7cf" } } } });
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();

    // paint it on the shelf
    await page.getByRole("button", { name: /^paint it$/i }).click();
    await expect(page.getByRole("img", { name: /painting of the bean-tin beacon on a shelf/i })).toBeVisible();
    expect(calls.render).toHaveLength(1);
    expect(calls.render[0]).toMatchObject({ kind: "knickknack", designId: "kk-e2e", look: { parts: { top: "kk-manor-roof" } } });
    await expect(page.getByText("2 paintings left this hour")).toBeVisible();

    // print the cutting sheet for the mix
    const popup = page.waitForEvent("popup");
    await page.getByRole("button", { name: /print the cutting sheet/i }).click();
    const sheet = await popup;
    await expect(sheet.getByRole("heading", { level: 1, name: DESIGN.costumeName })).toBeVisible();
    await expect(sheet.getByRole("heading", { name: /Roof/ })).toBeVisible();
    await expect(sheet.getByText(/never put a real flame/i)).toBeVisible();
  });

  test("?remix= with a knick-knack preset sets the mode without calling the AI", async ({ page }) => {
    const calls = await mockAi(page);
    await page.goto("/design?remix=manor");
    await expect(page.getByRole("heading", { level: 2, name: "Box Manor" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Knick-knack" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("heading", { name: /where it's going/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: "The cutting list" })).toBeVisible();
    expect(calls.generate).toHaveLength(0);
  });
});
