"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { signIn, signOut } from "@/auth";
import { weekStartOf } from "@/lib/dates";
import { DomainError } from "@/lib/domain/errors";
import { retryMessage } from "@/lib/domain/rate-limit";
import { parseCents } from "@/lib/money";
import { isoDateSchema, type ExpenseInput } from "@/lib/validation";

import { getDb } from "./db";
import { requireUser } from "./session";
import { acceptSwapAs, archiveChoreAs, defineChoreAs, markDoneAs, requestSwapAs, setAwayAs } from "./services/chores";
import { createHouseholdFor, joinByInvite, removeMemberAs, rotateInviteAs } from "./services/households";
import { addExpenseAs, deleteExpenseAs, recordPaymentAs } from "./services/money";

/** What every form action returns to `useActionState`: an error message to show, or nothing. */
export type FormState = { error?: string; ok?: string } | undefined;

const id = z.string().min(1).max(64);

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Domain errors become a message for the form (decision 4); anything else is a real bug and is rethrown. */
async function run(work: () => Promise<FormState | void>): Promise<FormState> {
  try {
    const result = await work();
    refresh();
    return result ?? { ok: "Saved." };
  } catch (e) {
    if (e instanceof DomainError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: e.issues[0]?.message ?? "Check the form." };
    throw e;
  }
}

// ---------- auth ----------

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(40),
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  password: z.string().min(10, "Use at least 10 characters.").max(200),
});

function safeNext(next: FormDataEntryValue | null): string {
  // Only same-site relative paths, so a crafted ?next= cannot bounce users to another site (open redirect).
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/households";
}

export async function signUpAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { name, email, password } = parsed.data;
  const exists = await getDb().user.findUnique({ where: { email }, select: { id: true } });
  if (exists) return { error: "An account with this email already exists. Sign in instead." };
  await getDb().user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12) } });
  await signIn("credentials", { email, password, redirectTo: safeNext(form.get("next")) });
}

export async function signInAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirectTo: safeNext(form.get("next")),
    });
  } catch (e) {
    if (e instanceof AuthError) return { error: signInErrorMessage((e as { code?: unknown }).code) };
    throw e; // includes the redirect thrown on success
  }
}

/** SEC1: a rate-limited attempt says how long to wait; every other failure gets one message (no enumeration). */
function signInErrorMessage(code: unknown): string {
  const minutes = typeof code === "string" ? /^rate_limited:(\d{1,3})$/.exec(code)?.[1] : undefined;
  return minutes ? retryMessage(Number(minutes)) : "Wrong email or password.";
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}

// ---------- households (US1) ----------

export async function createHouseholdAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  let householdId = "";
  const state = await run(async () => {
    householdId = (await createHouseholdFor(getDb(), user.id, String(form.get("name") ?? ""))).id;
  });
  if (state?.error) return state;
  redirect(`/h/${householdId}`);
}

export async function joinAction(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const user = await requireUser(`/join/${encodeURIComponent(token)}`);
  let householdId = "";
  const state = await run(async () => {
    householdId = (await joinByInvite(getDb(), user.id, token)).id;
  });
  if (state?.error) return state;
  redirect(`/h/${householdId}`);
}

export async function removeMemberAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(() => removeMemberAs(getDb(), user.id, id.parse(form.get("householdId")), id.parse(form.get("userId"))));
}

export async function rotateInviteAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(async () => {
    await rotateInviteAs(getDb(), user.id, id.parse(form.get("householdId")));
    return { ok: "New invite link created; the old one no longer works." };
  });
}

// ---------- chores (US2–US4) ----------

export async function defineChoreAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(async () => {
    await defineChoreAs(getDb(), user.id, id.parse(form.get("householdId")), {
      name: String(form.get("name") ?? ""),
      weight: Number(form.get("weight")),
    });
  });
}

export async function archiveChoreAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(() => archiveChoreAs(getDb(), user.id, id.parse(form.get("householdId")), id.parse(form.get("choreId"))));
}

const weekSchema = isoDateSchema.transform((d) => weekStartOf(d));

export async function setAwayAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(async () => {
    const { replanned } = await setAwayAs(
      getDb(),
      user.id,
      id.parse(form.get("householdId")),
      weekSchema.parse(form.get("week")),
      form.get("away") === "true",
    );
    return { ok: replanned ? "Week re-planned." : "Saved. This week has started, so the schedule stays as it is." };
  });
}

export async function markDoneAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(() =>
    markDoneAs(
      getDb(),
      user.id,
      id.parse(form.get("householdId")),
      weekSchema.parse(form.get("week")),
      id.parse(form.get("choreId")),
      today(),
    ),
  );
}

export async function requestSwapAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(async () => {
    await requestSwapAs(getDb(), user.id, id.parse(form.get("householdId")), weekSchema.parse(form.get("week")), {
      choreId: id.parse(form.get("choreId")),
      targetChoreId: id.parse(form.get("targetChoreId")),
    });
    return { ok: "Swap requested." };
  });
}

export async function acceptSwapAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(() => acceptSwapAs(getDb(), user.id, id.parse(form.get("householdId")), id.parse(form.get("swapId"))));
}

// ---------- money (US5–US7) ----------

function readSplit(form: FormData, memberIds: string[]): ExpenseInput["split"] {
  const mode = form.get("mode");
  const picked = memberIds.filter((m) => form.get(`include:${m}`) === "on");
  if (mode === "shares") {
    const shares = Object.fromEntries(
      memberIds.map((m) => [m, Number(form.get(`share:${m}`) || 0)] as const).filter(([, s]) => s !== 0),
    );
    return { mode: "shares", shares };
  }
  if (mode === "exact") {
    const amounts: Record<string, number> = {};
    for (const m of memberIds) {
      const raw = String(form.get(`exact:${m}`) ?? "").trim();
      if (raw === "") continue;
      const cents = parseCents(raw);
      if (cents === null) throw new DomainError("INVALID_AMOUNT", `"${raw}" is not an amount like 12.34.`);
      amounts[m] = cents;
    }
    return { mode: "exact", amounts };
  }
  return { mode: "even", among: picked.length > 0 ? picked : undefined };
}

export async function addExpenseAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(async () => {
    const householdId = id.parse(form.get("householdId"));
    const memberIds = z.array(id).parse(JSON.parse(String(form.get("memberIds") ?? "[]")));
    const totalCents = parseCents(String(form.get("amount") ?? ""));
    if (totalCents === null || totalCents === 0) {
      throw new DomainError("INVALID_AMOUNT", "Enter an amount like 12.34.");
    }
    await addExpenseAs(getDb(), user.id, householdId, {
      description: String(form.get("description") ?? ""),
      paidById: id.parse(form.get("paidById")),
      totalCents,
      date: isoDateSchema.parse(form.get("date") || today()),
      split: readSplit(form, memberIds),
    });
    return { ok: "Expense added." };
  });
}

export async function deleteExpenseAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(() =>
    deleteExpenseAs(getDb(), user.id, id.parse(form.get("householdId")), id.parse(form.get("expenseId"))),
  );
}

export async function recordPaymentAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return run(async () => {
    await recordPaymentAs(getDb(), user.id, id.parse(form.get("householdId")), {
      toId: id.parse(form.get("toId")),
      amountCents: z.coerce.number().int().positive().parse(form.get("amountCents")),
      date: today(),
    });
    return { ok: "Payment recorded." };
  });
}
