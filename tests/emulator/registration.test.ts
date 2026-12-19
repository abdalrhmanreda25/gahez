import { beforeAll, describe, expect, it } from "vitest";

process.env.FIREBASE_PROJECT_ID ??= "demo-mo7ap-exam";

const { getAdminAuth, getAdminDb } = await import("@/lib/firebase/admin-core");
const { provisionUser } = await import("@/lib/auth/provisioning");
const registration = await import("@/features/registration/service");
const { registerSchema } = await import("@/features/registration/schemas");
const students = await import("@/features/students/service");

const db = getAdminDb();
const tag = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const PASSWORD = "secret-1234";

const form = (label: string, extra: Record<string, unknown>) =>
  registerSchema.parse({ displayName: `حساب ${label}`, email: `${label}-${tag}@example.test`, password: PASSWORD, confirmPassword: PASSWORD, ...extra });

async function canSignIn(email: string): Promise<boolean> {
  const response = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }) },
  );
  return response.ok;
}

describe("self-registration waits for approval (Auth + Firestore emulators)", () => {
  let owner: { uid: string; workspaceId: string };
  let other: { uid: string; workspaceId: string };

  beforeAll(async () => {
    if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error("Run via `npm run test:emulator`.");
    const make = async (label: string, workspaceId: string) => ({
      uid: (await provisionUser({ email: `${label}-${tag}@example.test`, displayName: label, role: "ADMIN", actorUid: "test", workspaceId })).uid,
      workspaceId,
    });
    owner = await make("owner", "main");
    other = await make("other", `ws-other-${tag}`);
  });

  const pendingIds = async (actor: { uid: string; workspaceId: string }) =>
    (await registration.listPendingRegistrations(db, actor)).map((r) => r.uid);

  it("a student joins the chosen teacher's space, and only that teacher lets them in", async () => {
    const input = form("student", { accountType: "STUDENT", teacherUid: other.uid, grade: "sec2" });
    const uid = await registration.registerAccount(db, input);

    expect((await db.collection("users").doc(uid).get()).data()).toMatchObject({
      role: "STUDENT", isActive: false, approval: "PENDING", workspaceId: other.workspaceId, grade: "sec2",
    });
    expect(await canSignIn(input.email)).toBe(false);
    expect(await pendingIds(other)).toContain(uid);
    expect(await pendingIds(owner)).not.toContain(uid);
    expect((await students.listStudents(db, other.workspaceId)).map((s) => s.uid)).not.toContain(uid);

    await expect(registration.approveRegistration(db, owner, uid)).rejects.toThrow(/غير موجود/);
    await expect(registration.rejectRegistration(db, owner, uid)).rejects.toThrow(/غير موجود/);
    expect(await canSignIn(input.email)).toBe(false);

    await registration.approveRegistration(db, other, uid);
    expect(await canSignIn(input.email)).toBe(true);
    expect((await getAdminAuth().getUser(uid)).customClaims).toEqual({ role: "STUDENT" });
    expect((await students.listStudents(db, other.workspaceId)).map((s) => s.uid)).toContain(uid);
    expect(await pendingIds(other)).not.toContain(uid);
    // An approved account can no longer be removed through the request path.
    await expect(registration.rejectRegistration(db, other, uid)).rejects.toThrow(/غير موجود/);
  });

  it("a teacher gets their own space, approved by the main space only", async () => {
    const input = form("teacher", { accountType: "TEACHER" });
    const uid = await registration.registerAccount(db, input);
    const profile = (await db.collection("users").doc(uid).get()).data()!;

    expect(profile).toMatchObject({ role: "ADMIN", isActive: false, approval: "PENDING" });
    expect([owner.workspaceId, other.workspaceId]).not.toContain(profile.workspaceId);
    expect((await getAdminAuth().getUser(uid)).customClaims ?? {}).toEqual({});
    expect(await canSignIn(input.email)).toBe(false);
    expect((await registration.listTeacherChoices(db)).map((t) => t.uid)).not.toContain(uid);

    expect(await pendingIds(other)).not.toContain(uid);
    await expect(registration.approveRegistration(db, other, uid)).rejects.toThrow(/غير موجود/);

    await registration.approveRegistration(db, owner, uid);
    expect(await canSignIn(input.email)).toBe(true);
    expect((await getAdminAuth().getUser(uid)).customClaims).toEqual({ role: "ADMIN" });
    expect((await db.collection("workspaces").doc(profile.workspaceId).get()).data()).toMatchObject({ ownerUids: [uid], status: "active" });
    expect((await registration.listTeacherChoices(db)).map((t) => t.uid)).toContain(uid);
  });

  it("ignores a role, space, or active flag sent by the client", async () => {
    const uid = await registration.registerAccount(
      db,
      form("inject", { accountType: "STUDENT", teacherUid: other.uid, grade: "sec3", role: "ADMIN", workspaceId: "main", isActive: true, approval: "APPROVED" }),
    );
    expect((await db.collection("users").doc(uid).get()).data()).toMatchObject({
      role: "STUDENT", isActive: false, approval: "PENDING", workspaceId: other.workspaceId,
    });
  });

  it("refuses an unknown teacher, a student posing as one, and an inactive teacher, without creating an account", async () => {
    const student = await provisionUser({ email: `fake-${tag}@example.test`, displayName: "x", role: "STUDENT", actorUid: "test" });
    const pendingTeacher = await registration.registerAccount(db, form("waiting", { accountType: "TEACHER" }));
    for (const teacherUid of ["nobody", student.uid, pendingTeacher]) {
      const input = form(`lost-${teacherUid}`.toLowerCase(), { accountType: "STUDENT", teacherUid, grade: "sec3" });
      await expect(registration.registerAccount(db, input)).rejects.toThrow(/المدرس غير موجود/);
      await expect(getAdminAuth().getUserByEmail(input.email)).rejects.toThrow();
    }
  });

  it("rejecting frees the email; registering twice does not overwrite the first request", async () => {
    const input = form("again", { accountType: "STUDENT", teacherUid: other.uid, grade: "sec1" });
    const first = await registration.registerAccount(db, input);
    await expect(registration.registerAccount(db, input)).rejects.toThrow(/مستخدم/);

    await registration.rejectRegistration(db, other, first);
    expect((await db.collection("users").doc(first).get()).exists).toBe(false);
    const second = await registration.registerAccount(db, input);
    expect(second).not.toBe(first);
  });
});

describe("registration form rules", () => {
  const base = { accountType: "STUDENT", displayName: "أحمد علي", email: "a@b.co", password: PASSWORD, confirmPassword: PASSWORD, teacherUid: "t1", grade: "sec3" };
  const failsOn = (extra: object) => registerSchema.safeParse({ ...base, ...extra }).error?.issues.map((i) => i.path[0]) ?? [];

  it("needs a teacher and a year for students only", () => {
    expect(failsOn({})).toEqual([]);
    expect(failsOn({ teacherUid: "", grade: "" })).toEqual(["grade", "teacherUid"]);
    expect(failsOn({ accountType: "TEACHER", teacherUid: "", grade: "" })).toEqual([]);
  });

  it("refuses a short password, a mismatch, and an unknown account type", () => {
    expect(failsOn({ password: "short", confirmPassword: "short" })).toContain("password");
    expect(failsOn({ confirmPassword: "different-1" })).toContain("confirmPassword");
    expect(failsOn({ accountType: "ADMIN" })).toContain("accountType");
  });
});
