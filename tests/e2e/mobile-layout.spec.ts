import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});

test("the dark welcome screen is readable and fits iPhone and compact mobile viewports", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./arabic/login");

  const welcome = page.locator(".alifly-auth-screen");
  await expect(welcome).toBeVisible();
  await expect(welcome.getByRole("heading", { name: /Открой для себя/ })).toBeVisible();
  await expect(welcome.getByRole("button", { name: "Войти по почте" })).toBeVisible();
  await expect(welcome.getByRole("button", { name: "Зарегистрироваться" })).toBeVisible();

  const assertWelcomeFits = async () => {
    const metrics = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
      shellWidth: document.querySelector(".alifly-auth-shell")?.getBoundingClientRect().width ?? 0,
      buttonWidth: document.querySelector(".alifly-auth-primary")?.getBoundingClientRect().width ?? 0,
    }));
    expect(metrics.documentWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.shellWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.buttonWidth).toBeGreaterThanOrEqual(240);
  };

  await assertWelcomeFits();
  await page.screenshot({ path: "test-results/mobile-welcome.png" });

  await page.setViewportSize({ width: 320, height: 568 });
  await assertWelcomeFits();
  await expect(welcome.getByRole("button", { name: "Войти по почте" })).toBeVisible();
  await expect(welcome.getByRole("button", { name: "Зарегистрироваться" })).toBeVisible();

  await welcome.getByRole("button", { name: "Войти по почте" }).tap();
  await expect(welcome.getByRole("heading", { name: "Войти в ALIFLY" })).toBeVisible();
  await expect(welcome.getByLabel("Электронная почта")).toBeVisible();
  await expect(welcome.getByLabel("Пароль")).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("learning stage accessible name includes its visible label", async ({ page }) => {
  await page.goto("./arabic/");
  await page.getByRole("button", { name: "Уроки" }).click();
  const stage = page.locator(".workspace-learning-stage").first();
  await expect(stage).toBeVisible();
  const visibleLabel = await stage.locator(".learning-map-stage-topline span").first().innerText();
  const accessibleName = await stage.getAttribute("aria-label");
  expect(accessibleName).toContain(visibleLabel);
});

test("mobile workspace navigation fits the screen and all primary views render", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.addInitScript(() => localStorage.setItem("alifly-auth-prompt-dismissed", "1"));
  await page.goto("./arabic/");
  const navigation = page.getByRole("navigation", { name: "Навигация по разделам" });
  await expect(navigation).toBeVisible();
  await expect(page.locator(".app-sidebar")).toBeHidden();
  // First visit opens the workspace directly, without level or daily-goal popups.
  await expect(page.getByRole("heading", { name: "С какого уровня начнём?" })).toHaveCount(0);
  await expect(page.locator(".daily-mission-backdrop")).toHaveCount(0);
  await expect(page.locator(".stage-modal")).toHaveCount(0);

  const assertNoHorizontalOverflow = async () => {
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));
    expect(dimensions.document, "document should not overflow horizontally").toBeLessThanOrEqual(dimensions.viewport + 1);
    expect(dimensions.body, "body should not overflow horizontally").toBeLessThanOrEqual(dimensions.viewport + 1);
  };

  const capture = async (name: string) => {
    await assertNoHorizontalOverflow();
    await page.screenshot({ path: `test-results/mobile-${name}.png` });
  };

  await expect(page.getByRole("heading", { name: "Продолжим изучать арабский?" })).toBeVisible();
  await capture("home");

  await navigation.getByRole("button", { name: "Уроки" }).tap();
  await expect(page.getByRole("heading", { name: "Уроки" })).toBeVisible();
  await expect(navigation.getByRole("button", { name: "Уроки" })).toHaveAttribute("aria-current", "page");
  const activeTabBackground = await navigation.getByRole("button", { name: "Уроки" }).evaluate(
    (element) => getComputedStyle(element).backgroundColor
  );
  expect(activeTabBackground).toContain("183, 153, 245");
  await capture("lessons");

  await navigation.getByRole("button", { name: "Тренировка" }).tap();
  await expect(page.getByRole("heading", { name: "Тренировка" })).toBeVisible();
  await expect(navigation.getByRole("button", { name: "Тренировка" })).toHaveAttribute("aria-current", "page");
  const activeTrainingBackground = await navigation.getByRole("button", { name: "Тренировка" }).evaluate(
    (element) => getComputedStyle(element).backgroundColor
  );
  expect(activeTrainingBackground).toContain("183, 153, 245");
  await capture("training");

  const practiceEntry = page.getByRole("button", { name: /Открыть игровую практику/ });
  await expect(practiceEntry).toBeVisible();
  const entryFits = await practiceEntry.evaluate((element) => {
    const button = element as HTMLButtonElement;
    return button.scrollWidth <= button.clientWidth + 1
      && button.getBoundingClientRect().right <= document.documentElement.clientWidth + 1;
  });
  expect(entryFits, "practice entry label should wrap inside the mobile button").toBe(true);

  await practiceEntry.tap();
  const gameTabs = page.locator(".word-game-mode-tabs");
  await expect(gameTabs).toBeVisible();
  await expect(gameTabs.getByRole("button")).toHaveCount(6);
  await expect(gameTabs.getByRole("button", { name: "Пойми фразу" })).toBeVisible();
  const practiceDimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(practiceDimensions.document).toBeLessThanOrEqual(practiceDimensions.viewport + 1);
  expect(practiceDimensions.body).toBeLessThanOrEqual(practiceDimensions.viewport + 1);
  await capture("training-game");

  await navigation.getByRole("button", { name: "Главная" }).tap();
  await page.getByRole("button", { name: "Мои результаты" }).tap();
  await expect(page.getByRole("heading", { name: "Мои результаты" })).toBeVisible();
  await expect(navigation.locator('[aria-current="page"]')).toHaveCount(0);
  await expect(navigation.getByRole("button", { name: "Главная" })).not.toHaveClass(/is-active/);
  await capture("results");

  await expect(navigation.getByRole("button", { name: /Прогресс/ })).toHaveCount(0);

  const navButtons = navigation.getByRole("button");
  const count = await navButtons.count();
  expect(count).toBe(3);
  for (let index = 0; index < count; index += 1) {
    const bounds = await navButtons.nth(index).boundingBox();
    expect(bounds, "mobile navigation button should have a visible hit area").not.toBeNull();
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
  }

  expect(pageErrors).toEqual([]);
});


test("prayer-times screen is readable and has no horizontal overflow on mobile", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./prayer-times/");
  await expect(page.getByRole("heading", { name: "Время намазов" })).toBeVisible();

  await page.getByLabel("Название места").fill("Мекка");
  await page.getByLabel("Широта").fill("21.3891");
  await page.getByLabel("Долгота").fill("39.8579");
  await page.getByLabel("Часовой пояс места").fill("Asia/Riyadh");
  await page.getByRole("button", { name: "Использовать это место" }).tap();

  await page.getByLabel("Метод расчёта").selectOption("umm-al-qura");
  await page.getByLabel("Расчёт Асра").selectOption("shafi");
  await page.getByLabel("Правило для высоких широт").selectOption("middle-of-the-night");

  const rows = page.locator(".prayer-time-row");
  await expect(rows).toHaveCount(5);
  for (const row of await rows.all()) {
    await expect(row.locator("time")).toHaveText(/^\d{2}:\d{2}$/);
  }

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    card: document.querySelector(".prayer-card")?.getBoundingClientRect().width ?? 0,
  }));
  expect(dimensions.document, "prayer screen should not overflow horizontally").toBeLessThanOrEqual(dimensions.viewport + 1);
  expect(dimensions.body, "prayer page body should not overflow horizontally").toBeLessThanOrEqual(dimensions.viewport + 1);
  expect(dimensions.card).toBeGreaterThan(0);

  await page.screenshot({ path: "test-results/mobile-prayer-times.png", fullPage: true });
  expect(pageErrors).toEqual([]);
});


test("qada planner is readable on a mobile viewport and has no horizontal overflow", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem("alifly-language", "ru");
    localStorage.removeItem("alifly-qada-planner-v1");
  });

  await page.goto("./qada-prayers/");
  await expect(page.getByRole("heading", { name: "Планер каза-намазов" })).toBeVisible();

  const assertNoHorizontalOverflow = async () => {
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));
    expect(dimensions.document, "qada planner should not overflow horizontally").toBeLessThanOrEqual(dimensions.viewport + 1);
    expect(dimensions.body, "qada planner body should not overflow horizontally").toBeLessThanOrEqual(dimensions.viewport + 1);
  };

  await assertNoHorizontalOverflow();
  await page.screenshot({ path: "test-results/mobile-qada-setup.png", fullPage: true });

  for (const [label, value] of [
    ["Фаджр", "10"],
    ["Зухр", "8"],
    ["Аср", "7"],
    ["Магриб", "6"],
    ["Иша", "5"],
  ] as const) {
    await page.getByLabel(label).fill(value);
  }
  await page.getByRole("button", { name: "Сохранить мою оценку" }).tap();
  await expect(page.getByRole("heading", { name: "36" })).toBeVisible();
  await expect(page.locator(".qada-prayer-card")).toHaveCount(5);
  await assertNoHorizontalOverflow();
  await page.screenshot({ path: "test-results/mobile-qada-overview.png", fullPage: true });
  expect(pageErrors).toEqual([]);
});
