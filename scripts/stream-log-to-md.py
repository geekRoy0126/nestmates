"""Render a `claude -p --output-format stream-json --verbose` log as a readable Markdown session log.

Usage: python scripts/stream-log-to-md.py <run.jsonl> <out.md> "<title>"
Keeps: the prompt, every assistant text, every tool call (command / path / URL), and from each tool result only the
lines that matter as evidence (Vitest summaries, FAIL lines, assertion errors, TS errors, git commit lines, build
route table, blocked commands). Home-directory paths are replaced by ~.
"""
import json
import re
import sys

src, out, title = sys.argv[1], sys.argv[2], sys.argv[3]
HOME = re.compile(r"C:\\\\Users\\\\ruoyu|C:\\Users\\ruoyu|/c/Users/ruoyu|C:/Users/ruoyu", re.I)
EVIDENCE = re.compile(
    r"(Test Files .*|Tests .*|FAIL .*|× .*|AssertionError.*|Error: .*|error TS\d+.*|Failed to resolve.*|"
    r"\[main [0-9a-f]{7}\].*|^[├└┌]\s+[○ƒ●].*|.*Static.*prerendered.*|ERROR: .*|All files.*|"
    r".*chore-.*\.ts\s+\|.*|.*swap.*\|.*|.*requires approval.*|.*Console messages.*|.*Errors: \d+.*)"
)


def clip(s: str, n: int) -> str:
    s = HOME.sub("~", s)
    return s if len(s) <= n else s[: n - 1] + "…"


def one_line(s: str, n: int) -> str:
    return clip(re.sub(r"\s+", " ", s).strip(), n)


rows: list[str] = []
calls = 0
result = None
for line in open(src, encoding="utf-8"):
    try:
        o = json.loads(line)
    except json.JSONDecodeError:
        continue
    t = o.get("type")
    if t == "system" and o.get("subtype") == "init":
        tools = [x for x in o.get("mcp_servers", [])]
        rows.append(f"_Model: `{o.get('model')}` · MCP servers: {', '.join(f'{m['name']} ({m['status']})' for m in tools) or 'none'}_\n")
    elif t == "assistant":
        for c in o["message"]["content"]:
            if c["type"] == "text" and c["text"].strip():
                rows.append(f"\n**Claude:** {one_line(c['text'], 600)}\n")
            elif c["type"] == "tool_use":
                calls += 1
                i = c["input"]
                key = i.get("command") or i.get("file_path") or i.get("url") or i.get("pattern") or i.get("skill") or i.get("query") or ""
                if c["name"].startswith("mcp__playwright") and not key:
                    key = json.dumps({k: v for k, v in i.items() if k in ("element", "text", "width", "height", "filename", "function", "level")})[:200]
                extra = f" {i.get('args', '')}" if c["name"] == "Skill" else ""
                rows.append(f"{calls}. `{c['name']}` `{one_line(str(key) + extra, 220)}`")
    elif t == "user" and isinstance(o.get("message", {}).get("content"), list):
        for c in o["message"]["content"]:
            if c.get("type") != "tool_result":
                continue
            body = c["content"] if isinstance(c["content"], str) else "\n".join(
                x.get("text", "") for x in c["content"] if isinstance(x, dict))
            hits = [one_line(m, 200) for m in body.splitlines() if EVIDENCE.search(m.strip())][:8]
            if c.get("is_error"):
                rows.append(f"   - ⚠️ tool error: `{one_line(body, 240)}`")
            for h in hits:
                rows.append(f"   - `{h}`")
    elif t == "result":
        result = o

with open(out, "w", encoding="utf-8", newline="\n") as f:
    f.write(f"# {title}\n\n")
    f.write(f"Rendered from `{src.replace(chr(92), '/')}` (the unedited stream-json log) by `scripts/stream-log-to-md.py`.\n")
    f.write("Numbered lines are tool calls; indented lines are the evidence lines from that call's output.\n\n")
    f.write("\n".join(rows))
    if result:
        f.write("\n\n---\n\n## Final report from the session\n\n")
        f.write(HOME.sub("~", result.get("result", "")))
        f.write(
            f"\n\n_{result.get('num_turns')} turns · {result.get('duration_ms', 0) / 1000:.0f} s · "
            f"${result.get('total_cost_usd', 0):.2f}_\n")
print(calls, "tool calls")
