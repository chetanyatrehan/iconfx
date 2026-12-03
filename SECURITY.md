# Security policy

## Supported versions

Only the latest published version receives fixes.

## Reporting a vulnerability

Please do not open a public issue. Use GitHub's private reporting instead: open the **Security** tab of this repository and choose **Report a vulnerability**.

You should get a reply within 7 days.

## How this project limits supply-chain risk

- The published package has zero runtime dependencies and no install scripts.
- Only the `dist` folder is published (`files: ["dist"]`). CI checks the file list on every push, and it is reviewed again before each release.
- Icons are real React elements built from plain data. The code never uses `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function`, and a test checks this.
- From the second release on, versions are staged from GitHub Actions with npm Trusted Publishing, so no npm token exists to leak, and each version has a provenance statement linking it to its source commit. A version goes live only after a maintainer approves it with two-factor authentication.
- Dev dependencies are pinned to exact versions, and every package in the lockfile, direct or indirect, was published at least 14 days before it was added. CI checks this on every push (`npm run deps:age`), and installs use the committed lockfile with `npm ci`.
- `ignore-scripts=true` stops dependency install scripts from running.
- CI runs `npm audit signatures` to verify registry signatures.
- GitHub Actions are pinned to commit SHAs and run with a read-only token.
- Dependabot waits 14 days before proposing new versions.
