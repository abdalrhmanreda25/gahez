import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState } from "@/components/feedback/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { arabicCount } from "@/lib/arabic-count";
import { getSubject } from "@/features/curriculum/service";
import { listStudentExams } from "@/features/attempts/student-exams";
import { BackLink } from "@/features/attempts/components/back-link";
import { ExamRow } from "@/features/attempts/components/exam-row";
import { SubjectIcon } from "@/features/attempts/components/subject-icon";
import { getStudentGrade } from "@/features/students/service";

export const metadata: Metadata = { title: "امتحانات المادة" };

export default function SubjectPage({ params }: { params: Promise<{ subjectId: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <SubjectContent params={params} />
    </Suspense>
  );
}

async function SubjectContent({ params }: { params: Promise<{ subjectId: string }> }) {
  await connection();
  const { subjectId } = await params;
  const user = await requireRole("STUDENT");
  const db = getAdminDb();
  const grade = await getStudentGrade(db, user.uid);
  const [subject, allExams] = await Promise.all([
    getSubject(db, user.workspaceId, subjectId),
    listStudentExams(db, user.uid, user.workspaceId, grade),
  ]);
  const exams = allExams.filter((e) => e.subjectId === subjectId);
  // Same rule as the home page: the student's own year, or a subject that holds an exam of theirs.
  if (!subject || (exams.length === 0 && !(subject.isActive && subject.grade === grade))) notFound();

  const done = exams.filter((e) => e.state === "DONE").length;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-4">
        <BackLink href="/dashboard">كل المواد</BackLink>
        <header className="flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <SubjectIcon slug={subject.slug} nameAr={subject.nameAr} className="size-7" />
          </span>
          <div className="min-w-0">
            <h1 className="text-3xl leading-snug font-bold">{subject.nameAr}</h1>
            {exams.length > 0 && (
              <p className="text-muted-foreground">
                {done === 0 ? arabicCount(exams.length, "exam") : done === exams.length ? "أنهيت كل الامتحانات" : `أنهيت ${done} من ${exams.length}`}
              </p>
            )}
          </div>
        </header>
      </div>

      {exams.length === 0 ? (
        <EmptyState icon={ClipboardList} title="لا توجد امتحانات في هذه المادة بعد" description="عندما ينشر المدرس امتحانًا سيظهر هنا." />
      ) : (
        <ul className="space-y-3">
          {exams.map((exam) => (
            <li key={exam.id}>
              <ExamRow exam={exam} subjectName={subject.nameAr} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
