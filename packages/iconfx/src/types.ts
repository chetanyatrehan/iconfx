import type { SVGProps } from "react";

/** The three drawing styles every icon comes in. */
export type IconVariant = "line" | "duo" | "solid";

/**
 * One element of an icon as plain data: tag name, attributes, children.
 * The build script writes these, and the component turns them into React elements.
 */
export type IconNode = readonly [
  tag: string,
  attributes: Readonly<Record<string, string>>,
  children?: readonly IconNode[],
];

export interface IconProps
  extends Omit<SVGProps<SVGSVGElement>, "ref" | "color" | "strokeWidth" | "title"> {
  /** Drawing style. Default: `"line"`. */
  variant?: IconVariant;
  /** Width and height, in pixels or any CSS length. Default: `24`. */
  size?: number | string;
  /** Main colour. Default: `"currentColor"`, the surrounding text colour. */
  color?: string;
  /**
   * Colour of the Duo tint and accent detail. Default: the `--iconfx-accent`
   * CSS variable, or `#2453D6` when that is not set.
   */
  accent?: string;
  /** Stroke width on the 24 × 24 grid. Default: `1.75`. */
  strokeWidth?: number | string;
  /**
   * When the icon plays its animation: `"hover"` when the pointer enters it,
   * `"click"` when it is clicked, `true` in a loop, `false` never.
   * Nothing plays when the user prefers reduced motion. Default: `false`.
   */
  animate?: boolean | "hover" | "click";
  /**
   * Accessible name. With a title the icon is announced by screen readers
   * (`role="img"`); without one it is hidden from them (`aria-hidden="true"`).
   */
  title?: string;
}
