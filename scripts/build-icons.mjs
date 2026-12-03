// Turns the icon sources in icons/ into the files the package is built from.
// Run from the repository root: npm run icons:build
//
// For every icon:
//   1. check it with the same rules as `npm run icons:lint`
//   2. optimise each variant with SVGO
//   3. convert the result into a plain data tree, with Duo's accent parts
//      replaced by a token the React component swaps for the accent colour
//   4. write a React component module, a raw SVG string and a .svg file
//
// Output goes to packages/iconfx/src/generated/, which is not committed.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync as writeFile } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { optimize } from "svgo";
import { componentName, listIcons, readIcon } from "./lib/icons.mjs";
import { lintSvg, ROOT_ATTRIBUTES, VARIANTS } from "./lib/lint.mjs";
import { parseSvg } from "./lib/svg.mjs";

const OUT = join(import.meta.dirname, "..", "packages", "iconfx", "src", "generated");

/** Stands in for the accent colour in the generated data. Kept in sync with src/create-icon.ts. */
const ACCENT = "$accent";
/** What the accent token becomes in raw SVG output. Kept in sync with src/create-icon.ts. */
const ACCENT_PAINT = "var(--iconfx-accent, #378ADD)";

/** @type {import("svgo").Config} */
const SVGO_CONFIG = {
  multipass: true,
  floatPrecision: 3,
  plugins: [
    {
      name: "preset-default",
      params: {
        overrides: {
          // Separate shapes stay separate, so animations can move one part of an icon.
          mergePaths: false,
          // Circles and other shapes stay readable in the output.
          convertShapeToPath: false,
        },
      },
    },
  ],
};

/**
 * @typedef {[string, Record<string, string>, IconNode[]?]} IconNode
 */

/**
 * Optimises one variant and returns its children as data.
 *
 * @param {string} source
 * @returns {IconNode[]}
 */
export function toNodes(source) {
  const optimised = optimize(source, SVGO_CONFIG).data;
  const root = parseSvg(optimised);
  return root.children.map((child) => toNode(child, ROOT_ATTRIBUTES.stroke));
}

/**
 * @param {import("./lib/svg.mjs").SvgElement} element
 * @param {string} inheritedStroke the stroke this element inherits from its parents
 * @returns {IconNode}
 */
function toNode(element, inheritedStroke) {
  const { "data-fx": fx, ...attributes } = element.attributes;
  const stroke = attributes.stroke ?? inheritedStroke;

  if (fx === "tint") {
    attributes.fill = ACCENT;
  } else if (fx === "accent") {
    if (attributes.fill === "currentColor") attributes.fill = ACCENT;
    if (stroke === "currentColor") attributes.stroke = ACCENT;
  }

  const children = element.children.map((child) => toNode(child, stroke));
  return children.length > 0 ? [element.name, attributes, children] : [element.name, attributes];
}

/** "fill-rule" -> "fillRule" */
const camel = (key) => key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

/**
 * Converts attribute names to React's camelCase.
 *
 * @param {IconNode[]} nodes
 * @returns {IconNode[]}
 */
function toReactNodes(nodes) {
  return nodes.map(([name, attributes, children]) => {
    const props = Object.fromEntries(
      // data-* and aria-* attributes keep their dashes in React.
      Object.entries(attributes).map(([key, value]) => [
        /^(?:data|aria)-/.test(key) ? key : camel(key),
        value,
      ]),
    );
    return children ? [name, props, toReactNodes(children)] : [name, props];
  });
}

const escapeAttribute = (value) =>
  String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

/**
 * Serialises nodes back to SVG markup, with the accent token as a CSS
 * variable so the colour can still be changed from a stylesheet.
 *
 * @param {IconNode[]} nodes
 * @returns {string}
 */
function toMarkup(nodes) {
  return nodes
    .map(([name, attributes, children]) => {
      /** @type {string[]} */
      const parts = [];
      /** @type {string[]} */
      const style = [];
      for (const [key, value] of Object.entries(attributes)) {
        // Part names only matter to the React animation, so plain SVG leaves them out.
        if (key === "data-part") continue;
        if (value === ACCENT) style.push(`${key}:${ACCENT_PAINT}`);
        else parts.push(`${key}="${escapeAttribute(value)}"`);
      }
      if (style.length > 0) parts.push(`style="${escapeAttribute(style.join(";"))}"`);
      // A group that only named an animation part has nothing left to say.
      if (name === "g" && parts.length === 0 && children) return toMarkup(children);
      const open = `<${name}${parts.length > 0 ? ` ${parts.join(" ")}` : ""}`;
      return children ? `${open}>${toMarkup(children)}</${name}>` : `${open}/>`;
    })
    .join("");
}

/**
 * @param {IconNode[]} nodes
 * @returns {string} a complete, standalone SVG document
 */
export function toSvgFile(nodes, strokeWidth = ROOT_ATTRIBUTES["stroke-width"]) {
  const root = Object.entries({ ...ROOT_ATTRIBUTES, "stroke-width": strokeWidth })
    .map(([key, value]) => `${key}="${value}"`)
    .join(" ");
  return `<svg ${root}>${toMarkup(nodes)}</svg>`;
}

/**
 * Prepares animation.json for the runtime: every keyframe gets an explicit
 * offset and easing, and each part's origin becomes a CSS transform-origin in
 * grid units ("12px 2.5px"), which SVG resolves against the 24 × 24 viewBox.
 *
 * @param {import("./lib/icons.mjs").Animation} animation
 */
export function toAnimation(animation) {
  return {
    duration: animation.duration,
    parts: Object.entries(animation.parts).map(([name, { origin, keyframes }]) => [
      name,
      origin ? `${origin[0]}px ${origin[1]}px` : null,
      keyframes.map((frame, index) => ({
        ...frame,
        offset: frame.offset ?? index / (keyframes.length - 1),
        easing: frame.easing ?? animation.easing,
      })),
    ]),
  };
}

/** Stroke width of a glyph's Solid variant. Kept in sync with src/create-icon.ts. */
const GLYPH_SOLID_STROKE = "2.5";

/** "arrow-right", "duo" -> "arrowRightDuo" */
const stringName = (name, variant) => camel(`${name}-${variant}`);

/** Every file this run writes, so files left over from removed icons can be deleted. */
const written = new Set();

/**
 * Writes a file only when its content changed. Files are never deleted and
 * rewritten, so a dev server watching them never sees a missing file.
 */
function writeFileSync(path, content) {
  written.add(path);
  let current;
  try {
    current = readFileSync(path, "utf8");
  } catch {
    current = undefined;
  }
  if (current !== content) writeFile(path, content);
}

/** Deletes generated files that this run did not write. */
function removeStale(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) removeStale(path);
    else if (!written.has(path)) rmSync(path);
  }
}

const HEADER = "// Generated by scripts/build-icons.mjs from icons/. Do not edit.\n";

function main() {
  const names = listIcons();
  const problems = names.flatMap((name) => {
    const icon = readIcon(name);
    return VARIANTS.flatMap((variant) =>
      lintSvg(icon.svg[variant], variant, icon.meta.kind).map(
        (problem) => `icons/${name}/${variant}.svg: ${problem}`,
      ),
    );
  });
  if (problems.length > 0) {
    for (const problem of problems) console.error(problem);
    console.error("\nIcons break the guidelines. Run `npm run icons:lint` for details.");
    process.exit(1);
  }

  mkdirSync(join(OUT, "icons"), { recursive: true });
  mkdirSync(join(OUT, "svg"), { recursive: true });

  const exports = [];
  const strings = [];
  const manifest = [];

  for (const name of names) {
    const icon = readIcon(name);
    const component = componentName(name);
    /** @type {Record<string, IconNode[]>} */
    const variants = {};

    for (const variant of VARIANTS) {
      const nodes = toNodes(icon.svg[variant]);
      variants[variant] = toReactNodes(nodes);
      // Glyphs have no shape to fill, so their Solid variant is drawn heavier instead.
      const glyphSolid = icon.meta.kind === "glyph" && variant === "solid";
      const file = toSvgFile(nodes, glyphSolid ? GLYPH_SOLID_STROKE : undefined);
      writeFileSync(join(OUT, "svg", `${name}-${variant}.svg`), `${file}\n`);
      strings.push(`export const ${stringName(name, variant)} = ${JSON.stringify(file)};`);
    }

    writeFileSync(
      join(OUT, "icons", `${name}.ts`),
      `${HEADER}
// Icons animate in the browser, so in React Server Components setups (such as
// the Next.js App Router) they are client components. Server components can
// still import and render them.
"use client";

import { createIcon } from "../../create-icon";

/** The "${name}" icon. Category: ${icon.meta.category}. */
export const ${component} = /* @__PURE__ */ createIcon(
  "${name}",
  ${JSON.stringify(variants)},
  ${JSON.stringify(toAnimation(icon.animation))},${icon.meta.kind === "glyph" ? "\n  { glyph: true }," : ""}
);
`,
    );
    exports.push(`export { ${component} } from "./icons/${name}";`);
    manifest.push({
      name,
      component,
      category: icon.meta.category,
      tags: icon.meta.tags,
      kind: icon.meta.kind ?? "shape",
    });
  }

  writeFileSync(join(OUT, "index.ts"), `${HEADER}${exports.join("\n")}\n`);
  writeFileSync(join(OUT, "strings.ts"), `${HEADER}${strings.join("\n")}\n`);
  writeFileSync(
    join(OUT, "manifest.ts"),
    `${HEADER}export const manifest = ${JSON.stringify(manifest, null, 2)} as const;\n`,
  );
  removeStale(OUT);
  console.log(`${names.length} icons built into packages/iconfx/src/generated`);
}

// Run only when started from the command line, not when imported by tests.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
