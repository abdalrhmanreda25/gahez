import Link from "next/link";
import { Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { arabicCount } from "@/lib/arabic-count";
import { examHref, type StudentExam } from "../student-exams";

/** "امتحان الفيزياء - الفصل الأول" inside the physics page needs only "الفصل الأول". */
function titleInside(title: string, subjectName?: string): string {
  if (!subjectName) return title;
  const prefix = `امتحان ${subjectName}`;
  if (!title.startsWith(prefix)) return title;
  return title.slice(prefix.length).replace(/^\s*[-–:]\s*/, "").trim() || title;
}

const ACTION = { NEW: "ادخل الامتحان", IN_PROGRESS: "أكمل الامتحان", DONE: "راجع إجاباتك" } as const;

/** One exam: what it is, where the student stands, and the one thing to do next. The whole row is the link. */
export function ExamRow({ exam, subjectName }: { exam: StudentExam; subjectName?: string }) {
  const done = exam.state === "DONE";
  const running = exam.state === "IN_PROGRESS";
  return (
    <Link
      href={examHref(exam)}
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-card p-4 outline-none transition-colors hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:p-5 ${running ? "border-warning" : "border-border"}`}
    >
      <span
        aria-hidden="true"
        className={`flex size-7 shrink-0 items-center justify-center self-start rounded-full ${done ? "bg-success text-white" : running ? "border-2 border-warning" : "border-2 border-input"}`}
      >
        {done && <Check className="size-4" strokeWidth={3.5} />}
        {running && <span className="size-3 rounded-full bg-warning" />}
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="block leading-relaxed font-bold">{titleInside(exam.titleAr, subjectName)}</span>
        <span className={`block text-sm ${running ? "font-medium text-warning" : "text-muted-foreground"}`}>
          {running ? `بدأته، وباقي ${arabicCount(exam.minutesLeft ?? 0, "minute")}` : `${arabicCount(exam.questionCount, "question")} في ${arabicCount(exam.minutes, "minute")}`}
        </span>
      </span>
      <span className="flex basis-full items-center justify-between gap-4 ps-11 sm:basis-auto sm:ps-0">
        {done && exam.score !== null && (
          <span className="text-lg font-bold tabular-nums">
            <bdi dir="ltr">
              {exam.score} / {exam.maxScore}
            </bdi>
          </span>
        )}
        <span className={buttonVariants({ variant: done ? "outline" : "default", className: "ms-auto" })}>{ACTION[exam.state]}</span>
      </span>
    </Link>
  );
}
