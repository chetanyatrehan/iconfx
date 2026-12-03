import packageJson from "../../../../packages/iconfx/package.json";
import { highlightStaticBlocks, setUpCopyButtons } from "./code";
import { setUpTabs } from "./tabs";

/** Shared setup for every page: version labels, sheet number, code blocks, tabs and copy buttons. */
export function startSite(sheet: string): void {
  // 0.0.0 means "not released yet"; show the version the first release will have.
  const version = packageJson.version === "0.0.0" ? "1.0 preview" : `v${packageJson.version}`;
  for (const element of document.querySelectorAll("[data-version]")) element.textContent = version;
  for (const element of document.querySelectorAll("[data-sheet]")) element.textContent = sheet;
  highlightStaticBlocks();
  setUpTabs();
  setUpCopyButtons();
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

/** A short message at the bottom of the screen, such as "Copied BellIcon". */
export function toast(message: string): void {
  let element = document.querySelector<HTMLElement>(".toast");
  if (!element) {
    element = document.createElement("div");
    element.className = "toast";
    element.setAttribute("role", "status");
    document.body.append(element);
  }
  element.textContent = message;
  element.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (element) element.hidden = true;
  }, 1600);
}

/** Copies text, and reports the result in a toast. */
export async function copyText(text: string, what: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(`Copied ${what}`);
  } catch {
    toast("Copy is blocked in this browser");
  }
}
