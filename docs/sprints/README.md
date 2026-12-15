# Sprints

| Sprint | Dates | Goal | Planning | Retro |
| --- | --- | --- | --- | --- |
| 1 | 2026-11-16 → 2026-12-05 | Domain core test-first (US2–US7, US8 by Qingyu), first skill + MCP | [sprint-1.md](sprint-1.md) | [sprint-1.md#retrospective](sprint-1.md#retrospective) |
| 2 | 2026-12-06 → 2026-12-15 | A real, deployed app: Postgres, auth, households (US1), CI/CD, security gates, Claude Code hooks/agents | [sprint-2.md](sprint-2.md) | [sprint-2.md#retrospective](sprint-2.md#retrospective) |

## Cadence
- **Planning** at the start of a sprint: pick issues (GitHub issue form "User story" with testable + security ACs),
  owner per issue, branch per issue.
- **Async standups**: each partner posts at least 3 per sprint in [standups/](standups/) (one file per partner per
  sprint), using the template below. Write them on the day — don't backfill.
- **Review**: every PR gets the Claude C.L.E.A.R. review (CI) and a human review from the other partner.
- **Retro** at the end: what worked, what didn't, what we change (with an owner).

## Standup template
```markdown
### YYYY-MM-DD — <name>
- **Done since last:** <issues/PRs/commits>
- **Next:** <issue>
- **Blocked by:** <nothing / what, who can unblock>
- **Claude Code note:** <a skill/hook/agent that helped or got in the way>
```
