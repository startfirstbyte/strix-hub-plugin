# Contributing

1. Copy `templates/skill` to `skills/<name>`, or `templates/plugin` to `plugins/<name>`. Use lowercase letters, digits and `-` in the name.
2. Fill it in. Remove the folders you do not use.
3. Run `npm test`. It needs Node.js 22 or later and installs nothing.
4. Open a pull request that says what the skill or plugin is for and how you tried it in Strix.

Never commit a secret. Leave out private paths, names and project details.

## Skill Layout

```text
skills/<name>/
  SKILL.md      name and description between --- lines, then the instructions
  documents/    optional reference files
  scripts/      optional scripts
```

These are the limits of the Strix Skills library:

| Part | Limit |
| --- | --- |
| `name` | Same as the folder, up to 80 characters |
| `description` | When to use the skill, on one line, 1 to 300 characters |
| Instructions | 32 KB |
| Documents | 10 files of `.md`, `.txt`, `.csv` or `.json`, 64 KB each, 256 KB together |
| Scripts | 5 files of `.sh`, `.ps1`, `.py`, `.js`, `.mjs` or `.cjs`, 16 KB each, without hidden characters |

A document and a script cannot share a file name.

## Plugin Layout

```text
plugins/<name>/
  README.md     what it does, what to install, and what each environment variable is for
  mcp.json      an mcpServers object for Import JSON
  skills/       optional skills, in the skill layout
```

Strix imports local stdio servers only. In `mcp.json`, use `command`, `args` and `env`, and leave every `env` value as an empty string. The user fills it in after pasting the JSON into Strix. Pin the version of a package that a command downloads.
