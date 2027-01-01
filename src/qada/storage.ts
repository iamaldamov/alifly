import { isValidQadaState, type QadaState } from "./domain";

export const QADA_STORAGE_KEY = "alifly-qada-planner-v1";

export type QadaStorageReadResult =
  | { status: "empty"; state: null }
  | { status: "loaded"; state: QadaState }
  | { status: "invalid"; state: null }
  | { status: "unavailable"; state: null };

export function readQadaState(
  storage?: Pick<Storage, "getItem">,
): QadaStorageReadResult {
  try {
    const source = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!source) return { status: "unavailable", state: null };

    const raw = source.getItem(QADA_STORAGE_KEY);
    if (raw === null) return { status: "empty", state: null };

    const value: unknown = JSON.parse(raw);
    if (!isValidQadaState(value)) return { status: "invalid", state: null };
    return { status: "loaded", state: value };
  } catch {
    return { status: "unavailable", state: null };
  }
}

export function saveQadaState(
  state: QadaState,
  storage?: Pick<Storage, "setItem">,
): boolean {
  if (!isValidQadaState(state)) return false;
  try {
    const destination = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!destination) return false;
    destination.setItem(QADA_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function removeQadaState(
  storage?: Pick<Storage, "removeItem">,
): boolean {
  try {
    const destination = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!destination) return false;
    destination.removeItem(QADA_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
