// Stop hook: before Claude ends a turn with uncommitted source changes, typecheck + lint + unit tests must pass.
// If they don't, exit 2 sends the failures back to Claude and it keeps working instead of stopping on red.
import { spawnSync } from "node:child_process";

import { block, projectDir, readInput } from "./lib.mjs";

const input = readInput();
if (input.stop_hook_active) process.exit(0); // already continuing because of this hook: don't loop forever

const changed = spawnSync("git", ["status", "--porcelain", "--", "src", "e2e", "prisma"], {
  cwd: projectDir(),
  encoding: "utf8",
}).stdout.trim();
if (!changed) process.exit(0); // nothing to check: no source changes in this turn

const shell = process.platform === "win32";
for (const [name, args] of [
  ["typecheck", ["run", "typecheck"]],
  ["lint", ["run", "lint"]],
  ["unit tests", ["test"]],
]) {
  const r = spawnSync("npm", args, { cwd: projectDir(), encoding: "utf8", shell });
  if (r.status !== 0) {
    const tail = `${r.stdout}\n${r.stderr}`.trim().split("\n").slice(-30).join("\n");
    block(`Quality gate: ${name} failed. Fix it before finishing (CLAUDE.md: never leave the suite red).\n${tail}`);
  }
}
process.exit(0);
