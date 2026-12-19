import { StatusBadge } from "@/components/layout/page-header";
import { getAdminDb } from "@/lib/firebase/admin";
import { gradeLabel } from "@/lib/grades";
import type { Actor } from "@/lib/workspace";
import { listPendingRegistrations } from "../service";
import { RegistrationDecision } from "./registration-decision";

/** Requests waiting for this teacher. Renders nothing when there are none. */
export async function PendingRegistrations({ actor }: { actor: Actor }) {
  const requests = await listPendingRegistrations(getAdminDb(), actor);
  if (requests.length === 0) return null;
  return (
    <section aria-labelledby="pending-registrations" className="space-y-4 rounded-2xl border border-warning/40 bg-warning/5 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 id="pending-registrations" className="text-xl font-bold">
          طلبات تسجيل جديدة ({requests.length})
        </h2>
        <p className="text-sm text-muted-foreground">لا يستطيع صاحب الطلب الدخول قبل موافقتك.</p>
      </div>
      <ul className="space-y-2">
        {requests.map((r) => (
          <li key={r.uid} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold">{r.displayName}</p>
                <StatusBadge tone={r.accountType === "TEACHER" ? "warning" : "neutral"}>{r.accountType === "TEACHER" ? "مدرس" : "طالب"}</StatusBadge>
              </div>
              <p className="text-sm break-all text-muted-foreground">
                {r.grade && (
                  <>
                    {gradeLabel(r.grade)}
                    <br />
                  </>
                )}
                <bdi dir="ltr">{r.email}</bdi>
              </p>
            </div>
            <RegistrationDecision uid={r.uid} name={r.displayName} isTeacher={r.accountType === "TEACHER"} />
          </li>
        ))}
      </ul>
    </section>
  );
}
