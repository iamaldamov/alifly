import { describe, expect, it } from "vitest";
import { canSaveCloudProgress } from "./cloud-progress-owner";

const readyFor = (userId: string, progressOwnerId = userId) => ({
  userId,
  progressOwnerId,
  cloudReady: true,
  cloudLoadSucceeded: true,
  authLoading: false,
});

describe("cloud progress write ownership", () => {
  it("allows writes only when the loaded progress belongs to the active user", () => {
    expect(canSaveCloudProgress(readyFor("user-a"))).toBe(true);
  });

  it("blocks writes while the previous account is still the progress owner", () => {
    expect(canSaveCloudProgress(readyFor("user-b", "user-a"))).toBe(false);
  });

  it("blocks writes until cloud progress has finished loading", () => {
    expect(canSaveCloudProgress({
      ...readyFor("user-a"),
      cloudReady: false,
    })).toBe(false);
  });

  it("blocks writes when the local cache is available but the cloud read has not succeeded", () => {
    expect(canSaveCloudProgress({
      ...readyFor("user-a"),
      cloudLoadSucceeded: false,
    })).toBe(false);
  });

  it("blocks writes while authentication is still being restored", () => {
    expect(canSaveCloudProgress({
      ...readyFor("user-a"),
      authLoading: true,
    })).toBe(false);
  });

  it("blocks writes without an authenticated user", () => {
    expect(canSaveCloudProgress({
      ...readyFor("guest"),
      userId: null,
    })).toBe(false);
  });

  it("blocks writes when the progress owner is the guest but a user is signed in", () => {
    expect(canSaveCloudProgress(readyFor("user-a", "guest"))).toBe(false);
  });
});
