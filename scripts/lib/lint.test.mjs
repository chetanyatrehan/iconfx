import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boundingBox, pathPoints } from "./geometry.mjs";
import { lintAnimation, lintFolder, lintMeta, lintSvg, partsOf } from "./lint.mjs";

const ROOT =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">';
const svg = (body) => `${ROOT}${body}</svg>`;
const has = (problems, text) =>
  assert.ok(
    problems.some((problem) => problem.includes(text)),
    `expected a problem containing "${text}", got: ${JSON.stringify(problems)}`,
  );

describe("lintSvg", () => {
  it("passes a valid icon in each variant", () => {
    assert.deepEqual(lintSvg(svg('<circle cx="12" cy="12" r="8"/>'), "line"), []);
    assert.deepEqual(
      lintSvg(
        svg(
          '<circle cx="12" cy="12" r="8" data-fx="tint" fill="currentColor" fill-opacity=".16"/><circle cx="18" cy="6" r="2" data-fx="accent" fill="currentColor" stroke="none"/>',
        ),
        "duo",
      ),
      [],
    );
    assert.deepEqual(
      lintSvg(svg('<circle cx="12" cy="12" r="8" fill="currentColor"/>'), "solid"),
      [],
    );
  });

  it("rejects a wrong or extra root attribute", () => {
    const source = svg('<path d="M4 4h16"/>')
      .replace('stroke-width="1.75"', 'stroke-width="2"')
      .replace("<svg ", '<svg class="x" ');
    const problems = lintSvg(source, "line");
    has(problems, 'stroke-width="2", expected "1.75"');
    has(problems, 'unexpected attribute "class"');
  });

  it("rejects hard-coded colours, such as the white strokes of the old samples", () => {
    has(lintSvg(svg('<path d="M4 4h16" stroke="#FFFFFF"/>'), "line"), 'stroke="#FFFFFF"');
    has(lintSvg(svg('<path d="M4 4h16" fill="#378ADD"/>'), "line"), 'fill="#378ADD"');
  });

  it("rejects transforms, styles, ids and per-element stroke widths", () => {
    const problems = lintSvg(
      svg('<path d="M4 4h16" transform="rotate(4)" style="x" id="a" stroke-width="2.6"/>'),
      "line",
    );
    for (const key of ["transform", "style", "id", "stroke-width"]) has(problems, `"${key}"`);
  });

  it("rejects elements that are not plain shapes", () => {
    has(lintSvg(svg('<mask><path d="M4 4h16"/></mask>'), "line"), "<mask> is not allowed");
    has(lintSvg(svg("<text>A</text>"), "line"), "<text> is not allowed");
  });

  it("rejects geometry outside the live area, including arcs", () => {
    // The old bell clapper: a half circle that dips to y = 22.5.
    has(lintSvg(svg('<path d="M10 20.5a2 2 0 0 0 4 0"/>'), "line"), "outside the live area");
    has(lintSvg(svg('<circle cx="12" cy="12" r="10.5"/>'), "line"), "outside the live area");
    assert.deepEqual(lintSvg(svg('<path d="M10 20a2 2 0 0 0 4 0"/>'), "line"), []);
  });

  it("rejects fills in Line and requires one in Solid", () => {
    has(
      lintSvg(svg('<circle cx="12" cy="12" r="8" fill="currentColor"/>'), "line"),
      "strokes only",
    );
    has(lintSvg(svg('<circle cx="12" cy="12" r="8"/>'), "solid"), "no filled shape");
  });

  it("requires a tint and exactly one accent in Duo", () => {
    has(lintSvg(svg('<circle cx="12" cy="12" r="8"/>'), "duo"), "no tint");
    const twoAccents = svg(
      '<circle cx="12" cy="12" r="8" data-fx="tint" fill="currentColor" fill-opacity=".16"/><path d="M4 4h4" data-fx="accent"/><path d="M4 8h4" data-fx="accent"/>',
    );
    has(lintSvg(twoAccents, "duo"), "has 2 accent details");
  });

  it("checks the tint opacity and keeps data-fx out of Line and Solid", () => {
    has(
      lintSvg(
        svg(
          '<circle cx="12" cy="12" r="8" data-fx="tint" fill="currentColor" fill-opacity=".3"/><path d="M4 4h4" data-fx="accent"/>',
        ),
        "duo",
      ),
      'fill-opacity=".3"',
    );
    has(lintSvg(svg('<path d="M4 4h4" data-fx="accent"/>'), "line"), "only Duo icons");
  });

  it("reports unparseable source", () => {
    has(lintSvg("<svg", "line"), "cannot be parsed");
  });
});

describe("lintFolder", () => {
  it("requires kebab-case names and exactly the five files", () => {
    assert.deepEqual(
      lintFolder("arrow-right", [
        "line.svg",
        "duo.svg",
        "solid.svg",
        "meta.json",
        "animation.json",
      ]),
      [],
    );
    has(
      lintFolder("ArrowRight", ["line.svg", "duo.svg", "solid.svg", "meta.json", "animation.json"]),
      "kebab-case",
    );
    const problems = lintFolder("bell", ["line.svg", "duo.svg", "meta.json", "notes.txt"]);
    has(problems, "solid.svg is missing");
    has(problems, "notes.txt is not expected");
  });
});

describe("lintMeta", () => {
  it("accepts a known category and lowercase tags", () => {
    assert.deepEqual(lintMeta('{ "category": "ui", "tags": ["house"] }'), []);
  });

  it("rejects unknown categories, empty tags and extra keys", () => {
    const problems = lintMeta('{ "category": "food", "tags": [], "author": "x" }');
    has(problems, "category must be one of");
    has(problems, "tags must be");
    has(problems, 'unknown key "author"');
    has(lintMeta("{"), "not valid JSON");
  });
});

describe("pathPoints", () => {
  const box = (d) => {
    const b = boundingBox(pathPoints(d));
    assert.ok(b);
    const r = (v) => Math.round(v * 100) / 100;
    return [r(b.minX), r(b.minY), r(b.maxX), r(b.maxY)];
  };

  it("handles absolute and relative lines, H, V and Z", () => {
    assert.deepEqual(box("M4 4h10v6H8Z"), [4, 4, 14, 10]);
    assert.deepEqual(box("m4 4 2 2 2-2"), [4, 4, 8, 6]);
  });

  it("finds the extreme point of an arc, not just its end points", () => {
    // A half circle from (10,20) to (14,20) bulging down to y = 22.
    assert.deepEqual(box("M10 20a2 2 0 0 0 4 0"), [10, 20, 14, 22]);
    // Arc flags written without separators.
    assert.deepEqual(box("M10 20a2 2 0 004 0"), [10, 20, 14, 22]);
  });

  it("follows curves between their control points", () => {
    // Control points reach y = 0, but the curve only reaches y = 2.5.
    assert.deepEqual(box("M2 10C2 0 22 0 22 10"), [2, 2.5, 22, 10]);
  });

  it("throws on malformed data", () => {
    assert.throws(() => pathPoints("M4 4 L"), /expected a number/);
    assert.throws(() => pathPoints("4 4"), /unexpected/);
  });
});

describe("animation parts", () => {
  it("accepts kebab-case part names and rejects duplicates", () => {
    assert.deepEqual(lintSvg(svg('<g data-part="bell"><path d="M4 4h8"/></g>'), "line"), []);
    has(lintSvg(svg('<path d="M4 4h8" data-part="Bell"/>'), "line"), "kebab-case");
    has(
      lintSvg(svg('<path d="M4 4h8" data-part="a"/><path d="M4 8h8" data-part="a"/>'), "line"),
      "used twice",
    );
  });

  it("collects the part names of a variant", () => {
    const parts = partsOf(
      svg('<g data-part="bell"><path d="M4 4h8"/></g><path d="M4 8h8" data-part="dot"/>'),
    );
    assert.deepEqual([...parts].sort(), ["bell", "dot"]);
  });
});

describe("lintAnimation", () => {
  const parts = {
    line: new Set(["bell"]),
    duo: new Set(["bell", "dot"]),
    solid: new Set(["bell"]),
  };
  const frames =
    '[{ "transform": "none" }, { "transform": "rotate(10deg)" }, { "transform": "none" }]';
  const animation = (extra = "") =>
    `{ "duration": 900, "easing": "ease-in-out", "parts": { "bell": { "origin": [12, 3], "keyframes": ${frames} }, "dot": { "keyframes": ${frames} }${extra} } }`;

  it("accepts a valid animation", () => {
    assert.deepEqual(lintAnimation(animation(), parts), []);
  });

  it("rejects bad timing, unknown parts and parts without an animation", () => {
    has(lintAnimation(animation().replace("900", "5000"), parts), "duration must be");
    has(lintAnimation(animation().replace("ease-in-out", "bouncy"), parts), "easing must be");
    has(
      lintAnimation(animation(`, "ghost": { "keyframes": ${frames} }`), parts),
      '"ghost" is not used',
    );
    const withoutDot = animation().replace(`, "dot": { "keyframes": ${frames} }`, "");
    has(lintAnimation(withoutDot, parts), 'data-part="dot" has no animation');
  });

  it("allows only transform and opacity, in a small set of functions", () => {
    const layout = animation().replace('"rotate(10deg)"', '"rotate(10deg)", "width": "4px"');
    has(lintAnimation(layout, parts), 'animates "width"');
    const skew = animation().replace("rotate(10deg)", "skewX(10deg)");
    has(lintAnimation(skew, parts), "may only use translate, scale and rotate");
  });

  it("requires every part to come back to rest", () => {
    const drift = animation().replace(
      '{ "transform": "rotate(10deg)" }, { "transform": "none" }',
      '{ "transform": "none" }, { "transform": "rotate(10deg)" }',
    );
    has(lintAnimation(drift, parts), "must end where it starts");
  });

  it("checks offsets and the origin", () => {
    const offsets = animation().replace(
      '[{ "transform": "none" }',
      '[{ "offset": 0.5, "transform": "none" }, { "offset": 0.2, "transform": "none" }',
    );
    has(lintAnimation(offsets, parts), "offset must rise");
    has(lintAnimation(animation().replace("[12, 3]", "[30, 3]"), parts), "origin must be");
  });
});

describe("glyph icons", () => {
  const head = '<path d="M13.5 5.5 20 12l-6.5 6.5" data-fx="accent"/>';

  it("have no tint in Duo, only the accent head", () => {
    assert.deepEqual(lintSvg(svg(`<path d="M4 12h16"/>${head}`), "duo", "glyph"), []);
    const tinted = svg(
      `<circle cx="12" cy="12" r="8" data-fx="tint" fill="currentColor" fill-opacity=".16"/>${head}`,
    );
    has(lintSvg(tinted, "duo", "glyph"), "is a glyph, so it has no tint");
  });

  it("need no fill in Solid, and may not have one", () => {
    assert.deepEqual(lintSvg(svg('<path d="M4 12h16"/>'), "solid", "glyph"), []);
    has(
      lintSvg(svg('<path d="M4 4h4v4H4Z" fill="currentColor"/>'), "solid", "glyph"),
      "glyph icons use strokes only",
    );
  });

  it("are marked with kind in meta.json", () => {
    assert.deepEqual(lintMeta('{ "kind": "glyph", "category": "arrows", "tags": ["next"] }'), []);
    has(
      lintMeta('{ "kind": "shape", "category": "arrows", "tags": ["next"] }'),
      "kind can only be",
    );
  });
});
