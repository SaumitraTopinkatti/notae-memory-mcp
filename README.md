# notae-memory-mcp

Workspace-scoped markdown memory for any MCP-capable coding harness. It exposes the same seven memory tools as the [opencode-memory](https://github.com/SaumitraTopinkatti/opencode-memory) plugin over stdio MCP, reads and writes the same on-disk files, and accepts an optional `harness` nickname to record which harness wrote a memory.

## Shared storage

By default the server uses the existing opencode-memory root:

- `$OPENCODE_MEMORY_DIR` if set
- else `%LOCALAPPDATA%/opencode-memory` on Windows
- else `$XDG_DATA_HOME/opencode-memory` (falling back to `~/.local/share/opencode-memory`)

Layout is identical to the plugin: `workspaces/<slug>--<hash12>/<name>.md` plus `.workspace.json` reverse records. The workspace is resolved per tool call in this order: an explicit `workspace` argument (absolute folder path, `~` expands to home), else the first usable MCP client root, else the user's home directory. The chosen path is upgraded to the nearest `.git` ancestor when inside a repo; filesystem roots are refused. That means opencode (via the plugin) and any MCP client share one memory pool immediately, with no migration — and clients that expose no MCP roots (e.g. Watt Terminal) default to the home directory without extra configuration.

Each memory is a kebab-case `.md` file (≤50 chars + `.md`) with frontmatter (`name`, `description`, `tags`, `aliases`, `sessions`, `harnesses`, `updated`) and a compact bullet body capped at 4096 bytes. Writes are atomic under a per-workspace `.lock`; `if_version` enables optimistic concurrency; a fixed secret-pattern scrubber refuses obvious keys/tokens.

## Tools

| Tool | Arguments | Notes |
|---|---|---|
| `memory_list` | `scope?` (`workspace`/`all`), `limit?`, `harness?`, `workspace?` | Names + descriptions + tags + `harnesses`; no bodies |
| `memory_read` | `names: string[]`, `harness?`, `workspace?` | Returns content, version token, `harnesses` per file |
| `memory_write` | `name`, `content`, `description?`, `tags?`, `if_version?`, `harness?`, `workspace?` | Create or fully rewrite; records `harness` |
| `memory_edit` | `name`, `old`, `new`, `if_version?`, `harness?`, `workspace?` | Exact string replacement; records `harness` |
| `memory_rename` | `old`, `new`, `harness?`, `workspace?` | Old name becomes an alias; records `harness` |
| `memory_delete` | `name`, `if_version?`, `harness?`, `workspace?` | Deletes the file |
| `memory_search` | `query`, `scope?` (`all`/`workspace`), `k?`, `harness?`, `workspace?` | Token-overlap search across workspaces, current workspace boosted; hits include `harnesses` |

`harness` is optional on every tool. Mutating calls add the nickname to the memory's `harnesses` frontmatter list (trimmed, deduped case-insensitively, capped at 20, oldest dropped); read-only calls ignore it. Harness is provenance only — it never filters or partitions memories.

`workspace` is optional on every tool and overrides the client root and home default. It must be an absolute folder path (leading `~` expands to the home directory) to an existing directory; it is canonicalized, upgraded to the nearest `.git` ancestor inside a repo, and rejected with a `memory:` error if empty, relative, missing, not a directory, or a filesystem root.

## Build

Requires Node.js >= 18 and npm. The package is `private: true` and distributed from source, not npm.

```sh
git clone https://github.com/SaumitraTopinkatti/notae-memory-mcp.git
cd notae-memory-mcp
npm ci
npm run build
```

Run with `node /path/to/notae-memory-mcp/dist/src/index.js` over stdio.

## Client configuration

Claude Code (project `.mcp.json` or `claude mcp add`):

```json
{
  "mcpServers": {
    "notae-memory": {
      "command": "node",
      "args": ["/path/to/notae-memory-mcp/dist/src/index.js"]
    }
  }
}
```

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.notae-memory]
command = "node"
args = ["/path/to/notae-memory-mcp/dist/src/index.js"]
```

opencode (`opencode.json`):

```json
{
  "mcp": {
    "notae-memory": {
      "type": "local",
      "command": ["node", "/path/to/notae-memory-mcp/dist/src/index.js"]
    }
  }
}
```

If the opencode plugin uses a custom `OPENCODE_MEMORY_DIR`, give the MCP server the same variable in its client config.

Clients without MCP roots (like Watt Terminal) resolve to the home directory by default. To target a project folder, pass `workspace` on the tool call or set the server's working folder to that directory.

## Development

- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — `biome check .`
- `npm run format` — `biome check --write .`
- `npm test` — builds and runs `node --test dist/test/` (unit tests plus a spawned stdio MCP server test)

## Releasing

`package.json` is the single version source. Bump `version`, merge to `main`; GitHub Actions runs typecheck, lint and tests, then automatically creates tag `v<version>` and publishes a GitHub release with `notae-memory-mcp-<version>.tgz` (aborted gracefully if that version is already released). If a tag exists without a release, rerun the workflow to resume release creation. To roll back a bad release, publish a new patch version rather than moving a tag.

## Limitations

- No auto-checkpoint / background consolidation — that stays in the opencode-memory plugin. There are seven tools, no `memory_auto`.
- Search is token-overlap only; no embeddings or FTS. Files are scanned fresh on each search instead of using a shared `search-index.json` cache.
- The opencode plugin ignores unknown frontmatter keys and drops `harnesses` when it rewrites a file; provenance for that file resets on a plugin edit, while the memory's core fields survive.
- The secret scrubber is pattern-based (a fixed list), not a guarantee — never store secrets in memories.
- Storage is local files only; no HTTP transport, remote sync or multi-machine replication.
- One 4096-byte cap per file; split large topics.

## Founding documents

- [PHILOSOPHY.md](./PHILOSOPHY.md) — what this is, what it is not, and the scope gate
- [docs/BLUEPRINT.md](./docs/BLUEPRINT.md) — stack, components, layout, MVP and milestones
- [RULES.md](./RULES.md) — rules
- [docs/decisions/](./docs/decisions/) — ADRs

## License

MIT — see [LICENSE](./LICENSE).
