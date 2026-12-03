// The library's components by name, and the raw SVG files on demand.
// All icons build into one shared chunk (see vite.config.ts): compressed
// together they are about 15 kB, less than a dozen of them sent one by one.
import type { IconComponent, IconVariant } from "@chetanyatrehan/iconfx";
import * as library from "@chetanyatrehan/iconfx";
import type { Entry } from "./catalog";

/** Every export of the library, looked up by component name such as "BellIcon". */
export const components = library as unknown as Record<string, IconComponent | undefined>;

/** Fetches the raw SVG markup the package exports, for people without React. */
export async function loadSvg(entry: Entry, variant: IconVariant): Promise<string> {
  const response = await fetch(`/svg/${entry.name}-${variant}.svg`);
  const isSvg = response.headers.get("content-type")?.includes("image/svg+xml");
  return response.ok && isSvg ? (await response.text()).trim() : "";
}
