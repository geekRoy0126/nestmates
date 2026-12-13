// PostToolUse (Edit|Write|MultiEdit): run Prettier on the file Claude just changed, so CI's format check never fails
// on agent edits and diffs stay clean. Never blocks: formatting problems are reported, not fatal.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

import { projectDir, readInput } from "./lib.mjs";

const file = readInput().tool_input?.file_path;
if (!file || !/\.(ts|tsx|mts|mjs|js|json|css)$/.test(file) || !existsSync(file)) process.exit(0);
if (/[\\/](node_modules|src[\\/]generated|\.next)[\\/]/.test(file)) process.exit(0);

const result = spawnSync("npx", ["--no-install", "prettier", "--write", "--log-level", "warn", file], {
  cwd: projectDir(),
  encoding: "utf8",
  shell: process.platform === "win32",
});
if (result.status !== 0) process.stderr.write(`prettier could not format ${file}:\n${result.stderr}`);
process.exit(0);
