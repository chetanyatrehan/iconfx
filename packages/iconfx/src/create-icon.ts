import {
  type CSSProperties,
  createElement,
  type ForwardRefExoticComponent,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useId,
} from "react";
import type { IconNode, IconProps, IconVariant } from "./types";

/** Stands in for the accent colour in generated icon data. Kept in sync with scripts/build-icons.mjs. */
export const ACCENT = "$accent";
/** Used when neither the `accent` prop nor the `--iconfx-accent` CSS variable is set. */
export const DEFAULT_ACCENT = "#378ADD";
/** Accent parts are painted through a style, because CSS variables in style rules work everywhere. */
const ACCENT_PAINT = `var(--iconfx-accent, ${DEFAULT_ACCENT})`;

export type IconComponent = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;

/** Props for one element, worked out once per icon instead of on every render. */
type Prepared = { tag: string; props: Record<string, unknown>; children: Prepared[] };

function prepare(nodes: readonly IconNode[]): Prepared[] {
  return nodes.map(([tag, attributes, children = []], index) => {
    const props: Record<string, unknown> = { key: index };
    const style: CSSProperties = {};
    for (const [key, value] of Object.entries(attributes)) {
      if (value === ACCENT && (key === "fill" || key === "stroke")) style[key] = ACCENT_PAINT;
      else props[key] = value;
    }
    if (Object.keys(style).length > 0) props.style = style;
    return { tag, props, children: prepare(children) };
  });
}

function render(nodes: Prepared[]): ReactElement[] {
  return nodes.map(({ tag, props, children }) => createElement(tag, props, ...render(children)));
}

const pascal = (name: string) =>
  name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

/**
 * Builds the React component for one icon from its generated data.
 *
 * @param name kebab-case icon name, such as `"arrow-right"`
 * @param variants the icon's elements for each variant
 */
export function createIcon(
  name: string,
  variants: Readonly<Record<IconVariant, readonly IconNode[]>>,
): IconComponent {
  const prepared: Record<IconVariant, Prepared[]> = {
    line: prepare(variants.line),
    duo: prepare(variants.duo),
    solid: prepare(variants.solid),
  };

  // biome-ignore lint/correctness/noComponentHookFactories: createIcon runs once per icon when its module loads, never during a render, so every icon component keeps one stable identity.
  const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
    {
      variant = "line",
      size = 24,
      color = "currentColor",
      accent,
      strokeWidth = 1.75,
      title,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) {
    const titleId = useId();
    const hasTitle = title !== undefined && title !== "";
    // A label passed directly also makes the icon meaningful to screen readers.
    const labelled =
      hasTitle || rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined;

    const a11y = labelled
      ? { role: "img", ...(hasTitle ? { "aria-labelledby": titleId } : {}) }
      : { "aria-hidden": true, focusable: "false" };

    const svgStyle =
      accent === undefined ? style : ({ ...style, "--iconfx-accent": accent } as CSSProperties);

    return createElement(
      "svg",
      {
        xmlns: "http://www.w3.org/2000/svg",
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        color,
        "data-variant": variant,
        className: className ? `iconfx iconfx-${name} ${className}` : `iconfx iconfx-${name}`,
        ...a11y,
        ...rest,
        style: svgStyle,
        ref,
      },
      hasTitle ? createElement("title", { id: titleId }, title) : null,
      ...render(prepared[variant] ?? prepared.line),
      children,
    );
  });
  Icon.displayName = `${pascal(name)}Icon`;
  return Icon;
}
