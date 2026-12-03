import type { IconVariant } from "@chetanyatrehan/iconfx";
import { StrictMode, useDeferredValue, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  Construction,
  ENTRIES,
  type Entry,
  importSnippet,
  jsxSnippet,
  loadSettings,
  type Settings,
  SITE_ACCENT,
  saveSettings,
} from "../lib/catalog";
import { byId } from "../lib/dom";
import { components, loadSvg } from "../lib/loaders";
import { copyText, startSite } from "../lib/site";

startSite("02 / 04 · Catalogue");

const VARIANTS: IconVariant[] = ["line", "duo", "solid"];
const SWATCHES = [SITE_ACCENT, "#1d9e75", "#d85a30", "#7f77dd", "#c2185b"];

function matches(entry: Entry, query: string): boolean {
  if (query === "") return true;
  const haystack = [entry.name, entry.component.toLowerCase(), entry.category, ...entry.tags];
  return query
    .split(/\s+/)
    .every((word) => haystack.some((value) => value.toLowerCase().includes(word)));
}

function Plate({ entry, settings }: { entry: Entry; settings: Settings }) {
  const [active, setActive] = useState(false);
  const Icon = components[entry.component];
  const href = `/icon/?name=${entry.name}`;
  if (!Icon) return null;
  return (
    <li
      className="plate"
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setActive(false);
      }}
    >
      <a className="plate-link" href={href}>
        <span className="note plate-number">{entry.plate}</span>
        <span className="plate-figure" style={{ width: settings.size, height: settings.size }}>
          {active ? <Construction size={settings.size} /> : null}
          <Icon
            variant={settings.variant}
            size={settings.size}
            strokeWidth={settings.strokeWidth}
            accent={settings.accent}
            animate={active}
          />
        </span>
        <span className="plate-name">{entry.name}</span>
      </a>
      <span className="plate-copy">
        <button
          type="button"
          onClick={() =>
            copyText(
              `${importSnippet(entry)}\n\n${jsxSnippet(entry, settings)}`,
              `<${entry.component} />`,
            )
          }
        >
          JSX
        </button>
        <button
          type="button"
          onClick={async () =>
            copyText(
              await loadSvg(entry, settings.variant),
              `${entry.name}-${settings.variant}.svg`,
            )
          }
        >
          SVG
        </button>
      </span>
    </li>
  );
}

function Catalogue() {
  const initialCategory = new URLSearchParams(location.search).get("category");
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(
    CATEGORIES.some((item) => item.name === initialCategory) ? initialCategory : null,
  );
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  useEffect(() => saveSettings(settings), [settings]);

  const update = (change: Partial<Settings>) =>
    setSettings((current) => ({ ...current, ...change }));
  const shown = ENTRIES.filter(
    (entry) => (category === null || entry.category === category) && matches(entry, deferredQuery),
  );

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-row">
          <label className="search">
            <span className="sr-only">Search icons</span>
            <input
              type="search"
              placeholder="Search: bell, arrow, weather…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <fieldset className="segmented">
            <legend className="sr-only">Variant</legend>
            {VARIANTS.map((variant) => (
              <button
                key={variant}
                type="button"
                aria-pressed={settings.variant === variant}
                onClick={() => update({ variant })}
              >
                {variant[0]?.toUpperCase()}
                {variant.slice(1)}
              </button>
            ))}
          </fieldset>
          <label className="slider">
            <span className="note">Size</span>
            <input
              type="range"
              min={16}
              max={48}
              step={4}
              value={settings.size}
              onChange={(event) => update({ size: Number(event.target.value) })}
            />
            <output className="note">{settings.size}px</output>
          </label>
          <label className="slider">
            <span className="note">Stroke</span>
            <input
              type="range"
              min={1}
              max={2.5}
              step={0.25}
              value={settings.strokeWidth}
              onChange={(event) => update({ strokeWidth: Number(event.target.value) })}
            />
            <output className="note">{settings.strokeWidth.toFixed(2)}</output>
          </label>
          <fieldset className="accent">
            <legend className="sr-only">Accent colour</legend>
            {SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                className="swatch"
                style={{ background: swatch }}
                aria-label={`Accent ${swatch}`}
                aria-pressed={settings.accent.toLowerCase() === swatch}
                onClick={() => update({ accent: swatch })}
              />
            ))}
            <label className="swatch swatch-custom" title="Any colour">
              <span className="sr-only">Custom accent colour</span>
              <input
                type="color"
                value={settings.accent}
                onChange={(event) => update({ accent: event.target.value })}
              />
            </label>
          </fieldset>
        </div>
        <fieldset className="chips">
          <legend className="sr-only">Category</legend>
          <button
            type="button"
            className="chip"
            aria-pressed={category === null}
            onClick={() => setCategory(null)}
          >
            All <span className="chip-count">{ENTRIES.length}</span>
          </button>
          {CATEGORIES.map((item) => (
            <button
              key={item.name}
              type="button"
              className="chip"
              aria-pressed={category === item.name}
              onClick={() => setCategory(category === item.name ? null : item.name)}
            >
              {CATEGORY_LABELS[item.name] ?? item.name}{" "}
              <span className="chip-count">{item.count}</span>
            </button>
          ))}
        </fieldset>
      </div>

      <p className="note result-count" aria-live="polite">
        {shown.length === ENTRIES.length
          ? `${shown.length} plates`
          : `${shown.length} of ${ENTRIES.length} plates`}
        {settings.variant === "duo" ? " · Duo uses the accent colour" : ""}
      </p>

      {shown.length > 0 ? (
        <ul className="plates">
          {shown.map((entry) => (
            <Plate key={entry.name} entry={entry} settings={settings} />
          ))}
        </ul>
      ) : (
        <div className="empty">
          <p className="note">No plate matches “{query}”.</p>
          <button
            type="button"
            className="button button-small"
            onClick={() => {
              setQuery("");
              setCategory(null);
            }}
          >
            Clear the search
          </button>
        </div>
      )}
    </>
  );
}

createRoot(byId("catalogue")).render(
  <StrictMode>
    <Catalogue />
  </StrictMode>,
);
