# ALIFLY progress sync — legacy migration plan

## Status

Planning document only. No application code, Firestore document, security rule, user record, or production deployment is changed by this plan.

## Verified legacy shape

The current `users/{uid}/progress/current` document is written as a snapshot containing:

- `completed_lesson_ids`: array of lesson IDs.
- `mistakes`: array of legacy review cards.
- `streak` and `last_study_date`: cached summary values.
- `exam_passed`: boolean.
- `daily_goal`: 1, 2, or 3.
- `daily_activity`: one object with a single `date` and that day's `lessonIds`.
- `starting_level`: nullable learning level.

The browser also stores an account-scoped progress cache with the same legacy fields. Local daily activity is stored by account key, but it still contains only one date per snapshot.

The legacy `Mistake` record has no reliable `updatedAt` or revision field. Its `dueAt` and `intervalDays` describe scheduling, not the time of the latest edit.

The newer `MemoryState` has its own schema and local storage. Its `MemoryItem` records have `updatedAt`, but the memory engine documentation explicitly keeps this store separate from the existing Firestore progress document pending a reviewed migration.

## Migration mapping

| Legacy field | New sync representation | Migration rule |
| --- | --- | --- |
| `completed_lesson_ids` | `completedLessonIds` | Validate and normalize lesson IDs; seed generation 0. |
| `daily_activity` | `dailyActivity[]` | Convert the one available date into a one-element array only when the date is valid. Do not invent missing historical dates. |
| `exam_passed` | `examPassed` | Preserve as-is within generation 0. |
| `daily_goal` | versioned `dailyGoal` | Preserve the cloud value as the legacy baseline. There is no trustworthy historical mutation timestamp. |
| `starting_level` | versioned `startingLevel` | Preserve the cloud value as the legacy baseline. There is no trustworthy historical mutation timestamp. |
| `streak` and `last_study_date` | derived summary | Keep the legacy summary during transition. A one-day activity record cannot reconstruct the old streak history. Recompute only after sufficient dated activity exists. |
| `mistakes` | legacy review-card sidecar | Preserve without auto-merging until stable per-card mutation metadata is introduced. |
| separate `MemoryState` | separate memory schema | Do not silently fold it into legacy mistakes or the new progress envelope. Plan a separate migration and conflict policy. |

## Safe rollout rules

1. A legacy cloud document with no sync metadata is interpreted as generation 0 and revision 0. This is a read interpretation, not an immediate write.
2. A local cache is never allowed to overwrite a cloud snapshot merely because it is newer on that device.
3. If both cloud and local legacy snapshots contain different `mistakes` arrays, do not choose by array order, `dueAt`, or `intervalDays`. Preserve both candidates for a future explicit conflict resolution path; do not silently discard either.
4. Legacy preferences have no reliable edit timestamp. The cloud value remains the baseline on first migration. After migration, all preference changes must write explicit `updatedAt` and `updatedBy` metadata.
5. The current one-date activity record is migrated as one date. Do not fabricate prior days from `streak`.
6. Generation 0 must be upgraded only through a Firestore transaction that reads the latest document and checks the generation. The first explicit reset creates generation 1.
7. Do not enable automatic multi-device merge until the transaction protocol, reset operation, conflict handling, and UID isolation tests are complete.

## Required tests before implementation

- Legacy document without metadata is read as generation 0/revision 0.
- Empty legacy document receives safe defaults without inventing achievements.
- Invalid or impossible activity dates are rejected.
- The one available activity date migrates to one array entry; no historical dates are fabricated.
- A legacy mistake array is preserved byte-for-byte/structurally through migration.
- Different local and cloud legacy mistake arrays cause an explicit conflict result, not a silent winner.
- Cloud preferences remain the baseline when legacy timestamps are absent.
- Existing legacy progress remains readable while the new schema is introduced.
- A stale generation-0 device cannot restore progress after cloud generation advances to 1.
- `MemoryState` storage is unchanged and remains isolated by user until its own migration is designed.

## Implementation boundary

The next coding stage should implement pure legacy parsing and conversion helpers with unit tests only. Firestore transaction integration should be a separate later PR after the adapter's behavior is reviewed. Do not modify `App.tsx` save/load effects or Firestore rules in the adapter PR.
