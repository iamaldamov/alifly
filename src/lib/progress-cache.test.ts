import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseProgressSnapshot, progressCacheKey, readProgressCache, writeProgressCache, type LocalProgressSnapshot } from "./progress-cache";

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, String(value)); }
}

const snapshot: LocalProgressSnapshot = {
  completed_lesson_ids: [1, 2, 2],
  mistakes: [{ id: "mistake-1" }],
  streak: 4,
  last_study_date: "2026-12-13",
  exam_passed: false,
  daily_goal: 2,
  daily_activity: { date: "2026-12-13", lessonIds: [1, 2] },
  starting_level: 1,
};

describe("account-scoped offline progress cache", () => {
  beforeEach(() => vi.stubGlobal("localStorage", new MemoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("uses separate keys for guest and each account, including a UID named guest", () => {
    expect(progressCacheKey(null)).not.toBe(progressCacheKey("user-a"));
    expect(progressCacheKey(null)).not.toBe(progressCacheKey("guest"));
    expect(progressCacheKey("user-a")).not.toBe(progressCacheKey("user-b"));
    expect(progressCacheKey(" user-a ")).toBe(progressCacheKey("user-a"));
  });

  it("round-trips an account snapshot without exposing it to other accounts", () => {
    expect(writeProgressCache("user-a", snapshot)).toBe(true);
    expect(readProgressCache("user-a")).toEqual(snapshot);
    expect(readProgressCache("user-b")).toBeNull();
    expect(readProgressCache(null)).toBeNull();
  });

  it("filters invalid lesson identifiers from a structurally valid cache", () => {
    const malformedIds = {
      ...snapshot,
      completed_lesson_ids: [1, -1, "3", 2.5],
      daily_activity: { date: "2026-12-13", lessonIds: [2, 0, "4"] },
    };
    const parsed = parseProgressSnapshot(JSON.stringify(malformedIds));
    expect(parsed?.completed_lesson_ids).toEqual([1]);
    expect(parsed?.daily_activity.lessonIds).toEqual([2]);
  });

  it("rejects malformed, incomplete, and oversized cache records", () => {
    expect(parseProgressSnapshot("{bad")).toBeNull();
    expect(parseProgressSnapshot(JSON.stringify({ completed_lesson_ids: [], mistakes: [] }))).toBeNull();
    expect(parseProgressSnapshot("x".repeat(500_001))).toBeNull();
  });

  it("does not write for an empty account identifier", () => {
    expect(writeProgressCache("  ", snapshot)).toBe(false);
  });

  it("returns null if browser storage is unavailable", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(readProgressCache("user-a")).toBeNull();
    expect(writeProgressCache("user-a", snapshot)).toBe(false);
  });
});
