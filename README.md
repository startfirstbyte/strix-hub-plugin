# Strix Hub Plugin

Skills and plugins for [Strix Hub](https://github.com/startfirstbyte/strix-hub), shared by the community.

| Folder | What it holds |
| --- | --- |
| [`skills/`](skills/) | Reusable instructions that an agent loads when a task fits |
| [`plugins/`](plugins/) | Local MCP servers to connect, with the skills that go with them |
| [`templates/`](templates/) | Starting points for a new skill or plugin |

## Use a Skill

Strix cannot import a skill folder yet, so copy it by hand:

1. In Strix, open **Skills** and create a skill.
2. From `skills/<name>/SKILL.md`, copy `name` to the name, `description` to **When to use**, and the text below the second `---` to the instructions.
3. Attach the files in `documents/` and `scripts/`, if there are any. Read each script first.
4. Save, then turn the skill on.

## Use a Plugin

1. Read the plugin's `README.md` and install the program it needs.
2. In Strix, open **Connections → MCP servers → Import JSON** and paste the plugin's `mcp.json`. If it has an `env` object, fill in the values in the pasted text. Never save them in this repository.
3. Choose **Preview**, check the command and arguments, and import the server.
4. Turn the server on, select **Test**, and choose Allow, Ask or Block for each tool.

An MCP server runs with your access, outside the provider sandbox. Add only programs you trust.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). By contributing, you agree to share your work under the same license.
