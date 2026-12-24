import { expect, test } from "@playwright/test";

function setBeginnerState() {
  localStorage.setItem("alifly-starting-level:guest", "1");
  localStorage.setItem("alifly-learning-level:guest", "1");
  localStorage.setItem("alifly-daily-goal:guest", "1");
  localStorage.setItem("alifly-auth-prompt-dismissed", "1");
}

test("flashcards reveal translations and record self-assessment", async ({ page }) => {
  await page.addInitScript(setBeginnerState);
  await page.goto("./");
  await page.getByRole("button", { name: "Мини-игра: слова" }).click();
  await page.locator(".word-game-mode-tabs").getByRole("button", { name: "Карточки" }).click();

  const card = page.locator(".word-game-flashcard");
  await expect(card).toBeVisible();
  await expect(card.locator(".word-game-flashcard-translation")).toHaveCount(0);

  await page.getByRole("button", { name: "Показать ответ" }).click();
  await expect(card.locator(".word-game-flashcard-translation")).toBeVisible();
  await page.getByRole("button", { name: "Запомнил", exact: true }).click();

  await expect(page.locator(".word-game-progress")).toHaveAttribute("aria-valuenow", "2");
  await expect(card.locator(".word-game-flashcard-translation")).toHaveCount(0);
});

test("matching mode validates Arabic-to-Russian pairs", async ({ page }) => {
  await page.addInitScript(setBeginnerState);
  await page.goto("./");
  await page.getByRole("button", { name: "Мини-игра: слова" }).click();
  await page.locator(".word-game-mode-tabs").getByRole("button", { name: "Найди пары" }).click();

  const firstArabic = page.locator(".word-game-match-arabic").first();
  const key = await firstArabic.getAttribute("data-word-key");
  expect(key).toBeTruthy();
  const matchingTranslation = page.locator(
    '.word-game-match-translation[data-word-key="' + key + '"]',
  );

  await firstArabic.click();
  await matchingTranslation.click();
  await page.getByRole("button", { name: "Проверить пару" }).click();
  await expect(page.locator(".word-game-match-feedback")).toContainText("Пара найдена");
  await expect(firstArabic).toBeDisabled();
});

test("reading mode offers transliteration choices and reveals the correct reading", async ({ page }) => {
  await page.addInitScript(setBeginnerState);
  await page.goto("./");
  await page.getByRole("button", { name: "Мини-игра: слова" }).click();
  await page.locator(".word-game-mode-tabs").getByRole("button", { name: "Чтение", exact: true }).click();

  await expect(page.getByText("Как читается это слово?")).toBeVisible();
  await expect(page.locator(".word-game-options .word-game-option")).toHaveCount(4);
  await page.locator(".word-game-options .word-game-option").first().click();
  await expect(page.locator(".word-game-feedback")).toBeVisible();
  await expect(page.getByRole("button", { name: /Следующее слово|Завершить раунд/ })).toBeEnabled();
});

test("harakat mode checks the three short vowel sounds", async ({ page }) => {
  await page.addInitScript(setBeginnerState);
  await page.goto("./");
  await page.getByRole("button", { name: "Мини-игра: слова" }).click();
  await page.locator(".word-game-mode-tabs").getByRole("button", { name: "Огласовки", exact: true }).click();

  await expect(page.getByText("Какой краткий гласный обозначает огласовка?")).toBeVisible();
  await expect(page.locator(".word-game-arabic")).toBeVisible();
  await expect(page.locator(".word-game-vowel-options .word-game-option")).toHaveCount(3);
  await page.locator(".word-game-vowel-options .word-game-option").first().click();
  await expect(page.locator(".word-game-feedback")).toBeVisible();
  await expect(page.getByRole("button", { name: /Следующее задание|Завершить тренировку/ })).toBeEnabled();
});

test("theme toggle switches to dark mode and persists after reload", async ({ page }) => {
  await page.addInitScript(setBeginnerState);
  await page.goto("./");

  const toggle = page.getByRole("button", { name: "Включить тёмную тему" });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("alifly-theme"))).toBe("dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Включить светлую тему" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
