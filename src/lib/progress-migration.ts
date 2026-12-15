import type { DailyActivityEntry, ProgressSyncSnapshot } from "./progress-sync";

export type LegacyProgressSnapshot = {
  completed_lesson_ids: number[];
  mistakes: unknown[];
  streak: number;
  last_study_date: string | null;
  exam_passed: boolean;
  daily_goal: 1 | 2 | 3;
  daily_activity: { date: string; lessonIds: number[] };
  starting_level: 1 | 2 | 3 | 4 | null;
};

export type LegacyMistakeResolution =
  | { status: "same"; mistakes: unknown[] }
  | { status: "conflict"; cloudMistakes: unknown[]; localMistakes: unknown[] };

export type LegacyMigrationResult =
  | {
      status: "migrated";
      snapshot: ProgressSyncSnapshot;
      legacyMistakes: unknown[];
      legacySummary: { streak: number; lastStudyDate: string | null };
    }
  | { status: "invalid" };

const MAX_LESSONS = 500;
const MAX_MISTAKES = 1_000;
const MAX_ACTIVITY_LESSONS = 500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isValidDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isLegacySnapshot(value: unknown): value is LegacyProgressSnapshot {
  if (!isRecord(value)
    || !Array.isArray(value.completed_lesson_ids)
    || value.completed_lesson_ids.length > MAX_LESSONS
    || !value.completed_lesson_ids.every(isPositiveInteger)
    || !Array.isArray(value.mistakes)
    || value.mistakes.length > MAX_MISTAKES
    || typeof value.streak !== "number"
    || !Number.isSafeInteger(value.streak)
    || value.streak < 0
    || value.streak > 100_000
    || (value.last_study_date !== null && value.last_study_date !== "" && !isValidDateKey(value.last_study_date))
    || typeof value.exam_passed !== "boolean"
    || (value.daily_goal !== 1 && value.daily_goal !== 2 && value.daily_goal !== 3)
    || !isRecord(value.daily_activity)
    || (value.daily_activity.date !== "" && !isValidDateKey(value.daily_activity.date))
    || !Array.isArray(value.daily_activity.lessonIds)
    || value.daily_activity.lessonIds.length > MAX_ACTIVITY_LESSONS
    || !value.daily_activity.lessonIds.every(isPositiveInteger)
    || (value.daily_activity.date === "" && value.daily_activity.lessonIds.length > 0)
    || (value.starting_level !== null
      && (typeof value.starting_level !== "number"
        || !Number.isSafeInteger(value.starting_level)
        || value.starting_level < 1
        || value.starting_level > 4))) return false;

  return true;
}

/**
 * Converts one legacy snapshot into generation 0 without inventing history.
 * Legacy mistakes and cached streak summary are returned separately because
 * their old schema lacks reliable per-card mutation versions and full activity.
 */
export function migrateLegacyProgress(value: unknown, source: "cloud" | "local"): LegacyMigrationResult {
  if (!isLegacySnapshot(value)) return { status: "invalid" };

  const activity: DailyActivityEntry[] = value.daily_activity.date
    ? [{ date: value.daily_activity.date, lessonIds: [...new Set(value.daily_activity.lessonIds)].sort((a, b) => a - b) }]
    : [];

  const updatedBy = source === "cloud" ? "legacy-cloud" : "legacy-local";
  const snapshot: ProgressSyncSnapshot = {
    syncSchemaVersion: 1,
    generation: 0,
    revision: 0,
    completedLessonIds: [...new Set(value.completed_lesson_ids)].sort((a, b) => a - b),
    dailyActivity: activity,
    reviewCards: [],
    examPassed: value.exam_passed,
    dailyGoal: { value: value.daily_goal, updatedAt: 0, updatedBy },
    startingLevel: { value: value.starting_level, updatedAt: 0, updatedBy },
  };

  return {
    status: "migrated",
    snapshot,
    legacyMistakes: value.mistakes,
    legacySummary: {
      streak: value.streak,
      lastStudyDate: value.last_study_date,
    },
  };
}

function stableSerialize(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "undefined";
}

/**
 * Old review cards have no trustworthy updatedAt. If local and cloud arrays
 * differ, surface the conflict instead of guessing which copy is newer.
 */
export function resolveLegacyMistakes(
  cloudMistakes: unknown[],
  localMistakes: unknown[],
): LegacyMistakeResolution {
  if (stableSerialize(cloudMistakes) === stableSerialize(localMistakes)) {
    return { status: "same", mistakes: cloudMistakes };
  }
  return { status: "conflict", cloudMistakes, localMistakes };
}


export type LegacyPairMigrationResult =
  | {
      status: "migrated";
      cloud: Extract<LegacyMigrationResult, { status: "migrated" }>;
      local: LegacyMigrationResult | null;
      /** Original malformed cache, retained for recovery instead of being discarded. */
      unparsedLocalValue: unknown | null;
      mistakeResolution: LegacyMistakeResolution | null;
      localHasUnmergedProgress: boolean;
    }
  | { status: "invalid-cloud" };

/**
 * Cloud is the authoritative generation-0 baseline. A local legacy snapshot
 * is retained as a candidate for review, never silently merged into cloud.
 */
export function migrateLegacyPair(
  cloudValue: unknown,
  localValue: unknown | null,
): LegacyPairMigrationResult {
  const cloud = migrateLegacyProgress(cloudValue, "cloud");
  if (cloud.status !== "migrated") return { status: "invalid-cloud" };
  if (localValue === null) {
    return {
      status: "migrated",
      cloud,
      local: null,
      unparsedLocalValue: null,
      mistakeResolution: null,
      localHasUnmergedProgress: false,
    };
  }

  const local = migrateLegacyProgress(localValue, "local");
  if (local.status !== "migrated") {
    return {
      status: "migrated",
      cloud,
      local,
      unparsedLocalValue: localValue,
      mistakeResolution: null,
      localHasUnmergedProgress: true,
    };
  }

  const mistakeResolution = resolveLegacyMistakes(cloud.legacyMistakes, local.legacyMistakes);
  const localHasUnmergedProgress =
    JSON.stringify(cloud.snapshot.completedLessonIds) !== JSON.stringify(local.snapshot.completedLessonIds)
    || JSON.stringify(cloud.snapshot.dailyActivity) !== JSON.stringify(local.snapshot.dailyActivity)
    || cloud.snapshot.examPassed !== local.snapshot.examPassed
    || cloud.snapshot.dailyGoal.value !== local.snapshot.dailyGoal.value
    || cloud.snapshot.startingLevel.value !== local.snapshot.startingLevel.value
    || cloud.legacySummary.streak !== local.legacySummary.streak
    || cloud.legacySummary.lastStudyDate !== local.legacySummary.lastStudyDate
    || mistakeResolution.status === "conflict";

  return {
    status: "migrated",
    cloud,
    local,
    unparsedLocalValue: null,
    mistakeResolution,
    localHasUnmergedProgress,
  };
}
