# Architecture

Imported by `CLAUDE.md`. Diagrams render on GitHub (Mermaid).

## Layers

```mermaid
flowchart TB
  subgraph Browser
    UI["Pages & client components<br/>src/app, src/components"]
  end
  subgraph Vercel["Next.js 16 on Vercel"]
    direction TB
    Pages["Server Components<br/>(session reads behind &lt;Suspense&gt;)"]
    Actions["Server actions<br/>src/server/actions.ts<br/>Zod · requireUser · DomainError → message"]
    Auth["Auth.js v5<br/>src/auth.ts<br/>credentials + JWT"]
    Services["Services (data layer)<br/>src/server/services/*<br/>loadAs → requireRole"]
    Domain["Pure domain core<br/>src/lib/domain/*<br/>split · balances · settle · chores · household · report"]
  end
  DB[("PostgreSQL (Neon)<br/>Prisma 7 + adapter-pg")]

  UI -- "form submit" --> Actions
  UI -- "navigate" --> Pages
  Pages --> Services
  Actions --> Auth
  Actions --> Services
  Pages --> Auth
  Services --> Domain
  Services --> DB
```

The domain never imports from the layers above it. Services load facts from the DB, ask the domain what is allowed
and what the result is, and store the outcome. That is why the domain has ~100 % line coverage and a mutation score,
and why services only need a handful of integration tests.

## Request flow: logging an expense

```mermaid
sequenceDiagram
  actor Sam
  participant Form as ExpenseForm (client)
  participant Action as addExpenseAction
  participant Svc as money.addExpenseAs
  participant Dom as domain: requireRole · splitExpense
  participant DB as PostgreSQL
  Sam->>Form: "Groceries", 90.01, split evenly
  Form->>Action: FormData
  Action->>Action: requireUser() · parseCents("90.01") = 9001
  Action->>Svc: addExpenseAs(db, sam, household, input)
  Svc->>DB: load household + members (join order)
  Svc->>Dom: requireRole(sam, "roommate")
  Svc->>Dom: splitExpense(9001, even among [alex, sam]) → {alex: 4501, sam: 4500}
  Svc->>DB: INSERT Expense (cents, split JSON)
  Action-->>Form: { ok: "Expense added." } + refresh()
  Form-->>Sam: balances: Alex owes $45.01 (Groceries: share $45.01)
```

## Data model

```mermaid
erDiagram
  User ||--o{ Membership : has
  Household ||--o{ Membership : has
  Household ||--o{ Chore : defines
  Household ||--o{ ChoreAssignment : schedules
  Chore ||--o{ ChoreAssignment : "assigned as"
  Household ||--o{ AwayWeek : records
  Household ||--o{ SwapRequest : tracks
  Household ||--o{ Expense : logs
  Membership {
    string role "admin or roommate"
    int joinOrder "tie-break order"
  }
  ChoreAssignment {
    string weekStart "Monday, YYYY-MM-DD"
    string userId "null means unassigned"
    int weight
    string reason
    boolean done
  }
  Expense {
    int totalCents
    json split
    boolean isPayment
    string date
  }
```

## CI/CD

```mermaid
flowchart LR
  PR[Pull request] --> Q[Lint · Prettier · tsc]
  PR --> T[Vitest unit + integration<br/>coverage ≥ 70%]
  PR --> S[npm audit · gitleaks]
  PR --> C[CodeQL SAST]
  PR --> R[Claude C.L.E.A.R. review]
  Q --> E[Playwright E2E]
  Q & T & E & S --> P[Vercel preview deploy]
  Main[Push to main] --> Q2[same gates] --> M[prisma migrate deploy] --> Prod[Vercel production]
```
