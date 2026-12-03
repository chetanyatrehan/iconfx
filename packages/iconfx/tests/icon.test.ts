import { act, createElement, createRef } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { manifest } from "../src/generated/manifest";
import * as icons from "../src/index";
import { ArrowRightIcon, BellIcon, type IconProps, SearchIcon } from "../src/index";

// React warns when act() is used outside a test environment it recognises.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Renders an icon into a real (jsdom) document and returns its <svg> element. */
function mount(props: IconProps = {}, Icon = BellIcon): SVGSVGElement {
  const container = document.createElement("div");
  document.body.append(container);
  act(() => createRoot(container).render(createElement(Icon, props)));
  const svg = container.querySelector("svg");
  if (!svg) throw new Error("no <svg> rendered");
  return svg;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("generated output", () => {
  it("exports one component for every icon in the manifest", () => {
    for (const { component } of manifest) {
      const Icon = (icons as Record<string, unknown>)[component] as { displayName?: string };
      expect(Icon, component).toBeDefined();
      expect(Icon.displayName).toBe(component);
    }
  });

  it("renders every icon and variant the same as the last reviewed snapshot", () => {
    const markup: Record<string, string> = {};
    for (const { name, component } of manifest) {
      const Icon = (icons as unknown as Record<string, typeof BellIcon>)[component];
      if (!Icon) throw new Error(`${component} is missing`);
      for (const variant of ["line", "duo", "solid"] as const) {
        markup[`${name}-${variant}`] = renderToStaticMarkup(createElement(Icon, { variant }));
      }
    }
    expect(markup).toMatchSnapshot();
  });
});

describe("props", () => {
  it("uses the documented defaults", () => {
    const svg = mount();
    expect(svg.getAttribute("width")).toBe("24");
    expect(svg.getAttribute("height")).toBe("24");
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("stroke-width")).toBe("1.75");
    expect(svg.getAttribute("color")).toBe("currentColor");
    expect(svg.getAttribute("data-variant")).toBe("line");
    expect(svg.getAttribute("class")).toBe("iconfx iconfx-bell");
  });

  it("applies size, color, strokeWidth and className", () => {
    const svg = mount({ size: 32, color: "#ff4f12", strokeWidth: 2, className: "nav-icon" });
    expect(svg.getAttribute("width")).toBe("32");
    expect(svg.getAttribute("height")).toBe("32");
    expect(svg.getAttribute("color")).toBe("#ff4f12");
    expect(svg.getAttribute("stroke-width")).toBe("2");
    expect(svg.getAttribute("class")).toBe("iconfx iconfx-bell nav-icon");
    expect(mount({ size: "2rem" }).getAttribute("width")).toBe("2rem");
  });

  it("passes other SVG props through", () => {
    const svg = mount({ id: "bell", "data-testid": "x", style: { opacity: 0.5 } } as IconProps);
    expect(svg.id).toBe("bell");
    expect(svg.getAttribute("data-testid")).toBe("x");
    expect(svg.style.opacity).toBe("0.5");
  });

  it("forwards a ref to the <svg> element", () => {
    const ref = createRef<SVGSVGElement>();
    const container = document.createElement("div");
    act(() => createRoot(container).render(createElement(BellIcon, { ref })));
    expect(ref.current?.tagName.toLowerCase()).toBe("svg");
  });

  it("switches the drawing with variant", () => {
    const line = mount({ variant: "line" });
    const solid = mount({ variant: "solid" });
    expect(line.getAttribute("data-variant")).toBe("line");
    expect(line.querySelector('[fill="currentColor"]')).toBeNull();
    expect(solid.querySelector('[fill="currentColor"]')).not.toBeNull();
  });
});

describe("Duo accent", () => {
  it("paints the tint and the accent detail with the --iconfx-accent variable", () => {
    const svg = mount({ variant: "duo" });
    const painted = [...svg.querySelectorAll<SVGElement>("[style]")].map(
      (element) => element.getAttribute("style") ?? "",
    );
    expect(painted).toHaveLength(2);
    for (const style of painted) expect(style).toContain("var(--iconfx-accent, #378ADD)");
    // Without the prop the variable is left to the page's CSS.
    expect(svg.getAttribute("style")).toBeNull();
  });

  it("sets the variable from the accent prop", () => {
    const svg = mount({ variant: "duo", accent: "#1D9E75" });
    expect(svg.style.getPropertyValue("--iconfx-accent")).toBe("#1D9E75");
  });

  it("contains no fixed colour in any variant", () => {
    for (const variant of ["line", "duo", "solid"] as const) {
      const markup = renderToStaticMarkup(createElement(SearchIcon, { variant }));
      expect(markup.replaceAll("#378ADD", "")).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|white|black/i);
    }
  });
});

describe("accessibility", () => {
  it("is hidden from screen readers without a title", () => {
    const svg = mount();
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("focusable")).toBe("false");
    expect(svg.getAttribute("role")).toBeNull();
    expect(svg.querySelector("title")).toBeNull();
  });

  it("gets role img and an accessible name from title", () => {
    const svg = mount({ title: "Notifications" });
    const title = svg.querySelector("title");
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-hidden")).toBeNull();
    expect(title?.textContent).toBe("Notifications");
    expect(title?.id).toBeTruthy();
    expect(svg.getAttribute("aria-labelledby")).toBe(title?.id);
  });

  it("gives two icons on one page different title ids", () => {
    const first = mount({ title: "One" }).querySelector("title")?.id;
    const second = mount({ title: "Two" }).querySelector("title")?.id;
    expect(first).not.toBe(second);
  });

  it("treats an aria-label as a name too", () => {
    const svg = mount({ "aria-label": "Search" }, SearchIcon);
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-hidden")).toBeNull();
    expect(svg.getAttribute("aria-label")).toBe("Search");
  });
});

describe("glyph icons", () => {
  it("draw Solid with a heavier stroke, in proportion to strokeWidth", () => {
    expect(mount({ variant: "solid" }, ArrowRightIcon).getAttribute("stroke-width")).toBe("2.5");
    expect(mount({ variant: "line" }, ArrowRightIcon).getAttribute("stroke-width")).toBe("1.75");
    expect(
      mount({ variant: "solid", strokeWidth: 2 }, ArrowRightIcon).getAttribute("stroke-width"),
    ).toBe("2.857");
  });

  it("leave icons with a shape at the normal stroke in Solid", () => {
    expect(mount({ variant: "solid" }).getAttribute("stroke-width")).toBe("1.75");
  });

  it("colour only the head in Duo", () => {
    const svg = mount({ variant: "duo" }, ArrowRightIcon);
    expect(svg.querySelectorAll("[style]")).toHaveLength(1);
    expect(svg.querySelector("[fill-opacity]")).toBeNull();
  });

  it("are marked as glyphs in the manifest", () => {
    const kinds = Object.fromEntries(manifest.map(({ name, kind }) => [name, kind]));
    expect(kinds["arrow-right"]).toBe("glyph");
    expect(kinds.bell).toBe("shape");
  });
});
