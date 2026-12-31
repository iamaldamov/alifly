export const QADA_PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

export type QadaPrayer = (typeof QADA_PRAYERS)[number];
export type QadaCounts = Record<QadaPrayer, number>;

export interface QadaEntry {
  id: string;
  prayer: QadaPrayer;
  quantity: number;
  /** A calendar date selected by the user; intentionally stored without a timezone. */
  completedOn: string;
}

export interface QadaEstimateAdjustment {
  id: string;
  prayer: QadaPrayer;
  /** Signed difference from the previous outstanding estimate. */
  delta: number;
  recordedOn: string;
}

export interface QadaPlan {
  enabled: boolean;
  /** User-selected total number of qada prayers per day, not a per-prayer prescription. */
  dailyTarget: number | null;
}

export interface QadaState {
  version: 1;
  startedOn: string;
  initialEstimates: QadaCounts;
  adjustments: QadaEstimateAdjustment[];
  entries: QadaEntry[];
  plan: QadaPlan;
}

export type QadaMutationError =
  | "invalid-state"
  | "invalid-prayer"
  | "invalid-quantity"
  | "invalid-date"
  | "date-before-start"
  | "duplicate-id"
  | "invalid-estimate"
  | "invalid-plan";

export type QadaMutationResult =
  | { ok: true; state: QadaState }
  | { ok: false; reason: QadaMutationError };

export type QadaPeriod = "all" | "7-days" | "30-days" | "this-month";

export const MAX_ESTIMATE = 1_000_000;
export const MAX_ENTRY_QUANTITY = 10_000;
export const MAX_DAILY_TARGET = 1_000;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const VALID_PRAYERS = new Set<string>(QADA_PRAYERS);

export function isValidQadaDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;

  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [
    31, leap ? 29 : 28, 31, 30, 31, 30,
    31, 31, 30, 31, 30, 31,
  ][month - 1];
  return day <= days;
}

export function isQadaPrayer(value: unknown): value is QadaPrayer {
  return typeof value === "string" && VALID_PRAYERS.has(value);
}

export function isValidQadaCounts(value: unknown): value is QadaCounts {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const counts = value as Record<string, unknown>;
  return QADA_PRAYERS.every((prayer) =>
    Number.isSafeInteger(counts[prayer]) &&
    Number(counts[prayer]) >= 0 &&
    Number(counts[prayer]) <= MAX_ESTIMATE
  );
}

export function createQadaState(
  initialEstimates: QadaCounts,
  startedOn: string,
): QadaMutationResult {
  if (!isValidQadaCounts(initialEstimates)) {
    return { ok: false, reason: "invalid-estimate" };
  }
  if (!isValidQadaDate(startedOn)) {
    return { ok: false, reason: "invalid-date" };
  }

  return {
    ok: true,
    state: {
      version: 1,
      startedOn,
      initialEstimates: { ...initialEstimates },
      adjustments: [],
      entries: [],
      plan: { enabled: false, dailyTarget: null },
    },
  };
}

export function isValidQadaState(value: unknown): value is QadaState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const state = value as Record<string, unknown>;
  if (state.version !== 1 || !isValidQadaDate(state.startedOn)) return false;
  if (!isValidQadaCounts(state.initialEstimates)) return false;
  if (!Array.isArray(state.adjustments) || !Array.isArray(state.entries)) return false;

  const ids = new Set<string>();
  for (const raw of state.adjustments) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
    const adjustment = raw as Record<string, unknown>;
    if (
      typeof adjustment.id !== "string" || !adjustment.id.trim() ||
      ids.has(adjustment.id) ||
      !isQadaPrayer(adjustment.prayer) ||
      !Number.isSafeInteger(adjustment.delta) ||
      Math.abs(Number(adjustment.delta)) > MAX_ESTIMATE ||
      !isValidQadaDate(adjustment.recordedOn) ||
      adjustment.recordedOn < state.startedOn
    ) return false;
    ids.add(adjustment.id);
  }

  for (const raw of state.entries) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
    const entry = raw as Record<string, unknown>;
    if (
      typeof entry.id !== "string" || !entry.id.trim() ||
      ids.has(entry.id) ||
      !isQadaPrayer(entry.prayer) ||
      !Number.isSafeInteger(entry.quantity) ||
      Number(entry.quantity) < 1 ||
      Number(entry.quantity) > MAX_ENTRY_QUANTITY ||
      !isValidQadaDate(entry.completedOn) ||
      entry.completedOn < state.startedOn
    ) return false;
    ids.add(entry.id);
  }

  if (!state.plan || typeof state.plan !== "object" || Array.isArray(state.plan)) return false;
  const plan = state.plan as Record<string, unknown>;
  if (typeof plan.enabled !== "boolean") return false;
  if (plan.dailyTarget !== null && (
    !Number.isSafeInteger(plan.dailyTarget) ||
    Number(plan.dailyTarget) < 1 ||
    Number(plan.dailyTarget) > MAX_DAILY_TARGET
  )) return false;
  if (plan.enabled && plan.dailyTarget === null) return false;

  return true;
}

export function getCompletedForPrayer(state: QadaState, prayer: QadaPrayer): number {
  return state.entries
    .filter((entry) => entry.prayer === prayer)
    .reduce((sum, entry) => sum + entry.quantity, 0);
}

export function getRemainingForPrayer(state: QadaState, prayer: QadaPrayer): number {
  const corrections = state.adjustments
    .filter((adjustment) => adjustment.prayer === prayer)
    .reduce((sum, adjustment) => sum + adjustment.delta, 0);

  return Math.max(
    0,
    state.initialEstimates[prayer] + corrections - getCompletedForPrayer(state, prayer),
  );
}

export function getRemainingCounts(state: QadaState): QadaCounts {
  return {
    fajr: getRemainingForPrayer(state, "fajr"),
    dhuhr: getRemainingForPrayer(state, "dhuhr"),
    asr: getRemainingForPrayer(state, "asr"),
    maghrib: getRemainingForPrayer(state, "maghrib"),
    isha: getRemainingForPrayer(state, "isha"),
  };
}

export function getTotalRemaining(state: QadaState): number {
  return QADA_PRAYERS.reduce((sum, prayer) => sum + getRemainingForPrayer(state, prayer), 0);
}

export function getTotalCompleted(state: QadaState): number {
  return state.entries.reduce((sum, entry) => sum + entry.quantity, 0);
}

export function adjustRemainingEstimate(
  state: QadaState,
  prayer: QadaPrayer,
  nextRemaining: number,
  id: string,
  recordedOn: string,
): QadaMutationResult {
  if (!isValidQadaState(state)) return { ok: false, reason: "invalid-state" };
  if (!isQadaPrayer(prayer)) return { ok: false, reason: "invalid-prayer" };
  if (!Number.isSafeInteger(nextRemaining) || nextRemaining < 0 || nextRemaining > MAX_ESTIMATE) {
    return { ok: false, reason: "invalid-estimate" };
  }
  if (!isValidQadaDate(recordedOn)) return { ok: false, reason: "invalid-date" };
  if (recordedOn < state.startedOn) return { ok: false, reason: "date-before-start" };
  if (!id.trim() || [...state.entries, ...state.adjustments].some((item) => item.id === id)) {
    return { ok: false, reason: "duplicate-id" };
  }

  const delta = nextRemaining - getRemainingForPrayer(state, prayer);
  if (delta === 0) return { ok: true, state };

  return {
    ok: true,
    state: {
      ...state,
      adjustments: [...state.adjustments, { id, prayer, delta, recordedOn }],
    },
  };
}

export function addQadaEntry(
  state: QadaState,
  entry: QadaEntry,
): QadaMutationResult {
  if (!isValidQadaState(state)) return { ok: false, reason: "invalid-state" };
  if (!entry || !isQadaPrayer(entry.prayer)) return { ok: false, reason: "invalid-prayer" };
  if (
    !Number.isSafeInteger(entry.quantity) ||
    entry.quantity < 1 ||
    entry.quantity > MAX_ENTRY_QUANTITY
  ) return { ok: false, reason: "invalid-quantity" };
  if (!isValidQadaDate(entry.completedOn)) return { ok: false, reason: "invalid-date" };
  if (entry.completedOn < state.startedOn) return { ok: false, reason: "date-before-start" };
  if (!entry.id.trim() || [...state.entries, ...state.adjustments].some((item) => item.id === entry.id)) {
    return { ok: false, reason: "duplicate-id" };
  }

  return {
    ok: true,
    state: { ...state, entries: [...state.entries, { ...entry }] },
  };
}

export function updateQadaEntry(
  state: QadaState,
  entryId: string,
  changes: Pick<QadaEntry, "prayer" | "quantity" | "completedOn">,
): QadaMutationResult {
  if (!isValidQadaState(state)) return { ok: false, reason: "invalid-state" };
  const existing = state.entries.find((entry) => entry.id === entryId);
  if (!existing) return { ok: false, reason: "invalid-state" };
  if (!isQadaPrayer(changes.prayer)) return { ok: false, reason: "invalid-prayer" };
  if (
    !Number.isSafeInteger(changes.quantity) ||
    changes.quantity < 1 ||
    changes.quantity > MAX_ENTRY_QUANTITY
  ) return { ok: false, reason: "invalid-quantity" };
  if (!isValidQadaDate(changes.completedOn)) return { ok: false, reason: "invalid-date" };
  if (changes.completedOn < state.startedOn) return { ok: false, reason: "date-before-start" };

  return {
    ok: true,
    state: {
      ...state,
      entries: state.entries.map((entry) =>
        entry.id === entryId ? { ...entry, ...changes } : entry
      ),
    },
  };
}

export function deleteQadaEntry(state: QadaState, entryId: string): QadaMutationResult {
  if (!isValidQadaState(state)) return { ok: false, reason: "invalid-state" };
  if (!state.entries.some((entry) => entry.id === entryId)) {
    return { ok: false, reason: "invalid-state" };
  }
  return {
    ok: true,
    state: { ...state, entries: state.entries.filter((entry) => entry.id !== entryId) },
  };
}

export function updateQadaPlan(
  state: QadaState,
  enabled: boolean,
  dailyTarget: number | null,
): QadaMutationResult {
  if (!isValidQadaState(state)) return { ok: false, reason: "invalid-state" };
  if (typeof enabled !== "boolean") return { ok: false, reason: "invalid-plan" };
  if (dailyTarget !== null && (
    !Number.isSafeInteger(dailyTarget) ||
    dailyTarget < 1 ||
    dailyTarget > MAX_DAILY_TARGET
  )) return { ok: false, reason: "invalid-plan" };
  if (enabled && dailyTarget === null) return { ok: false, reason: "invalid-plan" };

  return {
    ok: true,
    state: { ...state, plan: { enabled, dailyTarget } },
  };
}

function createUtcDate(year: number, monthIndex: number, day: number): Date {
  const value = new Date(0);
  value.setUTCHours(0, 0, 0, 0);
  value.setUTCFullYear(year, monthIndex, day);
  return value;
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const value = createUtcDate(year, month - 1, day + days);
  return [
    String(value.getUTCFullYear()).padStart(4, "0"),
    String(value.getUTCMonth() + 1).padStart(2, "0"),
    String(value.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

export function getPlanEstimate(
  state: QadaState,
  today: string,
): { days: number; estimatedDate: string; remaining: number; dailyTarget: number } | null {
  if (
    !isValidQadaState(state) ||
    !isValidQadaDate(today) ||
    today < state.startedOn ||
    !state.plan.enabled ||
    !state.plan.dailyTarget
  ) return null;
  const remaining = getTotalRemaining(state);
  if (remaining === 0) return { days: 0, estimatedDate: today, remaining: 0, dailyTarget: state.plan.dailyTarget };

  const days = Math.ceil(remaining / state.plan.dailyTarget);
  return {
    days,
    estimatedDate: addDays(today, days),
    remaining,
    dailyTarget: state.plan.dailyTarget,
  };
}

export function getCompletedInPeriod(
  state: QadaState,
  period: QadaPeriod,
  today: string,
): number {
  if (!isValidQadaDate(today)) return 0;
  let startDate = state.startedOn;

  if (period === "7-days") startDate = addDays(today, -6);
  if (period === "30-days") startDate = addDays(today, -29);
  if (period === "this-month") startDate = `${today.slice(0, 7)}-01`;

  return state.entries
    .filter((entry) => entry.completedOn >= startDate && entry.completedOn <= today)
    .reduce((sum, entry) => sum + entry.quantity, 0);
}

export function serializeQadaState(state: QadaState): string {
  if (!isValidQadaState(state)) throw new Error("Cannot export invalid qada data");
  return JSON.stringify(state, null, 2);
}
