# Islamic Platform — Foundation

## Product rule

Build a small, dependable set of tools that solve recurring needs. Do not add a section merely because it is possible to build it. Every new feature must have a clear user problem, evidence of demand, a maintenance owner, and a way to verify its correctness.

## Current foundation

The existing ALIFLY repository is the portal host for the first stage. On `main`, the portal currently exposes two working learning modules:

- Arabic learning (ALIFLY), served by the existing application routes.
- 99 Names of Allah, opened through the existing names portal integration.

The current draft PR #184 adds an isolated prayer-times route and a first browser timetable screen to the branch registry. It is not in the published site until its tests, source/reference checks, and release review pass. The registry in `src/platform/modules.ts` must only expose modules included in the deployed build. Planned or unavailable features must not be presented as working navigation items.

## Product scope to validate

Prioritize research and staged delivery in this order:

1. Prayer times first: reliable local calculation, selected location and calculation settings. Notifications/adhan reminders and the separate qada planner come only after the timetable is verified.
2. Quran reading, translation, audio, and bookmarks.
3. Daily adhkar and dua with verified sources.
4. Islamic learning, including the existing Arabic and 99 Names modules.
5. A focused personal-finance tool: income, expenses, categories, budget overview, and zakat calculation only after its methodology is reviewed by qualified scholars.

This is a candidate roadmap, not a claim that these features are already implemented or that demand has been validated in every country.

## Architecture principles

- Keep existing ALIFLY and 99 Names applications independent while their authentication, storage, and release processes differ.
- Do not silently merge Firebase and Supabase accounts or migrate user data. A shared account requires a separately reviewed identity, consent, migration, and recovery design.
- Keep feature modules isolated behind explicit routes and contracts; avoid turning the portal into a large monolithic component.
- Keep personal data private and user-scoped. Never put secrets or service-role credentials in client code.
- Make the core experience mobile-first, accessible, fast, multilingual, and RTL-ready.
- Do not add ads, paid gates, social feeds, or unnecessary onboarding to the core experience.
- Religious text, translations, hadith grading, and fiqh calculations require traceable sources and qualified review. Do not generate or edit religious content by guesswork.
- Preserve existing user progress and production behavior. Changes ship through a review branch, automated checks, and explicit approval.

## Definition of done for a new module

A module is not "available" until it has:

1. A clearly defined user problem and evidence that the feature is needed.
2. A small, understandable first release.
3. Tested empty, loading, error, offline, and signed-out states where relevant.
4. Privacy and data-ownership rules.
5. Localization and accessibility checks.
6. Source review for religious content, where applicable.
7. Automated checks and a documented release/rollback path.

## First implementation sequence

1. Stabilize the portal shell and its module registry.
2. Validate the highest-demand daily-use needs with users in multiple countries.
3. Select one first utility to build; do not start all roadmap modules at once.
4. Design shared identity only after the independent account systems have been assessed.
