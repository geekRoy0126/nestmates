---
name: tdd-story
description: Implement one Nestmates PRD user story (e.g. US2, US4, US8) end to end with strict test-driven development — plan, red-green-refactor per acceptance criterion, optional UI slice checked in a real browser. Use when the user asks to build, implement or add a user story or acceptance criterion from docs/PRD.md.
argument-hint: <story id, e.g. US4> [domain-only]
allowed-tools: Read, Glob, Grep, Edit, Write, Bash(npx vitest run:*), Bash(npm test), Bash(npm run typecheck), Bash(npm run lint), Bash(npm run test:coverage), Bash(npm run build), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git add:*), Bash(git commit:*), mcp__playwright
---

# /tdd-story — implement a PRD user story test-first (v2.3)

Story to implement: **$ARGUMENTS**  (if the second word is `domain-only`, skip step 5)

CLAUDE.md is the law here (pure domain, integer cents, determinism, `DomainError` codes, explainable results). This
skill only adds the *order of work* and the checks that prove each step happened.

## 0. Pre-flight (stop if any fails)

- `git status --short` must show no modified tracked files. Untracked files you did not create are **not yours**:
  never stage them, never delete them, mention them in the report.
- Find the story heading `### $ARGUMENTS` in `docs/PRD.md`. If it does not exist, stop and list the story ids.

## 1. Acceptance criteria — from the PRD only

Number the PRD bullets `USn.1`, `USn.2`, … in order. Split a bullet only when it states two separate rules.
Put every AC in one of two lists:

- **From PRD** — quote the bullet.
- **Assumed** — anything you need that the PRD does not say (an extra validation, an error code, a default). Keep
  this list short and prefer the smallest assumption. Each assumed AC is tagged `(assumed)` in its test name and in
  the plan, so a reviewer can accept or reject it.

## 2. Explore, then plan (one commit)

- Grep `src/lib/domain/` for types, error codes and rules you can reuse. A rule that already exists elsewhere is
  **reused, not copied** — note it in the plan.
- Write `docs/plans/<usn>-<slug>.md` with: Context (what you found, with paths), the AC table
  (`AC | source PRD/assumed | test name | file`), the function signatures, new `DomainErrorCode`s, and what the UI
  slice will be (or "domain-only" and why).
- Commit only the plan: `git add docs/plans/<file>` then `docs: plan <USn> <slug>`.

## 3. Red-green-refactor, one AC per cycle

For each AC, in table order:

1. **Red.** Write the test(s) for this AC only, named `it("AC USn.k: …")` (or `it("AC USn.k (assumed): …")`).
   - On the first cycle create the production module too, exporting the function with a body of
     `throw new Error("not implemented")`, so the red run fails **on an assertion, not on a missing import**.
   - Run **only** that test file: `npx vitest run <test-file>`. Read the output. Proceed only if the new test
     fails **and** the reason is the behaviour this AC describes (wrong value / no throw / wrong `code`).
     `no tests`, `Failed to resolve import`, a syntax or type error, or an older test failing = **not red**: fix
     the test and run again.
   - If the new test already passes, the behaviour exists: say so, keep the test, commit it as
     `test: <AC> already holds (<why>)` and skip green.
   - Commit: `git add <test-file>` (plus the stub on the first cycle) → `test(red): <behaviour> (USn.k)`.
2. **Green.** Minimum production code for this AC. Touch only the files the plan names for it. Run the test file;
   all of it must pass. `git add <the files you changed>` → `feat(green): <behaviour> (USn.k)`.
3. **Refactor** (only if there is something to improve): no behaviour change, run `npm test` (full suite, since a
   refactor can reach other modules), then `refactor: <what and why>`.

Run a command, **read its result, then** decide the next step. Never chain a test run and a commit with `;` or
`&&` — a red commit must be made after you have seen the failure.

Invariants (totals add up, balances sum to 0, nothing dropped) get a fast-check property test in
`<module>.property.test.ts` as an extra cycle after the example tests.

## 4. Domain gate

`npm test`, `npm run typecheck`, `npm run lint`, `npm run test:coverage` (domain thresholds 90/90/85) must all pass.
If coverage fails, add the missing test as a new red/green cycle; never lower a threshold.

## 4b. Persistence slice (v2.3 — skip for `domain-only`)

Since Prisma is wired, a story is not usable until the service layer stores it.
- Service function in `src/server/services/<area>.ts`, signature `(db, actorId, householdId, input)`. First line:
  `loadAs(db, actorId, householdId, role)` — the authorization rule is reused, never re-written.
- Red first in `src/server/services/<area>.int.test.ts` against `DATABASE_URL_TEST` (stub that throws
  `not implemented`, same "red for the right reason" rule). If `DATABASE_URL_TEST` is not set, say so and stop this
  step — don't mock the database.
- Include one **authorization test** per service function: a non-member gets `NOT_MEMBER`, and a roommate gets
  `NOT_ADMIN` for admin-only work (Definition of Done, security ACs).
- Schema change: edit `prisma/schema.prisma`, `npx prisma migrate dev --name <slug>`, then `npx prisma generate`
  (migrate dev does not regenerate the client in Prisma 7). Never edit an applied migration (a hook blocks it).
- Server action in `src/server/actions.ts`: `requireUser()`, Zod for every field, call the service inside `run()`.

## 5. UI slice (skip for `domain-only` or a story with nothing to show)

- Server pages read the session only inside a component wrapped in `<Suspense>` (`householdPage(params)`); client
  components get plain data and call server actions through `ActionForm`. Show the domain's `reason`/line items.
- Test-first with Testing Library: query by role/label, one behaviour per test, same red → green commits.
- `npm run build` must list every page as `○` or `◐`.
- If the story changes a user journey, extend `e2e/household-journey.spec.ts`. Scope Playwright queries to the
  visible form/region (`page.getByRole("form", { name: "Add expense" }).getByLabel(...)`): Next.js keeps the previous
  route mounted but hidden, so a bare `getByLabel` matches twice (v2.3 — found while writing the first E2E).
- **Browser check (if the `playwright` MCP server is connected):** probe the app with
  `mcp__playwright__browser_navigate` to `http://localhost:3000/<route>` itself — **not** `curl`/`wget`, which
  `.claude/settings.json` denies. If navigation fails, the dev server is not running: say so in the report, don't
  start it yourself (it would outlive the session). Otherwise: `browser_snapshot`, do the story's main action as a
  user would (click by accessible name), confirm the visible result, `browser_console_messages` (errors must be 0),
  `browser_take_screenshot` with `filename: "docs/plans/<usn>-<slug>.png"` (a relative filename is resolved from the
  repo root, not from `.playwright-mcp/`), then commit it: `docs: browser check for <USn>`. If the MCP server is not
  connected, say so — don't fake it.

## 6. Report

- AC table with status (✅ test name / ⚠️ assumed / ❌ not done) and the commit hash that made it green.
- Gate results (test count, coverage line for the new module, build route type).
- Assumptions the user should confirm, and anything left undone. Do not push.

## Hard rules

- Write files with the Write/Edit tools — never `cat > file <<EOF`, `python -` or `sed -i` (they are blocked by the
  permission rules and mangle UTF-8 on Windows).
- Stage files by path. Never `git add -A`, `git add .` or `git add src`.
- Stage in one command, commit in the next. The `tdd-commit-guard` hook runs before the whole Bash command and checks
  what is *already* staged, so `git add t.test.ts && git commit -m "test(red)…"` is blocked (v2.3). If the hook blocks
  a commit, read its output — it ran your staged tests — and fix the test, don't reword the label.
- Never weaken, skip or delete a failing test; never edit a test in a green commit.
- No `Co-Authored-By` or other AI attribution in commits. Never push.
