# MCP demo — Playwright end-to-end check of /chores and /ledger

Rendered from `docs/hw5/logs/mcp-demo-e2e.jsonl` (the unedited stream-json log) by `scripts/stream-log-to-md.py`.
Numbered lines are tool calls; indented lines are the evidence lines from that call's output.

_Model: `claude-sonnet-5-5` · MCP servers: playwright (connected)_

1. `ToolSearch` `select:mcp__playwright__browser_navigate,mcp__playwright__browser_snapshot,mcp__playwright__browser_click,mcp__playwright__browser_take_screenshot,mcp__playwright__browser_resize,mcp__playwright__browser_console_message…`
2. `mcp__playwright__browser_navigate` `http://localhost:3000/chores`
3. `mcp__playwright__browser_snapshot` `{}`
4. `mcp__playwright__browser_take_screenshot` `{"filename": "01-chores.png"}`
5. `mcp__playwright__browser_click` `{}`
6. `mcp__playwright__browser_evaluate` `{"function": "() => { const r=document.querySelector('[aria-label=\"Week 1\"], section[aria-labelledby]'); const w=[...document.querySelectorAll('section,[role=region]')]; return w.map(e=>e.innerText.`
7. `mcp__playwright__browser_take_screenshot` `{"filename": "02-chores-alex-away.png"}`
8. `mcp__playwright__browser_click` `{}`
9. `mcp__playwright__browser_click` `{}`
10. `mcp__playwright__browser_evaluate` `{"function": "() => [...document.querySelectorAll('section,[role=region]')].map(e=>e.innerText.replace(/\\n+/g,' | ')).concat([...document.querySelectorAll('input[type=checkbox]')].slice(0,3).map(c=>c`
11. `mcp__playwright__browser_take_screenshot` `{"filename": "03-chores-all-away.png"}`

**Claude:** All of Week 1 now shows Unassigned, and the totals are 8/8/8. Next is the ledger.

12. `mcp__playwright__browser_navigate` `http://localhost:3000/ledger`
13. `mcp__playwright__browser_take_screenshot` `{"filename": "04-ledger.png"}`
14. `mcp__playwright__browser_evaluate` `{"function": "() => document.body.innerText"}`

**Claude:** The balances sum to 0: +1278.77 − 655.75 − 623.02 = 0.00. The settle-up plan is two transfers that match the balances. Now the phone width.

15. `mcp__playwright__browser_resize` `{"width": 390, "height": 844}`
16. `mcp__playwright__browser_navigate` `http://localhost:3000/chores`
17. `mcp__playwright__browser_evaluate` `{"function": "() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, over: [...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>inner`
18. `mcp__playwright__browser_take_screenshot` `{"filename": "05-chores-mobile.png"}`
19. `mcp__playwright__browser_navigate` `http://localhost:3000/ledger`
20. `mcp__playwright__browser_evaluate` `{"function": "() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, over: [...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>inner`
21. `mcp__playwright__browser_take_screenshot` `{"filename": "06-ledger-mobile.png"}`
22. `mcp__playwright__browser_console_messages` `{"level": "warning"}`
   - `Total messages: 12 (Errors: 0, Warnings: 0)`

**Claude:** I ran all four steps in the browser and found no console errors or warnings. The one thing to look at is that the effort totals didn't change when Alex went away. I changed no code. The screenshots 01–06 `.png` are in the repo root. **Passed** - **Step 1, `/chores`:** - Week 1 starts with every chore assigned: Alex has Clean bathroom, Sam has Wipe kitchen and Take out trash, and Kim has Vacuum. - After ticking "Alex away" in Week 1, Alex has no Week 1 chores (Sam: bathroom and trash; Kim: kitchen and vacuum). - After also ticking Sam and Kim away, all four Week 1 chores show "Unassigned" (US3…


---

## Final report from the session

I ran all four steps in the browser and found no console errors or warnings. The one thing to look at is that the effort totals didn't change when Alex went away. I changed no code. The screenshots 01–06 `.png` are in the repo root.

**Passed**
- **Step 1, `/chores`:**
  - Week 1 starts with every chore assigned: Alex has Clean bathroom, Sam has Wipe kitchen and Take out trash, and Kim has Vacuum.
  - After ticking "Alex away" in Week 1, Alex has no Week 1 chores (Sam: bathroom and trash; Kim: kitchen and vacuum).
  - After also ticking Sam and Kim away, all four Week 1 chores show "Unassigned" (US3 AC d). The effort totals dropped to 8/8/8.
- **Step 2, `/ledger`:**
  - The balances are Alex +$1,278.77, Sam −$655.75 and Kim −$623.02, which sum to $0.00.
  - The settle-up plan is "Kim pays Alex $623.02" and "Sam pays Alex $655.75". That is 2 transfers, and applying them zeroes every balance.
  - I recomputed each member's balance from its line items and they match. The rent shares (1350 + 675 + 675) add up to 2700.
- **Step 3, 390×844:** Both pages have no horizontal scroll. `scrollWidth` equals `clientWidth` at 390, and no element extends past the viewport.
- **Step 4, console:** 12 messages across both pages, 0 errors and 0 warnings.

**Problems and observations**
1. **Totals unchanged after Alex went away.** With only Alex away in Week 1, the "Effort points after 4 weeks" totals stayed Alex 11 / Sam 11 / Kim 10, even though Alex's Week 1 chore (3 pt) moved to others and Weeks 2–4 were reassigned. I recomputed it by hand and the totals do come out the same, because the work rebalanced over the later weeks. So I don't think it's a bug. Still, it means the "point totals changed" check can't be seen from the final totals when only Alex is away. The page doesn't show per-week or per-person points, so a user can't see the effect. Showing running totals per week would help.
2. **Week 2–4 chores change when you tick Week 1.** Ticking Alex away in Week 1 changed the Week 2, 3 and 4 assignments too. That follows from the rule of balancing cumulative points, but it could surprise someone who only meant to change Week 1. A short note on the page would help.
3. **Ledger rounding.** Electricity shares come out as $29.13 for Alex and $29.12 for Sam and Kim. That is the leftover-cent rule working as intended.

_23 turns · 44 s · $0.18_
