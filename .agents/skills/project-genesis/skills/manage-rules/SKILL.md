---
name: manage-rules
description: Add, revise or retire a project's rules in RULES.md, then review the affected scope with the user.
---

# Manage rules

Use for a request to add, clarify, change or retire project rules. Read the full `RULES.md` if it exists, relevant `AGENTS.md`, `PHILOSOPHY.md`, applicable ADRs and existing conventions first. Respect their change and approval requirements; do not weaken an existing governed document silently.

If `RULES.md` does not exist and the user requested project founding or rule setup, prepare its initial Draft from the parent skill's `../../assets/rules-template.md`, adapting it to the project. Do not treat the rules as active or approved yet. Present their material statements for approval; revise only unapproved draft material as needed. Do not overwrite an existing file. Once approved, apply the workflow below and audit approved new rules across their scope. If there is no authorization to create the initial draft, present the proposal without writing it.

1. Translate the request into a short, concrete standalone rule. Give it a stable unique ID; use repository-wide scope unless a narrower scope is stated. Include rationale, review method and automation only when useful. Reuse or amend a related rule instead of creating conflicting duplicates; never reuse retired IDs.
2. Prepare the exact rule change and present its substance plainly, including the rule's scope and consequences. Follow the document's approval process. For accepted rules and already approved draft material, get explicit approval for the specific change before editing; initial unapproved draft material may be revised to prepare a proposal. Do not overwrite existing content or treat silence as consent. If a stricter rule or ADR conflicts, surface it and follow its change process.
3. Apply approved rule changes, plus any required records. If an ADR, audit log or automation is required by existing governance or selected by the user, handle it accordingly; otherwise do not impose them. Keep the whole rule list concise.
4. For a new rule or scope change, use the bundled `../check-rules/SKILL.md` workflow to audit the entire affected scope. Also audit changed requirements against their applicable scope. Report findings and recommendations before making fixes; get the user's decisions before proceeding. If the audit cannot be completed, report the uncovered scope and why rather than claiming compliance. Retired rules need no new compliance sweep.
