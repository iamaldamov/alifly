import { describe, expect, it } from "vitest";
import { normalizeCompletedLessonIds, normalizeDailyLessonIds } from "./lesson-progress";

describe("lesson progress normalization", () => {
  it("preserves all current lesson IDs including the new reading and sentence lessons", () => {
    expect(normalizeCompletedLessonIds([6, 7, 8, 9, 10, 11, 12, 13])).toEqual([6, 7, 8, 9, 10, 11, 12, 13]);
    expect(normalizeCompletedLessonIds([20, 28, 30, 35, 37, 38, 39])).toEqual([20, 28, 30, 35, 37, 38, 39]);
    expect(normalizeDailyLessonIds([9, 11, 13, 38, 39])).toEqual([9, 11, 13, 38, 39]);
  });

  it("keeps the legacy alphabet progress migration", () => {
    expect(normalizeCompletedLessonIds([1, 2, 3, 4, 5])).toEqual([20, 21, 22, 23, 24, 25, 26, 27, 28]);
  });

  it("keeps migrated vocabulary and alphabet IDs alongside new lessons", () => {
    expect(normalizeCompletedLessonIds([20, 35, 9, 13, 38, 39, 35])).toEqual([20, 35, 9, 13, 38, 39]);
  });

  it("rejects malformed, fractional, zero, and unsupported IDs", () => {
    expect(normalizeCompletedLessonIds(null)).toEqual([]);
    expect(normalizeDailyLessonIds(["9", 10.5, 0, -1])).toEqual([]);
  });
});
