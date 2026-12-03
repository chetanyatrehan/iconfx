import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // jsdom gives the React tests a document to render into.
    environment: "jsdom",
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
});
