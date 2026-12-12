export type LearningLevel = 1 | 2 | 3 | 4;

export function isLearningLevel(value: unknown): value is LearningLevel {
  return value === 1 || value === 2 || value === 3 || value === 4;
}
