import { expect, test } from "@playwright/test";

test("the ALIFLY portal offers all currently available sections", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Твой путь к знаниям и пользе" })).toBeVisible();
  await expect(page.locator(".portal-maintenance-note")).toHaveCount(0);
  await expect(page.locator(".portal-feature-card")).toBeVisible();
  await expect(page.getByRole("link", { name: /99 имён Аллаха/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Время намазов/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Учёт каза-намазов/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Личный учёт финансов/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
});




test("the portal fits phone, tablet and desktop widths and localises its brand", async ({ page }) => {
  for (const width of [320, 360, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("./");
    await expect(page.getByRole("heading", { name: "Твой путь к знаниям и пользе" })).toBeVisible();
    await expect(page.locator(".portal-feature-card")).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));
    expect(dimensions.document, `document overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport + 1);
    expect(dimensions.body, `body overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport + 1);
    if (width <= 600) {
      await expect(page.locator(".portal-bottom-nav")).toBeVisible();
      await expect(page.locator(".portal-brand-caption")).toBeHidden();
    } else {
      await expect(page.locator(".portal-bottom-nav")).toBeHidden();
      await expect(page.locator(".portal-brand-caption")).toHaveText("ТВОЙ ПОМОЩНИК КАЖДЫЙ ДЕНЬ");
      await expect(page.locator(".portal-brand-caption")).toBeVisible();
    }
  }
});

test("the app dashboard opens its bottom sheet menu and keeps all routes reachable", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Открыть меню приложения" }).click();
  await expect(page.getByRole("navigation", { name: "Основная навигация" })).toBeVisible();
  await expect(page.locator(".modern-menu-handle")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Основная навигация" }).getByRole("link", { name: /Личный учёт финансов/ })).toBeVisible();
  await page.screenshot({ path: "test-results/mobile-section-menu.png" });
  await page.getByRole("navigation", { name: "Основная навигация" }).getByRole("link", { name: /Время намазов/ }).click();
  await expect(page).toHaveURL(/\/alifly\/prayer-times\/?$/);
});


test("module pages use the shared violet palette and four-tab Arabic navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./qada-prayers/");
  const qadaButtonColor = await page.locator(".qada-primary-button").evaluate(
    (element) => getComputedStyle(element).backgroundColor
  );
  expect(qadaButtonColor).toBe("rgb(118, 85, 199)");

  await page.goto("./prayer-times/");
  const prayerButtonColor = await page.locator(".prayer-primary-button").evaluate(
    (element) => getComputedStyle(element).backgroundColor
  );
  expect(prayerButtonColor).toBe("rgb(118, 85, 199)");

  await page.goto("./arabic/");
  const navigation = page.locator(".mobile-bottom-nav");
  await expect(navigation).toBeVisible();
  const columns = await navigation.evaluate(
    (element) => getComputedStyle(element).gridTemplateColumns.split(" ").length
  );
  expect(columns).toBe(4);
  await expect(navigation.locator("a.mobile-directions-link")).toBeVisible();
});



test("Qada calendar uses the shared violet theme after the user creates a local estimate", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./qada-prayers/");
  for (const prayer of ["Фаджр", "Зухр", "Аср", "Магриб", "Иша"]) {
    await page.getByLabel(prayer).fill("0");
  }
  await page.getByRole("button", { name: "Сохранить мою оценку" }).click();
  await expect(page.getByRole("heading", { name: "История" })).toBeVisible();
  await expect(page.locator(".qada-calendar-heading button").first()).toHaveCSS("color", "rgb(103, 73, 170)");
  const selectedDay = page.locator(".qada-calendar-day.is-selected");
  await expect(selectedDay).toBeVisible();
  await expect(selectedDay).toHaveCSS("border-top-color", "rgb(118, 85, 199)");
  await expect(page.locator(".qada-view-switch button[aria-pressed='true']")).toHaveCSS("background-color", "rgb(233, 225, 247)");
  await page.locator(".qada-calendar").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/mobile-qada-calendar.png" });
});

test("Arabic learning progress and active stage use the shared violet palette", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./arabic/lessons/");
  await expect(page.locator(".learning-map-overview-score strong")).toHaveCSS("color", "rgb(118, 85, 199)");
  await expect(page.locator(".learning-map-node").first()).toHaveCSS("color", "rgb(255, 255, 255)");
});


test("legacy lessons route keeps only the Arabic workspace navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./lessons/");
  await expect(page.locator(".mobile-bottom-nav")).toBeVisible();
  await expect(page.locator(".platform-mobile-nav")).toHaveCount(0);
});

test("login route does not show the section bar over the sign-in screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./login/");
  await expect(page.getByRole("heading", { name: "Открой для себя арабский язык." })).toBeVisible();
  await expect(page.locator(".platform-mobile-nav")).toHaveCount(0);
});

test("standalone modules share mobile navigation and module drawer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./prayer-times/");
  await expect(page.locator(".platform-mobile-nav")).toBeVisible();
  await page.getByRole("button", { name: "Разделы" }).click();
  await expect(page.locator("#platform-mobile-menu")).toBeVisible();
  await page.getByRole("link", { name: /Личный учёт финансов/ }).click();
  await expect(page.getByRole("heading", { name: "Личные финансы" })).toBeVisible();
  await expect(page.locator(".platform-mobile-nav")).toBeVisible();
});

test("the app section drawer supports Escape and restores keyboard focus", async ({ page }) => {
  await page.goto("./");
  const trigger = page.getByRole("button", { name: "Открыть меню приложения" });
  await trigger.focus();
  await trigger.press("Enter");
  await expect(page.locator("#portal-app-menu")).toBeVisible();
  await expect(page.getByRole("link", { name: /Арабский язык/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("#portal-app-menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("prayer times opens from the unified portal", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: /Время намазов/ }).click();
  await expect(page).toHaveURL(/\/alifly\/prayer-times\/?$/);
  await expect(page.getByRole("heading", { name: "Время намазов" })).toBeVisible();
});

test("the Arabic course opens from the unified portal", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: /Арабский язык/ }).click();
  await expect(page).toHaveURL(/\/alifly\/arabic\/?$/);
});

test("the 99 Names course is embedded with a direct fallback link", async ({ page }) => {
  await page.goto("./names/");
  await expect(page.getByRole("link", { name: /Все направления/ })).toBeVisible();
  const frame = page.locator("iframe[title='99 имён Аллаха']");
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute("src", "https://iamaldamov.github.io/99-names-of-allah/");
  await expect(frame.contentFrame().locator(".app-shell")).toBeVisible();
  await expect(frame.contentFrame().locator(".site-preloader")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Открыть отдельно/ })).toHaveAttribute("href", "https://iamaldamov.github.io/99-names-of-allah/");
});



test("the embedded 99 Names shell matches ALIFLY and leaves room for mobile navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./names/");
  await expect(page.locator(".names-portal-header")).toHaveCSS("background-color", "rgba(255, 255, 255, 0.96)");
  const frame = page.locator("iframe[title='99 имён Аллаха']");
  await expect(frame).toBeVisible();
  await expect(frame.contentFrame().locator(".app-shell")).toBeVisible();
  await expect(frame.contentFrame().locator(".site-preloader")).toHaveCount(0);
  await expect(page.locator(".platform-mobile-nav")).toBeVisible();
  const layout = await page.evaluate(() => {
    const header = document.querySelector(".names-portal-header")!.getBoundingClientRect();
    const note = document.querySelector(".names-portal-note")!.getBoundingClientRect();
    const frame = document.querySelector(".names-portal-frame")!.getBoundingClientRect();
    const nav = document.querySelector(".platform-mobile-nav")!.getBoundingClientRect();
    return {
      headerBottom: header.bottom,
      noteBottom: note.bottom,
      frameTop: frame.top,
      frameBottom: frame.bottom,
      frameHeight: frame.height,
      navigationTop: nav.top,
      viewportHeight: window.innerHeight,
    };
  });
  expect(layout.frameHeight, JSON.stringify(layout)).toBeGreaterThan(300);
  expect(layout.frameTop, JSON.stringify(layout)).toBeGreaterThanOrEqual(layout.noteBottom);
  expect(layout.frameBottom, JSON.stringify(layout)).toBeLessThanOrEqual(layout.navigationTop - 8);
  await page.screenshot({ path: "test-results/mobile-names.png" });
});

test("English language selection persists across reloads and course navigation", async ({ page }) => {
  await page.goto("./");
  await page.locator("details.alifly-language-switcher > summary").click();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { name: "Your path to knowledge and benefit" })).toBeVisible();
  await expect(page.locator(".portal-maintenance-note")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your path to knowledge and benefit" })).toBeVisible();
  await page.locator("details.alifly-language-switcher > summary").click();
  await expect(page.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
  await page.locator("details.alifly-language-switcher > summary").click();
  await page.getByRole("link", { name: /Arabic language/ }).click();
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
  await page.getByRole("link", { name: /The 99 Names of Allah/ }).click();
  await expect(page).toHaveURL(/\/alifly\/names\/?$/);
  await expect(page.getByRole("link", { name: "← All learning paths" })).toBeVisible();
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
  await expect(page.getByRole("heading", { name: "Your path to knowledge and benefit" })).toBeVisible();
  await page.getByRole("link", { name: /Arabic language/ }).click();
  await expect(page.getByRole("heading", { name: "Shall we continue learning Arabic?" })).toBeVisible();
  await page.getByRole("button", { name: "Open registration" }).click();
  await expect(page.getByRole("heading", { name: "Discover Arabic." })).toBeVisible();
  await page.getByRole("button", { name: "Choose your learning level" }).click();
  await expect(page.getByRole("heading", { name: "Where should we start?" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Starting from zero/ })).toBeVisible();
});

test("the app dashboard fits mobile width and keeps bottom navigation visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Твой путь к знаниям и пользе" })).toBeVisible();
  await expect(page.locator(".portal-feature-card")).toBeVisible();
  await expect(page.locator(".modern-module-row--names")).toBeVisible();
  await expect(page.locator(".modern-module-row--prayer-times")).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);
  await expect(page.locator(".portal-bottom-nav")).toBeVisible();
  await page.screenshot({ path: "test-results/mobile-portal.png", fullPage: true });
  const verticalSize = await page.evaluate(() => ({
    page: document.documentElement.scrollHeight,
    viewport: window.innerHeight
  }));
  expect(verticalSize.page).toBeGreaterThan(verticalSize.viewport);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const bottomLayout = await page.evaluate(() => ({
    privacyNoteBottom: document.querySelector(".portal-bottom-note")!.getBoundingClientRect().bottom,
    navigationTop: document.querySelector(".portal-bottom-nav")!.getBoundingClientRect().top,
  }));
  expect(bottomLayout.privacyNoteBottom).toBeLessThanOrEqual(bottomLayout.navigationTop - 8);
});

test("qada planner opens from the unified portal", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: /Учёт каза-намазов/ }).click();
  await expect(page).toHaveURL((url) => url.pathname.endsWith("/qada-prayers/"));
  await expect(page.getByRole("heading", { name: "Планер каза-намазов" })).toBeVisible();
});


test("public portal does not initialize Firebase authentication", async ({ page }) => {
  const authRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("firebaseapp.com/__/auth/iframe")) authRequests.push(request.url());
  });

  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Твой путь к знаниям и пользе" })).toBeVisible();
  expect(authRequests).toHaveLength(0);
});
