import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LOOP_PAUSE, playAnimation } from "../src/animation";
import { manifest } from "../src/generated/manifest";
import * as icons from "../src/index";
import { BellIcon, type IconProps, SendIcon } from "../src/index";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Call = { element: Element; keyframes: Keyframe[]; options: KeyframeAnimationOptions };

// jsdom has no Web Animations API, so element.animate is replaced by a fake
// that records each call and returns an animation that can be cancelled.
let calls: Call[] = [];
let cancelled = 0;
let playState: AnimationPlayState = "running";

// jsdom has no matchMedia either; reducedMotion decides what it answers.
let reducedMotion = false;
let mediaListeners: (() => void)[] = [];

beforeEach(() => {
  calls = [];
  cancelled = 0;
  playState = "running";
  reducedMotion = false;
  mediaListeners = [];
  Element.prototype.animate = function (this: Element, keyframes, options) {
    calls.push({
      element: this,
      keyframes: keyframes as Keyframe[],
      options: options as KeyframeAnimationOptions,
    });
    return {
      get playState() {
        return playState;
      },
      cancel: () => {
        cancelled++;
      },
    } as unknown as Animation;
  };
  window.matchMedia = vi.fn((query: string) => ({
    get matches() {
      return query.includes("reduce") && reducedMotion;
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => mediaListeners.push(listener),
    removeEventListener: (_: string, listener: () => void) => {
      mediaListeners = mediaListeners.filter((item) => item !== listener);
    },
  })) as unknown as typeof window.matchMedia;
});

let roots: Root[] = [];
afterEach(() => {
  for (const root of roots) act(() => root.unmount());
  roots = [];
  document.body.innerHTML = "";
});

function mount(props: IconProps, Icon = BellIcon) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  roots.push(root);
  act(() => root.render(createElement(Icon, props)));
  const svg = container.querySelector("svg");
  if (!svg) throw new Error("no <svg> rendered");
  return { svg, root };
}

// React builds onPointerEnter from pointerover events.
const hover = (target: Element) =>
  act(() => {
    target.dispatchEvent(new MouseEvent("pointerover", { bubbles: true, relatedTarget: null }));
  });
const click = (target: Element) =>
  act(() => {
    target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });

describe("every icon", () => {
  it("has animated parts in each variant", () => {
    for (const { component } of manifest) {
      const Icon = (icons as unknown as Record<string, typeof BellIcon>)[component];
      if (!Icon) throw new Error(`${component} is missing`);
      for (const variant of ["line", "duo", "solid"] as const) {
        const { svg } = mount({ variant }, Icon);
        expect(
          svg.querySelectorAll("[data-part]").length,
          `${component} ${variant}`,
        ).toBeGreaterThan(0);
      }
    }
  });
});

describe("animate prop", () => {
  it("does nothing by default", () => {
    const { svg } = mount({});
    hover(svg);
    click(svg);
    expect(calls).toHaveLength(0);
  });

  it('plays once on hover with animate="hover", animating each part', () => {
    const { svg } = mount({ animate: "hover", variant: "duo" });
    hover(svg);
    const parts = calls.map((call) => call.element.getAttribute("data-part")).sort();
    expect(parts).toEqual(["bell", "clapper", "dot"]);
    expect(calls[0]?.options.iterations).toBe(1);
    expect(calls[0]?.options.duration).toBe(1000);
  });

  it("does not restart a hover run that is still playing, but plays again after it ends", () => {
    const { svg } = mount({ animate: "hover" });
    hover(svg);
    const first = calls.length;
    hover(svg);
    expect(calls).toHaveLength(first);
    playState = "finished";
    hover(svg);
    expect(calls).toHaveLength(first * 2);
  });

  it('restarts on every click with animate="click"', () => {
    const { svg } = mount({ animate: "click" });
    click(svg);
    const first = calls.length;
    click(svg);
    expect(calls).toHaveLength(first * 2);
    expect(cancelled).toBe(first);
  });

  it("still calls the caller's own event handlers", () => {
    const onClick = vi.fn();
    const onPointerEnter = vi.fn();
    const { svg } = mount({ animate: "click", onClick, onPointerEnter });
    click(svg);
    hover(svg);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onPointerEnter).toHaveBeenCalledOnce();
  });

  it("loops with animate={true} and stops when the icon unmounts", () => {
    const { root } = mount({ animate: true });
    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) {
      expect(call.options.iterations).toBe(Number.POSITIVE_INFINITY);
      expect(call.options.duration).toBe(1000 + LOOP_PAUSE);
    }
    const started = calls.length;
    act(() => root.unmount());
    roots = roots.filter((item) => item !== root);
    expect(cancelled).toBe(started);
  });
});

describe("reduced motion", () => {
  it("plays nothing on hover, click or loop", () => {
    reducedMotion = true;
    hover(mount({ animate: "hover" }).svg);
    click(mount({ animate: "click" }).svg);
    mount({ animate: true });
    expect(calls).toHaveLength(0);
  });

  it("stops a loop as soon as the setting is switched on", () => {
    mount({ animate: true });
    const started = calls.length;
    expect(started).toBeGreaterThan(0);
    reducedMotion = true;
    act(() => {
      for (const listener of mediaListeners) listener();
    });
    expect(cancelled).toBe(started);
    expect(calls).toHaveLength(started);
  });
});

describe("playAnimation", () => {
  const animation = {
    duration: 1000,
    parts: [
      [
        "dot",
        "12px 3px",
        [
          { offset: 0, easing: "ease", transform: "none" },
          { offset: 0.5, easing: "ease", transform: "scale(2)" },
          { offset: 1, easing: "ease", transform: "none" },
        ],
      ],
    ],
  } as const;

  it("sets the transform origin on every keyframe", () => {
    const { svg } = mount({ variant: "duo" });
    calls = [];
    playAnimation(svg, animation, false);
    expect(calls).toHaveLength(1);
    for (const frame of calls[0]?.keyframes ?? []) expect(frame.transformOrigin).toBe("12px 3px");
  });

  it("squeezes a looping run into the start and holds still for the pause", () => {
    const { svg } = mount({ variant: "duo" });
    calls = [];
    playAnimation(svg, animation, true);
    const offsets = calls[0]?.keyframes.map((frame) => frame.offset);
    const scale = 1000 / (1000 + LOOP_PAUSE);
    expect(offsets).toEqual([0, 0.5 * scale, scale, 1]);
    expect(calls[0]?.keyframes.at(-1)?.transform).toBe("none");
  });

  it("skips elements in browsers without element.animate", () => {
    const { svg } = mount({ variant: "duo" }, SendIcon);
    // @ts-expect-error simulating a browser without the Web Animations API
    Element.prototype.animate = undefined;
    expect(playAnimation(svg, animation, false)).toEqual([]);
  });
});
