import { Logo } from "@/components/brand/logo";
import { SITE_AUTHOR } from "@/lib/site";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-1 items-center justify-center overflow-hidden px-4 py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-primary/5" />
      <div className="relative w-full max-w-md space-y-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo className="h-20 text-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">منصة امتحانات الثانوية العامة</p>
            <p dir="ltr" lang="en" className="mt-1 text-xs text-muted-foreground">
              Created by {SITE_AUTHOR}
            </p>
          </div>
        </div>
        <div className="rounded-3xl border border-border bg-card p-6 shadow-lg shadow-primary/5 sm:p-8">{children}</div>
      </div>
    </main>
  );
}
