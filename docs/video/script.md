# Demo video — script and narration (target 6–7 minutes)

Two parts:
1. **Product walkthrough** (about 2 minutes). Use the silent side-by-side footage recorded by
   [`scripts/record-demo.mjs`](../../scripts/record-demo.mjs), with Alex (admin) on the left and Sam (roommate) on the
   right, and read the narration over it. Re-record against the production URL once #12 is deployed:
   `BASE_URL=https://… node scripts/record-demo.mjs`.
2. **How we built it** (about 4 minutes). Screen-record the repo, GitHub PRs and a terminal live, each of you narrating
   your own part.

Narration is written to be read aloud. Change the wording to your own; the facts and the order are what matter.

## Who presents what

Two continuous halves with one hand-off, so nobody switches mid-scene:

| Half | Presenter | Covers | Length |
| --- | --- | --- | --- |
| First | Qingyu | All of Part 1 (the product, US1–US8), then the start of Part 2: TDD red → green and the human review of #15 | about 3 min |
| Second | Ruoyu | The rest of Part 2: `CLAUDE.md`, the pure domain, hooks, skills, sub-agents, `/ship-pr`, CI/CD, worktrees and what's next | about 3.5 min |

Hand-off line at the end of Qingyu's half: _"That's how we checked the work. Ruoyu will show how Claude Code built it."_

## Part 1 — product walkthrough (footage: `nestmates-demo.mp4`)

| Footage | Who | Narration |
| --- | --- | --- |
| 0:00 landing → sign-up | Qingyu | "Shared apartments argue about two things: chores and money. Nestmates handles both, and every number comes with the reason behind it. Alex signs up and creates a household." |
| 0:05 household page, invite link | Qingyu | "Alex is the admin. The invite link is a 192-bit random secret; anyone signed in who opens it joins as a roommate. Roles are per household, and a roommate never sees the link." |
| 0:10 Sam joins (right) | Qingyu | "Sam opens the link, creates an account and joins. A household needs 2 to 8 members, and the banner telling Alex to invite someone goes away." |
| 0:12 admin adds Bathroom 3, Dishes 2, Trash 1 | Qingyu | "Only the admin defines chores, each with an effort weight from 1 to 5. Zero or negative weights are rejected on the server, not just in the form." |
| 0:17 chores page, "Why" column | Qingyu | "This week's rotation is computed once and stored. Heavier chores are placed first, and each goes to whoever has the fewest effort points so far, ties broken by join order. The 'Why' column says exactly that: Dishes went to Sam because Sam had 0 points and Alex had 3." |
| 0:20 Alex marks Bathroom done | Qingyu | "You can only mark your own chore done. Swaps need the other person to accept." |
| 0:22 Sam adds Groceries $90.01 (right) | Qingyu | "Money is stored in integer cents. $90.01 split evenly between two people can't be exact, so the leftover cent goes to one person in a fixed order: $45.01 and $45.00. The parts always add up to the total." |
| 0:26 balances + settle up | Qingyu | "Each balance lists the expenses behind it. Alex owes $45.01 because of Groceries. The settle-up plan uses the minimum possible number of transfers, which for at most 8 people we compute exactly." |
| 0:30 admin fairness report, "Why — Alex" | Qingyu | "The monthly fairness report is my US8 story, built test-first. Effort points, money paid and money owed per member, and every number expands into the chores and expenses behind it. Settle-up payments move balances but don't count as spending." |

## Part 2 — how we built it (live screen recording)

| Screen | Who | Narration |
| --- | --- | --- |
| `git log --oneline --grep="(red)"` | Qingyu | "Each acceptance criterion is a red commit, then a green one. My US8 run is a plan followed by six red → green cycles, one per acceptance criterion, and BUG1 (#20) is the same: the red test showed the server accepting 2026-02-30 before the fix." |
| PR #15 conversation | Qingyu | "As the human reviewer I caught what a single diff doesn't show. #13 had just merged, so #15 conflicted in three files, and the plan named a test that didn't exist. The agent checks; a person makes the call. That's how we checked the work; Ruoyu will show how Claude Code built it." |
| `CLAUDE.md` in the editor, scroll the `@imports` | Ruoyu | "Every Claude Code session starts from `CLAUDE.md`. It imports the PRD, the architecture, our OWASP table and the Definition of Done, so the rules are the same in every session. `git log --follow CLAUDE.md` shows how it grew." |
| `src/lib/domain/` and a `*.property.test.ts` | Ruoyu | "All rules live in a pure domain with no database, no framework and no clock. That made test-first cheap. fast-check states the invariants directly: splits add up, balances sum to zero, the settle-up plan zeroes everyone. Stryker scores 88 % on the domain." |
| `.claude/hooks/tdd-commit-guard.mjs` + a blocked commit | Ruoyu | "Hooks turn advice into checks. The commit guard re-runs the staged tests on every red or green commit and refuses a label that isn't true. It also blocked honest commits twice, so we fixed our own hook, with tests for it." |
| `.claude/skills/tdd-story/CHANGELOG.md` | Ruoyu | "`/tdd-story` went from v1 to v2 after we read its first run line by line: it had called a missing import 'red'. v2 requires a real assertion failure." |
| PR #13: security-reviewer comment → commits `32691d0`, `577c021` | Ruoyu | "Before a PR, two sub-agents review the diff in a fresh context. On the sign-in rate limit, the security reviewer found a race: 20 parallel guesses all reached the password check. We wrote the failing test first, then serialised attempts with a Postgres advisory lock. Exactly 5 checks." |
| PR #23 | Ruoyu | "The `/ship-pr` skill runs every CI gate locally, gets both sub-agent reviews, and opens the PR with the AI disclosure filled in. This one fixes a crash I found while merging Qingyu's report." |
| GitHub Actions run on `main` | Ruoyu | "CI runs lint, format, type checks, unit and integration tests on Postgres with coverage, Playwright, npm audit, gitleaks, CodeQL and the Claude review, then deploys to Vercel." |
| `git log --graph --oneline` | Ruoyu | "Parallel features were built in separate git worktrees and merged with `--no-ff`. Next we'd add a per-IP rate limit, a nonce or SRI-based CSP, and a receipt-to-expense assistant on the Agent SDK." |

Checklist before recording: fresh database, two browser profiles, larger font, notifications off, no `.env` file or
secret on screen, and the deploy URL in the video description.
