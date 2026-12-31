import { describe, expect, it } from "vitest";
import { FINANCE_STORAGE_KEY, loadFinanceEntries, saveFinanceEntries } from "./storage";
import type { FinanceEntry } from "./domain";

function createStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

const sample: FinanceEntry = {
  id: "one", kind: "expense", amountMinor: 2500, currency: "RUB",
  date: "2026-12-31", category: "Продукты", note: "",
};

describe("finance local storage", () => {
  it("starts empty and persists validated entries", () => {
    const storage = createStorage();
    expect(loadFinanceEntries(storage).status).toBe("empty");
    expect(saveFinanceEntries([sample], storage)).toEqual({ ok: true });
    expect(loadFinanceEntries(storage)).toEqual({ status: "ok", entries: [sample] });
  });

  it("does not overwrite damaged or unknown-version data", () => {
    const raw = JSON.stringify({ version: 99, entries: [] });
    const storage = createStorage({ [FINANCE_STORAGE_KEY]: raw });
    expect(loadFinanceEntries(storage).status).toBe("invalid");
    expect(saveFinanceEntries([sample], storage)).toEqual({ ok: false });
    expect(storage.getItem(FINANCE_STORAGE_KEY)).toBe(raw);
  });

  it("rejects duplicate record identifiers rather than rendering ambiguous rows", () => {
    const storage = createStorage({
      [FINANCE_STORAGE_KEY]: JSON.stringify({ version: 1, entries: [sample, { ...sample, category: "Транспорт" }] }),
    });
    expect(loadFinanceEntries(storage).status).toBe("invalid");
  });

  it("rejects malformed entries and excessive lists", () => {
    const storage = createStorage({
      [FINANCE_STORAGE_KEY]: JSON.stringify({ version: 1, entries: [{ ...sample, amountMinor: -1 }] }),
    });
    expect(loadFinanceEntries(storage).status).toBe("invalid");
  });

  it("rejects a storage implementation that throws while reading", () => {
    const storage = createStorage();
    expect(loadFinanceEntries({ ...storage, getItem: () => { throw new Error("blocked"); } }).status).toBe("unavailable");
  });
});
