import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: { id: "test-db" },
  auth: { currentUser: null as { uid: string } | null },
  addDoc: vi.fn(),
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  serverTimestamp: vi.fn(),
  setDoc: vi.fn(),
  signInAnonymously: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  addDoc: mocks.addDoc,
  collection: mocks.collection,
  doc: mocks.doc,
  getDoc: mocks.getDoc,
  serverTimestamp: mocks.serverTimestamp,
  setDoc: mocks.setDoc,
}));

vi.mock("firebase/auth", () => ({
  signInAnonymously: mocks.signInAnonymously,
}));

vi.mock("./firebase-auth", () => ({ auth: mocks.auth }));
vi.mock("./firebase-db", () => ({ db: mocks.db }));

import {
  loadCloudProgress,
  saveCloudProgress,
  submitCloudLessonReport,
} from "./cloud-progress";

const progressRef = { path: "users/learner-7/progress/current" };
const reportsCollection = { path: "lessonReports" };
const serverTime = { kind: "server timestamp" };

describe("cloud progress boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.currentUser = null;
    mocks.doc.mockReturnValue(progressRef);
    mocks.collection.mockReturnValue(reportsCollection);
    mocks.serverTimestamp.mockReturnValue(serverTime);
  });

  afterEach(() => {
    mocks.auth.currentUser = null;
  });

  it("loads the current progress document for the requested account", async () => {
    const progress = { streak: 4, completed_lesson_ids: ["alif-1"] };
    const snapshot = { exists: () => true, data: () => progress };
    mocks.getDoc.mockResolvedValue(snapshot);

    await expect(loadCloudProgress("learner-7")).resolves.toEqual(progress);
    expect(mocks.doc).toHaveBeenCalledWith(
      mocks.db,
      "users",
      "learner-7",
      "progress",
      "current",
    );
    expect(mocks.getDoc).toHaveBeenCalledWith(progressRef);
  });

  it("returns null when the account has no saved progress yet", async () => {
    const data = vi.fn();
    mocks.getDoc.mockResolvedValue({ exists: () => false, data });

    await expect(loadCloudProgress("new-learner")).resolves.toBeNull();
    expect(data).not.toHaveBeenCalled();
  });

  it("merges progress and a server timestamp into the account document", async () => {
    const progress = { streak: 5, daily_goal: 2 };
    await saveCloudProgress("learner-7", progress);

    expect(mocks.doc).toHaveBeenCalledWith(
      mocks.db,
      "users",
      "learner-7",
      "progress",
      "current",
    );
    expect(mocks.serverTimestamp).toHaveBeenCalledOnce();
    expect(mocks.setDoc).toHaveBeenCalledWith(
      progressRef,
      { ...progress, updated_at: serverTime },
      { merge: true },
    );
  });

  it("attributes a lesson report to the signed-in user without anonymous sign-in", async () => {
    mocks.auth.currentUser = { uid: "signed-in-user" };
    const report = { lessonId: "alif-1", category: "technical_issue" };

    await submitCloudLessonReport(report);

    expect(mocks.signInAnonymously).not.toHaveBeenCalled();
    expect(mocks.collection).toHaveBeenCalledWith(mocks.db, "lessonReports");
    expect(mocks.addDoc).toHaveBeenCalledWith(reportsCollection, {
      ...report,
      reporterUid: "signed-in-user",
      createdAt: serverTime,
    });
  });

  it("uses an anonymous Firebase identity when a report has no signed-in user", async () => {
    mocks.signInAnonymously.mockResolvedValue({ user: { uid: "anonymous-user" } });
    const report = { lessonId: "ba-1", category: "incorrect_answer" };

    await submitCloudLessonReport(report);

    expect(mocks.signInAnonymously).toHaveBeenCalledOnce();
    expect(mocks.addDoc).toHaveBeenCalledWith(reportsCollection, {
      ...report,
      reporterUid: "anonymous-user",
      createdAt: serverTime,
    });
  });
});
