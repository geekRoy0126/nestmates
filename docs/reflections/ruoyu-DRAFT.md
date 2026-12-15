# Individual reflection — Ruoyu Wang (DRAFT)

> Draft prepared by Claude from the repo history to give you a starting structure. A reflection is graded as *your*
> thinking: rewrite every paragraph in your own words, replace the ✍️ prompts with your own experience, and delete
> anything you don't agree with. Do not submit this text as-is.

## What I built and what I owned
- Sprint 1: the pure domain core test-first (US2–US7), `/tdd-story` v1→v2, Playwright MCP.
- Sprint 2: persistence + auth, CI/CD and security gates, Claude Code hooks/agents, SEC1 (#13) and SEC2 (#15),
  BUG2 (#23, the first `/ship-pr` run); reviewed and merged Qingyu's US8 (#1), BUG1 (#20) and docs PRs.
- ✍️ Which of these did you understand deeply, and which did you mostly accept from Claude after review?

## What worked
- Keeping every rule in a pure domain made TDD, property tests and mutation testing cheap (88 % mutation score).
- Hooks turned "please do TDD" into a check: the commit guard re-runs staged tests and refuses a fake red.
- The `security-reviewer` sub-agent found a real race in SEC1 (20 parallel guesses all reached bcrypt); a failing
  test proved it before the fix.
- ✍️ A moment where the workflow saved you time or caught your mistake.

## What didn't
- The commit guard itself had false positives twice (it matched text in commit bodies) and needed tests of its own.
- US8 was implemented twice because Qingyu's fork PR wasn't visible in our planning — an ownership/issue problem,
  not a code problem. Merging #1 later also surfaced BUG2: the admin page trusted the shape of `?month=`.
- Most sprint-2 commits were AI-written; the contribution balance between partners is uneven.
- ✍️ What you would tell yourself at the start of the project.

## How I used AI, honestly
- ✍️ Rough share of code written by Claude vs. you; what you reviewed line by line; what you rejected or changed.
- ✍️ One thing Claude got wrong that you caught (or that a test caught).

## What I'd do next
Per-IP rate limit, nonce/SRI CSP, email verification, the Agent SDK receipt → draft-expense assistant.
