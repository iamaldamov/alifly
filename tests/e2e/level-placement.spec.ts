import { expect, test } from "@playwright/test";

test("a learner can skip the alphabet and start with simple words", async ({ page }) => {
  await page.goto("./");

  await expect(page.locator(".auth-backdrop")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "С какого уровня начнём?" })).toBeVisible();
  await page.getByRole("button", { name: /Читаю простые слова/ }).click();

  await expect(page.getByRole("heading", { name: "Слова о предметах и семье" })).toBeVisible();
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



test("alphabet lessons include extra visual challenges for lookalike letters", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("alifly-starting-level:guest", "1"));
  await page.goto("./");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Арабский алфавит/ }).click();

  const firstLesson = page.getByRole("button", { name: /Первые четыре буквы/ });
  await expect(firstLesson).toContainText("11 заданий");
  await firstLesson.click();
  await expect(page.getByRole("heading", { name: "Первые четыре буквы" })).toBeVisible();
  await page.getByRole("button", { name: "Перейти к букве 4" }).click();
  await page.getByRole("button", { name: /Перейти к закреплению/ }).click();

  let foundLookalikeChallenge = false;
  for (let index = 0; index < 11; index += 1) {
    const prompt = page.locator(".question-block h3");
    await expect(prompt).toBeVisible();
    if ((await prompt.textContent())?.includes("среди похожих по форме")) {
      foundLookalikeChallenge = true;
      const options = page.locator(".answer-option");
      await expect(options.first()).toHaveAttribute("lang", "ar");
      await expect(options.first()).toHaveAttribute("dir", "rtl");
      break;
    }
    await page.locator(".answer-option").first().click();
    await page.getByRole("button", { name: /Следующий вопрос|Завершить урок/ }).click();
  }
  expect(foundLookalikeChallenge).toBe(true);
});

test("alphabet challenge options keep Arabic letters right-to-left on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("alifly-starting-level:guest", "1"));
  await page.goto("./");
  await page.getByRole("button", { name: /Арабский алфавит/ }).click();
  await expect(page.getByRole("button", { name: /Первые четыре буквы/ })).toContainText("11 заданий");

  const viewport = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.width);
});
