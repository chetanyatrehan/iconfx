// Builds apps/docs/public/preview.svg: a strip of icons in Line, Duo and
// Solid for the README. The icons play their own animations, one after the
// other like a wave, with CSS inside the SVG, so the image moves on GitHub
// and npm too. Nothing moves when the viewer prefers reduced motion.
//
// It is served by the docs site, so the image works on GitHub and npm.
// Run from the repository root: npm run preview:image
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { toAnimation, toNodes } from "./build-icons.mjs";

const ICON_DIR = "icons";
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
const ACCENT = "#2453D6";
const SIZE = 48;
const GAP = 40;
const PAD = 44;
const ROW = SIZE + 2 * 28;
const width = PAD * 2 + ICONS.length * SIZE + (ICONS.length - 1) * GAP;
const height = ROWS.length * ROW;

/** One full wave across the sheet, in milliseconds; each icon moves once per wave. */
const CYCLE = 5200;
/** How much later each column, and each row, starts than the one before it. */
const COLUMN_DELAY = 150;
const ROW_DELAY = 90;

/** Stroke width of a glyph's Solid variant, as in the library. */
const GLYPH_SOLID_STROKE = "2.5";

const escapeAttribute = (value) =>
  String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

/** Serialises icon nodes. Animated parts get a class instead of data-part, for the CSS. */
function toMarkup(nodes, partClass) {
  return nodes
    .map(([name, attributes, children]) => {
      const parts = [];
      for (const [key, value] of Object.entries(attributes)) {
        if (key === "data-part") parts.push(`class="${partClass(value)}"`);
        else parts.push(`${key}="${escapeAttribute(value === "$accent" ? ACCENT : value)}"`);
      }
      const open = `<${name}${parts.length > 0 ? ` ${parts.join(" ")}` : ""}`;
      return children ? `${open}>${toMarkup(children, partClass)}</${name}>` : `${open}/>`;
    })
    .join("");
}

/** CSS keyframes for one part, with the motion squeezed into the start of the cycle. */
function keyframesRule(id, keyframes, scale) {
  const frames = keyframes.map((frame) => {
    const declarations = [];
    if (frame.transform !== undefined) declarations.push(`transform:${frame.transform}`);
    if (frame.opacity !== undefined) declarations.push(`opacity:${frame.opacity}`);
    declarations.push(`animation-timing-function:${frame.easing}`);
    return `${+(frame.offset * scale * 100).toFixed(3)}%{${declarations.join(";")}}`;
  });
  return `@keyframes ${id}{${frames.join("")}}`;
}

const styles = [];
/** Names of the keyframes already written. */
const written = new Set();

/** One icon, sized, placed and coloured, nested as its own <svg>. */
function icon(name, variant, row, column, x, y, color) {
  const meta = JSON.parse(readFileSync(join(ICON_DIR, name, "meta.json"), "utf8"));
  const animation = toAnimation(
    JSON.parse(readFileSync(join(ICON_DIR, name, "animation.json"), "utf8")),
  );
  const nodes = toNodes(readFileSync(join(ICON_DIR, name, `${variant}.svg`), "utf8"));
  const prefix = `i${row}${column}`;
  const used = new Set();
  const markup = toMarkup(nodes, (part) => {
    used.add(part);
    return `${prefix}-${part}`;
  });

  const delay = column * COLUMN_DELAY + row * ROW_DELAY;
  const scale = animation.duration / CYCLE;
  for (const [part, origin, keyframes] of animation.parts) {
    if (!used.has(part)) continue;
    // The keyframes are the same in every row, so each part's are written once.
    const frames = `k-${name}-${part}`;
    if (!written.has(frames)) {
      written.add(frames);
      styles.push(keyframesRule(frames, keyframes, scale));
    }
    styles.push(
      `.${prefix}-${part}{transform-box:view-box;${origin ? `transform-origin:${origin};` : ""}animation:${frames} ${CYCLE}ms ${delay}ms infinite}`,
    );
  }

  const strokeWidth = meta.kind === "glyph" && variant === "solid" ? GLYPH_SOLID_STROKE : "1.75";
  return (
    `<svg x="${x}" y="${y}" width="${SIZE}" height="${SIZE}" viewBox="0 0 24 24" fill="none" ` +
    `stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" ` +
    `color="${color}" aria-hidden="true">${markup}</svg>`
  );
}

const rows = ROWS.map(({ variant, background, color }, row) => {
  const y = row * ROW;
  const icons = ICONS.map((name, column) =>
    icon(name, variant, row, column, PAD + column * (SIZE + GAP), y + (ROW - SIZE) / 2, color),
  ).join("");
  return `<rect y="${y}" width="${width}" height="${ROW}" fill="${background}"/>${icons}`;
});

const grid = [];
for (let x = 0; x <= width; x += 24) grid.push(`M${x} 0v${height}`);
for (let y = 0; y <= height; y += 24) grid.push(`M0 ${y}h${width}`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="iconfx icons in Line, Duo and Solid, playing their animations">
<title>iconfx icons in Line, Duo and Solid, playing their animations</title>
<style>${styles.join("")}@media (prefers-reduced-motion:reduce){*{animation:none}}</style>
${rows.join("\n")}
<path d="${grid.join("")}" stroke="${ACCENT}" stroke-opacity=".08" stroke-width="1" fill="none"/>
<rect x=".75" y=".75" width="${width - 1.5}" height="${height - 1.5}" fill="none" stroke="#1f2226" stroke-width="1.5"/>
</svg>
`;
writeFileSync(OUT, svg);
console.log(`${OUT} written (${width} × ${height}, ${(svg.length / 1024).toFixed(1)} kB)`);
