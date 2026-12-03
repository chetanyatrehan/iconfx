import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boundingBox, pathPoints } from "./geometry.mjs";
import { lintFolder, lintMeta, lintSvg } from "./lint.mjs";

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
  it("requires kebab-case names and exactly the four files", () => {
    assert.deepEqual(
      lintFolder("arrow-right", ["line.svg", "duo.svg", "solid.svg", "meta.json"]),
      [],
    );
    has(lintFolder("ArrowRight", ["line.svg", "duo.svg", "solid.svg", "meta.json"]), "kebab-case");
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
