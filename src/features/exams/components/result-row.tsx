import Link from "next/link";
import type { ReactNode } from "react";

const row = "flex items-center gap-4 px-4 py-3.5 sm:px-5";

/** A result opens its student. A deleted student has no page, so the row is plain text. */
export function ResultRow({ studentId, studentName, children }: { studentId: string; studentName: string | null; children: ReactNode }) {
  if (studentName === null) return <div className={row}>{children}</div>;
  return (
    <Link href={`/admin/students/${studentId}`} className={`${row} outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted`}>
      {children}
    </Link>
  );
}

export const DELETED_STUDENT = "طالب محذوف";
