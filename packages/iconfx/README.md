# iconfx

Animated React icons, drawn from scratch, in three styles: Line, Duo and Solid.

**Website, gallery and docs: [iconfx.vercel.app](https://iconfx.vercel.app)**

![Ten iconfx icons in the three variants: Line, Duo and Solid](https://iconfx.vercel.app/preview.svg)

> **Release candidate.** All 120 icons are done. Nothing is on npm yet; the first release will be 1.0.0. See the [roadmap](https://github.com/chetanyatrehan/iconfx/blob/main/ROADMAP.md).

- **Duo, the signature style.** A soft 16% accent fill plus exactly one small accent detail, such as the dot on a bell or the sparkle on a heart.
- **Built-in animation** for every icon, on hover, on click or in a loop: the bell swings, the heart beats, the door opens. Nothing moves when the user prefers reduced motion.
- **Tree-shakable.** Each icon is its own module. Importing one icon, with its animation, adds about 1.6 kB (minified and brotli-compressed) to your bundle, and each further icon about 0.1 kB. All 120 together are 13.6 kB.
- **Zero runtime dependencies.** React 18 or 19 is a peer dependency.
- **Raw SVG too.** Every icon is also exported as an SVG string and an `.svg` file, for projects without React.

## Usage

```sh
npm install @chetanyatrehan/iconfx
```

```jsx
import { BellIcon } from "@chetanyatrehan/iconfx";

<BellIcon />
<BellIcon variant="duo" size={32} accent="#1D9E75" />
<BellIcon variant="solid" title="Notifications" />
<BellIcon animate="hover" />
```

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

Arrows and chevrons have no shape to fill, so they follow their own rule: in Duo only the head takes the accent colour, and Solid draws the same arrow with a heavier stroke (2.5 instead of 1.75).

### Animation

Animations use the browser's Web Animations API. Each icon's keyframes live in its own module, so you only ship the animations of the icons you import, with no stylesheet to add. Only `transform` and `opacity` change, which keeps the motion smooth on busy pages. When the user has turned on "reduce motion" in their system settings, nothing plays, and a running loop stops at once.

The icons are client components (`"use client"`), so they work in the Next.js App Router, including inside server components.

### One accent colour for the whole site

```css
:root {
  --iconfx-accent: #1d9e75;
}
```

The `accent` prop overrides the variable for a single icon.

### Without React

```js
import { bellDuo } from "@chetanyatrehan/iconfx/strings";
```

The `.svg` files are in `@chetanyatrehan/iconfx/svg/`, named `<icon>-<variant>.svg`, such as `bell-duo.svg`.

## How the icons are made

Every icon follows [ICON_GUIDELINES.md](https://github.com/chetanyatrehan/iconfx/blob/main/ICON_GUIDELINES.md): a 24 × 24 grid with 2 of padding, a 1.75 stroke with round caps and joins, four keyline shapes, and fixed rules for the Duo accent and the Solid cut-outs. A linter checks those rules in CI, and a contact sheet shows every icon at 16, 24, 32, 48 and 96 px on light and dark backgrounds for review.

The source of every icon is one SVG file per variant in [`icons/`](https://github.com/chetanyatrehan/iconfx/blob/main/icons). A build script optimises them with SVGO and generates the React components, the raw SVG exports and the type definitions.

## Contributing

See [CONTRIBUTING.md](https://github.com/chetanyatrehan/iconfx/blob/main/CONTRIBUTING.md). Security issues: see [SECURITY.md](https://github.com/chetanyatrehan/iconfx/blob/main/SECURITY.md).

## License

MIT
