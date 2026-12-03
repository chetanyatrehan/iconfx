// Builds apps/docs/public/preview.svg: a strip of icons in Line, Duo and
// Solid for the README. It is served by the docs site, so the image works on
// GitHub and npm. Run from the repository root after `npm run icons:build`:
//   npm run preview:image
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SVG_DIR = join("packages", "iconfx", "src", "generated", "svg");
const OUT = join("apps", "docs", "public", "preview.svg");

const ICONS = [
  "home",
  "bell",
  "heart",
  "search",
  "send",
  "mail",
  "camera",
  "cloud-rain",
  "settings",
  "lock",
];
const ROWS = [
  { variant: "line", background: "#eef0ed", color: "#1f2226" },
  { variant: "duo", background: "#e6e8e5", color: "#1f2226" },
  { variant: "solid", background: "#1f2226", color: "#eef0ed" },
];
const SIZE = 48;
const GAP = 40;
const PAD = 44;
const ROW = SIZE + 2 * 28;
const width = PAD * 2 + ICONS.length * SIZE + (ICONS.length - 1) * GAP;
const height = ROWS.length * ROW;

/** One icon file, resized and coloured, nested as its own <svg>. */
function icon(name, variant, x, y, color) {
  const source = readFileSync(join(SVG_DIR, `${name}-${variant}.svg`), "utf8").trim();
  return source
    .replace(
      'width="24" height="24"',
      `x="${x}" y="${y}" width="${SIZE}" height="${SIZE}" color="${color}" aria-hidden="true"`,
    )
    .replaceAll("var(--iconfx-accent, #2453D6)", "#2453D6");
}

const rows = ROWS.map(({ variant, background, color }, row) => {
  const y = row * ROW;
  const icons = ICONS.map((name, index) =>
    icon(name, variant, PAD + index * (SIZE + GAP), y + (ROW - SIZE) / 2, color),
  ).join("");
  return `<rect y="${y}" width="${width}" height="${ROW}" fill="${background}"/>${icons}`;
});

const grid = [];
for (let x = 0; x <= width; x += 24) grid.push(`M${x} 0v${height}`);
for (let y = 0; y <= height; y += 24) grid.push(`M0 ${y}h${width}`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="iconfx icons in Line, Duo and Solid">
<title>iconfx icons in Line, Duo and Solid</title>
${rows.join("\n")}
<path d="${grid.join("")}" stroke="#2453D6" stroke-opacity=".08" stroke-width="1" fill="none"/>
<rect x=".75" y=".75" width="${width - 1.5}" height="${height - 1.5}" fill="none" stroke="#1f2226" stroke-width="1.5"/>
</svg>
`;
writeFileSync(OUT, svg);
console.log(`${OUT} written (${width} × ${height})`);
