# <Project name>: Rules

> [!IMPORTANT]
> **Governed document. Read this before editing.**
> - **Purpose:** concise project rules. Each applies throughout the repository unless it names a narrower scope. Higher-priority instructions and explicit user choices apply; `PHILOSOPHY.md` constrains these rules.
> - **Keep it current, with consent.** When work shows a rule is missing, outdated, unenforced or blocking legitimate work, *propose* an update. Don't work around it, and never change it silently.
> - **AI agents and implementers:** never edit this file on your own initiative. Present each material change and its reason as a clear standalone statement mapped to the exact diff; offer the diff on request. Edit only after the user explicitly approves the corresponding statements. Approval of a task is not approval to edit accepted material. During initial founding, unapproved portions of the initial Draft may be revised to prepare proposals; do not alter approved material without explicit approval. Existing stricter instructions take precedence.
> - **Protect the intent.** Never silently weaken a rule to make a task pass. Record decisions in an ADR or change log when the user chooses one or another applicable requirement calls for it. Do not edit or remove this header.
>
> Status: Draft | Accepted · Last changed: YYYY-MM-DD

## How to read and apply rules
`ID` **Rule.** Optional: *Scope:* narrower than the repository; *Why:* short rationale; *Check:* review method; *Automation:* tool or script when useful. Rules are guidance by default; users may choose stricter requirements.

Read all rules before work. When a rule is introduced or its scope changes, audit its full scope. Report findings and recommendations first; make fixes only after the user decides. Report decisions, blockers and remaining violations. Record the scope, results and unchecked areas. Use the project audit-record convention, or `.agents/rule-audits.md` by default when authorized; see `.agents/skills/project-genesis/skills/check-rules/SKILL.md`. For later tasks, check affected areas; repeat the full audit when the rule changes, its baseline is unreliable or the user requests it. Do not present incomplete checks as complete.

## Scope (SCOPE)
- `SCOPE-01`: **New user-facing capability passes the scope gate in PHILOSOPHY.md.** *Why:* keeps the project what it was made to be. *Enforced by:* review / agent instructions.
- `SCOPE-02`: **Non-goals are not implemented without a superseding ADR.** *Why:* direction changes must be deliberate. *Enforced by:* review.
- `SCOPE-03`: **Accepted founding documents and approved draft material are edited only after explicit user approval of the specific change; initial unapproved drafts follow their headers.** *Why:* prevents gradual drift from the original purpose. *Enforced by:* governed-document headers, agent instructions, review (optionally CODEOWNERS).

## Structure (STRUCT)
- `STRUCT-01`: **...**

## Code style & linting (STYLE)

## Naming (NAME)

## Git (GIT)

## Testing (TEST)

## Dependencies (DEP)

## Errors & logging (ERR)

## Configuration & secrets (CONF)

## Security (SEC)

## Documentation (DOC)

## CI (CI)

## Release & versioning (REL)

## <Type-specific section, e.g. API / CLI / AI>

## Agents (AGENT)
<Only if AI agents contribute; see rules-catalog §C.>

## Changing these rules
1. Prepare the exact diff and identify rule IDs added/changed/removed; present each material change and its reason as a standalone statement mapped to that diff, and offer the diff on request.
2. Only after explicit user approval: apply the edit. Use an ADR or Amendments log if the user chose one or another applicable instruction requires it.
3. If automated checks exist, update them as needed so their coverage matches the rule; otherwise explain how it is reviewed.
4. Retired rule IDs are never reused.
