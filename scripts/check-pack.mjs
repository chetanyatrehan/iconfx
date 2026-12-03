// Lists the files `npm pack` would put in the package and fails if anything
// other than the build output, package.json, README.md or LICENSE is there.
// Run from the repository root after a build: npm run pack:check
import { execFileSync } from "node:child_process";

const ALLOWED = /^(?:dist\/.+|package\.json|README\.md|LICENSE)$/;

const output = execFileSync("npm", ["pack", "--dry-run", "--json", "-w", "packages/iconfx"], {
  encoding: "utf8",
  shell: process.platform === "win32",
});
const [pack] = JSON.parse(output);
const files = pack.files.map((file) => file.path).sort();

for (const file of files) console.log(`  ${file}`);
const unexpected = files.filter((file) => !ALLOWED.test(file));
if (!files.some((file) => file === "dist/index.js")) unexpected.push("(dist/index.js is missing)");

if (unexpected.length > 0) {
  console.error(`\nUnexpected files in the package:\n${unexpected.join("\n")}`);
  process.exit(1);
}
console.log(`\n${files.length} files, ${(pack.size / 1024).toFixed(1)} kB packed, all expected`);
