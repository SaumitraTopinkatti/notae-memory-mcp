# 0006. GitHub Actions CI with automatic releases on version bump

> [!IMPORTANT]
> **Governed record. Read this before editing.** ADRs are the project's memory of *why*.
> - New ADRs start as `Proposed`. Only the user can move one to `Accepted`.
> - Once Accepted, the body is never rewritten. To change the decision, write a new ADR that supersedes this one; the only edit allowed here is setting the status to `Superseded by NNNN`, after user approval.
> - AI agents and implementers: creating an initial Proposed ADR is permitted when the user has requested the founding work. Never treat it as accepted without explicit approval; propose later ADRs and changes to existing records for approval first.

- Status: Accepted
- Date: 2026-12-31
- Deciders: Saumitra Topinkatti (approved 2026-12-31)
- Affects: BLUEPRINT §Stack, §Milestones; RULES `REL-01`, `REL-02`

## Context
The user chose a PR template and GitHub Actions CI. The package is private and distributed from source, with `package.json` as the authoritative version. The project needs checks that match the PR workflow and a release path that does not rely on moving tags.

## Options
1. **GitHub Actions checks + automatic release on version bump**: every push to `main` runs checks; when `package.json` has a version with no `v<version>` release yet, the workflow builds, packs and publishes a GitHub release (recommended) / releases happen immediately on merge.
2. **Checks only, manual releases**: same CI / more manual steps, easy to forget.
3. **Draft releases published by hand**: same CI / adds a manual gate the user did not ask for.

## Decision
Option 1. `.github/workflows/ci.yml` runs typecheck, lint, tests and build on PRs and pushes to `main`. On a successful `main` run, a release job reads the version from `package.json`, skips if `v<version>` is already released, otherwise builds, packs, tags `v<version>`, and publishes a GitHub release with the tarball. Releases serialize through a concurrency group; an existing tag without a release resumes by creating the release on that tag. Checks job has read permissions; only the release job gets `contents: write`.

## Consequences
- Positive: releasing is a version bump; no tag moves; artifacts are attached to every release.
- Negative / accepted costs: releases publish automatically on merge; workflows need runner minutes and Node setup.
- Revisit if: the package becomes npm-published or releases need manual approval (superseding ADR).
