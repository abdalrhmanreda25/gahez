import { connection } from "next/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Disclosure } from "@/components/layout/disclosure";
import { gradeLabel } from "@/lib/grades";
import { PageHeader, StatusBadge } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminDb } from "@/lib/firebase/admin";
import { CurriculumManager } from "@/features/curriculum/components/curriculum-manager";
import { SubjectForm } from "@/features/curriculum/components/subject-form";
import { getSubject, listChapters, listLessons } from "@/features/curriculum/service";
import { ImportDialog } from "@/features/import/components/import-dialog";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "تفاصيل المادة" };

export default function SubjectDetailPage({ params }: { params: Promise<{ subjectId: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
      <SubjectDetailContent params={params} />
    </Suspense>
  );
}

async function SubjectDetailContent({ params }: { params: Promise<{ subjectId: string }> }) {
  await connection();
  const { subjectId } = await params;
  const db = getAdminDb();
  const { workspaceId: ws } = await requireAdmin();
  const subject = await getSubject(db, ws, subjectId);
  if (!subject) notFound();

  const [chapters, lessons] = await Promise.all([listChapters(db, ws, subjectId), listLessons(db, ws)]);
  const subjectLessons = lessons.filter((lesson) => lesson.subjectId === subjectId);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/subjects", label: "كل المواد" }}
        title={subject.nameAr}
        description={gradeLabel(subject.grade)}
        actions={!subject.isActive && <StatusBadge tone="neutral">مخفية عن الطلاب</StatusBadge>}
      />
      <div className="space-y-10">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">الفصول والدروس</h2>
            <div className="flex flex-wrap gap-2">
              <ImportDialog kind="chapters" />
              <ImportDialog kind="lessons" />
            </div>
          </div>
          <CurriculumManager subjectId={subjectId} chapters={chapters} lessons={subjectLessons} />
        </section>
        <Disclosure title="بيانات المادة" hint="الاسم والصف والسنة الدراسية، وظهورها للطلاب.">
          <SubjectForm subject={subject} />
        </Disclosure>
      </div>
    </>
  );
}
