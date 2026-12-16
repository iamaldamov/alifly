import { expect, test } from "@playwright/test";

function setBeginnerState() {
  localStorage.setItem("alifly-starting-level:guest", "1");
  localStorage.setItem("alifly-learning-level:guest", "1");
  localStorage.setItem("alifly-daily-goal:guest", "1");
}

test("flashcards reveal translations and record self-assessment", async ({ page }) => {
  await page.addInitScript(setBeginnerState);
  await page.goto("./");
  await page.getByRole("button", { name: "Закрыть" }).click();
  await page.getByRole("button", { name: "Мини-игра: слова" }).click();
  await page.locator(".word-game-mode-tabs").getByRole("button", { name: "Карточки" }).click();

  const card = page.locator(".word-game-flashcard");
  await expect(card).toBeVisible();
  await expect(card.locator(".word-game-flashcard-translation")).toHaveCount(0);

  await page.getByRole("button", { name: "Показать ответ" }).click();
  await expect(card.locator(".word-game-flashcard-translation")).toBeVisible();
  await page.getByRole("button", { name: "Запомнил" }).click();

  await expect(page.locator(".word-game-progress")).toHaveAttribute("aria-valuenow", "2");
  await expect(card.locator(".word-game-flashcard-translation")).toHaveCount(0);
});

test("matching mode validates Arabic-to-Russian pairs", async ({ page }) => {
  await page.addInitScript(setBeginnerState);
  await page.goto("./");
  await page.getByRole("button", { name: "Закрыть" }).click();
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
