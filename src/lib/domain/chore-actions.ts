import type { Assignment } from "./chores";
import { DomainError } from "./errors";

export type ChoreTask = Assignment & { done: boolean };

export function toTasks(assignments: readonly Assignment[]): ChoreTask[] {
  return assignments.map((a) => ({ ...a, done: false }));
}

function findTask(tasks: readonly ChoreTask[], choreId: string): ChoreTask {
  const task = tasks.find((t) => t.choreId === choreId);
  if (!task) throw new DomainError("UNKNOWN_CHORE", `Chore ${choreId} is not in this week's schedule.`);
  return task;
}

export type SwapRequest = {
  requesterId: string;
  choreId: string;
  targetId: string;
  targetChoreId: string;
  status: "pending" | "accepted";
};

export function requestSwap(
  tasks: readonly ChoreTask[],
  input: { requesterId: string; choreId: string; targetChoreId: string },
): SwapRequest {
  const mine = findTask(tasks, input.choreId);
  if (mine.memberId !== input.requesterId) {
    throw new DomainError("NOT_ASSIGNEE", `Member ${input.requesterId} is not assigned chore ${input.choreId}.`);
  }
  const target = findTask(tasks, input.targetChoreId);
  if (!target.memberId || target.memberId === input.requesterId) {
    throw new DomainError("NOT_ASSIGNEE", `Chore ${input.targetChoreId} does not belong to another member.`);
  }
  if (mine.done || target.done) {
    throw new DomainError("ALREADY_DONE", "A chore that is already done cannot be swapped.");
  }
  return {
    requesterId: input.requesterId,
    choreId: input.choreId,
    targetId: target.memberId,
    targetChoreId: input.targetChoreId,
    status: "pending",
  };
}

export function acceptSwap(
  tasks: readonly ChoreTask[],
  swap: SwapRequest,
  actorId: string,
): { tasks: ChoreTask[]; swap: SwapRequest } {
  if (swap.status !== "pending") {
    throw new DomainError("SWAP_NOT_PENDING", "This swap has already been accepted.");
  }
  if (actorId !== swap.targetId) {
    throw new DomainError("NOT_SWAP_TARGET", `Only ${swap.targetId} can accept this swap.`);
  }
  const swapped = tasks.map((t) => {
    if (t.choreId === swap.choreId) {
      return { ...t, memberId: swap.targetId, reason: `swapped: ${swap.requesterId} asked, ${swap.targetId} accepted` };
    }
    if (t.choreId === swap.targetChoreId) {
      return {
        ...t,
        memberId: swap.requesterId,
        reason: `swapped: ${swap.requesterId} asked, ${swap.targetId} accepted`,
      };
    }
    return t;
  });
  return { tasks: swapped, swap: { ...swap, status: "accepted" } };
}

export function markDone(tasks: readonly ChoreTask[], choreId: string, actorId: string): ChoreTask[] {
  const task = findTask(tasks, choreId);
  if (task.memberId !== actorId) {
    throw new DomainError("NOT_ASSIGNEE", `Member ${actorId} is not assigned chore ${choreId}.`);
  }
  return tasks.map((t) => (t === task ? { ...t, done: true } : t));
}
