"use server";

import { z } from "zod";
import { getAdminDb } from "@/lib/firebase/admin";
import { runAdminAction, runPublicAction } from "@/lib/server/action";
import { registerSchema } from "./schemas";
import * as service from "./service";

const idSchema = z.string().regex(/^[A-Za-z0-9_-]{1,200}$/, { error: "معرّف غير صالح." });

/** Public by design: it only creates a disabled account that waits for approval. */
export async function registerAction(input: unknown) {
  return runPublicAction(async () => {
    await service.registerAccount(getAdminDb(), registerSchema.parse(input));
    return null;
  });
}

export async function approveRegistrationAction(uid: string) {
  return runAdminAction(async (actor) => {
    await service.approveRegistration(getAdminDb(), actor, idSchema.parse(uid));
    return null;
  });
}

export async function rejectRegistrationAction(uid: string) {
  return runAdminAction(async (actor) => {
    await service.rejectRegistration(getAdminDb(), actor, idSchema.parse(uid));
    return null;
  });
}
