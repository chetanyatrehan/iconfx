<h1 align="center">iconfx</h1>

<p align="center">
  <strong>Icons that move.</strong><br />
  120 React icons, drawn from scratch in Line, Duo and Solid, each with its own animation.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@chetanyatrehan/iconfx"><img alt="npm version" src="https://img.shields.io/npm/v/%40chetanyatrehan%2Ficonfx?color=2453D6&label=npm" /></a>
  <a href="https://github.com/chetanyatrehan/iconfx/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/chetanyatrehan/iconfx/ci.yml?branch=main&label=CI" /></a>
  <img alt="One icon is 1.65 kB, minified and brotli-compressed" src="https://img.shields.io/badge/one%20icon-1.65%20kB-2453D6" />
  <img alt="Zero runtime dependencies" src="https://img.shields.io/badge/dependencies-0-2453D6" />
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-2453D6" /></a>
</p>

<p align="center">
  <a href="https://iconfx.vercel.app"><strong>Website</strong></a> ·
  <a href="https://iconfx.vercel.app/icons/"><strong>Browse all 120 icons</strong></a> ·
  <a href="https://iconfx.vercel.app/docs/"><strong>Docs</strong></a>
</p>

<p align="center">
  <a href="https://iconfx.vercel.app/icons/"><img src="https://iconfx.vercel.app/preview.svg" width="928" alt="Ten iconfx icons in Line, Duo and Solid, playing their animations one after another: the bell swings, the heart beats, the door opens" /></a>
</p>

## Why iconfx

- **Every icon moves.** The bell swings, the heart beats, the door opens, the gear turns. Play an animation on hover, on click or in a loop with one prop. Nothing moves for people who turn on "reduce motion".
- **Three styles from one set.** Line for everyday UI, Solid for selected and active states, and **Duo**, the signature style: a soft 16% accent fill plus exactly one small accent detail, such as the dot on a bell.
- **Drawn, not collected.** All 120 icons were drawn for this library on one 24 × 24 grid, with the same stroke, corner radius and keylines, and a linter that checks those rules on every commit.
- **Small.** Each icon is its own module, so you only ship what you import: about 1.65 kB for the first icon with its animation, about 0.1 kB for each one after it, 13.64 kB for all 120.
- **No extras.** Zero runtime dependencies, TypeScript types included, no stylesheet to import, and it works with React 18 and 19, the Next.js App Router and server components.
- **Not only React.** Every icon is also an SVG string and an `.svg` file.

## Install

```sh
npm install @chetanyatrehan/iconfx
```

pnpm: `pnpm add @chetanyatrehan/iconfx` · yarn: `yarn add @chetanyatrehan/iconfx`

## Quick start

```jsx
import { BellIcon, HeartIcon, SendIcon } from "@chetanyatrehan/iconfx";

export function Toolbar() {
  return (
    <nav>
      <BellIcon animate="hover" title="Notifications" />
      <HeartIcon variant="duo" animate="click" />
      <SendIcon variant="solid" size={20} />
    </nav>
  );
}
```

Icon names are the icon's name in PascalCase plus `Icon`: `arrow-right` is `ArrowRightIcon`. Find every name in the [gallery](https://iconfx.vercel.app/icons/), where you can also try the variants, sizes, stroke widths and accent colours, and copy the code.

## Props

| Prop          | Type                               | Default          | What it does                                                        |
| ------------- | ---------------------------------- | ---------------- | ------------------------------------------------------------------- |
| `variant`     | `"line"` `"duo"` `"solid"`         | `"line"`         | Drawing style                                                       |
| `size`        | number or CSS length               | `24`             | Width and height                                                    |
| `color`       | CSS colour                         | `"currentColor"` | Main colour. The default follows the surrounding text colour.       |
| `accent`      | CSS colour                         | `#2453D6`        | Colour of the Duo tint and accent detail                            |
| `strokeWidth` | number                             | `1.75`           | Stroke width on the 24 × 24 grid                                    |
| `animate`     | `false` `"hover"` `"click"` `true` | `false`          | When the animation plays. `true` loops it with a short pause.       |
| `title`       | string                             | none             | Accessible name. Without it the icon is hidden from screen readers. |

Any other SVG attribute, such as `className`, `style` or `onClick`, is passed to the `<svg>` element, and a `ref` points to it.

## The three variants

| Variant | Looks like                                        | Good for                                   |
| ------- | ------------------------------------------------- | ------------------------------------------ |
| `line`  | Outlines only, 1.75 stroke                        | Most of an interface                       |
| `duo`   | Outlines, a 16% accent fill and one accent detail | Feature lists, empty states, highlights    |
| `solid` | Filled shapes with cut-outs for the details       | Selected tabs, active buttons, small sizes |

Arrows and chevrons have no shape to fill, so they follow their own rule: in Duo only the head takes the accent colour, and Solid draws the same arrow with a heavier stroke (2.5 instead of 1.75).

## Animation

```jsx
<BellIcon animate="hover" />  // plays when the pointer enters the icon
<BellIcon animate="click" />  // plays on every click
<BellIcon animate />          // loops, with a short pause between runs
```

Animations use the browser's Web Animations API. Each icon's keyframes live in its own module, so you only ship the animations of the icons you import. Only `transform` and `opacity` change, which keeps the motion smooth on busy pages. When the user has turned on "reduce motion" in their system settings, nothing plays, and a running loop stops at once.

## One accent colour for the whole site

```css
:root {
  --iconfx-accent: #1d9e75;
}
```

The `accent` prop overrides the variable for a single icon: `<BellIcon variant="duo" accent="#d85a30" />`.

## Accessibility

- Without a `title`, an icon is decorative: it gets `aria-hidden="true"` and screen readers skip it. Give icon-only buttons an `aria-label` on the button.
- With a `title`, the icon gets `role="img"` and the title as its accessible name. An `aria-label` on the icon works the same way.
- Animations never play for users who prefer reduced motion.

## Next.js and server components

The icons are client components (`"use client"`), so they work in the Next.js App Router, including inside server components. No configuration is needed.

## Without React

```js
import { bellDuo } from "@chetanyatrehan/iconfx/strings";
// bellDuo is the icon's <svg> markup as a string, for templates, emails or other frameworks.
```

The `.svg` files are in `@chetanyatrehan/iconfx/svg/`, named `<icon>-<variant>.svg`, such as `bell-duo.svg`. Duo files use the `--iconfx-accent` CSS variable, with `#2453D6` as the fallback.

## Bundle size

Measured with [size-limit](https://github.com/ai/size-limit), minified and brotli-compressed. CI fails if a change goes over the budget.

| What you import              | Size     |
| ---------------------------- | -------- |
| One icon, with its animation | 1.65 kB  |
| Each further icon            | ~0.1 kB  |
| All 120 icons                | 13.64 kB |
| One raw SVG string           | 192 B    |

## How the icons are made

Every icon follows [ICON_GUIDELINES.md](https://github.com/chetanyatrehan/iconfx/blob/main/ICON_GUIDELINES.md): a 24 × 24 grid with 2 of padding, a 1.75 stroke with round caps and joins, four keyline shapes, and fixed rules for the Duo accent and the Solid cut-outs. A linter checks those rules in CI, and a contact sheet shows every icon at 16, 24, 32, 48 and 96 px on light and dark backgrounds for review.

The source of every icon is one SVG file per variant in [`icons/`](https://github.com/chetanyatrehan/iconfx/blob/main/icons), plus its animation in `animation.json`. A build script optimises them with SVGO and generates the React components, the raw SVG exports and the type definitions.

## Contributing

Icon requests, bug reports and pull requests are welcome. See [CONTRIBUTING.md](https://github.com/chetanyatrehan/iconfx/blob/main/CONTRIBUTING.md) for the setup and the rules for new icons, and [SECURITY.md](https://github.com/chetanyatrehan/iconfx/blob/main/SECURITY.md) to report a security issue privately.

## License

MIT © Chetanya Trehan
