# Deploying Nestmates (Neon + Vercel + GitHub Actions)

The pipeline in `.github/workflows/ci.yml` deploys with the Vercel CLI: a **preview** for every PR from this repo and
**production** on every push to `main`, both only after lint, types, tests, E2E and security gates pass. Production
runs `prisma migrate deploy` against the production database first.

One-time setup (≈ 20 minutes). Nothing here goes into the repository — secrets live in Vercel and GitHub only.

## 1. Databases on Neon
1. Create a Neon project `nestmates` (region close to the Vercel region, e.g. `aws-us-west-2` for `sfo1`).
2. Use the default branch `main` for production. Create a branch `preview` for preview deployments.
3. For each branch copy the **pooled** connection string (`…-pooler…/neondb?sslmode=require`).

## 2. Vercel project
1. Import the GitHub repo in Vercel (framework: Next.js). Turn **off** automatic Git deployments for this project
   (Settings → Git → "Ignored Build Step": `exit 0`), because GitHub Actions deploys after the gates.
2. Environment variables (Settings → Environment Variables):

   | Name | Production | Preview |
   | --- | --- | --- |
   | `DATABASE_URL` | Neon `main` pooled URL | Neon `preview` pooled URL |
   | `AUTH_SECRET` | `npx auth secret` output | a different value |

   `AUTH_TRUST_HOST` is not needed on Vercel.
3. Create a token (Account → Tokens) and run `npx vercel link` locally once to get the org and project ids
   (`.vercel/project.json`, git-ignored).

Production: **https://nestmates.vercel.app** (project `nestmates`, Neon store `nestmates-db` via the Vercel
marketplace). `vercel.json` pins the Next.js framework preset: a project created with the CLI has none, and then
Vercel serves the build as static files (every route 404s). `.vercelignore` keeps local `.env*` files and build output
out of CLI uploads.

Vercel runs the `vercel-build` script rather than `build`. It applies pending migrations before `next build`, using
`DATABASE_URL_UNPOOLED` when the Neon integration provides it, because migrations should not go through the pooler.
So the first deploy creates the tables itself.

### 2b. Deploying from a Claude Code cloud session
The cloud environment `nestmates` allows `api.vercel.com` and `vercel.com`. To let a session deploy:
1. In the environment's settings (cloud environment menu → `nestmates` → Edit → **Network secrets**), add a secret
   for host `api.vercel.com` with header `Authorization: Bearer <Vercel token>`. The token never appears in chat or in
   the repo. The proxy adds it to the session's requests.
2. In Vercel, create the database once: project → **Storage → Create → Neon**, connected to Production and Preview.
   This writes `DATABASE_URL` and `DATABASE_URL_UNPOOLED` into the project.
3. Start a new session in the `nestmates` environment and ask it to deploy. It runs the Vercel CLI with a placeholder
   token (`--token dummy`; the proxy substitutes the real one):
   `vercel link --yes --project nestmates`, sets `AUTH_SECRET` from `openssl rand -base64 32` piped straight into
   `vercel env add` (the value is never printed), then runs `vercel deploy --prod`.

## 3. GitHub repository settings
Secrets (Settings → Secrets and variables → Actions):

| Secret | Used by |
| --- | --- |
| `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | preview + production deploy jobs |
| `PREVIEW_DATABASE_URL` | migrating the preview DB before a preview deploy |
| `PRODUCTION_DATABASE_URL` | `prisma migrate deploy` before production |
| `ANTHROPIC_API_KEY` | `claude-review.yml` (AI PR review). Or install the Claude GitHub app with `/install-github-app`. |

Environments: create `preview` and `production` (Settings → Environments); add required reviewers to `production`
if you want a manual gate.

Branch protection on `main`: require a PR, 1 approval, and the checks *Lint, format, typecheck*, *Unit + integration
tests (coverage)*, *E2E (Playwright)*, *Security (npm audit, gitleaks)*, *CodeQL*.

## 4. Local development
```bash
cp .env.example .env            # fill DATABASE_URL (local Postgres or a Neon dev branch) and AUTH_SECRET
npm install                     # also generates the Prisma client and enables the pre-commit hook
npm run db:migrate              # applies migrations to DATABASE_URL
npm run dev
```
Integration tests need a second, throwaway database:
```bash
createdb nestmates_test
DATABASE_URL=postgresql://…/nestmates_test npx prisma migrate deploy
DATABASE_URL_TEST=postgresql://…/nestmates_test npm run test:int
```
The pre-commit hook needs [gitleaks](https://github.com/gitleaks/gitleaks#installing) on your PATH.
