import "server-only";

import type { Firestore, Timestamp } from "firebase-admin/firestore";
import type { GradeId } from "@/lib/grades";
import { COLLECTIONS } from "@/types/firestore";
import { listPublishedExams, settleExpiredAttempts } from "./service";

/** What the student can do with an exam right now. */
export type StudentExamState = "IN_PROGRESS" | "NEW" | "DONE";

export interface StudentExam {
  id: string;
  subjectId: string;
  titleAr: string;
  minutes: number;
  questionCount: number;
  maxScore: number;
  state: StudentExamState;
  attemptId: string | null;
  /** Whole minutes left of a running attempt. */
  minutesLeft: number | null;
  /** Null until the exam is done, and when the exam hides its score. */
  score: number | null;
  submittedAtMs: number | null;
}

const STATE_ORDER: Record<StudentExamState, number> = { IN_PROGRESS: 0, NEW: 1, DONE: 2 };

/**
 * Every exam this student may see, with their own progress: running first, then new, then done.
 * A done exam stays in the list after the teacher unpublishes it, so the student keeps their result.
 */
export async function listStudentExams(db: Firestore, studentId: string, workspaceId: string, grade: GradeId): Promise<StudentExam[]> {
  // An attempt whose time ran out while the student was away is done, not running.
  await settleExpiredAttempts(db, { studentId });
  const [published, attemptsSnap] = await Promise.all([
    listPublishedExams(db, workspaceId, grade),
    db.collection(COLLECTIONS.attempts).where("studentId", "==", studentId).get(),
  ]);
  // Attempts replaced by a reopened exam stay in history but are not the student's current state.
  const attempts = new Map(attemptsSnap.docs.filter((d) => !d.data().superseded).map((d) => [d.data().examId as string, d]));

  const known = new Set(published.map((e) => e.id));
  const missing = [...attempts].filter(([examId, d]) => !known.has(examId) && d.data().status !== "IN_PROGRESS").map(([examId]) => examId);
  const oldExams = missing.length ? await db.getAll(...missing.map((id) => db.collection(COLLECTIONS.exams).doc(id))) : [];

  const all = [
    ...published,
    ...oldExams
      .filter((d) => d.exists)
      .map((d) => ({
        id: d.id,
        subjectId: d.data()!.subjectId as string,
        titleAr: d.data()!.titleAr as string,
        durationSeconds: d.data()!.durationSeconds as number,
        questionCount: d.data()!.questionCount as number,
        maxScore: d.data()!.maxScore as number,
        showScore: d.data()!.showScoreAfterSubmit === true,
      })),
  ];

  const now = Date.now();
  return all
    .map((exam): StudentExam => {
      const attempt = attempts.get(exam.id);
      const data = attempt?.data();
      const state: StudentExamState = !data ? "NEW" : data.status === "IN_PROGRESS" ? "IN_PROGRESS" : "DONE";
      return {
        id: exam.id,
        subjectId: exam.subjectId,
        titleAr: exam.titleAr,
        minutes: Math.round(exam.durationSeconds / 60),
        questionCount: exam.questionCount,
        maxScore: state === "DONE" ? (data!.maxScore as number) : exam.maxScore,
        state,
        attemptId: attempt?.id ?? null,
        minutesLeft: state === "IN_PROGRESS" ? Math.max(1, Math.ceil(((data!.deadlineAt as Timestamp).toMillis() - now) / 60_000)) : null,
        score: state === "DONE" && exam.showScore ? (data!.score as number | null) : null,
        submittedAtMs: state === "DONE" ? ((data!.submittedAt as Timestamp | null)?.toMillis() ?? null) : null,
      };
    })
    .sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || a.titleAr.localeCompare(b.titleAr, "ar"));
}

/** Where a tap on the exam leads: the code page for a new exam, else straight to the student's own paper. */
export function examHref(exam: StudentExam): string {
  return exam.attemptId ? `/attempts/${exam.attemptId}` : `/exams/${exam.id}`;
}
