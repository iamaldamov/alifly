import { describe, expect, it } from "vitest";
import {
  QADA_PRAYERS,
  addQadaEntry,
  adjustRemainingEstimate,
  createQadaState,
  deleteQadaEntry,
  getCompletedForPrayer,
  getCompletedInPeriod,
  getPlanEstimate,
  getRemainingCounts,
  getRemainingForPrayer,
  getTotalCompleted,
  getTotalRemaining,
  isValidQadaDate,
  isValidQadaState,
  serializeQadaState,
  updateQadaEntry,
  updateQadaPlan,
  type QadaCounts,
  type QadaState,
} from "./domain";

const counts: QadaCounts = {
  fajr: 12,
  dhuhr: 10,
  asr: 9,
  maghrib: 8,
  isha: 7,
};

function stateFrom(countOverrides: Partial<QadaCounts> = {}): QadaState {
  const result = createQadaState(
    { ...counts, ...countOverrides },
    "2026-01-01",
  );
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

describe("qada date validation", () => {
  it("accepts valid Gregorian dates and leap days", () => {
    expect(isValidQadaDate("2024-02-29")).toBe(true);
    expect(isValidQadaDate("2000-02-29")).toBe(true);
    expect(isValidQadaDate("2026-12-31")).toBe(true);
  });

  it("rejects normalized, impossible, and non-canonical dates", () => {
    for (const date of [
      "2026-02-29",
      "1900-02-29",
      "2026-04-31",
      "2026-13-01",
      "2026-00-10",
      "0000-01-01",
      "26-01-01",
      "2026-1-01",
      "2026-01-1",
      "",
    ]) {
      expect(isValidQadaDate(date), date).toBe(false);
    }
  });
});

describe("qada initial estimate and ledger", () => {
  it("creates an explicit estimate only after the user supplies all five counts", () => {
    const created = createQadaState(counts, "2026-01-01");
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(created.state.initialEstimates).toEqual(counts);
    expect(created.state.entries).toEqual([]);
    expect(created.state.adjustments).toEqual([]);
    expect(created.state.plan).toEqual({ enabled: false, dailyTarget: null });
    expect(getRemainingCounts(created.state)).toEqual(counts);
  });

  it("rejects negative, fractional, unsafe, and excessive starting estimates", () => {
    expect(createQadaState({ ...counts, fajr: -1 }, "2026-01-01")).toEqual({
      ok: false,
      reason: "invalid-estimate",
    });
    expect(createQadaState({ ...counts, fajr: 1.5 }, "2026-01-01").ok).toBe(false);
    expect(createQadaState({ ...counts, fajr: 1_000_001 }, "2026-01-01").ok).toBe(false);
    expect(createQadaState(counts, "2026-02-30")).toEqual({
      ok: false,
      reason: "invalid-date",
    });
  });

  it("keeps all five prayer balances independent", () => {
    const state = stateFrom();
    const result = addQadaEntry(state, {
      id: "entry-1",
      prayer: "fajr",
      quantity: 3,
      completedOn: "2026-01-02",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(getRemainingForPrayer(result.state, "fajr")).toBe(9);
    expect(getRemainingForPrayer(result.state, "dhuhr")).toBe(10);
    expect(getRemainingForPrayer(result.state, "asr")).toBe(9);
    expect(getRemainingForPrayer(result.state, "maghrib")).toBe(8);
    expect(getRemainingForPrayer(result.state, "isha")).toBe(7);
    expect(getTotalRemaining(result.state)).toBe(43);
  });

  it("adds a dated completion entry and supports editing and removing it", () => {
    const state = stateFrom();
    const added = addQadaEntry(state, {
      id: "entry-1",
      prayer: "dhuhr",
      quantity: 2,
      completedOn: "2026-01-04",
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    expect(getCompletedForPrayer(added.state, "dhuhr")).toBe(2);
    expect(getTotalCompleted(added.state)).toBe(2);

    const edited = updateQadaEntry(added.state, "entry-1", {
      prayer: "asr",
      quantity: 4,
      completedOn: "2026-01-05",
    });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    expect(getCompletedForPrayer(edited.state, "dhuhr")).toBe(0);
    expect(getCompletedForPrayer(edited.state, "asr")).toBe(4);
    expect(edited.state.entries[0].completedOn).toBe("2026-01-05");

    const removed = deleteQadaEntry(edited.state, "entry-1");
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    expect(removed.state.entries).toEqual([]);
    expect(getTotalRemaining(removed.state)).toBe(getTotalRemaining(state));
  });

  it("does not shift user-entered calendar dates into another timezone", () => {
    const result = addQadaEntry(stateFrom(), {
      id: "entry-1",
      prayer: "isha",
      quantity: 1,
      completedOn: "2026-01-02",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const serialized = serializeQadaState(result.state);
    expect(serialized).toContain('"completedOn": "2026-01-02"');
    expect(serialized).not.toContain("Z");
  });

  it("rejects completion entries before the tracking start date", () => {
    expect(addQadaEntry(stateFrom(), {
      id: "entry-1",
      prayer: "fajr",
      quantity: 1,
      completedOn: "2025-12-31",
    })).toEqual({ ok: false, reason: "date-before-start" });
  });

  it("rejects invalid quantities, dates, and duplicate identifiers", () => {
    const state = stateFrom();
    expect(addQadaEntry(state, {
      id: "entry-1", prayer: "fajr", quantity: 0, completedOn: "2026-01-02",
    })).toEqual({ ok: false, reason: "invalid-quantity" });
    expect(addQadaEntry(state, {
      id: "entry-1", prayer: "fajr", quantity: 1.5, completedOn: "2026-01-02",
    })).toEqual({ ok: false, reason: "invalid-quantity" });
    expect(addQadaEntry(state, {
      id: "entry-1", prayer: "fajr", quantity: 1, completedOn: "2026-02-30",
    })).toEqual({ ok: false, reason: "invalid-date" });

    const added = addQadaEntry(state, {
      id: "entry-1", prayer: "fajr", quantity: 1, completedOn: "2026-01-02",
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(addQadaEntry(added.state, {
      id: "entry-1", prayer: "isha", quantity: 1, completedOn: "2026-01-02",
    })).toEqual({ ok: false, reason: "duplicate-id" });
  });

  it("allows an estimate correction without deleting completion history", () => {
    const added = addQadaEntry(stateFrom(), {
      id: "entry-1", prayer: "fajr", quantity: 3, completedOn: "2026-01-02",
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    const adjusted = adjustRemainingEstimate(
      added.state,
      "fajr",
      20,
      "adjust-1",
      "2026-01-03",
    );
    expect(adjusted.ok).toBe(true);
    if (!adjusted.ok) return;

    expect(getRemainingForPrayer(adjusted.state, "fajr")).toBe(20);
    expect(adjusted.state.entries).toHaveLength(1);
    expect(adjusted.state.adjustments).toEqual([
      { id: "adjust-1", prayer: "fajr", delta: 11, recordedOn: "2026-01-03" },
    ]);
  });

  it("does not add an adjustment when the requested balance is unchanged", () => {
    const state = stateFrom();
    const adjusted = adjustRemainingEstimate(state, "fajr", 12, "adjust-1", "2026-01-01");
    expect(adjusted.ok).toBe(true);
    if (!adjusted.ok) return;
    expect(adjusted.state.adjustments).toEqual([]);
  });

  it("clamps the remaining estimate at zero, never below zero", () => {
    const added = addQadaEntry(stateFrom({ fajr: 1 }), {
      id: "entry-1", prayer: "fajr", quantity: 4, completedOn: "2026-01-02",
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(getRemainingForPrayer(added.state, "fajr")).toBe(0);
    expect(getTotalRemaining(added.state)).toBe(34);
  });

  it("uses only the five obligatory prayers in the default model", () => {
    expect(QADA_PRAYERS).toEqual(["fajr", "dhuhr", "asr", "maghrib", "isha"]);
  });
});

describe("personal pace estimate", () => {
  it("does not create or enable a plan unless the user chooses one", () => {
    expect(getPlanEstimate(stateFrom(), "2026-01-01")).toBeNull();
  });

  it("estimates duration and date only from the user's selected daily target", () => {
    const enabled = updateQadaPlan(stateFrom(), true, 5);
    expect(enabled.ok).toBe(true);
    if (!enabled.ok) return;

    expect(getPlanEstimate(enabled.state, "2026-01-01")).toEqual({
      remaining: 46,
      dailyTarget: 5,
      days: 10,
      estimatedDate: "2026-01-11",
    });
  });

  it("calculates plan dates correctly across Gregorian years below 100", () => {
    const created = createQadaState(
      { fajr: 2, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      "0099-12-31",
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const enabled = updateQadaPlan(created.state, true, 1);
    expect(enabled.ok).toBe(true);
    if (!enabled.ok) return;

    expect(getPlanEstimate(enabled.state, "0099-12-31")).toEqual({
      remaining: 2,
      dailyTarget: 1,
      days: 2,
      estimatedDate: "0100-01-02",
    });
  });

  it("can pause a plan without deleting history or the chosen target", () => {
    const enabled = updateQadaPlan(stateFrom(), true, 3);
    expect(enabled.ok).toBe(true);
    if (!enabled.ok) return;
    const added = addQadaEntry(enabled.state, {
      id: "entry-1", prayer: "fajr", quantity: 1, completedOn: "2026-01-02",
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    const paused = updateQadaPlan(added.state, false, 3);
    expect(paused.ok).toBe(true);
    if (!paused.ok) return;
    expect(paused.state.entries).toHaveLength(1);
    expect(paused.state.plan).toEqual({ enabled: false, dailyTarget: 3 });
    expect(getPlanEstimate(paused.state, "2026-01-03")).toBeNull();
  });

  it("rejects invalid targets and refuses a running plan without a target", () => {
    const state = stateFrom();
    expect(updateQadaPlan(state, true, null)).toEqual({ ok: false, reason: "invalid-plan" });
    expect(updateQadaPlan(state, true, 0)).toEqual({ ok: false, reason: "invalid-plan" });
    expect(updateQadaPlan(state, true, 1.5)).toEqual({ ok: false, reason: "invalid-plan" });
    expect(updateQadaPlan(state, true, 1_001)).toEqual({ ok: false, reason: "invalid-plan" });
  });
});

describe("history periods and state validation", () => {
  it("counts entries for all, 7-day, 30-day, and current-month periods", () => {
    let state = stateFrom();
    const entries = [
      { id: "e1", prayer: "fajr" as const, quantity: 2, completedOn: "2026-01-03" },
      { id: "e2", prayer: "dhuhr" as const, quantity: 3, completedOn: "2026-01-25" },
      { id: "e3", prayer: "asr" as const, quantity: 4, completedOn: "2026-02-02" },
      { id: "e4", prayer: "isha" as const, quantity: 5, completedOn: "2025-12-31" },
    ];
    for (const entry of entries.slice(0, 3)) {
      const result = addQadaEntry(state, entry);
      expect(result.ok).toBe(true);
      if (result.ok) state = result.state;
    }

    expect(getCompletedInPeriod(state, "all", "2026-02-04")).toBe(9);
    expect(getCompletedInPeriod(state, "7-days", "2026-02-04")).toBe(4);
    expect(getCompletedInPeriod(state, "30-days", "2026-02-04")).toBe(7);
    expect(getCompletedInPeriod(state, "this-month", "2026-02-04")).toBe(4);
  });

  it("rejects corrupted or unsupported local storage state", () => {
    const state = stateFrom();
    expect(isValidQadaState(state)).toBe(true);
    expect(isValidQadaState({ ...state, version: 2 })).toBe(false);
    expect(isValidQadaState({ ...state, entries: [{ ...state.entries, id: "" }] })).toBe(false);
    expect(isValidQadaState({ ...state, plan: { enabled: true, dailyTarget: null } })).toBe(false);
  });
});
