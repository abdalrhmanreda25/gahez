import "server-only";
import type { DocumentData, Firestore, Timestamp } from "firebase-admin/firestore";
import { COLLECTIONS, type AttemptStatus } from "@/types/firestore";
import { settleExpiredAttempts } from "@/features/attempts/service";
import { averageOf, percentageOf } from "./percentage";
import { getExam, listExams, type ExamDto } from "./service";

/** An exam as its teacher needs to see it in a list: with the code to share and how many students took it. */
export interface ExamOverview extends ExamDto {
  code: string | null;
  /** Students who finished it. Attempts replaced by a reopen do not count. */
  finished: number;
  running: number;
}

/** One student's current attempt at an exam. */
export interface ExamResultRow {
  attemptId: string;
  studentId: string;
  /** Null when the account was deleted. The result itself is kept. */
  studentName: string | null;
  status: AttemptStatus;
  score: number;
  maxScore: number;
  percentage: number;
  submittedAtMs: number | null;
}

export interface RecentResult extends ExamResultRow {
  examId: string;
  examTitleAr: string;
}

function resultRow(id: string, d: DocumentData, names: Map<string, string>): ExamResultRow {
  const score = (d.score as number) ?? 0;
  const maxScore = (d.maxScore as number) ?? 0;
  return {
    attemptId: id,
    studentId: d.studentId,
    studentName: names.get(d.studentId) ?? null,
    status: d.status,
    score,
    maxScore,
    percentage: percentageOf(score, maxScore),
    submittedAtMs: d.submittedAt ? (d.submittedAt as Timestamp).toMillis() : null,
  };
}

async function studentNames(db: Firestore, uids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(uids)];
  if (unique.length === 0) return new Map();
  const snaps = await db.getAll(...unique.map((uid) => db.collection(COLLECTIONS.users).doc(uid)));
  return new Map(snaps.filter((s) => s.exists).map((s) => [s.id, (s.data()!.displayName as string) || (s.data()!.email as string)]));
}

/** Every exam of the space with its code and attendance, and the latest results across all of them. */
export async function getExamsOverview(
  db: Firestore,
  workspaceId: string,
  recentLimit = 0,
): Promise<{ exams: ExamOverview[]; recent: RecentResult[] }> {
  await settleExpiredAttempts(db, { workspaceId });
  const [exams, attempts] = await Promise.all([
    listExams(db, workspaceId),
    db.collection(COLLECTIONS.attempts).where("workspaceId", "==", workspaceId).get(),
  ]);
  const codeDocs = exams.length ? await db.getAll(...exams.map((e) => db.collection(COLLECTIONS.examAccessCodes).doc(e.id))) : [];
  const codes = new Map(codeDocs.filter((s) => s.exists).map((s) => [s.id, s.data()!.code as string]));

  const current = attempts.docs.map((doc) => ({ id: doc.id, data: doc.data() })).filter((a) => !a.data.superseded);
  const counts = new Map<string, { finished: number; running: number }>();
  for (const { data } of current) {
    const row = counts.get(data.examId) ?? { finished: 0, running: 0 };
    if (data.status === "IN_PROGRESS") row.running++;
    else row.finished++;
    counts.set(data.examId, row);
  }

  const submittedMs = (d: DocumentData) => (d.submittedAt as Timestamp | undefined)?.toMillis() ?? 0;
  const latest = current
    .filter((a) => a.data.status !== "IN_PROGRESS")
    .sort((a, b) => submittedMs(b.data) - submittedMs(a.data))
    .slice(0, recentLimit);
  const names = await studentNames(db, latest.map((a) => a.data.studentId));
  const titles = new Map(exams.map((e) => [e.id, e.titleAr]));

  return {
    exams: exams.map((exam) => ({ ...exam, code: codes.get(exam.id) ?? null, ...(counts.get(exam.id) ?? { finished: 0, running: 0 }) })),
    recent: latest.map((a) => ({
      ...resultRow(a.id, a.data, names),
      examId: a.data.examId,
      examTitleAr: titles.get(a.data.examId) ?? "امتحان محذوف",
    })),
  };
}

/** Who took this exam: students still inside first, then the finished ones from the highest score down. */
export async function listExamResults(
  db: Firestore,
  workspaceId: string,
  examId: string,
): Promise<{ rows: ExamResultRow[]; averagePercentage: number | null }> {
  if (!(await getExam(db, workspaceId, examId))) return { rows: [], averagePercentage: null };
  await settleExpiredAttempts(db, { workspaceId });
  const snap = await db.collection(COLLECTIONS.attempts).where("examId", "==", examId).get();
  const current = snap.docs.filter((doc) => !doc.data().superseded);
  const names = await studentNames(db, current.map((doc) => doc.data().studentId));
  const running = (r: ExamResultRow) => Number(r.status === "IN_PROGRESS");
  const rows = current
    .map((doc) => resultRow(doc.id, doc.data(), names))
    .sort((a, b) => running(b) - running(a) || b.percentage - a.percentage || (a.studentName ?? "").localeCompare(b.studentName ?? "", "ar"));
  return { rows, averagePercentage: averageOf(rows.filter((r) => !running(r)).map((r) => r.percentage)) };
}
