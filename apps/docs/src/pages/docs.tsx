import type { IconProps } from "@chetanyatrehan/iconfx";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { findEntry } from "../lib/catalog";
import { byId } from "../lib/dom";
import { startSite } from "../lib/site";

startSite("04 / 04 · Specification");

const bell = findEntry("bell");
const heart = findEntry("heart");
const send = findEntry("send");

function Variants() {
  if (!bell || !heart || !send) return null;
  return (
    <div className="demo-row">
      {(["line", "duo", "solid"] as const).map((variant) => (
        <figure key={variant} className="demo-cell">
          <span className="demo-icons">
            <bell.Icon variant={variant} size={36} />
            <heart.Icon variant={variant} size={36} />
            <send.Icon variant={variant} size={36} />
          </span>
          <figcaption className="note">variant="{variant}"</figcaption>
        </figure>
      ))}
    </div>
  );
}

function Animation() {
  if (!bell) return null;
  const modes: { label: string; animate: NonNullable<IconProps["animate"]>; hint: string }[] = [
    { label: 'animate="hover"', animate: "hover", hint: "Point at it" },
    { label: 'animate="click"', animate: "click", hint: "Click it" },
    { label: "animate", animate: true, hint: "Loops" },
  ];
  return (
    <div className="demo-row">
      {modes.map((mode) => (
        <figure key={mode.label} className="demo-cell">
          <bell.Icon variant="duo" size={48} animate={mode.animate} />
          <figcaption className="note">
            {mode.label} <span className="muted">· {mode.hint}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

createRoot(byId("variants-demo")).render(
  <StrictMode>
    <Variants />
  </StrictMode>,
);
createRoot(byId("animation-demo")).render(
  <StrictMode>
    <Animation />
  </StrictMode>,
);

// Mark the section being read in the table of contents.
const links = new Map(
  [...document.querySelectorAll<HTMLAnchorElement>(".toc a")].map((link) => [
    link.hash.slice(1),
    link,
  ]),
);
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of links.values()) link.removeAttribute("aria-current");
      links.get(entry.target.id)?.setAttribute("aria-current", "true");
    }
  },
  { rootMargin: "-30% 0px -60% 0px" },
);
for (const section of document.querySelectorAll(".doc")) observer.observe(section);
