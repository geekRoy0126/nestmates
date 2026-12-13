---
name: ship-pr
description: Take a finished Nestmates feature branch to a pull request — run every CI gate locally, get an independent security review and a C.L.E.A.R. review from sub-agents, fix blockers, then open the PR with the AI-disclosure block filled in. Use when the user says a branch/issue is ready, asks to open or create a PR, or to "ship" a story.
argument-hint: <issue number> [base branch, default main]
allowed-tools: Read, Glob, Grep, Edit, Write, Task, Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git branch:*), Bash(git push:*), Bash(npm run lint), Bash(npm run format:check), Bash(npm run typecheck), Bash(npm test), Bash(npm run test:int), Bash(npm run test:coverage), Bash(npm run build), Bash(npm audit:*), Bash(gh api:*)
---

# /ship-pr — from green branch to reviewed PR (v1)

Issue: **#$ARGUMENTS** (first word). Base: second word or `main`.

The writer (you, in this session) prepares the PR; **reviewers run as sub-agents in fresh context** so they are not
biased by having written the code. A human partner still approves and merges — never merge yourself.

## 0. Pre-flight
- `git status --short`: no unstaged changes to tracked files. Current branch is not `main`.
- Read the issue: `gh api repos/{owner}/{repo}/issues/<n>` → title, acceptance criteria. If the branch name does not
  contain the issue number, say so (branch-per-issue workflow) but continue.

## 1. Run the gates CI will run (read each result before the next)
1. `npm run format:check` · 2. `npm run lint` · 3. `npm run typecheck` · 4. `npm run test:coverage`
   (needs `DATABASE_URL_TEST`; if it is not set, run `npm test` and record "integration not run locally") ·
5. `npm run build` · 6. `npm audit --audit-level=high`.
Any failure: fix it (TDD rules from CLAUDE.md still apply: a bug fix starts with a failing test) and rerun that gate.
Record the coverage summary line for the PR body.

## 2. Independent reviews (sub-agents, in parallel)
Start both with the Task tool, each given the issue's ACs and `git diff <base>...HEAD`:
- **security-reviewer** → OWASP table + verdict.
- **clear-reviewer** → C.L.E.A.R. review + verdict.
If either says **Block** / **Request changes**: fix each required item in its own commit, rerun step 1's affected
gates, and ask that reviewer to re-check only the fixed items. Do not argue a finding away silently: if you disagree,
keep it in the PR body under "Review notes" with your reason.

## 3. Open the PR
- Push: `git push -u origin <branch>` (ask the user first if they have not said to push).
- Body = `.github/pull_request_template.md` filled in. **AI disclosure is mandatory**: estimate the % of the diff
  written by AI from the session (be honest; round to 10 %), tool = Claude Code + model, and what the human did.
- Create with `gh api repos/{owner}/{repo}/pulls -f title=... -f head=<branch> -f base=<base> -f body=@<file>`.
- Post the clear-reviewer and security-reviewer outputs as **one PR comment each**, headed
  "🤖 C.L.E.A.R. review (clear-reviewer sub-agent)" / "🤖 Security review (security-reviewer sub-agent)".

## 4. Report
PR URL, gates with pass/fail, reviewer verdicts, what was fixed after review, and what the human reviewer should look
at first. Never report a gate as passed that you did not run.
