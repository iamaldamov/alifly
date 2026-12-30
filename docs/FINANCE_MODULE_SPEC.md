# Personal Finance — Product Specification

Status: proposed module; not implemented. This is a product and privacy specification, not financial or religious advice.

## Goal

Give a user a simple private picture of money coming in and going out, help plan categories and budgets, and make spending patterns easy to understand. The first release is a personal ledger, not a bank replacement.

## User problems

- It is difficult to see which categories account for most spending.
- Small recurring expenses are hard to notice without a time-based summary.
- A user may have a monthly budget but no clear feedback about whether actual spending follows it.
- Savings goals, debts, travel funds, groceries, and charity may need separate planning categories.

## First release

### 1. Income and expenses

- Add, edit, and delete an income or expense entry.
- Each entry has amount, currency, date, category, and optional note.
- Support user-defined categories and a small set of neutral starter categories.
- Never assume that a transfer between the user's own accounts is new income or an expense.
- Use decimal-safe currency arithmetic; do not calculate monetary totals using floating-point values without a defined minor-unit or decimal strategy.
- Require explicit currency selection. Do not silently mix currencies or convert with an estimated rate.

### 2. Spending overview

- Show total income, total expenses, and the difference for the selected period.
- Provide a circular category chart for expenses; category slices add to 100% of categorized spending.
- Selecting a slice reveals the category amount, its share, and underlying entries.
- Offer period filters: week, month, year, and custom range.
- Show a clear empty state if no expense entries exist.
- Handle uncategorized or excluded entries explicitly; do not hide them from totals.
- Allow comparison with the previous equivalent period when enough data exists.

### 3. Budgets and goals

- Let the user set a budget per category and an overall monthly budget.
- Show actual spending versus budget, with neutral indicators rather than shame-based warnings.
- Let users create named savings goals such as travel, emergency reserve, education, or charitable giving.
- A savings goal is a planning label, not a separate bank balance and not proof that the money is legally or religiously excluded from assets.

### 4. Debts and recurring entries

- A later first-release extension may record user-entered debts and recurring items.
- Do not infer the user's net worth, credit score, or ability to repay from incomplete entries.
- Do not generate payment orders or initiate transfers.

## Zakat boundary

Zakat must be a separate module or clearly isolated workflow, not a side effect of the spending chart.

- Ordinary spending categories such as travel, groceries, savings, charity, and household costs do not by themselves determine zakat liability.
- Do not automatically exclude money just because a user labels it "travel", "savings", "food", or "charity".
- Do not infer the user's zakatable assets, debt treatment, nisab, hawl, or due date from ordinary expense entries.
- Any calculator must clearly declare which methodology it implements, distinguish asset classes and relevant dates, and cite current sources.
- A methodology and explanatory wording require qualified scholarly review before release, including review of recognized differences among schools and local practice.
- Until that review is complete, the general finance module must not claim to calculate zakat or give a zakat amount.

## Privacy and security

- Local-first storage for the first release; no financial data is sent to analytics, advertising, or third-party services.
- Explain storage, backup, export, reset, and data-loss limitations.
- No account linking, bank connection, or cloud sync in the first release.
- Never ask users to paste banking passwords, card numbers, CVV values, one-time codes, or private access tokens.
- A future bank integration requires a verified official API, licensing/terms review, a threat model, secure backend token storage, user consent, deletion, and a clear rollback plan.
- Kaspi or another provider must not be integrated by scraping, storing user passwords, automating personal-account login, or using an undocumented API.

## Accessibility and localization

- Mobile-first, keyboard-accessible entry forms and chart alternatives.
- The circular chart must also have an accessible category table/list with amounts and percentages.
- Do not rely on color alone to identify categories.
- Currency and date formatting must follow the selected locale while preserving the original values and currency.
- Support RTL layout when the platform language is Arabic.

## Acceptance criteria

1. A user can add, edit, and delete income and expense entries.
2. Totals and category shares are correct for each period and currency.
3. The circular chart and the accessible list show identical underlying totals.
4. A user can filter periods and inspect an expense category's entries.
5. Budget and savings-goal labels never change the underlying transaction amount or imply zakat treatment.
6. Reloading preserves local data; export and reset behave as documented.
7. Financial entries and notes are absent from analytics and external requests.
8. Currency arithmetic has tests for rounding, decimal precision, large amounts, and invalid values.
9. Any future zakat calculations have their own methodology review and test fixtures.
10. Automated, accessibility, and manual mobile checks pass.

## Delivery sequence

1. Validate category names and the circular-chart interaction with users in several countries.
2. Build the local-first ledger and deterministic money calculations.
3. Add the period overview, circular chart, and equivalent accessible list.
4. Add budgets and savings goals after entry accuracy is proven.
5. Review a separate zakat specification with qualified scholars before implementation.
6. Consider official bank APIs only after a security and legal review.
