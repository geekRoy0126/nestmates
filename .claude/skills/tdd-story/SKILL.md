---
name: tdd-story
description: Implement one Nestmates PRD user story (e.g. US2, US4, US8) with strict test-driven development. Use when the user asks to build, implement or add a user story or acceptance criterion from docs/PRD.md.
argument-hint: <story id, e.g. US2>
---

# /tdd-story — implement a PRD user story test-first (v1)

Story to implement: **$ARGUMENTS**

## Steps

1. **Read the story.** Open `docs/PRD.md` and find the story `$ARGUMENTS`. List its acceptance criteria and give each
   one an id (`US2.1`, `US2.2`, …) in the order they appear.
2. **Explore.** Look at `src/lib/domain/` for code you can reuse (types, `DomainError`, existing functions).
3. **Plan.** Write a short plan to `docs/plans/<story-id-lowercase>-<slug>.md`: the functions you will add, their
   signatures, and which test covers which AC. Commit it as `docs: plan <story>`.
4. **Red-green-refactor, one AC at a time.** For each AC:
   - Write a failing test named `it("AC US2.1: …")` in `src/lib/domain/<concept>.test.ts`.
   - Run only that file with `npx vitest run <file>` and confirm it fails.
   - Commit: `test(red): <what the test asserts>`.
   - Write the minimum code to make it pass; run the file again; commit `feat(green): …`.
   - Refactor if useful, suite green, commit `refactor: …`.
5. **Finish.** Run `npm test`, `npm run typecheck` and `npm run lint`. All must pass.
6. **Report** which ACs are done and the commits you made.

## Rules

- Follow CLAUDE.md (pure domain functions, integer cents, deterministic, `DomainError` with a `code`).
- Never weaken or delete a test to make it pass.
- Do not push.
