# Plan — US2 Define weighted recurring chores

## ACs (from docs/PRD.md)
- US2.1 A chore has a name, an effort weight (integer 1–5) and a frequency (weekly): a valid input yields a definition.
- US2.2 Weights are positive integers; 0 or negative weights are rejected (`INVALID_WEIGHT`).
- US2.3 (from "integer 1–5") Non-integer weights and weights above 5 are rejected (`INVALID_WEIGHT`).
- US2.4 (from "name … frequency") A blank name (`INVALID_NAME`) or a frequency other than weekly (`INVALID_FREQUENCY`) is rejected.

## Design
`src/lib/domain/chore-definition.ts`
- `defineChore(input: { id: string; name: string; weight: number; frequency?: string }): ChoreDefinition`
- `ChoreDefinition = Chore & { frequency: "weekly" }`; name is trimmed; frequency defaults to weekly.
- Reuses `MIN_WEIGHT`/`MAX_WEIGHT` from `chores.ts` (exported) so the rule lives in one place; throws `DomainError`.
- New error codes: `INVALID_NAME`, `INVALID_FREQUENCY`.

## Tests (`chore-definition.test.ts`)
One `it("AC US2.n: …")` per AC above; US2.2/2.3 use `it.each` over bad weights.
