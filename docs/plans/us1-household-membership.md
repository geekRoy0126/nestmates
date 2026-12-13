# Plan — US1 Create household and invite (+ per-household roles)

PRD: "An admin creates a household with a name; they become its first member and admin. The admin gets an invite
link; anyone signed in who opens it joins as a roommate. A household has 2–8 members." Roles are **per household**.

## Context
- `DomainError` codes already cover `INVALID_NAME`, `DUPLICATE_MEMBER`, `TOO_MANY_MEMBERS` (`src/lib/domain/errors.ts`);
  reused, not duplicated.
- The invite *token* (random, unguessable) is I/O and lives in the data layer (`src/server/`), not here: domain code
  has no randomness (CLAUDE.md decision 3). The domain only decides what joining does.
- Authorization is a business rule ("only the admin can …"), so it is a pure, tested function here; server actions
  call it before every admin-only write (OWASP A01 Broken Access Control).

## ACs
| AC | Source | Test name | File |
| --- | --- | --- | --- |
| US1.1 | PRD "creator becomes first member and admin" | `AC US1.1: the creator is the first member and the admin` | `household.test.ts` |
| US1.2 | PRD (a household has a name) | `AC US1.2: a blank or over-long name is rejected (INVALID_NAME)` | same |
| US1.3 | PRD "joins as a roommate" | `AC US1.3: joining adds the user as a roommate at the end of join order` | same |
| US1.4 | PRD "2–8 members" (upper bound) | `AC US1.4: a ninth member cannot join (TOO_MANY_MEMBERS)` | same |
| US1.5 (assumed) | not in PRD | `AC US1.5 (assumed): joining twice is rejected (DUPLICATE_MEMBER)` | same |
| US1.6 | PRD roles table: admin-only actions | `AC US1.6: requireRole rejects non-members (NOT_MEMBER) and roommates for admin actions (NOT_ADMIN)` | same |
| US1.7 | PRD "2–8 members" (lower bound) | `AC US1.7: a household is ready only with 2+ members, and says why not` | same |
| US1.8 (assumed) | PRD "remove members" | `AC US1.8 (assumed): the admin removes a roommate; the admin cannot remove themselves (LAST_ADMIN)` | same |

Property: whatever sequence of joins is applied, member ids stay unique, count ≤ 8, and exactly one admin.

## Design — `src/lib/domain/household.ts`
```ts
type Role = "admin" | "roommate";
type Membership = { userId: string; role: Role };
type Household = { name: string; members: Membership[] };   // members in join order
createHousehold(name, creatorId): Household
joinHousehold(h, userId): Household
removeMember(h, actorId, userId): Household
requireRole(h, userId, role): Membership
householdReadiness(h): { ready: boolean; reason: string }
```
New codes: `NOT_MEMBER`, `NOT_ADMIN`, `LAST_ADMIN`.

## UI slice
Household pages in `src/app/(app)/h/[householdId]/` call these through server actions (task: DB + auth wiring).
