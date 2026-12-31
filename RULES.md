# notae-memory-mcp: Rules

> [!IMPORTANT]
> **Governed document. Read this before editing.**
> - **Purpose:** concise project rules. Each applies throughout the repository unless it names a narrower scope. Higher-priority instructions and explicit user choices apply; `PHILOSOPHY.md` constrains these rules.
> - **Keep it current, with consent.** When work shows a rule is missing, outdated, unenforced or blocking legitimate work, *propose* an update. Don't work around it, and never change it silently.
> - **AI agents and implementers:** never edit this file on your own initiative. Present each material change and its reason as a clear standalone statement mapped to the exact diff; offer the diff on request. Edit only after the user explicitly approves the corresponding statements. Approval of a task is not approval to edit accepted material. During initial founding, unapproved portions of the initial Draft may be revised to prepare proposals; do not alter approved material without explicit approval. Existing stricter instructions take precedence.
> - **Protect the intent.** Never silently weaken a rule to make a task pass. Record decisions in an ADR or change log when the user chooses one or another applicable requirement calls for it. Do not edit or remove this header.
>
> Status: Accepted · Last changed: 2026-12-31

## How to read and apply rules
`ID` **Rule.** Optional: *Scope:* narrower than the repository; *Why:* short rationale; *Check:* review method; *Automation:* tool or script when useful. Rules are guidance by default; users may choose stricter requirements.

Read all rules before work. When a rule is introduced or its scope changes, audit its full scope. Report findings and recommendations first; make fixes only after the user decides. Report decisions, blockers and remaining violations. Record the scope, results and unchecked areas. Use the project audit-record convention, or `.agents/rule-audits.md` by default when authorized; see `.agents/skills/project-genesis/skills/check-rules/SKILL.md`. For later tasks, check affected areas; repeat the full audit when the rule changes, its baseline is unreliable or the user requests it. Do not present incomplete checks as complete.

## Scope (SCOPE)
- `SCOPE-01`: **New user-facing capability passes the scope gate in PHILOSOPHY.md.** *Why:* keeps the project what it was made to be. *Check:* review / agent instructions.
- `SCOPE-02`: **Non-goals are not implemented without a superseding ADR.** *Why:* direction changes must be deliberate. *Check:* review.
- `SCOPE-03`: **Accepted founding documents and approved draft material are edited only after explicit user approval of the specific change; initial unapproved drafts follow their headers.** *Why:* prevents gradual drift from the original purpose. *Check:* governed-document headers, agent instructions, review.

## Structure (STRUCT)
- `STRUCT-01`: **Top-level layout matches BLUEPRINT.md; new top-level directories need an ADR.**
- `STRUCT-02`: **`src/lib/` contains no MCP SDK imports and no imports from `src/index.ts` or `src/tools.ts`.** *Why:* keeps the memory core testable and reusable without the server. *Check:* review / grep for `@modelcontextprotocol` under `src/lib/`.
- `STRUCT-03`: **On-disk storage format, workspace key derivation and `.lock` convention stay compatible with the opencode-memory plugin; divergence requires an ADR.** *Check:* interop fixtures and tests.

## Code style & linting (STYLE)
- `STYLE-01`: **Biome formats and lints the repo (`npm run format` / `npm run lint`); checks pass before committing.** *Automation:* `biome check .`.
- `STYLE-02`: **TypeScript runs in strict mode and `npm run typecheck` is clean.**
- `STYLE-03`: **No inline lint-rule disables without a reason comment.**

## Naming (NAME)
- `NAME-01`: **Files and directories are kebab-case; memory names are kebab-case up to 50 chars plus `.md`.** *Check:* name normalization in `frontmatter.ts`.
- `NAME-02`: **Domain terms in code match the BLUEPRINT glossary (workspace, memory, memory root, harness, version token).**

## Git (GIT)
- `GIT-01`: **Commit messages follow Conventional Commits (`type(scope): summary`).**
- `GIT-02`: **One logical change per commit; unrelated drive-by changes are reported, not bundled.**
- `GIT-03`: **Never commit secrets, `.env*`, `node_modules/`, `dist/` or other build output.**

## Testing (TEST)
- `TEST-01`: **Core library code in `src/lib/` has unit tests under `test/`, with `npm test` as the single entry point.** *Check:* tests mirror module names.
- `TEST-02`: **Every bug fix adds a regression test.**
- `TEST-03`: **Tests use temporary directories and never touch the real memory root.** *Check:* set `OPENCODE_MEMORY_DIR` to a temp dir in test setup.

## Dependencies (DEP)
- `DEP-01`: **Runtime dependencies stay limited to `@modelcontextprotocol/sdk` and `zod`; adding another runtime dependency needs a stated reason in the change description.**
- `DEP-02`: **`package-lock.json` is committed; installs use the lockfile.**
- `DEP-03`: **Dependency audit findings are reported with severity and next action; a failed scan is reported as not assessed.**

## Errors & logging (ERR)
- `ERR-01`: **Tool handlers return MCP tool errors with actionable messages rather than crashing the server process; library code does not swallow errors.**
- `ERR-02`: **Errors and logs never include secret values or full memory bodies.**
- `ERR-03`: **Tool errors from the memory library keep the `memory: ...` message prefix used by the plugin.**

## Configuration & secrets (CONF)
- `CONF-01`: **Configuration is environment-only (`OPENCODE_MEMORY_DIR`); no config file in v1.**
- `CONF-02`: **Secrets are never stored in the repo or in memory files; the pattern scrubber runs before every write.**

## Security (SEC)
- `SEC-01`: **Every memory name is normalized and validated before any filesystem access; paths never escape the workspace directory.**
- `SEC-02`: **Workspaces are validated before use: filesystem roots and empty scopes are refused; an explicit `workspace` argument must be an absolute path (or `~`) to an existing directory and is canonicalized before use.**
- `SEC-03`: **Read-only tools (`memory_list`, `memory_read`, `memory_search`) do not create or modify files or directories.**

## Documentation (DOC)
- `DOC-01`: **README covers what/why, install/build, client configuration, tool shapes, shared-storage behavior and limitations, and links to founding docs.**
- `DOC-02`: **Behavior or format changes update README and docs through the governed-document process; significant decisions get an ADR.**

## MCP surface (MCP)
- `MCP-01`: **Tool names and input field names match the opencode-memory plugin (`memory_*`); additive fields such as `harness` or `workspace` stay optional.**
- `MCP-02`: **Tool outputs are machine-parseable JSON consistent with the plugin's shapes; additive fields such as `harnesses` are allowed.**
- `MCP-03`: **Mutations are reported successful only after the atomic write/rename completes; `if_version` conflicts are surfaced to the caller.**

## Release & versioning (REL)
- `REL-01`: **Version lives in `package.json`, starts at 0.1.0 and follows 0.x SemVer: patch for fixes, minor for features or breaking changes before 1.0.** *Check:* package.json.
- `REL-02`: **Release procedure and rollback are written in README or docs before the first public release.**

## Agents (AGENT)
- `AGENT-01`: **Agents read `PHILOSOPHY.md` and `RULES.md` before starting work and run the scope gate for new user-facing capability.**
- `AGENT-02`: **Agents propose governed-document changes for explicit user approval instead of editing them; significant decisions are proposed as ADRs.**
- `AGENT-03`: **Agents run the same checks as humans before claiming done: `npm run typecheck`, `npm test`, `npm run lint`.**

## Changing these rules
1. Prepare the exact diff and identify rule IDs added/changed/removed; present each material change and its reason as a standalone statement mapped to that diff, and offer the diff on request.
2. Only after explicit user approval: apply the edit. Use an ADR or Amendments log if the user chose one or another applicable instruction requires it.
3. If automated checks exist, update them as needed so their coverage matches the rule; otherwise explain how it is reviewed.
4. Retired rule IDs are never reused.
