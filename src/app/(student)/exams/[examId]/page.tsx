import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Save, Timer } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { getAttemptIdState, getExamForStudent } from "@/features/attempts/service";
import { StartExamButton } from "@/features/attempts/components/start-exam-button";
import { BackLink } from "@/features/attempts/components/back-link";
import { getSubject } from "@/features/curriculum/service";
import { arabicCount } from "@/lib/arabic-count";
import { getStudentGrade } from "@/features/students/service";

export const metadata: Metadata = { title: "تفاصيل الامتحان" };

const RULES = [
  { icon: Timer, text: "الوقت يبدأ عندما تضغط «ابدأ الامتحان»، ولا يتوقف لو أغلقت الصفحة. عند انتهائه يُسلَّم الامتحان وحده." },
  { icon: Save, text: "كل إجابة تُحفظ فور اختيارها. لو انقطع الاتصال أو أغلقت الصفحة، ارجع وأكمل." },
  { icon: CircleCheck, text: "لك محاولة واحدة. بعد التسليم ترى إجاباتك الصحيحة والخاطئة." },
];

export default function ExamInstructionsPage({ params }: { params: Promise<{ examId: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <ExamInstructionsContent params={params} />
    </Suspense>
  );
}

async function ExamInstructionsContent({ params }: { params: Promise<{ examId: string }> }) {
  await connection();
  const { examId } = await params;
  const user = await requireRole("STUDENT");
  const db = getAdminDb();
  const exam = await getExamForStudent(db, user.workspaceId, examId, await getStudentGrade(db, user.uid));
  if (!exam) notFound();
  const attempt = await getAttemptIdState(db, user.uid, examId);

  const subject = await getSubject(db, user.workspaceId, exam.subjectId);
  const facts = [arabicCount(exam.questionCount, "question"), arabicCount(Math.round(exam.durationSeconds / 60), "minute"), arabicCount(exam.maxScore, "point")];

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="space-y-4">
        {subject ? <BackLink href={`/subjects/${subject.id}`}>امتحانات {subject.nameAr}</BackLink> : <BackLink href="/dashboard">الرئيسية</BackLink>}
        <header className="space-y-3">
          <h1 className="text-2xl leading-relaxed font-bold sm:text-3xl sm:leading-relaxed">{exam.titleAr}</h1>
          {exam.description && <p className="leading-relaxed text-muted-foreground">{exam.description}</p>}
          <ul className="flex flex-wrap gap-2" aria-label="تفاصيل الامتحان">
            {facts.map((fact) => (
              <li key={fact} className="rounded-full border border-input bg-card px-4 py-1.5 text-sm font-medium">
                {fact}
              </li>
            ))}
          </ul>
        </header>
      </div>

      {!attempt && (
        <>
          <section className="space-y-4">
            <h2 className="text-lg font-bold">قبل أن تبدأ</h2>
            <ul className="space-y-3">
              {RULES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3 leading-relaxed">
                  <Icon className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </section>
          <StartExamButton examId={exam.id} />
        </>
      )}

      {attempt?.status === "IN_PROGRESS" && (
        <section className="space-y-4 rounded-3xl border border-warning bg-card p-6">
          <p className="leading-relaxed">بدأت هذا الامتحان ولم تسلّمه. الوقت يمر، وإجاباتك محفوظة.</p>
          <Link href={`/attempts/${attempt.attemptId}`} className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}>
            أكمل الامتحان
          </Link>
        </section>
      )}

      {attempt && attempt.status !== "IN_PROGRESS" && (
        <section className="space-y-4 rounded-3xl border border-border bg-card p-6">
          <p className="flex items-center gap-2 font-medium">
            <CircleCheck className="size-5 text-success" aria-hidden="true" />
            سلّمت هذا الامتحان.
          </p>
          <Link href={`/attempts/${attempt.attemptId}`} className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}>
            راجع إجاباتك
          </Link>
        </section>
      )}
    </div>
  );
}
