import {
  BellIcon,
  CameraIcon,
  CloudIcon,
  CloudRainIcon,
  HeartIcon,
  HomeIcon,
  type IconComponent,
  LockIcon,
  MailIcon,
  RefreshIcon,
  SendIcon,
  SettingsIcon,
  TrashIcon,
} from "@chetanyatrehan/iconfx";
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

// The home page imports only the icons it shows, so it loads 12 icons, not 120.
const pick = (icons: Record<string, IconComponent>) =>
  Object.entries(icons).flatMap(([name, Icon]) => {
    const entry = findEntry(name);
    return entry ? [{ ...entry, Icon }] : [];
  });

function Weights() {
  const entries = pick({
    home: HomeIcon,
    bell: BellIcon,
    heart: HeartIcon,
    mail: MailIcon,
    camera: CameraIcon,
    cloud: CloudIcon,
  });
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
  const entries = pick({
    bell: BellIcon,
    heart: HeartIcon,
    send: SendIcon,
    settings: SettingsIcon,
    lock: LockIcon,
    trash: TrashIcon,
    "cloud-rain": CloudRainIcon,
    refresh: RefreshIcon,
  });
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
