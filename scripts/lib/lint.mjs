// The rules from ICON_GUIDELINES.md that a script can check.
// Every function returns a list of problems; an empty list means the icon passes.
import { boundingBox, shapePoints } from "./geometry.mjs";
import { parseSvg, walk } from "./svg.mjs";

export const VARIANTS = /** @type {const} */ (["line", "duo", "solid"]);

export const CATEGORIES = [
  "arrows",
  "ui",
  "actions",
  "files",
  "media",
  "communication",
  "devices",
  "user",
  "settings",
  "shopping",
  "weather",
  "dev",
];

/** The exact attributes of every icon's root `<svg>` element. */
export const ROOT_ATTRIBUTES = {
  xmlns: "http://www.w3.org/2000/svg",
  width: "24",
  height: "24",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.75",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
};

/** Geometry must stay inside the live area: the canvas minus 2 of padding. */
export const LIVE_AREA = { min: 2, max: 22 };
export const TINT_OPACITY = 0.16;

const TOLERANCE = 0.01;
const NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const SHAPES = new Set(["path", "circle", "ellipse", "rect", "line", "polyline", "polygon"]);
const GEOMETRY = new Set([
  "d",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "x",
  "y",
  "width",
  "height",
  "x1",
  "y1",
  "x2",
  "y2",
  "points",
]);
const PAINT = new Set(["fill", "stroke", "fill-rule", "fill-opacity", "data-fx", "data-part"]);
const PAINT_VALUES = new Set(["none", "currentColor"]);

/**
 * Checks one variant file of one icon.
 *
 * @param {string} source SVG source
 * @param {"line" | "duo" | "solid"} variant
 * @param {"shape" | "glyph"} [kind] "glyph" for icons with no closed shape, such as arrows
 * @returns {string[]}
 */
export function lintSvg(source, variant, kind = "shape") {
  const glyph = kind === "glyph";
  /** @type {string[]} */
  const problems = [];
  let root;
  try {
    root = parseSvg(source);
  } catch (error) {
    return [`cannot be parsed: ${error instanceof Error ? error.message : error}`];
  }

  if (root.name !== "svg") problems.push(`root element is <${root.name}>, expected <svg>`);
  for (const [key, expected] of Object.entries(ROOT_ATTRIBUTES)) {
    const actual = root.attributes[key];
    if (actual !== expected) {
      problems.push(
        actual === undefined
          ? `<svg> is missing ${key}="${expected}"`
          : `<svg> has ${key}="${actual}", expected "${expected}"`,
      );
    }
  }
  for (const key of Object.keys(root.attributes)) {
    if (!(key in ROOT_ATTRIBUTES)) problems.push(`<svg> has an unexpected attribute "${key}"`);
  }

  let tints = 0;
  let accents = 0;
  /** @type {Set<string>} */
  const parts = new Set();
  let filled = 0;
  let shapes = 0;

  walk(root, (element) => {
    const { name, attributes } = element;
    const tag = `<${name}>`;
    if (name !== "g" && !SHAPES.has(name)) {
      problems.push(`${tag} is not allowed`);
      return;
    }
    for (const key of Object.keys(attributes)) {
      const allowed = PAINT.has(key) || (SHAPES.has(name) && GEOMETRY.has(key));
      if (!allowed) problems.push(`${tag} has a "${key}" attribute, which is not allowed`);
    }
    for (const key of ["fill", "stroke"]) {
      const value = attributes[key];
      if (value !== undefined && !PAINT_VALUES.has(value)) {
        problems.push(`${tag} has ${key}="${value}"; only "none" and "currentColor" are allowed`);
      }
    }
    const fillRule = attributes["fill-rule"];
    if (fillRule !== undefined && fillRule !== "evenodd") {
      problems.push(`${tag} has fill-rule="${fillRule}"; only "evenodd" is allowed`);
    }

    const fx = attributes["data-fx"];
    const isFilled = attributes.fill === "currentColor";
    if (fx !== undefined && fx !== "tint" && fx !== "accent") {
      problems.push(`${tag} has data-fx="${fx}"; only "tint" and "accent" are allowed`);
    }
    const part = attributes["data-part"];
    if (part !== undefined) {
      if (!NAME.test(part))
        problems.push(`${tag} has data-part="${part}"; part names are kebab-case`);
      if (parts.has(part))
        problems.push(`data-part="${part}" is used twice; wrap the shapes in one <g>`);
      parts.add(part);
    }

    if (fx === "tint") tints++;
    if (fx === "accent") accents++;
    if (isFilled && fx === undefined) filled++;

    const opacity = attributes["fill-opacity"];
    if (opacity !== undefined && (fx !== "tint" || Number(opacity) !== TINT_OPACITY)) {
      problems.push(`${tag} has fill-opacity="${opacity}"; only a Duo tint may set it, to .16`);
    }
    if (fx === "tint" && (!isFilled || opacity === undefined)) {
      problems.push(`${tag} is a tint, so it needs fill="currentColor" and fill-opacity=".16"`);
    }

    if (variant === "line" && isFilled)
      problems.push(`${tag} is filled; Line icons use strokes only`);
    if (glyph && isFilled && fx === undefined) {
      problems.push(`${tag} is filled; glyph icons use strokes only`);
    }
    if (variant !== "duo" && fx !== undefined) {
      problems.push(`${tag} has data-fx; only Duo icons have accent parts`);
    }
    if (variant === "duo" && isFilled && fx === undefined) {
      problems.push(`${tag} is filled without data-fx; Duo fills are tints or the accent`);
    }

    if (SHAPES.has(name)) {
      shapes++;
      problems.push(...checkBounds(name, attributes));
    }
  });

  if (shapes === 0) problems.push("has no shapes");
  if (variant === "duo") {
    if (glyph && tints > 0)
      problems.push("is a glyph, so it has no tint; only its head is the accent");
    if (!glyph && tints === 0) problems.push('has no tint (data-fx="tint")');
    if (accents !== 1) {
      problems.push(`has ${accents} accent details (data-fx="accent"); Duo needs exactly one`);
    }
  }
  if (variant === "solid" && !glyph && filled === 0) {
    problems.push('has no filled shape (fill="currentColor")');
  }
  return problems;
}

/**
 * @param {string} name
 * @param {Record<string, string>} attributes
 * @returns {string[]}
 */
function checkBounds(name, attributes) {
  let box;
  try {
    box = boundingBox(shapePoints(name, attributes));
  } catch (error) {
    return [`<${name}> ${error instanceof Error ? error.message : error}`];
  }
  if (!box) return [];
  const { min, max } = LIVE_AREA;
  const outside =
    box.minX < min - TOLERANCE ||
    box.minY < min - TOLERANCE ||
    box.maxX > max + TOLERANCE ||
    box.maxY > max + TOLERANCE;
  if (!outside) return [];
  const round = (value) => Math.round(value * 1000) / 1000;
  return [
    `<${name}> reaches ${round(box.minX)},${round(box.minY)} to ${round(box.maxX)},${round(box.maxY)}, outside the live area (${min} to ${max})`,
  ];
}

/**
 * Checks an icon folder's name and the files it contains.
 *
 * @param {string} name folder name
 * @param {string[]} files file names in the folder
 * @returns {string[]}
 */
export function lintFolder(name, files) {
  /** @type {string[]} */
  const problems = [];
  if (!NAME.test(name)) problems.push("folder name must be kebab-case, such as arrow-right");
  const expected = [...VARIANTS.map((variant) => `${variant}.svg`), "meta.json", "animation.json"];
  for (const file of expected) {
    if (!files.includes(file)) problems.push(`${file} is missing`);
  }
  for (const file of files) {
    if (!expected.includes(file)) problems.push(`${file} is not expected here`);
  }
  return problems;
}

/**
 * Checks an icon's meta.json.
 *
 * @param {string} source
 * @returns {string[]}
 */
export function lintMeta(source) {
  let meta;
  try {
    meta = JSON.parse(source);
  } catch {
    return ["meta.json is not valid JSON"];
  }
  if (typeof meta !== "object" || meta === null || Array.isArray(meta)) {
    return ["meta.json must be an object"];
  }
  /** @type {string[]} */
  const problems = [];
  for (const key of Object.keys(meta)) {
    if (!["category", "tags", "kind"].includes(key)) {
      problems.push(`meta.json has an unknown key "${key}"`);
    }
  }
  if (meta.kind !== undefined && meta.kind !== "glyph") {
    problems.push('meta.json kind can only be "glyph" (leave it out for icons with a shape)');
  }
  if (!CATEGORIES.includes(meta.category)) {
    problems.push(`meta.json category must be one of: ${CATEGORIES.join(", ")}`);
  }
  const tags = meta.tags;
  const validTags =
    Array.isArray(tags) &&
    tags.length > 0 &&
    tags.every((tag) => typeof tag === "string" && tag.length > 0 && tag === tag.toLowerCase());
  if (!validTags) problems.push("meta.json tags must be a non-empty list of lowercase words");
  return problems;
}

/**
 * Returns the animation part names (data-part values) used in one SVG source.
 *
 * @param {string} source
 * @returns {Set<string>}
 */
export function partsOf(source) {
  /** @type {Set<string>} */
  const parts = new Set();
  try {
    walk(parseSvg(source), (element) => {
      const part = element.attributes["data-part"];
      if (part !== undefined) parts.add(part);
    });
  } catch {
    // Parse errors are reported by lintSvg.
  }
  return parts;
}

export const EASINGS = ["linear", "ease", "ease-in", "ease-out", "ease-in-out"];
const CUBIC_BEZIER =
  /^cubic-bezier\(\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*\)$/;
const TRANSFORM =
  /^(?:none|(?:\s*(?:translate|translateX|translateY|scale|scaleX|scaleY|rotate)\([-\d.\s,a-z]*\))+\s*)$/;
const KEYFRAME_KEYS = new Set(["offset", "transform", "opacity", "easing"]);

/** @param {unknown} value */
const isEasing = (value) =>
  typeof value === "string" && (EASINGS.includes(value) || CUBIC_BEZIER.test(value));

/**
 * Checks an icon's animation.json against the part names its variants use.
 * Only transform and opacity may be animated: both run on the compositor,
 * so the animation stays smooth even when the page is busy.
 *
 * @param {string} source
 * @param {Record<string, Set<string>>} partsByVariant data-part names in each variant
 * @returns {string[]}
 */
export function lintAnimation(source, partsByVariant) {
  let animation;
  try {
    animation = JSON.parse(source);
  } catch {
    return ["animation.json is not valid JSON"];
  }
  if (typeof animation !== "object" || animation === null || Array.isArray(animation)) {
    return ["animation.json must be an object"];
  }
  /** @type {string[]} */
  const problems = [];
  const say = (message) => problems.push(`animation.json: ${message}`);

  for (const key of Object.keys(animation)) {
    if (!["duration", "easing", "parts"].includes(key)) say(`unknown key "${key}"`);
  }
  const { duration, easing, parts } = animation;
  if (!Number.isInteger(duration) || duration < 200 || duration > 2000) {
    say("duration must be a whole number of milliseconds from 200 to 2000");
  }
  if (!isEasing(easing)) say(`easing must be one of ${EASINGS.join(", ")} or a cubic-bezier()`);
  if (typeof parts !== "object" || parts === null || Object.keys(parts).length === 0) {
    say("parts must name at least one animated part");
    return problems;
  }

  const used = new Set(Object.values(partsByVariant).flatMap((set) => [...set]));
  for (const [variant, set] of Object.entries(partsByVariant)) {
    for (const part of set) {
      if (!(part in parts)) problems.push(`${variant}.svg: data-part="${part}" has no animation`);
    }
    if (![...set].some((part) => part in parts)) say(`nothing in ${variant}.svg is animated`);
  }

  for (const [name, part] of Object.entries(parts)) {
    const where = `part "${name}"`;
    if (!used.has(name)) say(`${where} is not used by any variant (no data-part="${name}")`);
    for (const key of Object.keys(part ?? {})) {
      if (key !== "origin" && key !== "keyframes") say(`${where} has an unknown key "${key}"`);
    }
    const { origin, keyframes } = part ?? {};
    const validOrigin =
      origin === undefined ||
      (Array.isArray(origin) &&
        origin.length === 2 &&
        origin.every((value) => typeof value === "number" && value >= 0 && value <= 24));
    if (!validOrigin) say(`${where} origin must be [x, y] on the 24 × 24 grid`);
    if (!Array.isArray(keyframes) || keyframes.length < 2) {
      say(`${where} needs at least two keyframes`);
      continue;
    }

    let previous = -1;
    keyframes.forEach((frame, index) => {
      const at = `${where} keyframe ${index + 1}`;
      for (const key of Object.keys(frame)) {
        if (!KEYFRAME_KEYS.has(key))
          say(`${at} animates "${key}"; only transform and opacity are allowed`);
      }
      const { offset, transform, opacity } = frame;
      if (offset !== undefined) {
        if (typeof offset !== "number" || offset < 0 || offset > 1 || offset <= previous) {
          say(`${at} offset must rise from 0 to 1`);
        } else {
          previous = offset;
        }
      }
      if (
        transform !== undefined &&
        (typeof transform !== "string" || !TRANSFORM.test(transform))
      ) {
        say(`${at} transform may only use translate, scale and rotate`);
      }
      if (opacity !== undefined && (typeof opacity !== "number" || opacity < 0 || opacity > 1)) {
        say(`${at} opacity must be from 0 to 1`);
      }
      if (frame.easing !== undefined && !isEasing(frame.easing)) say(`${at} has an unknown easing`);
    });

    const first = keyframes[0];
    const last = keyframes[keyframes.length - 1];
    // A full turn (rotate(360deg)) ends where it started, like none.
    const still = (transform) => {
      const turn = /^rotate\((-?[\d.]+)deg\)$/.exec(transform ?? "");
      return transform === undefined || (turn && Number(turn[1]) % 360 === 0) ? "none" : transform;
    };
    const rest = (frame) => `${still(frame.transform)}|${frame.opacity ?? 1}`;
    if (rest(first) !== rest(last)) {
      say(
        `${where} must end where it starts (same transform and opacity), so the icon comes to rest`,
      );
    }
  }
  return problems;
}
