import { expect, test } from "@playwright/test";

test("the vocabulary mini-game gives feedback after an answer", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-starting-level:guest", "1");
    localStorage.setItem("alifly-learning-level:guest", "1");
    localStorage.setItem("alifly-daily-goal:guest", "1");
  });

  await page.goto("./");
  await page.getByRole("button", { name: "Закрыть" }).click();
  await page.getByRole("button", { name: "Мини-игра: слова" }).click();

  await expect(page.getByRole("heading", { name: "Слово за словом" })).toBeVisible();
  await page.locator(".word-game-option").first().click();
  await expect(page.locator(".word-game-feedback")).toBeVisible();

  await expect.poll(async () => page.evaluate(() => {
    const raw = localStorage.getItem("alifly-memory:v1:guest");
    return raw ? JSON.parse(raw).items.length : 0;
  })).toBe(1);
});


test("flashcards reveal a word and allow self-rating without typing", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-starting-level:guest", "1");
    localStorage.setItem("alifly-learning-level:guest", "1");
    localStorage.setItem("alifly-daily-goal:guest", "1");
  });

  await page.goto("./");
  await page.getByRole("button", { name: "Закрыть" }).click();
  await page.getByRole("button", { name: "Мини-игра: слова" }).click();
  await page.getByRole("button", { name: "Карточки" }).click();

  await expect(page.locator(".word-game-flashcard")).toBeVisible();
  await expect(page.locator(".word-game-flashcard-translation")).toHaveCount(0);
  await page.getByRole("button", { name: "Показать ответ" }).click();
  await expect(page.locator(".word-game-flashcard-translation")).toBeVisible();
  await page.getByRole("button", { name: "Запомнил" }).click();
  await expect(page.getByText("КАРТОЧКА 2 ИЗ 24")).toBeVisible();
});

test("matching mode checks Arabic-to-Russian pairs", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-starting-level:guest", "1");
    localStorage.setItem("alifly-learning-level:guest", "1");
    localStorage.setItem("alifly-daily-goal:guest", "1");
  });

  await page.goto("./");
  await page.getByRole("button", { name: "Закрыть" }).click();
  await page.getByRole("button", { name: "Мини-игра: слова" }).click();
  await page.getByRole("button", { name: "Найди пары" }).click();

  const arabicCard = page.locator(".word-game-match-arabic").first();
  const wordKey = await arabicCard.getAttribute("data-word-key");
  expect(wordKey).toBeTruthy();
  await arabicCard.click();
  await page.locator(".word-game-match-translation[data-word-key=" + JSON.stringify(wordKey) + "]").click();
  await page.getByRole("button", { name: "Проверить пару" }).click();
  await expect(page.locator(".word-game-match-feedback")).toContainText("Верно! Пара найдена.");
});


test("vocabulary activities fit a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem("alifly-starting-level:guest", "1");
    localStorage.setItem("alifly-learning-level:guest", "1");
    localStorage.setItem("alifly-daily-goal:guest", "1");
  });

  await page.goto("./");
  await page.getByRole("button", { name: "Закрыть" }).click();
  await page.getByRole("button", { name: "Мини-игра: слова" }).click();

  const tabs = page.locator(".word-game-mode-tabs");
  await expect(tabs).toBeVisible();
  const tabsFit = await tabs.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= document.documentElement.clientWidth;
  });
  expect(tabsFit).toBe(true);

  await page.getByRole("button", { name: "Найди пары" }).click();
  const columns = page.locator(".word-game-match-columns");
  await expect(columns).toBeVisible();
  const pairsFit = await columns.evaluate((element) => element.scrollWidth <= element.clientWidth);
  expect(pairsFit).toBe(true);
});
