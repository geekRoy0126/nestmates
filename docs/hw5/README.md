# HW5 — Custom Skill + MCP Integration (Nestmates, CS6983 P3)

| Deliverable | Where |
| --- | --- |
| Custom skill (live, v2.2) | [`.claude/skills/tdd-story/SKILL.md`](../../.claude/skills/tdd-story/SKILL.md) |
| Skill v1 (verbatim) | [`.claude/skills/tdd-story/versions/SKILL.v1.md`](../../.claude/skills/tdd-story/versions/SKILL.v1.md) |
| v1 → v2 → v2.2: what changed and why, with evidence | [`.claude/skills/tdd-story/CHANGELOG.md`](../../.claude/skills/tdd-story/CHANGELOG.md) |
| MCP server configuration | [`.mcp.json`](../../.mcp.json) |
| MCP setup (how to reproduce) and demonstrations | [mcp-setup.md](mcp-setup.md) |
| Session logs (readable) | [logs/](logs/) `*.md`, rendered from the raw `*.jsonl` by [`scripts/stream-log-to-md.py`](../../scripts/stream-log-to-md.py) |
| Screenshots taken by the MCP server | [mcp-demo/](mcp-demo/) |
| Retrospective | [retrospective.md](retrospective.md) |

## The skill: `/tdd-story <USn> [domain-only]`

Implements one user story from `docs/PRD.md` the way CLAUDE.md requires, end to end: pre-flight → split the story
into acceptance criteria (PRD vs. *assumed*) → plan committed to `docs/plans/` → one red-green-refactor cycle per AC
with a real failing assertion before each `test(red)` commit → full gate (tests, types, lint, coverage) → optional UI
slice, test-first, build stays static → browser check through the Playwright MCP server → report with an
AC → test → commit table.

Why this workflow: in HW4 I did exactly this loop by hand for US5–US7 and it took one long prompt per story plus
corrections ("that red is a missing import", "don't `git add -A`"). P3 still has US1, US2, US4 and US8 to build, so
the loop is the most-repeated thing in our project.

## Real tasks the skill ran on

All runs are real `claude -p` sessions in this repo (Claude Code 2.1.337, `--model sonnet`), recorded with
`--output-format stream-json`. Nothing in the logs is edited; the `.md` files only filter them.

| Run | Skill | Task | Outcome | Log |
| --- | --- | --- | --- | --- |
| 1 | v1 | **US2** Define weighted recurring chores | 10 commits (`947079c..120ab57`), 91 tests, all gates green — but 7 process problems | [run1-v1-US2.md](logs/run1-v1-US2.md) |
| 2 | v2 | **US4** Mark done / request swap | 23 commits (`8723d91..c4cbb39`), 104 tests, coverage 100 % lines, routes static, "Mark done" UI; browser check skipped (curl denied) | [run2-v2-US4.md](logs/run2-v2-US4.md) |
| 3 | v2.1 | **US4** step 5 only: browser check | Pass: "Mark Clean bathroom done" → row shows Done, 0 console errors; found the screenshot-path bug → v2.2 | [run3-v2.1-US4-browser.md](logs/run3-v2.1-US4-browser.md) |
| MCP | — | E2E acceptance check of /chores and /ledger (US3, US6, US7) | All checks pass, 0 console errors, 2 UX problems found | [mcp-demo-e2e.md](logs/mcp-demo-e2e.md) |

### Run 1 → Run 2, side by side

| | v1 on US2 | v2 on US4 |
| --- | --- | --- |
| First red failure | `Tests  no tests` (module missing) | `Error: not implemented` (stub reached) |
| Red commit made before seeing the result | 2 of 4 cycles | 0 |
| `git add -A` | every commit | never |
| Requirements not in the PRD | 2, presented as PRD ACs | 4, each tagged `(assumed)` for the team to confirm |
| Blocked tool calls | 2 (heredoc, `python -`) | 1 (`curl` probe → fixed in v2.1) |
| Coverage / build checked | no / no | yes / yes |
| UI | none | "Mark done" button, test-first |
| Size and cost | 37 turns, 199 s, $0.30 | 95 turns, 498 s, $0.64 |

v2 costs about twice as much per story because it does more (UI slice, coverage, build, 9 ACs vs 4); per AC it is
about the same.

### Run 2 — v2 on US4

Highlights from [the log](logs/run2-v2-US4.md):

- Pre-flight: "Pre-flight passes (only untracked `docs/hw5/`, which isn't mine)."
- Cycle 2: `AssertionError: expected undefined to be 'NOT_ASSIGNEE'` → "Red on the assertion (no throw). Commit, then
  green."
- Property tests for "a swap never drops or duplicates a chore" already passed, so they were committed as
  `test: swap and mark-done invariants already hold` instead of a fake red.
- `npm run build`: `○ /chores`, `○ /ledger` — still static.
- Report lists what's not done (swap UI, no real identity until Auth.js) and the 4 assumed ACs for my partner and me
  to accept or drop.

## How to reproduce

```bash
git clone https://github.com/geekRoy0126/nestmates && cd nestmates && npm ci
npm run dev                              # in another terminal, for the browser check
claude                                   # approve the 'playwright' server from .mcp.json when asked
> /tdd-story US8                         # or US1; add `domain-only` to skip the UI slice
```
