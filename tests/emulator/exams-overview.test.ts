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
const { getExamsOverview, listExamResults } = await import("@/features/exams/overview");

const db = getAdminDb();
const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
// A space of its own, so the counts below are exact.
const ADMIN = { uid: "test-admin", workspaceId: `ov-${tag}` };

async function makeExam(label: string, publish = true) {
  const subjectId = await curriculum.createSubject(db, ADMIN, {
    name: label, nameAr: label, slug: `ov-${label}-${tag}`.toLowerCase(), description: "", academicYear: "2026", curriculum: "x",
    grade: "prep2", applicableTracks: [], order: 1, isActive: true,
  });
  const chapterId = await curriculum.createChapter(db, ADMIN, { subjectId, title: "c", titleAr: "ف", description: "", order: 1, isActive: true });
  const lessonId = await curriculum.createLesson(db, ADMIN, { subjectId, chapterId, title: "l", titleAr: "د", order: 1, isActive: true });
  const questionId = await questions.createQuestion(db, ADMIN, {
    subjectId, chapterId, lessonId, type: "SINGLE_CHOICE", statement: `${label}-${tag}`, statementAr: `${label}-${tag}`,
    mediaReferences: [], difficulty: "EASY", explanation: "", explanationAr: "", status: "READY",
    options: [{ id: "a", text: "A", textAr: "أ", order: 1 }, { id: "b", text: "B", textAr: "ب", order: 2 }],
    correctOptionId: "a",
  });
  const examId = await exams.createDraftExam(db, ADMIN, {
    title: label, titleAr: label, description: "", subjectId, chapterIds: [], lessonIds: [], academicYear: "2026", grade: "prep2",
    durationSeconds: 600, shuffleQuestions: false, shuffleOptions: false,
    showScoreAfterSubmit: true, showCorrectAnswersAfterSubmit: false, showExplanationsAfterSubmit: false,
  });
  await exams.addQuestionToExam(db, ADMIN, examId, questionId, 1);
  if (publish) await exams.publishExam(db, ADMIN, examId);
  return { examId, questionId };
}

const addStudent = (name: string) =>
  students.createStudent(db, ADMIN, { displayName: name, email: `ov-${name}-${tag}@example.test`, password: "secret123", grade: "prep2" });

describe("what a teacher sees about exams (Firestore emulator)", () => {
  let taken: string;
  let untouched: string;
  let draft: string;
  let top: string;
  let low: string;
  let late: string;

  beforeAll(async () => {
    if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run via `npm run test:emulator`.");
    const exam = await makeExam("A");
    taken = exam.examId;
    untouched = (await makeExam("B")).examId;
    draft = (await makeExam("C", false)).examId;
    [top, low, late] = [await addStudent("top"), await addStudent("low"), await addStudent("late")];

    const topAttempt = await startWithCode(db, top, taken, ADMIN.workspaceId);
    await attempts.saveAnswer(db, top, topAttempt, exam.questionId, "a", 1);
    await attempts.submitAttempt(db, top, topAttempt);
    // "low" took it twice: the first attempt is history and must not be counted.
    const first = await startWithCode(db, low, taken, ADMIN.workspaceId);
    await attempts.submitAttempt(db, low, first);
    await students.reopenAttempt(db, ADMIN, first, "سبب");
    await attempts.submitAttempt(db, low, await startWithCode(db, low, taken, ADMIN.workspaceId));
    await startWithCode(db, late, taken, ADMIN.workspaceId);
  });

  it("lists every exam with its code and how many students took it", async () => {
    const { exams: rows, recent } = await getExamsOverview(db, ADMIN.workspaceId, 5);
    const find = (id: string) => rows.find((e) => e.id === id);
    expect(rows).toHaveLength(3);
    expect(find(taken)).toMatchObject({ finished: 2, running: 1, code: await exams.getAccessCode(db, ADMIN.workspaceId, taken) });
    expect(find(untouched)).toMatchObject({ finished: 0, running: 0 });
    expect(find(draft)).toMatchObject({ status: "DRAFT", code: null });
    // Newest first, finished only.
    expect(recent.map((r) => r.studentId)).toEqual([low, top]);
    expect(recent[1]).toMatchObject({ examId: taken, examTitleAr: "A", studentName: "top", percentage: 100 });
    expect((await getExamsOverview(db, ADMIN.workspaceId, 1)).recent).toHaveLength(1);
  });

  it("lists who took one exam: still inside first, then from the highest score", async () => {
    const { rows, averagePercentage } = await listExamResults(db, ADMIN.workspaceId, taken);
    expect(rows.map((r) => [r.studentId, r.status === "IN_PROGRESS", r.percentage])).toEqual([[late, true, 0], [top, false, 100], [low, false, 0]]);
    expect(averagePercentage).toBe(50);
    expect(await listExamResults(db, ADMIN.workspaceId, untouched)).toEqual({ rows: [], averagePercentage: null });
  });

  it("shows nothing to another teacher", async () => {
    expect(await getExamsOverview(db, `other-${tag}`, 5)).toEqual({ exams: [], recent: [] });
    expect(await listExamResults(db, `other-${tag}`, taken)).toEqual({ rows: [], averagePercentage: null });
  });

  it("gives the same average in the students list as on the student's own page", async () => {
    const list = await students.listStudents(db, ADMIN.workspaceId);
    for (const uid of [top, low, late]) {
      const stats = await students.getStudentStats(db, ADMIN.workspaceId, uid);
      expect(list.find((s) => s.uid === uid)).toMatchObject({
        averagePercentage: stats.averagePercentage, completed: stats.completed, inProgress: stats.inProgress,
      });
    }
    expect(list.find((s) => s.uid === late)!.averagePercentage).toBeNull();
  });

  it("counts an attempt whose time ran out as finished", async () => {
    const snap = await db.collection("attempts").where("studentId", "==", late).get();
    await snap.docs[0].ref.update({ deadlineAt: Timestamp.fromMillis(Date.now() - 1000) });
    const { exams: rows } = await getExamsOverview(db, ADMIN.workspaceId);
    expect(rows.find((e) => e.id === taken)).toMatchObject({ finished: 3, running: 0 });
  });
});
