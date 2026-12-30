# Prayer Times — First Release Specification

Status: proposed technical specification; not an implementation or religious ruling.

## Goal

Provide dependable daily times for Fajr, Dhuhr, Asr, Maghrib, and Isha for users in different countries. Show the selected location and calculation settings clearly so users can understand why times may differ from a local mosque timetable.

## First release scope

- Calculate the five prayer times locally in the browser; no prayer-time API is required for routine calculations.
- Let the user choose a location. The initial UX should support manual city/location selection and an optional browser location permission. Permission must be requested only after the user taps an explicit action.
- Resolve and store an IANA time-zone identifier for the selected location. Never assume the device time zone is the location time zone.
- Offer an explicit calculation-method selector, with a short explanation that methods use different astronomical parameters and may produce different results.
- Offer Asr madhhab setting: Hanafi or Shafi'i/standard.
- Handle high-latitude and polar-region cases explicitly; never display invalid or silently guessed times.
- Show the selected method, Asr setting, and location near the timetable or in clearly accessible settings.
- Cache only the minimum non-sensitive settings needed for convenience. Location remains on-device unless the user explicitly chooses otherwise.

## Calculation engine assessment

Preferred candidate: `adhan` (Adhan JS), subject to dependency review and tests before installation.

Reasons:
- Runs in browsers and Node.js and provides TypeScript declarations.
- Calculates locally from coordinates, date, and calculation parameters.
- Exposes calculation methods, Asr madhhab, high-latitude rules, validity checks, and Qibla direction.
- Published under the MIT license.
- Current package documentation warns that results are UTC instants and must be formatted using the location's explicit IANA time zone, including daylight-saving changes.

References:
- https://github.com/batoulapps/adhan-js
- https://www.npmjs.com/package/adhan
- https://github.com/batoulapps/adhan-js/blob/develop/METHODS.md

This is a candidate, not an unconditional dependency decision. Before installation, inspect the current package version, lockfile impact, license, release activity, transitive dependencies, and polar-location behavior.

## Calculation settings

### Calculation method

- Do not silently select one universal method for all countries.
- Present supported named methods from the selected calculation library.
- Provide a sensible initial default only after product research; make it visible and changeable.
- Do not label a custom set of angles as an official national or religious authority method unless its parameters and provenance are verified.
- The Adhan JS method guide lists MWL, Egyptian, Karachi, Umm al-Qura, Dubai, Qatar, Kuwait, Moonsighting Committee, Singapore, Turkey, Tehran, North America/ISNA, and custom parameters. It does not list a built-in Spiritual Administration of Muslims of Russia method. Do not pretend that it does.
- If a country-specific method is needed but not built in, add it only after confirming the exact parameters from a trustworthy, current source and documenting the source and review date.

### Asr

- Offer Hanafi and Shafi'i/standard calculation options.
- Explain neutrally that the setting changes the calculated Asr time; do not imply one option is universally applicable to every user.

### High latitudes

- Treat high-latitude behavior as a first-class setting/edge case.
- Use and document the library's supported high-latitude strategy; do not hide that the result may be an approximation.
- Check the calculation result validity before rendering.
- If the library cannot produce a valid result, show a clear unavailable/needs-setting state rather than a fabricated time.
- Test summer and winter dates at high latitudes and locations near the polar circles.

### Time zone and date correctness

- Calculate for the Gregorian calendar date at the selected location, not blindly for the device's current date.
- Format every result with the selected location's IANA time-zone identifier.
- Test daylight-saving transitions, fractional UTC offsets, midnight/date-line boundaries, and a device time zone different from the selected location.
- Do not store a fixed UTC offset as a substitute for an IANA time zone; offsets change with DST and local rules.

## Location and privacy

- Manual location selection must remain available if GPS is denied or unavailable.
- Request browser geolocation only after a clear user action and explain why it is needed.
- Do not send coordinates to analytics, advertising, or an external prayer-time API.
- Do not persist precise coordinates by default. If remembering a location is offered, explain it and allow clearing it.
- Handle denied permission, timeout, unavailable position, inaccurate position, and malformed coordinates.
- City search/geocoding provider must be evaluated separately for coverage, licensing, availability, rate limits, privacy, and attribution before selection.

## Not in the first release

- Push notifications / adhan alarms.
- Background location tracking.
- Accounts or cloud synchronization for prayer settings.
- Mosque/community timetable claims.
- Automatic fiqh advice or religious rulings.
- Qibla compass UI (the calculation engine can support a later, separately tested feature).

These can be considered only after the timetable calculation and location/time-zone behavior are reliable.

## Architecture proposal

Keep the feature isolated from the large existing `src/App.tsx` learning component.

Proposed boundaries (names may change after code review):
- `src/prayer-times/domain/`: typed settings and prayer-time result contracts.
- `src/prayer-times/calculation/`: adapter around the chosen calculation library.
- `src/prayer-times/location/`: manual and permission-based location resolution.
- `src/prayer-times/components/`: timetable and settings UI.
- `src/prayer-times/__tests__/`: deterministic calculation and formatting tests.

Do not introduce a second router or modify ALIFLY learning/authentication state to host this feature. Add a dedicated route only after the module contract and navigation integration are reviewed.

## Test plan and release gates

1. Unit tests for valid/invalid coordinates and dates.
2. Reference timetable tests for multiple regions and methods, with documented source and date for every expected value.
3. Tests for Hanafi vs Shafi'i Asr difference.
4. High-latitude tests including valid fallback and unresolved states.
5. Time-zone tests for DST start/end, fractional offsets, date-line boundaries, and device/location zone mismatch.
6. UI tests for manual location, GPS denied/granted/unavailable, loading, empty, and error states.
7. Accessibility checks for keyboard, screen reader labels, contrast, and readable time formatting.
8. Build, TypeScript, unit, and browser tests must pass.
9. Manual checks on a real iPhone and Android device before public release.
10. A clear note that calculated times may differ from a local mosque timetable due to method and local adjustments.

No release until the tests above relevant to the delivered scope pass and the implementation has been reviewed. Do not alter religious content or claim a timetable is a fatwa or universally authoritative.
