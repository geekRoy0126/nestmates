# Showcase form — answers (draft, 2026-12-16)

Copy each answer into the Google Form. The blog is published on Medium; fill in the video `TODO` once it is up, and
put the same link in the README links table and `docs/claude-code/evidence.md`.

| Field | Answer |
| --- | --- |
| Project name | Nestmates |
| Team members | Ruoyu Wang, Qingyu Cheng |
| Tagline (one line) | Fair chores and clear bills for shared apartments — and every number tells you why. |
| GitHub repository | https://github.com/geekRoy0126/nestmates |
| Live app (Vercel) | https://nestmates.vercel.app |
| Demo video | TODO: video link |
| Blog post | https://medium.com/@cheng.qin/fair-chores-clear-bills-building-nestmates-with-claude-code-9ec6264b460a |
| Thumbnail | `nestmates-thumbnail.png` (landing page, 2560×1440; regenerate with the Playwright snippet below) |

## Short description (≈ 80 words)
Roommates argue about two things: chores and money. Nestmates rotates weekly chores by cumulative effort points and
splits bills to the cent (even, by shares or exact), and every balance, chore assignment and monthly fairness number
comes with the line items behind it. Settle-up uses the provably minimum number of transfers. Built with Next.js 16,
Prisma on Neon Postgres and Auth.js, deployed on Vercel, with all rules in a pure, test-first domain core
(179 unit + 31 integration + 9 E2E tests, 95 % coverage, 88 % mutation score).

## How we used Claude Code (≈ 80 words)
`CLAUDE.md` with `@imports` (PRD, architecture, OWASP controls, Definition of Done) and auto-memory; two skills,
`/tdd-story` (v1 → v2 after a log review) and `/ship-pr`; hooks that block untrue TDD commit labels and protect
migrations and secrets; `security-reviewer` and `clear-reviewer` sub-agents that review every PR in a fresh context
(one found a real race condition, fixed test-first); Playwright MCP; parallel git worktrees; Claude C.L.E.A.R. review
in CI.

## Tech stack
Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Prisma 7 · Neon PostgreSQL · Auth.js 5 · Zod 4 · Vitest ·
Testing Library · fast-check · Playwright · Stryker · GitHub Actions · CodeQL · gitleaks · Vercel · Claude Code

## Video description (for YouTube)
> Nestmates — fair chores and clear bills for shared apartments (CS6983 Project 3, Ruoyu Wang & Qingyu Cheng).
> Live app: https://nestmates.vercel.app · Code: https://github.com/geekRoy0126/nestmates · Blog: https://medium.com/@cheng.qin/fair-chores-clear-bills-building-nestmates-with-claude-code-9ec6264b460a
> 0:00 The problem · 0:30 Households and invites · 1:00 Fair chore rotation · 1:30 Bills, balances and settle-up ·
> 2:00 Monthly fairness report · 2:30 How we built it with Claude Code (CLAUDE.md, skills, hooks, sub-agents, CI)

## Blog
Published on Medium (by Qingyu): https://medium.com/@cheng.qin/fair-chores-clear-bills-building-nestmates-with-claude-code-9ec6264b460a
To cross-post on dev.to, set `canonical_url` in its front matter to that Medium link.

## Regenerate the thumbnail
```bash
node -e 'const {chromium}=require("playwright");(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:2});await p.goto("https://nestmates.vercel.app/");await p.screenshot({path:"nestmates-thumbnail.png"});await b.close()})()'
```
