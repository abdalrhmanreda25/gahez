"use client";

import { useState } from "react";
import { checkboxClass } from "@/components/forms/styles";
import { QuestionPreview } from "@/features/questions/components/question-preview";
import { arabicCount } from "@/lib/arabic-count";
import type { ComposedItem } from "./exam-composer";

/** The exam's questions the way a student sees them, with the right answers for the teacher only. */
export function ExamPreview({ items }: { items: ComposedItem[] }) {
  const [showAnswers, setShowAnswers] = useState(true);
  return (
    <div className="space-y-6">
      <label className="flex w-fit items-center gap-2.5">
        <input type="checkbox" className={checkboxClass} checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} />
        أظهر الإجابات الصحيحة
      </label>
      {items.map((item, index) => (
        <div key={item.questionId} className="space-y-2">
          <p className="font-bold">
            السؤال {index + 1} <span className="text-sm font-normal text-muted-foreground">({arabicCount(item.points, "point")})</span>
          </p>
          <QuestionPreview
            statementAr={item.statementAr}
            statement={item.statement}
            options={item.options}
            correctIndex={showAnswers ? item.options.findIndex((o) => o.id === item.correctOptionId) : null}
            media={item.mediaReferences}
          />
        </div>
      ))}
    </div>
  );
}
