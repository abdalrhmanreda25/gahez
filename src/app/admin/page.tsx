import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminDb } from "@/lib/firebase/admin";
import { requireRole } from "@/lib/auth/session";
import { arabicCount } from "@/lib/arabic-count";
import { arabicDay } from "@/lib/dates";
import { listSubjects } from "@/features/curriculum/service";
import { ExamList } from "@/features/exams/components/exam-list";
import { DELETED_STUDENT, ResultRow } from "@/features/exams/components/result-row";
import { getExamsOverview, type ExamOverview } from "@/features/exams/overview";
import { PendingRegistrations } from "@/features/registration/components/pending-registrations";

export const metadata: Metadata = { title: "الرئيسية" };

const LATEST_RESULTS = 6;
const LATEST_EXAMS = 5;

export default function AdminHomePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <AdminHomeContent />
    </Suspense>
  );
}

async function AdminHomeContent() {
  await connection();
  const user = await requireRole("ADMIN");
  const db = getAdminDb();
  const [subjects, { exams, recent }] = await Promise.all([
    listSubjects(db, user.workspaceId),
    getExamsOverview(db, user.workspaceId, LATEST_RESULTS),
  ]);

  const active = exams.filter((e) => !e.archived);
  const published = active.filter((e) => e.status === "PUBLISHED");
  const todo = [
    ...published.filter((e) => !e.code).map((exam) => ({ exam, text: "منشور بلا كود، فلا يستطيع الطلاب بدءه", action: "أنشئ الكود" })),
    ...active.filter((e) => e.status === "DRAFT").map((exam) => ({ exam, text: "مسودة لم تُنشر بعد", action: "أكمل الامتحان" })),
  ];
  const running = published.reduce((sum, e) => sum + e.running, 0);
  // Exams with students inside, then the ones students take most.
  const shown = [...published].sort((a, b) => b.running - a.running || b.finished - a.finished).slice(0, LATEST_EXAMS);
  const firstName = user.displayName?.split(" ")[0] || user.email;

  return (
    <>
      <PageHeader
        title={`مرحبًا ${firstName}`}
        description={running > 0 ? `${arabicCount(running, "student")} داخل الامتحان الآن.` : undefined}
        actions={exams.length > 0 && <Link href="/admin/exams/new" className={buttonVariants()}>امتحان جديد</Link>}
      />
      <div className="space-y-10">
        <PendingRegistrations actor={user} />

        {exams.length === 0 && <GetStarted />}

        {todo.length > 0 && <Todo items={todo} />}

        {published.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="text-xl font-bold">امتحاناتك المنشورة</h2>
              {published.length > shown.length && (
                <Link href="/admin/exams" className="font-medium underline underline-offset-4">
                  كل الامتحانات
                </Link>
              )}
            </div>
            <p className="text-muted-foreground">أرسل الكود للطلاب ليبدؤوا الامتحان.</p>
            <ExamList exams={shown} subjects={subjects} />
          </section>
        )}

        {published.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold">آخر النتائج</h2>
            {recent.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-input px-5 py-6 text-muted-foreground">
                عندما يسلّم أول طالب امتحانه، ستظهر درجته هنا.
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {recent.map((r) => (
                  <li key={r.attemptId}>
                    <ResultRow studentId={r.studentId} studentName={r.studentName}>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">{r.studentName ?? DELETED_STUDENT}</span>
                        <span className="block truncate text-sm text-muted-foreground">{r.examTitleAr}</span>
                      </span>
                      {r.submittedAtMs !== null && <span className="hidden text-sm text-muted-foreground sm:block">{arabicDay(r.submittedAtMs)}</span>}
                      <bdi dir="ltr" className="font-bold tabular-nums">
                        {r.score} / {r.maxScore}
                      </bdi>
                    </ResultRow>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}

function Todo({ items }: { items: { exam: ExamOverview; text: string; action: string }[] }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">امتحانات تنتظرك</h2>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-warning/50 bg-card">
        {items.map(({ exam, text, action }) => (
          <li key={exam.id}>
            <Link
              href={`/admin/exams/${exam.id}`}
              className="flex items-center gap-4 px-4 py-4 outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted sm:px-5"
            >
              <span className="min-w-0 flex-1">
                <span className="block leading-relaxed font-bold">{exam.titleAr}</span>
                <span className="block text-sm text-warning">{text}</span>
              </span>
              <span className="hidden font-medium sm:block">{action}</span>
              <ChevronLeft className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Shown only until the first exam exists. */
function GetStarted() {
  const steps = [
    { href: "/admin/subjects", title: "أضف المادة", text: "وفصولها ودروسها." },
    { href: "/admin/questions/new", title: "أضف الأسئلة", text: "إلى بنك الأسئلة، ثم استخدمها في أي امتحان." },
    { href: "/admin/exams/new", title: "أنشئ الامتحان", text: "اختر الأسئلة، وانشره، وأرسل الكود للطلاب." },
  ];
  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8">
        <div className="max-w-lg space-y-1.5">
          <h2 className="text-xl font-bold">ابدأ بامتحان جاهز</h2>
          <p className="leading-relaxed">كيمياء وأحياء وفيزياء للصف الثالث الثانوي. زر واحد ينشر الامتحان ويعطيك الكود.</p>
        </div>
        <Link href="/admin/exams" className={buttonVariants({ size: "lg", variant: "secondary", className: "w-full sm:w-auto" })}>
          اختر امتحانًا جاهزًا
        </Link>
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-bold">أو أنشئ امتحانك بنفسك</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.href}>
              <Link
                href={step.href}
                className="flex h-full gap-4 rounded-2xl border border-border bg-card p-5 outline-none transition-colors hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-foreground font-bold">
                  {index + 1}
                </span>
                <span className="space-y-1">
                  <span className="block font-bold">{step.title}</span>
                  <span className="block text-sm leading-relaxed text-muted-foreground">{step.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
