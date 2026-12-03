// Reads icon source files into a small element tree, using SVGO's parser.
// SVGO does not export its parser, so a one-off plugin captures the tree
// before anything is optimised.
import { optimize } from "svgo";

/**
 * @typedef {{ name: string, attributes: Record<string, string>, children: SvgElement[] }} SvgElement
 */

/**
 * Parses SVG source and returns its root `<svg>` element.
 * Text, comments and other non-element nodes are dropped.
 *
 * @param {string} source
 * @returns {SvgElement}
 */
export function parseSvg(source) {
  /** @type {SvgElement | undefined} */
  let root;
  optimize(source, {
    plugins: [
      {
        name: "capture-tree",
        fn: (tree) => {
          const svg = tree.children.find((node) => node.type === "element");
          if (svg) root = toElement(svg);
          return null;
        },
      },
    ],
  });
  if (!root) throw new Error("no <svg> element found");
  return root;
}

/**
 * @param {any} node
 * @returns {SvgElement}
 */
function toElement(node) {
  return {
    name: node.name,
    attributes: { ...node.attributes },
    children: node.children.filter((child) => child.type === "element").map(toElement),
  };
}

/**
 * Calls `visit` for every element below `root` (not `root` itself), depth first.
 *
 * @param {SvgElement} root
 * @param {(element: SvgElement) => void} visit
 */
export function walk(root, visit) {
  for (const child of root.children) {
    visit(child);
    walk(child, visit);
  }
}
