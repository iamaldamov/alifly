import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});

test("mobile workspace navigation fits the screen and all primary views render", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.addInitScript(() => localStorage.setItem("alifly-auth-prompt-dismissed", "1"));
  await page.goto("./");
  const navigation = page.getByRole("navigation", { name: "Навигация по разделам" });
  await expect(navigation).toBeVisible();
  await expect(page.locator(".app-sidebar")).toBeHidden();
  // Complete the first-visit level choice so screenshots show the actual workspace.
  await page.getByRole("button", { name: /Начинаю с нуля/ }).tap();
  // Selecting a level intentionally opens its first lesson; close it to test the workspace shell.
  const lessonDialog = page.locator(".stage-modal");
  await expect(lessonDialog).toBeVisible();
  await lessonDialog.getByRole("button", { name: "Закрыть" }).tap();
  await expect(lessonDialog).toBeHidden();
  // New users are also asked to choose a daily goal before entering the workspace.
  const dailyMission = page.locator(".daily-mission-dialog");
  await expect(dailyMission).toBeVisible({ timeout: 10000 });
  await dailyMission.locator(".daily-mission-options button").first().tap();
  await expect(page.locator(".daily-mission-backdrop")).toBeHidden();

  const assertNoHorizontalOverflow = async () => {
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));
    expect(dimensions.document, "document should not overflow horizontally").toBeLessThanOrEqual(dimensions.viewport + 1);
    expect(dimensions.body, "body should not overflow horizontally").toBeLessThanOrEqual(dimensions.viewport + 1);
  };

  const capture = async (name: string) => {
    await assertNoHorizontalOverflow();
    await page.screenshot({ path: `test-results/mobile-${name}.png` });
  };

  await expect(page.getByRole("heading", { name: "Продолжим изучать арабский?" })).toBeVisible();
  await capture("home");

  await navigation.getByRole("button", { name: "Обучение" }).tap();
  await expect(page.getByRole("heading", { name: "Обучение" })).toBeVisible();
  await capture("learning");

  await navigation.getByRole("button", { name: "Практика" }).tap();
  await expect(page.getByRole("heading", { name: "Практика" })).toBeVisible();
  await capture("practice");

  await navigation.getByRole("button", { name: "Прогресс" }).tap();
  await expect(page.getByRole("heading", { name: "Мой прогресс" })).toBeVisible();
  await capture("progress");

  const navButtons = navigation.getByRole("button");
  const count = await navButtons.count();
  for (let index = 0; index < count; index += 1) {
    const bounds = await navButtons.nth(index).boundingBox();
    expect(bounds, "mobile navigation button should have a visible hit area").not.toBeNull();
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
  }

  expect(pageErrors).toEqual([]);
});
