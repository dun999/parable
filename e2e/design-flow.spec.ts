import { test, expect } from "@playwright/test";

test.describe("Design flow", () => {
  test("landing page loads with correct title and CTA", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Parable/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /start designing/i })).toBeVisible();
  });

  test("navigating to /design shows the upload step", async ({ page }) => {
    await page.goto("/design");
    await expect(page.getByRole("heading", { name: /upload your materials/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /analyse/i })).not.toBeVisible(); // only shown after files selected
  });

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

  test("header has navigation links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /gallery/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /design/i })).toBeVisible();
  });

  test("drop zone is accessible", async ({ page }) => {
    await page.goto("/design");
    const dropZone = page.getByLabel(/upload material photos/i);
    await expect(dropZone).toBeVisible();
  });
});
