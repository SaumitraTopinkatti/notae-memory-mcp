# 0004. Record optional harness nickname as frontmatter provenance

> [!IMPORTANT]
> **Governed record. Read this before editing.** ADRs are the project's memory of *why*.
> - New ADRs start as `Proposed`. Only the user can move one to `Accepted`.
> - Once Accepted, the body is never rewritten. To change the decision, write a new ADR that supersedes this one; the only edit allowed here is setting the status to `Superseded by NNNN`, after user approval.
> - AI agents and implementers: creating an initial Proposed ADR is permitted when the user has requested the founding work. Never treat it as accepted without explicit approval; propose later ADRs and changes to existing records for approval first.

- Status: Accepted
- Date: 2026-12-31
- Deciders: Saumitra Topinkatti (AI-drafted, approved 2026-12-31)
- Affects: PHILOSOPHY §Goals (3); BLUEPRINT §Components, §Data flow, §External interfaces

## Context
Harnesses share one memory pool, so a reader may want to know which harness wrote or last touched a memory ("Codex", "Claude Code", "opencode", ...). The user asked for an optional harness nickname the caller can provide. MCP has no session-idle or host-session identity, so provenance must be explicit and optional. The existing format has a `sessions` list; the plugin preserves `sessions` on rewrite but ignores unknown frontmatter keys on read and drops them on write.

## Options
1. **No provenance**: simplest / no ability to tell which harness contributed a memory.
2. **Per-call optional `harness` argument, recorded as a `harnesses` frontmatter list, shown in list/read/search**: explicit, additive, compatible on read / the plugin drops the field when it rewrites a file; requires an extra frontmatter key.
3. **Store harness in `sessions` field**: plugin preserves it / conflates harness identity with session IDs and shares the 20-entry cap/semantics.
4. **Separate directories per harness**: strict attribution / breaks the shared-pool goal (explicit non-goal).

## Decision
Option 2. Every tool accepts an optional `harness` string. Mutating calls (`memory_write`, `memory_edit`, `memory_rename`) add the sanitized nickname to the file's `harnesses` frontmatter array (deduped, oldest dropped beyond 20 entries); read-only calls accept and ignore it. `memory_list`, `memory_read` and `memory_search` include `harnesses` in their results. Harness is provenance only: it never filters, scopes or partitions storage in v1.

## Consequences
- Positive: shared pool keeps attribution visible; additive change to format; plugin can still read the file's name/description/tags/body.
- Negative / accepted costs: opencode plugin rewrites drop `harnesses` (provenance for that file resets); extra field to keep in sync with plugin parsing; no server-level default harness yet.
- Revisit if: a caller needs filtering by harness (Maybe-later), or the plugin adds support for preserving unknown keys.
