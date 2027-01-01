import { expect, test } from "@playwright/test";

test("ALIFLY learning portal loads with Russian language and platform metadata", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./");
  await expect(page).toHaveTitle(/ALIFLY/i);
  await expect(page.getByRole("heading", { name: "Твой путь к знаниям и пользе" })).toBeVisible();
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
  expect(theme.background).toBe("rgb(248, 246, 253)");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#2B2146");

  expect(pageErrors).toEqual([]);
});

test("homepage exposes a usable main landmark", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("main")).toBeVisible();
});

test("Arabic course has a visible link back to all learning directions", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./arabic/");
  const directionsLink = page.getByRole("link", { name: "Все направления" });
  await expect(directionsLink).toBeVisible();
  await directionsLink.click();
  await expect(page).toHaveURL("http://127.0.0.1:4173/alifly/");
  await expect(page.getByRole("heading", { name: "Твой путь к знаниям и пользе" })).toBeVisible();
});

test("direct first-lesson URL opens the interactive lesson", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./arabic/lessons/alif/");
  await expect(page).toHaveURL("http://127.0.0.1:4173/alifly/arabic/lessons/alif/");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".level-placement")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("heading", { name: "Алиф, ба, та и са" })).toBeVisible();

  const lessonPalette = await page.locator(".stage-modal").evaluate((element) => {
    const styles = getComputedStyle(element);
    const close = element.querySelector(".modal-close");
    return {
      background: styles.backgroundColor,
      color: styles.color,
      closeBackground: close ? getComputedStyle(close).backgroundColor : null,
      closeColor: close ? getComputedStyle(close).color : null,
    };
  });
  expect(lessonPalette.background).toBe("rgb(255, 255, 255)");
  expect(lessonPalette.color).toBe("rgb(43, 37, 64)");
  expect(lessonPalette.closeBackground).toBe("rgb(244, 240, 251)");
  expect(lessonPalette.closeColor).toBe("rgb(43, 37, 64)");

  await page.locator(".letter-progress-dot").last().click();
  const continueButton = page.getByRole("button", { name: "Перейти к закреплению →" });
  await expect(continueButton).toBeVisible();
  await expect.poll(() => continueButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe("rgb(118, 85, 199)");

  expect(pageErrors).toEqual([]);
});

test("direct lessons route opens the learning list without overlapping onboarding", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./arabic/lessons/");
  await expect(page).toHaveURL("http://127.0.0.1:4173/alifly/arabic/lessons/");
  await expect(page.locator(".level-placement")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Уроки" })).toBeVisible();
  await expect(page.locator("#learning-path")).toBeVisible();
  await expect(page.locator(".workspace-learning-stage").first()).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test("all new reading and sentence SEO pages are generated with Arabic RTL examples", async ({ page }) => {
  const routes = [
    { path: "study/reading-foundations-01/", heading: "Соединяем буквы: первое слово", arabic: "كَتَبَ" },
    { path: "study/reading-foundations-02/", heading: "Сукун: согласная без краткой гласной", arabic: "عِلْم" },
    { path: "study/reading-foundations-03/", heading: "Долгие гласные", arabic: "بَا، بِي، بُو" },
    { path: "study/reading-foundations-04/", heading: "Танвин: окончания -un, -in и -an", arabic: "قَلَمٌ، قَلَمٍ، قَلَمًا" },
    { path: "study/reading-foundations-05/", heading: "Шадда: удвоенная согласная", arabic: "مُعَلِّمٌ" },
    { path: "study/sentence-reading-01/", heading: "Что это? — вопрос и ответ", arabic: "مَا هَٰذَا؟" },
    { path: "study/sentence-reading-02/", heading: "Вопросы с ответом «да» и «нет»", arabic: "أَهَٰذَا بَيْتٌ؟" },
  ];

  for (const route of routes) {
    await page.goto("./" + route.path);
    await expect(page.getByRole("heading", { name: route.heading })).toBeVisible();
    await expect(page.locator("p.arabic[lang='ar'][dir='rtl']")).toHaveText(route.arabic);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(route.path.replaceAll("/", "\\/") + "$"));
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "light");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  }
});

test("direct sign-in URL opens the minimal ALIFLY welcome screen", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./arabic/login");
  await expect(page).toHaveURL("http://127.0.0.1:4173/alifly/arabic/login");
  await expect(page.locator(".alifly-auth-screen")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Открой для себя/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Войти по почте" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Зарегистрироваться" })).toBeVisible();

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

test("auth welcome is downloaded only after opening the profile", async ({ page }) => {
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

  await page.goto("./arabic/");
  await expect(page.locator(".profile-avatar-button")).toBeVisible();
  await expect(page.locator(".alifly-auth-screen")).toHaveCount(0);
  expect(authPanelRequests).toHaveLength(0);

  await page.locator(".profile-avatar-button").click();
  await expect(page.locator(".alifly-auth-screen")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Открой для себя/ })).toBeVisible();
  await expect.poll(() => authPanelRequests.length).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Продолжить без аккаунта" }).click();
  await expect(page.locator(".alifly-auth-screen")).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});
