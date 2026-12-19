"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/feedback/confirm-action";
import { reportResult } from "@/lib/client/result";
import { approveRegistrationAction, rejectRegistrationAction } from "../actions";

export function RegistrationDecision({ uid, name, isTeacher }: { uid: string; name: string; isTeacher: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-2">
      <Button
        type="button"
        disabled={pending}
        aria-label={`الموافقة على ${name}`}
        onClick={() =>
          start(async () => {
            const message = isTeacher ? "تمت الموافقة. أصبح للمدرس مساحة خاصة به." : "تمت الموافقة. يستطيع الطالب الدخول الآن.";
            if (reportResult(await approveRegistrationAction(uid), message)) router.refresh();
          })
        }
      >
        {pending ? "جارٍ الحفظ..." : "موافقة"}
      </Button>
      <ConfirmAction
        trigger="رفض"
        title={`رفض طلب ${name}؟`}
        description="يُحذف الطلب، ويستطيع صاحبه التسجيل من جديد بالبريد نفسه."
        confirmLabel="رفض الطلب"
        variant="destructive"
        disabled={pending}
        onConfirm={async () => {
          if (reportResult(await rejectRegistrationAction(uid), "تم رفض الطلب.")) router.refresh();
        }}
      />
    </div>
  );
}
