import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const library = (path: string) => here(`../../packages/iconfx/${path}`);

/** Every page of the site. Each folder's index.html becomes a clean URL such as /icons/. */
const PAGES = ["index", "icons", "icon", "docs"] as const;

/**
 * Inserts shared markup (head, header, footer) into each page at build time,
 * so the pages stay plain static HTML with no client-side templating.
 *
 * `<!-- partial:header -->` is replaced by partials/header.html. The page's
 * `<body data-page="icons">` marks its own nav link with aria-current="page".
 */
function partials(): Plugin {
  return {
    name: "iconfx-partials",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const page = /<body[^>]*data-page="([\w-]+)"/.exec(html)?.[1];
        return html
          .replace(/<!--\s*partial:([\w-]+)\s*-->/g, (_, name: string) =>
            readFileSync(here(`partials/${name}.html`), "utf8"),
          )
          .replace(`data-nav="${page}"`, `data-nav="${page}" aria-current="page"`);
      },
    },
  };
}

export default defineConfig({
  plugins: [partials()],
  resolve: {
    // Use the library's source, so the site always shows the current icons.
    // `npm run docs:dev` builds the icons first.
    alias: [
      { find: /^@chetanyatrehan\/iconfx$/, replacement: library("src/index.ts") },
      { find: /^@chetanyatrehan\/iconfx\/strings$/, replacement: library("src/strings.ts") },
      { find: /^iconfx-manifest$/, replacement: library("src/generated/manifest.ts") },
    ],
  },
  build: {
    target: "es2022",
    rollupOptions: {
      input: Object.fromEntries(
        PAGES.map((page) => [page, here(page === "index" ? "index.html" : `${page}/index.html`)]),
      ),
      onwarn(warning, warn) {
        // The icons are marked "use client" for React Server Components; a
        // static site has no server components, so the directive does not matter here.
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
        warn(warning);
      },
    },
  },
});
