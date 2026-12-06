import { MIN_WEIGHT } from "./chores";
import { DomainError } from "./errors";
import type { Chore } from "./types";

/** PRD US2: the only supported frequency is weekly. */
export type ChoreDefinition = Chore & { frequency: "weekly" };

export type ChoreInput = {
  id: string;
  name: string;
  weight: number;
  frequency?: string;
};

export function defineChore({ id, name, weight }: ChoreInput): ChoreDefinition {
  if (weight < MIN_WEIGHT) {
    throw new DomainError("INVALID_WEIGHT", `Chore "${name}" has weight ${weight}; weights are positive.`);
  }
  return { id, name, weight, frequency: "weekly" };
}
