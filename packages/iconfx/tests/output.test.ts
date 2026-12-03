// Checks the generated files themselves: safe code only, and raw SVG
// exports that match what the React components draw.
//
// Files are read with Vite's import.meta.glob ("?raw" gives the text), which
// Vitest supports, so the tests need no Node type definitions.
import { describe, expect, it } from "vitest";
import { manifest } from "../src/generated/manifest";
import * as strings from "../src/strings";

const read = (files: Record<string, unknown>) => files as Record<string, string>;
const sources = read(
  import.meta.glob("../src/**/*.ts", { query: "?raw", import: "default", eager: true }),
);
const svgFiles = read(
  import.meta.glob("../src/generated/svg/*.svg", { query: "?raw", import: "default", eager: true }),
);

describe("generated code", () => {
  it("never uses innerHTML, eval or new Function", () => {
    const files = Object.entries(sources);
    expect(files.length).toBeGreaterThan(5);
    for (const [file, code] of files) {
      expect(code, file).not.toMatch(/dangerouslySetInnerHTML|innerHTML|\beval\(|new Function/);
    }
  });

  it("marks each icon as pure, so bundlers can drop the ones that are not used", () => {
    for (const { name } of manifest) {
      expect(sources[`../src/generated/icons/${name}.ts`]).toContain("/* @__PURE__ */ createIcon(");
    }
  });
});

describe("raw SVG exports", () => {
  const camel = (value: string) => value.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

  it("has a string and a .svg file for every icon and variant, with the same content", () => {
    for (const { name } of manifest) {
      for (const variant of ["line", "duo", "solid"]) {
        const value = (strings as Record<string, string>)[camel(`${name}-${variant}`)];
        const file = svgFiles[`../src/generated/svg/${name}-${variant}.svg`];
        expect(value, `${name}-${variant}`).toBeDefined();
        expect(file?.trim()).toBe(value);
        expect(value).toMatch(
          /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="24" height="24"/,
        );
      }
    }
  });

  it("uses the accent variable in Duo and no colour value anywhere else", () => {
    const { bellDuo, bellSolid } = strings as Record<string, string>;
    expect(bellDuo).toContain("var(--iconfx-accent, #2453D6)");
    expect(bellSolid).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});

describe("per-icon budget", () => {
  // A new icon over these limits is probably drawn with far more points than it needs.
  const SVG_LIMIT = 1024;
  const MODULE_LIMIT = 4096;

  it(`keeps every raw SVG under ${SVG_LIMIT} bytes`, () => {
    for (const [file, text] of Object.entries(svgFiles)) {
      expect(text.length, file).toBeLessThanOrEqual(SVG_LIMIT);
    }
  });

  it(`keeps every generated icon module under ${MODULE_LIMIT} bytes before minifying`, () => {
    const modules = Object.entries(sources).filter(([file]) => file.includes("/generated/icons/"));
    expect(modules.length).toBe(manifest.length);
    for (const [file, code] of modules) expect(code.length, file).toBeLessThanOrEqual(MODULE_LIMIT);
  });
});
