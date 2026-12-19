"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { arabicCount } from "@/lib/arabic-count";
import { reportResult } from "@/lib/client/result";
import { importContentPackAction } from "../actions";

export interface ReadyExam {
  id: string;
  titleAr: string;
  questionCount: number;
  durationMinutes: number;
}

/**
 * Exams shipped with the app that this teacher has not added yet. One click adds the chapter, questions,
 * and a published exam with a code; it then moves to the published list, where its code is shown.
 */
export function ReadyExams({ packs }: { packs: ReadyExam[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<string | null>(null);

  const add = (id: string) => {
    setRunning(id);
    startTransition(async () => {
      const result = await importContentPackAction(id);
      setRunning(null);
      const published = result.ok && result.data.status === "published" ? result.data : null;
      if (reportResult(result, published ? `تم نشر الامتحان. كود الدخول: ${published.accessCode}` : "الامتحان موجود بالفعل.")) {
        router.refresh();
      }
    });
  };

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-bold">امتحانات جاهزة</h2>
        <p className="text-muted-foreground">زر واحد ينشر الامتحان بكل أسئلته ويعطيك الكود. قد يستغرق دقيقة.</p>
      </div>
      <ul className="divide-y divide-border rounded-2xl border border-dashed border-input">
        {packs.map((pack) => (
          <li key={pack.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4 sm:p-5">
            <div className="min-w-0 flex-1 basis-60 space-y-1">
              <p className="leading-relaxed font-bold">{pack.titleAr}</p>
              <p className="text-sm text-muted-foreground">
                {arabicCount(pack.questionCount, "question")} في {arabicCount(pack.durationMinutes, "minute")}
              </p>
            </div>
            <Button type="button" variant="outline" disabled={pending} onClick={() => add(pack.id)} className="w-full sm:w-auto">
              {running === pack.id ? "جارٍ الإضافة..." : "إضافة ونشر"}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
