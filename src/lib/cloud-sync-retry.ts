export type CloudRetryTarget = "load" | "save" | null;

type CloudRetryState = {
  userId: string | null | undefined;
  cloudLoadSucceeded: boolean;
  status: string;
  isOnline: boolean;
};

/**
 * Retry only the operation that failed. A failed initial read must be retried
 * as a read; a failed write after a successful read must retry the in-memory
 * snapshot rather than reloading and potentially discarding recent work.
 */
export function getCloudRetryTarget({
  userId,
  cloudLoadSucceeded,
  status,
  isOnline,
}: CloudRetryState): CloudRetryTarget {
  if (!userId || !isOnline || status !== "error") return null;
  return cloudLoadSucceeded ? "save" : "load";
}
