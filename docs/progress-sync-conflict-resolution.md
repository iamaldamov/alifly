# Safe multi-device progress synchronization

## Status

Design proposal only. This document does not change the application, Firestore data, security rules, or production behavior.

## Why the current implementation is not enough

The current client loads one complete progress snapshot from `users/{uid}/progress/current` and later writes a complete snapshot with `setDoc(..., { merge: true })`. Firestore's merge option preserves unrelated document fields, but each progress field in the submitted snapshot is still replaced as a whole.

That creates a lost-update risk when two devices edit progress while offline or when one device resumes with an old in-memory snapshot. The current local cache is account-scoped and useful for recovery, but it is not a conflict-resolution protocol.

A plain union of completed lesson IDs is also unsafe: it can bring back lessons that the learner intentionally reset. Boolean OR for exam completion has the same problem.

## Required invariants

1. **Account isolation:** a device may read or write only the signed-in UID's progress.
2. **Reset wins over stale devices:** after an intentional reset, a device holding pre-reset data must never restore that data.
3. **No silent lost updates:** concurrent changes must be merged by documented rules or surfaced as a conflict; a stale full snapshot must never silently overwrite newer data.
4. **Cloud remains the shared authority:** local cache is a recovery copy, not a competing source of truth.
5. **Offline work is retained:** a failed network write must remain recoverable until safely acknowledged.
6. **Preferences are not learning achievements:** daily goal and starting level must not be merged using lesson-completion rules.
7. **Migration is backward-compatible:** existing progress documents must remain readable during rollout.

## Proposed data model

Add synchronization metadata to the existing progress document:

- `sync_schema_version`: integer schema version.
- `generation`: monotonically increasing reset generation. An explicit reset increments this value.
- `revision`: monotonically increasing document revision within a generation.
- `updated_at`: server timestamp for diagnostics and preference ordering.

Each local pending snapshot records the generation and revision it was based on. A write must run in a Firestore transaction and read the current document before changing it.

### Reset protection

A reset is a dedicated transaction, not an ordinary snapshot save:

1. Read the current document.
2. Increment `generation` and `revision`.
3. Write the intentionally empty learning-progress state and the new generation.
4. Preserve or explicitly reset preferences according to the product's reset choice.

A client whose cached generation is lower than the cloud generation is stale. It must discard the old learning snapshot and reload; it must not submit a union or retry its old snapshot.

If two reset operations race, the transaction retry ensures the generation increments from the latest committed value.

## Merge rules within the same generation

These rules apply only after the generation check succeeds.

| Data | Rule | Reason |
| --- | --- | --- |
| Completed lesson IDs | Set union, after validating IDs | Completion is additive within one reset generation. |
| Daily activity | Merge by calendar date, with unique lesson IDs per date | A single current-day record cannot safely represent work from multiple offline days. |
| Mistake/review cards | Merge by stable card ID and explicit per-card `updated_at` / revision; newest card state wins | Review scheduling fields are mutable and must not be combined field-by-field. |
| Streak | Recompute from merged dated activity using one timezone policy | Adding streak counters from devices is mathematically incorrect. |
| Exam passed | Logical OR within the same generation only | Passing is monotonic until an explicit reset. |
| Daily goal / starting level | Last-write-wins using explicit client mutation timestamps, with deterministic tie-break | These are preferences, not achievements. |

### Important schema gaps

The existing progress shape has only one `daily_activity` date and the mistake card shape has no reliable per-card mutation timestamp. Those fields must be versioned before automatic cross-device merging can be enabled.

Do not infer the newest mistake state from `dueAt`, `intervalDays`, or array order. They do not provide a reliable causal ordering.

## Write protocol

1. Keep the current UID ownership guard.
2. Track the generation and revision returned by the last successful cloud read/write.
3. On save, start a Firestore transaction and read the latest document.
4. If the local generation is older, reject the pending snapshot and reload cloud state.
5. If the generation matches, merge using the rules above and write revision + 1.
6. If the transaction retries because another device committed first, re-run the generation check and merge against the newly read document.
7. Update the local cache only with the resulting committed snapshot and its metadata.
8. On network failure, retain a pending local snapshot with its base generation/revision; do not mark it as cloud-synced.

A revision mismatch by itself is not a reset. It means the latest cloud snapshot must be read and merged. A generation mismatch is a hard boundary that blocks old progress from returning.

## Rollout plan

1. Add pure, unit-tested validation and merge functions; no Firebase writes yet.
2. Add versioned metadata and backward-compatible reads.
3. Add transaction-based saves with generation checks.
4. Add an explicit reset operation that increments generation.
5. Expand offline and two-device tests, including stale-device-after-reset cases.
6. Enable the protocol only after migration, tests, and Firestore rules review are complete.

## Minimum test matrix

- Two devices complete different lessons while offline; both completions survive after sync.
- Two devices review the same card; the newer card revision wins as one whole card.
- A device changes daily goal while another completes a lesson; both independent changes survive.
- A device studies on two different dates offline; both dates remain in daily activity.
- A stale device reconnects after a reset; pre-reset completed lessons, mistakes, and exam status do not return.
- Two resets race; generation still increases monotonically.
- A user signs out and another user signs in; no cache or pending write crosses UIDs.
- A transaction fails offline; the pending snapshot remains local and is not reported as synced.
- Existing documents without sync metadata are read as generation 0 and migrated on a successful transaction.
- Malformed cloud and local data are rejected or normalized without crashing the app.

## Explicit non-goals

- Do not use blind array union across reset boundaries.
- Do not merge mutable review-card fields independently.
- Do not treat a local cache write as a successful cloud save.
- Do not change Arabic learning content, UI, Firebase security rules, or production data as part of the design-only stage.
