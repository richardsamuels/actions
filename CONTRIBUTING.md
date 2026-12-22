# Contributing

Open a PR against protected `master`. Use Conventional Commits for every commit
and the PR title: `type(scope)!: subject`. Scope and breaking marker are optional.
Use lowercase build, chore, ci, docs, feat, fix, perf, refactor, revert, style
or test. Scopes cannot contain whitespace or parentheses. Follow the colon
with one space and a nonblank subject. Explain breaking migrations in the body.

Squash only after **Conventional PR title** and **validation** pass on the current
head and title. Use the PR title and final description as the commit subject
and body. Merge does not publish or deploy. Consumers opt in by updating pins.

## Checks

From the root with Git, Python 3 and Node 26.15.1:

```sh
(cd android-version && npm ci --ignore-scripts --include=dev)
node --test
```

The tests exercise title inputs and isolated Git histories for both an app
with Gradle and ProGuard inputs and an Android client sharing server code.
Hosted read-only CI also calls both local actions on every PR, including
docs-only and mixed changes. It checks the event title and verifies version
and code from a tagged fixture. Never interpolate event text into scripts.

The private npm project lives beside the composite so callers need no release
tooling. Like the existing Android planners, it uses the semantic-release
commit analyzer with the conventionalcommits preset. The publishing engine
is intentionally omitted via legacy-peer-deps: Android requires a patch even
when the analyzer recommends no release, plus a separate tag-count code.
Commit the lockfile with dependency changes.

## Dependency maintenance

Pin external actions to verified full upstream commit IDs. Keep the matching
release tag beside each SHA as `# vX.Y.Z` so Renovate can track it.
Run `LOG_LEVEL=debug renovate --platform=local --dry-run=extract` from the
root. Check that each external action has a version and digest, that no
reference is marked `unversioned-reference`, and that npm lists the Android
project dependencies.

Keep the GitHub dependency graph and Dependabot alerts enabled. Renovate
checks Actions and npm daily, maintains the lockfile and handles vulnerability
alerts outside the schedule. Validate changes with
`renovate-config-validator --strict --no-global renovate.json`.
Keep Dependabot security updates on until a successful Renovate run confirms
both managers, alert access and PR permissions. Compare the graph with
workflow and composite pins and resolved npm packages. Investigate missing
coverage or blocked fixes promptly; restore security updates if coverage lapses.
