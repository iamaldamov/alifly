import { describe, expect, it } from "vitest";
import {
  migrateLegacyPair,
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

  it("rejects activity lesson IDs when the legacy activity date is empty", () => {
    expect(migrateLegacyProgress(legacy({
      daily_activity: { date: "", lessonIds: [1] },
    }), "cloud")).toEqual({ status: "invalid" });
  });

  it("uses the cloud snapshot as baseline and retains differing local progress for review", () => {
    const cloud = legacy({
      daily_goal: 1,
      completed_lesson_ids: [1],
      mistakes: [{ id: "card-a", dueAt: 100 }],
    });
    const local = legacy({
      daily_goal: 3,
      completed_lesson_ids: [1, 2],
      mistakes: [{ id: "card-a", dueAt: 200 }],
    });

    const result = migrateLegacyPair(cloud, local);

    expect(result.status).toBe("migrated");
    if (result.status !== "migrated") return;
    expect(result.cloud.snapshot.dailyGoal.value).toBe(1);
    expect(result.cloud.snapshot.completedLessonIds).toEqual([1]);
    expect(result.local?.status).toBe("migrated");
    expect(result.localHasUnmergedProgress).toBe(true);
    expect(result.mistakeResolution?.status).toBe("conflict");
  });

  it("reports no unmerged local changes when the cloud and local legacy snapshots match", () => {
    const shared = legacy();
    const result = migrateLegacyPair(shared, shared);

    expect(result.status).toBe("migrated");
    if (result.status !== "migrated") return;
    expect(result.localHasUnmergedProgress).toBe(false);
    expect(result.mistakeResolution?.status).toBe("same");
  });

  it("keeps a valid cloud baseline when the local legacy cache is malformed", () => {
    const result = migrateLegacyPair(legacy(), { completed_lesson_ids: "not-an-array" });

    expect(result.status).toBe("migrated");
    if (result.status !== "migrated") return;
    expect(result.cloud.snapshot.generation).toBe(0);
    expect(result.local).toEqual({ status: "invalid" });
    expect(result.unparsedLocalValue).toEqual({ completed_lesson_ids: "not-an-array" });
    expect(result.localHasUnmergedProgress).toBe(true);
  });

  it("rejects migration when the cloud legacy snapshot is invalid", () => {
    expect(migrateLegacyPair({ invalid: true }, legacy())).toEqual({ status: "invalid-cloud" });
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

  it("treats legacy mistake objects with different key order as identical", () => {
    expect(resolveLegacyMistakes(
      [{ id: "a", dueAt: 10, intervalDays: 2 }],
      [{ intervalDays: 2, dueAt: 10, id: "a" }],
    )).toEqual({
      status: "same",
      mistakes: [{ id: "a", dueAt: 10, intervalDays: 2 }],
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
