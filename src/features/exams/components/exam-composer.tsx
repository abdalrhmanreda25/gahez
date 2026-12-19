"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/feedback/confirm-action";
import { FormSection } from "@/components/forms/field";
import { inputClass } from "@/components/forms/styles";
import { reportResult } from "@/lib/client/result";
import type { ActionResult } from "@/lib/server/action-result";
import { MixedText } from "@/components/feedback/mixed-text";
import {
  addExamQuestionAction,
  moveExamQuestionAction,
  publishExamAction,
  removeExamQuestionAction,
  setExamQuestionPointsAction,
} from "../actions";

export interface ComposedItem {
  questionId: string;
  order: number;
  points: number;
  statementAr: string;
  statement: string;
  type: string;
  options: { id: string; text: string; textAr: string }[];
  hasKey: boolean;
  correctOptionId: string | null;
  mediaReferences: string[];
}

export interface PoolItem {
  id: string;
  statementAr: string;
  statement: string;
  difficulty: string;
}

const DIFFICULTY_AR: Record<string, string> = { EASY: "سهل", MEDIUM: "متوسط", HARD: "صعب" };

/** Builds a draft: what is missing, its questions, and the publish button. */
export function ExamComposer({
  examId,
  items,
  pool,
  issues,
  importButton,
}: {
  examId: string;
  items: ComposedItem[];
  pool: PoolItem[];
  issues: string[];
  importButton: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [pickId, setPickId] = useState("");
  const [pickPoints, setPickPoints] = useState(1);

  const run = (task: () => Promise<ActionResult<unknown>>, success: string) =>
    startTransition(async () => {
      reportResult(await task(), success);
      router.refresh();
    });

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-3xl border-2 border-foreground bg-card p-6 sm:p-8">
        <h2 className="text-xl font-bold">{issues.length > 0 ? "قبل النشر" : "الامتحان جاهز للنشر"}</h2>
        {issues.length === 0 && (
          <p role="status" className="leading-relaxed text-muted-foreground">
            راجع الأسئلة بالأسفل، ثم انشره. بعد النشر تولّد الكود وترسله للطلاب.
          </p>
        )}
        {issues.length > 0 && (
          <ul role="alert" className="list-disc space-y-1.5 ps-5 leading-relaxed text-warning">
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        )}
        <div>
          <ConfirmAction
            trigger="نشر الامتحان"
            title="نشر الامتحان؟"
            description="بعد النشر لا يمكن تغيير الأسئلة ولا الدرجات ولا الإجابات الصحيحة، ويظهر الامتحان للطلاب."
            confirmLabel="نشر"
            disabled={issues.length > 0 || pending}
            onConfirm={async () => {
              reportResult(await publishExamAction(examId), "تم نشر الامتحان.");
              router.refresh();
            }}
          />
        </div>
      </section>

      <FormSection title={`أسئلة الامتحان (${items.length})`} description="مجموع درجات الأسئلة هو درجة الامتحان.">
        <div>{importButton}</div>
        <ol className="space-y-3">
          {items.map((item, index) => (
            <li key={item.questionId} className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-medium">
                    <span className="text-muted-foreground">{index + 1}. </span>
                    <MixedText text={item.statementAr || item.statement} />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.type}
                    {!item.hasKey && <span className="font-medium text-destructive">، بلا إجابة صحيحة</span>}
                  </p>
                </div>
                <PointsEditor
                  key={`${item.questionId}-${item.points}`}
                  disabled={pending}
                  initial={item.points}
                  onSave={(points) =>
                    run(() => setExamQuestionPointsAction(examId, item.questionId, points), "تم تحديث الدرجة.")
                  }
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={index === 0 || pending}
                  onClick={() => run(() => moveExamQuestionAction(examId, item.questionId, "up"), "تم تغيير الترتيب.")}
                >
                  تقديم
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={index === items.length - 1 || pending}
                  onClick={() => run(() => moveExamQuestionAction(examId, item.questionId, "down"), "تم تغيير الترتيب.")}
                >
                  تأخير
                </Button>
                <ConfirmAction
                  trigger="إزالة"
                  title="إزالة السؤال من الامتحان؟"
                  description="يُزال السؤال من هذه المسودة فقط. يبقى في بنك الأسئلة."
                  confirmLabel="إزالة"
                  variant="destructive"
                  disabled={pending}
                  onConfirm={async () => {
                    reportResult(await removeExamQuestionAction(examId, item.questionId), "تمت إزالة السؤال.");
                    router.refresh();
                  }}
                />
              </div>
            </li>
          ))}
        </ol>

        <div className="grid gap-3 rounded-xl border border-dashed border-border p-4 sm:grid-cols-[1fr_7rem_auto] sm:items-end">
          <div className="space-y-1.5">
            <label htmlFor="pick" className="text-sm font-medium">
              إضافة سؤال من البنك
            </label>
            <select id="pick" className={inputClass} value={pickId} onChange={(e) => setPickId(e.target.value)}>
              <option value="">اختر سؤالًا جاهزًا</option>
              {pool.map((q) => (
                <option key={q.id} value={q.id}>
                  {(q.statementAr || q.statement).slice(0, 90)} · {DIFFICULTY_AR[q.difficulty] ?? q.difficulty}
                </option>
              ))}
            </select>
            {pool.length === 0 && (
              <p className="text-xs text-muted-foreground">لا توجد أسئلة جاهزة لهذه المادة. أضف أسئلة وحدد حالتها «جاهز».</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="pick-points" className="text-sm font-medium">
              الدرجة
            </label>
            <input
              id="pick-points"
              type="number"
              min={1}
              max={100}
              className={inputClass}
              value={pickPoints}
              onChange={(e) => setPickPoints(Number(e.target.value))}
            />
          </div>
          <Button
            type="button"
            disabled={!pickId || pending}
            onClick={() =>
              run(async () => {
                const result = await addExamQuestionAction(examId, pickId, pickPoints);
                if (result.ok) setPickId("");
                return result;
              }, "تمت إضافة السؤال.")
            }
          >
            إضافة
          </Button>
        </div>
      </FormSection>
    </div>
  );
}

function PointsEditor({ initial, disabled, onSave }: { initial: number; disabled: boolean; onSave: (points: number) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">الدرجة</span>
      <input
        type="number"
        min={1}
        max={100}
        disabled={disabled}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        onBlur={() => {
          if (value !== initial && Number.isInteger(value) && value >= 1 && value <= 100) onSave(value);
        }}
        className="h-9 w-20 rounded-lg border border-input bg-card px-2 text-center text-sm disabled:bg-muted"
        aria-label="درجة السؤال"
      />
    </label>
  );
}
