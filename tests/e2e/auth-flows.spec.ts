import { expect, test } from "@playwright/test";

test("a learner can switch between registration and sign-in modes", async ({ page }) => {
  await page.goto("./login");

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "С возвращением" })).toBeVisible();

  await dialog.getByRole("button", { name: "Регистрация" }).click();
  await expect(dialog.getByRole("heading", { name: "Начни свой путь в ALIFLY" })).toBeVisible();
  await expect(dialog.getByLabel("Электронная почта")).toHaveAttribute("type", "email");
  await expect(dialog.getByLabel("Пароль")).toHaveAttribute("autocomplete", "new-password");
  await expect(dialog.getByLabel("Пароль")).toHaveAttribute("minlength", "8");

  await dialog.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(dialog.getByRole("heading", { name: "С возвращением" })).toBeVisible();
  await expect(dialog.getByLabel("Пароль")).toHaveAttribute("autocomplete", "current-password");
  await expect(dialog.getByRole("button", { name: "Забыли пароль? Отправить ссылку" })).toBeVisible();
});

test("password recovery explains that an email address is required", async ({ page }) => {
  await page.goto("./login");

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Забыли пароль? Отправить ссылку" }).click();

  await expect(dialog.getByRole("alert")).toHaveText("Сначала введи адрес электронной почты.");
  await expect(dialog.getByRole("status")).toHaveCount(0);
});

test("closing the account dialog allows reopening it from the profile", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-starting-level:guest", "1");
    localStorage.setItem("alifly-learning-level:guest", "1");
    localStorage.setItem("alifly-daily-goal:guest", "1");
  });

  await page.goto("./");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await dialog.getByRole("button", { name: "Закрыть" }).click();
  await expect(dialog).toHaveCount(0);

  await page.locator(".profile-avatar-button").click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "Начни свой путь в ALIFLY" })).toBeVisible();
});
