export const LESSON_PASS_PERCENT = 80;

export function getRequiredCorrectAnswers(totalQuestions: number): number {
  if (!Number.isFinite(totalQuestions) || totalQuestions <= 0) return 0;
  return Math.ceil(totalQuestions * LESSON_PASS_PERCENT / 100);
}

export function hasPassedLesson(correctAnswers: number, totalQuestions: number): boolean {
  if (!Number.isFinite(correctAnswers) || totalQuestions <= 0 || !Number.isFinite(totalQuestions)) {
    return false;
  }
  return correctAnswers >= getRequiredCorrectAnswers(totalQuestions);
}
