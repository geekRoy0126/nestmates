// PreToolUse (Bash): enforce the TDD commit labels from CLAUDE.md.
//   test(red): …   → the staged test files must FAIL when run (and fail on an assertion, not on a missing import)
//   feat(green): … / fix(green): … → the staged test files (or, if none, the whole unit suite) must PASS
// The HW5 retro found that a skill can only *ask* for real red; this hook *checks* it.
import { spawnSync } from "node:child_process";

import { block, projectDir, readInput } from "./lib.mjs";

// Heredoc bodies are file content, not commands: drop them before looking for `git commit` (v3 — v2 still
// matched a docs heredoc that quoted a blocked `git commit -m "test(red)…"` command).
const HEREDOC = /<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2\s*(?=\n|$)/g;
const command = (readInput().tool_input?.command ?? "").replace(HEREDOC, "<<heredoc");
const commitAt = command.search(/\bgit\s+commit\b/);
if (commitAt < 0) process.exit(0);

// Only the commit message's subject decides — not other text in the same command (v1 matched any "test(red)" in
// the command and blocked a docs commit).
const message = /\s-m\s+(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+))/.exec(command.slice(commitAt));
const subject = (message?.[1] ?? message?.[2] ?? message?.[3] ?? "").split("\n")[0].trim();
const label = /^(test\(red\)|feat\(green\)|fix\(green\))/.exec(subject)?.[1];
if (!label) process.exit(0);

// The hook runs before the whole Bash command, so files must already be staged: `git add x && git commit` in one
// command is blocked on purpose (stage, look, then commit).
const staged = spawnSync("git", ["diff", "--cached", "--name-only", "--diff-filter=AM"], {
  cwd: projectDir(),
  encoding: "utf8",
})
  .stdout.split("\n")
  .filter((f) => /\.test\.tsx?$/.test(f));

if (label === "test(red)" && staged.length === 0) {
  block("test(red) commit with no staged *.test.ts file. Stage the new failing test first (git add <test-file>).");
}

const args = ["--no-install", "vitest", "run", ...(staged.length ? staged : ["--project", "unit"])];
const run = spawnSync("npx", args, {
  cwd: projectDir(),
  encoding: "utf8",
  shell: process.platform === "win32",
  env: { ...process.env, CI: "1" },
});
const output = `${run.stdout}\n${run.stderr}`;
const tail = output.trim().split("\n").slice(-25).join("\n");

if (label === "test(red)") {
  if (run.status === 0) block(`test(red) but the staged tests PASS — this is not red.\n${tail}`);
  if (/No test files found|Failed to resolve import|SyntaxError|Transform failed|no tests/i.test(output)) {
    block(
      `test(red) fails for the wrong reason (missing import / syntax / no tests). Add a stub that throws "not implemented" so the test fails on an assertion.\n${tail}`,
    );
  }
  process.exit(0);
}

if (run.status !== 0) block(`${label} but tests FAIL — make them pass before a green commit.\n${tail}`);
process.exit(0);
