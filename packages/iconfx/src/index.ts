// Icons animate in the browser, so in React Server Components setups (such as
// the Next.js App Router) they are client components. Server components can
// still import and render them.
"use client";

export type { IconComponent } from "./create-icon";
export * from "./generated/index";
export type { IconProps, IconVariant } from "./types";
