import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { arabicCount } from "@/lib/arabic-count";
import { arabicDay } from "@/lib/dates";
import { MONITORING_ENABLED } from "@/lib/features";
import type { StudentAttemptRow, StudentExamStat, StudentStats } from "../service";
import { ReopenAttemptButton } from "./student-actions";

const WEAKEST = 5;

/** The three numbers a teacher asks about first. */
export function StudentSummary({ stats }: { stats: StudentStats }) {
  const answered = stats.totalCorrect + stats.totalWrong + stats.totalBlank;
  const items: { label: string; value: ReactNode }[] = [
    { label: "متوسط الدرجات", value: <bdi dir="ltr">{stats.averagePercentage}%</bdi> },
    { label: "امتحانات أنهاها", value: stats.completed },
    { label: "إجابات صحيحة", value: <bdi dir="ltr">{`${stats.totalCorrect} / ${answered}`}</bdi> },
  ];
  return (
    <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card py-5">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse gap-1 px-3 text-center sm:px-5">
          <dt className="text-xs text-muted-foreground sm:text-sm">{item.label}</dt>
          <dd className="text-xl font-bold tabular-nums sm:text-3xl">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One row per exam: what the student got, and the way to let them take it again. */
export function StudentExams({ attempts, details }: { attempts: StudentAttemptRow[]; details: StudentExamStat[] }) {
  const detailOf = new Map(details.map((d) => [d.attemptId, d]));
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">الامتحانات</h2>
      {attempts.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-input px-5 py-6 text-muted-foreground">لم يبدأ أي امتحان بعد.</p>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {attempts.map((a) => {
            const d = detailOf.get(a.attemptId);
            return (
              <li key={a.attemptId} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 sm:p-5">
                <div className="min-w-0 flex-1 basis-64 space-y-1">
                  <p className="leading-relaxed font-bold">{a.examTitleAr}</p>
                  {a.status === "IN_PROGRESS" ? (
                    <p className="text-sm font-medium text-warning">داخل الامتحان الآن</p>
                  ) : (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {d && `${d.correct} صح، ${d.wrong} خطأ${d.blank > 0 ? `، ${d.blank} بلا إجابة` : ""}. `}
                      {a.submittedAtMs !== null && `سلّمه ${arabicDay(a.submittedAtMs)}`}
                      {d?.durationMinutes ? ` بعد ${arabicCount(d.durationMinutes, "minute")}.` : a.submittedAtMs !== null && "."}
                    </p>
                  )}
                  {a.fullscreenExits > 0 && <p className="text-sm text-warning">خرج من ملء الشاشة {arabicCount(a.fullscreenExits, "time")}.</p>}
                </div>
                {a.status === "IN_PROGRESS" ? (
                  MONITORING_ENABLED && (
                    <Link href={`/admin/monitor/${a.attemptId}`} className={buttonVariants({ variant: "outline" })}>
                      مشاهدة الكاميرا
                    </Link>
                  )
                ) : (
                  <div className="flex flex-wrap items-center gap-4">
                    <bdi dir="ltr" className="text-lg font-bold tabular-nums">
                      {a.score ?? "—"} / {a.maxScore}
                    </bdi>
                    <ReopenAttemptButton attemptId={a.attemptId} disabled={false} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

type Lesson = StudentStats["lessons"][number];

/** Lessons come weakest first, so the top of the list is what to revise. */
export function StudentLessons({ lessons }: { lessons: Lesson[] }) {
  if (lessons.length === 0) return null;
  const rest = lessons.slice(WEAKEST);
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">مستواه في الدروس</h2>
        {lessons.length > 1 && <p className="text-muted-foreground">من الأضعف إلى الأقوى.</p>}
      </div>
      <div className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <LessonBars lessons={lessons.slice(0, WEAKEST)} />
        {rest.length > 0 && (
          <details className="space-y-4">
            <summary className="w-fit cursor-pointer rounded-lg py-1 font-medium">باقي الدروس ({rest.length})</summary>
            <LessonBars lessons={rest} />
          </details>
        )}
      </div>
    </section>
  );
}

function LessonBars({ lessons }: { lessons: Lesson[] }) {
  return (
    <ul className="space-y-4">
      {lessons.map((l) => (
        <li key={l.lessonId} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="min-w-0 font-medium">{l.titleAr}</span>
            <span className="shrink-0 text-sm text-muted-foreground">
              {l.correct} صح من {l.total}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div
              className={`h-full rounded-full ${l.percentage < 50 ? "bg-destructive" : l.percentage < 75 ? "bg-warning" : "bg-success"}`}
              style={{ width: `${l.percentage}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
