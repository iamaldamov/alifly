import { describe, expect, it } from "vitest";
import { createMemoryItem } from "./engine";
import {
  createCloudMemoryPayload,
  mergeMemoryStates,
  parseCloudMemoryState,
} from "./cloud";
import { EMPTY_MEMORY_STATE, type MemoryReviewEvent, type MemoryState } from "./types";

function makeItem(id: string, updatedAt: number) {
  return {
    ...createMemoryItem({
      id,
      contentId: `content-${id}`,
      contentType: "lesson_question",
      skill: "recognition",
      now: updatedAt,
    }),
    updatedAt,
  };
}

function makeEvent(id: string, reviewedAt: number): MemoryReviewEvent {
  return {
    id,
    itemId: "item-1",
    reviewedAt,
    grade: "good",
    responseTimeMs: null,
    usedHint: false,
    errorType: null,
  };
}

function makeState(
  items: MemoryState["items"] = [],
  recentEvents: MemoryState["recentEvents"] = [],
  updatedAt = 0,
): MemoryState {
  return { ...EMPTY_MEMORY_STATE, updatedAt, items, recentEvents };
}

describe("cloud memory synchronization", () => {
  it("merges local and cloud items while keeping the newest schedule per item", () => {
    const merged = mergeMemoryStates(
      makeState([makeItem("shared", 30), makeItem("local-only", 12)], [], 30),
      makeState([makeItem("shared", 20), makeItem("cloud-only", 18)], [], 20),
    );

    expect(merged.items.map((item) => item.id).sort()).toEqual([
      "cloud-only",
      "local-only",
      "shared",
    ]);
    expect(merged.items.find((item) => item.id === "shared")?.updatedAt).toBe(30);
    expect(merged.updatedAt).toBe(30);
  });

  it("deduplicates review events and retains the most recent bounded history", () => {
    const merged = mergeMemoryStates(
      makeState([], [makeEvent("same", 20), makeEvent("local", 30)]),
      makeState([], [makeEvent("same", 10), makeEvent("remote", 15)]),
    );

    expect(merged.recentEvents.map((event) => event.id)).toEqual([
      "remote",
      "same",
      "local",
    ]);
    expect(merged.recentEvents.find((event) => event.id === "same")?.reviewedAt).toBe(20);
  });

  it("rejects malformed or unsupported cloud snapshots", () => {
    expect(() => parseCloudMemoryState(null)).toThrow();
    expect(() => parseCloudMemoryState({ schemaVersion: 999, items: [], recentEvents: [] })).toThrow();
    expect(() => parseCloudMemoryState({ schemaVersion: 1, items: "invalid", recentEvents: [] })).toThrow();
  });

  it("accepts valid cloud snapshots and rejects partially corrupt records", () => {
    const valid = makeItem("valid", 10);
    const parsed = parseCloudMemoryState({
      schemaVersion: 1,
      updatedAt: 10,
      items: [valid],
      recentEvents: [makeEvent("event-1", 10)],
    });
    expect(parsed.items.map((item) => item.id)).toEqual(["valid"]);
    expect(parsed.recentEvents.map((event) => event.id)).toEqual(["event-1"]);

    expect(() => parseCloudMemoryState({
      schemaVersion: 1,
      updatedAt: 10,
      items: [valid, { id: "invalid" }],
      recentEvents: [makeEvent("event-1", 10), { id: "bad" }],
    })).toThrow();
  });

  it("creates a bounded payload without copying lesson text", () => {
    const payload = createCloudMemoryPayload(makeState([makeItem("opaque-id", 1)], [], 1));

    expect(payload).not.toBeNull();
    expect(payload?.items[0].id).toBe("opaque-id");
    expect(JSON.stringify(payload)).not.toContain("prompt");
  });

  it("refuses oversized item collections instead of silently dropping learner data", () => {
    const items = Array.from({ length: 1_001 }, (_, index) => makeItem(`item-${index}`, index));
    expect(createCloudMemoryPayload(makeState(items))).toBeNull();
  });
});
