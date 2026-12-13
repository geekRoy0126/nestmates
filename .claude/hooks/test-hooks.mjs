// Regression cases for the hooks that parse text. Run: node .claude/hooks/test-hooks.mjs
// (Needs an empty git index, because the commit guard reads what is staged.)
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

function run(script, toolInput) {
  return spawnSync("node", [path.join(here, script)], {
    input: JSON.stringify({ tool_input: toolInput }),
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  }).status;
}

const q = (s) => `"${s}"`;
const cases = [
  // tdd-commit-guard: only a real commit subject counts; heredoc bodies are content, not commands
  ["tdd-commit-guard.mjs", { command: `git commit -q -m ${q("test(red): new (US9.1)")}` }, 2],
  ["tdd-commit-guard.mjs", { command: "git commit -m 'test(red): x'" }, 2],
  ["tdd-commit-guard.mjs", { command: `cat > f <<'EOF'\nhi\nEOF\ngit commit -m ${q("test(red): y")}` }, 2],
  [
    "tdd-commit-guard.mjs",
    { command: `cat > a.md <<'EOF'\ngit commit -m ${q("test(red): y")}\nEOF\ngit commit -m ${q("docs: a")}` },
    0,
  ],
  ["tdd-commit-guard.mjs", { command: `cat > a.md <<EOF\ngit commit -m ${q("feat(green): z")}\nEOF` }, 0],
  ["tdd-commit-guard.mjs", { command: `git commit -m ${q("feat: something")}` }, 0],
  ["tdd-commit-guard.mjs", { command: "npx vitest run" }, 0],
  // protect-files
  ["protect-files.mjs", { file_path: path.join(root, ".env") }, 2],
  ["protect-files.mjs", { file_path: path.join(root, ".env.local") }, 2],
  ["protect-files.mjs", { file_path: path.join(root, ".env.example") }, 0],
  ["protect-files.mjs", { file_path: path.join(root, "prisma/migrations/20261213191446_init/migration.sql") }, 2],
  ["protect-files.mjs", { file_path: path.join(root, "src/generated/prisma/client.ts") }, 2],
  ["protect-files.mjs", { file_path: path.join(root, "src/lib/money.ts") }, 0],
];

let failed = 0;
for (const [script, input, want] of cases) {
  const got = run(script, input);
  const ok = got === want;
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${script} ${JSON.stringify(input).slice(0, 90)} → ${got} (want ${want})`);
}
console.log(failed ? `${failed} failed` : `all ${cases.length} passed`);
process.exit(failed ? 1 : 0);
