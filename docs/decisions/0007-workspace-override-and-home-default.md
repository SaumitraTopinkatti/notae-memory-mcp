# 0007. Default workspace to the home directory and add an explicit workspace argument

> [!IMPORTANT]
> **Governed record. Read this before editing.** ADRs are the project's memory of *why*.
> - New ADRs start as `Proposed`. Only the user can move one to `Accepted`.
> - Once Accepted, the body is never rewritten. To change the decision, write a new ADR that supersedes this one; the only edit allowed here is setting the status to `Superseded by NNNN`, after user approval.
> - AI agents and implementers: creating an initial Proposed ADR is permitted when the user has requested the founding work. Never treat it as accepted without explicit approval; propose later ADRs and changes to existing records for approval first.

- Status: Accepted
- Date: 2026-12-31
- Deciders: Saumitra Topinkatti (approved 2026-12-31)
- Affects: PHILOSOPHY §Maybe later; BLUEPRINT §Data flow, §External interfaces, §Deferred decisions; RULES `MCP-01`, `SEC-02`; README

## Context
Watt Terminal's MCP client does not advertise or answer MCP `roots`; its stdio launcher only sets a child cwd when the server's optional "Working folder" is configured, otherwise inheriting Watt's own process cwd. That produced a phantom workspace and hid existing memories (which live under the canonical home path `c:/users/sbtopzzz-ls5`). The PHILOSOPHY Maybe-later trigger "MCP roots / cwd resolution proves insufficient in a real harness" has fired. The user also wants the home directory to be the default workspace, not the server process cwd.

## Options
1. **Status quo (client cwd config)**: works with Watt's Working folder field / static per client, requires per-client configuration, and hides memories by default in clients without roots.
2. **Home directory default + optional per-call `workspace` argument** (chosen): zero-config default matches the user's profile-scoped memories; callers target a project folder explicitly per call; slightly larger tool schema and callers must pass `workspace` for non-home projects.
3. **Server-level env var** (e.g. `NOTAE_MEMORY_WORKSPACE`): zero call-site change / static per server process; cannot follow a project per call.
4. **Require MCP roots**: protocol-correct / depends on harness support; Watt lacks it.

## Decision
Option 2. Workspace resolution precedence per tool call:
1. explicit optional `workspace` string argument on any tool (absolute path; leading `~` expands to the home directory; must exist and be a directory; canonicalized with the same realpath/slash/lowercase rules; upgraded to the nearest `.git` ancestor inside a repo; filesystem roots refused);
2. first usable MCP client root;
3. `os.homedir()` (no longer `process.cwd()`).

All seven tools accept `workspace` optionally. `harness` provenance, storage layout, workspace keys, locks and search semantics are unchanged. `cwd` inheritance no longer influences workspace selection.

## Consequences
- Positive: clients without roots (Watt) land on the home workspace by default, matching existing home memories; any harness can target another project per call; no client config needed for the default.
- Negative / accepted costs: callers that relied on the server's process cwd as an implicit project scope must pass `workspace` or expose roots; tool schemas grow by one optional field; callers must pass an existing absolute directory.
- Revisit if: MCP clients universally support roots and dynamic roots updates, or per-call workspace passing proves too verbose (then a server-level default env var can be added by superseding ADR).
