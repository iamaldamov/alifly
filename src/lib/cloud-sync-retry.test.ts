import { describe, expect, it } from "vitest";
import { getCloudRetryTarget } from "./cloud-sync-retry";

describe("cloud sync retry routing", () => {
  it("retries the initial cloud read when it failed before progress was ready", () => {
    expect(getCloudRetryTarget({
      userId: "user-a",
      cloudReady: false,
      status: "error",
      isOnline: true,
    })).toBe("load");
  });

  it("retries the pending write after a successful initial read", () => {
    expect(getCloudRetryTarget({
      userId: "user-a",
      cloudReady: true,
      status: "error",
      isOnline: true,
    })).toBe("save");
  });

  it("does not retry while the browser is still offline", () => {
    expect(getCloudRetryTarget({
      userId: "user-a",
      cloudReady: true,
      status: "error",
      isOnline: false,
    })).toBeNull();
  });

  it("does not retry when there is no signed-in user", () => {
    expect(getCloudRetryTarget({
      userId: null,
      cloudReady: false,
      status: "error",
      isOnline: true,
    })).toBeNull();
  });

  it("does not retry successful or active sync states", () => {
    for (const status of ["idle", "loading", "pending", "saving", "saved"]) {
      expect(getCloudRetryTarget({
        userId: "user-a",
        cloudReady: true,
        status,
        isOnline: true,
      })).toBeNull();
    }
  });

  it("does not retry for an empty user identifier", () => {
    expect(getCloudRetryTarget({
      userId: "",
      cloudReady: true,
      status: "error",
      isOnline: true,
    })).toBeNull();
  });
});
