import { describe, expect, it } from "vitest";
import {
  formatMinorUnits,
  formatMinorUnitsForInput,
  getDateRange,
  groupExpensesByCategory,
  isValidCalendarDate,
  isValidFinanceEntry,
  parseAmountToMinorUnits,
  sumMinorUnits,
  type FinanceEntry,
} from "./domain";

const entry = (overrides: Partial<FinanceEntry> = {}): FinanceEntry => ({
  id: "entry-1",
  kind: "expense",
  amountMinor: 125050,
  currency: "RUB",
  date: "2026-12-31",
  category: "Продукты",
  note: "",
  ...overrides,
});

describe("money parsing", () => {
  it("parses decimal values without floating-point rounding", () => {
    expect(parseAmountToMinorUnits("1250,50", "RUB")).toBe(125050);
    expect(parseAmountToMinorUnits("0.01", "KZT")).toBe(1);
    expect(parseAmountToMinorUnits("17", "USD")).toBe(1700);
  });

  it("rejects zero, negatives, excess precision, invalid text and unsafe amounts", () => {
    for (const value of ["0", "0.00", "-1", "1.001", "1,2,3", "one", "90071992547409.92", "0".repeat(100) + "1"]) {
      expect(parseAmountToMinorUnits(value, "RUB")).toBeNull();
    }
  });

  it("formats exact cents and preserves a negative sub-unit balance", () => {
    expect(formatMinorUnits(125050, "RUB", "ru")).toContain("1 250,50");
    expect(formatMinorUnits(-50, "RUB", "ru")).toContain("0,50");
    expect(formatMinorUnits(-50, "RUB", "ru")).toContain("-");
    expect(formatMinorUnitsForInput(1205, "KZT")).toBe("12.05");
  });
});

describe("date validation and ranges", () => {
  it("accepts real Gregorian dates and rejects impossible dates", () => {
    expect(isValidCalendarDate("2024-02-29")).toBe(true);
    expect(isValidCalendarDate("2025-02-29")).toBe(false);
    expect(isValidCalendarDate("2026-13-01")).toBe(false);
    expect(isValidCalendarDate("0000-01-01")).toBe(false);
    expect(isValidCalendarDate("26-01-01")).toBe(false);
  });

  it("builds Monday-to-Sunday week, month and year ranges", () => {
    const now = new Date(2026, 11, 31, 12, 0, 0);
    expect(getDateRange("week", now)).toEqual({ from: "2026-12-28", to: "2027-01-03" });
    expect(getDateRange("month", now)).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(getDateRange("year", now)).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(getDateRange("all", now)).toEqual({ from: null, to: null });
  });

  it("rejects reversed custom ranges", () => {
    expect(getDateRange("custom", new Date(), "2026-12-31", "2026-12-01")).toEqual({ from: null, to: null });
  });
});

describe("finance entry model", () => {
  it("validates a well-formed record and rejects an invalid amount", () => {
    expect(isValidFinanceEntry(entry())).toBe(true);
    expect(isValidFinanceEntry(entry({ amountMinor: 0 }))).toBe(false);
    expect(isValidFinanceEntry(entry({ date: "2026-02-30" }))).toBe(false);
    expect(isValidFinanceEntry(entry({ category: " ".repeat(2) }))).toBe(false);
    expect(isValidFinanceEntry(entry({ category: "x".repeat(41) }))).toBe(false);
  });

  it("sums and groups only expenses with exact integer arithmetic", () => {
    const entries = [
      entry({ id: "a", amountMinor: 100 }),
      entry({ id: "b", amountMinor: 200 }),
      entry({ id: "c", amountMinor: 75, category: "Транспорт" }),
      entry({ id: "d", kind: "income", amountMinor: 10000 }),
    ];
    expect(sumMinorUnits(entries)).toBe(10375n);
    const groups = groupExpensesByCategory(entries);
    expect(groups.map((group) => [group.category, group.totalMinor])).toEqual([
      ["Продукты", 300n],
      ["Транспорт", 75n],
    ]);
  });
});
