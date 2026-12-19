import Link from "next/link";
import { Check, ChevronLeft } from "lucide-react";
import { arabicCount } from "@/lib/arabic-count";
import type { SubjectDto } from "@/features/curriculum/service";
import type { StudentExam } from "../student-exams";
import { SubjectIcon } from "./subject-icon";

const MAX_BUBBLES = 10;

/** One subject. The whole card opens its exams. Each bubble is one exam, filled once it is done, as on an answer sheet. */
export function SubjectCard({ subject, exams }: { subject: SubjectDto; exams: StudentExam[] }) {
  const done = exams.filter((e) => e.state === "DONE").length;
  const left = exams.length - done;
  return (
    <Link
      href={`/subjects/${subject.id}`}
      className="group flex h-full items-center gap-4 rounded-2xl border border-border bg-card p-4 outline-none transition-colors hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:p-5"
    >
      <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <SubjectIcon slug={subject.slug} nameAr={subject.nameAr} className="size-7" />
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="block text-lg leading-snug font-bold">{subject.nameAr}</span>
        <span className="block text-sm text-muted-foreground">
          {exams.length === 0 ? "لا توجد امتحانات بعد" : left === 0 ? "أنهيت كل الامتحانات" : done === 0 ? arabicCount(exams.length, "exam") : `باقي ${arabicCount(left, "exam")}`}
        </span>
        {exams.length > 0 && exams.length <= MAX_BUBBLES && (
          <span className="flex flex-wrap gap-1.5 pt-1" aria-hidden="true">
            {Array.from({ length: exams.length }, (_, i) => (
              <span
                key={i}
                className={`flex size-4 items-center justify-center rounded-full ${i < done ? "bg-success text-white" : "border-2 border-input"}`}
              >
                {i < done && <Check className="size-3" strokeWidth={3.5} />}
              </span>
            ))}
          </span>
        )}
      </span>
      <ChevronLeft className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" aria-hidden="true" />
    </Link>
  );
}
