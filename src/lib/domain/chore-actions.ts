import type { Assignment } from "./chores";
import { DomainError } from "./errors";

export type ChoreTask = Assignment & { done: boolean };

export function toTasks(assignments: readonly Assignment[]): ChoreTask[] {
  return assignments.map((a) => ({ ...a, done: false }));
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
  const target = tasks.find((t) => t.choreId === input.targetChoreId);
  return {
    requesterId: input.requesterId,
    choreId: input.choreId,
    targetId: target?.memberId ?? "",
    targetChoreId: input.targetChoreId,
    status: "pending",
  };
}

export function acceptSwap(
  tasks: readonly ChoreTask[],
  swap: SwapRequest,
  actorId: string,
): { tasks: ChoreTask[]; swap: SwapRequest } {
  void tasks;
  void swap;
  void actorId;
  throw new Error("not implemented");
}

export function markDone(tasks: readonly ChoreTask[], choreId: string, actorId: string): ChoreTask[] {
  const task = tasks.find((t) => t.choreId === choreId);
  if (task?.memberId !== actorId) {
    throw new DomainError("NOT_ASSIGNEE", `Member ${actorId} is not assigned chore ${choreId}.`);
  }
  return tasks.map((t) => (t === task ? { ...t, done: true } : t));
}
