export type LocalProgressSnapshot = {
  completed_lesson_ids: number[];
  mistakes: unknown[];
  streak: number;
  last_study_date: string | null;
  exam_passed: boolean;
  daily_goal: 1 | 2 | 3;
  daily_activity: { date: string; lessonIds: number[] };
  starting_level: number | null;
};

const STORAGE_PREFIX = "alifly-progress-cache:v1";
const MAX_STORAGE_CHARS = 500_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLessonId(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

export function progressCacheKey(userId: string | null): string {
  const normalized = userId?.trim();
  const scope = !normalized ? "guest" : normalized === "guest" ? "%75ser%3Aguest" : encodeURIComponent(normalized);
  return `${STORAGE_PREFIX}:${scope}`;
}

export function parseProgressSnapshot(raw: string | null): LocalProgressSnapshot | null {
  if (!raw || raw.length > MAX_STORAGE_CHARS) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (!Array.isArray(parsed.completed_lesson_ids) || !Array.isArray(parsed.mistakes)) return null;
    if (typeof parsed.streak !== "number" || !Number.isFinite(parsed.streak) || parsed.streak < 0) return null;
    if (parsed.last_study_date !== null && typeof parsed.last_study_date !== "string") return null;
    if (typeof parsed.exam_passed !== "boolean") return null;
    if (parsed.daily_goal !== 1 && parsed.daily_goal !== 2 && parsed.daily_goal !== 3) return null;
    if (!isRecord(parsed.daily_activity)
      || typeof parsed.daily_activity.date !== "string"
      || !Array.isArray(parsed.daily_activity.lessonIds)) return null;
    if (parsed.starting_level !== null
      && (typeof parsed.starting_level !== "number" || !Number.isInteger(parsed.starting_level) || parsed.starting_level < 1 || parsed.starting_level > 4)) return null;

    return {
      completed_lesson_ids: parsed.completed_lesson_ids.filter(isLessonId),
      mistakes: parsed.mistakes,
      streak: parsed.streak,
      last_study_date: parsed.last_study_date,
      exam_passed: parsed.exam_passed,
      daily_goal: parsed.daily_goal,
      daily_activity: {
        date: parsed.daily_activity.date,
        lessonIds: parsed.daily_activity.lessonIds.filter(isLessonId),
      },
      starting_level: parsed.starting_level,
    };
  } catch {
    return null;
  }
}

/** Cache is device-local and account-scoped; cloud data remains authoritative when available. */
export function readProgressCache(userId: string | null): LocalProgressSnapshot | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return parseProgressSnapshot(localStorage.getItem(progressCacheKey(userId)));
  } catch {
    return null;
  }
}

export function writeProgressCache(userId: string, snapshot: LocalProgressSnapshot): boolean {
  if (!userId.trim()) return false;
  try {
    if (typeof localStorage === "undefined") return false;
    const serialized = JSON.stringify(snapshot);
    if (serialized.length > MAX_STORAGE_CHARS) return false;
    localStorage.setItem(progressCacheKey(userId), serialized);
    return true;
  } catch {
    return false;
  }
}
