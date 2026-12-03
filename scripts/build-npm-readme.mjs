// Builds packages/iconfx/README.md (shown on npm) from the root README,
// turning links to repository files into full GitHub links, because npm
// visitors cannot open relative links.
// Run from the repository root: npm run readme:npm
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const REPO = "https://github.com/chetanyatrehan/iconfx/blob/main";
const root = process.cwd();
let text = readFileSync(join(root, "README.md"), "utf8");

text = text.replace("[MIT](LICENSE)", "MIT");
text = text.replace(/\]\((?!https?:|#)([^)]+)\)/g, (_, path) => `](${REPO}/${path})`);

if (/\]\((?!https?:|#)/.test(text)) throw new Error("a relative link is left in the npm README");
writeFileSync(join(root, "packages/iconfx/README.md"), text);
console.log("npm README written");
