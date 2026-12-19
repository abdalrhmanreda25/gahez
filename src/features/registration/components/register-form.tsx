"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookOpen, CheckCircle2, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { Field } from "@/components/forms/field";
import { inputClass } from "@/components/forms/styles";
import { GRADES } from "@/lib/grades";
import { registerAction } from "../actions";
import { registerSchema, type RegisterFormValues, type RegisterInput } from "../schemas";
import type { TeacherChoice } from "../service";

const TYPES = [
  { value: "STUDENT", label: "طالب", icon: GraduationCap },
  { value: "TEACHER", label: "مدرس", icon: BookOpen },
] as const;

export function RegisterForm({ teachers }: { teachers: TeacherChoice[] }) {
  const [sentAs, setSentAs] = useState<RegisterInput["accountType"] | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues, unknown, RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { accountType: "STUDENT", displayName: "", email: "", password: "", confirmPassword: "", grade: "", teacherUid: "" },
  });
  const isStudent = useWatch({ control, name: "accountType" }) === "STUDENT";

  // Next keeps a page's state after the visitor leaves it. Start fresh, with no typed password, when they come back.
  useLayoutEffect(
    () => () => {
      setSentAs(null);
      setServerError(null);
      reset();
    },
    [reset],
  );

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);
    try {
      const result = await registerAction(values);
      if (result.ok) {
        setSentAs(values.accountType);
        return;
      }
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        setError(field as keyof RegisterFormValues, { type: "server", message });
      }
      setServerError(result.message);
    } catch {
      toast.error("تعذر الاتصال بالخادم. حاول مرة أخرى.");
    }
  };

  if (sentAs) {
    return (
      <div role="status" className="space-y-5 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success/10 text-success">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold">تم إرسال طلبك</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {sentAs === "STUDENT"
              ? "عندما يوافق المدرس على طلبك، سجّل الدخول بالبريد وكلمة المرور اللذين اخترتهما."
              : "عندما توافق إدارة الموقع على طلبك، سجّل الدخول بالبريد وكلمة المرور اللذين اخترتهما."}
          </p>
        </div>
        <Link href="/login" className={buttonVariants({ size: "lg", className: "w-full" })}>
          العودة إلى تسجيل الدخول
        </Link>
      </div>
    );
  }

  /** Links each control to its message for screen readers. Field renders the message with this id. */
  const aria = (id: string, error: unknown) => ({
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">نوع الحساب</legend>
        <div className="grid grid-cols-2 gap-2">
          {TYPES.map(({ value, label, icon: Icon }) => (
            <label
              key={value}
              className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-input text-sm font-medium transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2"
            >
              <input type="radio" value={value} className="sr-only" {...register("accountType")} />
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <Field id="register-name" label="الاسم بالكامل" error={errors.displayName?.message}>
        <input id="register-name" autoComplete="name" className={inputClass} {...aria("register-name", errors.displayName)} {...register("displayName")} />
      </Field>

      {isStudent && (
        <>
          <Field id="register-teacher" label="المدرس" error={errors.teacherUid?.message} hint={teachers.length === 0 ? "لا يوجد مدرسون متاحون الآن." : undefined}>
            <select id="register-teacher" className={inputClass} {...aria("register-teacher", errors.teacherUid)} {...register("teacherUid")}>
              <option value="">اختر المدرس</option>
              {teachers.map((t) => (
                <option key={t.uid} value={t.uid}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="register-grade" label="الصف" error={errors.grade?.message}>
            <select id="register-grade" className={inputClass} {...aria("register-grade", errors.grade)} {...register("grade")}>
              <option value="">اختر الصف</option>
              {GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.labelAr}
                </option>
              ))}
            </select>
          </Field>
        </>
      )}

      <Field id="register-email" label="البريد الإلكتروني" error={errors.email?.message}>
        <input id="register-email" type="email" autoComplete="email" dir="ltr" className={inputClass} {...aria("register-email", errors.email)} {...register("email")} />
      </Field>
      <Field id="register-password" label="كلمة المرور" hint="8 أحرف على الأقل." error={errors.password?.message}>
        <PasswordInput id="register-password" autoComplete="new-password" className={inputClass} {...aria("register-password", errors.password)} {...register("password")} />
      </Field>
      <Field id="register-confirm" label="تأكيد كلمة المرور" error={errors.confirmPassword?.message}>
        <PasswordInput id="register-confirm" autoComplete="new-password" className={inputClass} {...aria("register-confirm", errors.confirmPassword)} {...register("confirmPassword")} />
      </Field>

      {serverError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {serverError}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "جارٍ إرسال الطلب..." : "إرسال الطلب"}
      </Button>
    </form>
  );
}
