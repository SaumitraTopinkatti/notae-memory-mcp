# notae-memory-mcp: Blueprint

> [!IMPORTANT]
> **Governed document. Read this before editing.**
> - **Purpose:** how the project is built: stack, components, structure, MVP, milestones. It must never contradict `PHILOSOPHY.md`.
> - **Keep it current, with consent.** When work changes or reveals something this file describes (a new component, a moved directory, a finished milestone, a deferred decision now made), *propose* an update so it matches reality. Never change it silently.
> - **AI agents and implementers:** never edit this file on your own initiative. Present each material change and its reason as a clear standalone statement mapped to the exact diff; offer the diff on request. Edit only after the user explicitly approves the corresponding statements. Approval of a task is not approval to edit accepted material. During initial founding, unapproved portions of the initial Draft may be revised to prepare proposals; do not alter approved material without explicit approval. Existing stricter instructions take precedence.
> - **Protect the intent.** Changes to stack, components, dependency direction, top-level structure or MVP scope **also need an ADR**. Small factual updates (glossary, checking off milestones) need user approval but no ADR.
> - **Record it.** Each approved change gets a row in *Amendments* below. Do not edit or remove this header.
>
> Status: Accepted · Last changed: 2026-12-31

## Overview
A single-process stdio MCP server. Each tool call resolves the caller's workspace, then reads or writes markdown memory files under the shared opencode-memory storage root. Search scans workspace files fresh in memory; there is no shared cache file and no background work.

## Stack
| Concern | Choice | ADR |
|---|---|---|
| Language / runtime | TypeScript 5.7+ on Node >= 18 (dev 26.12.1), ESM | 0002 |
| Framework | `@modelcontextprotocol/sdk` 1.32.x (`McpServer` + `StdioServerTransport`), `zod` for input schemas | 0002 |
| Storage | Markdown files + frontmatter in the opencode-memory root: `$OPENCODE_MEMORY_DIR` else OS data dir `opencode-memory`; `workspaces/<slug>--<hash12>/*.md` | 0003 |
| Hosting / distribution | Local stdio process; clone, `npm install && npm run build`, run `node dist/src/index.js`; package `private: true` | 0002 |
| Package manager / build | npm with committed `package-lock.json`; `tsc` emits to `dist/`; Biome for lint/format; `node:test` for tests | 0002 |
| CI / release | GitHub Actions: checks on PRs and main; automatic GitHub release (tag `v<version>` + packed tarball) on version bump | 0006 |

## Components
| Component | Single responsibility | Depends on |
|---|---|---|
| `src/index.ts` | Entrypoint: create server, register tools, connect stdio transport | `src/tools.ts`, SDK |
| `src/tools.ts` | Tool schemas, descriptions, annotations; adapt arguments and results | `src/lib/*`, SDK/zod |
| `src/lib/scope.ts` | Memory root resolution, workspace canonicalization/keying, MCP workspace resolution (roots → git root → cwd) | node builtins |
| `src/lib/frontmatter.ts` | Frontmatter parse/stringify, name normalization, version token, 4096-byte constant | node builtins |
| `src/lib/store.ts` | Memory CRUD with lock, atomic write, secret scrub, `if_version`, harness recording | `frontmatter.ts`, `scope.ts`, `scrub.ts`, `search.ts` |
| `src/lib/search.ts` | Fresh token-overlap search across workspace files, current-workspace boost, recency decay | `frontmatter.ts`, `scope.ts` |
| `src/lib/scrub.ts` | Refuse write when text matches a secret pattern | — |

Dependency direction: `index.ts → tools.ts → lib/*`; lib modules never import the MCP SDK or `index.ts`/`tools.ts`.

## Data flow
1. **Inbound**: MCP client sends `tools/call` over stdio. Per call, the workspace is resolved in order: explicit `workspace` tool argument (absolute path or `~`, must be an existing directory) → first usable client root (MCP `roots/list`) → the user's home directory (`os.homedir()`). The chosen path is walked up to the nearest directory containing `.git` (file or dir). Filesystem roots are refused.
2. **Persistence**: same layout and lock convention as the plugin — `workspaces/<slug>--<hash12>/<name>.md` plus `.workspace.json` reverse lookup. Mutations hold the per-workspace `.lock`, write temp file + atomic rename, cap 4096 bytes, scrub secrets before writing, and check `if_version`. A caller-supplied `harness` on a mutating call is added to the frontmatter `harnesses` list (deduped, capped at 20, oldest dropped).
3. **Search**: reads every workspace's `.md` files fresh on each call and scores in memory. Hits include `name`, `workspacePath`, `description`, `snippet`, `score` and `harnesses`.
4. **Outbound**: MCP tool results carry JSON text content mirroring the plugin's output fields, plus `harnesses` where a memory is returned.

## External interfaces
- **MCP stdio** JSON-RPC via the SDK. Seven tools:

```
memory_list   { scope?: "workspace" | "all", limit?, harness?, workspace? }
memory_read   { names: string[], harness?, workspace? }
memory_write  { name, content, description?, tags?, if_version?, harness?, workspace? }
memory_edit   { name, old, new, if_version?, harness?, workspace? }
memory_rename { old, new, harness?, workspace? }
memory_delete { name, if_version?, harness?, workspace? }
memory_search { query, scope?: "all" | "workspace", k?, harness?, workspace? }
```

  `harness` is optional on every tool; it is recorded only on mutating calls (write/edit/rename) and ignored on read-only calls. `workspace` is optional on every tool: an absolute folder path (leading `~` expands to home) to an existing directory, canonicalized and upgraded to the nearest `.git` ancestor; it overrides client roots and the home default.
- **Environment**: `OPENCODE_MEMORY_DIR` overrides the shared storage root. No other configuration in v1.
- **Files**: plugin-compatible storage layout, frontmatter and `.workspace.json` format.
- **Secret scrubber**: same fixed pattern list as the plugin (AWS, GitHub, Slack, Anthropic, generic `sk-`, private-key blocks).

## Directory structure
```
notae-memory-mcp/
├── src/
│   ├── index.ts        # MCP entrypoint: server + stdio transport. Not here: memory logic
│   ├── tools.ts        # Tool schemas + handlers. Not here: filesystem internals
│   └── lib/            # Pure memory library, no MCP imports: scope, frontmatter, store, search, scrub
├── test/               # node:test unit tests mirroring src/lib; temp dirs only
├── docs/
│   ├── BLUEPRINT.md
│   └── decisions/      # ADRs, append-only
├── .agents/skills/     # Repo-local project-genesis + oracle-plan skills
├── PHILOSOPHY.md
├── RULES.md
├── AGENTS.md
└── README.md
```

## Glossary
- **Workspace**: the canonical project path scope (git root when inside a repo, else the directory) mapped to key `<slug>--<hash12>`.
- **Memory**: one markdown file in a workspace directory: frontmatter plus compact bullet body, max 4096 bytes.
- **Memory root**: the shared storage directory (`$OPENCODE_MEMORY_DIR` or the OS default `opencode-memory`).
- **Harness**: caller-supplied nickname of the MCP client/agent writing a memory (e.g. "Codex", "Claude Code", "opencode"); provenance only, never isolation.
- **Version token**: 16-hex-char SHA-256 prefix of file content, used for optimistic concurrency (`if_version`).

## MVP
Delivers the one thing and goals 1–4.
- [ ] `scope.ts`: plugin-compatible memory root and workspace keys; MCP workspace resolution (roots → git root walk → cwd); refuse filesystem roots
- [ ] `frontmatter.ts`: parse/stringify with `name`, `description`, `tags`, `aliases`, `sessions`, `harnesses`, `updated`; kebab-case name normalization (≤50 chars); version token; 4096-byte cap
- [ ] `store.ts`: list, read, write, edit, rename, delete with lock, atomic write, scrub, `if_version`, harness recording
- [ ] `search.ts`: fresh cross-workspace token-overlap search with workspace boost and recency decay, returning `harnesses`
- [ ] MCP stdio server registering the seven tools with schemas, descriptions and read-only annotations where applicable
- [ ] Unit tests for scope, frontmatter, store and search using temp directories
- [ ] README: what, install/build, client configuration examples, tool shapes, shared-storage note and limitations
- [ ] Interop check: round-trip against existing opencode-memory plugin files on the same workspace

Cut from MVP (deliberately): auto-checkpoint, harness filtering, server-level default harness, HTTP transport, embeddings, TUI/slash commands — see PHILOSOPHY non-goals and Maybe later.

## Milestones
1. **Core library**: scope, frontmatter, store, search, scrub ported from the plugin plus unit tests. Done when `npm run typecheck`, `npm test` and `npm run lint` pass and a temp-root round-trip succeeds.
2. **MCP server**: seven tools registered and stdio transport connected. Done when a spawned MCP client can list, write, read and search through the server.
3. **Real harness verification**: configured in at least two clients (opencode plus one of Claude Code/Codex) on one workspace. Done when a memory written through one harness appears in the other harness and in the plugin's listing.
4. **Public 0.1.0**: repository under `SaumitraTopinkatti`, README complete, initial release published automatically from `main` at `v0.1.0`.

## Deferred decisions
| Decision | Decide when | Default if forced |
|---|---|---|
| Harness filter on list/search | a multi-harness user asks to filter | no filter |
| Server-level default harness | per-call repetition becomes annoying | per-call argument only |
| HTTP / remote transport | cross-machine sharing is requested | stdio only |
| Embeddings / hybrid search | workspace exceeds ~200 memories or misses are reported | token overlap |

## Risks
| Risk | Impact | Earliest way to retire it |
|---|---|---|
| opencode plugin drops unknown frontmatter keys (e.g. `harnesses`) when it rewrites a file | provenance lost on that file; core memories intact | document limitation; test round-trip; optionally patch plugin later |
| Client does not expose roots / launches server from unexpected cwd | memories land in wrong workspace | home-directory default + explicit `workspace` argument + git-root walk |
| Frontmatter parser/format drifts from plugin | one side misreads files | copy plugin parser; fixtures written by the plugin in tests |
| Concurrent writes from plugin and MCP | lost update | same `.lock` convention and `if_version`; keep writes short |
| MCP SDK breaking changes | maintenance churn | pin 1.32.x; isolate SDK use to `src/index.ts`/`src/tools.ts` |

## Amendments
| Date | Change | Approved by | ADR |
|---|---|---|---|
| 2026-12-31 | Initial version accepted | Saumitra Topinkatti | — |
| 2026-12-31 | CI and automatic release workflow recorded | Saumitra Topinkatti | 0006 |
| 2026-12-31 | Default workspace to home directory; added explicit workspace argument | Saumitra Topinkatti | 0007 |
