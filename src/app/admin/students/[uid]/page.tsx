import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader, StatusBadge } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminDb } from "@/lib/firebase/admin";
import { getStudent, getStudentStats, listStudentAttempts } from "@/features/students/service";
import { arabicCount } from "@/lib/arabic-count";
import { gradeLabel } from "@/lib/grades";
import { DeleteStudentButton, StudentEditForm } from "@/features/students/components/student-manage";
import { ManageRow } from "@/components/layout/disclosure";
import { StudentExams, StudentLessons, StudentSummary } from "@/features/students/components/student-progress";
import { ActiveToggle } from "@/features/students/components/student-actions";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "الطالب" };

export default function StudentPage({ params }: { params: Promise<{ uid: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
      <StudentContent params={params} />
    </Suspense>
  );
}

async function StudentContent({ params }: { params: Promise<{ uid: string }> }) {
  await connection();
  const { uid } = await params;
  const db = getAdminDb();
  const { workspaceId: ws } = await requireAdmin();
  const student = await getStudent(db, ws, uid);
  if (!student) notFound();
  const [attempts, stats] = await Promise.all([listStudentAttempts(db, ws, uid), getStudentStats(db, ws, uid)]);
  const current = attempts.filter((a) => !a.superseded);
  const history = attempts.filter((a) => a.superseded);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/students", label: "كل الطلاب" }}
        title={student.displayName || student.email}
        description={
          <>
            {gradeLabel(student.grade)}
            <br />
            <bdi dir="ltr" className="break-all">
              {student.email}
            </bdi>
          </>
        }
        actions={!student.isActive && <StatusBadge tone="neutral">موقوف</StatusBadge>}
      />
      <div className="space-y-10">
        {stats.completed > 0 && <StudentSummary stats={stats} />}
        <StudentExams attempts={current} details={stats.exams} />
        <StudentLessons lessons={stats.lessons} />
        {/* With one subject this would only repeat the average above. */}
        {stats.subjects.length > 1 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold">مستواه في المواد</h2>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              {stats.subjects.map((sub) => (
                <li key={sub.subjectId} className="flex items-center justify-between gap-4 p-4 sm:px-5">
                  <span className="min-w-0">
                    <span className="block font-bold">{sub.nameAr || "مادة محذوفة"}</span>
                    <span className="block text-sm text-muted-foreground">{arabicCount(sub.exams, "exam")}</span>
                  </span>
                  <bdi dir="ltr" className="font-bold tabular-nums">
                    {sub.averagePercentage}%
                  </bdi>
                </li>
              ))}
            </ul>
          </section>
        )}
        {history.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold">محاولات سابقة (محفوظة)</h2>
            <ul className="divide-y divide-border rounded-2xl bg-muted">
              {history.map((a) => (
                <li key={a.attemptId} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
                  <span className="min-w-0 leading-relaxed">{a.examTitleAr}</span>
                  <bdi dir="ltr" className="shrink-0 font-bold tabular-nums">
                    {a.score ?? "—"} / {a.maxScore}
                  </bdi>
                </li>
              ))}
            </ul>
          </section>
        )}
        <StudentEditForm uid={student.uid} displayName={student.displayName} email={student.email} grade={student.grade} />
        <section className="space-y-4">
          <h2 className="text-xl font-bold">إدارة الحساب</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            <ManageRow
              title={student.isActive ? "إيقاف الحساب" : "تفعيل الحساب"}
              text={student.isActive ? "لا يستطيع الطالب الدخول حتى تفعّله من جديد. نتائجه تبقى محفوظة." : "الحساب موقوف الآن. التفعيل يسمح للطالب بالدخول."}
            >
              <ActiveToggle uid={student.uid} isActive={student.isActive} />
            </ManageRow>
            <ManageRow
              title="حذف الطالب"
              text={stats.inProgress > 0 ? "الطالب داخل امتحان الآن. يمكنك حذفه بعد أن ينتهي." : "الحذف نهائي. نتائجه تبقى في السجل."}
            >
              <DeleteStudentButton uid={student.uid} disabled={stats.inProgress > 0} />
            </ManageRow>
          </ul>
        </section>
      </div>
    </>
  );
}
