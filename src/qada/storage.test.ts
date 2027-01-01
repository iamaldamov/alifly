import { describe, expect, it } from "vitest";
import { createQadaState, type QadaCounts } from "./domain";
import { QADA_STORAGE_KEY, readQadaState, removeQadaState, saveQadaState } from "./storage";

class MemoryStorage {
  private values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

const counts: QadaCounts = {
  fajr: 12,
  dhuhr: 10,
  asr: 9,
  maghrib: 8,
  isha: 7,
};

describe("qada local storage", () => {
  it("does not create data before a user saves an estimate", () => {
    const storage = new MemoryStorage();
    expect(readQadaState(storage)).toEqual({ status: "empty", state: null });
    expect(storage.getItem(QADA_STORAGE_KEY)).toBeNull();
  });

  it("saves and restores only a valid versioned local state", () => {
    const storage = new MemoryStorage();
    const created = createQadaState(counts, "2026-01-01");
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(saveQadaState(created.state, storage)).toBe(true);
    expect(readQadaState(storage)).toEqual({ status: "loaded", state: created.state });
  });

  it("does not silently overwrite malformed or unknown-version data", () => {
    const storage = new MemoryStorage();
    storage.setItem(QADA_STORAGE_KEY, JSON.stringify({ version: 99 }));
    expect(readQadaState(storage)).toEqual({ status: "invalid", state: null });
    expect(storage.getItem(QADA_STORAGE_KEY)).toBe(JSON.stringify({ version: 99 }));
  });

  it("does not save a malformed state", () => {
    const storage = new MemoryStorage();
    expect(saveQadaState({ version: 2 } as never, storage)).toBe(false);
    expect(storage.getItem(QADA_STORAGE_KEY)).toBeNull();
  });

  it("removes local data only when explicitly requested", () => {
    const storage = new MemoryStorage();
    storage.setItem(QADA_STORAGE_KEY, "data");
    expect(removeQadaState(storage)).toBe(true);
    expect(storage.getItem(QADA_STORAGE_KEY)).toBeNull();
  });
});
