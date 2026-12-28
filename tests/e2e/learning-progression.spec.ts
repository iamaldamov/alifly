import { expect, test } from "@playwright/test";

test("the learning path shows progress and locks lessons in order", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
  });

  await page.goto("./arabic/lessons/");
  const firstStage = page.locator(".workspace-learning-stage").first();
  await expect(firstStage).toBeVisible();
  await firstStage.click();

  await expect(page.getByRole("heading", { name: "Арабский алфавит" })).toBeVisible();
  await expect(page.locator(".learning-map-overview")).toBeVisible();
  await expect(page.locator(".learning-map-route")).toBeVisible();
  await expect(page.locator(".learning-map-stage")).toHaveCount(4);
  await expect(page.locator(".learning-map-overview")).toContainText("0 из 27 уроков пройдено");
  await expect(page.locator(".learning-map-stage").first()).toContainText("0 / 9 уроков");
  await expect(page.locator(".learning-map-achievements")).toBeVisible();
  await expect(page.locator(".learning-map-achievement")).toHaveCount(5);

  const lessons = page.locator(".lesson-pick");
  await expect(lessons).toHaveCount(9);
  await expect(lessons.nth(0)).toBeEnabled();
  await expect(lessons.nth(1)).toBeDisabled();
});

test("stage two remains locked until the first-stage exam is passed or placement starts later", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
    localStorage.setItem("alifly-starting-level:guest", "1");
    localStorage.setItem("alifly-learning-level:guest", "1");
  });

  await page.goto("./arabic/lessons/");
  const secondStage = page.locator(".workspace-learning-stage").nth(1);
  await expect(secondStage).toBeDisabled();
  await expect(secondStage).toContainText("Сначала заверши предыдущий этап");
});
