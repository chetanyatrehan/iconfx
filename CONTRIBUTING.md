# Contributing

## Setup

Requires Node.js 22 or newer.

```sh
git clone https://github.com/chetanyatrehan/iconfx.git
cd iconfx
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`. Install scripts are disabled in `.npmrc`.

## Repository layout

| Path               | What it holds                                                                  |
| ------------------ | ------------------------------------------------------------------------------ |
| `icons/`           | The source of every icon: three variant SVGs, `meta.json` and `animation.json` |
| `packages/iconfx/` | The npm package. `src/generated/` is written by the build script, not by hand  |
| `apps/docs/`       | The documentation site, deployed on Vercel from `apps/docs/vercel.json`        |
| `apps/sheet/`      | The contact sheet for reviewing icons                                          |
| `scripts/`         | The icon linter, the build script and release helpers                          |

## Commands

Run from the repository root:

| Command                 | What it does                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------- |
| `npm run icons:lint`    | Checks every icon against [ICON_GUIDELINES.md](ICON_GUIDELINES.md)                      |
| `npm run icons:build`   | Generates components, SVG strings and `.svg` files into `packages/iconfx/src/generated` |
| `npm run sheet:dev`     | Builds the icons and opens the contact sheet with hot reload                            |
| `npm run docs:dev`      | Builds the icons and opens the docs site with hot reload                                |
| `npm run docs:build`    | Builds the docs site into `apps/docs/dist`                                              |
| `npm run preview:image` | Rebuilds the README preview image, `apps/docs/public/preview.svg`                       |
| `npm run deps:age`      | Checks that every locked package is at least 14 days old                                |
| `npm run build`         | Builds the icons, then the package into `packages/iconfx/dist`                          |
| `npm test`              | Runs the package tests (Vitest) and the script tests (`node --test`)                    |
| `npm run typecheck`     | Type-checks the package, the contact sheet and the docs site                            |
| `npm run lint`          | Checks formatting and lint rules with Biome                                             |
| `npm run format`        | Applies Biome formatting and safe fixes                                                 |
| `npm run size`          | Builds, then checks the output against the size budget                                  |
| `npm run pack:check`    | Lists the files npm would publish and fails on anything unexpected                      |

`ignore-scripts=true` also turns off `pre` and `post` scripts, so commands that need generated files run `icons:build` themselves.

## Adding an icon

1. Read [ICON_GUIDELINES.md](ICON_GUIDELINES.md).
2. Create `icons/<name>/` with `line.svg`, `duo.svg`, `solid.svg`, `meta.json` and `animation.json`. Draw the icon from scratch: never copy or trace another icon set. Mark the moving pieces with `data-part`.
3. Run `npm run icons:lint` and fix every problem it reports.
4. Run `npm run sheet:dev` and check the icon at every size, on light and dark, with the grid overlay on, and its animation with **Animate** set to Loop.
5. Run `npm test`. A new icon changes the snapshot: check the diff, then update it with `npx vitest run -u` in `packages/iconfx`.

Icons are reviewed in batches of about 20 before they are merged.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `test:`, `build:`, `ci:`, `chore:`, `refactor:`, `perf:`, `style:`. Keep each commit to one logical change.

## Changesets

Any change that affects the published package (new icon, new prop, bug fix, behaviour change) needs a changeset:

```sh
npm run changeset
```

Pick the bump type and write one or two sentences for the changelog. Docs, tests and tooling changes do not need one.

## Adding a dependency

The package has zero runtime dependencies and should stay that way. New dev dependencies need a reason in the pull request, an exact version at least 14 days old, and a note of its weekly downloads and maintainers.

The 14-day rule covers indirect dependencies too. Install or update with a cut-off date, so npm only picks versions published before it:

```sh
npm install --before=YYYY-MM-DD   # today minus 14 days
```

`npm run deps:age` checks every package in the lockfile against the registry, and CI runs it on every push.

## Releasing

### The first release (1.0.0)

npm Trusted Publishing can only be set up for a package that already exists, so 1.0.0 is published once by hand:

1. Apply the changesets and build the npm README:

   ```sh
   npx changeset version
   npm run readme:npm
   ```

2. Build from a clean install and check the package contents:

   ```sh
   npm ci
   npm run build
   npm run pack:check
   ```

3. Commit as `chore: release 1.0.0`, push, and wait for CI to pass.
4. Publish from that commit with `npm publish -w packages/iconfx --access public`. npm asks for two-factor authentication.
5. Tag the commit so the release is traceable. A version tag starts the Release workflow, which would try to publish the same version again, so disable that workflow while the tag is pushed (`gh workflow disable release.yml`, push the tag, then `gh workflow enable release.yml`).
6. On npmjs.com, add a Trusted Publisher for the package: this repository, the `release.yml` workflow and the `npm` environment, allowed to stage only.

### Every later release

Releases go through the [Release workflow](.github/workflows/release.yml) when a version tag is pushed. It authenticates with npm Trusted Publishing, so there is no npm token to leak, and every version carries a provenance statement linking it to the commit and workflow run that built it. The workflow only stages the version; a maintainer makes it public by approving it with two-factor authentication.

1. Apply the pending changesets and rebuild the npm README:

   ```sh
   npx changeset version
   npm run readme:npm
   ```

2. Build and check the package contents:

   ```sh
   npm run build
   npm run pack:check
   ```

3. Commit as `chore: release x.y.z`, push, and wait for CI to pass.
4. Tag the commit and push the tag. The workflow checks that the tag matches the package version, runs every check again, and stages the version on npm:

   ```sh
   git tag vx.y.z
   git push origin vx.y.z
   ```

5. Approve the staged version on npmjs.com or with `npm stage approve <stage-id>`. Both ask for two-factor authentication.
