import { expect, test } from "@playwright/test";

test("changing the learning level preserves completed lessons after reload", async ({ page }) => {
  await page.addInitScript(() => {
    // addInitScript runs again after reload: seed defaults only once per browser context.
    if (localStorage.getItem("alifly-starting-level:guest") === null) {
      localStorage.setItem("alifly-starting-level:guest", "3");
    }
    if (localStorage.getItem("alifly-learning-level:guest") === null) {
      localStorage.setItem("alifly-learning-level:guest", "3");
    }
    if (localStorage.getItem("alifly-daily-goal:guest") === null) {
      localStorage.setItem("alifly-daily-goal:guest", "1");
    }
    if (localStorage.getItem("alifly-auth-prompt-dismissed") === null) {
      localStorage.setItem("alifly-auth-prompt-dismissed", "1");
    }
    if (localStorage.getItem("alifly-completed-lessons") === null) {
      localStorage.setItem("alifly-completed-lessons", JSON.stringify([35, 36, 37]));
    }
  });

  await page.goto("./");
  await expect(page.locator(".auth-backdrop")).toHaveCount(0);
  await page.getByRole("button", { name: /Все этапы/ }).click();
  await page.getByRole("button", { name: "Изменить в настройках" }).click();

  const settings = page.getByRole("dialog", { name: "Настройки" });
  await expect(settings).toBeVisible();

  const levelTwo = settings.getByRole("button", { name: /2 · Знаю буквы/ });
  await levelTwo.click();
  await expect(levelTwo).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() =>
    page.evaluate(() => localStorage.getItem("alifly-starting-level:guest")),
  ).toBe("2");

  await settings.getByRole("button", { name: "Готово" }).click();
  await expect.poll(() =>
    page.evaluate(() => JSON.parse(localStorage.getItem("alifly-completed-lessons") || "[]")),
  ).toEqual([35, 36, 37]);

  await page.reload();
  // Verify persistence at the storage boundary before checking retained lesson IDs.
  await page.getByRole("button", { name: /Все этапы/ }).click();
  await page.getByRole("button", { name: "Изменить в настройках" }).click();

  await expect.poll(() =>
    page.evaluate(() => localStorage.getItem("alifly-starting-level:guest")),
  ).toBe("2");
  await expect.poll(() =>
    page.evaluate(() => localStorage.getItem("alifly-learning-level:guest")),
  ).toBe("2");
  await expect.poll(() =>
    page.evaluate(() => JSON.parse(localStorage.getItem("alifly-completed-lessons") || "[]")),
  ).toEqual([35, 36, 37]);
});
