---
title: Decorations
description: One decoration style, placed as many small tile blocks as a page needs.
sidebar:
  order: 5
---

A page often wants more than one tileset: a couple of tailor-made ones, **plus** small tile blocks
scattered around them, such as a 2×2 in a corner, a stepped 3×4 beside a heading, or an L of three
cells under a photo. These blocks share one visual language and differ only in how many cells they
occupy.

They don't need a file each. Author one *decoration style* and place it as many times as you like:

```svelte
<script lang="ts">
  import { loadTilesetFile } from "@vit-foundation/gen-tilesets";
  import TileDecoration from "@vit-foundation/gen-tilesets/TileDecoration.svelte";
  import { prefixedProvider } from "@vit-foundation/gen-tilesets/render";
  import raw from "./tileset.json";

  const provider = prefixedProvider(import.meta.env.BASE_URL);
  const style = loadTilesetFile(raw);
</script>

<TileDecoration {style} rows={3} columns={2} cellSize={44} options={{ provider, seed: "board-tl" }} />
<TileDecoration {style} rows={2} columns={4} cellSize={44} options={{ provider, seed: "board-br" }} />
```

Without Svelte, use `TileDecorationRenderer` the same way:
`new TileDecorationRenderer(element, { style, rows, columns, cellSize, options })`, with
`update()` for any change and `destroy()` to remove it.

Each placement shares the style's `tiles`, `operations` and assets by reference. The `rows`,
`columns` and `layout` in the style file itself are placeholders that every placement overrides.

**Create `provider` once, and pass the same one every time.** The renderer remembers what the
provider returned for each image for as long as the provider is the same function. Written inline
(`options={{ provider: prefixedProvider(base) }}`), it is a new function on every update. The
renderer then asks it again for every image, a provider that returns a promise starts its work
over, and a provider that throws or rejects is reported through `onAssetError` again.

## No build step

On a plain HTML page, with the package loaded from a CDN. Save this as `index.html` beside the
`tileset.json` and `tiles/` of an unzipped export, and serve the folder
([Getting started](/guides/getting-started/#no-build-step) says why it must be served):

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>A decoration</title>
    <style>
      .corner { --tile-size: 40px; }
    </style>
  </head>
  <body>
    <div class="corner"></div>
    <p>The text after the decoration.</p>
    <script type="module">
      import { loadTilesetFile } from "https://esm.sh/@vit-foundation/gen-tilesets@0.13.0";
      import { TileDecorationRenderer } from "https://esm.sh/@vit-foundation/gen-tilesets@0.13.0/render";

      const style = loadTilesetFile(await (await fetch("./tileset.json")).json());
      new TileDecorationRenderer(document.querySelector(".corner"), {
        style,
        rows: 2,
        columns: 3,
        options: { seed: "corner" },
      });
    </script>
  </body>
</html>
```

- **Set the tile size**, with `--tile-size` as here or with `cellSize`. Without either, a tile is the
  size the style says: its `decoration.cellSize` if it has one, else its `layout.cellSize` (60px in
  the editor's Mosaic template). That is usually too big for a decoration.
- **Let a numbered axis give the element its size.** `rows: 2` makes the decoration two tiles tall.
  An element with a smaller `height` of its own does not shrink it, and the tiles are drawn over
  whatever comes next. Leave that size to the decoration, or make the axis `"fill"` (below).
- **Not every tileset can be a decoration.** One whose operations select fixed cells cannot. See
  [A style must be reusable at any size](#a-style-must-be-reusable-at-any-size).

## Sizing: a number of tiles, or fill

**CSS owns the area; the decoration owns whole tiles.** Each axis is one of two things:

- **A number** (`columns={3}`): the decoration has its own size on that axis, `3 × cellSize`.
- **`"fill"`**: the host's layout gives the size, and the decoration shows as many whole tiles as
  fit. A fill axis needs a **`maxColumns`** (or `maxRows`): the picture is generated once at that
  size and shown as a window onto it.

```svelte
<!-- A band across the top of a section: fill the width, two rows tall. -->
<TileDecoration {style} columns="fill" rows={2} maxColumns={16} anchor="top-right"
  cellSize={32} options={{ provider, seed: "hero" }} />
```

**`anchor`** is the corner the tiles are pinned to: `"top-left"` (the default), `"top-right"`,
`"bottom-left"` or `"bottom-right"`. When the box grows or shrinks, whole tiles appear or disappear
on the sides away from it, and **the tiles already showing never change**: the picture is the
max-size one, so resizing reveals more of it instead of drawing a new one. Space left over that is
smaller than a tile goes to the far sides.

**`edges`** says what happens to that leftover space:

- **`"whole"`** (the default): it stays empty. Only whole tiles show.
- **`"cut"`**: one more tile is drawn there, and the box's edge cuts it, so the box is filled to its
  edge. The cut is on the sides away from the anchor, and the tiles already showing are the same as
  with `"whole"`.

```svelte
<!-- A band that always reaches the right edge of its section. -->
<TileDecoration {style} columns="fill" rows={2} maxColumns={16} edges="cut"
  options={{ provider, seed: "hero" }} />
```

`max*` still sets the size of the picture. A box wider than `maxColumns` tiles leaves the far side
empty even with `"cut"`, because the picture ends there. Raise the max to fill wider boxes.

The common placements:

| Where | Props | What the host does |
| --- | --- | --- |
| A band in an ordinary block `div` | `columns="fill" rows={2} maxColumns={16}` | Nothing: the width fills the div, and the div takes its height from the two rows. |
| A box in a card's margin | `columns="fill" rows="fill" maxColumns={8} maxRows={8} anchor="bottom-right"` | Sizes an absolute box with insets: `position: absolute; top: 0; right: 0; bottom: 0; width: 30%`. |
| A fixed block | `columns={3} rows={2} cellSize={44}` | Nothing; the old call, unchanged. |

**Nothing is ever scaled to fit.** An axis with less room than its tiles shows fewer whole tiles,
or with `edges="cut"` cuts the last one. A numbered axis wider than its parent keeps
`max-width: 100%`, so the page never scrolls sideways, and hides (or cuts) its far tiles the same
way. (Up to 0.12 the tiles came out smaller instead.)

**A fill axis needs a size from the host.** If the decoration's box measures 0 on an axis that wants
tiles, a development build reports it in the console, naming the fix. The usual cause is a
container that sizes itself from its content, such as an absolute box with no insets, a float, an
`inline-block` or a flex item: a fill axis has nothing to give it. Give the container a size on
that axis (insets, `width`, `height`), or give the axis a number. A production build draws nothing
on that axis and does not throw.

### A band as wide as the window

A band that leaves the page's column and reaches both edges of the window:

```css
body  { overflow-x: clip; }
.band { margin-inline: calc(50% - 50vw); --tile-size: 32px; }
```

```svelte
<div class="band">
  <TileDecoration {style} columns="fill" rows={2} maxColumns={48} edges="cut"
    options={{ provider, seed: "band" }} />
</div>
```

`calc(50% - 50vw)` is negative by half of what the window is wider than the column, on each side, so
the band is exactly `100vw` wide wherever the column sits. `100vw` includes the width of a classic
scrollbar, so the band can be a few pixels wider than the visible page. `overflow-x: clip` on
`body` keeps that from adding a horizontal scrollbar. Choose `maxColumns` so that
`maxColumns × tile size` covers the widest window you care about. An axis holds at most 64 tiles.

## The tile size: `cellSize` or `--tile-size`

Pass `cellSize` for a fixed size in CSS px. Leave it out and the decoration reads the
**`--tile-size`** custom property from its container, so the tile size follows your own media or
container queries:

```css
.hero-deco { --tile-size: 44px; }
@media (max-width: 600px) { .hero-deco { --tile-size: 28px; } }
/* or @container, on whatever container you like */
```

```svelte
<div class="hero-deco">
  <TileDecoration {style} columns="fill" rows={2} maxColumns={16} options={{ provider, seed: "hero" }} />
</div>
```

`--tile-size` must be a length above 0 (`px`, `rem`, …); a percentage is refused in development,
because it would resolve against a different box in each place it is read. Without either, the
tile size is the style's own default (below), then its `layout.cellSize`.

`options.sizing: "fixed"` and `options.responsive` rules have no meaning on a decoration and are
refused in development: the window already draws whole tiles at the tile size, and `responsive`
rules would key on a box the decoration sizes itself. Use `"fill"` to follow the container, and
`--tile-size` to change the tile size.

## Defaults in the style file

A style can carry defaults for the decorations placed from it, in an optional `decoration` block:

```json
"decoration": { "cellSize": 32, "maxColumns": 16, "maxRows": 4, "anchor": "top-right", "edges": "cut" }
```

A prop always wins. `--tile-size` beats the file's `cellSize`. The file's `maxColumns` and `maxRows`
fill in a **fill** axis only: on a numbered axis the picture is the count itself, unless you pass a
`max*` prop. Whether an axis fills is not in the file, because that depends on where the host puts
the decoration.

## Seeds, and the editor preview

**`options.seed` is what makes two decorations of the same size differ.** Give each spot its own
seed string. Two spots with the same size and the same seed show the same picture.

**Preview a style in the editor.** Switch the editor's preview from **Page** to **Decorations**:
it draws the file you are editing through `<TileDecoration>`, either as a gallery of seven shapes
(1×1 to 4×1) or at one shape you type, at a cell size of your choice. **Reroll spots** gives every
spot a new seed. The preview tells you if an operation stops the file being a decoration style.

## A style must be reusable at any size

- **No `rect` and no `cellList` Selection,** in any layer of an Operation's `selection`. Both hold literal cell coordinates, which mean nothing
  in a 3×2 spot. `reshapeErrors(style, { rows, columns })` returns one message per offending
  Operation, and `<TileDecoration>` throws on any of them **in a development build**. Use `all`,
  `checkerboard`, `everyNth`, `rowColumn` and `random` instead. `everyNth` counts cells row after
  row, so its picture depends on each spot's width: the same style can give diagonals in one spot
  and stripes in another.
- **Put a `{ tileId: null }` entry in a palette.** It clears the cell, and that gives each spot its
  own silhouette, generated from the seed instead of painted by hand. A style without one draws a
  solid block, which is also a legitimate decoration.
- **`gradient` renormalises per decoration.** It takes its range from the Selection's extent: the
  bounding box of the Operation's selection layers, or the whole grid if any layer has none, as
  under `selection: [{ type: "all" }]`. A ramp authored across 40 columns becomes a
  3-step ramp in a 3-column spot. That is sometimes what you want, but know it happens. `valueNoise`
  does *not* renormalise: its feature size in cells stays the same, so a decoration keeps the grain
  of the tileset it was designed next to.

## Exact by construction

A decoration has no bleed and no vertical offset, and each tile is drawn at the tile size. At an
integer device pixel ratio, cells land on whole pixels at scale 1, with nothing to resample. The
style's own `responsive` rules, if it has any, are dropped, because they were written for its
shape, not for this placement.

## Owning the box yourself

`reshape(style, { rows, columns, cellSize, bleed: 0, yOffset: 0 })` gives you the derived
`TilesetFile` to pass to a plain `<Tileset>`, at a fixed size. You then keep `referenceWidth` and
the box width in agreement yourself (if they disagree, a bleed appears without any error), and you
give up what `<TileDecoration>` adds: `"fill"` axes, the window that keeps tiles still while the box
resizes, and `--tile-size`.
