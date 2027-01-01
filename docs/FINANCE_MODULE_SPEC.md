# Personal Finance — ALIFLY module

Status: first local-ledger implementation in review. Budgets, savings goals, bank connections and zakat calculations are not included in this stage.

## Purpose
Help a person understand income and spending without turning the app into a bank, investment product or religious ruling service.

## First implementation
- Add, edit and delete income and expense entries.
- Each entry has a positive amount, explicit currency, Gregorian calendar date, category and optional short note.
- Support user-defined category names and suggested starting categories.
- Filter by week, month, year, all time or a custom date range.
- Show income, expenses and the difference for one selected currency at a time.
- Show an interactive circular chart of expense categories.
- Selecting a category reveals its amount, share and underlying entries.
- Provide an accessible text list alongside the chart.
- Export a JSON backup and provide a confirmed local reset.

## Exact money handling
- Amounts are parsed from decimal text into integer minor currency units.
- The accepted amount has up to two decimal places for the supported currencies.
- Totals are aggregated as integers/BigInt, not floating-point arithmetic.
- Currency is explicit per entry. Different currencies are never silently combined or converted.
- Negative values, zero values, malformed amounts, impossible dates and unsafe integer amounts are rejected.

## Privacy and data safety
- Data is stored in this browser's localStorage only.
- Entries are not uploaded to Firebase, analytics, advertising networks or other third parties.
- No bank login, card number, CVV, one-time code or private token is requested.
- Damaged or unknown-version data is left untouched; the module refuses to overwrite it automatically.
- Users can export a backup. Clearing browser data may erase the ledger, so export is important.
- A browser-local ledger is not a secure vault or a replacement for accounting records.

## Explicit non-goals
- No automatic account-to-account transfer classification.
- No foreign-exchange rate or cross-currency totals.
- No investment, credit-score, tax or repayment advice.
- No Kaspi or other bank integration in this release.
- No zakat estimate or automatic exclusion of categories from zakatable assets.

## Future stages
1. Category and overall monthly budgets.
2. Named savings goals as planning labels, not separate bank balances.
3. Recurring entries and debt notes, with explicit user input.
4. A separately reviewed zakat specification, methodology, source citations and qualified scholarly review before any calculator exists.
5. Official bank APIs only after provider terms, legal review, threat modelling, secure backend token storage, explicit consent and deletion are in place.

## Release gates
- Unit tests for decimal parsing, large values, dates, currency separation, storage corruption and export.
- Browser tests for create/edit/delete flows, filters, chart interaction, persistence and mobile layout.
- Accessibility review for keyboard operation, contrast, screen readers and chart alternatives.
- Manual iPhone and Android checks.
- Review that finance records do not enter analytics or network requests.
