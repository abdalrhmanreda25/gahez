import { z } from "zod";
import { GRADE_IDS } from "@/lib/grades";

export const ACCOUNT_TYPES = ["STUDENT", "TEACHER"] as const;

/** Shared by the form and the server. Unknown keys (a role, a workspace) are dropped, never trusted. */
export const registerSchema = z
  .object({
    accountType: z.enum(ACCOUNT_TYPES, { error: "اختر نوع الحساب." }),
    displayName: z.string().trim().min(3, { error: "اكتب الاسم كاملًا." }).max(120, { error: "الاسم طويل جدًا." }),
    email: z.string().trim().pipe(z.email({ error: "أدخل بريدًا إلكترونيًا صحيحًا." })),
    password: z.string().min(8, { error: "كلمة المرور 8 أحرف على الأقل." }).max(128, { error: "كلمة المرور طويلة جدًا." }),
    confirmPassword: z.string(),
    grade: z.union([z.enum(GRADE_IDS), z.literal("")]).default(""),
    teacherUid: z.string().max(200).default(""),
  })
  .superRefine((value, ctx) => {
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "كلمتا المرور غير متطابقتين." });
    }
    if (value.accountType !== "STUDENT") return;
    if (!value.grade) ctx.addIssue({ code: "custom", path: ["grade"], message: "اختر الصف." });
    if (!/^[A-Za-z0-9_-]+$/.test(value.teacherUid)) {
      ctx.addIssue({ code: "custom", path: ["teacherUid"], message: "اختر المدرس." });
    }
  });

export type RegisterFormValues = z.input<typeof registerSchema>;
export type RegisterInput = z.output<typeof registerSchema>;
