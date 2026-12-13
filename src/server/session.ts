import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";

import { getDb } from "./db";

export type CurrentUser = { id: string; name: string; email: string };

/** Data Access Layer entry point: every protected page and action starts here (Next.js auth guide). */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Auth.js touches crypto.getRandomValues(); mark this as request-time so the static shell is never blocked on it.
  await connection();
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  // The JWT can outlive the account; re-read the user so deleted users are signed out.
  return getDb().user.findUnique({ where: { id }, select: { id: true, name: true, email: true } });
}

export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/signin?next=${encodeURIComponent(next)}` : "/signin");
  return user;
}
