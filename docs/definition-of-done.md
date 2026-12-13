# Definition of Done

Imported by `CLAUDE.md`. A story or PR is done only when every box is true. The `/ship-pr` skill and the
`clear-reviewer` sub-agent check this list.

## Product
- [ ] Every acceptance criterion of the issue / PRD story has a named test (`AC USn.k`) that passes.
- [ ] Assumed ACs are tagged `(assumed)` and listed in the PR so the partner can accept or reject them.
- [ ] Results a user might dispute show their reason/line items in the UI.

## Engineering
- [ ] Plan committed in `docs/plans/` before code; red → green → refactor commits visible.
- [ ] `npm run lint`, `npm run format:check`, `npm run typecheck` pass.
- [ ] `npm run test:coverage` passes (global ≥ 70 %, domain ≥ 90 % lines / 85 % branches).
- [ ] Integration test for any new service function; E2E updated if a user flow changed.
- [ ] `npm run build` passes; session reads stay inside `<Suspense>`.
- [ ] Migrations are new files (never edit an applied one) and run with `prisma migrate deploy`.

## Security acceptance criteria (every story)
- [ ] **Authorization:** the server action calls `requireUser()` and the service uses `loadAs(..., role)`; a test shows a
      non-member gets `NOT_MEMBER`/404 and (if admin-only) a roommate gets `NOT_ADMIN`.
- [ ] **Input validation:** every field from `FormData`/params is validated (Zod, `parseCents`, domain rules) on the server.
- [ ] **No secrets** in code, tests, fixtures, logs or docs; gitleaks passes.
- [ ] **No new dependency** without a reason in the commit body and a clean `npm audit --audit-level=high`.
- [ ] `security-reviewer` verdict is Pass (or findings are fixed / explained in the PR).

## Process
- [ ] PR uses the template: AI disclosure (% AI, tool, human review) filled in honestly.
- [ ] C.L.E.A.R. review posted (AI reviewer and/or partner) and a human partner approved.
- [ ] CI is green; preview deploy checked for UI changes.
