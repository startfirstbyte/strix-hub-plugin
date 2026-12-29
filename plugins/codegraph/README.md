# CodeGraph

Lets agents search a project's code by symbol, with callers and call paths.

1. Install CodeGraph so that `codegraph version` works in your terminal.
2. Run `codegraph init` in each project that agents will search.
3. Import [`mcp.json`](mcp.json) in **Connections → MCP servers → Import JSON**.

Keep one copy per project. A shared copy starts in your home folder and finds no index.

The [CodeGraph guide](https://github.com/startfirstbyte/strix-hub/blob/main/docs/playbooks/workflows/connect-codegraph.md) covers tool rules, the background daemon and errors.
