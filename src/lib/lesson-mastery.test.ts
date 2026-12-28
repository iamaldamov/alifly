import { describe, expect, it } from "vitest";
import { getRequiredCorrectAnswers, hasPassedLesson } from "./lesson-mastery";

describe("lesson mastery checkpoints", () => {
  it("requires at least 80 percent of answers", () => {
    expect(getRequiredCorrectAnswers(5)).toBe(4);
    expect(getRequiredCorrectAnswers(8)).toBe(7);
    expect(getRequiredCorrectAnswers(10)).toBe(8);
  });

  it("does not pass a lesson below the threshold", () => {
    expect(hasPassedLesson(3, 5)).toBe(false);
    expect(hasPassedLesson(6, 8)).toBe(false);
    expect(hasPassedLesson(7, 10)).toBe(false);
  });

  it("passes a lesson at or above the threshold", () => {
    expect(hasPassedLesson(4, 5)).toBe(true);
    expect(hasPassedLesson(7, 8)).toBe(true);
    expect(hasPassedLesson(8, 10)).toBe(true);
    expect(hasPassedLesson(10, 10)).toBe(true);
  });

  it("does not treat an empty lesson as passed", () => {
    expect(getRequiredCorrectAnswers(0)).toBe(0);
    expect(hasPassedLesson(0, 0)).toBe(false);
    expect(hasPassedLesson(1, -1)).toBe(false);
  });
});
