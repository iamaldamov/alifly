import { expect, test } from "@playwright/test";

test("a user can calculate prayer times without persisting location or calculation settings", async ({ page }) => {
  await page.goto("./prayer-times/");
  await expect(page.getByRole("heading", { name: "Время намазов" })).toBeVisible();

  await page.getByLabel("Название места").fill("Мекка");
  await page.getByLabel("Широта").fill("21.3891");
  await page.getByLabel("Долгота").fill("39.8579");
  await page.getByLabel("Часовой пояс места").fill("Asia/Riyadh");
  await page.getByRole("button", { name: "Использовать это место" }).click();

  await page.getByLabel("Метод расчёта").selectOption("umm-al-qura");
  await page.getByLabel("Расчёт Асра").selectOption("shafi");
  await page.getByLabel("Правило для высоких широт").selectOption("middle-of-the-night");

  await expect(page.locator(".prayer-time-row")).toHaveCount(5);
  for (const prayer of ["Фаджр", "Зухр", "Аср", "Магриб", "Иша"]) {
    await expect(page.locator(".prayer-time-row").filter({ hasText: prayer })).toBeVisible();
  }

  expect(await page.evaluate(() => ({
    location: localStorage.getItem("alifly-prayer-location-v1"),
    settings: localStorage.getItem("alifly-prayer-settings-v1"),
  }))).toEqual({ location: null, settings: null });

  await page.reload();
  await expect(page.locator(".prayer-selected-location")).toHaveCount(0);
  await expect(page.getByLabel("Метод расчёта")).toHaveValue("");
  await expect(page.getByLabel("Расчёт Асра")).toHaveValue("");
  await expect(page.getByLabel("Правило для высоких широт")).toHaveValue("");
});

test("the unverified Dubai preset is not offered in the public selector", async ({ page }) => {
  await page.goto("./prayer-times/");
  const methodSelect = page.getByLabel("Метод расчёта");
  await expect(methodSelect.locator('option[value="dubai"]')).toHaveCount(0);
});

test("invalid coordinates are rejected before a location is selected", async ({ page }) => {
  await page.goto("./prayer-times/");
  await page.getByLabel("Название места").fill("Invalid place");
  await page.getByLabel("Широта").fill("91");
  await page.getByLabel("Долгота").fill("0");
  await page.getByLabel("Часовой пояс места").fill("UTC");
  await page.getByRole("button", { name: "Использовать это место" }).click();

  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.locator(".prayer-selected-location")).toHaveCount(0);
});

test("public timetable does not expose a shared third-party geocoding account", async ({ page }) => {
  await page.goto("./prayer-times/");
  await expect(page.locator(".prayer-city-search")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Определить моё местоположение" })).toBeVisible();
  await expect(page.getByText("Указать место вручную")).toBeVisible();
});


test("browser geolocation is requested only after the user taps the location button", async ({ page }) => {
  await page.addInitScript(() => {
    const mockPosition = {
      coords: {
        latitude: 21.3891,
        longitude: 39.8579,
        accuracy: 35,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
      },
      timestamp: Date.now(),
    } as GeolocationPosition;

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) => {
          document.documentElement.dataset.geolocationRequested = "true";
          success(mockPosition);
        },
        watchPosition: () => 1,
        clearWatch: () => undefined,
      },
    });
  });

  await page.goto("./prayer-times/");
  await expect(page.locator("html")).not.toHaveAttribute("data-geolocation-requested", "true");
  await page.getByRole("button", { name: "Определить моё местоположение" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-geolocation-requested", "true");
  await expect(page.getByLabel("Широта")).toHaveValue("21.38910");
  await expect(page.getByLabel("Долгота")).toHaveValue("39.85790");
  await expect(page.getByText("Предложен часовой пояс устройства.", { exact: false })).toBeVisible();
});
