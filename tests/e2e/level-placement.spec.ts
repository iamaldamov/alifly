import { expect, test } from "@playwright/test";

test("a learner can skip the alphabet and start with simple words", async ({ page }) => {
  await page.goto("./");

  await expect(page.locator(".auth-backdrop")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "С какого уровня начнём?" })).toBeVisible();
  await page.getByRole("button", { name: /Читаю простые слова/ }).click();

  await expect(page.getByRole("heading", { name: "Книга, ручка, вода и хлеб" })).toBeVisible();
  await expect(page.locator(".study-phrase-arabic").first()).toHaveText("كِتَاب");
  await expect(page.getByRole("button", { name: "Показать ответ" })).toBeVisible();
  await expect(page.getByText("китааб")).toHaveCount(0);

  await page.getByRole("button", { name: "Показать ответ" }).click();
  await expect(page.getByText("китааб")).toBeVisible();
  await expect(page.getByText("книга", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Далее →" }).click();
  await expect(page.locator(".study-phrase-arabic").first()).toHaveText("قَلَم");
  await expect(page.getByRole("button", { name: "Показать ответ" })).toBeVisible();
});

test("the diagnostic recommends a level and opens the matching route", async ({ page }) => {
  await page.goto("./");

  await page.getByRole("button", { name: "Не знаю свой уровень — проверить" }).click();
  await expect(page.getByRole("heading", { name: "Короткая диагностика" })).toBeVisible();

  await page.getByRole("button", { name: "ب" }).click();
  await page.getByRole("button", { name: "Продолжить →" }).click();

  await page.getByRole("button", { name: "ба" }).click();
  await page.getByRole("button", { name: "Продолжить →" }).click();

  await page.getByRole("button", { name: "китаб" }).click();
  await page.getByRole("button", { name: "Продолжить →" }).click();

  await page.getByRole("button", { name: "Как тебя зовут?" }).click();
  await page.getByRole("button", { name: "Продолжить →" }).click();

  await expect(page.getByRole("heading", { name: "Подходящий старт найден" })).toBeVisible();
  await page.getByRole("button", { name: "Начать обучение →" }).click();
  await expect(page.getByRole("heading", { name: "Приветствие и ответ" })).toBeVisible();
});


test("vocabulary flashcards stay readable on an iPhone-sized viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");

  await page.getByRole("button", { name: /Читаю простые слова/ }).click();
  const arabicCard = page.locator(".study-phrase-arabic").first();
  await expect(arabicCard).toHaveText("كِتَاب");
  await expect(arabicCard).toHaveAttribute("lang", "ar");
  await expect(arabicCard).toHaveAttribute("dir", "rtl");

  const layout = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    pageWidth: document.documentElement.scrollWidth,
    cardWidth: document.querySelector(".study-phrase-card-single")?.getBoundingClientRect().width ?? 0,
  }));
  expect(layout.pageWidth).toBeLessThanOrEqual(layout.viewportWidth);
  expect(layout.cardWidth).toBeLessThanOrEqual(layout.viewportWidth);

  await page.getByRole("button", { name: "Показать ответ" }).click();
  await expect(page.getByText("китааб")).toBeVisible();
  await page.getByRole("button", { name: "Далее →" }).click();
  await expect(page.locator(".study-phrase-arabic").first()).toHaveText("قَلَم");
});
