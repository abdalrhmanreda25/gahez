"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyCodeButton({ code, examTitle }: { code: string; examTitle?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size={examTitle ? "icon" : "default"}
      // In a list there is one button per exam, so each one says whose code it copies.
      aria-label={examTitle ? `نسخ كود ${examTitle}` : undefined}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          toast.success("تم نسخ الكود.");
        } catch {
          toast.error("تعذر النسخ. انسخ الكود يدويًا.");
        }
      }}
    >
      <Copy className="size-4" aria-hidden="true" />
      {!examTitle && "نسخ الكود"}
    </Button>
  );
}
