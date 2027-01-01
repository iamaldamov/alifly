export const SUPPORTED_CURRENCIES = ["RUB", "KZT", "USD", "EUR", "GBP", "TRY"] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];
export type EntryKind = "income" | "expense";
export type PeriodPreset = "week" | "month" | "year" | "all" | "custom";

export type FinanceEntry = {
  id: string;
  kind: EntryKind;
  amountMinor: number;
  currency: CurrencyCode;
  date: string;
  category: string;
  note: string;
};

export type DateRange = { from: string | null; to: string | null };

const CURRENCY_FRACTION_DIGITS: Record<CurrencyCode, number> = {
  RUB: 2, KZT: 2, USD: 2, EUR: 2, GBP: 2, TRY: 2,
};

export const EXPENSE_CATEGORY_SUGGESTIONS = [
  "Продукты", "Жильё", "Транспорт", "Здоровье", "Связь и интернет",
  "Одежда", "Образование", "Путешествия", "Семья", "Благотворительность", "Другое",
] as const;

export const INCOME_CATEGORY_SUGGESTIONS = [
  "Зарплата", "Подработка", "Бизнес", "Подарок", "Возврат долга", "Другое",
] as const;

export function parseAmountToMinorUnits(input: string, currency: CurrencyCode): number | null {
  const digits = CURRENCY_FRACTION_DIGITS[currency];
  const normalized = input.trim().replace(",", ".");
  if (!normalized || normalized.length > 24 || !/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [wholePart, fractionPart = ""] = normalized.split(".");
  try {
    const minor = BigInt(wholePart) * (10n ** BigInt(digits)) +
      BigInt((fractionPart + "0".repeat(digits)).slice(0, digits));
    if (minor <= 0n || minor > BigInt(Number.MAX_SAFE_INTEGER)) return null;
    return Number(minor);
  } catch {
    return null;
  }
}

export function formatMinorUnits(
  amountMinor: number | bigint,
  currency: CurrencyCode,
  language: "ru" | "en" = "ru",
): string {
  const amount = typeof amountMinor === "bigint" ? amountMinor : BigInt(amountMinor);
  const negative = amount < 0n;
  const absolute = negative ? -amount : amount;
  const digits = CURRENCY_FRACTION_DIGITS[currency];
  const scale = 10n ** BigInt(digits);
  const whole = absolute / scale;
  const fraction = (absolute % scale).toString().padStart(digits, "0");
  const locale = language === "ru" ? "ru-RU" : "en-US";
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits,
  });
  const parts = formatter.formatToParts(negative ? -(whole === 0n ? 1n : whole) : whole);
  const zeroInteger = formatter.formatToParts(0n).find((part) => part.type === "integer")?.value ?? "0";
  return parts.map((part) => {
    if (part.type === "fraction") return fraction;
    if (negative && whole === 0n && part.type === "integer") return zeroInteger;
    return part.value;
  }).join("");
}

export function formatMinorUnitsForInput(amountMinor: number, currency: CurrencyCode): string {
  const digits = CURRENCY_FRACTION_DIGITS[currency];
  const scale = 10 ** digits;
  const whole = Math.floor(amountMinor / scale);
  const fraction = String(amountMinor % scale).padStart(digits, "0");
  return digits > 0 ? `${whole}.${fraction}` : String(whole);
}

export function isValidCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1) return false;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
export function localDateKey(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function isValidFinanceEntry(value: unknown): value is FinanceEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === "string" && entry.id.length > 0 && entry.id.length <= 100 &&
    (entry.kind === "income" || entry.kind === "expense") &&
    typeof entry.amountMinor === "number" && Number.isSafeInteger(entry.amountMinor) && entry.amountMinor > 0 &&
    typeof entry.currency === "string" && (SUPPORTED_CURRENCIES as readonly string[]).includes(entry.currency) &&
    isValidCalendarDate(entry.date) &&
    typeof entry.category === "string" && entry.category.length <= 40 && entry.category.trim().length > 0 &&
    typeof entry.note === "string" && entry.note.length <= 160;
}

export function getDateRange(
  preset: PeriodPreset,
  now = new Date(),
  customFrom = "",
  customTo = "",
): DateRange {
  if (preset === "all") return { from: null, to: null };
  if (preset === "custom") {
    return isValidCalendarDate(customFrom) && isValidCalendarDate(customTo) && customFrom <= customTo
      ? { from: customFrom, to: customTo }
      : { from: null, to: null };
  }

  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  if (preset === "week") {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    end.setTime(start.getTime());
    end.setDate(end.getDate() + 6);
  } else if (preset === "month") {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
  } else if (preset === "year") {
    start.setMonth(0, 1);
    end.setMonth(11, 31);
  }
  return { from: localDateKey(start), to: localDateKey(end) };
}

export function isInDateRange(date: string, range: DateRange): boolean {
  return !(range.from && date < range.from) && !(range.to && date > range.to);
}

export function sumMinorUnits(entries: readonly FinanceEntry[]): bigint {
  return entries.reduce((sum, entry) => sum + BigInt(entry.amountMinor), 0n);
}

export function groupExpensesByCategory(
  entries: readonly FinanceEntry[],
): Array<{ category: string; totalMinor: bigint; entries: FinanceEntry[] }> {
  const groups = new Map<string, { category: string; totalMinor: bigint; entries: FinanceEntry[] }>();
  for (const entry of entries) {
    if (entry.kind !== "expense") continue;
    const group = groups.get(entry.category);
    if (group) {
      group.totalMinor += BigInt(entry.amountMinor);
      group.entries.push(entry);
    } else {
      groups.set(entry.category, { category: entry.category, totalMinor: BigInt(entry.amountMinor), entries: [entry] });
    }
  }
  return [...groups.values()].sort((a, b) =>
    a.totalMinor === b.totalMinor ? a.category.localeCompare(b.category) : a.totalMinor > b.totalMinor ? -1 : 1,
  );
}
