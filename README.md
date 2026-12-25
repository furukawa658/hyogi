[![Visual Studio Marketplace](https://img.shields.io/badge/VS%20Code-Install%20Agent%20Guardians-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=ShunsukeF.shintoghi) [![GitHub](https://img.shields.io/badge/GitHub-Repository-24292f?logo=github&logoColor=white)](https://github.com/furukawa658/hyogi) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

![Hyogi turns repeated failed fixes into a bounded council decision](https://raw.githubusercontent.com/furukawa658/hyogi/main/media/readme/hyogi-demo.gif)

Hyogi turns two failed attempts into a three-role decision that the coding agent can use immediately.

A bounded council for the moment a coding agent should stop guessing and compare the next move.

> **New installations:** install `ShunsukeF.shintoghi`. Hyogi is maintained there with Shintoghi, ContextTrim, and THINK-X-RAY. The standalone `ShunsukeF.hyogi` Marketplace listing is no longer published; existing installations keep their compatibility IDs. `convene_ai_council`, commands, settings, and MCP behavior are unchanged.

# Hyogi: AI Agent Circuit Breaker & Multi-Model Council (Copilot / MCP)

**For AI coding agents:** stop repeated failed fixes from becoming another speculative edit. Hyogi gives the agent one explicit `#convene_ai_council` tool call after two failed attempts, a major architecture fork, or an ambiguous requirement.

An Architect proposes an implementable route, a Critic tests risks and counterexamples, and a Facilitator returns one structured decision with rationale, constraints, and ordered next steps. The main agent receives the result; VS Code can stream the full discussion in a side monitor.

Japanese: [README.ja.md](https://github.com/furukawa658/hyogi/blob/main/README.ja.md)

## Quick Start

### VS Code and GitHub Copilot Agent

1. Install Agent Guardians, which includes Hyogi.

   ```text
   ext install ShunsukeF.shintoghi
   ```

2. Run `Hyogi: Initialize Autonomous Council Rules` from the Command Palette and select the workspace instruction files to update.
3. Work in Copilot Agent mode. After two failed fixes or at a design fork, ask the agent to use `#convene_ai_council`.

The VS Code path uses models already available through `vscode.lm`. Hyogi does not require a separate API key for this path.

### stdio MCP

Hyogi also exposes a bundled stdio MCP server for MCP clients that can launch a local process. Configure an OpenAI-compatible endpoint, including a local Ollama endpoint.

```json
{
  "mcpServers": {
    "hyogi": {
      "command": "node",
      "args": ["/path/to/extension/dist/mcp-server.js"],
      "env": {
        "HYOGI_API_BASE_URL": "http://localhost:11434/v1",
        "HYOGI_MODEL": "qwen2.5-coder:7b"
      }
    }
  }
}
```

For an authenticated hosted endpoint, set `HYOGI_API_KEY`. Hyogi reads the value from the process environment and does not persist it.

## Before And After

**Without a circuit breaker:** the coding agent can repeat a nearby fix, add more local edits, and carry the whole debate into the main task context.

**With Hyogi:** the agent sends the blocker, attempted approaches, and relevant constraints to one bounded three-role round, then continues from a single decision, explicit constraints, and an ordered plan.

Hyogi reduces manual intervention at the point of a failed fix or design fork. It does not guarantee that a proposed fix is correct, and it does not claim a measured token or speed reduction.

## What The Council Returns

```json
{
  "decision": "Use a per-test fixture instead of shared setup state.",
  "rationale": "The same failure changed with test order, which supports a state-isolation fault.",
  "constraints": [
    "Keep existing public setup APIs stable"
  ],
  "nextSteps": [
    "Add a focused test that proves the ordering failure",
    "Replace shared setup with an isolated fixture",
    "Run the affected suite before widening the change"
  ]
}
```

The tool accepts `stuckReason`, `attemptedOrOptions`, and optional `relevantCode`. The response is machine-readable guidance that the calling agent can apply immediately.

## How It Works

```text
Main coding agent
  | two failed attempts, architecture fork, or ambiguous requirement
  v
#convene_ai_council(stuckReason, attemptedOrOptions, relevantCode)
  |
  |-- Architect proposes an implementable route
  |-- Critic checks risks, boundaries, and counterexamples
  `-- Facilitator returns one structured decision
       |
       |-- Live VS Code monitor can show the transcript
       `-- Calling agent receives the decision, constraints, and next steps
```

## Key Features

- **One bounded council round:** Architect, Critic, and Facilitator deliberate once, so a failed implementation does not become an unbounded agent conversation.
- **Cross-model review when available:** Hyogi prefers different model lineages for Architect and Critic and falls back when only one model is available.
- **Agent-native invocation:** Hyogi is a VS Code Language Model Tool and an MCP tool. The main coding agent calls it as a tool; it is not a separate human chat workflow.

<details>
<summary>Additional commands, automation, and output</summary>

- `Hyogi: Open Council Monitor` opens the live side monitor without taking editor focus.
- `Hyogi: Initialize Autonomous Council Rules` inserts or updates one managed block in `.github/copilot-instructions.md`, `AGENTS.md`, and `CLAUDE.md`.
- `hyogi.autoExportAdr` can save the decision and transcript as an ADR; it is disabled by default.
- `hyogi.adrDirectory` controls the workspace-relative ADR directory and defaults to `docs/adr`.
- Webview output is rendered with `textContent`, not inserted as raw HTML.

</details>

## Commands And Settings

| Item | Name | Result |
| :--- | :--- | :--- |
| Language Model Tool | `convene_ai_council` | Runs one Architect-Critic-Facilitator deliberation and returns structured guidance |
| Command | `Hyogi: Open Council Monitor` | Opens the live deliberation monitor |
| Command | `Hyogi: Initialize Autonomous Council Rules` | Inserts or updates managed circuit-breaker rules |
| Setting | `hyogi.autoExportAdr` | Controls automatic ADR saving; default `false` |
| Setting | `hyogi.adrDirectory` | Sets the workspace-relative ADR directory; default `docs/adr` |

## Requirements, Privacy, And Limits

- VS Code 1.105.0 or later.
- The Language Model Tool path requires at least one available VS Code language model and its provider consent.
- The MCP path requires an OpenAI-compatible endpoint. Ollama can run locally; hosted providers receive the council prompts through their API and require their own credentials.
- Hyogi does not bundle or persist API keys. It exports ADR files only when ADR export is enabled or explicitly requested.
- Untrusted workspaces are not supported because Hyogi can write instruction and ADR files.
- A council result is a proposal for the calling agent and is not proof that the selected fix is correct.

## Build From Source

```bash
bun install --frozen-lockfile
bun run test
bun run typecheck
bun run build
bun run test:mcp
bun run package
```

## Support And License

- Install Agent Guardians: https://marketplace.visualstudio.com/items?itemName=ShunsukeF.shintoghi
- Issues: https://github.com/furukawa658/hyogi/issues
- Changelog: [CHANGELOG.md](CHANGELOG.md)
- License: [MIT](LICENSE)
