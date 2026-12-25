import { expect, test } from "@playwright/test";

test("the ALIFLY portal offers both learning directions", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Два направления. Одна платформа." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Начать изучение арабского языка" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Начать изучение 99 имён Аллаха" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
});

test("the Arabic course opens from the unified portal", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Начать изучение арабского языка" }).click();
  await expect(page).toHaveURL(/\/alifly\/arabic\/?$/);
});

test("the 99 Names course is embedded with a direct fallback link", async ({ page }) => {
  await page.goto("./names/");
  await expect(page.getByRole("button", { name: /Все направления/ })).toBeVisible();
  const frame = page.locator("iframe[title='Обучение 99 прекрасным именам Аллаха']");
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute("src", "https://iamaldamov.github.io/99-names-of-allah/");
  await expect(frame.contentFrame().locator(".app-shell")).toBeVisible();
  await expect(page.getByRole("link", { name: /Открыть отдельно/ })).toHaveAttribute("href", "https://iamaldamov.github.io/99-names-of-allah/");
});


test("the first screen fits on a mobile viewport without vertical scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Что будем изучать?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Начать изучение арабского языка" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Начать изучение 99 имён Аллаха" })).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    clientHeight: document.documentElement.clientHeight
  }));
  expect(dimensions.scrollHeight).toBeLessThanOrEqual(dimensions.clientHeight + 1);
});