# Spark Matrix explorer sync

The `/spark-matrix` page embeds an explorer whose source lives in the PRIVATE
repository [open-lakehouse/spark-matrix](https://github.com/open-lakehouse/spark-matrix)
(its `site/` directory). Because that repo is private, the Vercel build cannot
fetch it, so the built explorer bundle is vendored into this repo and committed:

| What | File |
|---|---|
| Built explorer bundle | `public/spark-matrix/explorer/` |
| Vendored data JSON | `src/data/spark-matrix/` |
| Sync script | `scripts/sync-spark-matrix.mjs` |
| Sync workflow | `.github/workflows/spark-matrix-sync.yml` |

## Automated refresh

The `Spark Matrix sync` workflow runs the sync script and, when it produces
changes under `public/spark-matrix/explorer/` or `src/data/spark-matrix/`,
opens a pull request. It never pushes to `main` and never auto-merges.

Triggers: manual (`workflow_dispatch`), a daily schedule, and
`repository_dispatch` with event type `spark-matrix-updated`.

### Required secret

`SPARK_MATRIX_TOKEN` — a GitHub token with read access
(`contents: read`) to `open-lakehouse/spark-matrix`. A fine-grained personal
access token scoped to that single repository is recommended. The workflow uses
it only to check out the source.

### Triggering from spark-matrix on push

To refresh automatically when `spark-matrix` changes, add a workflow in the
`spark-matrix` repo (not here) that sends a `repository_dispatch`:

```yaml
on:
  push:
    branches: [main]
jobs:
  notify:
    runs-on: ubuntu-latest
    steps:
      - name: Tell openlakehouse.io to refresh the explorer
        env:
          GH_TOKEN: ${{ secrets.OPENLAKEHOUSE_DISPATCH_TOKEN }}
        run: |
          gh api repos/open-lakehouse/openlakehouse.io/dispatches \
            -f event_type=spark-matrix-updated
```

`OPENLAKEHOUSE_DISPATCH_TOKEN` is a token (configured in the `spark-matrix`
repo) allowed to dispatch to `openlakehouse.io`.

> A GitHub Actions billing block on the `open-lakehouse` org may stop this
> workflow from running until billing is restored. The workflow is correct and
> ready regardless.

## Running it by hand

```sh
# with a local checkout of open-lakehouse/spark-matrix
node scripts/sync-spark-matrix.mjs /path/to/spark-matrix
bun run build
```
