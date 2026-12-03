import { h } from "./dom";

/**
 * Minimal syntax colouring for the short HTML, JS and JSX snippets on this
 * site: strings, tags, keywords and comments. Each token becomes a span with
 * textContent, so the code is never parsed as HTML.
 */
const TOKEN =
  /("[^"]*"|'[^']*'|\/\/[^\n]*|<\/?[\w.-]+|\/?>|\b(?:import|from|const|export|function|return)\b|\{[^}\n]*\})/g;

function tokenClass(token: string): string {
  if (token.startsWith('"') || token.startsWith("'")) return "tok-string";
  if (token.startsWith("//")) return "tok-comment";
  if (token.startsWith("<") || token.endsWith(">")) return "tok-tag";
  if (token.startsWith("{")) return "tok-expr";
  return "tok-keyword";
}

export function highlight(code: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  let last = 0;
  for (const match of code.matchAll(TOKEN)) {
    const start = match.index;
    if (start > last) fragment.append(code.slice(last, start));
    fragment.append(h("span", { class: tokenClass(match[0]) }, match[0]));
    last = start + match[0].length;
  }
  fragment.append(code.slice(last));
  return fragment;
}

/** Colours every <pre class="code"> on the page that has static content. */
export function highlightStaticBlocks(): void {
  for (const block of document.querySelectorAll<HTMLElement>("pre.code code")) {
    if (block.textContent) block.replaceChildren(highlight(block.textContent));
  }
}

/** The element a copy button copies: a named element, or the visible panel of a tab group. */
function copySource(button: HTMLButtonElement): HTMLElement | null {
  if (button.dataset.copyActive) {
    const panels = document.querySelectorAll<HTMLElement>(
      `[data-panel="${button.dataset.copyActive}"]`,
    );
    return [...panels].find((panel) => !panel.hidden) ?? null;
  }
  const id = button.dataset.copy;
  return id ? document.getElementById(id) : null;
}

/**
 * Copies an element's text and reports it on the button. If the clipboard is
 * blocked, the text is selected instead so Ctrl+C still works.
 */
export async function copyFrom(
  button: HTMLButtonElement,
  source: HTMLElement | null,
): Promise<void> {
  if (!source) return;
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText((source.textContent ?? "").trim());
    button.textContent = "Copied";
  } catch {
    getSelection()?.selectAllChildren(source);
    button.textContent = "Press Ctrl+C";
  }
  setTimeout(() => {
    button.textContent = label;
  }, 1500);
}

/** Wires every copy button: [data-copy="id"] or [data-copy-active="panel group"]. */
export function setUpCopyButtons(): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "button[data-copy], button[data-copy-active]",
  )) {
    button.addEventListener("click", () => copyFrom(button, copySource(button)));
  }
}
