import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Clock } from "lucide-react";
import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState } from "@/components/feedback/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { arabicCount } from "@/lib/arabic-count";
import { listSubjects } from "@/features/curriculum/service";
import { examHref, listStudentExams } from "@/features/attempts/student-exams";
import { ExamRow } from "@/features/attempts/components/exam-row";
import { SubjectCard } from "@/features/attempts/components/subject-card";
import { getStudentGrade } from "@/features/students/service";
import { gradeLabel } from "@/lib/grades";

export const metadata: Metadata = { title: "الرئيسية" };

const LATEST_RESULTS = 5;

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await connection();
  const user = await requireRole("STUDENT");
  const db = getAdminDb();
  const grade = await getStudentGrade(db, user.uid);
  const [subjects, exams] = await Promise.all([listSubjects(db, user.workspaceId), listStudentExams(db, user.uid, user.workspaceId, grade)]);

  // A hidden subject still shows while it holds an exam the student may take, so no exam is out of reach.
  const cards = subjects
    .map((subject) => ({ subject, exams: exams.filter((e) => e.subjectId === subject.id) }))
    .filter((c) => c.exams.length > 0 || (c.subject.isActive && c.subject.grade === grade))
    .sort((a, b) => Number(b.exams.length > 0) - Number(a.exams.length > 0));
  const withoutSubject = exams.filter((e) => !subjects.some((s) => s.id === e.subjectId));

  const running = exams.filter((e) => e.state === "IN_PROGRESS");
  const results = exams.filter((e) => e.state === "DONE").sort((a, b) => (b.submittedAtMs ?? 0) - (a.submittedAtMs ?? 0));
  const scored = results.filter((e) => e.score !== null && e.maxScore > 0);
  const average = scored.length ? Math.round((scored.reduce((sum, e) => sum + e.score! / e.maxScore, 0) / scored.length) * 100) : null;
  const firstName = user.displayName.split(" ")[0] || "";

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <header className="space-y-1">
        <h1 className="text-3xl leading-snug font-bold">{`أهلًا${firstName ? ` ${firstName}` : ""}`}</h1>
        <p className="text-muted-foreground">{gradeLabel(grade)}</p>
      </header>

      {running.map((exam) => (
        <section key={exam.id} aria-label="امتحان لم تسلّمه" className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-primary p-6 text-primary-foreground">
          <div className="min-w-0 space-y-1.5">
            <p className="flex items-center gap-2 text-sm">
              <Clock className="size-4" aria-hidden="true" />
              الوقت يمر، وباقي {arabicCount(exam.minutesLeft ?? 0, "minute")}
            </p>
            <h2 className="text-lg leading-relaxed font-bold">{exam.titleAr}</h2>
          </div>
          <Link href={examHref(exam)} className={buttonVariants({ size: "lg", variant: "secondary", className: "w-full sm:w-auto" })}>
            أكمل الامتحان
          </Link>
        </section>
      ))}

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">المواد</h2>
          {cards.length > 0 && <p className="text-sm text-muted-foreground">اضغط على المادة لترى امتحاناتها.</p>}
        </div>
        {cards.length === 0 ? (
          <EmptyState icon={BookOpen} title="لا توجد مواد لصفك بعد" description="ستظهر المواد هنا عندما يضيفها المدرس." />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {cards.map((c) => (
              <li key={c.subject.id}>
                <SubjectCard subject={c.subject} exams={c.exams} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {withoutSubject.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">امتحانات أخرى</h2>
          <ul className="space-y-3">
            {withoutSubject.map((exam) => (
              <li key={exam.id}>
                <ExamRow exam={exam} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="text-xl font-bold">نتائجك</h2>
          {average !== null && (
            <p className="text-sm text-muted-foreground">
              متوسط درجاتك{" "}
              <bdi dir="ltr" className="font-bold text-foreground tabular-nums">
                {average}%
              </bdi>
            </p>
          )}
        </div>
        {results.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-input px-5 py-6 text-sm text-muted-foreground">
            بعد تسليم أول امتحان ستجد هنا درجتك، وإجاباتك الصحيحة والخاطئة.
          </p>
        ) : (
          <ul className="space-y-3">
            {results.slice(0, LATEST_RESULTS).map((exam) => (
              <li key={exam.id}>
                <ExamRow exam={exam} />
              </li>
            ))}
          </ul>
        )}
        {results.length > LATEST_RESULTS && <p className="text-sm text-muted-foreground">هذه آخر {LATEST_RESULTS} نتائج. ستجد الباقي داخل كل مادة.</p>}
      </section>
    </div>
  );
}
