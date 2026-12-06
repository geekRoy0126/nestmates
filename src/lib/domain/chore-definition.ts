import { MAX_WEIGHT, MIN_WEIGHT } from "./chores";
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

export function defineChore({ id, name: rawName, weight, frequency = "weekly" }: ChoreInput): ChoreDefinition {
  const name = rawName.trim();
  if (name === "") throw new DomainError("INVALID_NAME", "A chore needs a name.");
  if (frequency !== "weekly") {
    throw new DomainError("INVALID_FREQUENCY", `Frequency "${frequency}" is not supported; chores are weekly.`);
  }
  if (!Number.isInteger(weight) || weight < MIN_WEIGHT || weight > MAX_WEIGHT) {
    throw new DomainError(
      "INVALID_WEIGHT",
      `Chore "${name}" has weight ${weight}; weights are whole numbers ${MIN_WEIGHT}–${MAX_WEIGHT}.`,
    );
  }
  return { id, name, weight, frequency: "weekly" };
}
