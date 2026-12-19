"use client";

import Link from "next/link";
import { ChevronLeft, Search } from "lucide-react";
import { useState } from "react";
import { inputClass } from "@/components/forms/styles";
import { StatusBadge } from "@/components/layout/page-header";
import { arabicCount } from "@/lib/arabic-count";
import { gradeLabel } from "@/lib/grades";
import type { StudentRow } from "../service";

/** Below this, the whole list is in view and a search box only adds noise. */
const SEARCH_FROM = 8;

export function StudentList({ students }: { students: StudentRow[] }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = needle ? students.filter((s) => `${s.displayName} ${s.email}`.toLowerCase().includes(needle)) : students;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{arabicCount(students.length, "student")}</h2>
        {students.length >= SEARCH_FROM && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              aria-label="ابحث عن طالب"
              placeholder="ابحث بالاسم أو البريد"
              className={`${inputClass} ps-10`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}
      </div>
      {shown.length === 0 ? (
        <p role="status" className="rounded-2xl border border-dashed border-input px-5 py-6 text-muted-foreground">لا يوجد طالب بهذا الاسم أو البريد.</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {shown.map((s) => (
            <li key={s.uid}>
              <Link
                href={`/admin/students/${s.uid}`}
                className="flex items-center gap-4 px-4 py-4 outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted sm:px-5"
              >
                <span className="min-w-0 flex-1 space-y-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{s.displayName || s.email}</span>
                    {!s.isActive && <StatusBadge tone="neutral">موقوف</StatusBadge>}
                  </span>
                  <span className="block text-sm text-muted-foreground">{gradeLabel(s.grade)}</span>
                </span>
                <span className="shrink-0 text-end text-sm">
                  {s.inProgress > 0 && <span className="block font-medium text-warning">داخل امتحان الآن</span>}
                  {s.averagePercentage !== null ? (
                    <>
                      <span className="block">
                        المتوسط{" "}
                        <bdi dir="ltr" className="font-bold tabular-nums">
                          {s.averagePercentage}%
                        </bdi>
                      </span>
                      <span className="block text-muted-foreground">أنهى {arabicCount(s.completed, "exam")}</span>
                    </>
                  ) : (
                    s.inProgress === 0 && <span className="text-muted-foreground">لم يؤد امتحانًا</span>
                  )}
                </span>
                <ChevronLeft className="hidden size-5 shrink-0 text-muted-foreground sm:block" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
