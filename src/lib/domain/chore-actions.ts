import type { Assignment } from "./chores";

export type ChoreTask = Assignment & { done: boolean };

export function toTasks(assignments: readonly Assignment[]): ChoreTask[] {
  return assignments.map((a) => ({ ...a, done: false }));
}

export function markDone(tasks: readonly ChoreTask[], choreId: string, actorId: string): ChoreTask[] {
  return tasks.map((t) => (t.choreId === choreId && t.memberId === actorId ? { ...t, done: true } : t));
}
