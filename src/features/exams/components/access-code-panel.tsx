"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/feedback/confirm-action";
import { reportResult } from "@/lib/client/result";
import { generateAccessCodeAction } from "../actions";
import { CopyCodeButton } from "./copy-code-button";

/** Shows the exam's access code and lets the admin generate or replace it. */
export function AccessCodePanel({ examId, code }: { examId: string; code: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const generate = async () => {
    const result = await generateAccessCodeAction(examId);
    if (reportResult(result, `الكود الجديد: ${result.ok ? result.data.code : ""}`)) router.refresh();
  };

  return (
    <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-3xl border-2 border-foreground bg-card p-6 sm:p-8">
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <h2 className="text-xl font-bold">كود الدخول</h2>
        <p className="leading-relaxed text-muted-foreground">
          {code ? "أرسله للطلاب. يكتبه الطالب ليبدأ الامتحان." : "لا يوجد كود بعد، فلا يستطيع الطلاب بدء الامتحان."}
        </p>
      </div>
      {code ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
          <output dir="ltr" className="font-mono text-4xl font-bold tracking-[0.2em]" aria-label="كود الامتحان">
            {code}
          </output>
          <div className="flex flex-wrap gap-2">
            <CopyCodeButton code={code} />
            <ConfirmAction
              trigger="توليد كود جديد"
              title="توليد كود جديد؟"
              description="الكود الحالي يتوقف عن العمل فورًا. الطالب الذي بدأ الامتحان بالفعل يكمل بدون مشكلة."
              confirmLabel="توليد"
              variant="outline"
              onConfirm={generate}
            />
          </div>
        </div>
      ) : (
        <Button type="button" size="lg" disabled={pending} onClick={() => startTransition(generate)}>
          {pending ? "جارٍ التوليد..." : "توليد كود"}
        </Button>
      )}
    </section>
  );
}
