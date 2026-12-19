"use client";

import { useRouter } from "next/navigation";
import { QuestionPreview } from "@/features/questions/components/question-preview";
import { QuestionMedia } from "@/components/feedback/question-media";
import { useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Clock, CloudOff, Loader2, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { ConfirmAction } from "@/components/feedback/confirm-action";
import { Button } from "@/components/ui/button";
import { reportResult } from "@/lib/client/result";
import { saveAnswerAction, submitAttemptAction } from "../actions";
import { formatRemaining } from "../time";
import { arabicCount } from "@/lib/arabic-count";
import { BackLink } from "@/components/layout/back-link";
import { FullscreenControl } from "./fullscreen-control";
import type { AttemptView } from "../service";
import { MixedText } from "@/components/feedback/mixed-text";

type Verdict = "right" | "wrong" | "blank";

/** One look per outcome, shared by the summary, the bubbles, and the questions. */
const VERDICTS: Record<Verdict, { status: string; summary: string; text: string; bubble: string }> = {
  right: { status: "إجابة صحيحة", summary: "صحيحة", text: "text-success", bubble: "border-success bg-success text-white" },
  wrong: { status: "إجابة خاطئة", summary: "خاطئة", text: "text-destructive", bubble: "border-destructive bg-destructive text-white" },
  blank: { status: "لم تُجب على هذا السؤال", summary: "بلا إجابة", text: "text-warning", bubble: "border-input bg-card text-foreground" },
};

type SaveState = "idle" | "saving" | "saved" | "error";

/**
 * Exam UI. The timer is informational: it counts down from the server deadline, corrected by the
 * clock offset measured at load. The server is authoritative and rejects saves after the deadline.
 */
export function ExamPlayer({ view }: { view: AttemptView }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Record<string, string>>(view.answers);
  const [saveState, setSaveState] = useState<Record<string, SaveState>>({});
  // Server and client render the same first frame. The real clock starts after mount.
  const [online, setOnline] = useState(true);
  const [clock, setClock] = useState(() => view.serverNowMs);
  const offsetRef = useRef(0);
  const [pending, startTransition] = useTransition();
  const seqRef = useRef(0);
  const latestSeqRef = useRef<Record<string, number>>({});
  const refreshedRef = useRef(false);

  const finished = view.status !== "IN_PROGRESS";
  const remainingMs = view.deadlineMs - clock;
  const expired = !finished && remainingMs <= 0;
  const locked = finished || expired;
  const total = view.questions.length;
  const current = view.questions[index];
  const answeredCount = Object.keys(selected).length;

  useEffect(() => {
    // Offset between server and device clocks, measured once after mount (not during render).
    offsetRef.current = view.serverNowMs - Date.now();
    const tick = setInterval(() => {
      setClock(Date.now() + offsetRef.current);
      setOnline(navigator.onLine);
    }, 1000);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      clearInterval(tick);
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, [view.serverNowMs]);

  // When time runs out, ask the server to finalize from saved answers. Runs once.
  useEffect(() => {
    if (expired && !refreshedRef.current) {
      refreshedRef.current = true;
      router.refresh();
    }
  }, [expired, router]);

  const save = async (questionId: string, optionId: string) => {
    const seq = ++seqRef.current;
    latestSeqRef.current[questionId] = seq;
    setSaveState((s) => ({ ...s, [questionId]: "saving" }));
    const result = await saveAnswerAction(view.attemptId, questionId, optionId, seq);
    // A newer selection for this question superseded this request. Let it decide the status.
    if (latestSeqRef.current[questionId] !== seq) return;
    if (result.ok) {
      setSaveState((s) => ({ ...s, [questionId]: "saved" }));
      return;
    }
    setSaveState((s) => ({ ...s, [questionId]: "error" }));
    toast.error(result.message);
    if (result.message.includes("انتهى") || result.message.includes("منتهية")) router.refresh();
  };

  const choose = (questionId: string, optionId: string) => {
    if (locked) return;
    setSelected((s) => ({ ...s, [questionId]: optionId }));
    void save(questionId, optionId);
  };

  const submit = () =>
    startTransition(async () => {
      const result = await submitAttemptAction(view.attemptId);
      reportResult(result, "تم تسليم الامتحان.");
      // Fullscreen is only for the active attempt. Leave it before the result renders.
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
      router.refresh();
    });

  const timerTone =
    remainingMs <= 60_000 ? "text-destructive" : remainingMs <= 5 * 60_000 ? "text-warning" : "text-foreground";

  const unansweredCount = total - answeredCount;
  const saveLabel = current
    ? { idle: "", saving: "جارٍ الحفظ...", saved: "تم الحفظ", error: "لم يُحفظ. اختر الإجابة مرة أخرى." }[saveState[current.examQuestionId] ?? "idle"]
    : "";

  if (finished || expired) {
    return <ResultPanel view={view} expired={expired && !finished} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="sticky top-16 z-20 -mx-4 space-y-3 border-b border-border/80 bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{view.examTitleAr}</p>
            <p className="text-xs text-muted-foreground">
              أجبت عن {answeredCount} من {total}
            </p>
          </div>
          <FullscreenControl attemptId={view.attemptId} active={!locked} />
          <div
            role="timer"
            aria-live="off"
            aria-label={`الوقت المتبقي ${formatRemaining(remainingMs)}`}
            className={`flex h-10 min-w-24 items-center justify-center gap-2 rounded-lg border border-current px-3 text-lg font-bold tabular-nums ${timerTone}`}
          >
            <Clock className="size-4" aria-hidden="true" />
            <bdi dir="ltr">{formatRemaining(remainingMs)}</bdi>
          </div>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${total ? (answeredCount / total) * 100 : 0}%` }} />
        </div>
        {!online && (
          <p role="alert" className="flex items-center gap-2 text-xs text-warning">
            <WifiOff className="size-3.5" aria-hidden="true" /> لا يوجد اتصال. الاختيارات تُحفظ عند عودة الاتصال.
          </p>
        )}
      </header>

      {current && (
        <section aria-labelledby="question-title" className="space-y-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <h2 id="question-title" className="text-lg font-bold text-foreground">
              السؤال {index + 1} من {total}
            </h2>
            <span>{arabicCount(current.points, "point")}</span>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5" dir="rtl" lang="ar">
            <p className="text-lg leading-loose font-medium text-foreground">
              <MixedText text={current.statementAr.trim() || current.statement} />
            </p>
            {current.mediaReferences.length > 0 && (
              <div className="mt-4">
                <QuestionMedia urls={current.mediaReferences} />
              </div>
            )}
          </div>
          <fieldset className="space-y-2">
            <legend className="sr-only">اختر الإجابة</legend>
            {current.options.map((option, optionIndex) => {
              const isOn = selected[current.examQuestionId] === option.id;
              return (
                <label
                  key={option.id}
                  className={`relative flex min-h-14 cursor-pointer items-center gap-4 rounded-xl border-2 px-4 py-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 ${
                    isOn ? "border-primary bg-card" : "border-transparent bg-card ring-1 ring-border ring-inset hover:bg-muted/60"
                  } ${locked ? "cursor-not-allowed opacity-70" : ""}`}
                >
                  {/* The real radio covers the row. The bubble below shows its state, like shading an answer sheet. */}
                  <input
                    type="radio"
                    name={`q-${current.examQuestionId}`}
                    value={option.id}
                    checked={isOn}
                    disabled={locked}
                    onChange={() => choose(current.examQuestionId, option.id)}
                    className="absolute inset-0 size-full cursor-[inherit] opacity-0"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full border-2 font-bold transition-colors ${
                      isOn ? "border-primary bg-primary text-primary-foreground" : "border-input text-foreground"
                    }`}
                  >
                    {"أبجدهوز"[optionIndex] ?? optionIndex + 1}
                  </span>
                  <MixedText className="flex-1" text={option.textAr.trim() || option.text} />
                </label>
              );
            })}
          </fieldset>
          <p aria-live="polite" className="flex min-h-5 items-center gap-2 text-xs text-muted-foreground">
            {saveState[current.examQuestionId] === "saving" && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
            {saveState[current.examQuestionId] === "saved" && <CheckCircle2 className="size-3.5 text-success" aria-hidden="true" />}
            {saveState[current.examQuestionId] === "error" && <CloudOff className="size-3.5 text-destructive" aria-hidden="true" />}
            {saveLabel}
          </p>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" className="h-12 text-base" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
          <ChevronRight className="size-4" aria-hidden="true" />
          السابق
        </Button>
        {index < total - 1 ? (
          <Button type="button" className="h-12 text-base" onClick={() => setIndex((i) => i + 1)}>
            التالي
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
        ) : (
          <ConfirmAction
            trigger="تسليم الامتحان"
            title="تسليم الامتحان؟"
            description={
              unansweredCount > 0
                ? `لم تُجب عن ${arabicCount(unansweredCount, "question")}. بعد التسليم لا يمكن تعديل أي إجابة.`
                : "بعد التسليم لا يمكن تعديل أي إجابة. هل أنت متأكد؟"
            }
            confirmLabel="تسليم"
            disabled={pending}
            onConfirm={async () => submit()}
          />
        )}
      </div>

      <section className="space-y-3 border-t border-border pt-6">
        <h2 className="font-bold">ورقة إجابتك</h2>
        <p className="text-sm text-muted-foreground">الدائرة المظللة سؤال أجبت عنه. اضغط على أي رقم لتنتقل إليه.</p>
        <nav aria-label="أرقام الأسئلة" className="flex flex-wrap gap-2">
          {view.questions.map((q, i) => {
            const answered = Boolean(selected[q.examQuestionId]);
            return (
              <button
                key={q.examQuestionId}
                type="button"
                onClick={() => setIndex(i)}
                aria-current={i === index ? "step" : undefined}
                aria-label={`السؤال ${i + 1}${answered ? "، مُجاب" : "، غير مُجاب"}`}
                className={`flex size-10 items-center justify-center rounded-full border-2 text-sm font-bold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  answered ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-foreground hover:border-foreground"
                } ${i === index ? "ring-2 ring-success ring-offset-2" : ""}`}
              >
                {i + 1}
              </button>
            );
          })}
        </nav>
      </section>
    </div>
  );
}

function ResultPanel({ view, expired }: { view: AttemptView; expired: boolean }) {
  const { result } = view;
  const paper = view.questions.map((q) => {
    const mine = view.answers[q.examQuestionId];
    const verdict = mine ? result?.verdicts[q.examQuestionId] : undefined;
    const kind: Verdict = !mine ? "blank" : verdict ? "right" : "wrong";
    return { q, mine, verdict, kind };
  });
  const count = (kind: Verdict) => paper.filter((p) => p.kind === kind).length;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <BackLink href={`/subjects/${view.subjectId}`}>امتحانات المادة</BackLink>
      <section className="space-y-6 rounded-3xl border border-border bg-card p-6">
        <div className="space-y-1 text-center">
          <p className="text-sm text-muted-foreground">{expired ? "انتهى الوقت وتم التسليم تلقائيًا" : "تم تسليم الامتحان"}</p>
          <h1 className="text-lg leading-relaxed font-bold">{view.examTitleAr}</h1>
          {result?.score !== null && result?.score !== undefined ? (
            <div className="pt-2">
              <p className="text-5xl leading-tight font-bold tabular-nums">
                <bdi dir="ltr">
                  {result.score} <span className="text-2xl text-muted-foreground">/ {result.maxScore}</span>
                </bdi>
              </p>
              <p className="text-muted-foreground tabular-nums">
                <bdi dir="ltr">{result.percentage}%</bdi>
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">النتيجة غير متاحة الآن. سيعلنها المشرف.</p>
          )}
        </div>

        {result && (
          <div className="space-y-4 border-t border-border pt-5">
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
              {(["right", "wrong", "blank"] as const).map((kind) => (
                <li key={kind} className="flex items-center gap-2">
                  <span aria-hidden="true" className={`size-4 rounded-full border-2 ${VERDICTS[kind].bubble}`} />
                  {VERDICTS[kind].summary} <span className="font-bold tabular-nums">{count(kind)}</span>
                </li>
              ))}
            </ul>
            <nav aria-label="انتقل إلى سؤال" className="flex flex-wrap justify-center gap-2">
              {paper.map(({ q, kind }) => (
                <a
                  key={q.examQuestionId}
                  href={`#q-${q.order}`}
                  aria-label={`السؤال ${q.order}، ${VERDICTS[kind].status}`}
                  className={`flex size-10 items-center justify-center rounded-full border-2 text-sm font-bold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${VERDICTS[kind].bubble}`}
                >
                  {q.order}
                </a>
              ))}
            </nav>
          </div>
        )}
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-bold">إجاباتك</h2>
        {paper.map(({ q, mine, verdict, kind }) => {
          const right = result?.correct?.[q.examQuestionId];
          const correctIndex = right ? q.options.findIndex((o) => o.id === right) : null;
          return (
            <div key={q.examQuestionId} id={`q-${q.order}`} className="scroll-mt-24 space-y-3">
              <p className="flex items-center gap-3">
                <span className="font-bold">السؤال {q.order}</span>
                <span className={`text-sm font-medium ${VERDICTS[kind].text}`}>{VERDICTS[kind].status}</span>
              </p>
              <QuestionPreview
                statementAr={q.statementAr}
                statement={q.statement}
                options={q.options}
                correctIndex={correctIndex}
                selectedId={mine}
                selectedVerdict={verdict}
                explanationAr={result?.explanations?.[q.examQuestionId]}
                media={q.mediaReferences}
              />
            </div>
          );
        })}
      </section>
    </div>
  );
}
