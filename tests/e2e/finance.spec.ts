import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await page.evaluate(() => localStorage.removeItem("alifly-finance-v1"));
});

test("finance entries stay local, currency-specific and visible in the spending chart", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./finance/");
  await page.locator("#finance-period").selectOption("all");
  await expect(page.getByRole("heading", { name: "Личные финансы" })).toBeVisible();

  await page.getByRole("button", { name: "Добавить запись" }).click();
  await page.screenshot({ path: "test-results/mobile-finance-form.png" });
  await page.getByLabel("Сумма").fill("1250,50");
  await page.getByLabel("Категория").fill("Продукты");
  await page.getByLabel("Дата").fill("2026-12-31");
  await page.getByRole("button", { name: "Сохранить запись" }).click();

  await expect(page.getByTestId("finance-expense-total")).toContainText("1 250,50");
  await expect(page.locator(".finance-category-row").filter({ hasText: "Продукты" })).toBeVisible();
  await page.locator(".finance-category-row").filter({ hasText: "Продукты" }).click();
  await expect(page.getByRole("heading", { name: "Продукты" })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: "test-results/mobile-finance.png", fullPage: true });

  await page.reload();
  await page.locator("#finance-period").selectOption("all");
  await expect(page.getByText("Продукты", { exact: true }).first()).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);
});

test("different currencies are never added together", async ({ page }) => {
  await page.goto("./finance/");
  await page.locator("#finance-period").selectOption("all");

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


test("entries can be edited and removed without losing the updated totals", async ({ page }) => {
  await page.goto("./finance/");
  await page.locator("#finance-period").selectOption("all");
  await page.getByRole("button", { name: "Добавить запись" }).click();
  await page.getByLabel("Сумма").fill("100");
  await page.getByLabel("Категория").fill("Продукты");
  await page.getByLabel("Дата").fill("2026-12-31");
  await page.getByRole("button", { name: "Сохранить запись" }).click();

  await page.getByRole("button", { name: "Изменить: Продукты" }).click();
  await page.getByLabel("Сумма").fill("125");
  await page.getByRole("button", { name: "Сохранить запись" }).click();
  await expect(page.getByTestId("finance-expense-total")).toContainText("125,00");

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Удалить: Продукты" }).click();
  await expect(page.getByText("Записей пока нет.", { exact: false })).toBeVisible();
  await expect(page.getByTestId("finance-expense-total")).toContainText("0,00");
});

test("JSON backup downloads and a confirmed reset clears only the local ledger", async ({ page }) => {
  await page.goto("./finance/");
  await page.locator("#finance-period").selectOption("all");
  await page.getByRole("button", { name: "Добавить запись" }).click();
  await page.getByLabel("Сумма").fill("50");
  await page.getByLabel("Категория").fill("Транспорт");
  await page.getByLabel("Дата").fill("2026-12-31");
  await page.getByRole("button", { name: "Сохранить запись" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Экспорт данных" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("alifly-finance-backup.json");

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Удалить все данные" }).click();
  await expect(page.getByText("Записей пока нет.", { exact: false })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("alifly-finance-v1"))).toBeNull();
});

test("unknown storage versions are preserved and editing is blocked", async ({ page }) => {
  await page.goto("./");
  const damaged = JSON.stringify({ version: 99, entries: [] });
  await page.evaluate((value) => localStorage.setItem("alifly-finance-v1", value), damaged);
  await page.goto("./finance/");
  await page.locator("#finance-period").selectOption("all");

  await expect(page.getByText(/Сохранённые данные повреждены или созданы другой версией/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Добавить запись" })).toBeDisabled();
  expect(await page.evaluate(() => localStorage.getItem("alifly-finance-v1"))).toBe(damaged);
});

test("an invalid custom range never falls back to all-time totals", async ({ page }) => {
  await page.goto("./finance/");
  await page.locator("#finance-period").selectOption("all");
  await page.getByRole("button", { name: "Добавить запись" }).click();
  await page.getByLabel("Сумма").fill("125");
  await page.getByLabel("Категория").fill("Продукты");
  await page.getByLabel("Дата").fill("2026-12-31");
  await page.getByRole("button", { name: "Сохранить запись" }).click();
  await expect(page.getByTestId("finance-expense-total")).toContainText("125,00");

  await page.locator("#finance-period").selectOption("custom");
  await page.locator(".finance-custom-range input[type=\"date\"]").nth(0).fill("2027-01-01");
  await page.locator(".finance-custom-range input[type=\"date\"]").nth(1).fill("2026-12-31");
  await expect(page.getByRole("alert")).toContainText("Проверь даты");
  await expect(page.getByTestId("finance-expense-total")).toContainText("0,00");
  await expect(page.getByText("Продукты", { exact: true })).toHaveCount(0);
});
