# 0005. Expose the seven memory tools only; no auto-checkpoint or host integration

> [!IMPORTANT]
> **Governed record. Read this before editing.** ADRs are the project's memory of *why*.
> - New ADRs start as `Proposed`. Only the user can move one to `Accepted`.
> - Once Accepted, the body is never rewritten. To change the decision, write a new ADR that supersedes this one; the only edit allowed here is setting the status to `Superseded by NNNN`, after user approval.
> - AI agents and implementers: creating an initial Proposed ADR is permitted when the user has requested the founding work. Never treat it as accepted without explicit approval; propose later ADRs and changes to existing records for approval first.

- Status: Accepted
- Date: 2026-12-31
- Deciders: Saumitra Topinkatti (AI-drafted, approved 2026-12-31)
- Affects: PHILOSOPHY §Non-goals; BLUEPRINT §External interfaces, §MVP

## Context
The opencode-memory plugin ships eight tools plus TUI toasts, slash commands, permission bootstrapping and an auto-checkpoint loop driven by opencode's `session.idle` event and child sessions. MCP gives a server only tool calls and client capabilities; there is no guaranteed idle hook, TUI, or child-session API. The user chose to drop auto-checkpoint from MCP v1.

## Options
1. **Seven CRUD/search tools only**: small, works identically in every harness / parity gap on auto-checkpoint.
2. **Keep `memory_auto` as a stored per-session flag**: API similarity / no consumer; misleading dead control.
3. **Consolidate on demand via MCP sampling**: could replace auto-checkpoint / sampling support is not universal and adds complexity well beyond v1.
4. **Port plugin host hooks**: exact opencode parity / harness-specific, contradicts the any-harness goal.

## Decision
Option 1. v1 exposes `memory_list`, `memory_read`, `memory_write`, `memory_edit`, `memory_rename`, `memory_delete`, `memory_search`. Auto-checkpoint, toasts/panel, slash commands and permission bootstrap are out of scope; MCP clients already surface registered tools directly. Future consolidation (e.g. via sampling) requires a superseding ADR and a fired Maybe-later trigger.

## Consequences
- Positive: small attack surface and predictable behavior across harnesses; no background work or session state.
- Negative / accepted costs: opencode's auto-checkpoint stays opencode-only; users expecting `memory_auto` over MCP won't find it.
- Revisit if: MCP sampling becomes commonly supported and the user wants background consolidation.
