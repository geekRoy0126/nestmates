import { expect, test, type Page } from "@playwright/test";

// Next.js keeps the previous route mounted but hidden (Activity), so scope queries to the visible form/region.
const visible = { visible: true } as const;

async function signUp(page: Page, name: string, email: string) {
  const form = page.getByRole("form", { name: "Create account" });
  await form.getByLabel("Name").fill(name);
  await form.getByLabel("Email").fill(email);
  await form.getByLabel("Password").fill("correct horse battery staple");
  await form.getByRole("button", { name: "Create account" }).click();
}

/**
 * Records every CSP violation the browser reports, on every document the page loads (SEC2.2). It listens for the
 * standard `securitypolicyviolation` event instead of matching console text, so it doesn't depend on how a browser
 * words its console errors, and it catches violations that are reported without a console message.
 */
async function recordCspViolations(page: Page): Promise<string[]> {
  const violations: string[] = [];
  await page.exposeFunction("__recordCspViolation", (violation: string) => {
    violations.push(violation);
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const record = (window as unknown as { __recordCspViolation: (violation: string) => void }).__recordCspViolation;
      record(`${event.effectiveDirective} blocked ${event.blockedURI || "inline code"} on ${location.pathname}`);
    });
  });
  return violations;
}

test("two roommates share chores and bills, then settle up (US1–US8)", async ({ browser, page }) => {
  const stamp = `${Date.now()}`;

  // US1 — the admin signs up and creates a household.
  await page.goto("/signup");
  await signUp(page, "Alex", `alex-${stamp}@e2e.test`);
  await expect(page).toHaveURL(/\/households$/);
  await page.getByLabel("Household name").filter(visible).fill("Maple 4B");
  await page.getByRole("button", { name: "Create household" }).click();
  await expect(page.getByRole("heading", { name: "Maple 4B" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Invite at least 1 more roommate" })).toBeVisible();
  const invite = await page.getByLabel("Invite link").filter(visible).inputValue();
  const householdUrl = page.url();

  // US1 — a second person opens the invite, signs up and joins as a roommate.
  const sam = await (await browser.newContext()).newPage();
  await sam.goto(invite);
  await expect(sam).toHaveURL(/\/signin\?next=/);
  await sam.getByRole("link", { name: "Create an account" }).click();
  await signUp(sam, "Sam", `sam-${stamp}@e2e.test`);
  await sam.getByRole("button", { name: "Join household" }).click();
  await expect(sam.getByRole("heading", { name: "Maple 4B" })).toBeVisible();
  await expect(sam.getByLabel("Invite link")).toHaveCount(0); // roommates never see the invite secret

  // US2 — only the admin defines chores.
  await sam.goto(`${householdUrl}/admin`);
  await expect(sam.getByRole("heading", { name: "Admin only" })).toBeVisible();
  await page.goto(`${householdUrl}/admin`);
  for (const [name, weight] of [
    ["Bathroom", "3"],
    ["Trash", "1"],
  ]) {
    const form = page.getByRole("form", { name: "Add chore" });
    await form.getByLabel("Chore name").fill(name);
    await form.getByLabel("Effort (1–5)").fill(weight);
    await form.getByRole("button", { name: "Add chore" }).click();
    await expect(page.getByRole("button", { name: `Remove ${name}` })).toBeVisible();
  }

  // US3 — the heavier chore goes first, to the member with fewest points (tie → join order), with a reason.
  await page.goto(`${householdUrl}/chores`);
  const week = page.getByRole("region", { name: "This week's chores" });
  await expect(week.getByRole("row", { name: /Bathroom 3 Alex fewest points/ })).toBeVisible();
  await expect(week.getByRole("row", { name: /Trash 1 Sam/ })).toBeVisible();

  // US4 — Alex marks their own chore done; Sam has no button for it.
  await page.getByRole("button", { name: "Mark Bathroom done" }).click();
  await expect(week.getByText(/^Done \d{4}-\d{2}-\d{2}$/)).toBeVisible();
  await sam.goto(`${householdUrl}/chores`);
  await expect(sam.getByRole("button", { name: "Mark Bathroom done" })).toHaveCount(0);

  // US5 — Sam logs $90.01 split evenly; the odd cent goes to the first member in join order.
  await sam.goto(`${householdUrl}/money`);
  const add = sam.getByRole("form", { name: "Add expense" });
  await add.getByLabel("What for").fill("Groceries");
  await add.getByLabel("Amount ($)").fill("90.01");
  await add.getByRole("button", { name: "Add expense" }).click();
  await expect(add.getByRole("status")).toHaveText("Expense added.");

  // US6 — explained balances.
  const balances = sam.getByRole("region", { name: "Balances" });
  await expect(balances).toContainText("Alex owes $45.01");
  await expect(balances).toContainText("Sam is owed $45.01");
  await expect(balances).toContainText("Groceries: paid $90.01, share $45.00");

  // US7 — settle up in one transfer, record it, everyone is at zero.
  await page.goto(`${householdUrl}/money`);
  await expect(page.getByRole("region", { name: "Settle up" })).toContainText("Alex pays Sam $45.01");
  await page.getByRole("button", { name: "I paid Sam" }).click();
  await expect(page.getByRole("region", { name: "Settle up" })).toContainText("Everyone is settled.");

  // US8 — the admin's monthly report: effort and spending (the payment is not spending).
  await page.goto(`${householdUrl}/admin`);
  const report = page.getByRole("table", { name: /Fairness report/ });
  await expect(report.getByRole("row", { name: /Alex 3 \$0\.00 \$45\.01/ })).toBeVisible();
  await expect(report.getByRole("row", { name: /Sam 0 \$90\.01 \$45\.00/ })).toBeVisible();
  // US8.5: the lines behind Alex's numbers
  await page.getByText("Why — Alex").click();
  await expect(page.getByText(/Bathroom on \d{4}-\d{2}-\d{2}: 3 points/)).toBeVisible();
});

test("AC BUG2.2: an impossible ?month= shows the current month instead of failing (#22)", async ({ page }) => {
  await page.goto("/signup");
  await signUp(page, "Robin", `robin-${Date.now()}@e2e.test`);
  await expect(page).toHaveURL(/\/households$/);
  await page.getByLabel("Household name").filter(visible).fill("Month House");
  await page.getByRole("button", { name: "Create household" }).click();
  await expect(page.getByRole("heading", { name: "Month House" })).toBeVisible();
  const current = new Date().toISOString().slice(0, 7);
  await page.goto(`${new URL(page.url()).pathname}/admin?month=2026-13`);
  await expect(page.getByRole("table", { name: `Fairness report for ${current}` })).toBeVisible();
});

test("a stranger cannot open someone else's household (OWASP A01)", async ({ page }) => {
  await page.goto("/signup");
  await signUp(page, "Eve", `eve-${Date.now()}@e2e.test`);
  await expect(page).toHaveURL(/\/households$/);
  await page.goto("/h/not-my-household/money");
  await expect(page.getByText("This page could not be found.")).toBeVisible();
});

test("signed-out visitors are sent to sign in; a wrong password says so", async ({ page }) => {
  await page.goto("/households");
  await expect(page).toHaveURL(/\/signin\?next=%2Fhouseholds/);
  // A fresh email per run: failures are counted per email (SEC1), so a fixed one would be limited on re-runs.
  await page.getByRole("form", { name: "Sign in" }).getByLabel("Email").fill(`nobody-${Date.now()}@e2e.test`);
  await page.getByRole("form", { name: "Sign in" }).getByLabel("Password").fill("wrong password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("form", { name: "Sign in" }).getByRole("alert")).toHaveText("Wrong email or password.");
});

test("AC SEC2.1/SEC2.2: every page answers with the CSP header and runs without CSP violations (OWASP A05)", async ({
  page,
}) => {
  const violations = await recordCspViolations(page);
  const visit = async (path: string) => {
    const response = await page.goto(path);
    const csp = response?.headers()["content-security-policy"] ?? "";
    expect(csp, path).toContain("default-src 'self'");
    expect(csp, path).toContain("frame-ancestors 'none'");
    expect(csp, path).toContain("object-src 'none'");
  };

  for (const path of ["/", "/signin", "/signup", "/chores", "/ledger"]) await visit(path);
  // Not only pages: the Auth.js API route and the 404 page carry the header too (security-reviewer finding 4).
  const api = await page.request.get("/api/auth/csrf");
  expect(api.headers()["content-security-policy"]).toContain("script-src-attr 'none'");
  const missing = await page.goto("/no-such-page");
  expect(missing?.status()).toBe(404);
  expect(missing?.headers()["content-security-policy"]).toContain("default-src 'self'");
  // A signed-in flow uses client components and server actions, which must still work under the policy (SEC2.2).
  await visit("/signup");
  await signUp(page, "Casey", `casey-${Date.now()}@e2e.test`);
  await expect(page).toHaveURL(/\/households$/);
  await page.getByLabel("Household name").filter(visible).fill("CSP House");
  await page.getByRole("button", { name: "Create household" }).click();
  await expect(page.getByRole("heading", { name: "CSP House" })).toBeVisible();
  const household = new URL(page.url()).pathname;
  for (const sub of ["", "/chores", "/money", "/admin"]) await visit(`${household}${sub}`);
  await expect(page.getByRole("form", { name: "Add chore" })).toBeVisible();
  expect(violations).toEqual([]);
});

test("AC SEC2.2: the CSP violation recorder catches a real violation", async ({ page }) => {
  // Without this, an empty violation list could also mean the recorder never fires.
  const violations = await recordCspViolations(page);
  await page.goto("/");
  await page.evaluate(() => {
    const img = document.createElement("img");
    img.src = "https://example.invalid/tracker.png"; // a foreign origin: img-src allows only 'self', blob: and data:
    document.body.append(img);
  });
  await expect.poll(() => violations).toEqual([expect.stringContaining("img-src blocked https://example.invalid")]);
});

test("the 6th sign-in attempt for an email within 15 minutes is refused (SEC1, OWASP A07)", async ({ page }) => {
  const email = `guess-${Date.now()}@e2e.test`;
  await page.goto("/signin");
  const form = page.getByRole("form", { name: "Sign in" });
  for (let i = 1; i <= 6; i++) {
    await form.getByLabel("Email").fill(email);
    await form.getByLabel("Password").fill(`wrong password ${i}`);
    // Wait for each server action to answer: the alert text is the same for attempts 1–5, so it can't tell them apart.
    await Promise.all([
      page.waitForResponse((r) => r.request().method() === "POST"),
      form.getByRole("button", { name: "Sign in" }).click(),
    ]);
    const expected = i <= 5 ? "Wrong email or password." : /Too many sign-in attempts\. Try again in 15 minutes\./;
    await expect(form.getByRole("alert")).toHaveText(expected);
  }
});

test("landing page works on a phone without horizontal scroll @mobile", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
