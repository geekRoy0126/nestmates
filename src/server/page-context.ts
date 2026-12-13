import "server-only";

import { notFound } from "next/navigation";

import { DomainError } from "@/lib/domain/errors";

import { getDb } from "./db";
import { getHouseholdView } from "./services/households";
import { requireUser } from "./session";

/** Signed-in user + their view of the household; a household they are not in is a 404, not a 403 (no probing). */
export async function householdPage(params: Promise<{ householdId: string }>, path = "") {
  const { householdId } = await params;
  const user = await requireUser(`/h/${householdId}${path}`);
  try {
    const view = await getHouseholdView(getDb(), user.id, householdId);
    return { user, view, db: getDb() };
  } catch (e) {
    if (e instanceof DomainError && e.code === "NOT_MEMBER") notFound();
    throw e;
  }
}
