import { Timestamp } from "firebase-admin/firestore";
import { beforeAll, describe, expect, it } from "vitest";
import { startWithCode } from "./start-helper";

process.env.FIREBASE_PROJECT_ID ??= "demo-mo7ap-exam";

const { getAdminDb } = await import("@/lib/firebase/admin-core");
const curriculum = await import("@/features/curriculum/service");
const questions = await import("@/features/questions/service");
const exams = await import("@/features/exams/service");
const attempts = await import("@/features/attempts/service");
const students = await import("@/features/students/service");
const { examHref, listStudentExams } = await import("@/features/attempts/student-exams");

const db = getAdminDb();
const ADMIN = { uid: "test-admin", workspaceId: "main" };
const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

async function publishExam(label: string, showScore = true) {
  const subjectId = await curriculum.createSubject(db, ADMIN, {
    name: label, nameAr: label, slug: `se-${label}-${tag}`.toLowerCase(), description: "", academicYear: "2026", curriculum: "x",
    grade: "prep2", applicableTracks: [], order: 1, isActive: true,
  });
  const chapterId = await curriculum.createChapter(db, ADMIN, { subjectId, title: "c", titleAr: "ف", description: "", order: 1, isActive: true });
  const lessonId = await curriculum.createLesson(db, ADMIN, { subjectId, chapterId, title: "l", titleAr: "د", order: 1, isActive: true });
  const q = await questions.createQuestion(db, ADMIN, {
    subjectId, chapterId, lessonId, type: "SINGLE_CHOICE", statement: `${label}-${tag}`, statementAr: `${label}-${tag}`,
    mediaReferences: [], difficulty: "EASY", explanation: "", explanationAr: "", status: "READY",
    options: [{ id: "a", text: "A", textAr: "أ", order: 1 }, { id: "b", text: "B", textAr: "ب", order: 2 }],
    correctOptionId: "a",
  });
  const examId = await exams.createDraftExam(db, ADMIN, {
    title: label, titleAr: label, description: "", subjectId, chapterIds: [], lessonIds: [], academicYear: "2026", grade: "prep2",
    durationSeconds: 600, shuffleQuestions: false, shuffleOptions: false,
    showScoreAfterSubmit: showScore, showCorrectAnswersAfterSubmit: false, showExplanationsAfterSubmit: false,
  });
  await exams.addQuestionToExam(db, ADMIN, examId, q, 1);
  await exams.publishExam(db, ADMIN, examId);
  return { examId, subjectId };
}

describe("a student's own list of exams (Firestore emulator)", () => {
  let uid: string;
  beforeAll(async () => {
    if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run via `npm run test:emulator`.");
    uid = await students.createStudent(db, ADMIN, { displayName: "طالب", email: `se-${tag}@example.test`, password: "secret123", grade: "prep2" });
  });

  const find = async (examId: string) => (await listStudentExams(db, uid, "main", "prep2")).find((e) => e.id === examId);

  it("goes from new, to running, to done with a score, and links to the right page", async () => {
    const { examId, subjectId } = await publishExam("A");
    const fresh = (await find(examId))!;
    expect(fresh).toMatchObject({ state: "NEW", subjectId, score: null, attemptId: null, minutes: 10 });
    expect(examHref(fresh)).toBe(`/exams/${examId}`);

    const attemptId = await startWithCode(db, uid, examId);
    const running = (await find(examId))!;
    expect(running).toMatchObject({ state: "IN_PROGRESS", attemptId, minutesLeft: 10 });
    expect(examHref(running)).toBe(`/attempts/${attemptId}`);

    await attempts.submitAttempt(db, uid, attemptId);
    expect(await find(examId)).toMatchObject({ state: "DONE", score: 0, maxScore: 1, attemptId });

    // Reopened by the teacher: the old attempt is history, so the exam is new again.
    await students.reopenAttempt(db, ADMIN, attemptId, "سبب");
    expect(await find(examId)).toMatchObject({ state: "NEW", attemptId: null, score: null });
  });

  it("counts an attempt whose time ran out as done", async () => {
    const { examId } = await publishExam("B");
    const attemptId = await startWithCode(db, uid, examId);
    await db.collection("attempts").doc(attemptId).update({ deadlineAt: Timestamp.fromMillis(Date.now() - 1000) });
    expect(await find(examId)).toMatchObject({ state: "DONE", score: 0 });
  });

  it("hides the score when the exam hides it, and keeps a finished exam after it is unpublished", async () => {
    const { examId } = await publishExam("C", false);
    const other = await publishExam("D");
    const attemptId = await startWithCode(db, uid, examId);
    await attempts.submitAttempt(db, uid, attemptId);
    expect(await find(examId)).toMatchObject({ state: "DONE", score: null });

    await db.collection("exams").doc(examId).update({ status: "DRAFT" });
    await db.collection("exams").doc(other.examId).update({ status: "DRAFT" });
    expect(await find(examId)).toMatchObject({ state: "DONE", attemptId });
    expect(await find(other.examId)).toBeUndefined();
  });

  it("does not show another student's progress", async () => {
    const { examId } = await publishExam("E");
    await startWithCode(db, uid, examId);
    const second = await students.createStudent(db, ADMIN, { displayName: "آخر", email: `se2-${tag}@example.test`, password: "secret123", grade: "prep2" });
    expect((await listStudentExams(db, second, "main", "prep2")).find((e) => e.id === examId)).toMatchObject({ state: "NEW", attemptId: null });
  });
});
