import { existsSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

process.env.FIREBASE_PROJECT_ID ??= "demo-mo7ap-exam";

const { getAdminDb } = await import("@/lib/firebase/admin-core");
const curriculum = await import("@/features/curriculum/service");
const exams = await import("@/features/exams/service");
const { importContentPack } = await import("@/features/content-packs/importer");
const { CONTENT_PACKS } = await import("@/features/content-packs/packs");

const db = getAdminDb();
const ADMIN = { uid: "test-admin", workspaceId: "main" };
const WS = ADMIN.workspaceId;

async function ensureSubject(slug: string) {
  const snap = await db.collection("subjects").where("slug", "==", slug).limit(1).get();
  if (!snap.empty) return;
  await curriculum.createSubject(db, ADMIN, {
    name: slug, nameAr: slug, slug, description: "", academicYear: "2026", curriculum: "x", applicableTracks: [], order: 1, isActive: true,
  });
}

describe("ready exam packs (Firestore emulator)", () => {
  beforeAll(async () => {
    if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run via `npm run test:emulator`.");
    for (const { pack } of CONTENT_PACKS) await ensureSubject(pack.subjectSlug ?? "chemistry");
  });

  it("every pack is well formed", () => {
    for (const { id, pack } of CONTENT_PACKS) {
      const lessonKeys = new Set(pack.lessons.map((l) => l.key));
      for (const q of pack.questions) {
        expect(lessonKeys.has(q.lesson), `${id}: ${q.q}`).toBe(true);
        expect(q.correct, `${id}: ${q.q}`).toBeGreaterThanOrEqual(1);
        expect(q.correct, `${id}: ${q.q}`).toBeLessThanOrEqual(q.options.length);
        expect(new Set(q.options).size, `${id}: repeated option in: ${q.q}`).toBe(q.options.length);
        for (const src of q.media ?? []) {
          expect(src.startsWith("/figures/"), `${id}: ${src}`).toBe(true);
          expect(existsSync(path.join(process.cwd(), "public", src)), `${id}: missing image ${src}`).toBe(true);
        }
        // A question that points at a figure must come with one.
        if (id === "physics-ch1" && /الشكل/.test(q.q)) expect(q.media?.length, `${id}: no image for: ${q.q}`).toBe(1);
      }
      expect(new Set(pack.questions.map((q) => q.q)).size, id).toBe(pack.questions.length);
    }
  });

  it("publishes the physics exam for third secondary, creating its subject, with every image attached", async () => {
    const { pack } = CONTENT_PACKS.find((p) => p.id === "physics-ch1")!;
    const result = await importContentPack(db, { uid: "test-admin", workspaceId: "physics-pack-space" }, pack);
    expect(result.status).toBe("published");
    const exam = await db.collection("exams").doc(result.examId).get();
    expect(exam.data()).toMatchObject({ status: "PUBLISHED", grade: "sec3", questionCount: pack.questions.length });
    const stored = await exam.ref.collection("questions").get();
    const images = stored.docs.flatMap((d) => d.data().questionSnapshot.mediaReferences as string[]);
    expect(images.sort()).toEqual(pack.questions.flatMap((q) => q.media ?? []).sort());
  });

  it("publishes the exam with a code once, then reports it exists", async () => {
    const { pack } = CONTENT_PACKS.find((p) => p.id === "biology-ch2-hard")!;
    const first = await importContentPack(db, ADMIN, pack);
    expect(first.status).toBe("published");
    if (first.status !== "published") return;
    expect(first.questionCount).toBe(pack.questions.length);

    const exam = await exams.getExam(db, WS, first.examId);
    expect(exam?.status).toBe("PUBLISHED");
    expect(exam?.maxScore).toBe(pack.questions.length * pack.exam.pointsPerQuestion);
    expect(await exams.getAccessCode(db, WS, first.examId)).toBe(first.accessCode);

    const again = await importContentPack(db, ADMIN, pack);
    expect(again).toEqual({ status: "exists", examId: first.examId });
    const sameTitle = await db.collection("exams").where("titleAr", "==", pack.exam.titleAr).get();
    expect(sameTitle.size).toBe(1);
  });
});
