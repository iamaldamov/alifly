# ALIFLY app experience redesign

**Status:** first implementation in PR #196; visual and navigation work is not yet released.

## Product direction

ALIFLY should feel like one calm, welcoming Islamic companion rather than a landing page that asks users to choose a website section. The reference recording of Sajda is used to understand interaction quality (continuous home, soft transitions, persistent navigation, layered surfaces), not to copy its brand, layout, text, icons, or assets.

## Visual identity: Twilight Garden

- Deep plum and indigo as the base, with soft violet, muted teal/mint, and restrained warm highlights.
- Atmospheric gradients and subtle light fields; translucent cards used selectively, never at the expense of text contrast.
- Rounded, tactile touch targets and a clear visual hierarchy.
- Motion should be subtle and purposeful; respect `prefers-reduced-motion`.
- No forced light/dark toggle. Keep one coherent default visual language until a full theme system is deliberately designed.
- Avoid dense uppercase labels, tiny secondary text, hard borders, and repeated boxed panels.

## Information architecture

### Home
- A welcoming dashboard, not a selection gate.
- One primary action for continuing Arabic learning.
- Shortcuts to every currently available module.
- A small utility / personalisation area only when the underlying feature and data are real.
- No fabricated prayer countdown, location, daily ayah, streak, or progress values.

### Navigation
- Mobile: persistent bottom navigation for the most-used destinations plus an accessible all-sections drawer.
- Larger screens: persistent app navigation or a consistent compact menu.
- Every destination must be a working route. Do not expose planned modules as if they were available.
- Preserve the independent implementation and authentication boundaries of the 99 Names app.

### Module experience
Each module should gradually adopt the same design tokens and interaction grammar while preserving its own domain-specific workflows:
- Arabic learning: continue learning, lesson map, practice, progress.
- 99 Names: embedded independent app; align the surrounding ALIFLY frame without coupling auth/data.
- Prayer times: clear location/method controls and readable timetable; never imply a location was detected without permission.
- Qada planner: calm private organiser, no guilt, streaks, public progress or religious rulings.
- Finance: private local-first ledger, clear charts and category controls.

## Implementation stages

1. **Home foundation (PR #196):** replace the chooser with a dashboard, add app-like visual language, functional section drawer and mobile bottom navigation.
2. **Navigation continuity:** introduce a shared app shell for internal routes, consistent back/home affordances, active destination state, safe-area handling, and route transitions.
3. **Module visual migration:** migrate prayer times, qada and finance to shared tokens and components without changing their domain logic or storage.
4. **Learning and 99 Names framing:** align the Arabic and embedded 99 Names experiences while preserving the latter's independent app boundary.
5. **Polish and validation:** device screenshots at 320/360/390/430 px, tablet/desktop, keyboard navigation, VoiceOver/TalkBack, reduced motion, contrast, loading/error/empty states, and performance budgets.

## Release gates

- Build, unit, Playwright, Lighthouse, link, dependency and CodeQL workflows pass on the final head.
- Review actual mobile screenshots; automated tests alone do not prove visual quality.
- Verify all menu items and bottom-nav links, browser back/forward, direct deep links, and language persistence.
- No production merge until the release gates pass.
