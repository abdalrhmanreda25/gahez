import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { safeNextPath } from "@/lib/auth/roles";
import { LoginForm } from "@/features/auth/components/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
};

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold text-foreground">تسجيل الدخول</h1>
        <p className="text-sm text-muted-foreground">أدخل بريدك وكلمة المرور.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
        <LoginFormSection searchParams={searchParams} />
      </Suspense>
      <div className="space-y-3 text-center text-sm">
        <Link href="/forgot-password" className="font-medium text-primary hover:underline">
          نسيت كلمة المرور؟
        </Link>
        <p className="text-muted-foreground">
          ليس لديك حساب؟{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            أنشئ حسابًا
          </Link>
        </p>
      </div>
    </div>
  );
}

async function LoginFormSection({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <LoginForm nextPath={safeNextPath(next)} />;
}
