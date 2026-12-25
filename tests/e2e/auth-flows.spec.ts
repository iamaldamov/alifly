import { expect, test } from "@playwright/test";

test("the welcome screen offers only working email sign-in and registration", async ({ page }) => {
  await page.goto("./arabic/login");

  const screen = page.locator(".alifly-auth-screen");
  await expect(screen).toBeVisible();
  await expect(screen.getByRole("heading", { name: /Открой для себя/ })).toBeVisible();
  await expect(screen.getByRole("button", { name: "Войти по почте" })).toBeVisible();
  await expect(screen.getByRole("button", { name: "Зарегистрироваться" })).toBeVisible();

  await screen.getByRole("button", { name: "Войти по почте" }).click();
  await expect(screen.getByRole("heading", { name: "Войти в ALIFLY" })).toBeVisible();
  await expect(screen.getByLabel("Электронная почта")).toHaveAttribute("type", "email");
  await expect(screen.getByLabel("Пароль")).toHaveAttribute("autocomplete", "current-password");
  await expect(screen.getByLabel("Пароль")).toHaveAttribute("minlength", "8");

  await screen.getByRole("button", { name: "Нет аккаунта? Зарегистрироваться" }).click();
  await expect(screen.getByRole("heading", { name: "Регистрация" })).toBeVisible();
  await expect(screen.getByLabel("Пароль")).toHaveAttribute("autocomplete", "new-password");

  await screen.getByRole("button", { name: "Уже есть аккаунт? Войти" }).click();
  await expect(screen.getByRole("heading", { name: "Войти в ALIFLY" })).toBeVisible();
});

test("password recovery explains that an email address is required", async ({ page }) => {
  await page.goto("./arabic/login");

  const screen = page.locator(".alifly-auth-screen");
  await screen.getByRole("button", { name: "Войти по почте" }).click();
  await screen.getByRole("button", { name: "Забыли пароль?" }).click();

  await expect(screen.getByRole("alert")).toHaveText("Сначала введи адрес электронной почты.");
  await expect(screen.getByRole("status")).toHaveCount(0);
});

test("the first-use welcome can be dismissed into guest mode and reopened from the profile", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("alifly-starting-level:guest", "1");
    localStorage.setItem("alifly-learning-level:guest", "1");
    localStorage.setItem("alifly-daily-goal:guest", "1");
  });

  await page.goto("./arabic/");
  let screen = page.locator(".alifly-auth-screen");
  await expect(screen).toBeVisible();
  await screen.getByRole("button", { name: "Продолжить без аккаунта" }).click();
  await expect(screen).toHaveCount(0);

  await page.locator(".profile-avatar-button").click();
  screen = page.locator(".alifly-auth-screen");
  await expect(screen).toBeVisible();
  await expect(screen.getByRole("heading", { name: /Открой для себя/ })).toBeVisible();
  await screen.getByRole("button", { name: "Продолжить без аккаунта" }).click();
  await expect(screen).toHaveCount(0);
});
