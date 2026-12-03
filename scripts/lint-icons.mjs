// Checks every icon in icons/ against ICON_GUIDELINES.md.
// Exits with code 1 when any icon breaks a rule, which fails CI.
// Run from the repository root: npm run icons:lint
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ICONS_DIR, listIcons } from "./lib/icons.mjs";
import { lintAnimation, lintFolder, lintMeta, lintSvg, partsOf, VARIANTS } from "./lib/lint.mjs";

const names = listIcons();
let failures = 0;

for (const name of names) {
  const folder = join(ICONS_DIR, name);
  const files = readdirSync(folder);
  const problems = lintFolder(name, files).map((problem) => `icons/${name}: ${problem}`);

  let kind = "shape";
  if (files.includes("meta.json")) {
    const meta = readFileSync(join(folder, "meta.json"), "utf8");
    problems.push(...lintMeta(meta).map((problem) => `icons/${name}/meta.json: ${problem}`));
    try {
      kind = JSON.parse(meta).kind ?? "shape";
    } catch {
      // Reported by lintMeta.
    }
  }
  /** @type {Record<string, Set<string>>} */
  const partsByVariant = {};
  for (const variant of VARIANTS) {
    const file = `${variant}.svg`;
    if (!files.includes(file)) continue;
    const source = readFileSync(join(folder, file), "utf8");
    partsByVariant[variant] = partsOf(source);
    problems.push(
      ...lintSvg(source, variant, kind).map((problem) => `icons/${name}/${file}: ${problem}`),
    );
  }

  if (files.includes("animation.json")) {
    const animation = readFileSync(join(folder, "animation.json"), "utf8");
    problems.push(
      ...lintAnimation(animation, partsByVariant).map((problem) => `icons/${name}/${problem}`),
    );
  }

  for (const problem of problems) console.error(problem);
  failures += problems.length;
}

if (failures > 0) {
  console.error(`\n${failures} problem${failures === 1 ? "" : "s"} in ${names.length} icons`);
  process.exit(1);
}
console.log(`${names.length} icons checked, no problems`);
