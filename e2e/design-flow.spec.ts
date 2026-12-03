import { test, expect, type Page } from "@playwright/test";

// The AI endpoints are mocked in the browser, so these tests need no API keys and cost nothing.

const LOOK = {
  parts: { head: "knight-helm", torso: "boxbot-chest", arms: "knight-vambraces", legs: "scarecrow-jeans", back: "knight-cape", prop: "none" },
  colors: {
    head: { main: "#c3c7cf", trim: "#c8463a" },
    torso: { main: "#b3814a", trim: "#c8463a" },
    arms: { main: "#c3c7cf", trim: "#7d5634" },
    legs: { main: "#4b5d7d", trim: "#b3814a" },
    back: { main: "#7a2333", trim: "#d9b45a" },
    prop: { main: "#888888", trim: "#444444" },
  },
};

const DESIGN = {
  costumeName: "The Tin Recycler",
  concept: "A knight who sorts the recycling, armoured in foil and an old moving box.",
  components: [
    { name: "Foil helm", material: "Cereal box + foil", dimensions: "61 cm around", cuttingInstructions: "Roll a band and wrap it in foil.", quantity: 1 },
    { name: "Box breastplate", material: "Moving box", dimensions: "52 × 51 cm", cuttingInstructions: "Cut a neck hole and arm holes.", quantity: 1 },
  ],
  assemblySteps: [{ stepNumber: 1, title: "Helm first", description: "Fit the helm before anything else.", tips: [] }],
  safetyNotes: ["Tape every cut edge."],
  wasteDivertedKg: 1.2,
  estimatedTimeHours: 3,
  difficultyLevel: "medium",
  renderPrompt: "a knight in foil",
  look: LOOK,
};

async function mockAi(page: Page) {
  const calls = { generate: 0, render: 0, save: 0 };
  await page.route("**/api/generate", async (route) => {
    calls.generate++;
    await route.fulfill({ json: { data: { design: DESIGN, designId: "design-e2e", renderImageUrl: null } } });
  });
  await page.route("**/api/designs/**", async (route) => {
    calls.save++;
    await route.fulfill({ json: { data: { id: "design-e2e", updatedAt: new Date().toISOString() } } });
  });
  await page.route("**/api/render", async (route) => {
    calls.render++;
    await route.fulfill({ json: { data: { imageUrl: "/art/figure/knight.svg", remaining: 2 } } });
  });
  return calls;
}

test.describe("Landing", () => {
  test("loads with the title, headline and primary CTA", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Parable/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("recycling bin");
    await expect(page.getByRole("link", { name: /scan your materials/i })).toBeVisible();
  });

  test("the work table turns with the keyboard", async ({ page }) => {
    await page.goto("/");
    const table = page.getByRole("region", { name: /work table/i });
    await expect(page.getByRole("heading", { level: 2, name: "Boxbot 3000" })).toBeVisible();
    await table.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("heading", { level: 2, name: "Boxbot 3000" })).toBeHidden();
  });

  test("header has navigation links", async ({ page, isMobile }) => {
    await page.goto("/");
    // phones get one menu button that opens a sheet with every link
    if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
    const nav = page.getByRole("navigation", { name: /main navigation/i });
    await expect(nav.getByRole("link", { name: "Gallery", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "How it works", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Sign in" })).toBeVisible();
    // "Design" and "Start" both went to the studio; the one CTA remains
    await expect(nav.getByRole("link", { name: "Start designing" })).toHaveAttribute("href", "/design");
  });

  test("the phone menu traps focus and closes on Escape", async ({ page, isMobile }) => {
    test.skip(!isMobile, "the sheet only exists on narrow screens");
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    await expect(sheet).toBeVisible();
    for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
    expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
  });
});

test.describe("Studio", () => {
  test("shows the bin and the measurements on one page, with no step bar", async ({ page }) => {
    await page.goto("/design");
    await expect(page.getByRole("heading", { name: /what's in the bin/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /who's wearing it/i })).toBeVisible();
    await expect(page.getByLabel(/upload material photos/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /design my costume/i })).toBeDisabled();
  });

  test("happy path: add materials, design, swap a part, paint it", async ({ page }) => {
    const calls = await mockAi(page);
    await page.goto("/design");

    const add = page.getByLabel(/add a material by name/i);
    await add.fill("Kitchen foil");
    await add.press("Enter");
    await add.fill("Moving box");
    await add.press("Enter");
    await expect(page.getByText("2 things in your bin")).toBeVisible();

    await page.getByLabel("Height").fill("160");
    await page.getByRole("button", { name: /design my costume/i }).click();

    await expect(page.getByRole("heading", { level: 2, name: DESIGN.costumeName })).toBeVisible();
    expect(calls.generate).toBe(1);
    // the AI's own cutting list is shown until parts change
    await expect(page.getByRole("heading", { name: "Foil helm" })).toBeVisible();

    // swap the head for the witch's hat
    await page.getByRole("tab", { name: "Head" }).click();
    await page.getByRole("button", { name: /^Newsprint hat/ }).click();
    await expect(page.getByText(/list now follows your mix/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Foil helm" })).toBeHidden();

    // undo puts the AI's pick back
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("heading", { name: "Foil helm" })).toBeVisible();

    await page.getByRole("button", { name: /^paint it$/i }).click();
    await expect(page.getByRole("img", { name: /painting of a person wearing/i })).toBeVisible();
    expect(calls.render).toBe(1);
    await expect(page.getByText("2 paintings left this hour")).toBeVisible();
  });

  test("?remix= starts from a preset without calling the AI", async ({ page }) => {
    const calls = await mockAi(page);
    await page.goto("/design?remix=knight");
    await expect(page.getByRole("heading", { level: 2, name: "The Foil Knight" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "The cutting list" })).toBeVisible();
    expect(calls.generate).toBe(0);
  });

  test("a signed-in maker shares a design in the gallery and takes it out again", async ({ page }) => {
    // next-auth's client reads the session from here: answer as a signed-in user
    await page.route("**/api/auth/session", (route) =>
      route.fulfill({ json: { user: { id: "u-e2e", name: "Test Maker", email: "maker@example.test" }, expires: "2099-01-01T00:00:00.000Z" } })
    );
    await mockAi(page);
    const shares: boolean[] = [];
    // registered after mockAi, so it wins over the catch-all designs route
    await page.route("**/api/designs/*/share", async (route) => {
      const { isPublic } = route.request().postDataJSON() as { isPublic: boolean };
      shares.push(isPublic);
      await route.fulfill({ json: { data: { id: "design-e2e", isPublic } } });
    });
    await page.goto("/design");
    const add = page.getByLabel(/add a material by name/i);
    await add.fill("Moving box");
    await add.press("Enter");
    await page.getByRole("button", { name: /design my costume/i }).click();
    await expect(page.getByRole("heading", { level: 2, name: DESIGN.costumeName })).toBeVisible();

    await page.getByRole("button", { name: "Share in the gallery" }).click();
    await expect(page.getByRole("link", { name: "See it in the gallery" })).toBeVisible();
    await page.getByRole("button", { name: "Take it out of the gallery" }).click();
    await expect(page.getByRole("button", { name: "Share in the gallery" })).toBeVisible();
    await expect(page.getByRole("link", { name: "See it in the gallery" })).toBeHidden();
    expect(shares).toEqual([true, false]);
  });

  test("signed out, a saved design offers sign-in to share it and comes back to it", async ({ page }) => {
    await mockAi(page);
    await page.goto("/design");
    const add = page.getByLabel(/add a material by name/i);
    await add.fill("Moving box");
    await add.press("Enter");
    await page.getByRole("button", { name: /design my costume/i }).click();
    await expect(page.getByRole("heading", { level: 2, name: DESIGN.costumeName })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in to share it" })).toHaveAttribute(
      "href",
      `/auth/signin?callbackUrl=${encodeURIComponent("/design?design=design-e2e")}`
    );
    await expect(page.getByRole("button", { name: "Share in the gallery" })).toHaveCount(0);
  });

  test("a failed design shows a retry and keeps everything entered", async ({ page }) => {
    await page.route("**/api/generate", (route) =>
      route.fulfill({ status: 500, json: { error: { code: "GENERATION_FAILED", message: "Costume generation failed. Please try again." } } })
    );
    await page.goto("/design");
    const add = page.getByLabel(/add a material by name/i);
    await add.fill("Egg carton");
    await add.press("Enter");
    await page.getByRole("button", { name: /design my costume/i }).click();
    await expect(page.getByRole("button", { name: /try again/i })).toBeVisible();
    await expect(page.getByText("1 thing in your bin")).toBeVisible();
  });
});

test.describe("Other pages", () => {
  test("gallery page renders without errors", async ({ page }) => {
    await page.goto("/gallery");
    await expect(page.getByRole("heading", { name: /gallery/i })).toBeVisible();
  });

  test("sign-in page shows OAuth options", async ({ page }) => {
    await page.goto("/auth/signin");
    await expect(page.getByRole("button", { name: /github/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /google/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /magic link/i })).toBeVisible();
  });
});
