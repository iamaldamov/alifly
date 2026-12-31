import { useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import LanguageSwitcher from "../i18n/LanguageSwitcher";
import { useLanguage } from "../i18n/LanguageProvider";
import {
  EXPENSE_CATEGORY_SUGGESTIONS,
  INCOME_CATEGORY_SUGGESTIONS,
  formatMinorUnits,
  formatMinorUnitsForInput,
  getDateRange,
  groupExpensesByCategory,
  isInDateRange,
  isValidFinanceEntry,
  localDateKey,
  parseAmountToMinorUnits,
  SUPPORTED_CURRENCIES,
  sumMinorUnits,
  type CurrencyCode,
  type EntryKind,
  type FinanceEntry,
  type PeriodPreset,
} from "./domain";
import {
  clearFinanceEntries,
  loadFinanceEntries,
  readRawFinanceData,
  saveFinanceEntries,
} from "./storage";
import "./finance.css";

const COPY = {
  ru: {
    title: "Личные финансы",
    subtitle: "Понятный учёт денег — без банковских подключений.",
    back: "На главную",
    add: "Добавить запись",
    income: "Доход",
    expense: "Расход",
    balance: "Разница",
    incomeTotal: "Доходы",
    expenseTotal: "Расходы",
    period: "Период",
    week: "Неделя",
    month: "Месяц",
    year: "Год",
    all: "Всё время",
    custom: "Свой период",
    currency: "Валюта",
    chartTitle: "Структура расходов",
    chartHint: "Нажми на сектор, чтобы увидеть записи категории.",
    noExpenses: "За этот период расходов пока нет.",
    noEntries: "Записей пока нет. Добавь первую, чтобы увидеть картину расходов.",
    category: "Категория",
    amount: "Сумма",
    date: "Дата",
    note: "Комментарий",
    optional: "Необязательно",
    save: "Сохранить запись",
    cancel: "Отмена",
    edit: "Изменить",
    delete: "Удалить",
    export: "Экспорт данных",
    reset: "Удалить все данные",
    transactions: "Записи",
    selectedCategory: "Выбранная категория",
    entries: "записей",
    share: "от расходов",
    customFrom: "С",
    customTo: "По",
    invalidRange: "Проверь даты: начало периода должно быть раньше окончания.",
    invalidAmount: "Введи сумму больше нуля с точностью до двух знаков.",
    invalidCategory: "Укажи категорию не длиннее 40 символов.",
    invalidDate: "Проверь дату записи.",
    invalidEntry: "Не удалось проверить запись. Проверь поля.",
    saveFailed: "Не удалось сохранить данные на этом устройстве. Проверь свободное место и настройки браузера.",
    storageUnavailable: "Локальное хранилище недоступно. Записи пока нельзя сохранить.",
    storageInvalid: "Сохранённые данные повреждены или созданы другой версией. Мы не изменяли их, чтобы не потерять информацию.",
    privacy: "Данные хранятся только в этом браузере. Они не отправляются в аккаунт, аналитику или сторонние сервисы. Очистка данных браузера может удалить записи — регулярно делай экспорт.",
    confirmDelete: "Удалить эту запись?",
    confirmReset: "Удалить все финансовые записи с этого устройства? Это действие нельзя отменить.",
    resetDone: "Все записи удалены.",
    noCategoryEntries: "В этой категории нет записей за выбранный период.",
    categoryDetail: "Расходы по категории",
    amountPlaceholder: "Например, 1250,50",
    categoryPlaceholder: "Например, Продукты",
    notePlaceholder: "Короткая заметка",
    invalidDataExport: "Не удалось прочитать сохранённые данные.",
    exportName: "alifly-finance-backup.json",
    previous: "К предыдущему периоду",
    current: "Текущий период",
    saved: "Запись сохранена.",
    balancePositive: "Остаток",
    balanceNegative: "Расходы выше доходов",
    editTitle: "Изменить запись",
    newTitle: "Новая запись",
    emptyChart: "Добавь расходы, чтобы увидеть диаграмму.",
  },
  en: {
    title: "Personal finance",
    subtitle: "A clear view of your money — with no bank connections.",
    back: "Home",
    add: "Add entry",
    income: "Income",
    expense: "Expense",
    balance: "Difference",
    incomeTotal: "Income",
    expenseTotal: "Expenses",
    period: "Period",
    week: "Week",
    month: "Month",
    year: "Year",
    all: "All time",
    custom: "Custom range",
    currency: "Currency",
    chartTitle: "Spending breakdown",
    chartHint: "Select a segment to inspect entries in that category.",
    noExpenses: "There are no expenses in this period yet.",
    noEntries: "No entries yet. Add the first one to see your spending.",
    category: "Category",
    amount: "Amount",
    date: "Date",
    note: "Note",
    optional: "Optional",
    save: "Save entry",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    export: "Export data",
    reset: "Delete all data",
    transactions: "Entries",
    selectedCategory: "Selected category",
    entries: "entries",
    share: "of expenses",
    customFrom: "From",
    customTo: "To",
    invalidRange: "Check the dates: the start must be before the end.",
    invalidAmount: "Enter an amount above zero with up to two decimal places.",
    invalidCategory: "Enter a category of no more than 40 characters.",
    invalidDate: "Check the entry date.",
    invalidEntry: "The entry could not be validated. Check the fields.",
    saveFailed: "The data could not be saved on this device. Check browser storage and available space.",
    storageUnavailable: "Local storage is unavailable. Entries cannot be saved right now.",
    storageInvalid: "Saved data is damaged or belongs to another version. We have left it unchanged to protect your information.",
    privacy: "Your data stays in this browser. It is not sent to your account, analytics, or third parties. Clearing browser data may erase entries — export a backup regularly.",
    confirmDelete: "Delete this entry?",
    confirmReset: "Delete all finance entries from this device? This cannot be undone.",
    resetDone: "All entries deleted.",
    noCategoryEntries: "No entries in this category for the selected period.",
    categoryDetail: "Category expenses",
    amountPlaceholder: "For example, 1250.50",
    categoryPlaceholder: "For example, Groceries",
    notePlaceholder: "A short note",
    invalidDataExport: "Saved data could not be read.",
    exportName: "alifly-finance-backup.json",
    previous: "Previous period",
    current: "Current period",
    saved: "Entry saved.",
    balancePositive: "Remaining",
    balanceNegative: "Expenses exceed income",
    editTitle: "Edit entry",
    newTitle: "New entry",
    emptyChart: "Add expenses to see the chart.",
  },
} as const;

const CATEGORY_COLORS = [
  "#58a700",
  "#2797d8",
  "#e49b27",
  "#9064c6",
  "#df6c87",
  "#258d7a",
  "#7b8795",
  "#b0794a",
  "#5976bc",
  "#9a9f38",
  "#bd5d37",
];

function createEntryId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  } catch {
    // Use the local fallback below when the browser does not expose UUID generation.
  }
  return `entry-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function downloadJson(filename: string, value: unknown): void {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getCurrencyName(currency: CurrencyCode, language: "ru" | "en"): string {
  const names: Record<CurrencyCode, { ru: string; en: string }> = {
    RUB: { ru: "Российский рубль", en: "Russian ruble" },
    KZT: { ru: "Казахстанский тенге", en: "Kazakhstani tenge" },
    USD: { ru: "Доллар США", en: "US dollar" },
    EUR: { ru: "Евро", en: "Euro" },
    GBP: { ru: "Фунт стерлингов", en: "Pound sterling" },
    TRY: { ru: "Турецкая лира", en: "Turkish lira" },
  };
  return names[currency][language];
}

function ChartSegment({
  category,
  amount,
  total,
  offset,
  selected,
  color,
  onSelect,
}: {
  category: string;
  amount: bigint;
  total: bigint;
  offset: number;
  selected: boolean;
  color: string;
  onSelect: () => void;
}) {
  const circumference = 2 * Math.PI * 58;
  const length = Number(amount) / Number(total) * circumference;
  const dashLength = Math.max(0, length - 3);
  const handleKeyDown = (event: KeyboardEvent<SVGCircleElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    }
  };

  return (
    <circle
      className="finance-chart-segment"
      cx="80"
      cy="80"
      r="58"
      fill="none"
      stroke={color}
      strokeWidth={selected ? 25 : 21}
      strokeDasharray={`${dashLength} ${circumference}`}
      strokeDashoffset={-offset}
      transform="rotate(-90 80 80)"
      role="button"
      tabIndex={0}
      aria-label={category}
      aria-pressed={selected}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
    />
  );
}

export default function FinancePage() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const lang = language === "ru" ? "ru" : "en";
  const copy = COPY[lang];
  const [initialLoad] = useState(() => loadFinanceEntries());
  const [entries, setEntries] = useState<FinanceEntry[]>(() => initialLoad.entries);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<EntryKind>("expense");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("RUB");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(() => localDateKey(new Date()));
  const [note, setNote] = useState("");
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>("RUB");
  const [period, setPeriod] = useState<PeriodPreset>("month");
  const [customFrom, setCustomFrom] = useState(() => {
    const now = new Date();
    return localDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [customTo, setCustomTo] = useState(() => localDateKey(new Date()));
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [notice, setNotice] = useState("");

  const storageBlocked = initialLoad.status === "invalid" || initialLoad.status === "unavailable";
  const range = useMemo(
    () => getDateRange(period, new Date(), customFrom, customTo),
    [period, customFrom, customTo],
  );
  const invalidRange = period === "custom" && (!range.from || !range.to);
  const currentEntries = useMemo(
    () => entries.filter((entry) => entry.currency === selectedCurrency && isInDateRange(entry.date, range)),
    [entries, selectedCurrency, range],
  );
  const incomes = currentEntries.filter((entry) => entry.kind === "income");
  const expenses = currentEntries.filter((entry) => entry.kind === "expense");
  const incomeTotal = sumMinorUnits(incomes);
  const expenseTotal = sumMinorUnits(expenses);
  const balance = incomeTotal - expenseTotal;
  const expenseGroups = useMemo(() => groupExpensesByCategory(expenses), [expenses]);
  const categoryTotal = expenseGroups.reduce((sum, group) => sum + group.totalMinor, 0n);
  const selectedGroup = expenseGroups.find((group) => group.category === selectedCategory) ?? null;
  const orderedEntries = [...currentEntries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const resetForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setKind("expense");
    setAmount("");
    setCategory("");
    setDate(localDateKey(new Date()));
    setNote("");
    setFormError("");
  };

  const startEditing = (entry: FinanceEntry) => {
    setEditingId(entry.id);
    setKind(entry.kind);
    setAmount(formatMinorUnitsForInput(entry.amountMinor, entry.currency));
    setCurrency(entry.currency);
    setSelectedCurrency(entry.currency);
    setCategory(entry.category);
    setDate(entry.date);
    setNote(entry.note);
    setFormError("");
    setIsFormOpen(true);
  };

  const persistEntries = (nextEntries: FinanceEntry[]): boolean => {
    const result = saveFinanceEntries(nextEntries);
    if (!result.ok) {
      setStorageError(copy.saveFailed);
      return false;
    }
    setStorageError("");
    setEntries(nextEntries);
    return true;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setNotice("");

    const amountMinor = parseAmountToMinorUnits(amount, currency);
    const trimmedCategory = category.trim();
    if (amountMinor === null) {
      setFormError(copy.invalidAmount);
      return;
    }
    if (!trimmedCategory || trimmedCategory.length > 40) {
      setFormError(copy.invalidCategory);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isValidFinanceEntry({
      id: editingId ?? "pending-entry",
      kind,
      amountMinor,
      currency,
      date,
      category: trimmedCategory,
      note: note.trim(),
    })) {
      setFormError(copy.invalidDate);
      return;
    }

    const record: FinanceEntry = {
      id: editingId ?? createEntryId(),
      kind,
      amountMinor,
      currency,
      date,
      category: trimmedCategory,
      note: note.trim(),
    };
    if (!isValidFinanceEntry(record)) {
      setFormError(copy.invalidEntry);
      return;
    }

    const nextEntries = editingId
      ? entries.map((entry) => entry.id === editingId ? record : entry)
      : [record, ...entries];

    if (persistEntries(nextEntries)) {
      setSelectedCurrency(currency);
      resetForm();
      setNotice(copy.saved);
    }
  };

  const deleteEntry = (id: string) => {
    if (!window.confirm(copy.confirmDelete)) return;
    const nextEntries = entries.filter((entry) => entry.id !== id);
    if (!persistEntries(nextEntries)) return;
    if (selectedCategory && !nextEntries.some((entry) =>
      entry.currency === selectedCurrency &&
      entry.category === selectedCategory &&
      isInDateRange(entry.date, range) &&
      entry.kind === "expense"
    )) {
      setSelectedCategory(null);
    }
  };

  const exportEntries = () => {
    downloadJson("alifly-finance-backup.json", {
      app: "ALIFLY Finance",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      entries,
    });
  };

  const resetAll = () => {
    if (!window.confirm(copy.confirmReset)) return;
    const result = clearFinanceEntries();
    if (!result.ok) {
      setStorageError(copy.saveFailed);
      return;
    }
    setEntries([]);
    setSelectedCategory(null);
    setStorageError("");
    setNotice(copy.resetDone);
  };

  const exportRawData = () => {
    const raw = readRawFinanceData();
    if (!raw) {
      setStorageError(copy.invalidDataExport);
      return;
    }
    downloadJson("alifly-finance-recovery.json", { raw });
  };

  const periodOptions: Array<{ value: PeriodPreset; label: string }> = [
    { value: "week", label: copy.week },
    { value: "month", label: copy.month },
    { value: "year", label: copy.year },
    { value: "all", label: copy.all },
    { value: "custom", label: copy.custom },
  ];

  return (
    <main className="finance-page">
      <div className="finance-shell">
        <header className="finance-header">
          <button type="button" className="finance-back" onClick={() => navigate("/")}>
            <span aria-hidden="true">←</span> {copy.back}
          </button>
          <LanguageSwitcher />
        </header>

        <section className="finance-intro" aria-labelledby="finance-title">
          <p className="finance-eyebrow">ALIFLY · FINANCE</p>
          <h1 id="finance-title">{copy.title}</h1>
          <p>{copy.subtitle}</p>
        </section>

        {initialLoad.status === "invalid" && (
          <section className="finance-notice finance-notice--warning" role="alert">
            <p>{copy.storageInvalid}</p>
            <button type="button" className="finance-button finance-button--quiet" onClick={exportRawData}>
              {copy.export}
            </button>
          </section>
        )}
        {initialLoad.status === "unavailable" && (
          <p className="finance-notice finance-notice--warning" role="alert">{copy.storageUnavailable}</p>
        )}
        {storageError && <p className="finance-notice finance-notice--warning" role="alert">{storageError}</p>}
        {notice && <p className="finance-notice" role="status">{notice}</p>}

        <section className="finance-toolbar" aria-label={copy.period}>
          <div className="finance-filter">
            <label htmlFor="finance-period">{copy.period}</label>
            <select id="finance-period" value={period} onChange={(event) => setPeriod(event.target.value as PeriodPreset)}>
              {periodOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <div className="finance-filter">
            <label htmlFor="finance-currency">{copy.currency}</label>
            <select
              id="finance-currency"
              value={selectedCurrency}
              onChange={(event) => setSelectedCurrency(event.target.value as CurrencyCode)}
            >
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>{code} — {getCurrencyName(code, lang)}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="finance-button finance-button--primary"
            onClick={() => {
              setEditingId(null);
              setKind("expense");
              setAmount("");
              setCurrency(selectedCurrency);
              setCategory("");
              setDate(localDateKey(new Date()));
              setNote("");
              setFormError("");
              setIsFormOpen(true);
            }}
            disabled={storageBlocked}
          >
            <span aria-hidden="true">＋</span> {copy.add}
          </button>
        </section>

        {period === "custom" && (
          <div className="finance-custom-range">
            <label>
              <span>{copy.customFrom}</span>
              <input type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} />
            </label>
            <label>
              <span>{copy.customTo}</span>
              <input type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} />
            </label>
          </div>
        )}
        {invalidRange && <p className="finance-notice finance-notice--warning" role="alert">{copy.invalidRange}</p>}

        <section className="finance-summary" aria-label={copy.current}>
          <article className="finance-summary-item">
            <span>{copy.incomeTotal}</span>
            <strong data-testid="finance-income-total">{formatMinorUnits(incomeTotal, selectedCurrency, lang)}</strong>
          </article>
          <article className="finance-summary-item">
            <span>{copy.expenseTotal}</span>
            <strong data-testid="finance-expense-total">{formatMinorUnits(expenseTotal, selectedCurrency, lang)}</strong>
          </article>
          <article className="finance-summary-item finance-summary-item--balance">
            <span>{copy.balance}</span>
            <strong data-testid="finance-balance">{formatMinorUnits(balance, selectedCurrency, lang)}</strong>
            <small>{balance >= 0n ? copy.balancePositive : copy.balanceNegative}</small>
          </article>
        </section>

        <div className="finance-content-grid">
          <section className="finance-panel finance-chart-panel" aria-labelledby="finance-chart-title">
            <div className="finance-section-heading">
              <div>
                <h2 id="finance-chart-title">{copy.chartTitle}</h2>
                <p>{copy.chartHint}</p>
              </div>
            </div>

            {expenseGroups.length === 0 ? (
              <div className="finance-empty-chart">
                <div className="finance-empty-symbol" aria-hidden="true">◔</div>
                <p>{entries.length === 0 ? copy.emptyChart : copy.noExpenses}</p>
              </div>
            ) : (
              <>
                <div className="finance-chart-layout">
                  <div className="finance-chart-wrap">
                    <svg viewBox="0 0 160 160" className="finance-chart" role="group" aria-label={copy.chartTitle}>
                      <circle cx="80" cy="80" r="58" fill="none" stroke="var(--finance-chart-track)" strokeWidth="21" />
                      {expenseGroups.map((group, index) => {
                        const offset = expenseGroups.slice(0, index).reduce(
                          (sum, previous) => sum + Number(previous.totalMinor) / Number(categoryTotal) * 2 * Math.PI * 58,
                          0,
                        );
                        return (
                          <ChartSegment
                            key={group.category}
                            category={group.category}
                            amount={group.totalMinor}
                            total={categoryTotal}
                            offset={offset}
                            selected={selectedCategory === group.category}
                            color={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                            onSelect={() => setSelectedCategory(group.category)}
                          />
                        );
                      })}
                    </svg>
                    <div className="finance-chart-center">
                      <strong>{formatMinorUnits(categoryTotal, selectedCurrency, lang)}</strong>
                      <span>{copy.expenseTotal}</span>
                    </div>
                  </div>

                  <div className="finance-category-list" aria-label={copy.chartTitle}>
                    {expenseGroups.map((group, index) => {
                      const share = Number(group.totalMinor) / Number(categoryTotal) * 100;
                      return (
                        <button
                          type="button"
                          className={`finance-category-row${selectedCategory === group.category ? " is-selected" : ""}`}
                          key={group.category}
                          onClick={() => setSelectedCategory(group.category)}
                          aria-pressed={selectedCategory === group.category}
                        >
                          <span className="finance-category-dot" style={{ backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }} aria-hidden="true" />
                          <span className="finance-category-name">{group.category}</span>
                          <span className="finance-category-value">
                            <strong>{formatMinorUnits(group.totalMinor, selectedCurrency, lang)}</strong>
                            <small>{share.toFixed(1)}%</small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedGroup && (
                  <section className="finance-category-detail" aria-live="polite">
                    <div>
                      <p className="finance-detail-eyebrow">{copy.selectedCategory}</p>
                      <h3>{selectedGroup.category}</h3>
                    </div>
                    <strong>{formatMinorUnits(selectedGroup.totalMinor, selectedCurrency, lang)}</strong>
                    <p>{(Number(selectedGroup.totalMinor) / Number(categoryTotal) * 100).toFixed(1)}% {copy.share}</p>
                    <h4>{copy.categoryDetail}</h4>
                    {selectedGroup.entries.length === 0 ? (
                      <p>{copy.noCategoryEntries}</p>
                    ) : (
                      <ul className="finance-detail-list">
                        {selectedGroup.entries.map((entry) => (
                          <li key={entry.id}>
                            <span>{entry.date}</span>
                            <strong>{formatMinorUnits(entry.amountMinor, entry.currency, lang)}</strong>
                            {entry.note && <small>{entry.note}</small>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )}
              </>
            )}
          </section>

          <section className="finance-panel finance-entries-panel" aria-labelledby="finance-entries-title">
            <div className="finance-section-heading">
              <div>
                <h2 id="finance-entries-title">{copy.transactions}</h2>
                <p>{orderedEntries.length} {copy.entries}</p>
              </div>
              <button type="button" className="finance-text-button" onClick={exportEntries} disabled={entries.length === 0}>
                {copy.export}
              </button>
            </div>

            {orderedEntries.length === 0 ? (
              <div className="finance-empty-state"><p>{copy.noEntries}</p></div>
            ) : (
              <ul className="finance-entry-list">
                {orderedEntries.map((entry) => (
                  <li className="finance-entry" key={entry.id}>
                    <span className={`finance-entry-mark finance-entry-mark--${entry.kind}`} aria-hidden="true">
                      {entry.kind === "income" ? "+" : "−"}
                    </span>
                    <div className="finance-entry-main">
                      <strong>{entry.category}</strong>
                      <span>{entry.date}{entry.note ? ` · ${entry.note}` : ""}</span>
                    </div>
                    <strong className="finance-entry-amount">
                      {entry.kind === "income" ? "+" : "−"}{formatMinorUnits(entry.amountMinor, entry.currency, lang)}
                    </strong>
                    <div className="finance-entry-actions">
                      <button type="button" onClick={() => startEditing(entry)} aria-label={`${copy.edit}: ${entry.category}`}>
                        {copy.edit}
                      </button>
                      <button type="button" onClick={() => deleteEntry(entry.id)} aria-label={`${copy.delete}: ${entry.category}`}>
                        {copy.delete}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {isFormOpen && (
          <div className="finance-modal-backdrop" role="presentation" onMouseDown={(event) => {
            if (event.target === event.currentTarget) resetForm();
          }}>
            <section className="finance-modal" role="dialog" aria-modal="true" aria-labelledby="finance-form-title">
              <div className="finance-modal-heading">
                <h2 id="finance-form-title">{editingId ? copy.editTitle : copy.newTitle}</h2>
                <button type="button" className="finance-modal-close" onClick={resetForm} aria-label={copy.cancel}>×</button>
              </div>
              <form className="finance-form" onSubmit={handleSubmit}>
                <div className="finance-kind-switch" role="group" aria-label={copy.transactions}>
                  <button type="button" className={kind === "expense" ? "is-active" : ""} onClick={() => setKind("expense")}>{copy.expense}</button>
                  <button type="button" className={kind === "income" ? "is-active" : ""} onClick={() => setKind("income")}>{copy.income}</button>
                </div>

                <label>
                  <span>{copy.amount}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={copy.amountPlaceholder}
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    required
                  />
                </label>

                <label>
                  <span>{copy.currency}</span>
                  <select value={currency} onChange={(event) => setCurrency(event.target.value as CurrencyCode)}>
                    {SUPPORTED_CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}
                  </select>
                </label>

                <label>
                  <span>{copy.category}</span>
                  <input
                    type="text"
                    list="finance-category-suggestions"
                    placeholder={copy.categoryPlaceholder}
                    value={category}
                    maxLength={40}
                    onChange={(event) => setCategory(event.target.value)}
                    required
                  />
                  <datalist id="finance-category-suggestions">
                    {(kind === "expense"
                      ? (lang === "ru" ? EXPENSE_CATEGORY_SUGGESTIONS : ["Groceries", "Housing", "Transport", "Health", "Utilities", "Clothing", "Education", "Travel", "Family", "Charity", "Other"])
                      : (lang === "ru" ? INCOME_CATEGORY_SUGGESTIONS : ["Salary", "Side work", "Business", "Gift", "Debt repayment", "Other"])
                    ).map((item) => <option key={item} value={item} />)}
                  </datalist>
                </label>

                <label>
                  <span>{copy.date}</span>
                  <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
                </label>

                <label className="finance-form-note">
                  <span>{copy.note} <small>{copy.optional}</small></span>
                  <input type="text" maxLength={160} placeholder={copy.notePlaceholder} value={note} onChange={(event) => setNote(event.target.value)} />
                </label>

                {formError && <p className="finance-form-error" role="alert">{formError}</p>}
                <div className="finance-form-actions">
                  <button type="button" className="finance-button finance-button--quiet" onClick={resetForm}>{copy.cancel}</button>
                  <button type="submit" className="finance-button finance-button--primary">{copy.save}</button>
                </div>
              </form>
            </section>
          </div>
        )}

        <footer className="finance-footer">
          <p>{copy.privacy}</p>
          <button type="button" className="finance-text-button finance-danger-link" onClick={resetAll} disabled={storageBlocked || entries.length === 0}>
            {copy.reset}
          </button>
        </footer>
      </div>
    </main>
  );
}
