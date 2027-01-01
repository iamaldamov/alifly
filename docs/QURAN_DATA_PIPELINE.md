# Quran data pipeline foundation

**Status:** engineering foundation only. No Quran text, translation, recitation audio, or public reader is included by this change.

## Purpose

This module establishes validation contracts before any sacred text is imported. It intentionally contains only synthetic fixtures in tests. Synthetic strings are test placeholders and must never be shown to users as Quran content.

## Release gates

A dataset cannot be treated as release-ready unless all of the following are true:

- The Arabic edition is named, pinned to a source revision, and accompanied by a SHA-256 snapshot checksum.
- The source's display permission and terms are documented and independently verified.
- Every surah has source-provided metadata and a declared expected ayah count.
- Ayah identities are unique, ordered, gap-free, and match the pinned metadata.
- Display strings are validated but never normalized or rewritten by application code.
- Each translation is a separately attributed edition, with separate rights and review status.
- Translation records map one-to-one to the selected ayah set.
- Audio streaming and download permissions are represented separately.
- Independent editorial verification is recorded with reviewer, date, and reference description.

The checksum field is a contract, not proof by itself. The import pipeline must compute SHA-256 from the exact immutable source snapshot and compare it with the manifest before release. Human verification remains mandatory.

## Non-goals

- No text or translation scraping.
- No generated Quran text, generated translation, transliteration, tafsir, or religious advice.
- No assumption that public availability means permission to redistribute.
- No account requirement, analytics, cloud reading history, or public reading streaks.
- No release status until source rights and qualified human review are documented.

## Next implementation stage

1. Compare candidate text and translation sources, including versioning, rights, correction history, and reproducible exports.
2. Select sources only after terms are verified.
3. Build an importer that pins the exact source snapshot, computes its checksum, and emits the manifest.
4. Obtain independent character-level and visual review before connecting the corpus to a user-facing reader.
