import { acceptSwap, markDone, requestSwap, type ChoreTask, type SwapRequest } from "@/lib/domain/chore-actions";
import { defineChore } from "@/lib/domain/chore-definition";
import { assignWeek } from "@/lib/domain/chores";
import { DomainError } from "@/lib/domain/errors";
import type { Member } from "@/lib/domain/types";

import type { Db } from "../db";
import { loadAs } from "./households";

export type WeekTask = {
  choreId: string;
  choreName: string;
  weight: number;
  memberId: string | null;
  memberName: string | null;
  reason: string;
  done: boolean;
  doneOn: string | null;
};

export type SwapView = SwapRequest & { id: string };

export type WeekView = {
  weekStart: string;
  members: Member[];
  tasks: WeekTask[];
  /** User ids marked away this week. */
  away: string[];
  swaps: SwapView[];
};

export async function defineChoreAs(
  db: Db,
  actorId: string,
  householdId: string,
  input: { name: string; weight: number },
): Promise<{ id: string; name: string; weight: number }> {
  await loadAs(db, actorId, householdId, "admin");
  const chore = defineChore({ id: "new", name: input.name, weight: input.weight }); // US2 validation
  return db.chore.create({
    data: { householdId, name: chore.name, weight: chore.weight },
    select: { id: true, name: true, weight: true },
  });
}

export async function archiveChoreAs(db: Db, actorId: string, householdId: string, choreId: string): Promise<void> {
  await loadAs(db, actorId, householdId, "admin");
  const { count } = await db.chore.updateMany({ where: { id: choreId, householdId }, data: { archived: true } });
  if (count === 0) throw new DomainError("UNKNOWN_CHORE", "That chore is not in this household.");
}

export async function listChoresAs(db: Db, actorId: string, householdId: string) {
  await loadAs(db, actorId, householdId);
  return db.chore.findMany({
    where: { householdId, archived: false },
    orderBy: [{ weight: "desc" }, { createdAt: "asc" }],
    select: { id: true, name: true, weight: true },
  });
}

/** US3 "cumulative effort points": the weights of every chore assigned to each current member before this week. */
async function pointsBefore(db: Db, householdId: string, weekStart: string, members: Member[]) {
  const rows = await db.choreAssignment.groupBy({
    by: ["userId"],
    where: { householdId, weekStart: { lt: weekStart }, userId: { not: null } },
    _sum: { weight: true },
  });
  const byUser = new Map(rows.map((r) => [r.userId, r._sum.weight ?? 0]));
  return Object.fromEntries(members.map((m) => [m.id, byUser.get(m.id) ?? 0]));
}

async function ensureWeek(db: Db, householdId: string, weekStart: string, members: Member[]): Promise<void> {
  const existing = await db.choreAssignment.count({ where: { householdId, weekStart } });
  if (existing > 0) return;
  const chores = await db.chore.findMany({ where: { householdId, archived: false } });
  if (chores.length === 0) return;
  const away = await db.awayWeek.findMany({ where: { householdId, weekStart }, select: { userId: true } });
  const { assignments } = assignWeek({
    members,
    chores: chores.map((c) => ({ id: c.id, name: c.name, weight: c.weight })),
    away: away.map((a) => a.userId).filter((id) => members.some((m) => m.id === id)),
    points: await pointsBefore(db, householdId, weekStart, members),
  });
  const weightOf = new Map(chores.map((c) => [c.id, c.weight]));
  // skipDuplicates: two people opening the same new week at once both try to generate it; the first one wins.
  await db.choreAssignment.createMany({
    data: assignments.map((a) => ({
      householdId,
      weekStart,
      choreId: a.choreId,
      userId: a.memberId,
      weight: weightOf.get(a.choreId)!,
      reason: a.reason,
    })),
    skipDuplicates: true,
  });
}

async function readWeek(db: Db, householdId: string, weekStart: string, members: Member[]): Promise<WeekView> {
  const [rows, away, swaps] = await Promise.all([
    db.choreAssignment.findMany({
      where: { householdId, weekStart },
      include: { chore: { select: { name: true } } },
    }),
    db.awayWeek.findMany({ where: { householdId, weekStart }, select: { userId: true }, orderBy: { userId: "asc" } }),
    db.swapRequest.findMany({ where: { householdId, weekStart }, orderBy: { createdAt: "asc" } }),
  ]);
  const nameOf = new Map(members.map((m) => [m.id, m.name]));
  const tasks = rows
    .map((r) => ({
      choreId: r.choreId,
      choreName: r.chore.name,
      weight: r.weight,
      memberId: r.userId,
      memberName: r.userId ? (nameOf.get(r.userId) ?? "Former member") : null,
      reason: r.reason,
      done: r.done,
      doneOn: r.doneOn,
    }))
    .sort(
      (a, b) => b.weight - a.weight || a.choreName.localeCompare(b.choreName) || a.choreId.localeCompare(b.choreId),
    );
  return {
    weekStart,
    members,
    tasks,
    away: away.map((a) => a.userId),
    swaps: swaps.map((s) => ({
      id: s.id,
      requesterId: s.requesterId,
      choreId: s.choreId,
      targetId: s.targetId,
      targetChoreId: s.targetChoreId,
      status: s.status,
    })),
  };
}

async function context(db: Db, actorId: string, householdId: string) {
  const { household } = await loadAs(db, actorId, householdId);
  const members: Member[] = household.members.map((m) => ({ id: m.userId, name: m.name }));
  return { members };
}

export async function getWeekAs(db: Db, actorId: string, householdId: string, weekStart: string): Promise<WeekView> {
  const { members } = await context(db, actorId, householdId);
  await ensureWeek(db, householdId, weekStart, members);
  return readWeek(db, householdId, weekStart, members);
}

function toTasks(week: WeekView): ChoreTask[] {
  return week.tasks.map((t) => ({ choreId: t.choreId, memberId: t.memberId, reason: t.reason, done: t.done }));
}

/**
 * A member marks *themselves* away. If nobody has finished a chore this week yet, the week is re-planned so the
 * change takes effect now; once work has started the schedule stays put (re-planning would move finished chores).
 */
export async function setAwayAs(
  db: Db,
  actorId: string,
  householdId: string,
  weekStart: string,
  away: boolean,
): Promise<{ replanned: boolean }> {
  await context(db, actorId, householdId);
  if (away) {
    await db.awayWeek.upsert({
      where: { householdId_userId_weekStart: { householdId, userId: actorId, weekStart } },
      create: { householdId, userId: actorId, weekStart },
      update: {},
    });
  } else {
    await db.awayWeek.deleteMany({ where: { householdId, userId: actorId, weekStart } });
  }
  const started = await db.choreAssignment.count({ where: { householdId, weekStart, done: true } });
  if (started > 0) return { replanned: false };
  await db.$transaction([
    db.swapRequest.deleteMany({ where: { householdId, weekStart } }),
    db.choreAssignment.deleteMany({ where: { householdId, weekStart } }),
  ]);
  return { replanned: true };
}

export async function markDoneAs(
  db: Db,
  actorId: string,
  householdId: string,
  weekStart: string,
  choreId: string,
  today: string,
): Promise<void> {
  const week = await getWeekAs(db, actorId, householdId, weekStart);
  markDone(toTasks(week), choreId, actorId); // US4: only the assignee
  await db.choreAssignment.update({
    where: { householdId_weekStart_choreId: { householdId, weekStart, choreId } },
    data: { done: true, doneOn: today },
  });
}

export async function requestSwapAs(
  db: Db,
  actorId: string,
  householdId: string,
  weekStart: string,
  input: { choreId: string; targetChoreId: string },
): Promise<{ id: string }> {
  const week = await getWeekAs(db, actorId, householdId, weekStart);
  const swap = requestSwap(toTasks(week), { requesterId: actorId, ...input });
  return db.swapRequest.create({
    data: { householdId, weekStart, ...swap },
    select: { id: true },
  });
}

export async function acceptSwapAs(db: Db, actorId: string, householdId: string, swapId: string): Promise<void> {
  await context(db, actorId, householdId);
  const row = await db.swapRequest.findFirst({ where: { id: swapId, householdId } });
  if (!row) throw new DomainError("SWAP_NOT_PENDING", "This swap request no longer exists.");
  const week = await getWeekAs(db, actorId, householdId, row.weekStart);
  const { tasks } = acceptSwap(
    toTasks(week),
    {
      requesterId: row.requesterId,
      choreId: row.choreId,
      targetId: row.targetId,
      targetChoreId: row.targetChoreId,
      status: row.status,
    },
    actorId,
  );
  const changed = tasks.filter((t) => t.choreId === row.choreId || t.choreId === row.targetChoreId);
  await db.$transaction([
    ...changed.map((t) =>
      db.choreAssignment.update({
        where: { householdId_weekStart_choreId: { householdId, weekStart: row.weekStart, choreId: t.choreId } },
        data: { userId: t.memberId, reason: t.reason },
      }),
    ),
    db.swapRequest.update({ where: { id: row.id }, data: { status: "accepted" } }),
  ]);
}
