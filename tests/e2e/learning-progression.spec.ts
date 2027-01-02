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
  await expect(page.locator(".learning-map-overview")).toContainText("0 / 27 уроков пройдено");
  await expect(page.locator(".learning-map-stage").first()).toContainText("0 / 9 уроков");
  await expect(page.locator(".learning-map-achievements")).toBeVisible();
  await expect(page.locator(".learning-map-achievement")).toHaveCount(5);

  const lessons = page.locator(".lesson-pick");
  await expect(lessons).toHaveCount(9);
  await expect(lessons.nth(0)).toBeEnabled();
  await expect(lessons.nth(1)).toBeDisabled();
});

test("English learning map and stage picker use the selected language", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
    localStorage.setItem("alifly-language", "en");
  });

  await page.goto("./arabic/lessons/");
  await expect(page.getByRole("heading", { name: "Lessons" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your path to Arabic" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Achievements" })).toBeVisible();

  const firstStage = page.locator(".learning-map-stage").first();
  await expect(firstStage).toHaveAttribute("aria-label", /STAGE 0?1: Arabic alphabet/);
  await firstStage.click();
  await expect(page.getByRole("heading", { name: "Arabic alphabet" })).toBeVisible();
  await expect(page.getByText("STAGE PROGRESS", { exact: true })).toBeVisible();
  await expect(page.getByText(/To unlock the next lesson, score at least 80% correct/)).toBeVisible();
});

test("English word game controls use translated labels", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
    localStorage.setItem("alifly-language", "en");
  });

  await page.goto("./arabic/");
  await page.getByRole("button", { name: "Practice" }).first().click();
  await page.getByRole("button", { name: "Open game practice · 6 activities" }).click();
  await expect(page.getByRole("heading", { name: "Word by word" })).toBeVisible();
  const modes = page.getByRole("group", { name: "Exercise format" });
  await expect(modes.getByRole("button", { name: "Quick quiz" })).toBeVisible();
  await expect(modes.getByRole("button", { name: "Reverse quiz" })).toBeVisible();
  await expect(modes.getByRole("button", { name: "Flashcards" })).toBeVisible();
  await expect(modes.getByRole("button", { name: "Find the pairs" })).toBeVisible();
  await expect(modes.getByRole("button", { name: "Build a phrase" })).toBeVisible();
  await expect(modes.getByRole("button", { name: "Understand a phrase" })).toBeVisible();

  await modes.getByRole("button", { name: "Build a phrase" }).click();
  await expect(page.locator(".word-game-builder-prompt")).not.toContainText(/[А-Яа-яЁё]/);

  await modes.getByRole("button", { name: "Understand a phrase" }).click();
  await expect(page.locator(".word-game-question")).not.toContainText(/[А-Яа-яЁё]/);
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


test("English short-vowel lesson translates the generated practice questions", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
    localStorage.setItem("alifly-language", "en");
    localStorage.setItem("alifly-starting-level:guest", "2");
    localStorage.setItem("alifly-learning-level:guest", "2");
  });

  await page.goto("./arabic/lessons/");
  await page.locator(".workspace-learning-stage").nth(1).click();
  await page.locator(".lesson-pick").first().click();

  await expect(page.getByRole("heading", { name: "Fatḥa: the short /a/ sound" })).toBeVisible();
  await expect(page.locator(".letter-flashcard-name")).toHaveText("ba");
  await expect(page.locator(".letter-flashcard-note")).not.toContainText(/[А-Яа-яЁё]/);
  await page.locator(".letter-progress-dot").last().click();

  await page.locator(".study-start").click();
  const question = page.locator(".question-block");
  await expect(question.locator("h3")).not.toContainText(/[А-Яа-яЁё]/);
  expect(await question.locator(".answer-option").count()).toBeGreaterThanOrEqual(3);
  await expect(question).not.toContainText(/[А-Яа-яЁё]/);
});

test("English advanced reading lesson translates letters, questions and answers", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
    localStorage.setItem("alifly-language", "en");
    localStorage.setItem("alifly-starting-level:guest", "2");
    localStorage.setItem("alifly-learning-level:guest", "2");
    localStorage.setItem("alifly-completed-lessons", JSON.stringify([6, 7, 8]));
  });

  await page.goto("./arabic/lessons/");
  await page.locator(".workspace-learning-stage").nth(1).click();
  await page.locator(".lesson-pick").nth(3).click();

  await expect(page.getByRole("heading", { name: "Joining letters: your first word" })).toBeVisible();
  await expect(page.locator(".letter-flashcard-name")).toContainText("kataba");
  await expect(page.locator(".letter-flashcard-note")).not.toContainText(/[А-Яа-яЁё]/);
  await page.locator(".letter-progress-dot").last().click();

  await page.locator(".study-start").click();
  const question = page.locator(".question-block");
  await expect(question.locator("h3")).not.toContainText(/[А-Яа-яЁё]/);
  await expect(question).not.toContainText(/[А-Яа-яЁё]/);
});

test("English vocabulary lessons translate cards and generated answer options", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
    localStorage.setItem("alifly-language", "en");
    localStorage.setItem("alifly-starting-level:guest", "3");
    localStorage.setItem("alifly-learning-level:guest", "3");
  });

  await page.goto("./arabic/lessons/");
  await page.locator(".workspace-learning-stage").nth(2).click();
  await page.locator(".lesson-pick").first().click();

  await expect(page.getByRole("heading", { name: "Book, pen, water and bread" })).toBeVisible();
  const flashcard = page.locator(".study-phrase-card-single");
  await flashcard.getByRole("button", { name: "Show answer" }).click();
  await expect(flashcard).toContainText("kitāb");
  await expect(flashcard).toContainText("book");
  await expect(flashcard).not.toContainText(/[А-Яа-яЁё]/);
  await page.locator(".study-phrase-nav-button").last().click();
  await page.locator(".study-phrase-nav-button").last().click();
  await page.locator(".study-phrase-nav-button").last().click();

  await page.locator(".study-start").click();
  const question = page.locator(".question-block");
  await expect(question.locator("h3")).not.toContainText(/[А-Яа-яЁё]/);
  await expect(question).not.toContainText(/[А-Яа-яЁё]/);
});

test("English greeting dialogue keeps Arabic and translates the meaning", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
    localStorage.setItem("alifly-language", "en");
    localStorage.setItem("alifly-starting-level:guest", "4");
    localStorage.setItem("alifly-learning-level:guest", "4");
  });

  await page.goto("./arabic/lessons/");
  await page.locator(".workspace-learning-stage").nth(3).click();
  await page.locator(".lesson-pick").first().click();

  await expect(page.getByRole("heading", { name: "Greetings and replies" })).toBeVisible();
  const flashcard = page.locator(".study-phrase-card-single");
  await expect(flashcard.locator(".study-phrase-arabic")).toContainText("السَّلَامُ عَلَيْكُمْ");
  await flashcard.getByRole("button", { name: "Show answer" }).click();
  await expect(flashcard).toContainText("Peace be upon you");
  await expect(flashcard).not.toContainText(/[А-Яа-яЁё]/);
  await page.locator(".study-phrase-nav-button").last().click();
  await page.locator(".study-phrase-nav-button").last().click();
  await page.locator(".study-phrase-nav-button").last().click();

  await page.locator(".study-start").click();
  const question = page.locator(".question-block");
  await expect(question.locator("h3")).not.toContainText(/[А-Яа-яЁё]/);
  await expect(question).not.toContainText(/[А-Яа-яЁё]/);
});

test("English alphabet exam uses English questions and letter names", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
    localStorage.setItem("alifly-language", "en");
    localStorage.setItem("alifly-starting-level:guest", "1");
    localStorage.setItem("alifly-learning-level:guest", "1");
    localStorage.setItem("alifly-completed-lessons", JSON.stringify([20, 21, 22, 23, 24, 25, 26, 27, 28]));
  });

  await page.goto("./arabic/lessons/");
  await page.locator(".workspace-learning-stage").first().click();
  await expect(page.getByRole("button", { name: /Final exam/ })).toBeEnabled();
  await page.getByRole("button", { name: /Final exam/ }).click();

  await expect(page.getByRole("heading", { name: "Final alphabet exam" })).toBeVisible();
  const question = page.locator(".question-block");
  await expect(question.locator("h3")).toHaveText("Choose the correct letter name.");
  await expect(question).not.toContainText(/[А-Яа-яЁё]/);
});
