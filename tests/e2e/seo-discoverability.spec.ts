import { expect, test } from "@playwright/test";

test("Arabic hub exposes all letters as real crawlable internal links", async ({ page }) => {
  await page.goto("./arabic/");

  const directory = page.locator(".seo-resource-directory");
  await expect(directory).toBeAttached();
  await expect(directory.locator('[data-seo-group="letters"] a')).toHaveCount(28);
  await expect(directory.locator('a[href="/alifly/lessons/"]')).toHaveAttribute("href", "/alifly/lessons/");
  await expect(page.locator('.seo-resource-breadcrumbs a[href="/alifly/"]')).toHaveCount(1);

  const structuredData = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(structuredData ?? "{}")).toMatchObject({
    "@type": "BreadcrumbList",
    itemListElement: [
      { position: 1, name: "Главная" },
      { position: 2, name: "Арабский язык" },
    ],
  });
});

test("lesson hub exposes all 27 lessons and links back to the alphabet", async ({ page }) => {
  await page.goto("./lessons/");

  const directory = page.locator(".seo-resource-directory");
  await expect(directory).toBeAttached();
  await expect(directory.locator('[data-seo-group="lessons"] a')).toHaveCount(27);
  await expect(directory.locator('a[href="/alifly/arabic/"]')).toBeAttached();
  await expect(page.locator(".seo-resource-breadcrumbs")).toContainText("Уроки арабского языка");
  await expect(page.locator(".seo-static-route-footer")).toHaveCount(0);
});

test("individual lesson pages have breadcrumbs and contextual previous/next links", async ({ page }) => {
  await page.goto("./study/alphabet-02/");

  await expect(page.locator(".seo-breadcrumbs")).toContainText("Главная");
  await expect(page.locator(".seo-static-route-footer")).toHaveCount(0);
  await expect(page.locator(".seo-breadcrumbs")).toContainText("Уроки арабского языка");
  await expect(page.locator('.seo-related-navigation a[rel="prev"]')).toHaveAttribute("href", "/alifly/study/alphabet-01/");
  await expect(page.locator('.seo-related-navigation a[rel="next"]')).toHaveAttribute("href", "/alifly/study/alphabet-03/");

  const structuredData = await page.locator('script[type="application/ld+json"]').textContent();
  const parsed = JSON.parse(structuredData ?? "{}");
  expect(parsed["@type"]).toBe("BreadcrumbList");
  expect(parsed.itemListElement).toHaveLength(3);
});

test("99 Names hub keeps its internal navigation relevant and offers the standalone course", async ({ page }) => {
  await page.goto("./names/");

  await expect(page.locator(".seo-course-fallback")).toContainText("Открыть курс 99 имён Аллаха");
  await expect(page.locator(".seo-course-fallback a")).toHaveAttribute(
    "href",
    "https://iamaldamov.github.io/99-names-of-allah/",
  );
  await expect(page.locator(".seo-resource-directory")).toHaveCount(0);
  await expect(page.locator(".seo-static-route-footer")).toHaveCount(0);
});

test("route heading appears before the full learning workspace bundle finishes downloading", async ({ page }) => {
  await page.route((url) => url.pathname.includes("/assets/App-") && url.pathname.endsWith(".js"), async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });

  await page.goto("./arabic/");
  await expect(page.getByRole("heading", { name: "Продолжим изучать арабский?" })).toBeVisible();
  await expect(page.getByText("Открываем учебный раздел…")).toBeVisible();
  await expect(page.locator(".route-loading-placeholder")).toBeVisible();
});

test("letter progress dots have finger-sized hit areas on the lesson screen", async ({ page }) => {
  await page.goto("./lessons/alif/");
  const dots = page.locator(".letter-progress-dot");
  await expect(dots).toHaveCount(4);
  const boxes = await dots.evaluateAll((items) => items.map((item) => {
    const rect = item.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  }));
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  }
});


test("portal supporting text stays readable on compact screens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  const values = await page.locator(".portal-course-description, .portal-eyebrow, .portal-footer").evaluateAll((items) =>
    items.map((item) => Number.parseFloat(getComputedStyle(item).fontSize)),
  );
  expect(values.length).toBeGreaterThan(0);
  expect(Math.min(...values)).toBeGreaterThanOrEqual(12);
});
