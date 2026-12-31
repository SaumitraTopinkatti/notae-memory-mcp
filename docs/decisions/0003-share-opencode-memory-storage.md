# 0003. Share the opencode-memory storage root and file format

> [!IMPORTANT]
> **Governed record. Read this before editing.** ADRs are the project's memory of *why*.
> - New ADRs start as `Proposed`. Only the user can move one to `Accepted`.
> - Once Accepted, the body is never rewritten. To change the decision, write a new ADR that supersedes this one; the only edit allowed here is setting the status to `Superseded by NNNN`, after user approval.
> - AI agents and implementers: creating an initial Proposed ADR is permitted when the user has requested the founding work. Never treat it as accepted without explicit approval; propose later ADRs and changes to existing records for approval first.

- Status: Accepted
- Date: 2026-12-31
- Deciders: Saumitra Topinkatti (AI-drafted, approved 2026-12-31)
- Affects: PHILOSOPHY §Goals, §Scope gate; BLUEPRINT §Stack, §Data flow

## Context
The goal is one shared memory pool across harnesses. The opencode-memory plugin already stores per-workspace memories as `workspaces/<slug>--<hash12>/*.md` with a `.workspace.json` reverse record under `$OPENCODE_MEMORY_DIR` (else `%LOCALAPPDATA%/opencode-memory` on Windows, `$XDG_DATA_HOME/opencode-memory` elsewhere). Its names, locks, limits, secret patterns and search scoring are already in use. MCP clients provide the project context differently: some expose `roots`, stdio servers usually inherit a cwd, and neither is guaranteed to be a git root.

## Options
1. **Same root, same format, same workspace keys**: plugin and MCP share files immediately / couples this project to the plugin's format, and plugin rewrites drop unknown frontmatter keys.
2. **New neutral root, same format**: cleaner naming / existing plugin memories are not shared without migration or env configuration.
3. **New root and new format**: free design / two bespoke memory stores; neither tool sees the other's memories.

## Decision
Option 1. Default root is the plugin's root; `OPENCODE_MEMORY_DIR` continues to override it. Workspace key is the same `<slug>--<hash12>` of the canonical path (git worktree root preferred, else directory; lowercase on Windows/macOS; filesystem roots refused). Frontmatter and body serialization mirror the plugin, with the additive `harnesses` field from ADR 0004. Search reads workspace files fresh on each call instead of consults the plugin's `search-index.json` cache, avoiding cross-tool cache races. MCP workspace resolution: first usable client root → nearest ancestor with `.git` → that path itself → fallback `process.cwd()`.

## Consequences
- Positive: zero-migration memory sharing with opencode-memory; one on-disk truth; any MCP harness joins the same pool.
- Negative / accepted costs: format is constrained by the plugin; the plugin drops `harnesses` when it rewrites a file (core memory fields survive); search rescans files each call (fine at small scale).
- Revisit if: the plugin format changes incompatibly, or the user wants a neutral root (superseding ADR required).
