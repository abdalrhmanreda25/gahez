import "server-only";

import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { getAdminAuth } from "@/lib/firebase/admin";
import { auditLogWrite } from "@/lib/audit/log";
import { DomainError } from "@/lib/server/errors";
import { accountError } from "@/features/students/service";
import { gradeOf, type GradeId } from "@/lib/grades";
import { COLLECTIONS } from "@/types/firestore";
import { canApproveTeachers, workspaceOf, type Actor } from "@/lib/workspace";
import type { RegisterInput } from "./schemas";

/**
 * Self-registration. Anyone can ask for an account; nobody gets in before approval.
 *  - A student picks a teacher and waits for that teacher.
 *  - A teacher gets a new, empty space and waits for a teacher of the main space.
 * A pending account is disabled in Auth and inactive in its profile, so it cannot sign in.
 * A pending teacher also has no role claim until approval.
 */
export interface TeacherChoice {
  uid: string;
  name: string;
}

export interface PendingRegistration {
  uid: string;
  accountType: "STUDENT" | "TEACHER";
  displayName: string;
  email: string;
  grade: GradeId | null;
}

/** Active teachers, for the public registration form. Names only: no email addresses. */
export async function listTeacherChoices(db: Firestore): Promise<TeacherChoice[]> {
  const snap = await db.collection(COLLECTIONS.users).where("role", "==", "ADMIN").get();
  return snap.docs
    .filter((doc) => doc.data().isActive === true)
    .map((doc) => ({ uid: doc.id, name: (doc.data().displayName as string) || "مدرس" }))
    .sort((a, b) => a.name.localeCompare(b.name, "ar"));
}

export async function registerAccount(db: Firestore, input: RegisterInput): Promise<string> {
  const isStudent = input.accountType === "STUDENT";
  // The space comes from the chosen teacher's stored profile, never from the request.
  const workspaceId = isStudent ? await teacherWorkspace(db, input.teacherUid) : db.collection("workspaces").doc().id;

  const auth = getAdminAuth();
  const email = input.email.toLowerCase();
  let uid: string;
  try {
    uid = (await auth.createUser({ email, password: input.password, displayName: input.displayName, disabled: true })).uid;
  } catch (error) {
    throw accountError(error);
  }

  try {
    if (isStudent) await auth.setCustomUserClaims(uid, { role: "STUDENT" });
    const audit = auditLogWrite(db, { uid, workspaceId }, {
      action: "REGISTRATION_REQUESTED",
      targetType: "user",
      targetId: uid,
      metadata: { accountType: input.accountType },
    });
    const batch = db.batch();
    batch.set(db.collection(COLLECTIONS.users).doc(uid), {
      uid,
      displayName: input.displayName,
      email,
      role: isStudent ? "STUDENT" : "ADMIN",
      isActive: false,
      approval: "PENDING",
      workspaceId,
      ...(isStudent ? { grade: gradeOf(input.grade) } : {}),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    batch.set(audit.ref, audit.data);
    await batch.commit();
  } catch (error) {
    // No profile means nobody could ever approve it. Free the email so the person can try again.
    await auth.deleteUser(uid).catch(() => undefined);
    throw error;
  }
  return uid;
}

async function teacherWorkspace(db: Firestore, teacherUid: string): Promise<string> {
  const teacher = (await db.collection(COLLECTIONS.users).doc(teacherUid).get()).data();
  if (teacher?.role !== "ADMIN" || teacher.isActive !== true) throw new DomainError("المدرس غير موجود. اختر المدرس من القائمة.");
  return workspaceOf(teacher);
}

/** Requests this teacher may decide: their own students and, in the main space, new teachers. Oldest first. */
export async function listPendingRegistrations(db: Firestore, actor: Actor): Promise<PendingRegistration[]> {
  const snap = await db.collection(COLLECTIONS.users).where("approval", "==", "PENDING").get();
  return snap.docs
    .filter((doc) => mayDecide(doc.data(), actor))
    .sort((a, b) => (a.data().createdAt?.toMillis?.() ?? 0) - (b.data().createdAt?.toMillis?.() ?? 0))
    .map((doc) => {
      const d = doc.data();
      const isStudent = d.role === "STUDENT";
      return {
        uid: doc.id,
        accountType: isStudent ? "STUDENT" : "TEACHER",
        displayName: d.displayName ?? "",
        email: d.email ?? "",
        grade: isStudent ? gradeOf(d.grade) : null,
      };
    });
}

function mayDecide(profile: FirebaseFirestore.DocumentData, actor: Actor): boolean {
  if (profile.role === "STUDENT") return workspaceOf(profile) === actor.workspaceId;
  return profile.role === "ADMIN" && canApproveTeachers(actor);
}

/** A request the actor may not decide reads exactly like a missing one. */
async function getPending(db: Firestore, actor: Actor, uid: string) {
  const ref = db.collection(COLLECTIONS.users).doc(uid);
  const profile = (await ref.get()).data();
  if (!profile || profile.approval !== "PENDING" || !mayDecide(profile, actor)) throw new DomainError("الطلب غير موجود أو تم الرد عليه.");
  return { ref, profile };
}

export async function approveRegistration(db: Firestore, actor: Actor, uid: string) {
  const { ref, profile } = await getPending(db, actor, uid);
  const auth = getAdminAuth();
  // The profile is activated last. If an earlier step fails, sign-in stays refused and approval can be retried.
  await auth.setCustomUserClaims(uid, { role: profile.role });
  await auth.updateUser(uid, { disabled: false });

  const audit = auditLogWrite(db, actor, {
    action: "REGISTRATION_APPROVED",
    targetType: "user",
    targetId: uid,
    metadata: { role: profile.role },
  });
  const batch = db.batch();
  batch.update(ref, { isActive: true, approval: "APPROVED", updatedAt: FieldValue.serverTimestamp() });
  if (profile.role === "ADMIN") {
    batch.set(db.collection("workspaces").doc(workspaceOf(profile)), {
      name: profile.displayName,
      ownerUids: [uid],
      status: "active",
      createdAt: FieldValue.serverTimestamp(),
    });
  }
  batch.set(audit.ref, audit.data);
  await batch.commit();
}

/** Deletes the request, so the email can register again. Approved accounts are never touched here. */
export async function rejectRegistration(db: Firestore, actor: Actor, uid: string) {
  const { ref, profile } = await getPending(db, actor, uid);
  const audit = auditLogWrite(db, actor, {
    action: "REGISTRATION_REJECTED",
    targetType: "user",
    targetId: uid,
    metadata: { role: profile.role, email: profile.email, displayName: profile.displayName },
  });
  try {
    await getAdminAuth().deleteUser(uid);
  } catch (error) {
    if (!String((error as { code?: string }).code ?? "").includes("user-not-found")) throw error;
  }
  const batch = db.batch();
  batch.delete(ref);
  batch.set(audit.ref, audit.data);
  await batch.commit();
}
