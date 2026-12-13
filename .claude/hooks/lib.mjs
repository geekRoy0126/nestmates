// Shared helpers for Nestmates Claude Code hooks. Hooks read one JSON object on stdin (Claude Code hook input).
import { readFileSync } from "node:fs";

export function readInput() {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return {};
  }
}

/** Exit code 2 = block; stderr is shown to Claude so it can correct course. */
export function block(message) {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}

export function projectDir() {
  return process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
}
