import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await page.evaluate(() => localStorage.removeItem("alifly-finance-v1"));
});

test("finance entries stay local, currency-specific and visible in the spending chart", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./finance/");
  await expect(page.getByRole("heading", { name: "Личные финансы" })).toBeVisible();

  await page.getByRole("button", { name: "Добавить запись" }).click();
  await page.getByLabel("Сумма").fill("1250,50");
  await page.getByLabel("Категория").fill("Продукты");
  await page.getByLabel("Дата").fill("2026-12-31");
  await page.getByRole("button", { name: "Сохранить запись" }).click();

  await expect(page.getByTestId("finance-expense-total")).toContainText("1 250,50");
  await expect(page.locator(".finance-category-row").filter({ hasText: "Продукты" })).toBeVisible();
  await page.locator(".finance-category-row").filter({ hasText: "Продукты" }).click();
  await expect(page.getByRole("heading", { name: "Продукты" })).toBeVisible();

  await page.reload();
  await expect(page.getByText("Продукты", { exact: true }).first()).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);
});

test("different currencies are never added together", async ({ page }) => {
  await page.goto("./finance/");

  await page.getByRole("button", { name: "Добавить запись" }).click();
  await page.getByLabel("Сумма").fill("100");
  await page.getByLabel("Категория").fill("Зарплата");
  await page.getByLabel("Дата").fill("2026-12-31");
  await page.getByRole("button", { name: "Доход" }).click();
  await page.getByRole("button", { name: "Сохранить запись" }).click();

  await page.getByRole("button", { name: "Добавить запись" }).click();
  await page.getByLabel("Сумма").fill("200");
  await page.getByLabel("Валюта").last().selectOption("KZT");
  await page.getByLabel("Категория").fill("Зарплата");
  await page.getByLabel("Дата").fill("2026-12-31");
  await page.getByRole("button", { name: "Доход" }).click();
  await page.getByRole("button", { name: "Сохранить запись" }).click();

  await expect(page.getByTestId("finance-income-total")).toContainText("200");
  await page.getByLabel("Валюта").first().selectOption("RUB");
  await expect(page.getByTestId("finance-income-total")).toContainText("100");
  await page.getByLabel("Валюта").first().selectOption("KZT");
  await expect(page.getByTestId("finance-income-total")).toContainText("200");
});
