import { readFile } from "node:fs/promises";
import { after, beforeEach, test } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

const projectId = "demo-alifly-rules";
const rules = await readFile(new URL("./firestore.rules", import.meta.url), "utf8");
const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: { rules },
});

after(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

function profileDocument() {
  return {
    email: "alice@example.com",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function progressDocument() {
  return {
    completed_lesson_ids: [1, 2],
    mistakes: [],
    streak: 1,
    last_study_date: "2026-11-20",
    exam_passed: false,
    daily_goal: 1,
    daily_activity: { date: "2026-11-20", lessonIds: [1] },
    updated_at: serverTimestamp(),
  };
}
function memoryDocument(overrides = {}) {
  return {
    schemaVersion: 1,
    updatedAt: 1_795_000_000_000,
    items: [],
    recentEvents: [],
    syncedAt: serverTimestamp(),
    ...overrides,
  };
}


test("unauthenticated visitors cannot read a learner profile", async () => {
  const guest = testEnv.unauthenticatedContext();
  await assertFails(getDoc(doc(guest.firestore(), "users/alice")));
});

test("a learner can create and read their own allowlisted profile", async () => {
  const alice = testEnv.authenticatedContext("alice", { email: "alice@example.com" });
  const profileRef = doc(alice.firestore(), "users/alice");

  await assertSucceeds(setDoc(profileRef, profileDocument()));
  await assertSucceeds(getDoc(profileRef));
});

test("the current ALIFLY email sign-up profile works without avatarId", async () => {
  const alice = testEnv.authenticatedContext("alice", { email: "alice@example.com" });

  // Mirrors AuthPanel.tsx: createUserWithEmailAndPassword followed by setDoc.
  await assertSucceeds(setDoc(doc(alice.firestore(), "users/alice"), {
    email: "alice@example.com",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }));

  // The current app may later update a timestamp without having an avatar field.
  await assertSucceeds(updateDoc(doc(alice.firestore(), "users/alice"), {
    updatedAt: serverTimestamp(),
  }));
});

test("a learner cannot add trial or subscription fields to their profile", async () => {
  const alice = testEnv.authenticatedContext("alice", { email: "alice@example.com" });

  await assertFails(setDoc(doc(alice.firestore(), "users/alice"), {
    ...profileDocument(),
    trialEndsAt: Timestamp.fromDate(new Date("2026-11-27T00:00:00Z")),
    isPremium: true,
  }));
});

test("legacy avatar profile documents are rejected by the strict profile update allowlist", async () => {
  const alice = testEnv.authenticatedContext("alice", { email: "alice@example.com" });
  const profileRef = doc(alice.firestore(), "users/alice");

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "users/alice"), {
      email: "alice@example.com",
      avatarId: "legacy",
      createdAt: Timestamp.fromDate(new Date("2026-11-20T00:00:00Z")),
      updatedAt: Timestamp.fromDate(new Date("2026-11-20T00:00:00Z")),
    });
  });

  // The strict production schema no longer permits avatarId, even when unchanged.
  // Such legacy documents need a trusted migration before normal profile updates resume.
  await assertFails(updateDoc(profileRef, { updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(profileRef, {
    avatarId: "person",
    updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(profileRef, {
    email: "someone-else@example.com",
    updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(profileRef, {
    trialEndsAt: Timestamp.fromDate(new Date("2026-11-27T00:00:00Z")),
    updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(profileRef, {
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }));
});

test("a learner cannot read another learner's profile", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const bob = testEnv.authenticatedContext("bob");

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "users/alice"), {
        updatedAt: Timestamp.fromDate(new Date("2026-11-20T00:00:00Z")),
    });
  });

  await assertFails(getDoc(doc(bob.firestore(), "users/alice")));
  await assertSucceeds(getDoc(doc(alice.firestore(), "users/alice")));
});

test("learners cannot list the profiles collection", async () => {
  const alice = testEnv.authenticatedContext("alice");
  await assertFails(getDocs(collection(alice.firestore(), "users")));
});

test("a learner cannot create a profile with a legacy avatar field", async () => {
  const alice = testEnv.authenticatedContext("alice", { email: "alice@example.com" });

  await assertFails(setDoc(doc(alice.firestore(), "users/alice"), {
    ...profileDocument(),
    avatarId: "legacy",
  }));
});

test("a learner cannot create a profile with another email address", async () => {
  const alice = testEnv.authenticatedContext("alice", { email: "alice@example.com" });

  await assertFails(setDoc(doc(alice.firestore(), "users/alice"), {
    ...profileDocument(),
    email: "bob@example.com",
  }));
});

test("a learner cannot choose a client-controlled profile creation timestamp", async () => {
  const alice = testEnv.authenticatedContext("alice", { email: "alice@example.com" });

  await assertFails(setDoc(doc(alice.firestore(), "users/alice"), {
    ...profileDocument(),
    createdAt: Timestamp.fromDate(new Date("2020-01-01T00:00:00Z")),
  }));
});

test("a learner can create their own current progress document", async () => {
  const alice = testEnv.authenticatedContext("alice");
  await assertSucceeds(setDoc(
    doc(alice.firestore(), "users/alice/progress/current"),
    progressDocument(),
  ));
});

test("starting_level accepts null and the four supported learner routes", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const progressRef = doc(alice.firestore(), "users/alice/progress/current");

  // The field is optional for older clients; null means the learner has not selected a route yet.
  await assertSucceeds(setDoc(progressRef, progressDocument()));

  for (const startingLevel of [null, 1, 2, 3, 4]) {
    await assertSucceeds(setDoc(progressRef, {
      ...progressDocument(),
      starting_level: startingLevel,
    }));
  }
});

test("starting_level rejects unsupported or incorrectly typed values", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const progressRef = doc(alice.firestore(), "users/alice/progress/current");

  for (const startingLevel of [0, 5, "2", false]) {
    await assertFails(setDoc(progressRef, {
      ...progressDocument(),
      starting_level: startingLevel,
    }));
  }
});

test("a learner cannot read another learner's progress", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const bob = testEnv.authenticatedContext("bob");

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(
      doc(context.firestore(), "users/alice/progress/current"),
      progressDocument(),
    );
  });

  await assertFails(getDoc(doc(bob.firestore(), "users/alice/progress/current")));
  await assertSucceeds(getDoc(doc(alice.firestore(), "users/alice/progress/current")));
});

test("progress writes reject unknown or server-owned fields", async () => {
  const alice = testEnv.authenticatedContext("alice");

  await assertFails(setDoc(
    doc(alice.firestore(), "users/alice/progress/current"),
    {
      ...progressDocument(),
      trialEndsAt: Timestamp.fromDate(new Date("2026-11-27T00:00:00Z")),
    },
  ));
});

test("progress writes reject an unsupported daily goal", async () => {
  const alice = testEnv.authenticatedContext("alice");

  await assertFails(setDoc(
    doc(alice.firestore(), "users/alice/progress/current"),
    {
      ...progressDocument(),
      daily_goal: 99,
    },
  ));
});

test("learners cannot delete their progress document", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const progressRef = doc(alice.firestore(), "users/alice/progress/current");

  await assertSucceeds(setDoc(progressRef, progressDocument()));
  await assertFails(deleteDoc(progressRef));
});

test("unlisted nested collections are denied by default", async () => {
  const alice = testEnv.authenticatedContext("alice");

  await assertFails(setDoc(
    doc(alice.firestore(), "users/alice/trial/current"),
    { trialEndsAt: Timestamp.fromDate(new Date("2026-11-27T00:00:00Z")) },
  ));
});

test("a learner cannot create a profile for another user", async () => {
  const alice = testEnv.authenticatedContext("alice", { email: "alice@example.com" });

  await assertFails(setDoc(doc(alice.firestore(), "users/bob"), profileDocument()));
});


test("an authenticated learner can submit a validated lesson report", async () => {
  const alice = testEnv.authenticatedContext("alice");
  await assertSucceeds(setDoc(doc(alice.firestore(), "lessonReports/report-1"), {
    category: "incorrect_translation",
    description: "Перевод не совпадает с аудио",
    lessonId: 1,
    lessonTitle: "Первые буквы",
    questionIndex: 2,
    prompt: "Что означает слово?",
    stimulus: "بَيْت",
    reporterUid: "alice",
    source: "lesson",
    status: "new",
    createdAt: serverTimestamp(),
  }));
});

test("lesson reports cannot be submitted by unauthenticated visitors", async () => {
  const guest = testEnv.unauthenticatedContext();
  await assertFails(setDoc(doc(guest.firestore(), "lessonReports/report-1"), {
    category: "other", description: "", lessonId: 1, lessonTitle: "Урок",
    questionIndex: 1, prompt: "Вопрос", stimulus: "", reporterUid: "guest",
    source: "lesson", status: "new", createdAt: serverTimestamp(),
  }));
});

test("lesson reports reject forged authors, unknown fields and unsafe categories", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const valid = {
    category: "other", description: "", lessonId: 1, lessonTitle: "Урок",
    questionIndex: 1, prompt: "Вопрос", stimulus: "", reporterUid: "alice",
    source: "lesson", status: "new", createdAt: serverTimestamp(),
  };
  await assertFails(setDoc(doc(alice.firestore(), "lessonReports/forged"), { ...valid, reporterUid: "bob" }));
  await assertFails(setDoc(doc(alice.firestore(), "lessonReports/extra"), { ...valid, email: "alice@example.com" }));
  await assertFails(setDoc(doc(alice.firestore(), "lessonReports/category"), { ...valid, category: "spam" }));
});

test("lesson reports are private and immutable from client sessions", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const reportRef = doc(alice.firestore(), "lessonReports/report-1");
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "lessonReports/report-1"), { private: true });
  });
  await assertFails(getDoc(reportRef));
  await assertFails(updateDoc(reportRef, { status: "resolved" }));
  await assertFails(deleteDoc(reportRef));
});


test("memory records remain denied until an explicit sync schema is added", async () => {
  const alice = testEnv.authenticatedContext("alice");
  await assertFails(setDoc(
    doc(alice.firestore(), "users/alice/memory/card-1"),
    {
      schemaVersion: 1,
      contentId: "lesson-1-question-example",
      dueAt: 1_000,
    },
  ));
});

test("a learner can create and read only their own memory snapshot", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const bob = testEnv.authenticatedContext("bob");
  const memoryRef = doc(alice.firestore(), "users/alice/memory/current");
  await assertSucceeds(setDoc(memoryRef, memoryDocument()));
  await assertSucceeds(getDoc(memoryRef));
  await assertFails(getDoc(doc(bob.firestore(), "users/alice/memory/current")));
});

test("memory snapshots reject unauthenticated access, unsupported schemas and unknown fields", async () => {
  const guest = testEnv.unauthenticatedContext();
  await assertFails(getDoc(doc(guest.firestore(), "users/alice/memory/current")));
  await assertFails(setDoc(doc(guest.firestore(), "users/alice/memory/current"), memoryDocument()));
  const alice = testEnv.authenticatedContext("alice");
  const ref = doc(alice.firestore(), "users/alice/memory/current");
  await assertFails(setDoc(ref, memoryDocument({ schemaVersion: 2 })));
  await assertFails(setDoc(ref, memoryDocument({ lessonText: "بَ" })));
});

test("memory snapshots enforce item and event collection limits", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const ref = doc(alice.firestore(), "users/alice/memory/current");
  await assertFails(setDoc(ref, memoryDocument({
    items: Array.from({ length: 1_001 }, (_, index) => ({ id: `item-${index}` })),
  })));
  await assertFails(setDoc(ref, memoryDocument({
    recentEvents: Array.from({ length: 501 }, (_, index) => ({ id: `event-${index}` })),
  })));
});

test("memory snapshots cannot be listed or deleted by client sessions", async () => {
  const alice = testEnv.authenticatedContext("alice");
  const ref = doc(alice.firestore(), "users/alice/memory/current");
  await assertSucceeds(setDoc(ref, memoryDocument()));
  await assertFails(getDocs(collection(alice.firestore(), "users/alice/memory")));
  await assertFails(deleteDoc(ref));
});
