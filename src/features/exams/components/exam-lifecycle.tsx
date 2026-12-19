"use client";

import { useRouter } from "next/navigation";
import { ConfirmAction } from "@/components/feedback/confirm-action";
import { reportResult } from "@/lib/client/result";
import { archiveExamAction, closeExamAction } from "../actions";

export function CloseExamButton({ examId }: { examId: string }) {
  const router = useRouter();
  return (
    <ConfirmAction
      trigger="إغلاق الامتحان"
      title="إغلاق الامتحان؟"
      description="لن يستطيع أي طالب بدء الامتحان بعد الإغلاق. من بدأه يكمل، والنتائج تبقى محفوظة."
      confirmLabel="إغلاق"
      variant="outline"
      onConfirm={async () => {
        reportResult(await closeExamAction(examId), "تم إغلاق الامتحان.");
        router.refresh();
      }}
    />
  );
}

export function ArchiveExamButton({ examId }: { examId: string }) {
  const router = useRouter();
  return (
    <ConfirmAction
      trigger="أرشفة الامتحان"
      title="أرشفة الامتحان؟"
      description="ينتقل الامتحان إلى الأرشيف أسفل صفحة الامتحانات. لا يُحذف شيء من النتائج ولا الأسئلة."
      confirmLabel="أرشفة"
      variant="outline"
      onConfirm={async () => {
        reportResult(await archiveExamAction(examId), "تمت أرشفة الامتحان.");
        router.refresh();
      }}
    />
  );
}
