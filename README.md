# Shared GitHub Actions

Use on Linux with read-only contents access. Replace `FULL_COMMIT_SHA` with a reviewed
40-character commit from this repository. Neither action pushes, tags or publishes.

## Conventional PR title

Run on pull request opens, edits, reopens and synchronizations. The optional
`title` input defaults to the event's PR title. Python 3 checks the entire string;
the title is data, never a shell command. See [the accepted format](CONTRIBUTING.md).

```yaml
- uses: richardsamuels/actions/conventional-pr-title@FULL_COMMIT_SHA
```

## Android version

Check out the workflow repository at the workspace root. The default checkout
depth works, including for private GitHub.com repositories with `contents: read`.
For shallow checkouts, the action fetches the checked-out commit's history
and Android tags into a temporary bare repository, requesting no file contents.
It uses the job token for this fetch from the workflow repository, not the
checkout's remote or npm. The checkout stays shallow. If retrieval fails,
the action fails without outputs instead of assuming a first release.

Full checkouts use local history and must include all tags. Git cannot
distinguish omitted tags from a repository with no releases.

Pass one repository-relative Git pathspec per line without a magic prefix.
Outer whitespace and blank lines are ignored. At least one entry is required.
Git expands patterns such as `app/*.pro`, not the shell.

```yaml
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
  with:
    persist-credentials: false
- uses: richardsamuels/actions/android-version@FULL_COMMIT_SHA
  id: android
  with:
    paths: |
      android/
      server/internal/bsc/
```

Read `steps.android.outputs.version` and `steps.android.outputs.code` as strings.
Skip the build when both are empty: no first-parent commit touched a watched
path since the highest merged `v-android-X.Y.Z` tag. Other tags do not count.

| Watched history | Version | Code |
| --- | --- | --- |
| First build, no Android tags | 1.0.1 | 2 |
| Breaking change after 1.2.3 | 2.0.0 | merged Android tag count + 2 |
| Feature after 1.2.3 | 1.3.0 | same rule |
| Any other change after 1.2.3, including maintenance | 1.2.4 | same rule |

The highest bump wins. The action sets up Node 26.15.1 on the job PATH
and installs locked analyzer dependencies in its own directory. It requires
access to Node downloads and the npm registry, not a release token.
