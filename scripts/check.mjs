// Checks every skill and plugin against the rules Strix Hub applies when a user adds them.
// Limits mirror crates/hub/src/skills and mcpImportModel.ts in startfirstbyte/strix-hub.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const KB = 1024;
const FOLDER = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const HIDDEN = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\u061C\uFEFF]|(?![\t\n\r])\p{Cc}/u;
const BAD_FILE_NAME = /[<>:"/\\|?*]|\p{Cc}|\.\.|[. ]$|^(con|prn|aux|nul|com[1-9]|lpt[1-9]) *(\.|$)/iu;
const KINDS = {
  documents: { extension: /.\.(md|txt|csv|json)$/i, count: 10, bytes: 64 * KB, total: 256 * KB },
  scripts: { extension: /.\.(sh|ps1|py|js|mjs|cjs)$/i, count: 5, bytes: 16 * KB, total: Infinity },
};

const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const folders = (path) =>
  existsSync(path) ? readdirSync(path, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : [];

function checkFiles(folder, kind, names, report) {
  const path = join(folder, kind);
  if (!existsSync(path)) return;
  const rule = KINDS[kind];
  const entries = readdirSync(path, { withFileTypes: true });
  if (entries.length > rule.count) report(`${kind}/ has more than ${rule.count} files`);
  let total = 0;
  for (const entry of entries) {
    const shown = `${kind}/${entry.name}`;
    // A link could publish a file from outside the skill.
    if (!entry.isFile()) {
      report(`${shown} is not a regular file`);
      continue;
    }
    const name = entry.name.normalize("NFC");
    if ([...name].length > 120 || BAD_FILE_NAME.test(name)) report(`${shown} is not a valid file name`);
    if (!rule.extension.test(name)) report(`${shown} has an unsupported extension`);
    if (names.has(name.toLowerCase())) report(`${shown} repeats a file name of this skill`);
    names.add(name.toLowerCase());
    const bytes = readFileSync(join(path, entry.name));
    total += bytes.length;
    if (bytes.length > rule.bytes) report(`${shown} is over ${rule.bytes / KB} KB`);
    let text = "";
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      report(`${shown} is not UTF-8 text`);
    }
    if (text.includes("\0") || (kind === "scripts" && HIDDEN.test(text))) report(`${shown} has hidden characters`);
  }
  if (total > rule.total) report(`${kind}/ is over ${rule.total / KB} KB in total`);
}

function checkSkill(folder, name, report) {
  if (!FOLDER.test(name) || name.length > 80) report("folder name must use a-z, 0-9 and -, up to 80 characters");
  const allowed = new Set(["SKILL.md", ...Object.keys(KINDS)]);
  for (const entry of readdirSync(folder)) if (!allowed.has(entry)) report(`${entry} is not part of a skill`);
  const file = join(folder, "SKILL.md");
  if (!existsSync(file)) return report("SKILL.md is missing");
  const parts = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(readFileSync(file, "utf8"));
  if (!parts) return report("SKILL.md must start with name and description between --- lines");
  const field = (key) => new RegExp(`^${key}:[ \\t]*(.*)$`, "m").exec(parts[1])?.[1].trim() ?? "";
  if (field("name") !== name) report(`name must be ${name}, like the folder`);
  const description = field("description");
  if (!description || /^[|>]/.test(description)) report("description must be on one line");
  if ([...description].length > 300) report("description is over 300 characters");
  if (!parts[2].trim()) report("instructions are empty");
  if (Buffer.byteLength(parts[2]) > 32 * KB) report("instructions are over 32 KB");
  const names = new Set();
  for (const kind of Object.keys(KINDS)) checkFiles(folder, kind, names, report);
}

function checkServer(name, server, report) {
  if (!/^[a-z0-9_-]{1,32}$/.test(name) || name === "strix") report(`mcp.json: invalid server name ${name}`);
  if (!isRecord(server)) return report(`mcp.json: ${name} must be an object`);
  const { command, args = [], env = {}, type = "stdio", ...rest } = server;
  for (const key of Object.keys(rest)) report(`mcp.json: ${name}.${key} is not imported by Strix`);
  if (type !== "stdio") report(`mcp.json: ${name} must be a stdio server`);
  if (typeof command !== "string" || !command.trim()) report(`mcp.json: ${name} has no command`);
  if (!Array.isArray(args) || !args.every((arg) => typeof arg === "string")) {
    report(`mcp.json: ${name}.args must be a list of strings`);
  }
  if (!isRecord(env)) return report(`mcp.json: ${name}.env must be an object`);
  for (const [key, value] of Object.entries(env)) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || /^STRIX_/i.test(key)) report(`mcp.json: invalid variable ${key}`);
    // The value is not repeated, because it may be a real secret.
    if (value !== "") report(`mcp.json: leave the value of ${key} empty`);
  }
}

function checkPlugin(folder, name, report) {
  if (!FOLDER.test(name)) report("folder name must use a-z, 0-9 and -");
  if (!existsSync(join(folder, "README.md"))) report("README.md is missing");
  const file = join(folder, "mcp.json");
  if (!existsSync(file)) return report("mcp.json is missing");
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return report("mcp.json is not valid JSON");
  }
  if (!isRecord(parsed?.mcpServers) || !Object.keys(parsed.mcpServers).length) {
    return report("mcp.json needs an mcpServers object with a server");
  }
  for (const [server, value] of Object.entries(parsed.mcpServers)) checkServer(server, value, report);
}

/** Every problem under `root`, each starting with the folder it is in. */
export function check(root) {
  const problems = [];
  const skill = (path, name) => checkSkill(join(root, path), name, (text) => problems.push(`${path}: ${text}`));
  const plugin = (path, name) => checkPlugin(join(root, path), name, (text) => problems.push(`${path}: ${text}`));
  for (const name of folders(join(root, "skills"))) skill(`skills/${name}`, name);
  for (const name of folders(join(root, "plugins"))) {
    plugin(`plugins/${name}`, name);
    for (const nested of folders(join(root, "plugins", name, "skills"))) skill(`plugins/${name}/skills/${nested}`, nested);
  }
  if (existsSync(join(root, "templates"))) {
    skill("templates/skill", "skill");
    plugin("templates/plugin", "plugin");
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = check(fileURLToPath(new URL("..", import.meta.url)));
  for (const problem of problems) console.error(problem);
  console.log(problems.length ? `${problems.length} problem(s) found` : "All skills and plugins are valid");
  process.exitCode = problems.length ? 1 : 0;
}
