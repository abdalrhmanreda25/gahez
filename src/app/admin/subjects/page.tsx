import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ChevronLeft } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { Suspense } from "react";
import { PageHeader, StatusBadge } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminDb } from "@/lib/firebase/admin";
import { listChapters, listLessons, listSubjects } from "@/features/curriculum/service";
import { ImportDialog } from "@/features/import/components/import-dialog";
import { SubjectIcon } from "@/features/attempts/components/subject-icon";
import { arabicCount } from "@/lib/arabic-count";
import { gradeLabel } from "@/lib/grades";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "المواد والفصول" };

export default function SubjectsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
      <SubjectsContent />
    </Suspense>
  );
}

async function SubjectsContent() {
  await connection();
  const db = getAdminDb();
  const { workspaceId: ws } = await requireAdmin();
  const [subjects, chapters, lessons] = await Promise.all([listSubjects(db, ws), listChapters(db, ws), listLessons(db, ws)]);

  return (
    <>
      <PageHeader
        title="المواد والفصول"
        description="اضغط على المادة لتضيف فصولها ودروسها."
        actions={
          <>
            <ImportDialog kind="subjects" />
            <Link href="/admin/subjects/new" className={buttonVariants()}>إضافة مادة</Link>
          </>
        }
      />
      {subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="لا توجد مواد بعد"
          description="أضف أول مادة، ثم فصولها ودروسها."
          action={<Link href="/admin/subjects/new" className={buttonVariants()}>إضافة مادة</Link>}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {subjects.map((subject) => {
            const chapterCount = chapters.filter((c) => c.subjectId === subject.id).length;
            const lessonCount = lessons.filter((l) => l.subjectId === subject.id).length;
            return (
              <li key={subject.id}>
                <Link
                  href={`/admin/subjects/${subject.id}`}
                  className="group flex h-full items-center gap-4 rounded-2xl border border-border bg-card p-4 outline-none transition-colors hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:p-5"
                >
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                    <SubjectIcon slug={subject.slug} nameAr={subject.nameAr} className="size-7" />
                  </span>
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-lg leading-snug font-bold">{subject.nameAr}</span>
                      {!subject.isActive && <StatusBadge tone="neutral">مخفية</StatusBadge>}
                    </span>
                    <span className="block text-sm text-muted-foreground">{gradeLabel(subject.grade)}</span>
                    <span className="block text-sm">
                      {chapterCount === 0 ? "لا توجد فصول بعد" : arabicCount(chapterCount, "chapter")}
                      {lessonCount > 0 && `، ${arabicCount(lessonCount, "lesson")}`}
                    </span>
                  </span>
                  <ChevronLeft className="size-5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
