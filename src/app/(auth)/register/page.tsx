import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminDb } from "@/lib/firebase/admin";
import { RegisterForm } from "@/features/registration/components/register-form";
import { listTeacherChoices } from "@/features/registration/service";

export const metadata: Metadata = {
  title: "إنشاء حساب",
};

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold text-foreground">إنشاء حساب</h1>
        <p className="text-sm text-muted-foreground">سجّل بياناتك، وستدخل بعد الموافقة على طلبك.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <RegisterFormSection />
      </Suspense>
      <p className="text-center text-sm text-muted-foreground">
        لديك حساب؟{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          سجّل الدخول
        </Link>
      </p>
    </div>
  );
}

async function RegisterFormSection() {
  await connection();
  return <RegisterForm teachers={await listTeacherChoices(getAdminDb())} />;
}
