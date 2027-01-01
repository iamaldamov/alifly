# Prayer-time reference timetable checks

Status: automated comparison fixtures added on 31 December 2026. These checks are a useful independent cross-check of the selected calculation presets, not proof that one method is authoritative for every mosque or user.

## Dataset and provenance

The fixtures are pinned to the immutable upstream commit:

- Dataset: https://github.com/batoulapps/adhan-testdata
- Pinned commit: https://github.com/batoulapps/adhan-testdata/commit/9abf5db2b953ffe627000c92d41ca4cc2ef0de77
- Test file: `src/prayer-times/domain/reference-timetable.test.ts`
- The tests compare the five obligatory prayer start times in the selected IANA time zone. They use the source's stated minute variance as an explicit tolerance. A known Dubai Asr deviation of +2 minutes is recorded and asserted separately; it is not hidden by widening the tolerance. The Dubai preset is therefore not offered in the public selector until its exact official parameters are confirmed.

The dataset consolidates city coordinates, IANA time zones, calculation method, Asr madhhab, high-latitude rule, source references, and timetable rows. Its source notes and reference dates are retained below so that historic entries are not mistaken for current local timetables.

## Covered references

| City | Reference date(s) | Preset / Asr | Tolerance | Underlying reference |
|---|---|---|---:|---|
| Dubai | 1 Jan 2026; 30 Nov 2026 | Dubai / Shafi | ±1 min for Fajr, Dhuhr, Maghrib, Isha; Asr is +2 min later in the library output | UAE General Authority of Islamic Affairs, Endowments and Zakat official timetable: https://www.awqaf.gov.ae/prayer-times |
| Makkah | 5 Jan 2016; 5 Mar 2016 | Umm al-Qura / Shafi | ±1 min | Umm al-Qura calendar and prayer-times service (current portal; the upstream fixture records a legacy archive URL): https://ummulqura.org.sa/en/prayer-times |
| London | 1 Jan 2016; 1 Jun 2016 | Moonsighting Committee / Hanafi | ±1 min | Moonsighting Committee timetable: http://www.moonsighting.com/pray.php |
| Singapore | 1 Jan 2020; 1 Jun 2020 | Singapore / Shafi | ±2 min | MUIS: http://www.muis.gov.sg |

Dubai is the only current-year official authority dataset among these fixtures. The London and Makkah comparisons are archival 2016 samples; Singapore is a 2020 sample. Their use is limited to checking the calculation engine against the recorded dates and parameters. They do not imply that these dates represent today's timetable.

## Additional UAE method provenance

The International Astronomical Center (IAC) states that its Accurate Times software is the official software used to calculate prayer times in the UAE. Its published documentation shows that the software exposes separate settings for the Asr madhhab and minute-by-minute additions/subtractions, but it does not publish the exact UAE authority profile values needed to reproduce the Awqaf timetable. The official IACAD prayer-time service also provides place and date selection.

- IAC Accurate Times documentation (last updated 22 December 2026): https://astronomycenter.net/accut.html?l=en
- Official IACAD prayer-time service: https://eservices.iacad.gov.ae/prayer-time
- Captured Awqaf timetable reproduction with location/date details and official-source links: https://settleinuae.com/prayer-times/dubai

This supports the need to keep the discrepancy visible; it does not identify a safe two-minute correction. The library preset must not be changed until the exact official settings or an authority-confirmed output are available.

## What the tests prove — and what they do not

The checks verify that the pinned Adhan JS adapter produces prayer start times within the cited source dataset's stated minute variance for these exact coordinates, dates, methods, madhhabs, and time zones — except for the explicitly surfaced Dubai Asr deviation. For Dubai, the library's Shafi Asr is 2 minutes later than the UAE reference on both sampled dates while the other four prayer times fall within the dataset's ±1 minute tolerance. The test asserts this known deviation exactly rather than treating it as a pass; the Dubai preset is hidden in the public interface.

The Dubai Asr discrepancy remains explicitly tested. The public interface does not offer that preset until its exact official parameters are confirmed. Do not silently add an adjustment or relabel the result to force a match.\n\nThey do **not** establish:
- that a calculation preset is the official method for every region or mosque;
- that a historic fixture is suitable as today's prayer timetable;
- that all local adjustments, mosque calendars, or religious authority practices are represented;
- that the result is a fatwa or religious ruling.

Before public launch, add current, directly attributable reference calendars for additional regions, document the exact source and date for every fixture, and have the timetable behavior reviewed against local authority sources. A user should continue to be advised to compare calculated times with their local mosque.
