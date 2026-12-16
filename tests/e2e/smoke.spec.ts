import { expect, test } from "@playwright/test";

test("homepage loads with Russian language and ALIFLY metadata", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./");
  await expect(page).toHaveTitle(/ALIFLY/i);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator("#root")).not.toBeEmpty();
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const theme = await page.evaluate(() => ({
    declared: document.documentElement.style.colorScheme,
    computed: getComputedStyle(document.documentElement).colorScheme,
    background: getComputedStyle(document.body).backgroundColor,
  }));
  expect(theme.declared).toBe("light");
  expect(theme.computed).toBe("light");
  expect(theme.background).toBe("rgb(255, 255, 255)");

  expect(pageErrors).toEqual([]);
});

test("homepage exposes a usable main landmark", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("main")).toBeVisible();
});

test("direct first-lesson URL opens the interactive lesson", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./lessons/alif/");
  await expect(page).toHaveURL("http://127.0.0.1:4173/alifly/lessons/alif/");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".level-placement")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("heading", { name: "Алиф, ба, та и са" })).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test("direct lessons route opens the learning list without overlapping onboarding", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./lessons/");
  await expect(page).toHaveURL("http://127.0.0.1:4173/alifly/lessons/");
  await expect(page.locator(".level-placement")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Обучение" })).toBeVisible();
  await expect(page.locator("#learning-path")).toBeVisible();
  await expect(page.locator(".workspace-learning-stage").first()).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test("direct sign-in URL opens the sign-in dialog", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./login");
  await expect(page).toHaveURL("http://127.0.0.1:4173/alifly/login");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "С возвращением" })).toBeVisible();

  expect(pageErrors).toEqual([]);
});


test("first alphabet lesson has no audio controls or pronunciation illustrations", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./lessons/alif/");
  await expect(page.getByRole("heading", { name: "Алиф, ба, та и са" })).toBeVisible();

  await expect(page.locator("audio")).toHaveCount(0);
  await expect(page.locator(".letter-audio-actions, .letter-audio-status, .letter-speak-button")).toHaveCount(0);
  await expect(page.locator(".pronunciation-visual, .letter-makhraj, .letter-mouth-diagram")).toHaveCount(0);

  const letterCard = page.locator(".letter-flashcard");
  await letterCard.scrollIntoViewIfNeeded();
  const cardBounds = await letterCard.boundingBox();
  if (!cardBounds) throw new Error("Letter card is not visible");
  const centerY = cardBounds.y + cardBounds.height / 2;
  await page.mouse.move(cardBounds.x + cardBounds.width * 0.8, centerY);
  await page.mouse.down();
  await page.mouse.move(cardBounds.x + cardBounds.width * 0.2, centerY, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator(".letter-flashcard-character")).toHaveText("ب");

  await page.locator(".letter-progress-dot").last().click();
  await page.getByRole("button", { name: "Перейти к закреплению →" }).click();
  await expect(page.locator(".answer-option").first()).toBeVisible();
  await page.locator(".answer-option").first().click();
  await expect(page.locator(".memory-rating")).toHaveCount(0);
  await expect(page.getByText("Насколько легко вспомнил?")).toHaveCount(0);

  expect(pageErrors).toEqual([]);
});

test("account panel is downloaded only after opening the profile", async ({ page }) => {
  const pageErrors: string[] = [];
  const authPanelRequests: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("request", (request) => {
    if (/AuthPanel/i.test(request.url())) authPanelRequests.push(request.url());
  });

  await page.addInitScript(() => {
    localStorage.setItem("alifly-starting-level:guest", "1");
    localStorage.setItem("alifly-learning-level:guest", "1");
    localStorage.setItem("alifly-daily-goal:guest", "1");
    localStorage.setItem("alifly-auth-prompt-dismissed", "1");
  });

  await page.goto("./");
  await expect(page.locator(".profile-avatar-button")).toBeVisible();
  await expect(page.locator(".auth-backdrop")).toHaveCount(0);
  expect(authPanelRequests).toHaveLength(0);

  await page.locator(".profile-avatar-button").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Начни свой путь в ALIFLY" })).toBeVisible();
  await expect.poll(() => authPanelRequests.length).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Закрыть" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});
