# Auto-memory — evidence (Qingyu, 2026-12-15)

**What this shows.** Claude Code's auto-memory keeps project facts outside the chat. One session writes them; a later,
separate session recalls them without being told again. Before this, my local memory folder for this project was empty
(`~/.claude/projects/-Users-sunnyday-Desktop-nestmates-hw4/memory/`, created on 2026-12-01). So this is a first, real
run done on the deadline day, not long-term use, and it is labelled that way.

Both sessions ran with `claude -p` in my local clone (`~/Desktop/nestmates-hw4`, Claude Code 2.1.339). Session 1 was
allowed to write only inside `~/.claude/projects/`. Session 2 was allowed only `Read` and was told not to read repo files.

## Session 1: save four project facts

Prompt (abridged): _"Please save these facts about the Nestmates project to your auto-memory for this project …
1. Project 3 is due 2026-12-15 at 23:59 … 2. The production app is live at https://nestmates.vercel.app … 3. Before a
test(red) commit, confirm the test fails on an assertion … 4. Server-side dates must be real calendar days (BUG1, PR
#20). Then tell me which memory file(s) you wrote."_

Output:

```text
I saved all four facts. The memory folder was empty before, so there was nothing to update or merge. I wrote these files in `/Users/sunnyday/.claude/projects/-Users-sunnyday-Desktop-nestmates-hw4/memory/`:

1. **`project-deadline.md`**: Project 3 is due 2026-12-15 at 23:59, and sprint 2 ends the same day.
2. **`production-and-repo.md`**: the live app at https://nestmates.vercel.app (Vercel + Neon PostgreSQL) and the shared repo `geekRoy0126/nestmates`.
3. **`red-commit-must-fail-on-assertion.md`**: the `/tdd-story` v2 rule. Before a `test(red)` commit, check that the test fails on an assertion, not on a missing import or a setup error.
4. **`iso-date-server-validation.md`**: server-side dates must be real calendar days, and `isoDateSchema` reuses `isIsoDate` (BUG1, PR #20).
5. **`MEMORY.md`**: the index, with one line pointing to each file above.

The files link to each other with `[[...]]`.

Two things to know:
- **The deadline is today**, 2026-12-15, at 23:59.
- **Fact 4 isn't in this checkout.** I found no `isoDateSchema` in this branch, so the PR #20 fix is probably only in the shared repo for now. That's why I saved it in memory instead of relying on the code to show it.
```

## Session 2: a new session recalls them

Prompt: _"Without reading any files in this repository, answer from what you already know about this project: (1)
When is Project 3 due? (2) What is the production URL? (3) What must I check before a test(red) commit? Say where each
answer came from."_

Output:

```text
Answering only from what's already loaded in this session. I didn't open any files.

**1. When is Project 3 due?**
**2026-12-15 at 23:59**, which is today. Sprint 2 ends the same day.
*Source:* my saved memory index (`MEMORY.md`, entry "Project deadline"). I've only seen that one-line pointer, not the full `project-deadline.md` file. I also haven't checked whether the deadline has changed since that note was written.

**2. What is the production URL?**
**https://nestmates.vercel.app**, deployed on Vercel with Neon. The repo is `geekRoy0126/nestmates`.
*Source:* my saved memory index (entry "Production and repo"). Same caveat: I've only seen the pointer line. `CLAUDE.md` lists Vercel and Neon as the stack but doesn't give a URL.

**3. What must I check before a `test(red)` commit?**
- **Make sure it fails on an assertion.** It shouldn't fail on an import error, a missing module or broken setup. If it fails for one of those reasons, it isn't a real red step, so don't commit it as `test(red)`. *Source:* memory index entry "Red commit must fail on assertion". That entry refers to the skill as "/tdd-story v2", but the skill available now is `/add-story`, so that name is probably out of date.
- **Run the test and see it fail for the right reason** before writing any code, with one acceptance criterion per cycle. Name the test after its AC id, e.g. `it("AC US7.2: …")`. *Source:* `CLAUDE.md`, "Testing strategy".
- **`tsc` is the one exception to "typecheck must pass."** A `test(red)` commit for a new typed API may fail `tsc` because the fields don't exist yet. If it does, say so in the commit message. `npm run typecheck` and `npm run lint` must pass for green, refactor and docs commits. *Source:* `CLAUDE.md`, "Commands".
- **Make sure it's actually red.** A property test added after example tests have already driven the code is usually green on its first run. Commit that as `test:`, not `test(red)`. *Source:* `CLAUDE.md`, "Testing strategy".
- **Follow the commit rules.** Use a conventional subject tagged `test(red): …` with a body that says why. Commit as yourself (`qingyucheng`) and add no AI attribution trailers. *Source:* `CLAUDE.md`, "Git workflow".
```

Answers 1 and 2 are not in this checkout's `CLAUDE.md` or code; session 2 cites the memory index for them. Answer 3
combines the memory entry with `CLAUDE.md`, and the session says which part came from where.

## The memory files after session 1

### `MEMORY.md`

```markdown
- [Project deadline](project-deadline.md) — P3 due 2026-12-15 23:59; sprint 2 ends same day
- [Production and repo](production-and-repo.md) — https://nestmates.vercel.app (Vercel + Neon); repo geekRoy0126/nestmates
- [Red commit must fail on assertion](red-commit-must-fail-on-assertion.md) — /tdd-story v2: no test(red) on import/setup failures
- [ISO date server validation](iso-date-server-validation.md) — isoDateSchema reuses isIsoDate, real calendar days only (BUG1, PR #20)
```

### `project-deadline.md`

```markdown
---
name: project-deadline
description: Nestmates Project 3 due date and sprint 2 end (both 2026-12-15 23:59)
metadata:
  node_type: memory
  type: project
  originSessionId: 56dac511-3c99-446b-b87c-ed272259a135
  modified: 2026-12-16T03:12:43.052Z
---

CS6983 Project 3 (Nestmates) is due **2026-12-15 at 23:59**; sprint 2 ends the same day.

**Why:** Hard course deadline; nothing after it counts for P3.
**How to apply:** Prioritise finishing and shipping deliverables over new scope as the date approaches; flag work that risks not landing in time. See [[production-and-repo]].
```

### `production-and-repo.md`

```markdown
---
name: production-and-repo
description: Live Nestmates URL (Vercel + Neon PostgreSQL) and the shared GitHub repo
metadata:
  node_type: memory
  type: reference
  originSessionId: 56dac511-3c99-446b-b87c-ed272259a135
  modified: 2026-12-16T03:12:45.202Z
---

- Production app: https://nestmates.vercel.app — deployed on Vercel, backed by Neon PostgreSQL.
- Shared repo: `geekRoy0126/nestmates` on GitHub (this local checkout may be a fork/branch of it; PRs target it).

Related: [[project-deadline]], [[iso-date-server-validation]].
```

### `red-commit-must-fail-on-assertion.md`

```markdown
---
name: red-commit-must-fail-on-assertion
description: "Before a test(red) commit, confirm the test fails on an assertion, not on a missing import/setup error (/tdd-story v2 rule)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 56dac511-3c99-446b-b87c-ed272259a135
  modified: 2026-12-16T03:12:48.701Z
---

Before committing a `test(red)` commit, run the test and confirm it fails **on an assertion** — not because of a missing import, unresolved module, or setup/config error. This is the `/tdd-story` v2 rule.

**Why:** A red caused by an import or setup error proves nothing about the behaviour under test; the history would claim a meaningful red step that never happened.
**How to apply:** Read the failure output before every `test(red)` commit. If it's an import/setup failure, add the minimal stub (e.g. exported function signature) so the test reaches its `expect`, re-run, and only commit once the failure is an assertion mismatch.
```

### `iso-date-server-validation.md`

```markdown
---
name: iso-date-server-validation
description: "Server-side dates must be real calendar days; isoDateSchema reuses the domain isIsoDate check (BUG1, PR #20)"
metadata:
  node_type: memory
  type: project
  originSessionId: 56dac511-3c99-446b-b87c-ed272259a135
  modified: 2026-12-16T03:12:52.000Z
---

Server-side date inputs must be **real calendar days** (e.g. `2026-02-30` rejected), not just `YYYY-MM-DD`-shaped strings. The Zod `isoDateSchema` reuses the domain's `isIsoDate` (Date.UTC round-trip) rather than a regex. Fixed as BUG1 in PR #20 on [[production-and-repo]].

**Why:** A regex-only schema let impossible dates through to the domain/DB; one shared check keeps server and domain validation from drifting.
**How to apply:** Any new server action/route that takes a date should validate with `isoDateSchema` (or `isIsoDate`), never a fresh regex.
```
