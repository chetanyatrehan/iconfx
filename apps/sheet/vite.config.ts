import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const library = (path: string) =>
  fileURLToPath(new URL(`../../packages/iconfx/${path}`, import.meta.url));

export default defineConfig({
  resolve: {
    // Use the library's source, so the sheet always shows the current icons.
    // Run `npm run icons:build` (done by `npm run sheet:dev`) after editing an SVG.
    alias: [
      { find: /^@chetanyatrehan\/iconfx$/, replacement: library("src/index.ts") },
      { find: /^iconfx-manifest$/, replacement: library("src/generated/manifest.ts") },
    ],
  },
  build: {
    target: "es2022",
    rollupOptions: {
      onwarn(warning, warn) {
        // The icons are marked "use client" for React Server Components; it does not matter here.
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
        warn(warning);
      },
    },
  },
});
