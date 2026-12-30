# Qada Prayer Planner — Product Specification

Status: proposed feature; not implemented. This document defines a personal record-keeping tool, not a religious ruling.

## Goal

Help a user privately record their own estimate of missed prayers, choose a manageable personal plan, and track entries they mark as completed. The tool must remain supportive, neutral, and easy to correct.

## User problem

A person who wants to make up missed prayers may need to:
- record an estimated remaining count separately for each prayer;
- decide on a sustainable personal pace;
- remember what they have completed;
- see progress over time without maintaining a separate notebook.

## First release

### 1. Initial counts

- User enters their own estimated starting count for Fajr, Dhuhr, Asr, Maghrib, and Isha.
- Counts are non-negative whole numbers with clear validation.
- The app must not infer counts from age, puberty, past practice, calendar dates, app usage, or account creation.
- The user can edit an initial estimate later; the app must explain how the adjustment affects totals and history.
- Witr is not included in the default five-prayer count. Any optional Witr tracking must be separately reviewed and explicitly enabled.

### 2. Personal planner

- User chooses their own pace, for example a number per prayer or a total daily target.
- The app may estimate a completion date from the user's chosen pace, but must label it as an estimate, not a religious deadline.
- No universal quota, prescribed order, or required daily schedule.
- User can pause, change, or disable a plan without losing their recorded history.

### 3. Calendar and history

- Calendar displays only entries the user recorded as completed.
- User can add, edit, or remove an entry and see the resulting totals.
- Each entry records prayer type, quantity, and completion date; do not silently shift entries across dates when time zone changes.
- Provide a simple list view as an accessible alternative to the calendar.
- Clearly distinguish a planned task from a completed entry.

### 4. Progress

- Show remaining estimate by prayer and a total.
- Show completed entries over a selected period.
- Totals must be reproducible from the initial estimate and the recorded adjustments/completions.
- Do not use streak pressure, red overdue warnings, public profiles, rankings, or competitive gamification.

## Religious safeguards

- The feature is a personal organizer, not a fatwa and not a determination of what a user owes.
- Do not provide a default method for estimating missed prayers across a person's lifetime.
- Do not prescribe make-up order, daily quota, or deadline.
- Do not state that all schools treat Witr or other disputed details identically.
- Any fiqh-specific setting, explanatory text, or recommendation requires review by qualified scholars and must cite its sources and scope.
- Until that review is complete, use neutral language such as "your estimate", "recorded", and "remaining according to your entries".

## Privacy and data

- Local-first storage for the first version; no cloud sync by default.
- Do not send counts, entries, or progress to analytics, advertising, or third-party services.
- Explain where data is stored and what may happen if the user clears browser data or changes devices.
- Provide export and reset controls with confirmation.
- Before adding account sync, separately review encryption, access control, backups, deletion, account recovery, and cross-device conflict behavior.
- Do not expose this information through public URLs, shared links, or social features.

## Accessibility and localization

- Mobile-first, keyboard-accessible controls and screen-reader labels.
- Calendar must have a list alternative.
- Support RTL layouts and localized prayer names.
- Use the user's selected locale and calendar conventions consistently; preserve the underlying date unambiguously.
- Avoid relying on color alone to distinguish planned, completed, or adjusted entries.

## Acceptance criteria

1. A user can enter and revise their own starting estimates for the five prayers.
2. A user can set, pause, and change a personal pace without losing history.
3. A user can record, edit, and remove completed entries.
4. Per-prayer and total remaining counts update consistently and are covered by unit tests.
5. Planned items and completed entries are visually and semantically distinct.
6. Reloading the app preserves local data; reset and export work as documented.
7. Calendar and list views provide equivalent access to the history.
8. No personal qada data is sent to analytics or external services.
9. Religious wording and any fiqh-specific options have qualified review before release.
10. Automated tests, accessibility checks, and manual iPhone/Android checks pass.

## Out of scope for first release

- Automatic calculation of missed prayers from personal biography.
- Religious advice, fatwas, or school-specific recommendations.
- Public sharing, social comparison, leaderboards, and streaks.
- Cloud synchronization or multi-device merging.
- Notifications until the core tracking model and privacy behavior are validated.

## Delivery sequence

1. Validate terminology and workflow with users from multiple countries and fiqh backgrounds.
2. Complete qualified review of all religious wording and any optional fiqh-specific settings.
3. Implement a small local-first domain model and deterministic unit tests.
4. Build count entry, history, calendar/list, and plan UI as an isolated module.
5. Complete privacy, accessibility, localization, and mobile testing.
6. Release only after all applicable checks pass.
