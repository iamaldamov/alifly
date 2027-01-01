import { describe, expect, it } from "vitest";
import { platformModules } from "./modules";

describe("platform module registry", () => {
  it("exposes the learning and personal finance modules that have usable routes", () => {
    expect(platformModules.map(({ id }) => id)).toEqual(["arabic", "names", "finance"]);
    expect(platformModules.every(({ status }) => status === "available")).toBe(true);
  });

  it("keeps every available module connected to a local portal route", () => {
    expect(platformModules.map(({ route }) => route)).toEqual(["/arabic/", "/names/", "/finance/"]);
    expect(new Set(platformModules.map(({ id }) => id)).size).toBe(platformModules.length);
  });
});
