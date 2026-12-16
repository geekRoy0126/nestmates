# Nestmates

| Live app | Demo video | Blog post | Reflections |
| --- | --- | --- | --- |
| https://nestmates.vercel.app | [YouTube](https://youtu.be/IaZNdv3MYGM) | [Medium](https://medium.com/@cheng.qin/fair-chores-clear-bills-building-nestmates-with-claude-code-9ec6264b460a) | [Ruoyu](docs/reflections/ruoyu.md) · [Qingyu](docs/reflections/qingyu.md) |

**Fair chores and clear bills for shared apartments.** CS6983 Project 3 — Ruoyu Wang & Qingyu Cheng.

Roommates split two things all year: chores and bills. Chores live on a whiteboard, so one person quietly does most of
the work; bills are paid by whoever had a card out, and paying back turns into a chain of small transfers. Nestmates
rotates chores by **effort points**, splits bills **to the cent**, explains **why** every balance is what it is, and
settles everyone up in the **fewest possible transfers**.

## Features

| | Story | What a roommate sees |
| --- | --- | --- |
| 🏠 | US1 Households & invites | Create a household, share an invite link, roles **per household** (admin / roommate), 2–8 members |
| 🧹 | US2–US3 Weighted chore rotation | Admin defines chores with effort 1–5; each week every chore goes to the available member with the fewest points so far — with the reason shown |
| ✅ | US4 Done & swaps | Mark your own chore done; request a swap that the other member must accept; mark yourself away |
| 💸 | US5 Split expenses | Even (all or some), by shares (2:1:1) or exact amounts — integer cents, leftover cents assigned deterministically |
| 🧾 | US6 Explained balances | Every balance comes with the expense lines that produce it; balances always sum to $0.00 |
| 🔁 | US7 Settle up | The provably minimum number of transfers; "I paid" records a payment |
| 📊 | US8 Fairness report (admin) | Per member per month: effort points and share, money paid and owed |

Requirements and acceptance criteria: [docs/PRD.md](docs/PRD.md).

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|forms| A[Server actions<br/>Zod · requireUser]
  B -->|navigate| P[Server Components<br/>Suspense-streamed]
  A --> S[Services<br/>loadAs → requireRole]
  P --> S
  A --> AU[Auth.js v5<br/>credentials · JWT]
  S --> D[Pure domain core<br/>split · balances · settle<br/>chores · household · report]
  S --> DB[(PostgreSQL on Neon<br/>Prisma 7)]
```

All business rules live in `src/lib/domain/` as pure functions (no Next.js, no Prisma, no clock). Services load facts
from Postgres, ask the domain what is allowed and what the result is, and store it. More diagrams (request sequence,
ER model, CI/CD): [docs/architecture.md](docs/architecture.md).

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router, Cache Components), React 19, TypeScript strict, Tailwind CSS 4 |
| Data | PostgreSQL (Neon) via Prisma 7 + `@prisma/adapter-pg` |
| Auth | Auth.js v5 credentials provider, bcrypt, JWT sessions; authorization per household in the domain |
| Validation | Zod 4 at every boundary; money parsed to integer cents without floats |
| Tests | Vitest (unit + integration on Postgres), Testing Library, fast-check, Playwright, Stryker |
| CI/CD | GitHub Actions → Vercel preview per PR, production on `main`; CodeQL, gitleaks, npm audit, Claude PR review |

## Run it locally

Requires Node 22+ and PostgreSQL 16 (or a Neon branch).

```bash
cp .env.example .env     # DATABASE_URL + AUTH_SECRET
npm install              # generates the Prisma client, enables the gitleaks pre-commit hook
npm run db:migrate
npm run dev              # http://localhost:3000
```

Without a database, `/chores`, `/ledger` and `/report` still show the domain on demo data.

## Tests

| Command | What | Count (2026-12-16, `main`) |
| --- | --- | --- |
| `npm test` | Domain + component unit tests (jsdom), fast-check properties | 179 |
| `npm run test:int` | Services and server actions against a real Postgres (`DATABASE_URL_TEST`) | 31 |
| `npm run test:coverage` | Both, with thresholds (70 % global, domain 90/90/85) | 95.5 % lines · 87.5 % branches |
| `npm run test:e2e` | Playwright: two-roommate journey (US1–US8), access control, sign-in limit, CSP on every page, CSP violation recorder, impossible `?month=`, mobile | 9 |
| `npm run test:mutation` | Stryker on the domain | 88 % mutation score ([baseline](docs/testing/mutation-baseline.md), 2026-12-13) |

TDD is visible in history: every story is a `docs: plan …` commit followed by `test(red)` → `feat(green)` pairs, one per
acceptance criterion (`git log --oneline --grep="(red)"`).

## Pull requests worth reading

| PR | Writer → reviewer | What it shows |
| --- | --- | --- |
| [#1](https://github.com/geekRoy0126/nestmates/pull/1) US8 fairness report | Qingyu → Ruoyu | strict TDD from a fork; merged with its history, duplicate implementation dropped |
| [#13](https://github.com/geekRoy0126/nestmates/pull/13) SEC1 sign-in rate limit | Ruoyu (Claude Code) → sub-agents + Qingyu | the `security-reviewer` sub-agent found a race; proved with a red test, then fixed |
| [#15](https://github.com/geekRoy0126/nestmates/pull/15) SEC2 Content-Security-Policy | Ruoyu (Claude Code) → sub-agents + Qingyu | built in a parallel worktree; review turned "self-only" into an honest description |
| [#18](https://github.com/geekRoy0126/nestmates/pull/18), [#20](https://github.com/geekRoy0126/nestmates/pull/20) | Qingyu → Ruoyu | CSP violation recorder; BUG1 impossible dates, red → green |
| [#23](https://github.com/geekRoy0126/nestmates/pull/23) BUG2 month parameter | Ruoyu (Claude Code, `/ship-pr`) → sub-agents + Qingyu | the `/ship-pr` skill end to end: gates → two sub-agent reviews → PR |

## Demo

Video script and narration: [docs/video/script.md](docs/video/script.md). A silent side-by-side walkthrough (admin and
roommate) is recorded with Playwright by [scripts/record-demo.mjs](scripts/record-demo.mjs) against `npm start`.

## How we build it with Claude Code

| Piece | Where | Notes |
| --- | --- | --- |
| Project memory | [CLAUDE.md](CLAUDE.md) with `@imports` of PRD, architecture, security, Definition of Done | evolution: `git log --follow CLAUDE.md`, [docs/hw4/claude-md-iteration.md](docs/hw4/claude-md-iteration.md) |
| Skills | [`/tdd-story`](.claude/skills/tdd-story/SKILL.md) (v1 → v2 → v2.3, [changelog](.claude/skills/tdd-story/CHANGELOG.md)), [`/ship-pr`](.claude/skills/ship-pr/SKILL.md) | runs logged in [docs/hw5/logs](docs/hw5/logs); `/ship-pr` opened [#23](https://github.com/geekRoy0126/nestmates/pull/23) |
| Hooks | [.claude/settings.json](.claude/settings.json) → protect files, format on edit, **TDD commit guard**, **Stop quality gate** | [docs/claude-code/hooks.md](docs/claude-code/hooks.md) |
| MCP | [.mcp.json](.mcp.json) — Playwright MCP for browser checks | [docs/hw5/mcp-setup.md](docs/hw5/mcp-setup.md) |
| Sub-agents | [security-reviewer](.claude/agents/security-reviewer.md), [clear-reviewer](.claude/agents/clear-reviewer.md), [test-writer](.claude/agents/test-writer.md) | writer/reviewer pattern |
| Parallel work | `git worktree` per feature, merged `--no-ff` | `git log --graph` shows `feature/persistence-auth` ∥ `feature/ci-cd` |
| AI PR review | [claude-review.yml](.github/workflows/claude-review.yml) — C.L.E.A.R. comment on every PR | PR template asks for AI disclosure |

Security: OWASP Top 10 mapping and the security gates are in [docs/security.md](docs/security.md).
Process: sprints, standups and retros in [docs/sprints/](docs/sprints/).

## Deploy

[docs/deploy.md](docs/deploy.md) — Neon databases, Vercel project, GitHub secrets, branch protection.

## AI disclosure

Large parts of this codebase were written with Claude Code under the workflow above. Commits carry the name of the
partner who ran the session; every PR states the AI share, the tool, the skills and sub-agents used, and what the
human reviewer did, and the sub-agent reviews are posted on the PR as comments.
