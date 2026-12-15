import { describe, expect, it } from "vitest";
import {
  calculateProgressStreak,
  isProgressSyncSnapshot,
  mergeProgressSnapshots,
  type ProgressSyncSnapshot,
} from "./progress-sync";

function snapshot(overrides: Partial<ProgressSyncSnapshot> = {}): ProgressSyncSnapshot {
  return {
    syncSchemaVersion: 1,
    generation: 2,
    revision: 4,
    completedLessonIds: [1],
    dailyActivity: [{ date: "2026-12-12", lessonIds: [1] }],
    reviewCards: [],
    examPassed: false,
    dailyGoal: { value: 1, updatedAt: 10, updatedBy: "device-a" },
    startingLevel: { value: 1, updatedAt: 10, updatedBy: "device-a" },
    ...overrides,
  };
}

describe("progress sync merge", () => {
  it("merges independent learning changes within the same generation", () => {
    const local = snapshot({
      completedLessonIds: [1, 3],
      dailyActivity: [{ date: "2026-12-12", lessonIds: [1] }],
    });
    const cloud = snapshot({
      revision: 7,
      completedLessonIds: [1, 2],
      dailyActivity: [
        { date: "2026-12-12", lessonIds: [2] },
        { date: "2026-12-13", lessonIds: [4] },
      ],
      examPassed: true,
    });

    const result = mergeProgressSnapshots(local, cloud, "2026-12-13");

    expect(result.status).toBe("merged");
    if (result.status !== "merged") return;
    expect(result.snapshot.completedLessonIds).toEqual([1, 2, 3]);
    expect(result.snapshot.dailyActivity).toEqual([
      { date: "2026-12-12", lessonIds: [1, 2] },
      { date: "2026-12-13", lessonIds: [4] },
    ]);
    expect(result.snapshot.examPassed).toBe(true);
    expect(result.snapshot.revision).toBe(8);
    expect(result.streak).toBe(2);
    expect(result.lastStudyDate).toBe("2026-12-13");
  });

  it("refuses to merge across reset generations", () => {
    const oldDevice = snapshot({ generation: 1, completedLessonIds: [1, 2, 3] });
    const afterReset = snapshot({ generation: 2, completedLessonIds: [] });

    const result = mergeProgressSnapshots(oldDevice, afterReset, "2026-12-13");

    expect(result).toEqual({ status: "stale-generation", snapshot: afterReset });

    // A higher generation found only in local storage is not authoritative.
    const uncommittedLocalReset = snapshot({ generation: 3, completedLessonIds: [] });
    const olderCloud = snapshot({ generation: 2, completedLessonIds: [1, 2] });
    expect(mergeProgressSnapshots(uncommittedLocalReset, olderCloud, "2026-12-13")).toEqual({
      status: "stale-generation",
      snapshot: olderCloud,
    });
  });

  it("chooses a whole review card by update version, never field-by-field", () => {
    const oldCard = {
      id: "card-1",
      updatedAt: 10,
      updatedBy: "device-a",
      payload: { dueAt: 100, intervalDays: 1, repetitions: 1 },
    };
    const newCard = {
      id: "card-1",
      updatedAt: 20,
      updatedBy: "device-b",
      payload: { dueAt: 300, intervalDays: 7, repetitions: 4 },
    };

    const result = mergeProgressSnapshots(
      snapshot({ reviewCards: [oldCard] }),
      snapshot({ reviewCards: [newCard] }),
      "2026-12-13",
    );

    expect(result.status).toBe("merged");
    if (result.status !== "merged") return;
    expect(result.snapshot.reviewCards).toEqual([newCard]);
  });

  it("uses explicit timestamps and deterministic device tie-breaks for preferences", () => {
    const local = snapshot({
      dailyGoal: { value: 2, updatedAt: 20, updatedBy: "device-a" },
    });
    const cloud = snapshot({
      dailyGoal: { value: 3, updatedAt: 20, updatedBy: "device-b" },
    });

    const result = mergeProgressSnapshots(local, cloud, "2026-12-13");

    expect(result.status).toBe("merged");
    if (result.status !== "merged") return;
    expect(result.snapshot.dailyGoal).toEqual(cloud.dailyGoal);
  });

  it("rejects malformed dates and malformed snapshots", () => {
    const invalid = snapshot({
      dailyActivity: [{ date: "2026-02-30", lessonIds: [1] }],
    });

    expect(isProgressSyncSnapshot(invalid)).toBe(false);
    expect(mergeProgressSnapshots(invalid, snapshot(), "2026-12-13")).toEqual({ status: "invalid" });
  });

  it("rejects a merged result that exceeds the validated collection limits", () => {
    const local = snapshot({ completedLessonIds: Array.from({ length: 250 }, (_, index) => index + 1) });
    const cloud = snapshot({ completedLessonIds: Array.from({ length: 251 }, (_, index) => index + 251) });

    expect(mergeProgressSnapshots(local, cloud, "2026-12-13")).toEqual({ status: "invalid" });
  });

  it("counts a streak from today or yesterday and breaks on a missing day", () => {
    expect(calculateProgressStreak([
      { date: "2026-12-10", lessonIds: [1] },
      { date: "2026-12-11", lessonIds: [2] },
      { date: "2026-12-13", lessonIds: [3] },
    ], "2026-12-13")).toBe(1);

    expect(calculateProgressStreak([
      { date: "2026-12-11", lessonIds: [2] },
      { date: "2026-12-12", lessonIds: [3] },
    ], "2026-12-13")).toBe(2);
  });
});
