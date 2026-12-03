# Icon guidelines

Every iconfx icon follows these rules, so 150 icons drawn at different times still look like one family. Rules marked **(linted)** are checked by `npm run icons:lint`, which fails CI when an icon breaks them. The rest are checked by eye on the contact sheet (`npm run sheet:dev`).

All icons are drawn from scratch for this project. Never copy, trace or adapt path data from another icon set (Lucide, Tabler, Iconsax, Phosphor, Heroicons, Material or any other). Only the common metaphor is shared: a bell is a bell.

## Canvas

| Rule            | Value                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------- |
| Canvas          | 24 × 24, `viewBox="0 0 24 24"` **(linted)**                                                   |
| Padding         | 2 on every side                                                                               |
| Live area       | 20 × 20, from 2 to 22 on both axes                                                            |
| Geometry        | Every point, curve and arc stays inside the live area **(linted)**                            |
| Stroke overhang | The stroke may extend up to half its width (0.875) into the padding. Nothing else goes there. |
| Coordinates     | Prefer multiples of 0.25. Keep at most 3 decimals.                                            |

## Keyline shapes

Keylines are the standard outlines an icon's main shape should fill. Different shapes need different sizes to look equally big: a circle filling the live area looks smaller than a square that does the same.

| Keyline   | Size        | Position             | Use for                              |
| --------- | ----------- | -------------------- | ------------------------------------ |
| Circle    | diameter 20 | centre 12, 12        | round objects: clock, globe, avatar  |
| Square    | 18 × 18     | 3 to 21              | square objects: app, calendar, image |
| Portrait  | 16 × 20     | x 4 to 20, y 2 to 22 | tall objects: phone, file, bottle    |
| Landscape | 20 × 16     | x 2 to 22, y 4 to 20 | wide objects: laptop, card, envelope |

The contact sheet's grid overlay draws all four. A main shape should touch its keyline on at least two opposite sides. Thin or pointed shapes, such as arrows or a paper plane, may reach the live area edge.

## Strokes

- Stroke width 1.75 on every stroke. The `strokeWidth` prop changes it for the whole icon. **(linted: no element sets its own stroke width)**
- Round caps and round joins everywhere. **(linted)**
- Leave at least 1.5 of visible space between strokes that do not touch. At 1.75 stroke width, their centre lines are then at least 3.25 apart.
- Corner radius: 2 on shapes wider than 12, 1.5 on smaller shapes, 1 on small details. Sharp corners only where the object is sharp, such as an arrow tip or a paper plane.

## Colour

Icons never contain a colour value. **(linted)**

- `fill` and `stroke` may only be `none` or `currentColor`. The icon then takes the text colour, or the `color` prop.
- Duo marks its accent parts with `data-fx` (see below). The build script turns those into the accent colour, which comes from the `accent` prop or the `--iconfx-accent` CSS variable.
- No white or background-coloured shapes. They break on any background that is not white.

## The three variants

Each icon has all three variants, drawn on the same skeleton. **(linted: all three files exist)**

### Line

Strokes only. Nothing is filled. **(linted)**

### Duo, the signature style

Duo is the Line icon plus two things:

1. **A soft tint.** The main shape is filled with the accent colour at 16% opacity. The tinted element has `data-fx="tint"`, `fill="currentColor"` and `fill-opacity=".16"`. **(linted: at least one tint, opacity exactly .16)**
2. **Exactly one accent detail.** One small element drawn in the accent colour, with `data-fx="accent"`. **(linted: exactly one)**

The accent detail says something about the icon. It is never decoration for its own sake:

| Detail             | Example                               |
| ------------------ | ------------------------------------- |
| A status dot       | the notification dot on a bell        |
| A sparkle          | love or "new" on a heart or star      |
| A glint            | the reflection on a lens or a screen  |
| Motion lines       | speed lines behind a paper plane      |
| The part that acts | the door of a house, the tip of a pen |

It fits inside a 6 × 6 box, unless it is the "part that acts". It sits where the eye expects it, usually the top right for dots and sparkles. One accent element may contain several subpaths, such as two speed lines, as long as they read as one detail.

Duo has to line up exactly, edge to edge, or the two colours show every small error:

- **The tint follows the centre line of the strokes around it.** Reuse the outline's own path where you can (the bell, the heart). When the tint is a separate shape (the house), trace it along the stroke centre lines, so the stroke covers its edge evenly on every side. Never draw the tint a little inside or outside the outline.
- **A detail that touches the outline is drawn before it**, so the main stroke covers the join. The house's door is drawn before the floor line, so its feet disappear into the floor instead of poking through it in the accent colour.
- **A detail that stands apart keeps a visible gap of at least 1** from every other stroke: the bell's dot, the heart's sparkle.
- **Motion lines follow the motion.** The paper plane's speed lines run parallel to its flight path, with equal lengths and an even gap.

### Solid

The main shape is filled with `currentColor`. **(linted: at least one filled shape)**

- The filled shape keeps the same stroke as Line, so its outline matches Line exactly.
- Inner details are **real cut-outs**: holes in the filled shape that show whatever is behind the icon. Draw them as extra subpaths with `fill-rule="evenodd"`, or as a notch in the outer outline when the detail reaches the edge (the door of the house).
- Because the filled shape is also stroked, the stroke paints 0.875 into every hole. Draw each hole 0.875 larger on every side than it should look. A slit that should look 1.5 wide is drawn 3.25 wide, with round ends.
- Open lines that are not part of a closed shape, such as the bell's hanger, stay plain strokes.
- No masks. A mask needs an `id`, and two icons with the same `id` on one page break each other.

### Glyphs: arrows, chevrons and other open strokes

Some icons have no closed shape to tint or fill: an arrow is a line and a head. These are glyphs, marked with `"kind": "glyph"` in `meta.json`, and their variants work differently: **(linted)**

| Variant | Glyph rule                                                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Line    | The plain strokes, like any icon                                                                                                            |
| Duo     | The same strokes, with no tint. The head (the part that points) is the one accent detail. A chevron is all head, so all of it is the accent |
| Solid   | The same strokes, drawn heavier: 2.5 at the default 1.75, and in the same proportion for any `strokeWidth`. No fills                        |

The shape stays identical in all three variants, so an arrow reads the same wherever it is used. In Duo, the accent head is drawn after the shaft, so the point is fully in the accent colour.

## Source files

```
icons/
  bell/
    line.svg
    duo.svg
    solid.svg
    meta.json
    animation.json
```

The `svg` element is exactly: **(linted)**

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
```

Inside it: **(linted)**

- Allowed elements: `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`, `g`.
- Allowed attributes: geometry (`d`, `cx`, `cy`, `r`, `rx`, `ry`, `x`, `y`, `width`, `height`, `x1`, `y1`, `x2`, `y2`, `points`), plus `fill`, `stroke`, `fill-rule`, `fill-opacity`, `data-fx` and `data-part`.
- Not allowed: `transform`, `style`, `class`, `id`, `opacity`, `stroke-width`, `mask`, `clip-path`, `filter`, gradients, `<text>`, `<image>`, `<use>`.

`meta.json`: **(linted)**

```json
{
  "category": "communication",
  "tags": ["notification", "alert", "alarm"]
}
```

Glyphs add `"kind": "glyph"`.

Categories: `arrows`, `ui`, `actions`, `files`, `media`, `communication`, `devices`, `user`, `settings`, `shopping`, `weather`, `dev`.

## Animation

Every icon has one short animation that shows what the object does: the bell swings, the heart beats, the door opens, the plane flies off and comes back. It plays on hover, on click or in a loop (the `animate` prop), and never when the user prefers reduced motion.

### Parts

Mark each moving piece with `data-part`, in kebab-case. When several shapes move together, wrap them in one `<g data-part="...">`. Each name appears once per file. **(linted)**

The same part has the same name in all three variants, so the animation is written once. A variant may leave a part out: Solid has no separate door, and only Duo has the bell's dot. Every variant must have at least one animated part. **(linted)**

### animation.json

```json
{
  "duration": 1000,
  "easing": "ease-in-out",
  "parts": {
    "bell": {
      "origin": [12, 2.5],
      "keyframes": [
        { "offset": 0, "transform": "none" },
        { "offset": 0.15, "transform": "rotate(16deg)" },
        { "offset": 1, "transform": "none" }
      ]
    }
  }
}
```

| Rule                                                                                                    | Why                                                                                   |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Only `transform` (translate, scale, rotate) and `opacity` **(linted)**                                  | Browsers animate both off the main thread, so a busy page does not make icons stutter |
| `duration` from 200 to 2000 ms **(linted)**; aim for 700 to 1100                                        | Long enough to read, short enough not to distract                                     |
| Every part ends where it starts **(linted)**                                                            | The icon always comes back to rest                                                    |
| `origin` is a point on the 24 × 24 grid **(linted)**                                                    | The pivot: the bell swings from the top of its hanger, the door opens from its hinge  |
| Every part in `animation.json` exists in a variant, and every `data-part` has an animation **(linted)** | No dead or missing motion                                                             |
| `easing` per animation, or per keyframe                                                                 | `linear`, `ease`, `ease-in`, `ease-out`, `ease-in-out` or a `cubic-bezier()`          |

Movement stays small. Moving parts may cross the live area for a moment, but should stay inside the 24 × 24 canvas.

## Names

- Folder: kebab-case, singular, the object rather than the meaning: `arrow-right`, `credit-card`, `bell`. **(linted)**
- React component: PascalCase plus `Icon`, made by the build script: `arrow-right` becomes `ArrowRightIcon`.
- Raw SVG file: `<name>-<variant>.svg`, such as `bell-duo.svg`.
- Brand logos are never added. They are trademarks.

## Review process

1. Draft the three variants for a batch of about 20 icons.
2. `npm run icons:lint` must pass.
3. Open the contact sheet. Check every icon at 16, 24, 32, 48 and 96 px, on light and dark, with the grid overlay on and off.
4. Check by eye: keyline size, visual weight next to its neighbours, gaps of at least 1.5, the accent detail, that the Duo tint lines up with the strokes, and the cut-outs at 16 px.
5. Set **Animate** to Loop and watch each animation, then try Hover and Click.
6. The maintainer approves the batch before it is merged.
