# MCP integration — Playwright browser server

## What and why

Nestmates' promise is *explainable fairness*: a roommate has to **see** who got which chore and why a balance is
what it is. Unit and Testing Library tests run in jsdom and can't show whether the real page works in a browser:
a client component hydrating, a checkbox re-computing the schedule, a layout at phone width, console errors from
React or Next. Before this, Claude Code could only run `npm test` and `npm run build` and *guess* about the page.

The [Playwright MCP server](https://github.com/microsoft/playwright-mcp) gives Claude Code tools to drive a real
Chrome: `browser_navigate`, `browser_snapshot` (accessibility tree), `browser_click`, `browser_resize`,
`browser_evaluate`, `browser_console_messages`, `browser_take_screenshot`, and more. It reads the page through
the accessibility tree, the same roles and labels our Testing Library tests query (`getByLabelText("Alex away")`),
so the agent clicks "Alex away" the way a screen reader user would.

Other servers considered: a **Postgres MCP** fits once Prisma/Neon is wired, but the app still runs on seed data, so
it would have nothing to query. The **GitHub MCP** overlaps with the `gh` CLI Claude Code already uses. Playwright
covers the gap we have today: nothing checks the UI in a real browser.

## Setup (reproduce in ~2 minutes)

Prerequisites: Node ≥ 22, Google Chrome installed, Claude Code ≥ 2.1.

```bash
cd nestmates
claude mcp add playwright -s project -- \
  npx -y @playwright/mcp@0.0.86 --browser chrome --headless --isolated --output-dir .playwright-mcp
```

This writes the committed [`.mcp.json`](../../.mcp.json):

```json
{
  "mcpServers": {
    "playwright": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@playwright/mcp@0.0.86", "--browser", "chrome", "--headless", "--isolated",
               "--output-dir", ".playwright-mcp"],
      "env": {}
    }
  }
}
```

| Choice | Reason |
| --- | --- |
| `-s project` (`.mcp.json` in git) | My partner gets the same server on `git pull`; no per-machine setup. |
| pinned `@0.0.86` | `@latest` could change tool names between the two of us or between graders' runs. |
| `--browser chrome` | Uses the installed Chrome, so no 150 MB `npx playwright install` download. |
| `--headless --isolated` | No window pops up, and the profile is in memory: the agent never sees my real cookies or logins. |
| `--output-dir .playwright-mcp` (git-ignored) | Screenshots and console dumps don't litter the repo root; chosen ones are copied into `docs/`. |

Then:

1. `claude mcp get playwright` shows the server. For a project-scoped server it says **Pending approval**: Claude
   Code doesn't start servers from a repo's `.mcp.json` until you accept them. Start `claude` in the repo once and
   approve `playwright` in the prompt (or `/mcp` → playwright → enable). Check with `/mcp` → `playwright · connected`.
2. Start the app: `npm run dev` (http://localhost:3000).
3. Ask for a browser task, e.g. *"Use the Playwright tools to open /chores, tick Alex away in Week 1 and check none of
   Week 1's chores is still Alex's."*

Non-interactive (how the logs in [logs/](logs/) were recorded; `--mcp-config` loads the file without the approval
prompt and `--strict-mcp-config` hides my personal claude.ai connectors from the run):

```bash
claude -p "<task>" --mcp-config .mcp.json --strict-mcp-config \
  --allowedTools "mcp__playwright Read Grep Glob" --output-format stream-json --verbose > run.jsonl
```

Allowing `mcp__playwright` (the whole server) is acceptable here because the browser is headless, isolated and only
pointed at localhost. Don't allow it on a machine where `--isolated` is removed.

## Demonstrated workflows

### 1. End-to-end acceptance check of US3, US6, US7 (no code changed)

Prompt and full log: [logs/mcp-demo-e2e.md](logs/mcp-demo-e2e.md) (raw: `logs/mcp-demo-e2e.jsonl`). 22 tool
calls, 44 s, $0.18 (Sonnet).

| Step | MCP tools used | Result | Screenshot |
| --- | --- | --- | --- |
| /chores loads, every Week 1 chore assigned | `browser_navigate`, `browser_snapshot` | ✅ | [01](mcp-demo/01-chores.png) |
| Tick *Alex away* in Week 1 → Alex has no Week 1 chore | `browser_click`, `browser_evaluate` | ✅ Sam: bathroom + trash, Kim: kitchen + vacuum | [02](mcp-demo/02-chores-alex-away.png) |
| Tick all three away → chores flagged *Unassigned* (US3 AC d) | `browser_click` ×2 | ✅ all four "Unassigned", totals 8/8/8 | [03](mcp-demo/03-chores-all-away.png) |
| /ledger balances sum to 0; settle-up plan zeroes them (US6, US7) | `browser_navigate`, `browser_evaluate` | ✅ +1278.77 − 655.75 − 623.02 = 0; 2 transfers | [04](mcp-demo/04-ledger.png) |
| Phone width 390×844, no horizontal scroll | `browser_resize`, `browser_evaluate` (`scrollWidth === clientWidth`) | ✅ both pages | [05](mcp-demo/05-chores-mobile.png), [06](mcp-demo/06-ledger-mobile.png) |
| Console errors / warnings | `browser_console_messages` | ✅ 0 errors, 0 warnings | — |

It also found two **UX problems** that no unit test could catch, because both are about what a person sees:

1. After ticking *Alex away* in Week 1 the "Effort points after 4 weeks" line still read 11 / 11 / 10. That is
   correct (the rotation re-balances over Weeks 2–4), but a user who just took a 3-point chore off Alex sees
   nothing change and will think the toggle is broken. → show per-week running totals.
2. Ticking Week 1 silently reshuffles Weeks 2–4. Correct by US3's "cumulative points" rule, surprising in the UI.
   → a one-line note under the toggles.

Both are candidates for the next sprint; no code was changed in this run.

### 2. Browser check inside the `/tdd-story` skill (v2)

Skill v2 (step 5) uses the same server after the UI slice of a story is built: open the page, do the story's main
action, screenshot, read the console. See the US4 run in [README.md](README.md#run-2--v2-on-us4).
