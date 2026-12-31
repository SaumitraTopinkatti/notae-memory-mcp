---
name: check-rules
description: Audit project rules across their defined scopes, report violations and recommendations, then act on the user's decisions.
---

# Check rules

Use when asked to audit one, several or all project rules, or for the full-scope review required after a rule is introduced or changes. Read `RULES.md` in full, relevant `AGENTS.md`, `PHILOSOPHY.md`, applicable ADRs and nearby project conventions. Identify the requested rules; if unspecified, check all applicable active rules. Each rule applies repository-wide unless it defines a narrower scope. Respect an explicitly requested narrower audit, but report it as partial rather than full compliance.

Inspect the entire selected scope using appropriate searches, targeted reading and suitable existing checks. Establish what each check actually covers; do not claim that a script proves subjective rules. Account for tracked and relevant untracked content, documented exclusions and inaccessible or generated areas. Preserve user changes. If scope, intent or a conflict cannot be resolved from the project, describe the uncertainty and ask only where needed.

**Report before fixing:** present a numbered finding for each violation with its rule ID and statement, location and evidence, impact, and your recommended action with reasoning grounded in the rules, ADRs and established conventions. Include meaningful alternatives and trade-offs when a choice exists. Also summarize rules and scope checked, checks actually run and results, exclusions, and anything not checked or uncertain. Say `None found` only for a fully checked scope; otherwise label results incomplete. Do not edit code, rules, records or configuration during the audit before the user decides.

For a durable baseline, use the project's existing audit-record convention if one exists; otherwise propose `.agents/rule-audits.md` as a compact per-rule record, outside `RULES.md`. After presenting the report, write or update a record only if authorized and permitted by project instructions; if not, include the same information in the report and treat it as unavailable for later reuse. Do not put secrets or private source excerpts in the record. Record the rule ID and exact rule/scope revision (or content hash), audit date, repository commit and relevant uncommitted state, selected scope and exclusions, methods/checks and results, findings and resolution status, and any unchecked areas. Never mark a partial audit complete.

Before relying on a prior baseline, locate the record and check that the same rule and scope apply and that changes since the audited state, including uncommitted and untracked files, have been accounted for. A missing or incomplete record, changed rule or scope, untraceable changes, or checks that no longer cover the scope makes the baseline unreliable: report that and perform a full audit when the workflow requires one. A record is evidence of what was checked at a point in time, not proof that later changes comply.

Ask the user to approve, reject or override each recommendation; they may explicitly approve all or a named subset. Do not treat silence as approval. After the user decides, carry out only the approved actions within their scope and existing permissions, verify the relevant results, and report fixed, remaining and unverified items. If an override conflicts with a higher-priority instruction or governed rule/ADR, explain the conflict and follow the applicable change process rather than silently bypassing it. Do not persist a new exception or rule change without its required approval.
