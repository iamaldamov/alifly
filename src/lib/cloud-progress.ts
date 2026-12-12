import { addDoc, collection, doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { signInAnonymously } from "firebase/auth";
import { auth } from "./firebase-auth";
import { db } from "./firebase-db";

export type CloudProgress = {
  completed_lesson_ids?: unknown;
  mistakes?: unknown;
  streak?: number;
  last_study_date?: string | null;
  exam_passed?: boolean;
  daily_goal?: number;
  daily_activity?: unknown;
  starting_level?: unknown;
};

export async function loadCloudProgress(userId: string): Promise<CloudProgress | null> {
  const progressRef = doc(db, "users", userId, "progress", "current");
  const snapshot = await getDoc(progressRef);
  return snapshot.exists() ? snapshot.data() as CloudProgress : null;
}

export async function saveCloudProgress(userId: string, progress: Record<string, unknown>): Promise<void> {
  const progressRef = doc(db, "users", userId, "progress", "current");
  await setDoc(progressRef, {
    ...progress,
    updated_at: serverTimestamp(),
  }, { merge: true });
}

export async function submitCloudLessonReport(report: Record<string, unknown>): Promise<void> {
  const reporter = auth.currentUser ?? (await signInAnonymously(auth)).user;
  await addDoc(collection(db, "lessonReports"), {
    ...report,
    reporterUid: reporter.uid,
    createdAt: serverTimestamp(),
  });
}
