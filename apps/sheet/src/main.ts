// Contact sheet: every icon in every variant, at 16, 24, 32, 48 and 96 px,
// on a light and a dark background, with an optional construction grid and
// each icon's animation on hover, on click or in a loop.
// Used to review icons in batches before they are merged (ICON_GUIDELINES.md).

import type { IconComponent, IconProps, IconVariant } from "@chetanyatrehan/iconfx";
import * as library from "@chetanyatrehan/iconfx";
import { manifest } from "iconfx-manifest";
import { createElement as h, type ReactNode, StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";

const VARIANTS: IconVariant[] = ["line", "duo", "solid"];
const SIZES = [16, 24, 32, 48, 96];
const OVERLAY_FROM = 48;

const components = library as unknown as Record<string, IconComponent>;

const ANIMATE: { label: string; value: NonNullable<IconProps["animate"]> }[] = [
  { label: "Off", value: false },
  { label: "Hover", value: "hover" },
  { label: "Click", value: "click" },
  { label: "Loop", value: true },
];

/** The 24-unit grid, the live area and the four keyline shapes from the guidelines. */
function Overlay() {
  const lines: ReactNode[] = [];
  for (let i = 1; i < 24; i++) {
    lines.push(h("line", { key: `v${i}`, className: "grid", x1: i, y1: 0, x2: i, y2: 24 }));
    lines.push(h("line", { key: `h${i}`, className: "grid", x1: 0, y1: i, x2: 24, y2: i }));
  }
  return h(
    "svg",
    { className: "overlay", viewBox: "0 0 24 24", "aria-hidden": true },
    ...lines,
    h("rect", { className: "live", x: 2, y: 2, width: 20, height: 20 }),
    h("circle", { className: "keyline", cx: 12, cy: 12, r: 10 }),
    h("rect", { className: "keyline", x: 3, y: 3, width: 18, height: 18, rx: 2 }),
    h("rect", { className: "keyline", x: 4, y: 2, width: 16, height: 20, rx: 2 }),
    h("rect", { className: "keyline", x: 2, y: 4, width: 20, height: 16, rx: 2 }),
  );
}

type Settings = {
  accent: string;
  strokeWidth: number;
  grid: boolean;
  animate: NonNullable<IconProps["animate"]>;
};

function IconRow({ entry, settings }: { entry: (typeof manifest)[number]; settings: Settings }) {
  const Icon = components[entry.component];
  if (!Icon) return null;
  const panel = (tone: "light" | "dark") =>
    h(
      "div",
      { className: `panel ${tone}` },
      ...VARIANTS.map((variant) =>
        h(
          "div",
          { className: "variant", key: variant },
          h("span", { className: "variant-label" }, variant),
          h(
            "div",
            { className: "sizes" },
            ...SIZES.map((size) =>
              h(
                "div",
                { className: "cell", key: size, style: { width: size, height: size } },
                h(Icon, {
                  variant,
                  size,
                  accent: settings.accent,
                  strokeWidth: settings.strokeWidth,
                  animate: settings.animate,
                }),
                settings.grid && size >= OVERLAY_FROM ? h(Overlay) : null,
              ),
            ),
          ),
        ),
      ),
    );

  return h(
    "section",
    { className: "icon-row" },
    h(
      "div",
      null,
      h("div", { className: "icon-name" }, entry.component),
      h("div", { className: "icon-meta" }, `${entry.name} · ${entry.category}`),
    ),
    h("div", { className: "panels" }, panel("light"), panel("dark")),
  );
}

function App() {
  const [query, setQuery] = useState("");
  const [accent, setAccent] = useState("#378ADD");
  const [strokeWidth, setStrokeWidth] = useState(1.75);
  const [grid, setGrid] = useState(false);
  const [animate, setAnimate] = useState(1);

  const needle = query.trim().toLowerCase();
  const shown = manifest.filter(
    (entry) =>
      needle === "" ||
      entry.name.includes(needle) ||
      entry.category.includes(needle) ||
      entry.tags.some((tag: string) => tag.includes(needle)),
  );

  return h(
    "div",
    null,
    h(
      "header",
      { className: "top" },
      h("h1", null, "iconfx contact sheet"),
      h("span", { className: "count" }, `${shown.length} / ${manifest.length} icons`),
      h(
        "label",
        null,
        "Filter",
        h("input", {
          type: "search",
          value: query,
          placeholder: "name, category, tag",
          onChange: (event: { target: HTMLInputElement }) => setQuery(event.target.value),
        }),
      ),
      h(
        "label",
        null,
        "Accent",
        h("input", {
          type: "color",
          value: accent,
          onChange: (event: { target: HTMLInputElement }) => setAccent(event.target.value),
        }),
      ),
      h(
        "label",
        null,
        "Stroke",
        h("input", {
          type: "range",
          min: 1,
          max: 2.5,
          step: 0.25,
          value: strokeWidth,
          onChange: (event: { target: HTMLInputElement }) =>
            setStrokeWidth(Number(event.target.value)),
        }),
        h("output", null, strokeWidth.toFixed(2)),
      ),
      h(
        "label",
        null,
        h("input", {
          type: "checkbox",
          checked: grid,
          onChange: (event: { target: HTMLInputElement }) => setGrid(event.target.checked),
        }),
        "Grid and keylines (48 px and up)",
      ),
      h(
        "label",
        null,
        "Animate",
        h(
          "select",
          {
            value: animate,
            onChange: (event: { target: HTMLSelectElement }) =>
              setAnimate(Number(event.target.value)),
          },
          ...ANIMATE.map((option, index) =>
            h("option", { key: option.label, value: index }, option.label),
          ),
        ),
      ),
    ),
    h(
      "main",
      null,
      shown.length === 0
        ? h("p", { className: "empty" }, "No icon matches that filter.")
        : shown.map((entry) =>
            h(IconRow, {
              key: entry.name,
              entry,
              settings: { accent, strokeWidth, grid, animate: ANIMATE[animate]?.value ?? false },
            }),
          ),
    ),
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(h(StrictMode, null, h(App)));
