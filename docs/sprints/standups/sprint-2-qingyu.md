# Standups — sprint 2 — Qingyu

<!-- The 12-14 and 12-15 entries were drafted by Claude from that day's GitHub activity and checked by me. -->

### 2026-12-15 — Qingyu
- **Done since last:** opened #18 (CSP E2E records `securitypolicyviolation` events, follow-up to my #15 review), #20
  (BUG1: the server accepted impossible dates like 2026-02-30, which broke that month's fairness report; issue #19,
  plan → red → green) and #21 (rubric evidence map). Ruoyu reviewed #17, #18, #20 and #21 with C.L.E.A.R. and all four
  are merged. The production deploy is live at https://nestmates.vercel.app.
- **Next:** record my parts of the demo video (US1, US5–US7, US8), publish the blog with Ruoyu, the auto-memory
  evidence, then the showcase form and the Canvas submission.
- **Blocked by:** nothing. The deploy and review secrets are set now.
- **Claude Code note:** BUG1 was found by reviewing `main` with Claude, and the red commit failed on an assertion
  (`2026-02-30: expected true to be false`), not on a missing import, which is the rule from `/tdd-story` v2.

### 2026-12-14 — Qingyu
- **Done since last:** PR #1 (US8 monthly fairness report, my HW4 TDD run) merged into `main` with its history; my
  `monthlyReport` replaced the second US8 implementation. Reviewed PR #15 (SEC2 CSP) as partner, C.L.E.A.R.:
  approve once the merge conflict with #13 is fixed, accepted assumed AC SEC2.3, flagged a plan/test mismatch.
  Closed PR #14 (all of its commits were already on `main`). Checked our repo against the P3 rubric.
- **Next:** my reflection; record my parts of the demo video (US1, US5–US7, US8); write the ✍️ sections of the blog;
  sprint-2 retrospective with Ruoyu.
- **Blocked by:** production deploy, because the repo has no `VERCEL_TOKEN` / `PRODUCTION_DATABASE_URL` secrets
  (Ruoyu's Vercel/Neon accounts). The AI review job is also red without `ANTHROPIC_API_KEY`.
- **Claude Code note:** I used Claude to try the merge of #15 locally before reviewing. It showed the exact conflict
  hunks in `security.md`, so my review could say how to resolve them instead of just "has conflicts".

### 2026-12-13 — Qingyu (written on 2026-12-14, after the fact)
- **Done since last:** discussed with Ruoyu how to split the remaining sprint-2 work and the timeline up to the
  deadline.
