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
  return { id, name, weight, frequency: "weekly" };
}
