import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { check } from "./check.mjs";

const SKILL = "---\nname: demo\ndescription: Use it for a demo.\n---\n\nDo it.\n";
const mcp = (server) => JSON.stringify({ mcpServers: { demo: server } });

function problems(t, files) {
  const root = mkdtempSync(join(tmpdir(), "strix-hub-plugin-"));
  t.after(() => rmSync(root, { recursive: true }));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return check(root).join("\n");
}

test("a complete skill and plugin pass", (t) => {
  assert.equal(problems(t, {
    "skills/demo/SKILL.md": SKILL,
    "skills/demo/documents/guide.md": "Guide",
    "skills/demo/scripts/run.sh": "echo ok\n",
    "plugins/demo/README.md": "Demo",
    "plugins/demo/mcp.json": mcp({ command: "demo", args: ["serve"], env: { TOKEN: "" } }),
    "plugins/demo/skills/demo/SKILL.md": SKILL,
  }), "");
});

for (const [what, files, expected] of [
  ["a missing SKILL.md", { "skills/demo/documents/a.md": "x" }, /SKILL\.md is missing/],
  ["another name", { "skills/other/SKILL.md": SKILL }, /name must be other/],
  ["a long description", { "skills/demo/SKILL.md": SKILL.replace("Use it", "x".repeat(300)) }, /over 300/],
  ["empty instructions", { "skills/demo/SKILL.md": SKILL.replace("Do it.", "") }, /instructions are empty/],
  ["a wrong extension", { "skills/demo/SKILL.md": SKILL, "skills/demo/scripts/a.rb": "x" }, /unsupported extension/],
  ["a large script", { "skills/demo/SKILL.md": SKILL, "skills/demo/scripts/a.sh": "x".repeat(16385) }, /over 16 KB/],
  ["a hidden character", { "skills/demo/SKILL.md": SKILL, "skills/demo/scripts/a.sh": "a\u202Eb" }, /hidden/],
  ["a nested skill", { "plugins/demo/skills/demo/SKILL.md": "x" }, /plugins\/demo\/skills\/demo: SKILL\.md must start/],
  ["a remote server", { "plugins/demo/README.md": "x", "plugins/demo/mcp.json": mcp({ url: "https://x" }) }, /url is not imported/],
]) {
  test(`${what} is reported`, (t) => assert.match(problems(t, files), expected));
}

test("a filled environment value is reported without repeating it", (t) => {
  const found = problems(t, {
    "plugins/demo/README.md": "x",
    "plugins/demo/mcp.json": mcp({ command: "demo", env: { TOKEN: "private-value" } }),
  });
  assert.match(found, /leave the value of TOKEN empty/);
  assert.doesNotMatch(found, /private-value/);
});
