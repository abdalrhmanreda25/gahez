import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { StatusBadge } from "@/components/layout/page-header";
import { SubjectIcon } from "@/features/attempts/components/subject-icon";
import type { SubjectDto } from "@/features/curriculum/service";
import { arabicCount } from "@/lib/arabic-count";
import { gradeLabel } from "@/lib/grades";
import type { ExamOverview } from "../overview";
import { CopyCodeButton } from "./copy-code-button";

function attendance(exam: ExamOverview): string | null {
  if (exam.status === "DRAFT") return exam.questionCount ? arabicCount(exam.questionCount, "question") : "لم تُضف أسئلة بعد";
  if (exam.finished === 0 && exam.running > 0) return null;
  if (exam.finished === 0) return "لم يؤده أحد بعد";
  return `أداه ${arabicCount(exam.finished, "student")}`;
}

/** Exams as rows. The whole row opens the exam; the copy button stays a separate target above it. */
export function ExamList({ exams, subjects }: { exams: ExamOverview[]; subjects: SubjectDto[] }) {
  const subjectOf = new Map(subjects.map((s) => [s.id, s]));
  return (
    <ul className="space-y-3">
      {exams.map((exam) => {
        const subject = subjectOf.get(exam.subjectId);
        return (
          <li
            key={exam.id}
            className="relative flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-border bg-card p-4 transition-colors focus-within:border-foreground hover:border-foreground sm:p-5"
          >
            <span className="flex size-12 shrink-0 items-center justify-center self-start rounded-2xl bg-muted">
              <SubjectIcon slug={subject?.slug ?? ""} nameAr={subject?.nameAr ?? ""} className="size-6" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <Link
                href={`/admin/exams/${exam.id}`}
                className="block rounded-sm leading-relaxed font-bold outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
              >
                {exam.titleAr}
              </Link>
              <p className="text-sm text-muted-foreground">{gradeLabel(exam.grade)}</p>
              <p className="text-sm">
                {attendance(exam)}
                {exam.running > 0 && (
                  <span className="font-medium text-warning">
                    {exam.finished > 0 && "، و"}
                    {arabicCount(exam.running, "student")} داخل الامتحان الآن
                  </span>
                )}
              </p>
            </div>
            {exam.status === "PUBLISHED" && (
              <div className="flex basis-full items-center justify-between gap-3 ps-16 sm:basis-auto sm:ps-0">
                {exam.code ? (
                  <>
                    <p className="text-sm text-muted-foreground">
                      الكود{" "}
                      <bdi dir="ltr" className="ms-1 font-mono text-lg font-bold tracking-widest text-foreground">
                        {exam.code}
                      </bdi>
                    </p>
                    <div className="relative z-10">
                      <CopyCodeButton code={exam.code} examTitle={exam.titleAr} />
                    </div>
                  </>
                ) : (
                  <StatusBadge tone="warning">بلا كود</StatusBadge>
                )}
              </div>
            )}
            <ChevronLeft className="hidden size-5 shrink-0 text-muted-foreground sm:block" aria-hidden="true" />
          </li>
        );
      })}
    </ul>
  );
}
