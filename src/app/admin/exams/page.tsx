import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminDb } from "@/lib/firebase/admin";
import { listSubjects } from "@/features/curriculum/service";
import { getExamsOverview } from "@/features/exams/overview";
import { ExamList } from "@/features/exams/components/exam-list";
import { CONTENT_PACKS } from "@/features/content-packs/packs";
import { ReadyExams } from "@/features/content-packs/components/ready-exams";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "الامتحانات" };

// Adding a ready exam writes dozens of questions in one server action.
export const maxDuration = 300;

export default function ExamsPage() {
  return (
    <>
      <PageHeader
        title="الامتحانات"
        description="اضغط على الامتحان لترى من أداه ودرجاتهم."
        actions={<Link href="/admin/exams/new" className={buttonVariants()}>امتحان جديد</Link>}
      />
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
        <ExamsContent />
      </Suspense>
    </>
  );
}

async function ExamsContent() {
  await connection();
  const db = getAdminDb();
  const { workspaceId: ws } = await requireAdmin();
  const [{ exams }, subjects] = await Promise.all([getExamsOverview(db, ws), listSubjects(db, ws)]);
  const active = exams.filter((e) => !e.archived);
  const archived = exams.filter((e) => e.archived);
  const groups = [
    { title: "مسودات لم تُنشر", exams: active.filter((e) => e.status === "DRAFT") },
    { title: "منشورة", exams: active.filter((e) => e.status === "PUBLISHED") },
    { title: "مغلقة", exams: active.filter((e) => e.status === "CLOSED") },
  ].filter((g) => g.exams.length > 0);

  const titles = new Set(exams.map((e) => e.titleAr));
  const packs = CONTENT_PACKS.filter(({ pack }) => !titles.has(pack.exam.titleAr)).map(({ id, pack }) => ({
    id,
    titleAr: pack.exam.titleAr,
    questionCount: pack.questions.length,
    durationMinutes: pack.exam.durationMinutes,
  }));

  return (
    <div className="space-y-10">
      {exams.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title="لا توجد امتحانات بعد"
          description={packs.length > 0 ? "أضف امتحانًا من الامتحانات الجاهزة بالأسفل، أو أنشئ امتحانك بنفسك." : "أنشئ أول امتحان، ثم أضف أسئلته وانشره."}
        />
      )}
      {groups.map((group) => (
        <section key={group.title} className="space-y-4">
          <h2 className="text-xl font-bold">{group.title}</h2>
          <ExamList exams={group.exams} subjects={subjects} />
        </section>
      ))}
      {packs.length > 0 && <ReadyExams packs={packs} />}
      {archived.length > 0 && (
        <details className="space-y-4">
          <summary className="w-fit cursor-pointer rounded-lg py-2 font-medium text-muted-foreground">الأرشيف ({archived.length})</summary>
          <ExamList exams={archived} subjects={subjects} />
        </details>
      )}
    </div>
  );
}
