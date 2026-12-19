import { Suspense } from "react";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { requireRole } from "@/lib/auth/session";

/**
 * Admin shell. Every admin route is gated here and must still re-check
 * authorization in any privileged data access it performs.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh flex-1 bg-background" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const user = await requireRole("ADMIN");

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-background lg:flex-row">
      <AdminSidebar name={user.displayName ?? ""} email={user.email ?? ""} />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
