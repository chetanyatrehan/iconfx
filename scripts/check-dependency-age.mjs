// Fails when any package in package-lock.json, direct or indirect, was
// published less than 14 days ago. New versions are where most malicious
// releases hide, and they are usually caught and removed within two weeks.
//
// Update dependencies with a cut-off date, so npm only picks old enough versions:
//   npm install --before=YYYY-MM-DD   (today minus 14 days)
//
// Run from the repository root: npm run deps:age
import { readFileSync } from "node:fs";

const MIN_DAYS = 14;
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));

/** Every name@version in the lockfile, once. Workspace links are skipped. */
const packages = new Map();
for (const [path, entry] of Object.entries(lock.packages ?? {})) {
  if (!path.startsWith("node_modules/") || !entry.version || entry.link) continue;
  const name = path.slice(path.lastIndexOf("node_modules/") + "node_modules/".length);
  packages.set(`${name}@${entry.version}`, { name, version: entry.version });
}

const now = Date.now();
const tooNew = [];
const failed = [];
const list = [...packages.values()];

/** How long one registry request may take, and how often a failed one is tried again. */
const TIMEOUT_MS = 30_000;
const ATTEMPTS = 3;

/** A package's registry document. A request that hangs or drops is tried again. */
async function fetchPackument(name) {
  const url = `https://registry.npmjs.org/${name.replaceAll("/", "%2f")}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (attempt >= ATTEMPTS) throw error;
    }
  }
}

// Twenty registry requests at a time.
for (let i = 0; i < list.length; i += 20) {
  await Promise.all(
    list.slice(i, i + 20).map(async ({ name, version }) => {
      try {
        const published = (await fetchPackument(name)).time?.[version];
        if (!published) throw new Error("no publish date");
        const days = (now - new Date(published).getTime()) / 86_400_000;
        if (days < MIN_DAYS)
          tooNew.push(`${name}@${version} (published ${published.slice(0, 10)})`);
      } catch (error) {
        failed.push(`${name}@${version}: ${error instanceof Error ? error.message : error}`);
      }
    }),
  );
}

if (failed.length > 0) {
  console.error(`Could not check ${failed.length} packages:\n  ${failed.join("\n  ")}`);
  process.exit(1);
}
if (tooNew.length > 0) {
  console.error(
    `${tooNew.length} packages are less than ${MIN_DAYS} days old:\n  ${tooNew.sort().join("\n  ")}`,
  );
  console.error("\nResolve them again with: npm install --before=<today minus 14 days>");
  process.exit(1);
}
console.log(`${list.length} packages checked, all at least ${MIN_DAYS} days old`);
