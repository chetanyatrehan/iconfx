import type { IconComponent, IconVariant } from "@chetanyatrehan/iconfx";
import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CATEGORY_LABELS,
  Construction,
  ENTRIES,
  type Entry,
  findEntry,
  importSnippet,
  jsxSnippet,
  loadSettings,
  PACKAGE,
  type Settings,
  stringName,
} from "../lib/catalog";
import { highlight } from "../lib/code";
import { byId } from "../lib/dom";
import { components, loadSvg } from "../lib/loaders";
import { copyText, startSite } from "../lib/site";

startSite("03 / 04 · Plate");

const VARIANTS: IconVariant[] = ["line", "duo", "solid"];
const SIZES = [16, 20, 24, 32, 48];
type Tab = "react" | "svg" | "string";

/** A code block whose text is coloured by the shared highlighter. */
function Code({ text }: { text: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.replaceChildren(highlight(text));
  }, [text]);
  return (
    <pre className="code">
      <code ref={ref}>{text}</code>
    </pre>
  );
}

/** Up to eight other icons from the same category. */
function relatedTo(entry: Entry): Entry[] {
  return ENTRIES.filter((item) => item.category === entry.category && item !== entry).slice(0, 8);
}

function Detail({ entry, Icon }: { entry: Entry; Icon: IconComponent }) {
  const saved = loadSettings();
  const [variant, setVariant] = useState<IconVariant>(saved.variant);
  const [grid, setGrid] = useState(true);
  const [loop, setLoop] = useState(false);
  const [replay, setReplay] = useState(0);
  const [tab, setTab] = useState<Tab>("react");
  const settings: Settings = { ...saved, variant };

  useEffect(() => {
    document.title = `${entry.component} · iconfx`;
  }, [entry]);

  // "Play" runs the hover animation once, as if the pointer had just entered the icon.
  const figure = useRef<SVGSVGElement>(null);
  const playOnce = () => setReplay((count) => count + 1);
  useEffect(() => {
    if (replay > 0)
      figure.current?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  }, [replay]);
  const index = ENTRIES.indexOf(entry);
  const previous = ENTRIES[(index - 1 + ENTRIES.length) % ENTRIES.length];
  const next = ENTRIES[(index + 1) % ENTRIES.length];
  const related = relatedTo(entry);

  // The raw SVG is a separate small file, loaded for the variant on screen.
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let current = true;
    loadSvg(entry, variant).then((text) => {
      if (current) setSvg(text);
    });
    return () => {
      current = false;
    };
  }, [entry, variant]);

  const snippets: Record<Tab, { label: string; text: string; copy: string }> = {
    react: {
      label: "React",
      text: `${importSnippet(entry)}\n\n${jsxSnippet(entry, settings)}\n${jsxSnippet(entry, settings, "hover")}`,
      copy: `${importSnippet(entry)}\n\n${jsxSnippet(entry, settings)}`,
    },
    svg: { label: "SVG", text: svg, copy: svg },
    string: {
      label: "String",
      text: `import { ${stringName(entry, variant)} } from "${PACKAGE}/strings";`,
      copy: `import { ${stringName(entry, variant)} } from "${PACKAGE}/strings";`,
    },
  };
  const current = snippets[tab];

  return (
    <>
      <nav className="note crumbs" aria-label="Breadcrumb">
        <a href="/icons/">Catalogue</a> /{" "}
        <a href={`/icons/?category=${entry.category}`}>
          {CATEGORY_LABELS[entry.category] ?? entry.category}
        </a>{" "}
        / <span aria-current="page">{entry.name}</span>
      </nav>

      <div className="detail">
        <section className="drawing" aria-label="Construction drawing">
          <div className="drawing-head note">
            <span>
              <span className="note-accent">{entry.plate}</span> · {entry.name} · {variant}
            </span>
            <label className="toggle">
              <input
                type="checkbox"
                checked={grid}
                onChange={(event) => setGrid(event.target.checked)}
              />{" "}
              Grid
            </label>
          </div>
          <div className="drawing-stage">
            <div className="drawing-figure">
              {grid ? <Construction size="100%" /> : null}
              <Icon
                ref={figure}
                variant={variant}
                size="100%"
                strokeWidth={settings.strokeWidth}
                accent={settings.accent}
                animate={loop ? true : "hover"}
              />
            </div>
          </div>
          <div className="drawing-foot">
            <fieldset className="segmented">
              <legend className="sr-only">Variant</legend>
              {VARIANTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={variant === item}
                  onClick={() => setVariant(item)}
                >
                  {item[0]?.toUpperCase()}
                  {item.slice(1)}
                </button>
              ))}
            </fieldset>
            <div className="drawing-actions">
              <button type="button" className="button button-small" onClick={playOnce}>
                Play ▸
              </button>
              <button
                type="button"
                className="button button-small"
                aria-pressed={loop}
                onClick={() => setLoop(!loop)}
              >
                {loop ? "Stop loop" : "Loop"}
              </button>
            </div>
          </div>
        </section>

        <section className="spec">
          <p className="note">Sheet 03 · Plate {entry.plate.slice(3)}</p>
          <h1>{entry.component}</h1>
          <dl className="facts">
            <div>
              <dt className="note">Name</dt>
              <dd>{entry.name}</dd>
            </div>
            <div>
              <dt className="note">Category</dt>
              <dd>{CATEGORY_LABELS[entry.category] ?? entry.category}</dd>
            </div>
            <div>
              <dt className="note">Kind</dt>
              <dd>{entry.kind === "glyph" ? "Glyph (no fill; heavier Solid)" : "Shape"}</dd>
            </div>
            <div>
              <dt className="note">Tags</dt>
              <dd>{entry.tags.join(", ")}</dd>
            </div>
          </dl>

          <div className="variants">
            {VARIANTS.map((item) => (
              <button
                key={item}
                type="button"
                className="variant-card"
                aria-pressed={variant === item}
                onClick={() => setVariant(item)}
              >
                <Icon variant={item} size={40} accent={settings.accent} animate="hover" />
                <span className="note">{item}</span>
              </button>
            ))}
          </div>

          <div className="sizes">
            {SIZES.map((size) => (
              <span key={size} className="size">
                <Icon variant={variant} size={size} accent={settings.accent} />
                <span className="note">{size}</span>
              </span>
            ))}
          </div>

          <div className="code-block">
            <div className="code-head">
              <div className="code-tabs" role="tablist" aria-label="Code">
                {(Object.keys(snippets) as Tab[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    onClick={() => setTab(key)}
                  >
                    {snippets[key].label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="copy-button"
                onClick={() => copyText(current.copy, current.label)}
              >
                Copy
              </button>
            </div>
            <Code text={current.text} />
          </div>
        </section>
      </div>

      <nav className="pager" aria-label="Other icons">
        {previous ? (
          <a href={`/icon/?name=${previous.name}`}>
            <span className="note">← {previous.plate}</span>
            {previous.name}
          </a>
        ) : null}
        {next ? (
          <a className="pager-next" href={`/icon/?name=${next.name}`}>
            <span className="note">{next.plate} →</span>
            {next.name}
          </a>
        ) : null}
      </nav>

      {related.length > 0 ? (
        <section className="related">
          <p className="note related-title">
            More in {CATEGORY_LABELS[entry.category] ?? entry.category}
          </p>
          <ul className="plates">
            {related.map((item) => {
              const RelatedIcon = components[item.component];
              return (
                <li className="plate" key={item.name}>
                  <a className="plate-link" href={`/icon/?name=${item.name}`}>
                    <span className="note plate-number">{item.plate}</span>
                    <span className="plate-figure">
                      {RelatedIcon ? (
                        <RelatedIcon
                          variant={variant}
                          size={28}
                          accent={settings.accent}
                          animate="hover"
                        />
                      ) : null}
                    </span>
                    <span className="plate-name">{item.name}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function NotFound({ name }: { name: string | null }) {
  return (
    <section className="page-head">
      <p className="note">Sheet 03 · Plate not found</p>
      <h1>No icon called “{name ?? ""}”.</h1>
      <p>
        It may have a different name. <a href="/icons/">Search the catalogue</a>.
      </p>
    </section>
  );
}

const name = new URLSearchParams(location.search).get("name");
const entry = findEntry(name) ?? (name === null ? ENTRIES[0] : undefined);
const Icon = entry && components[entry.component];

createRoot(byId("detail")).render(
  <StrictMode>
    {entry && Icon ? <Detail entry={entry} Icon={Icon} /> : <NotFound name={name} />}
  </StrictMode>,
);
