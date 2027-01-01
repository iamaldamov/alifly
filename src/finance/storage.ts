import { isValidFinanceEntry, type FinanceEntry } from "./domain";

export const FINANCE_STORAGE_KEY = "alifly-finance-v1";
export const FINANCE_SCHEMA_VERSION = 1;

export type FinanceLoadResult =
  | { status: "ok"; entries: FinanceEntry[] }
  | { status: "empty"; entries: [] }
  | { status: "invalid"; entries: [] }
  | { status: "unavailable"; entries: [] };

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function isValidEntryList(entries: unknown[]): entries is FinanceEntry[] {
  return entries.length <= 20000 &&
    entries.every(isValidFinanceEntry) &&
    new Set(entries.map((entry) => (entry as FinanceEntry).id)).size === entries.length;
}

function getStorage(storage?: StorageLike): StorageLike | undefined {
  if (storage) return storage;
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function loadFinanceEntries(storage?: StorageLike): FinanceLoadResult {
  const source = getStorage(storage);
  if (!source) return { status: "unavailable", entries: [] };

  let raw: string | null;
  try {
    raw = source.getItem(FINANCE_STORAGE_KEY);
  } catch {
    return { status: "unavailable", entries: [] };
  }
  if (raw === null) return { status: "empty", entries: [] };

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { status: "invalid", entries: [] };
    const data = parsed as Record<string, unknown>;
    if (data.version !== FINANCE_SCHEMA_VERSION || !Array.isArray(data.entries) || !isValidEntryList(data.entries)) {
      return { status: "invalid", entries: [] };
    }
    return { status: "ok", entries: data.entries as FinanceEntry[] };
  } catch {
    return { status: "invalid", entries: [] };
  }
}

export function saveFinanceEntries(
  entries: readonly FinanceEntry[],
  storage?: StorageLike,
): { ok: true } | { ok: false } {
  const destination = getStorage(storage);
  if (!destination || !isValidEntryList([...entries])) return { ok: false };
  const existing = loadFinanceEntries(destination);
  if (existing.status === "invalid" || existing.status === "unavailable") return { ok: false };
  try {
    destination.setItem(FINANCE_STORAGE_KEY, JSON.stringify({ version: FINANCE_SCHEMA_VERSION, entries }));
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function readRawFinanceData(storage?: StorageLike): string | null {
  const source = getStorage(storage);
  if (!source) return null;
  try { return source.getItem(FINANCE_STORAGE_KEY); } catch { return null; }
}

export function clearFinanceEntries(storage?: StorageLike): { ok: true } | { ok: false } {
  const destination = getStorage(storage);
  if (!destination) return { ok: false };
  try { destination.removeItem(FINANCE_STORAGE_KEY); return { ok: true }; } catch { return { ok: false }; }
}
