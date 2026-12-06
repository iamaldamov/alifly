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

test("the beginner route starts at the alphabet and remembers the selected level", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Начинаю с нуля/ }).click();

  await expect(page.getByRole("heading", { name: "Алиф, ба, та и са" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("alifly-starting-level:guest"))).toBe("1");

  await page.reload();
  await expect(page.getByRole("heading", { name: "С какого уровня начнём?" })).toHaveCount(0);
});

test("the letter-known route starts directly at short vowels", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Знаю буквы/ }).click();

  await expect(page.getByRole("heading", { name: "Фатха — короткий звук «а»" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("alifly-starting-level:guest"))).toBe("2");
});

test("the experienced-reader route starts directly at dialogue practice", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Уже умею читать/ }).click();

  await expect(page.getByRole("heading", { name: "Приветствие и ответ" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("alifly-starting-level:guest"))).toBe("4");
});

test("the placement diagnostic stops at the first missed foundation", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Не знаю свой уровень — проверить" }).click();

  await page.getByRole("button", { name: "ت" }).click();
  await page.getByRole("button", { name: "Продолжить →" }).click();

  await expect(page.getByRole("heading", { name: "Подходящий старт найден" })).toBeVisible();
  await expect(page.getByText("Начинаю с нуля")).toBeVisible();
  await page.getByRole("button", { name: "Начать обучение →" }).click();
  await expect(page.getByRole("heading", { name: "Алиф, ба, та и са" })).toBeVisible();
});

test("changing the level in profile settings preserves completed lessons after reload", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-starting-level:guest", "3");
    localStorage.setItem("alifly-learning-level:guest", "3");
    localStorage.setItem("alifly-daily-goal:guest", "1");
    localStorage.setItem("alifly-completed-lessons", JSON.stringify([35, 36, 37]));
  });
  await page.goto("./");

  await page.getByRole("button", { name: "Изменить в настройках" }).click();
  const settings = page.getByRole("dialog", { name: "Настройки" });
  await expect(settings).toBeVisible();

  const levelTwo = settings.getByRole("button", { name: /2 · Знаю буквы/ });
  await levelTwo.click();
  await expect(levelTwo).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("alifly-starting-level:guest"))).toBe("2");

  await settings.getByRole("button", { name: "Готово" }).click();
  await expect(page.getByText("0 из 3 уроков · Огласовки")).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("alifly-completed-lessons") || "[]"))).toEqual([35, 36, 37]);

  await page.reload();
  await page.getByRole("button", { name: "Изменить в настройках" }).click();
  const reopenedSettings = page.getByRole("dialog", { name: "Настройки" });
  await expect(reopenedSettings.getByRole("button", { name: /2 · Знаю буквы/ })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("alifly-completed-lessons") || "[]"))).toEqual([35, 36, 37]);
});

test("the learner can reopen placement from the learning dashboard and jump to a new route", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-starting-level:guest", "3");
    localStorage.setItem("alifly-learning-level:guest", "3");
    localStorage.setItem("alifly-daily-goal:guest", "1");
  });
  await page.goto("./");

  await page.getByRole("button", { name: "Изменить уровень" }).click();
  await expect(page.getByRole("heading", { name: "С какого уровня начнём?" })).toBeVisible();

  await page.getByRole("button", { name: /Знаю буквы/ }).click();
  await expect(page.getByRole("heading", { name: "Фатха — короткий звук «а»" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("alifly-starting-level:guest"))).toBe("2");
});
