import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toAnimation, toNodes, toSvgFile } from "./build-icons.mjs";

const ROOT =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">';
const svg = (body) => `${ROOT}${body}</svg>`;

describe("toNodes", () => {
  it("turns the Duo tint fill into the accent token and keeps its opacity", () => {
    const [node] = toNodes(
      svg('<circle cx="12" cy="12" r="8" data-fx="tint" fill="currentColor" fill-opacity=".16"/>'),
    );
    assert.equal(node?.[0], "circle");
    assert.equal(node?.[1].fill, "$accent");
    assert.equal(node?.[1]["fill-opacity"], ".16");
    assert.equal(node?.[1]["data-fx"], undefined);
  });

  it("gives an accent stroke the accent colour even when the stroke is inherited", () => {
    const [node] = toNodes(svg('<path d="M4 4h8" data-fx="accent"/>'));
    assert.equal(node?.[1].stroke, "$accent");
  });

  it("leaves an accent shape's stroke alone when it is none", () => {
    const [node] = toNodes(
      svg('<circle cx="18" cy="6" r="2" data-fx="accent" fill="currentColor" stroke="none"/>'),
    );
    assert.equal(node?.[1].fill, "$accent");
    assert.equal(node?.[1].stroke, "none");
  });

  it("keeps separate shapes separate, so parts can be animated later", () => {
    assert.equal(toNodes(svg('<path d="M4 4h8"/><path d="M4 8h8"/>')).length, 2);
  });
});

describe("toSvgFile", () => {
  it("writes a standalone SVG with the accent as a CSS variable", () => {
    const file = toSvgFile([["path", { d: "M4 4h8", stroke: "$accent" }]]);
    assert.ok(file.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="24"'));
    assert.ok(file.includes('style="stroke:var(--iconfx-accent, #378ADD)"'));
    assert.ok(!file.includes("$accent"));
  });
});

describe("animation parts in the output", () => {
  it("keeps data-part for React and leaves it out of raw SVG", () => {
    const nodes = toNodes(svg('<g data-part="bell"><path d="M4 4h8"/><path d="M4 8h8"/></g>'));
    assert.equal(nodes[0]?.[1]["data-part"], "bell");
    const file = toSvgFile(nodes);
    assert.ok(!file.includes("data-part"));
    assert.ok(!file.includes("<g"), "an empty group is unwrapped");
  });
});

describe("toAnimation", () => {
  it("gives every keyframe an offset and an easing, and turns the origin into CSS", () => {
    const result = toAnimation({
      duration: 900,
      easing: "ease-in-out",
      parts: {
        bell: {
          origin: [12, 2.5],
          keyframes: [
            { transform: "none" },
            { transform: "rotate(9deg)", easing: "ease-in" },
            { transform: "none" },
          ],
        },
      },
    });
    assert.deepEqual(result, {
      duration: 900,
      parts: [
        [
          "bell",
          "12px 2.5px",
          [
            { transform: "none", offset: 0, easing: "ease-in-out" },
            { transform: "rotate(9deg)", offset: 0.5, easing: "ease-in" },
            { transform: "none", offset: 1, easing: "ease-in-out" },
          ],
        ],
      ],
    });
  });
});
