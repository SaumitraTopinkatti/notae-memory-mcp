# CI and release guidance

Use this as a starting design after the user selects CI/releases. Clarify automatic publication versus draft/manual release first (recommend automatic); let the user change any default. Confirm project-specific build, platforms, checks and artifact needs. Do not publish, change repository settings or write over existing config without authorization. If versioned releases do not fit the project, adapt or skip them.

## Version source

- For a new project, start at `0.1.0`; on the first successful release run publish `v0.1.0` under the chosen release timing. Never reset an existing project without an explicit user choice.
- Inspect the real build setup and choose one authoritative version source. Examples: `package.json`; Python's `[project].version` in `pyproject.toml` when static. Python versions can instead be dynamic and supplied by a build backend, source file or tags: identify the actual authority and avoid a circular design that needs the new tag to determine the version before creating it.
- If no suitable source exists, create `version.txt` containing one line such as `v0.1.0`. Normalize the version for the ecosystem and use `v<version>` for the Git tag. If other files must repeat the value, document them and validate agreement; fail clearly on disagreement, missing or malformed values.
- Recommend `0.x.x` until the user approves `1.0.0`. As a project convention, use patch for compatible fixes, minor for features or breaking changes before 1.0, and call out breaking changes and migration actions. These defaults are adaptable and are not a claim that SemVer prescribes stability in `0.x`.

## PR and main checks

- Run applicable formatting, lint, types, tests and platform/runtime matrix on PRs and the release commit. Configure required checks to reflect actual PR jobs, not release-only jobs.
- Report dependency vulnerability findings in the CI job summary as warnings by default; continue CI despite findings. Show scope, advisory/severity and next action where available. If the scan fails or data is unavailable, say Not assessed with the reason, never None. The user may choose a stricter policy.
- Recommend Conventional Commits, e.g. `feat:`, `fix:`, `docs:`, `chore:` and `type(scope)!:` / `BREAKING CHANGE:`. Agree how this applies to merge commits and squash titles; if chosen, validate the messages that actually land on the release branch. Categories support, but do not replace, release-note content.
- If the structured PR note convention is selected, validate required fields and format before merge. Require an explicit reason for a PR with no release-note entry. Validation can check presence and syntax, not whether a claim is true.

## Release flow

1. On an eligible push to the release branch, pass the normal checks for the exact commit first. No PR run publishes or tags. The trigger branch and publishing policy must match the user's choice.
2. Read and validate the authoritative version and any mirrors; fetch sufficient history and tags. Check the remote for `v<version>`. A matching completed release skips release build/publication gracefully even if the branch has since advanced; checks still run. Never move a tag to force another release of the same version. An existing tag without a complete release is a partial failure, not a successful skip: safely resume against the tagged commit when possible, otherwise stop with recovery instructions.
3. If the tag is absent, build the project's distributable artifacts for the checked commit. Verify and collect them in one place; optionally generate SHA-256 checksums. Avoid publishing partial artifacts. Serialize release attempts or otherwise prevent concurrent runs from creating conflicting tags/releases.
4. Select the most recent applicable reachable release tag as the previous boundary, not the latest tag by timestamp. Generate notes for `previous..current`; for the first release use available history. Handle missing/shallow history, non-release tags and ambiguous ancestry explicitly; do not silently omit changes.
5. Create the tag at the verified commit, create the release with the agreed notes, attach and verify artifacts/checksums, then publish automatically or leave a draft according to the user's choice. Provide an idempotent rerun/recovery path for failures between tag creation, release creation and asset upload; do not overwrite an existing release or tag silently. Document release and rollback procedures.
6. Use minimum permissions: read for checks and write only for the release job. Avoid relying on a tag push made with `GITHUB_TOKEN` to trigger a separate workflow; perform the steps in the same workflow or use an explicitly supported alternative. Explain permission or branch-protection requirements.

## Release-note design

When selected, collect reviewed structured release-note entries for the changes in the release range. Ensure each landed change maps to its PR entry or an explicitly documented non-PR fallback; handle squash, merge and direct commits without double counting. Preserve or otherwise reliably retrieve the reviewed entries for the released commit; PR descriptions can change after merge. Missing required content should stop note generation with an actionable error, not produce fabricated or vague notes. Users can choose another design.

Use a title `v<version>` and these headings in order, omitting empty sections: **Breaking changes**, **Added**, **Fixed**, **Changed**, **Dependencies**, **Known issues**. Finish with a full-changelog comparison link when a previous tag exists. Within any section, each item follows this form:

```markdown
- **<Scope>** — <Concise caption: what happens now.>

  <Optional details. For behavior changes: Previously, ...>

  <Additional Markdown such as lists or links, when useful.>
```

Scope comes first in bold, followed by a caption; leave a blank line before details. For logic or behavior changes, state the current behavior before the previous behavior, concisely. Breaking changes also state migration steps. Link PRs, commits or advisories when useful. Use factual reviewed content, not guessed behavior.

```markdown
# v0.2.0

## Fixed

- **Gallery** — Search now includes archived images.

  Previously, archived images were omitted from search results.

**Full changelog:** v0.1.0...v0.2.0
```
