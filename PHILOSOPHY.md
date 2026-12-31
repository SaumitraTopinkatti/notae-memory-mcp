# notae-memory-mcp: Philosophy

> [!IMPORTANT]
> **Governed document. Read this before editing.**
> - **Purpose:** the project's direction and boundaries: why it exists, what it is, what it is *not*. It constrains every other document and every line of code.
> - **Keep it current, with consent.** When work reveals something this file should reflect (scope pressure, a Maybe-later trigger firing, a principle that no longer fits), *propose* an update. Don't let it go stale, and never change it silently.
> - **AI agents and implementers:** never edit this file on your own initiative. Present each material change and its reason as a clear standalone statement mapped to the exact diff; offer the diff on request. Edit only after the user explicitly approves the corresponding statements. Approval of a task is not approval to edit accepted material. During initial founding, unapproved portions of the initial Draft may be revised to prepare proposals; do not alter approved material without explicit approval. Existing stricter instructions take precedence.
> - **Protect the intent.** Changes refine or extend deliberately; they never quietly remove, weaken or reinterpret goals, non-goals, principles or the scope gate. **Every change here also needs an ADR.**
> - **Record it.** Each approved change gets a row in *Amendments* below. Do not edit or remove this header.
>
> Status: Accepted · Last changed: 2026-12-31 via ADR-0007

## In one sentence
A small MCP server that gives every MCP-capable coding harness shared, workspace-scoped markdown memory in the same on-disk format as the opencode-memory plugin, with an optional caller-supplied harness nickname for provenance.

## The problem
Coding agents (Claude Code, Codex, opencode, and others) keep their own session context, and the opencode-memory plugin already persists useful knowledge — but only for opencode. Switch harnesses and that knowledge is unavailable or has to be re-explained. A single local memory store exposed over MCP lets every harness read and write the same memories.

## The one thing
Any MCP-capable harness can list, read, write, edit, rename, delete and search the same workspace-scoped markdown memories, in the same storage location and format the opencode-memory plugin uses.

## Goals
1. **Operation parity**: expose `memory_list`, `memory_read`, `memory_write`, `memory_edit`, `memory_rename`, `memory_delete` and `memory_search` over MCP with the opencode-memory plugin's semantics and tool shapes. *Success signal:* all seven operations work from a stock MCP client and operate correctly on files created by the plugin.
2. **Storage compatibility**: use the plugin's storage root, `OPENCODE_MEMORY_DIR` override, workspace key scheme, frontmatter/body format and limits. *Success signal:* MCP and plugin list the same files for the same workspace, and each can read and edit the other's files.
3. **Harness provenance**: accept an optional `harness` nickname on tool calls, record it in frontmatter on writes, and surface it in list, read and search results. *Success signal:* a memory written with `harness: "Codex"` shows `Codex` in subsequent list/read/search output.
4. **Any-harness usability**: run over stdio under Node with standard MCP client configuration and no harness-specific integration layer. *Success signal:* exercised from at least two different MCP clients against the same workspace.

## Non-goals
Things a reasonable person might expect, which this project deliberately does not do.
- **No auto-checkpoint / background consolidation**: MCP has no session-idle hook; that stays the opencode plugin's job.
- **No vector or embedding search, no FTS index**: token-overlap scoring over files only, same as the plugin.
- **No network service, HTTP transport, remote sync or multi-machine replication**: local files only.
- **No TUI, panel, toasts or slash commands**: MCP has no UI surface.
- **No per-harness isolation or partitioning**: memories are shared by design; harness is metadata.
- **No secret encryption or management**: the pattern scrubber is a guard, never store secrets.
- **No opencode host integration**: no agent permission bootstrapping, session hooks or child sessions.

## Maybe later
Wanted eventually, explicitly not now. Promoted only via ADR when the trigger fires.
| Idea | Trigger to reconsider |
|---|---|
| Harness filter on list/search | a user with multiple harnesses needs to filter by writer |
| Server-level default harness (env/config) | same client repeatedly passes `harness` on every call, or user asks |
| HTTP / Streamable HTTP transport or remote shared server | memory needs to be shared across machines |
| Auto-consolidation via MCP sampling | sampling is broadly supported by the used clients and the user asks for it |
| Embeddings / hybrid search | a workspace exceeds ~200 memories or search misses are reported |

## Principles
Ranked. When two conflict, the higher one wins.
1. **Compatibility over cleverness**: copy the plugin's naming, storage layout, limits and error semantics; diverge only via ADR.
2. **Small and predictable over feature-rich**: one Node process, stdio, minimal runtime dependencies, no background jobs.
3. **Shared pool over isolation**: one workspace is one memory set across all harnesses; harness is attribution only.
4. **Safe writes over permissive writes**: atomic rename under a workspace lock, 4096-byte cap, secret scrub, `if_version` checks.
5. **Local files over services**: human-readable markdown a person can inspect and edit; no database or daemon.

## Constraints
- Node.js >= 18 (developed on Node 26.12.1), TypeScript, ESM, stdio transport.
- Storage defaults to the existing opencode-memory root and must not break existing plugin-managed files.
- Must work without opencode installed.
- Solo maintainer; MIT license; repo `SaumitraTopinkatti/notae-memory-mcp`; package stays private (not published to npm).
- Cross-platform path handling with the same case-canonicalization rules as the plugin (Windows and macOS lowercase).

## Scope gate
Every new user-facing capability must answer all of these with "yes" (or get an ADR):
1. Does it directly serve operation parity, storage compatibility, harness provenance, or any-client usability?
2. Does it stay clear of every non-goal?
3. Does it work over local stdio with no new service, database, or network dependency?
4. Does it preserve on-disk compatibility with existing plugin-created memory files?

## Changing this document
1. Prepare the exact diff and identify the ADR it needs; present each material change and its reason as a standalone statement mapped to that diff, and offer the diff on request.
2. Only after explicit user approval: write the ADR in `docs/decisions/`, apply the edit, add an Amendments row, all in the same change.

## Amendments
| Date | Change | Approved by | ADR |
|---|---|---|---|
| 2026-12-31 | Initial version accepted | Saumitra Topinkatti | 0001 |
| 2026-12-31 | Promoted explicit workspace override (Maybe-later) and defaulted workspace to home via ADR-0007 | Saumitra Topinkatti | 0007 |
