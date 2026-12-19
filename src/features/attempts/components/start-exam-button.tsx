"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/forms/styles";
import { reportResult } from "@/lib/client/result";
import { startExamAction } from "../actions";

/** The student types the code the admin generated for this exam, then starts. */
export function StartExamButton({ examId }: { examId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState("");
  return (
    <form
      className="space-y-5 rounded-3xl border border-border bg-card p-6"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await startExamAction(examId, code);
          if (reportResult(result, "بدأ الامتحان.")) router.push(`/attempts/${result.data.attemptId}`);
        });
      }}
    >
      <div className="space-y-2">
        <label htmlFor="access-code" className="block text-lg font-bold">
          كود الامتحان
        </label>
        <p id="access-code-hint" className="text-sm text-muted-foreground">
          اكتب الكود الذي أعطاه لك المدرس.
        </p>
        <input
          id="access-code"
          dir="ltr"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={32}
          required
          aria-describedby="access-code-hint"
          placeholder="ABC123"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          className={`${inputClass} h-14 text-center text-2xl font-bold tracking-[0.3em] placeholder:font-normal placeholder:text-muted-foreground/50 sm:h-14 sm:text-2xl`}
        />
      </div>
      <Button type="submit" size="lg" className="h-12 w-full" disabled={pending || code.trim() === ""}>
        {pending ? "جارٍ البدء..." : "ابدأ الامتحان"}
      </Button>
    </form>
  );
}
