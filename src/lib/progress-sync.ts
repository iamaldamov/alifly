export type DailyActivityEntry = {
  date: string;
  lessonIds: number[];
};

export type VersionedReviewCard = {
  id: string;
  updatedAt: number;
  updatedBy: string;
  payload: Record<string, unknown>;
};

export type VersionedPreference<T> = {
  value: T;
  updatedAt: number;
  updatedBy: string;
};

export type ProgressSyncSnapshot = {
  syncSchemaVersion: 1;
  generation: number;
  revision: number;
  completedLessonIds: number[];
  dailyActivity: DailyActivityEntry[];
  reviewCards: VersionedReviewCard[];
  examPassed: boolean;
  dailyGoal: VersionedPreference<1 | 2 | 3>;
  startingLevel: VersionedPreference<1 | 2 | 3 | 4 | null>;
};

export type ProgressMergeResult =
  | { status: "merged"; snapshot: ProgressSyncSnapshot; streak: number; lastStudyDate: string | null }
  | { status: "stale-generation"; snapshot: ProgressSyncSnapshot }
  | { status: "invalid" };

const MAX_LESSONS = 500;
const MAX_ACTIVITY_DAYS = 5_000;
const MAX_REVIEW_CARDS = 2_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isPreference<T extends string | number | null>(
  value: unknown,
  isAllowed: (candidate: unknown) => candidate is T,
): value is VersionedPreference<T> {
  return isRecord(value)
    && isAllowed(value.value)
    && isTimestamp(value.updatedAt)
    && typeof value.updatedBy === "string"
    && value.updatedBy.length > 0
    && value.updatedBy.length <= 128;
}

function isReviewCard(value: unknown): value is VersionedReviewCard {
  return isRecord(value)
    && typeof value.id === "string"
    && value.id.length > 0
    && value.id.length <= 200
    && isTimestamp(value.updatedAt)
    && typeof value.updatedBy === "string"
    && value.updatedBy.length > 0
    && value.updatedBy.length <= 128
    && isRecord(value.payload);
}

/** Strictly validates the versioned sync envelope before any merge is attempted. */
export function isProgressSyncSnapshot(value: unknown): value is ProgressSyncSnapshot {
  if (!isRecord(value)
    || value.syncSchemaVersion !== 1
    || !isNonNegativeInteger(value.generation)
    || !isNonNegativeInteger(value.revision)
    || !Array.isArray(value.completedLessonIds)
    || value.completedLessonIds.length > MAX_LESSONS
    || !value.completedLessonIds.every(isPositiveInteger)
    || !Array.isArray(value.dailyActivity)
    || value.dailyActivity.length > MAX_ACTIVITY_DAYS
    || !Array.isArray(value.reviewCards)
    || value.reviewCards.length > MAX_REVIEW_CARDS
    || !value.reviewCards.every(isReviewCard)
    || typeof value.examPassed !== "boolean"
    || !isPreference(value.dailyGoal, (candidate): candidate is 1 | 2 | 3 => candidate === 1 || candidate === 2 || candidate === 3)
    || !isPreference(value.startingLevel, (candidate): candidate is 1 | 2 | 3 | 4 | null =>
      candidate === null || candidate === 1 || candidate === 2 || candidate === 3 || candidate === 4)) return false;

  return value.dailyActivity.every((entry) =>
    isRecord(entry)
    && isDateKey(entry.date)
    && Array.isArray(entry.lessonIds)
    && entry.lessonIds.length <= MAX_LESSONS
    && entry.lessonIds.every(isPositiveInteger),
  );
}

function compareVersion(
  left: { updatedAt: number; updatedBy: string },
  right: { updatedAt: number; updatedBy: string },
): number {
  if (left.updatedAt !== right.updatedAt) return left.updatedAt - right.updatedAt;
  return left.updatedBy < right.updatedBy ? -1 : left.updatedBy > right.updatedBy ? 1 : 0;
}

function mergePreference<T extends string | number | null>(
  left: VersionedPreference<T>,
  right: VersionedPreference<T>,
): VersionedPreference<T> {
  return compareVersion(left, right) >= 0 ? left : right;
}

function mergeReviewCards(
  left: VersionedReviewCard[],
  right: VersionedReviewCard[],
): VersionedReviewCard[] {
  const byId = new Map<string, VersionedReviewCard>();
  for (const card of [...left, ...right]) {
    const current = byId.get(card.id);
    if (!current || compareVersion(card, current) > 0) byId.set(card.id, card);
  }
  return [...byId.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

function mergeDailyActivity(
  left: DailyActivityEntry[],
  right: DailyActivityEntry[],
): DailyActivityEntry[] {
  const byDate = new Map<string, Set<number>>();
  for (const entry of [...left, ...right]) {
    const lessons = byDate.get(entry.date) ?? new Set<number>();
    for (const id of entry.lessonIds) lessons.add(id);
    byDate.set(entry.date, lessons);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([date, lessons]) => ({ date, lessonIds: [...lessons].sort((a, b) => a - b) }));
}

/** Calculates the active streak from local-calendar date keys, without converting time zones. */
export function calculateProgressStreak(activity: DailyActivityEntry[], today: string): number {
  if (!isDateKey(today)) return 0;
  const activeDates = new Set(activity.filter((entry) => entry.lessonIds.length > 0).map((entry) => entry.date));
  const yesterday = new Date(`${today}T00:00:00.000Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  let cursor = activeDates.has(today) ? today : activeDates.has(yesterdayKey) ? yesterdayKey : null;
  if (!cursor) return 0;

  let streak = 0;
  while (cursor && activeDates.has(cursor)) {
    streak += 1;
    const previousDate: Date = new Date(`${cursor}T00:00:00.000Z`);
    previousDate.setUTCDate(previousDate.getUTCDate() - 1);
    cursor = previousDate.toISOString().slice(0, 10);
  }
  return streak;
}

/**
 * Merges only snapshots from the same reset generation. A generation mismatch
 * is a hard stop: callers must reload cloud state and must not union old data.
 * The returned revision is a proposal; Firestore integration must re-check and
 * assign it inside a transaction before committing.
 */
export function mergeProgressSnapshots(
  localValue: unknown,
  cloudValue: unknown,
  today: string,
): ProgressMergeResult {
  if (!isProgressSyncSnapshot(localValue) || !isProgressSyncSnapshot(cloudValue) || !isDateKey(today)) {
    return { status: "invalid" };
  }

  if (localValue.generation !== cloudValue.generation) {
    // Cloud is authoritative: a local-only higher generation is not proof that
    // a reset committed. Never let a device invent or advance the reset boundary.
    return {
      status: "stale-generation",
      snapshot: cloudValue,
    };
  }

  const dailyActivity = mergeDailyActivity(localValue.dailyActivity, cloudValue.dailyActivity);
  const snapshot: ProgressSyncSnapshot = {
    syncSchemaVersion: 1,
    generation: localValue.generation,
    revision: Math.max(localValue.revision, cloudValue.revision) + 1,
    completedLessonIds: [...new Set([...localValue.completedLessonIds, ...cloudValue.completedLessonIds])]
      .sort((a, b) => a - b),
    dailyActivity,
    reviewCards: mergeReviewCards(localValue.reviewCards, cloudValue.reviewCards),
    examPassed: localValue.examPassed || cloudValue.examPassed,
    dailyGoal: mergePreference(localValue.dailyGoal, cloudValue.dailyGoal),
    startingLevel: mergePreference(localValue.startingLevel, cloudValue.startingLevel),
  };

  // Two individually valid snapshots can exceed limits after union/deduplication.
  // Reject the proposal rather than producing a snapshot that cannot be reloaded.
  if (!isProgressSyncSnapshot(snapshot)) return { status: "invalid" };

  const activeDays = dailyActivity.filter((entry) => entry.lessonIds.length > 0);
  return {
    status: "merged",
    snapshot,
    streak: calculateProgressStreak(dailyActivity, today),
    lastStudyDate: activeDays.length > 0 ? activeDays[activeDays.length - 1].date : null,
  };
}
