# Prayer Times — First Release Specification

Status: first browser implementation included in the platform integration PR. This is a calculation utility, not a religious ruling.

## Goal

Provide dependable daily times for Fajr, Dhuhr, Asr, Maghrib, and Isha for users in different countries. Show the selected location and calculation settings clearly so users can understand why times may differ from a local mosque timetable.

## First release scope

- Calculate the five prayer times locally in the browser; no prayer-time API is required for routine calculations.
- Let the user choose a location through manual coordinates and an IANA time zone, a browser geolocation prompt after an explicit button press, or optional user-triggered city search through GeoNames.
- Resolve the selected place's time-zone identifier and never assume the device time zone is the place's time zone. The device zone is only a visible suggestion after GPS selection and must be confirmed or edited.
- Offer an explicit calculation-method selector, with a short explanation that methods use different astronomical parameters and may produce different results.
- Offer Asr madhhab setting: Hanafi or Shafi'i/standard.
- Require an explicit high-latitude rule in the current screen; do not silently select one.
- Handle polar-region cases explicitly; the first adapter disables substitute latitude/date behavior and shows an unavailable state if a valid timetable cannot be calculated.
- Show the selected place, coordinates, IANA time zone, calculation method, Asr setting, high-latitude rule, local date, and five prayer times.
- Precise coordinates and calculation settings are held in page memory only and are cleared on page reload or close. The first release has no remember-location option, account, or cloud sync.
- The GeoNames adapter exists for controlled development testing, but city search is disabled in the public build. Its username is public in a browser bundle and all users would share its quota. Production city search requires a server-side proxy with caching, abuse controls, and rate limits. Manual coordinates and browser geolocation remain available.

## Calculation engine assessment

Selected engine for the first implementation: `adhan@4.4.6` (Adhan JS), pinned in the feature branch.

Verified characteristics:
- Runs in browsers and Node.js and ships TypeScript declarations.
- Published under the MIT license; the npm package currently lists zero runtime dependencies.
- Calculates locally from coordinates, a Gregorian calendar date, and explicit parameters.
- Exposes named calculation methods, Asr madhhab, high-latitude rules, and polar-resolution settings. Adhan JS 4.4.6 does not expose a `PrayerTimes.isValid` property; the adapter validates every returned prayer `Date` before using it.
- Returns absolute `Date` instants; callers must format them with the selected location's IANA time zone, not the device's implicit time zone.

Current implementation:
- The dependency and lockfile entry are included in the platform integration branch and its pull request; they are deployed only after the full release checks pass.
- The selector exposes supported named presets as explicit choices. They are library presets, not claims that a method is the official timetable authority for a particular country or mosque. The Dubai preset is kept only for internal regression checks and is hidden from the public selector until its exact official parameters are verified.
- The adapter requires an explicit Asr madhhab and high-latitude rule; it has no hidden method default.
- Polar-circle resolution is currently set to `Unresolved`: the engine must not silently substitute another latitude or calendar day. When the library cannot calculate a valid timetable, the adapter returns an unavailable result.
- The adapter rejects invalid coordinates, dates, time-zone offsets, and unknown settings before presenting any time.

References:
- https://github.com/batoulapps/adhan-js
- https://www.npmjs.com/package/adhan
- https://github.com/batoulapps/adhan-js/blob/develop/METHODS.md

This engine selection does not settle local religious authority questions. In particular, do not claim a national method unless its exact parameters and provenance are verified. No Russian religious-administration preset is represented as built in.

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
- The calculation adapter requires this setting explicitly and rejects an unknown value rather than falling back to one silently.

### High latitudes

- Treat high-latitude behavior as a first-class setting/edge case.
- The adapter currently requires one explicit library rule: middle of the night, seventh of the night, or twilight angle.
- Polar-circle date/latitude substitution is disabled in this first core implementation; unresolved dates return unavailable rather than a silently substituted timetable.
- Any future approximate/polar-resolution option must be described clearly and reviewed before it is exposed to users.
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
- Do not send coordinates to analytics, advertising, or an external prayer-time API. If an external geocoding/time-zone provider is used, disclose exactly what is sent and only call it after the user's explicit action.
- Do not persist precise coordinates by default. If remembering a location is offered, explain it and allow clearing it.
- Handle denied permission, timeout, unavailable position, inaccurate position, and malformed coordinates.
- City search/geocoding provider must be evaluated separately for coverage, licensing, availability, rate limits, privacy, and attribution. A public browser bundle must not expose a shared provider account in a way that allows unauthenticated quota exhaustion.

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

Current implementation boundaries:
- `src/prayer-times/domain/types.ts`: typed settings, request, result, and failure contracts.
- `src/prayer-times/domain/validation.ts`: coordinates, Gregorian dates, IANA time zones, local-noon offsets, and explicit-zone formatting.
- `src/prayer-times/domain/methods.ts`: supported named calculation presets.
- `src/prayer-times/domain/calculate.ts`: isolated Adhan JS adapter.
- `src/prayer-times/location/geonames.ts`: user-triggered city search and IANA time-zone lookup adapter.
- `src/prayer-times/components/PrayerTimesPage.tsx` and `prayer-times.css`: Russian/English location, settings, and five-time schedule screen.
- `src/main.tsx`: isolated `/prayer-times/` route; portal module registry exposes the screen.
- `src/prayer-times/**/*.test.ts`: unit tests and sourced reference-timetable comparisons; `tests/e2e/prayer-times.spec.ts` covers the first browser flow.
- `.env.example`, deployment workflow, and `docs/PRAYER_TIMES_LOCATION_PROVIDER.md`: optional GeoNames configuration and privacy notes.

The qada planner is implemented as a separate local-only route. Not included in this prayer-times module: notifications/adhan alarms, Qibla UI, multi-day/month prayer calendar, cloud sync, and public city search. The Dubai preset remains hidden pending authoritative parameter verification.

Do not introduce a second router or modify ALIFLY learning/authentication state to host this feature. Add a dedicated route only after the module contract and navigation integration are reviewed.

## Test plan and release gates

1. Unit tests for valid/invalid coordinates, dates, and IANA time zones.
2. Calculation-engine tests for valid timetables, explicit method and madhhab selection, unsupported settings, date-line offsets, and unresolved polar dates.
3. Initial sourced reference fixtures cover Dubai (UAE official 2026 timetable), Makkah (2016), London (2016), and Singapore (2020). The Dubai Shafi Asr result is 2 minutes later than the UAE reference on both sampled dates; this is explicitly asserted and remains unresolved. The Dubai preset is not offered in the public selector until its exact official parameters are confirmed. More current, directly attributable calendars for additional regions are still required. See [PRAYER_TIMES_REFERENCE_VALIDATION.md](./PRAYER_TIMES_REFERENCE_VALIDATION.md).
4. Tests for Hanafi vs Shafi'i Asr difference.
5. High-latitude tests for each supported strategy and unresolved states.
6. Time-zone tests for DST start/end, fractional offsets, date-line boundaries, and device/location zone mismatch.
6. UI tests for manual location, GPS denied/granted/unavailable, loading, empty, and error states. City search is not exposed in the public build; its adapter is tested separately in controlled development.
7. Accessibility checks for keyboard, screen reader labels, contrast, and readable time formatting.
8. Build, TypeScript, unit, and browser tests must pass.
9. Independent, dated reference timetable comparisons are required before public launch; source and calculation parameters must be recorded for every fixture.
10. Manual checks on a real iPhone and Android device before public release.
11. A clear note that calculated times may differ from a local mosque timetable due to method and local adjustments.

No release until the tests above relevant to the delivered scope pass and the implementation has been reviewed. Do not alter religious content or claim a timetable is a fatwa or universally authoritative.
