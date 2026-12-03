import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ENTRIES, findEntry } from "../lib/catalog";
import { byId } from "../lib/dom";
import { startSite } from "../lib/site";

startSite("01 / 04 · Home");

// Replay the construction: remove the class, let the browser notice, add it back.
const stage = byId<HTMLElement>("stage") as unknown as SVGSVGElement;
byId<HTMLButtonElement>("replay").addEventListener("click", () => {
  stage.classList.remove("is-playing");
  void stage.getBoundingClientRect();
  stage.classList.add("is-playing");
});

const pick = (names: string[]) =>
  names.map((name) => findEntry(name)).filter((entry) => entry !== undefined);

function Weights() {
  const entries = pick(["home", "bell", "heart", "mail", "camera", "cloud"]);
  return (
    <>
      {(["line", "duo", "solid"] as const).map((variant) => (
        <div className="weights-row" key={variant}>
          <span className="weights-label">{variant}</span>
          {entries.map(({ name, Icon }) => (
            <span className="weights-cell" key={name}>
              <Icon variant={variant} size={36} animate="hover" title={`${name}, ${variant}`} />
            </span>
          ))}
        </div>
      ))}
    </>
  );
}

function Motion() {
  const entries = pick([
    "bell",
    "heart",
    "send",
    "settings",
    "lock",
    "trash",
    "cloud-rain",
    "refresh",
  ]);
  return (
    <>
      {entries.map(({ name, plate, Icon }) => (
        <a className="motion-plate" href={`/icon/?name=${name}`} key={name}>
          <Icon variant="duo" size={48} animate title={name} />
          <span className="note">
            <span className="note-accent">{plate}</span>
            <span>{name}</span>
          </span>
        </a>
      ))}
    </>
  );
}

createRoot(byId("weights")).render(
  <StrictMode>
    <Weights />
  </StrictMode>,
);
createRoot(byId("motion")).render(
  <StrictMode>
    <Motion />
  </StrictMode>,
);

// Keep the figures honest if the icon count changes.
const count = document.querySelector(".figures .figure");
if (count) count.textContent = String(ENTRIES.length);
