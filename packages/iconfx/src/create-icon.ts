import {
  type CSSProperties,
  createElement,
  type ForwardRefExoticComponent,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useCallback,
  useEffect,
  useId,
  useRef,
} from "react";
import {
  type IconAnimation,
  playAnimation,
  prefersReducedMotion,
  REDUCED_MOTION,
} from "./animation";
import type { IconNode, IconProps, IconVariant } from "./types";

/** Stands in for the accent colour in generated icon data. Kept in sync with scripts/build-icons.mjs. */
export const ACCENT = "$accent";
/** Used when neither the `accent` prop nor the `--iconfx-accent` CSS variable is set. */
export const DEFAULT_ACCENT = "#378ADD";
/** Accent parts are painted through a style, because CSS variables in style rules work everywhere. */
const ACCENT_PAINT = `var(--iconfx-accent, ${DEFAULT_ACCENT})`;
/**
 * Glyphs (arrows, chevrons) have no shape to fill, so their Solid variant is
 * drawn heavier: 2.5 at the default 1.75, and in the same proportion for any
 * other strokeWidth. Kept in sync with scripts/build-icons.mjs.
 */
export const GLYPH_SOLID_SCALE = 2.5 / 1.75;

/** Options that change how an icon draws. */
export type IconOptions = {
  /** The icon has no closed shape; its Solid variant uses a heavier stroke. */
  readonly glyph?: boolean;
};

function heavier(strokeWidth: number | string): number | string {
  const value = Number(strokeWidth);
  return Number.isFinite(value) ? Math.round(value * GLYPH_SOLID_SCALE * 1000) / 1000 : strokeWidth;
}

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
 * @param animation the icon's animation, played by the `animate` prop
 * @param options how the icon draws, such as `{ glyph: true }` for arrows
 */
export function createIcon(
  name: string,
  variants: Readonly<Record<IconVariant, readonly IconNode[]>>,
  animation?: IconAnimation,
  options: IconOptions = {},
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
      animate = false,
      title,
      className,
      style,
      children,
      onPointerEnter,
      onClick,
      ...rest
    },
    ref,
  ) {
    const titleId = useId();
    const svg = useRef<SVGSVGElement | null>(null);
    const running = useRef<Animation[]>([]);

    // Keeps our own reference to the <svg> and still fills the caller's ref.
    const setRef = useCallback(
      (node: SVGSVGElement | null) => {
        svg.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const stop = useCallback(() => {
      for (const current of running.current) current.cancel();
      running.current = [];
    }, []);

    /** Plays one run. A hover does not restart a run that is still going; a click does. */
    const play = useCallback(
      (restart: boolean) => {
        if (!svg.current || !animation || prefersReducedMotion()) return;
        if (!restart && running.current.some((current) => current.playState === "running")) return;
        stop();
        running.current = playAnimation(svg.current, animation, false);
      },
      [stop],
    );

    // animate={true}: loop with a pause, and stop at once if reduced motion is switched on.
    // biome-ignore lint/correctness/useExhaustiveDependencies: variant is a dependency on purpose, so the loop restarts on the new variant's elements.
    useEffect(() => {
      if (animate !== true || !animation || !svg.current) return;
      const element = svg.current;
      const media =
        typeof window.matchMedia === "function" ? window.matchMedia(REDUCED_MOTION) : null;
      const start = () => {
        stop();
        if (!media?.matches) running.current = playAnimation(element, animation, true);
      };
      start();
      media?.addEventListener("change", start);
      return () => {
        media?.removeEventListener("change", start);
        stop();
      };
    }, [animate, variant, stop]);

    useEffect(() => stop, [stop]);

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
        strokeWidth: options.glyph && variant === "solid" ? heavier(strokeWidth) : strokeWidth,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        color,
        "data-variant": variant,
        className: className ? `iconfx iconfx-${name} ${className}` : `iconfx iconfx-${name}`,
        ...a11y,
        ...rest,
        onPointerEnter:
          animate === "hover"
            ? (event: Parameters<NonNullable<typeof onPointerEnter>>[0]) => {
                onPointerEnter?.(event);
                play(false);
              }
            : onPointerEnter,
        onClick:
          animate === "click"
            ? (event: Parameters<NonNullable<typeof onClick>>[0]) => {
                onClick?.(event);
                play(true);
              }
            : onClick,
        style: svgStyle,
        ref: setRef,
      },
      hasTitle ? createElement("title", { id: titleId }, title) : null,
      ...render(prepared[variant] ?? prepared.line),
      children,
    );
  });
  Icon.displayName = `${pascal(name)}Icon`;
  return Icon;
}
