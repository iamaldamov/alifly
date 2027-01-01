# ALIFLY — Search visibility playbook

## Scope

ALIFLY is a Russian-first, free web learning platform with two independent learning areas:
- Arabic language for beginners.
- Learning and reviewing the 99 Names of Allah through the separately maintained course.

Search visibility is earned by making real learning material easy to discover, accurately described and useful. Do not add keyword-stuffed pages, fake ratings, generated filler or unreviewed religious explanations.

## Technical foundations in the app

- The homepage uses ordinary HTML links for both primary directions.
- Arabic hub pages expose the actual letter and lesson URLs through a crawlable directory.
- Lesson pages link to the previous and next lesson and their parent index.
- Static pages include canonical URLs, Russian language metadata and breadcrumb navigation.
- `sitemap.xml` is built from `seo/routes.json`; do not add a route to the catalogue unless the page exists and contains accurate, useful content.
- Lighthouse CI checks the homepage, course hubs, lesson index, a letter page and a lesson page.
- Finance and account pages must remain `noindex`; do not put personal financial records or account screens in the sitemap.

## Google Search Console release checklist

1. Verify `https://iamaldamov.github.io/alifly/` as a property in Search Console using an available verification method.
2. Submit `https://iamaldamov.github.io/alifly/sitemap.xml`.
3. Inspect the homepage, `/arabic/`, `/names/`, `/lessons/`, a letter page and a lesson page.
4. Check rendered HTML, canonical selection, crawl/index status and any discovered structured-data issues.
5. After release, request indexing for the primary hubs and inspect changes in the Performance report. Track impressions, clicks, CTR, average position and actual query wording.
6. Review Indexing and Core Web Vitals reports periodically. Do not infer ranking gains from a successful build or a Lighthouse score.

## Yandex Webmaster

1. Add the same canonical site URL to Yandex Webmaster and verify ownership.
2. Submit the generated sitemap.
3. Review crawling and indexing diagnostics after deployment.
4. Use the queries report to identify Russian-language wording and pages that need real content improvements.

## Content quality rules

- Every indexable route needs a distinct title, description, H1 and page-specific summary.
- The page must provide the learning information suggested by its title. If a lesson is not ready, do not list it as a complete lesson.
- Keep religious explanations, translations and claims tied to reviewed source material. Do not create a religious ruling or claim scholarly review that has not happened.
- Update or remove outdated pages when the actual course content changes.
- Use internal links that match the subject and natural user journey.

## Performance targets

Use field data in Search Console and CrUX when available. The current Core Web Vitals good thresholds are:
- LCP: 2.5 seconds or less.
- INP: under 200 milliseconds.
- CLS: 0.1 or less.

Lighthouse CI is a lab signal and release guardrail, not proof of field performance or ranking position.
