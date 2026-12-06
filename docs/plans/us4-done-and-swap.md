# Plan — US4 Mark done / request swap

PRD: "A member marks their own chore done; a swap needs the other member's acceptance."

## Context
- `assignWeek` (`src/lib/domain/chores.ts`) produces `Assignment { choreId, memberId | null, reason }`. US4 operates on a
  week's assignments, so the new module reuses `Assignment` as the unit of state instead of inventing a second one.
- `DomainError` / `DomainErrorCode` in `errors.ts`; `UNKNOWN_MEMBER` already exists and is reused.
- UI: `src/components/ChoreSchedule.tsx` already renders a week; the UI slice adds per-chore "Mark done" buttons.

## ACs
| AC | Source | Test name | File |
| --- | --- | --- | --- |
| US4.1 | PRD "marks their own chore done" | `AC US4.1: a member marks their own chore done` | `chore-actions.test.ts` |
| US4.2 | PRD ("their own") | `AC US4.2: marking someone else's chore done is rejected (NOT_ASSIGNEE)` | same |
| US4.3 | PRD "request swaps" | `AC US4.3: a swap request is pending and changes no assignment` | same |
| US4.4 | PRD "needs the other member's acceptance" | `AC US4.4: the other member accepting exchanges the two assignees` | same |
| US4.5 | PRD (acceptance is by *the other member*) | `AC US4.5: only the target can accept (NOT_SWAP_TARGET)` | same |
| US4.6 (assumed) | not in PRD | `AC US4.6 (assumed): a swap request must offer your own chore and ask for the other member's (NOT_ASSIGNEE)` | same |
| US4.7 (assumed) | not in PRD | `AC US4.7 (assumed): a done chore cannot be swapped (ALREADY_DONE)` | same |
| US4.8 (assumed) | not in PRD | `AC US4.8 (assumed): a swap can be accepted only once (SWAP_NOT_PENDING)` | same |
| US4.9 (assumed) | not in PRD | `AC US4.9 (assumed): unknown chore id is rejected (UNKNOWN_CHORE)` | same |

Property (extra cycle): accepting a swap never changes the multiset of assignees (no chore dropped or duplicated),
in `chore-actions.property.test.ts`.

## Design — `src/lib/domain/chore-actions.ts`
```ts
type ChoreTask = Assignment & { done: boolean };
type SwapRequest = { requesterId; choreId; targetId; targetChoreId; status: "pending" | "accepted" };
toTasks(assignments: Assignment[]): ChoreTask[]
markDone(tasks, choreId, actorId): ChoreTask[]
requestSwap(tasks, { requesterId, choreId, targetChoreId }): SwapRequest   // targetId = assignee of targetChoreId
acceptSwap(tasks, swap, actorId): { tasks: ChoreTask[]; swap: SwapRequest }
```
Pure, no mutation. Swapped tasks get an updated `reason` ("swapped with X at their request") for explainability.

New error codes: `NOT_ASSIGNEE`, `UNKNOWN_CHORE`, `NOT_SWAP_TARGET`, `SWAP_NOT_PENDING`, `ALREADY_DONE`.

## UI slice
`ChoreSchedule` gets a "Mark done" button per chore (aria-label `Mark <chore> done`), disabled once done, tested with
Testing Library. Swap UI is out of this slice (domain only for swaps) — left for a follow-up.
