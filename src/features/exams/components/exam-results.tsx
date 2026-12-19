import { arabicCount } from "@/lib/arabic-count";
import { arabicDay } from "@/lib/dates";
import type { ExamResultRow } from "../overview";
import { DELETED_STUDENT, ResultRow } from "./result-row";

/** Who took the exam and what they got. Each row opens the student. */
export function ExamResults({ rows, averagePercentage }: { rows: ExamResultRow[]; averagePercentage: number | null }) {
  const finished = rows.filter((r) => r.status !== "IN_PROGRESS").length;
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-xl font-bold">النتائج</h2>
        {averagePercentage !== null && (
          <p className="text-muted-foreground">
            أداه {arabicCount(finished, "student")}، والمتوسط{" "}
            <bdi dir="ltr" className="font-bold text-foreground tabular-nums">
              {averagePercentage}%
            </bdi>
          </p>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-input px-5 py-6 text-muted-foreground">
          لم يؤده أحد بعد. ستظهر هنا أسماء الطلاب ودرجاتهم.
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {rows.map((r) => (
            <li key={r.attemptId}>
              <ResultRow studentId={r.studentId} studentName={r.studentName}>
                <span className="min-w-0 flex-1 font-bold">{r.studentName ?? DELETED_STUDENT}</span>
                {r.status === "IN_PROGRESS" ? (
                  <span className="text-sm font-medium text-warning">داخل الامتحان الآن</span>
                ) : (
                  <>
                    {r.submittedAtMs !== null && <span className="hidden text-sm text-muted-foreground sm:block">{arabicDay(r.submittedAtMs)}</span>}
                    <bdi dir="ltr" className="w-20 text-start font-bold tabular-nums">
                      {r.score} / {r.maxScore}
                    </bdi>
                  </>
                )}
              </ResultRow>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
