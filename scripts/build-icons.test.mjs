import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toNodes, toSvgFile } from "./build-icons.mjs";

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
