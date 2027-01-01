import { expect, test } from "@playwright/test";

test("the ALIFLY portal offers all currently available sections", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Что будем изучать?" })).toBeVisible();
  await expect(page.locator(".portal-maintenance-note")).toContainText("На сайте ведутся технические работы");
  const portalBackground = await page.locator(".portal-page").evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(portalBackground).toBe("rgba(0, 0, 0, 0)");
  const noticeTextSize = await page.locator(".portal-maintenance-copy span").evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
  expect(noticeTextSize).toBeGreaterThanOrEqual(12);
  await expect(page.getByRole("link", { name: "Начать изучение арабского языка" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Начать изучение 99 имён Аллаха" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Открыть время намазов" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Открыть планер каза-намазов" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Открыть личные финансы" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
});


test("prayer times opens from the unified portal", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Открыть время намазов" }).click();
  await expect(page).toHaveURL(/\/alifly\/prayer-times\/?$/);
  await expect(page.getByRole("heading", { name: "Время намазов" })).toBeVisible();
});

test("the Arabic course opens from the unified portal", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Начать изучение арабского языка" }).click();
  await expect(page).toHaveURL(/\/alifly\/arabic\/?$/);
});

test("the 99 Names course is embedded with a direct fallback link", async ({ page }) => {
  await page.goto("./names/");
  await expect(page.getByRole("link", { name: /Все направления/ })).toBeVisible();
  const frame = page.locator("iframe[title='99 имён Аллаха']");
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute("src", "https://iamaldamov.github.io/99-names-of-allah/");
  await expect(frame.contentFrame().locator(".app-shell")).toBeVisible();
  await expect(page.getByRole("link", { name: /Открыть отдельно/ })).toHaveAttribute("href", "https://iamaldamov.github.io/99-names-of-allah/");
});


test("English language selection persists across reloads and course navigation", async ({ page }) => {
  await page.goto("./");
  await page.locator("details.alifly-language-switcher > summary").click();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { name: "What would you like to learn?" })).toBeVisible();
  await expect(page.locator(".portal-maintenance-note")).toContainText("The website is undergoing maintenance");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.reload();
  await expect(page.getByRole("heading", { name: "What would you like to learn?" })).toBeVisible();
  await page.locator("details.alifly-language-switcher > summary").click();
  await expect(page.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
  await page.locator("details.alifly-language-switcher > summary").click();
  await page.getByRole("link", { name: "Start learning Arabic" }).click();
  await expect(page).toHaveURL(/\/alifly\/arabic\/?$/);
  await expect(page.getByRole("button", { name: "Lessons" })).toBeVisible();
  await page.locator("details.alifly-language-switcher > summary").click();
  await expect(page.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("the embedded 99 Names portal shell follows the selected interface language", async ({ page }) => {
  await page.goto("./");
  await page.locator("details.alifly-language-switcher > summary").click();
  await page.getByRole("button", { name: "English" }).click();
  await page.getByRole("link", { name: "Start learning the 99 Names of Allah" }).click();
  await expect(page).toHaveURL(/\/alifly\/names\/?$/);
  await expect(page.getByRole("button", { name: "← All learning paths" })).toBeVisible();
  await expect(page.getByText("This course has its own language selector", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: /Open separately/ })).toBeVisible();
});

test("English first-time sign-in and level selection stay localised", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-language", "en");
    localStorage.removeItem("alifly-auth-prompt-dismissed");
  });

  await page.goto("./login");
  await expect(page.getByRole("heading", { name: "Discover Arabic." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue without an account" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with email" })).toBeVisible();
  await page.getByRole("button", { name: "Sign in with email" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to ALIFLY" })).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();

  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Continue without an account" }).click();
  await expect(page.getByRole("heading", { name: "What would you like to learn?" })).toBeVisible();
  await page.getByRole("link", { name: "Start learning Arabic" }).click();
  await expect(page.getByRole("heading", { name: "Shall we continue learning Arabic?" })).toBeVisible();
  await page.getByRole("button", { name: "Open registration" }).click();
  await expect(page.getByRole("heading", { name: "Discover Arabic." })).toBeVisible();
  await page.getByRole("button", { name: "Choose your learning level" }).click();
  await expect(page.getByRole("heading", { name: "Where should we start?" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Starting from zero/ })).toBeVisible();
});

test("the first screen fits on a mobile viewport without vertical scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Что будем изучать?" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Начать изучение арабского языка" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Начать изучение 99 имён Аллаха" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Открыть время намазов" })).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    clientHeight: document.documentElement.clientHeight
  }));
  expect(dimensions.scrollHeight).toBeLessThanOrEqual(dimensions.clientHeight + 1);
});

test("qada planner opens from the unified portal", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Открыть планер каза-намазов" }).click();
  await expect(page).toHaveURL((url) => url.pathname.endsWith("/qada-prayers/"));
  await expect(page.getByRole("heading", { name: "Планер каза-намазов" })).toBeVisible();
});


test("public portal does not initialize Firebase authentication", async ({ page }) => {
  const authRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("firebaseapp.com/__/auth/iframe")) authRequests.push(request.url());
  });

  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Что будем изучать?" })).toBeVisible();
  expect(authRequests).toHaveLength(0);
});
