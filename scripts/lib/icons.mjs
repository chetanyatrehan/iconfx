// Finds and reads the icon sources in icons/.

/**
 * @typedef {{ offset?: number, transform?: string, opacity?: number, easing?: string }} Keyframe
 * @typedef {{ duration: number, easing: string, parts: Record<string, { origin?: [number, number], keyframes: Keyframe[] }> }} Animation
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { VARIANTS } from "./lint.mjs";

export const ICONS_DIR = join(import.meta.dirname, "..", "..", "icons");

/**
 * Lists icon folder names, sorted.
 *
 * @param {string} [dir]
 * @returns {string[]}
 */
export function listIcons(dir = ICONS_DIR) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

/**
 * Reads one icon's three variants and its metadata.
 *
 * @param {string} name
 * @param {string} [dir]
 */
export function readIcon(name, dir = ICONS_DIR) {
  const folder = join(dir, name);
  const svg = Object.fromEntries(
    VARIANTS.map((variant) => [variant, readFileSync(join(folder, `${variant}.svg`), "utf8")]),
  );
  const meta = JSON.parse(readFileSync(join(folder, "meta.json"), "utf8"));
  const animation = JSON.parse(readFileSync(join(folder, "animation.json"), "utf8"));
  return {
    name,
    /** @type {Record<"line" | "duo" | "solid", string>} */
    svg: /** @type {any} */ (svg),
    /** @type {{ category: string, tags: string[], kind?: "glyph" }} */
    meta,
    /** @type {Animation} */
    animation,
  };
}

/**
 * kebab-case folder name to the React component name: "arrow-right" -> "ArrowRightIcon".
 *
 * @param {string} name
 */
export function componentName(name) {
  return `${name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")}Icon`;
}
