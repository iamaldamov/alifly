import { describe, expect, it } from "vitest";
import { platformModules } from "./modules";

describe("platform module registry", () => {
  it("exposes only the four currently available modules", () => {
    expect(platformModules.map(({ id }) => id)).toEqual(["arabic", "names", "finance", "prayer-times", "qada"]);
    expect(platformModules.every(({ status }) => status === "available")).toBe(true);
  });

  it("keeps every available module connected to a local portal route", () => {
    expect(platformModules.map(({ route }) => route)).toEqual([
      "/arabic/",
      "/names/",
      "/finance/",
      "/prayer-times/",
      "/qada-prayers/",
    ]);
    expect(new Set(platformModules.map(({ id }) => id)).size).toBe(platformModules.length);
  });
});
