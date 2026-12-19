import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Users } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminDb } from "@/lib/firebase/admin";
import { listStudents } from "@/features/students/service";
import { PendingRegistrations } from "@/features/registration/components/pending-registrations";
import { AddStudentForm } from "@/features/students/components/add-student-form";
import { StudentList } from "@/features/students/components/student-list";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "الطلاب" };

export default function StudentsPage() {
  return (
    <>
      <PageHeader title="الطلاب" description="اضغط على الطالب لترى درجاته ومستواه." />
      <div className="space-y-6">
        <Suspense fallback={null}>
          <PendingSection />
        </Suspense>
        <AddStudentForm />
        <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
          <StudentsList />
        </Suspense>
      </div>
    </>
  );
}

async function PendingSection() {
  await connection();
  return <PendingRegistrations actor={await requireAdmin()} />;
}

async function StudentsList() {
  await connection();
  const { workspaceId } = await requireAdmin();
  const students = await listStudents(getAdminDb(), workspaceId);
  if (students.length === 0) {
    return <EmptyState icon={Users} title="لا يوجد طلاب بعد" description="أضف أول طالب من «إضافة طالب» بالأعلى." />;
  }
  return <StudentList students={students} />;
}
