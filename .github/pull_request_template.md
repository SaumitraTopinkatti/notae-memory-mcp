<!-- Adapt sections and checks to the project. Replace prompts with concrete, verified facts. Use None only when checked; use Not assessed / Not verified with a reason otherwise. Update this description after review so it matches the final diff. Before opening the PR, revisit each decision and fix missed work or record why it remains open. -->

## Summary

- **Outcome and why:**
- **Changes and affected areas:**
- **Issue:** Fixes / Refs / None
- **Out of scope:**

## Dependencies

<!-- List additions, removals, upgrades, downgrades and material transitive or lockfile changes. Explain why each is needed, or state None if checked. -->
| Dependency | Change (old → new) | Reason |
| --- | --- | --- |
| | | |

## Dependency vulnerabilities

- **Assessment:** tools/sources, date and scope; or Not assessed and why.
- **Findings:** severity, dependency/version, advisory, status and next action; None only if assessed and clear.
- **Deferred findings:** why deferred and where they are tracked; or None.

## Versioning

<!-- Choose one: no bump, patch, minor or major. Check all unreleased changes since the last release, not only this PR. -->
- **Choice and current → proposed version:**
- **Reason:** what changed for users/interfaces and why this level fits. If no bump, explain why a release is not needed and what would make one necessary.
- **Other unreleased changes included:**
- **Version sources/mirrors checked:** `package.json` (only version source)

## Release-note entries

<!-- For each releasable change, choose Breaking changes / Added / Fixed / Changed / Dependencies / Known issues. Use the format below. For behavior changes, explain what happens now, then what happened before. For breaking changes include migration action. If no release note is needed, explain why. -->

### <Category>

- **<Scope>** — <Concise caption: what happens now.>

  <Optional details in Markdown. For a behavior change: Previously, ...>

## Verification

- **Automated:** exact commands and actual results (`npm run typecheck`, `npm run lint`, `npm test`).
- **CI:** checks and status.
- **Manual checks:** completed and still needed.
- **Not verified / skipped and why:**

## Project rules and decisions

- **Rules added, changed or retired:** rule IDs, summary and reason; or None if checked.
- **Rules checked:** applicable rule IDs and scope reviewed, including a full-scope audit when a rule was introduced or its scope changed.
- **Violations or exceptions:** None if checked and clear; otherwise list each rule ID, affected location, reason, impact and next action.
- **Not checked:** scope or rules not verified, and why; use None only when all relevant checks were completed.
- **ADRs added or changed:** links or paths, status and decision summary; identify any superseded ADR and explain why. Use None if checked and none changed.
- **ADR needed but not included:** decision, reason and next action; or None if assessed and none is needed.

## Risks and follow-ups

- **Compatibility, migration and rollback:** (plugin storage format, workspace keys, frontmatter fields)
- **Security and privacy:**
- **Caveats / follow-ups:**

## Before opening

- [ ] The description matches the final diff; missing work was fixed or recorded with a next action.
- [ ] Version decision, dependencies and vulnerability assessment are explained.
- [ ] Release-note entries reflect the change, or their omission is justified.
- [ ] Verification is truthful; skipped and pending checks are explicit.
- [ ] Applicable rules and ADR changes were reviewed; remaining violations, exceptions and needed decisions are explained.
- [ ] Relevant docs, configuration and release impacts were considered.
