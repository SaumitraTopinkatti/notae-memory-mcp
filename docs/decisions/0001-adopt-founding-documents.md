# 0001. Adopt these founding documents and the change protocol

> [!IMPORTANT]
> **Governed record. Read this before editing.** ADRs are the project's memory of *why*.
> - New ADRs start as `Proposed`. Only the user can move one to `Accepted`.
> - Once Accepted, the body is never rewritten. To change the decision, write a new ADR that supersedes this one; the only edit allowed here is setting the status to `Superseded by NNNN`, after user approval.
> - AI agents and implementers: creating an initial Proposed ADR is permitted when the user has requested the founding work. Never treat it as accepted without explicit approval; propose later ADRs and changes to existing records for approval first.

- Status: Accepted
- Date: 2026-12-31
- Deciders: Saumitra Topinkatti (AI-drafted, approved 2026-12-31)
- Affects: PHILOSOPHY.md, RULES.md, docs/BLUEPRINT.md

## Context
notae-memory-mcp is a new project with a small, clear purpose: the memory plugin for opencode, exposed over MCP for every harness. Without written boundaries, scope will drift toward generic memory features. The project is AI-assisted, so implicit norms will not survive.

## Options
1. **No founding docs**: fast to start / no shared reference; scope and rules drift as requests arrive.
2. **README only**: lightweight / decisions and non-goals get lost in prose.
3. **Founding docs (PHILOSOPHY, BLUEPRINT, RULES, ADRs) with governed headers and explicit approval protocol**: some upfront paperwork / durable direction, decisions and rules every agent can read in one pass.

## Decision
Adopt option 3. PHILOSOPHY constrains BLUEPRINT and RULES; ADRs record decisions; AI agents may draft and propose but only the user approves changes to governed documents.

## Consequences
- Positive: scope gate and non-goals are explicit; ADRs preserve why; agents share one source of truth.
- Negative / accepted costs: documents must be maintained through a proposal/approval loop.
- Revisit if: the overhead proves disproportionate for a small project and the user chooses to simplify the protocol via a superseding ADR.
