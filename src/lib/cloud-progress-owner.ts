type CloudProgressSaveState = {
  userId: string | null | undefined;
  progressOwnerId: string;
  cloudReady: boolean;
  cloudLoadSucceeded: boolean;
  authLoading: boolean;
};

/**
 * Cloud writes are allowed only after auth is restored, the user's cloud
 * document has finished loading, and in-memory progress belongs to that UID.
 * The owner check prevents stale state from a previous account being written
 * into a newly signed-in account during a slow account switch.
 */
export function canSaveCloudProgress({
  userId,
  progressOwnerId,
  cloudReady,
  cloudLoadSucceeded,
  authLoading,
}: CloudProgressSaveState): boolean {
  return !authLoading
    && typeof userId === "string"
    && userId.length > 0
    && cloudReady
    && cloudLoadSucceeded
    && progressOwnerId === userId;
}
