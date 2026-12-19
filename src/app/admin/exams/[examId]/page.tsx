import { connection } from "next/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader, StatusBadge } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminDb } from "@/lib/firebase/admin";
import { listSubjects } from "@/features/curriculum/service";
import { ExamComposer, type ComposedItem } from "@/features/exams/components/exam-composer";
import { ExamConfigForm } from "@/features/exams/components/exam-config-form";
import { readinessIssues } from "@/features/exams/composition";
import { countExamAttempts, getAccessCode, getExam, getExamComposition, listAddableQuestions } from "@/features/exams/service";
import { DeleteExamButton } from "@/features/exams/components/delete-exam-button";
import { ReopenAllButton } from "@/features/students/components/student-actions";
import { ReviewPolicyForm } from "@/features/exams/components/review-policy-form";
import { CloneExamButton } from "@/features/exams/components/clone-exam-button";
import { AccessCodePanel } from "@/features/exams/components/access-code-panel";
import { Disclosure, ManageRow } from "@/components/layout/disclosure";
import { ArchiveExamButton, CloseExamButton } from "@/features/exams/components/exam-lifecycle";
import { ExamPreview } from "@/features/exams/components/exam-preview";
import { ExamResults } from "@/features/exams/components/exam-results";
import { listExamResults } from "@/features/exams/overview";
import { arabicCount } from "@/lib/arabic-count";
import { gradeLabel } from "@/lib/grades";
import { EXAM_STATUS_AR, QUESTION_TYPE_AR } from "@/lib/labels";
import { ImportDialog } from "@/features/import/components/import-dialog";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "تفاصيل الامتحان" };

export default function ExamDetailPage({ params }: { params: Promise<{ examId: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <ExamDetailContent params={params} />
    </Suspense>
  );
}

async function ExamDetailContent({ params }: { params: Promise<{ examId: string }> }) {
  await connection();
  const { examId } = await params;
  const db = getAdminDb();
  const { workspaceId: ws } = await requireAdmin();
  const exam = await getExam(db, ws, examId);
  if (!exam) notFound();

  const [composition, subjects] = await Promise.all([getExamComposition(db, ws, examId), listSubjects(db, ws)]);
  const issues = exam.status === "DRAFT" ? readinessIssues(composition, exam.durationSeconds, exam.maxScore) : [];
  const pool =
    exam.status === "DRAFT"
      ? await listAddableQuestions(db, ws, exam.subjectId, composition.map((c) => c.questionId))
      : [];

  const items: ComposedItem[] = composition.map((c) => ({
    questionId: c.questionId,
    order: c.order,
    points: c.points,
    statementAr: c.statementAr,
    statement: c.bank?.statement ?? "",
    type: c.type ? QUESTION_TYPE_AR[c.type] : "",
    options: c.options.map((o) => ({ id: o.id, text: o.text, textAr: o.textAr })),
    hasKey: c.correctOptionId !== null,
    correctOptionId: c.correctOptionId,
    mediaReferences: c.bank?.mediaReferences ?? [],
  }));

  const subject = subjects.find((s) => s.id === exam.subjectId);
  const isDraft = exam.status === "DRAFT";
  const [attemptCount, accessCode, results] = await Promise.all([
    countExamAttempts(db, ws, examId),
    getAccessCode(db, ws, examId),
    isDraft ? { rows: [], averagePercentage: null } : listExamResults(db, ws, examId),
  ]);
  const configForm = (
    <ExamConfigForm
      subjects={subjects.filter((s) => s.isActive || s.id === exam.subjectId).map((s) => ({ id: s.id, nameAr: s.nameAr }))}
      exam={exam}
      readOnly={!isDraft}
    />
  );
  const deleteRow = (
    <ManageRow title="حذف الامتحان" text={attemptCount > 0 ? "لا يمكن حذفه لأن طلابًا بدؤوه." : "لم يبدأه أي طالب. الحذف نهائي، وأسئلته تبقى في البنك."}>
      <DeleteExamButton examId={exam.id} disabled={attemptCount > 0} />
    </ManageRow>
  );

  return (
    <>
      <PageHeader
        back={{ href: "/admin/exams", label: "كل الامتحانات" }}
        title={exam.titleAr}
        description={
          <>
            {subject ? `${subject.nameAr}، ` : ""}
            {gradeLabel(exam.grade)}
            <br />
            {exam.questionCount > 0 ? `${arabicCount(exam.questionCount, "question")} في ` : "المدة "}
            {arabicCount(Math.round(exam.durationSeconds / 60), "minute")}
            {exam.maxScore > 0 && `، والدرجة من ${exam.maxScore}`}
          </>
        }
        actions={
          <>
            <StatusBadge tone={exam.status === "PUBLISHED" ? "success" : isDraft ? "warning" : "neutral"}>{EXAM_STATUS_AR[exam.status]}</StatusBadge>
            {exam.archived && <StatusBadge tone="neutral">مؤرشف</StatusBadge>}
          </>
        }
      />
      {isDraft ? (
        <div className="space-y-10">
          <ExamComposer
            examId={exam.id}
            items={items}
            pool={pool.map((q) => ({ id: q.id, statementAr: q.statementAr, statement: q.statement, difficulty: q.difficulty }))}
            issues={issues}
            importButton={<ImportDialog kind="examQuestions" examId={exam.id} />}
          />
          {items.length > 0 && (
            <Disclosure title="معاينة الامتحان" hint="كما يراه الطالب، مع الإجابات الصحيحة لك فقط.">
              <ExamPreview items={items} />
            </Disclosure>
          )}
          <section className="space-y-4">
            <h2 className="text-xl font-bold">إعدادات الامتحان</h2>
            {configForm}
          </section>
          <ul className="rounded-2xl border border-border bg-card">{deleteRow}</ul>
        </div>
      ) : (
        <div className="space-y-10">
          {exam.status === "PUBLISHED" ? (
            <AccessCodePanel examId={exam.id} code={accessCode} />
          ) : (
            <p className="rounded-2xl bg-muted px-5 py-4 leading-relaxed">هذا الامتحان مغلق. لا يستطيع أي طالب بدءه، والنتائج محفوظة.</p>
          )}
          <ExamResults rows={results.rows} averagePercentage={results.averagePercentage} />
          <section className="space-y-3">
            <h2 className="mb-4 text-xl font-bold">محتوى الامتحان</h2>
            <Disclosure title="الأسئلة والإجابات" hint={arabicCount(items.length, "question")}>
              <ExamPreview items={items} />
            </Disclosure>
            <Disclosure title="إعدادات الامتحان" hint="مقفلة بعد النشر.">
              {configForm}
            </Disclosure>
          </section>
          <ReviewPolicyForm
            examId={exam.id}
            initial={{
              showScoreAfterSubmit: exam.showScoreAfterSubmit,
              showCorrectAnswersAfterSubmit: exam.showCorrectAnswersAfterSubmit,
              showExplanationsAfterSubmit: exam.showExplanationsAfterSubmit,
            }}
          />
          <section className="space-y-4">
            <h2 className="text-xl font-bold">إدارة الامتحان</h2>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              <ManageRow title="تعديل الأسئلة أو المدة" text="لا يتغير الامتحان بعد نشره. أنشئ نسخة منه، وعدّلها، ثم انشرها.">
                <CloneExamButton examId={exam.id} />
              </ManageRow>
              <ManageRow title="إعادة الامتحان للجميع" text="يستطيع كل من أنهاه أن يعيده، ونتيجته السابقة تبقى محفوظة. لطالب واحد، افتح صفحته من النتائج.">
                <ReopenAllButton examId={exam.id} />
              </ManageRow>
              {exam.status === "PUBLISHED" && (
                <ManageRow title="إغلاق الامتحان" text="لا يستطيع طالب جديد أن يبدأه. النتائج تبقى محفوظة.">
                  <CloseExamButton examId={exam.id} />
                </ManageRow>
              )}
              {exam.status === "CLOSED" && !exam.archived && (
                <ManageRow title="نقله إلى الأرشيف" text="يختفي من قائمة الامتحانات، ولا يُحذف منه شيء.">
                  <ArchiveExamButton examId={exam.id} />
                </ManageRow>
              )}
              {deleteRow}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
