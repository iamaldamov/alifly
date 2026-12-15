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

function isBoundedString(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.length <= maxLength;
}

function isQuestion(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)
    || !isBoundedString(value.prompt, 1_000)
    || !Array.isArray(value.options)
    || value.options.length > 50
    || !value.options.every((option) => isBoundedString(option, 300))
    || !isBoundedString(value.correct, 500)
    || !isBoundedString(value.explanation, 2_000)) return false;

  if (value.mode !== undefined && value.mode !== "choice" && value.mode !== "recall") return false;
  if (value.stimulus !== undefined && !isBoundedString(value.stimulus, 2_000)) return false;
  if (value.stimulusLang !== undefined && value.stimulusLang !== "ar" && value.stimulusLang !== "ru") return false;
  if (value.stimulusDir !== undefined && value.stimulusDir !== "rtl" && value.stimulusDir !== "ltr") return false;
  if (value.acceptedAnswers !== undefined
    && (!Array.isArray(value.acceptedAnswers)
      || value.acceptedAnswers.length > 50
      || !value.acceptedAnswers.every((answer) => isBoundedString(answer, 500)))) return false;
  if (value.optionsLang !== undefined && value.optionsLang !== "ar" && value.optionsLang !== "ru") return false;
  if (value.optionsDir !== undefined && value.optionsDir !== "rtl" && value.optionsDir !== "ltr") return false;
  if (value.optionsStyle !== undefined
    && value.optionsStyle !== "letter" && value.optionsStyle !== "phrase" && value.optionsStyle !== "text") return false;
  return true;
}

function sanitizeMistake(value: unknown): Record<string, unknown> | null {
  if (!isRecord(value)
    || !isBoundedString(value.id, 200)
    || !isLessonId(value.lessonId)
    || !isBoundedString(value.lessonTitle, 200)
    || !isQuestion(value.question)) return null;

  const intervalDays = typeof value.intervalDays === "number"
    && Number.isFinite(value.intervalDays) && value.intervalDays >= 0 && value.intervalDays <= 365
    ? value.intervalDays : 0;
  return {
    id: value.id,
    lessonId: value.lessonId,
    lessonTitle: value.lessonTitle,
    question: value.question,
    dueAt: typeof value.dueAt === "number" && Number.isFinite(value.dueAt) && value.dueAt >= 0
      ? value.dueAt : 0,
    intervalDays,
    repetitions: typeof value.repetitions === "number" && Number.isInteger(value.repetitions) && value.repetitions >= 0
      ? value.repetitions : 0,
    easeFactor: typeof value.easeFactor === "number" && Number.isFinite(value.easeFactor) && value.easeFactor > 0 && value.easeFactor <= 10
      ? value.easeFactor : 2.5,
    errorCount: typeof value.errorCount === "number" && Number.isInteger(value.errorCount) && value.errorCount >= 0
      ? value.errorCount : (intervalDays === 0 ? 1 : 0),
    lastCorrect: typeof value.lastCorrect === "boolean" ? value.lastCorrect : intervalDays > 0,
  };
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
    if (parsed.completed_lesson_ids.length > 500 || parsed.mistakes.length > 1_000) return null;
    if (typeof parsed.streak !== "number" || !Number.isFinite(parsed.streak) || parsed.streak < 0 || parsed.streak > 100_000) return null;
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
      mistakes: parsed.mistakes.map(sanitizeMistake).filter((item): item is Record<string, unknown> => item !== null),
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
