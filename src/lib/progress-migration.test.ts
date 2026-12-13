import { describe, expect, it } from "vitest";
import {
  migrateLegacyProgress,
  resolveLegacyMistakes,
  type LegacyProgressSnapshot,
} from "./progress-migration";

function legacy(overrides: Partial<LegacyProgressSnapshot> = {}): LegacyProgressSnapshot {
  return {
    completed_lesson_ids: [3, 1, 3],
    mistakes: [{ id: "legacy-card", dueAt: 123, intervalDays: 1 }],
    streak: 6,
    last_study_date: "2026-12-12",
    exam_passed: false,
    daily_goal: 2,
    daily_activity: { date: "2026-12-12", lessonIds: [3, 1, 3] },
    starting_level: 2,
    ...overrides,
  };
}

describe("legacy progress migration", () => {
  it("maps legacy learning data into generation zero without changing the legacy mistake records", () => {
    const input = legacy();
    const result = migrateLegacyProgress(input, "cloud");

    expect(result.status).toBe("migrated");
    if (result.status !== "migrated") return;
    expect(result.snapshot).toEqual({
      syncSchemaVersion: 1,
      generation: 0,
      revision: 0,
      completedLessonIds: [1, 3],
      dailyActivity: [{ date: "2026-12-12", lessonIds: [1, 3] }],
      reviewCards: [],
      examPassed: false,
      dailyGoal: { value: 2, updatedAt: 0, updatedBy: "legacy-cloud" },
      startingLevel: { value: 2, updatedAt: 0, updatedBy: "legacy-cloud" },
    });
    expect(result.legacyMistakes).toEqual(input.mistakes);
    expect(result.legacySummary).toEqual({ streak: 6, lastStudyDate: "2026-12-12" });
  });

  it("does not fabricate historical activity from the legacy streak", () => {
    const result = migrateLegacyProgress(legacy({
      streak: 12,
      daily_activity: { date: "", lessonIds: [] },
    }), "cloud");

    expect(result.status).toBe("migrated");
    if (result.status !== "migrated") return;
    expect(result.snapshot.dailyActivity).toEqual([]);
    expect(result.legacySummary.streak).toBe(12);
  });

  it("accepts the empty-string legacy last-study-date sentinel", () => {
    const result = migrateLegacyProgress(legacy({ last_study_date: "" }), "cloud");
    expect(result.status).toBe("migrated");
    if (result.status !== "migrated") return;
    expect(result.legacySummary.lastStudyDate).toBe("");
  });

  it("keeps local migration provenance distinct from the cloud baseline", () => {
    const result = migrateLegacyProgress(legacy(), "local");

    expect(result.status).toBe("migrated");
    if (result.status !== "migrated") return;
    expect(result.snapshot.dailyGoal).toEqual({
      value: 2,
      updatedAt: 0,
      updatedBy: "legacy-local",
    });
  });

  it("rejects impossible dates and malformed lesson IDs", () => {
    expect(migrateLegacyProgress(legacy({
      daily_activity: { date: "2026-02-30", lessonIds: [1] },
    }), "cloud")).toEqual({ status: "invalid" });

    expect(migrateLegacyProgress(legacy({
      completed_lesson_ids: [1, 0, -2],
    }), "cloud")).toEqual({ status: "invalid" });
  });

  it("rejects oversized or malformed legacy payloads", () => {
    expect(migrateLegacyProgress(legacy({
      mistakes: Array.from({ length: 1_001 }, (_, index) => ({ id: String(index) })),
    }), "cloud")).toEqual({ status: "invalid" });
  });

  it("preserves equal legacy mistake arrays without conflict", () => {
    const mistakes = [{ id: "a", dueAt: 10 }];
    expect(resolveLegacyMistakes(mistakes, [{ id: "a", dueAt: 10 }])).toEqual({
      status: "same",
      mistakes,
    });
  });

  it("surfaces differing legacy mistake arrays instead of silently choosing a winner", () => {
    const cloud = [{ id: "a", dueAt: 10 }];
    const local = [{ id: "a", dueAt: 20 }];
    expect(resolveLegacyMistakes(cloud, local)).toEqual({
      status: "conflict",
      cloudMistakes: cloud,
      localMistakes: local,
    });
  });
});
