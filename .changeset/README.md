# Changesets

This folder holds pending release notes. Each user-facing change adds one file here with `npm run changeset`.

When a release is cut, Changesets combines these files into `packages/iconfx/CHANGELOG.md`, bumps the version, and deletes them.

See [CONTRIBUTING.md](../CONTRIBUTING.md#changesets) for when a changeset is needed.
