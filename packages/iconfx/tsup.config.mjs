// JavaScript rather than TypeScript: it reads the generated icon list with
// node:fs, and the package has no Node type definitions.
import { cpSync, readdirSync } from "node:fs";
import { defineConfig } from "tsup";

// Each icon is its own entry, so it becomes its own module in dist/icons/.
// Bundlers then include only the icons that are imported, and
// "@chetanyatrehan/iconfx/icons/bell" works as a direct import.
const icons = readdirSync("src/generated/icons")
  .filter((file) => file.endsWith(".ts"))
  .map((file) => file.slice(0, -".ts".length));

export default defineConfig({
  entry: {
    index: "src/index.ts",
    strings: "src/strings.ts",
    ...Object.fromEntries(icons.map((name) => [`icons/${name}`, `src/generated/icons/${name}.ts`])),
  },
  format: ["esm", "cjs"],
  // Shared code (createIcon) goes into one chunk instead of a copy per icon.
  splitting: true,
  external: ["react"],
  dts: true,
  clean: true,
  target: "es2022",
  // The raw .svg files are not JavaScript, so they are copied as they are.
  onSuccess: async () => {
    cpSync("src/generated/svg", "dist/svg", { recursive: true });
  },
});
