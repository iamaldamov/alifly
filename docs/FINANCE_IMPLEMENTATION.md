# Finance ledger — implementation record

## Delivered in this branch
- Local-first finance ledger for income and expenses.
- Explicit supported currencies: RUB, KZT, USD, EUR, GBP and TRY.
- Integer minor-unit input and BigInt aggregation.
- Currency and time-period filters (week, month, year, all time, custom range).
- Income, expense and net difference summary.
- SVG circular expense chart with keyboard-operable segments.
- Accessible category list and selected-category details.
- User-defined categories with localized suggestions.
- Edit and delete entries, JSON export and confirmed reset.
- RU/EN interface and mobile layout.
- Versioned local storage with invalid-data protection.

## Not delivered in this branch
- Budgets, savings goals, recurring transactions and debt tracking.
- Cloud sync, bank connections or analytics.
- Zakat calculator or religious methodology.

## Verification still required
CI results, accessibility tooling, manual mobile review and network/privacy inspection must be completed before the branch is considered ready for publication.
