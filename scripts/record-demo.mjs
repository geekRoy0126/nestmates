// Records a silent walkthrough of Nestmates (raw footage for the demo video): an admin and a roommate in two browser
// contexts, each recorded to its own .webm. Run against a built app with an empty-ish database:
//   npm run build && npm start            (in one terminal)
//   node scripts/record-demo.mjs demo-out  (in another; BASE_URL defaults to http://localhost:3000)
// Combine side by side, e.g.: ffmpeg -i alex.webm -i sam.webm -filter_complex hstack demo.mp4
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const out = process.argv[2] ?? "demo-out";
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const vis = { visible: true };

async function signUp(page, name, email) {
  const form = page.getByRole("form", { name: "Create account" });
  await form.getByLabel("Name").pressSequentially(name, { delay: 40 });
  await form.getByLabel("Email").pressSequentially(email, { delay: 20 });
  await form.getByLabel("Password").fill("correct horse battery staple");
  await pause(400);
  await form.getByRole("button", { name: "Create account" }).click();
}

(async () => {
  const browser = await chromium.launch();
  const size = { width: 1280, height: 800 };
  const ctxA = await browser.newContext({ viewport: size, recordVideo: { dir: `${out}/alex`, size } });
  const ctxS = await browser.newContext({ viewport: size, recordVideo: { dir: `${out}/sam`, size } });
  const alex = await ctxA.newPage();
  const sam = await ctxS.newPage();
  const stamp = Date.now();

  // Landing → sign up → create household (US1)
  await alex.goto(BASE);
  await pause(1500);
  await alex.getByRole("link", { name: "Get started" }).click();
  await signUp(alex, "Alex", `alex-${stamp}@demo.test`);
  await alex.waitForURL(/\/households$/);
  await alex.getByLabel("Household name").filter(vis).pressSequentially("Maple 4B", { delay: 50 });
  await alex.getByRole("button", { name: "Create household" }).click();
  await alex.getByRole("heading", { name: "Maple 4B" }).waitFor();
  await pause(1500);
  const invite = await alex.getByLabel("Invite link").filter(vis).inputValue();
  const home = alex.url();

  // Sam joins with the invite link
  await sam.goto(invite);
  await sam.getByRole("link", { name: "Create an account" }).click();
  await signUp(sam, "Sam", `sam-${stamp}@demo.test`);
  await sam.getByRole("button", { name: "Join household" }).click();
  await sam.getByRole("heading", { name: "Maple 4B" }).waitFor();
  await pause(1500);

  // US2: admin defines weighted chores
  await alex.goto(`${home}/admin`);
  for (const [name, weight] of [
    ["Bathroom", "3"],
    ["Dishes", "2"],
    ["Trash", "1"],
  ]) {
    const form = alex.getByRole("form", { name: "Add chore" });
    await form.getByLabel("Chore name").pressSequentially(name, { delay: 40 });
    await form.getByLabel("Effort (1–5)").fill(weight);
    await form.getByRole("button", { name: "Add chore" }).click();
    await alex.getByRole("button", { name: `Remove ${name}` }).waitFor();
  }
  await pause(1000);

  // US3/US4: this week's fair rotation, with the reason; mark one done
  await alex.goto(`${home}/chores`);
  await pause(2500);
  const done = alex.getByRole("button", { name: /^Mark .* done$/ }).first();
  if (await done.count()) await done.click();
  await pause(2000);

  // US5–US7: an expense split by shares, explained balances, settle-up plan
  await sam.goto(`${home}/money`);
  const form = sam.getByRole("form", { name: "Add expense" });
  await form.getByLabel("What for").pressSequentially("Groceries", { delay: 40 });
  await form.getByLabel("Amount ($)").fill("90.01");
  await pause(500);
  await form.getByRole("button", { name: "Add expense" }).click();
  await form.getByRole("status").waitFor();
  await pause(3000);
  await sam.mouse.wheel(0, 600);
  await pause(2500);

  // US8: the admin's monthly fairness report with the lines behind it
  await alex.goto(`${home}/admin`);
  await alex.mouse.wheel(0, 700);
  await pause(1000);
  const why = alex.getByText(/^Why — /).first();
  if (await why.count()) await why.click();
  await pause(3000);

  await ctxA.close();
  await ctxS.close();
  await browser.close();
  console.log("recorded");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
