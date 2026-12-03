// Everything the pages know about the icons: the manifest, each icon's
// component and raw SVG, plate numbers, and the code snippets people copy.
import type { IconComponent, IconProps, IconVariant } from "@chetanyatrehan/iconfx";
import * as library from "@chetanyatrehan/iconfx";
import * as strings from "@chetanyatrehan/iconfx/strings";
import { manifest } from "iconfx-manifest";

export const PACKAGE = "@chetanyatrehan/iconfx";
export const DEFAULTS = { variant: "line", size: 24, strokeWidth: 1.75 } as const;
export const SITE_ACCENT = "#2453d6";

export type Entry = {
  name: string;
  component: string;
  category: string;
  tags: readonly string[];
  kind: string;
  /** The icon's number on the sheet, such as "PL.012". */
  plate: string;
  Icon: IconComponent;
};

const components = library as unknown as Record<string, IconComponent>;

export const ENTRIES: Entry[] = manifest.map((entry, index) => {
  const Icon = components[entry.component];
  if (!Icon) throw new Error(`${entry.component} is missing from the library`);
  return { ...entry, plate: `PL.${String(index + 1).padStart(3, "0")}`, Icon };
});

export function findEntry(name: string | null): Entry | undefined {
  return ENTRIES.find((entry) => entry.name === name);
}

/** Categories in a fixed, readable order, with how many icons each has. */
export const CATEGORIES = [
  "arrows",
  "ui",
  "actions",
  "files",
  "media",
  "communication",
  "devices",
  "user",
  "settings",
  "shopping",
  "weather",
  "dev",
]
  .map((name) => ({ name, count: ENTRIES.filter((entry) => entry.category === name).length }))
  .filter((category) => category.count > 0);

export const CATEGORY_LABELS: Record<string, string> = {
  arrows: "Arrows",
  ui: "Interface",
  actions: "Actions",
  files: "Files",
  media: "Media",
  communication: "Communication",
  devices: "Devices",
  user: "People",
  settings: "Settings",
  shopping: "Shopping",
  weather: "Weather",
  dev: "Developer",
};

export type Settings = {
  variant: IconVariant;
  size: number;
  strokeWidth: number;
  accent: string;
};

/** The JSX for one icon with the chosen settings; props at their defaults are left out. */
export function jsxSnippet(
  entry: Entry,
  settings: Settings,
  animate?: IconProps["animate"],
): string {
  const props: string[] = [];
  if (settings.variant !== DEFAULTS.variant) props.push(`variant="${settings.variant}"`);
  if (settings.size !== DEFAULTS.size) props.push(`size={${settings.size}}`);
  if (settings.strokeWidth !== DEFAULTS.strokeWidth)
    props.push(`strokeWidth={${settings.strokeWidth}}`);
  if (settings.variant === "duo" && settings.accent.toLowerCase() !== SITE_ACCENT) {
    props.push(`accent="${settings.accent}"`);
  }
  if (animate === true) props.push("animate");
  else if (animate) props.push(`animate="${animate}"`);
  return `<${entry.component}${props.length > 0 ? ` ${props.join(" ")}` : ""} />`;
}

export function importSnippet(entry: Entry): string {
  return `import { ${entry.component} } from "${PACKAGE}";`;
}

const camel = (value: string) =>
  value.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

/** The raw SVG markup the package exports, for people without React. */
export function svgMarkup(entry: Entry, variant: IconVariant): string {
  return (strings as Record<string, string>)[camel(`${entry.name}-${variant}`)] ?? "";
}

/** The name of the raw SVG string export, such as "bellDuo". */
export function stringName(entry: Entry, variant: IconVariant): string {
  return camel(`${entry.name}-${variant}`);
}

const STORAGE_KEY = "iconfx-settings";

/** The visitor's last gallery settings. Stored in this browser only, and optional. */
export function loadSettings(): Settings {
  const fallback: Settings = { ...DEFAULTS, accent: SITE_ACCENT };
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "null",
    ) as Partial<Settings> | null;
    if (!saved) return fallback;
    return {
      variant: saved.variant === "duo" || saved.variant === "solid" ? saved.variant : "line",
      size: typeof saved.size === "number" ? Math.min(48, Math.max(16, saved.size)) : fallback.size,
      strokeWidth:
        typeof saved.strokeWidth === "number"
          ? Math.min(2.5, Math.max(1, saved.strokeWidth))
          : fallback.strokeWidth,
      accent:
        typeof saved.accent === "string" && /^#[0-9a-f]{6}$/i.test(saved.accent)
          ? saved.accent
          : SITE_ACCENT,
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be blocked; the settings then last for this visit only.
  }
}

/**
 * The construction overlay: the 24-unit grid, the live area and the four
 * keylines from the guidelines, drawn over an icon of the same size.
 */
export function Construction({ size }: { size: number | string }) {
  const lines: string[] = [];
  for (let i = 1; i < 24; i++) lines.push(`M${i} 0v24M0 ${i}h24`);
  return (
    <svg className="construction" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path className="construction-grid" d={lines.join("")} />
      <rect className="construction-live" x="2" y="2" width="20" height="20" />
      <circle className="construction-key" cx="12" cy="12" r="10" />
      <rect className="construction-key" x="3" y="3" width="18" height="18" rx="2" />
      <rect className="construction-key" x="4" y="2" width="16" height="20" rx="2" />
      <rect className="construction-key" x="2" y="4" width="20" height="16" rx="2" />
    </svg>
  );
}
