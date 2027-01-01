import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-language", "ru");
  });
});

test("a user can create a private estimate for the five prayers", async ({ page }) => {
  await page.goto("./qada-prayers/");
  await expect(page.getByRole("heading", { name: "Планер каза-намазов" })).toBeVisible();

  for (const [label, value] of [
    ["Фаджр", "10"],
    ["Зухр", "8"],
    ["Аср", "7"],
    ["Магриб", "6"],
    ["Иша", "5"],
  ] as const) {
    await page.getByLabel(label).fill(value);
  }

  expect(await page.evaluate(() => localStorage.getItem("alifly-qada-planner-v1"))).toBeNull();
  await page.getByRole("button", { name: "Сохранить мою оценку" }).click();

  await expect(page.getByRole("heading", { name: "36" })).toBeVisible();
  await expect(page.locator(".qada-prayer-card")).toHaveCount(5);
  await expect(page.locator(".qada-status")).toContainText("Твоя оценка сохранена");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("alifly-qada-planner-v1") ?? "null"));
  expect(saved.initialEstimates).toEqual({ fajr: 10, dhuhr: 8, asr: 7, maghrib: 6, isha: 5 });
  expect(saved.entries).toEqual([]);
  expect(saved.plan).toEqual({ enabled: false, dailyTarget: null });

  await page.reload();
  await expect(page.getByRole("heading", { name: "36" })).toBeVisible();
});

test("completed entries update the balance and can be edited and removed", async ({ page }) => {
  await page.goto("./qada-prayers/");

  for (const [label, value] of [
    ["Фаджр", "10"],
    ["Зухр", "8"],
    ["Аср", "7"],
    ["Магриб", "6"],
    ["Иша", "5"],
  ] as const) {
    await page.getByLabel(label).fill(value);
  }
  await page.getByRole("button", { name: "Сохранить мою оценку" }).click();

  await page.locator(".qada-entry-form select").selectOption("fajr");
  await page.getByLabel("Количество").fill("2");
  await page.getByRole("button", { name: "Сохранить запись" }).click();
  await expect(page.getByRole("heading", { name: "34" })).toBeVisible();
  await expect(page.locator(".qada-prayer-card").filter({ hasText: "Фаджр" }).locator(".qada-prayer-remaining")).toHaveText("8");

  await page.getByRole("button", { name: "Список" }).click();
  const entry = page.locator(".qada-entry-item").filter({ hasText: "Фаджр" });
  await expect(entry).toBeVisible();
  await entry.getByRole("button", { name: "Изменить" }).click();
  await page.getByLabel("Количество").fill("3");
  await page.getByRole("button", { name: "Сохранить запись" }).click();
  await expect(page.getByRole("heading", { name: "33" })).toBeVisible();

  const editedEntry = page.locator(".qada-entry-item").filter({ hasText: "Фаджр" });
  await editedEntry.getByRole("button", { name: "Удалить" }).click();
  await expect(page.getByRole("alertdialog", { name: /Удалить эту запись/ })).toBeVisible();
  await page.getByRole("button", { name: "Удалить запись" }).click();
  await expect(page.getByRole("heading", { name: "36" })).toBeVisible();
  await expect(page.locator(".qada-entry-item")).toHaveCount(0);
});

test("the optional personal pace is user-selected and can be paused", async ({ page }) => {
  await page.goto("./qada-prayers/");
  for (const [label, value] of [
    ["Фаджр", "10"],
    ["Зухр", "8"],
    ["Аср", "7"],
    ["Магриб", "6"],
    ["Иша", "5"],
  ] as const) {
    await page.getByLabel(label).fill(value);
  }
  await page.getByRole("button", { name: "Сохранить мою оценку" }).click();

  await page.getByRole("checkbox", { name: "Показывать ориентир по моему темпу" }).check();
  await page.getByLabel("Каза-намазов в день, по твоему выбору").fill("3");
  await page.getByRole("button", { name: "Сохранить темп" }).click();
  await expect(page.locator(".qada-plan-result")).toContainText("12 дн.");
  await expect(page.locator(".qada-plan-result")).toContainText("Это математический ориентир, не религиозный срок");
  await page.getByRole("checkbox", { name: "Показывать ориентир по моему темпу" }).uncheck();
  await page.getByRole("button", { name: "Сохранить темп" }).click();
  await expect(page.locator(".qada-plan-result")).toHaveCount(0);
  await expect(page.locator(".qada-plan-disabled")).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("alifly-qada-planner-v1") ?? "null"));
  expect(saved.plan).toEqual({ enabled: false, dailyTarget: 3 });
});

test("history has calendar and list views and can export and reset local data", async ({ page }) => {
  await page.goto("./qada-prayers/");
  for (const [label, value] of [
    ["Фаджр", "1"],
    ["Зухр", "1"],
    ["Аср", "1"],
    ["Магриб", "1"],
    ["Иша", "1"],
  ] as const) {
    await page.getByLabel(label).fill(value);
  }
  await page.getByRole("button", { name: "Сохранить мою оценку" }).click();

  await expect(page.getByRole("button", { name: "Календарь" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Список" }).click();
  await expect(page.getByText("Записей пока нет", { exact: false })).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Экспортировать резервную копию" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^alifly-qada-backup-\d{4}-\d{2}-\d{2}\.json$/);

  await page.getByRole("button", { name: "Сбросить весь учёт" }).click();
  await expect(page.getByRole("alertdialog", { name: /Удалить оценки, план/ })).toBeVisible();
  await page.getByRole("button", { name: "Удалить запись" }).click();
  await expect(page.getByRole("heading", { name: "Твоя оценка остатка" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("alifly-qada-planner-v1"))).toBeNull();
});

test("the English interface is available and the local record remains independent of login", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("alifly-language", "en"));
  await page.goto("./qada-prayers/");
  await expect(page.getByRole("heading", { name: "Qada prayer planner" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your remaining estimate" })).toBeVisible();
  await expect(page.getByText("Your data stays in this browser. It is not sent to an account or third-party services.")).toBeVisible();
});
