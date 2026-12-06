import type { Assignment } from "./chores";

export type ChoreTask = Assignment & { done: boolean };

export function toTasks(assignments: readonly Assignment[]): ChoreTask[] {
  return assignments.map((a) => ({ ...a, done: false }));
}

export function markDone(tasks: readonly ChoreTask[], choreId: string, actorId: string): ChoreTask[] {
  void tasks;
  void choreId;
  void actorId;
  throw new Error("not implemented");
}
