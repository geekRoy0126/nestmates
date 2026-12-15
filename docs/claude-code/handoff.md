# Handoff — finishing P3 from a local Claude Code session (2026-12-15)

A cloud session (Claude Code on the web) did everything it could reach: code, PRs, reviews, the Vercel deploy. What is
left needs the user's own machine (GitHub and Vercel logins, `gh secret set`) or the user personally. **Local session:
work through the steps in order, ask before each merge/push, and stop at anything marked 👤 — that is the user's.**

## Where things stand
| Item | State |
| --- | --- |
| Production | **https://nestmates.vercel.app**, Vercel project `nestmates` (team `neuneuneu`), Neon store `nestmates-db` connected to Production + Preview; migrations applied; full two-roommate journey checked on production |
| `main` CI | lint · tests · E2E · audit/gitleaks · CodeQL green; **Production deploy (Vercel)** job red: repo secrets missing; Claude review job red: `ANTHROPIC_API_KEY` missing |
| Open PRs (all mine, gates passed locally) | #23 BUG2 month parameter (sub-agent reviews pass) · #24 final docs · #25 Vercel deploy config (`vercel.json`, `.vercelignore`, `vercel-build`) |
| Open issues | #12 deploy (close when CI is green) · #22 (closes with #23) |

## Rules for this session
- **Never see a secret.** Don't read `.env*` files, don't print tokens, connection strings or keys, never paste them
  into chat. Pipe values straight into `gh secret set`, or let the user type them at its prompt.
- Follow `CLAUDE.md` (no AI trailers in commits, never force-push, never `--no-verify`).

## Steps
1. **Merge the open PRs** (ask the user first): `gh pr merge 23 --merge`, then `24`, then `25`. Merging #25 triggers
   CI on `main`. Pull `main` afterwards.
2. **Repo secrets** (`gh auth status` must show the user logged in; `npx vercel whoami` must work, or ask the user to
   run `npx vercel login`):
   ```bash
   gh secret set VERCEL_ORG_ID -b team_Q3hfZvlwAaV1ReU4W0iFQY5U -R geekRoy0126/nestmates
   gh secret set VERCEL_PROJECT_ID -b prj_zhcyWPeyMFSCu9vdogICtZaNMZC5 -R geekRoy0126/nestmates
   npx vercel link --yes --project nestmates
   npx vercel env pull .env.vercel --environment=production --yes
   grep '^DATABASE_URL_UNPOOLED=' .env.vercel | cut -d= -f2- | tr -d '"' | gh secret set PRODUCTION_DATABASE_URL -R geekRoy0126/nestmates
   rm .env.vercel
   ```
   👤 The user runs these two themselves and pastes the values at the prompt (a **new** Vercel token from
   vercel.com/account/tokens, scope `neuneuneu`; an Anthropic key from console.anthropic.com):
   ```bash
   gh secret set VERCEL_TOKEN -R geekRoy0126/nestmates
   gh secret set ANTHROPIC_API_KEY -R geekRoy0126/nestmates
   ```
   Check names only: `gh secret list -R geekRoy0126/nestmates` → 5 secrets.
3. **CI green:** re-run the latest CI run on `main` (`gh run list --branch main --limit 1`, then `gh run rerun <id>`),
   watch it (`gh run watch <id>`). If the production job fails, read its log (`gh run view <id> --log-failed`) and
   fix; don't skip a gate. When everything is green: `gh issue close 12 -c "Deployed: https://nestmates.vercel.app; CI green."`
   and ask the user to screenshot the green run (rubric item 3).
4. **Auto memory** (rubric): `/memory` → make sure auto memory is on; save 2–3 project facts the user confirms
   (e.g. "migrations run in `vercel-build` on Vercel", "secrets only via `gh secret set`, never in chat"). The user
   screenshots "Saved N memories", then in a new session "Recalled N memories", and the `/memory` folder; put the
   images in `docs/claude-code/` and update the Auto-memory row in `docs/claude-code/evidence.md` (PR).
5. **Clean up** (ask first): delete merged remote branches and the old `claude/gallant-goodall-87se9o`
   (`git push origin --delete <branch>`).
6. 👤 **Human-only deliverables** — help, but don't write them in the user's name:
   - Video 5–10 min: footage `nestmates-demo-production.mp4` (sent in the cloud session) + `docs/video/script.md`;
     to re-record: `npm run build && npm start`, then `BASE_URL=https://nestmates.vercel.app node scripts/record-demo.mjs demo-out`.
   - Blog: publish `docs/blog/post.md` on dev.to/Medium under both names; add the link to `README.md`.
   - Ruoyu's reflection: 500+ words in his own words, from `docs/reflections/ruoyu-DRAFT.md` → `ruoyu.md`.
   - Showcase Google Form: name Nestmates, repo URL, https://nestmates.vercel.app, thumbnail
     (`nestmates-thumbnail.png`, sent in the cloud session), video and blog links.
7. 👤 Security housekeeping: the Vercel token pasted into the cloud chat must be **revoked** at
   vercel.com/account/tokens; enable 2FA on the Vercel account.
