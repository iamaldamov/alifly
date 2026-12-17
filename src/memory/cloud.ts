import {
  EMPTY_MEMORY_STATE,
  MEMORY_SCHEMA_VERSION,
  type MemoryItem,
  type MemoryReviewEvent,
  type MemoryState,
} from "./types";
import { parseMemoryState } from "./storage";

export const MAX_CLOUD_MEMORY_ITEMS = 1_000;
export const MAX_CLOUD_MEMORY_EVENTS = 500;
const MAX_CLOUD_DOCUMENT_CHARS = 700_000;

export type CloudMemoryPayload = {
  schemaVersion: typeof MEMORY_SCHEMA_VERSION;
  updatedAt: number;
  items: MemoryItem[];
  recentEvents: MemoryReviewEvent[];
};

function emptyMemoryState(): MemoryState {
  return { ...EMPTY_MEMORY_STATE, items: [], recentEvents: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Parse only the versioned fields owned by the memory engine. Firestore data is
 * treated as untrusted input and passes through the same validators as local data.
 */
export function parseCloudMemoryState(value: unknown): MemoryState {
  if (
    !isRecord(value)
    || value.schemaVersion !== MEMORY_SCHEMA_VERSION
    || !Array.isArray(value.items)
    || !Array.isArray(value.recentEvents)
  ) {
    throw new Error("Unsupported or malformed cloud memory snapshot; local data was preserved.");
  }

  try {
    const parsed = parseMemoryState(JSON.stringify({
      schemaVersion: value.schemaVersion,
      updatedAt: value.updatedAt,
      items: value.items,
      recentEvents: value.recentEvents,
    }));
    if (parsed.items.length !== value.items.length || parsed.recentEvents.length !== value.recentEvents.length) {
      throw new Error("Cloud memory snapshot contains invalid records.");
    }
    if (typeof value.updatedAt !== "number" || !Number.isFinite(value.updatedAt)) {
      throw new Error("Cloud memory snapshot has an invalid timestamp.");
    }
    return parsed;
  } catch {
    throw new Error("Invalid cloud memory snapshot; local data was preserved.");
  }
}

/**
 * Merge local and cloud snapshots without discarding newer item schedules.
 * Review events are deduplicated by ID and retained as a bounded audit trail.
 */
export function mergeMemoryStates(local: MemoryState, remote: MemoryState): MemoryState {
  const itemsById = new Map<string, MemoryItem>();

  for (const item of remote.items) itemsById.set(item.id, item);

  for (const item of local.items) {
    const current = itemsById.get(item.id);
    if (!current || item.updatedAt >= current.updatedAt) {
      itemsById.set(item.id, item);
    }
  }

  const eventsById = new Map<string, MemoryReviewEvent>();
  for (const event of remote.recentEvents) eventsById.set(event.id, event);

  for (const event of local.recentEvents) {
    const current = eventsById.get(event.id);
    if (!current || event.reviewedAt >= current.reviewedAt) {
      eventsById.set(event.id, event);
    }
  }

  const items = [...itemsById.values()].sort(
    (a, b) => a.dueAt - b.dueAt || a.id.localeCompare(b.id),
  );
  const recentEvents = [...eventsById.values()]
    .sort((a, b) => a.reviewedAt - b.reviewedAt || a.id.localeCompare(b.id))
    .slice(-MAX_CLOUD_MEMORY_EVENTS);

  return {
    schemaVersion: MEMORY_SCHEMA_VERSION,
    updatedAt: Math.max(
      local.updatedAt,
      remote.updatedAt,
      ...items.map((item) => item.updatedAt),
    ),
    items,
    recentEvents,
  };
}

/**
 * Return null instead of silently truncating learner data. The local copy stays
 * intact if a state grows beyond the conservative Firestore document budget.
 */
export function createCloudMemoryPayload(state: MemoryState): CloudMemoryPayload | null {
  if (
    state.items.length > MAX_CLOUD_MEMORY_ITEMS
    || state.recentEvents.length > MAX_CLOUD_MEMORY_EVENTS
  ) {
    return null;
  }

  const payload: CloudMemoryPayload = {
    schemaVersion: MEMORY_SCHEMA_VERSION,
    updatedAt: state.updatedAt,
    items: state.items,
    recentEvents: state.recentEvents,
  };

  try {
    return JSON.stringify(payload).length <= MAX_CLOUD_DOCUMENT_CHARS ? payload : null;
  } catch {
    return null;
  }
}
