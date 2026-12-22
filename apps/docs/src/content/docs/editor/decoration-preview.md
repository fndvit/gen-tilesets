---
title: preview/DecorationPreview, decorations.ts
description: The preview's Decorations mode. Draws the file being edited as a decoration style, through the package's own TileDecoration, as a gallery of fixed shapes or one placement in a container the author resizes. Only the placement's max, anchor and edges write the file.
sidebar:
  order: 56
---

**Written from:** `apps/editor/src/lib/preview/DecorationPreview.svelte`,
`apps/editor/src/lib/preview/PlacementStage.svelte`,
`apps/editor/src/lib/preview/PlacementStrip.svelte`,
`apps/editor/src/lib/preview/decorations.ts`, `decorations.test.ts`,
`apps/editor/src/lib/preview/decorations-explainer.ts`, the decoration transitions in
`document.ts`, and their call sites in `App.svelte` and `PreviewTopBar.svelte`.

## Overview

A file meant only as a decoration style used to be authored blind: Page mode draws it as a page
tileset at a width, never at the 1 × 1, 2 × 3 or 4 × 1 a host places it at. Decorations mode
draws the same file the Page mode would (`shown`: the open draft in, hidden operations out)
through [`<TileDecoration>`](/renderer/tile-decoration/), the component a host page mounts.

- **Gallery**: seven fixed shapes side by side, each with its own seed. Every spot is a window of
  one max-size picture (`galleryMax`), anchored where the file says, so a style using `gradient`
  or `everyNth` looks here as it does in Placement and on a host's page.
- **Placement**: one decoration in a dashed container the author resizes, set up with the strip
  under the top bar. The strip has two labelled groups. **This preview only**: Columns and Rows
  each **Fill | Count** with a number, **Cell px** and **Sample text** (the `avoid` target, which
  can be dragged). **In the file**: the **Max** of each fill axis, a four-corner **Anchor**
  picker, and **Edges: Whole | Cut**. Then **Copy code**. The stage outlines three things: the container (dashed, its px on a
  tab above it), the decoration's own box (solid), and the anchor (a square on the box corner).
  Under the container: `Decoration box · 7 × 2 tiles (max 12 × 2)`. With Edges set to Cut, the
  readout names the cut line of tiles: `8 × 2 tiles, last column cut (max 12 × 2)`. The grid
  lattice is a cell apart in px from the anchor corner, so its last line falls where the box
  cuts the tile.

The top bar's **(i)** opens "How decorations work" (`decorations-explainer.ts`): what a
decoration is, what each view is for, the three outlines, and which settings are saved.

Cell size: in the Gallery, in the top bar, **Fit** (the default) or 24 / 44 / 64 / 96 px; Fit
picks the largest cell, up to 160 px, at which every spot fits the area. In Placement, in the
strip, **File** (the default: the style's own `decoration.cellSize`, else `layout.cellSize`) or a
fixed px set as `--tile-size` on the container, as a host's CSS would. **Reroll spots** applies to
both.

**What writes the file.** The strip's two groups say it on screen. Fill or Count, the count, Cell
px and Sample text are where a host puts the decoration, which the file cannot know: preview state
([view.svelte.ts](/editor/preview-width/)), gone on a reload. On a Count axis the file group says
the max is not used, rather than hiding it.
The max on a fill axis, the anchor and the edges are the style's `decoration` defaults: edited through
`session.apply`, so undoable. A fill axis the file gives no max shows `FALLBACK_MAX` (12) marked
"not in file"; typing a value, or **Save to file** for the fallback itself, writes it.

## In detail

### `decorations.ts`

| Export | Value or rule |
| --- | --- |
| `Span` | `{ rows, columns }`. |
| `GALLERY` | 1×1, 2×2, 3×2, 2×3, 3×3, 1×4, 4×1 (rows × columns): a tile, squares, portrait and landscape blocks, the two strips. Fixed, so it stays a reference to judge edits by. |
| `CELL_SIZES` | `24, 44, 64, 96`, the fixed sizes beside Fit. 44 is the demo's and the docs' size. |
| `FIT`, `CellSetting`, `DEFAULT_CELL` | `"fit"`; a cell setting is a px number or `"fit"`; the default is Fit. |
| `MAX_FIT_CELL`, `MIN_FIT_CELL` | `160`, `8`. Uncapped, a 1×1 spot would fill the area like a poster. Under the floor the area scrolls. |
| `packRows(spans, cell, width, gap)` | The spans split into rows, greedy and in order. The component draws these rows as computed, not left to `flex-wrap`, so the rows drawn are the rows Fit counted. |
| `galleryHeight(spans, rows, cell, metrics)` | The gallery's height, captions and gaps included. |
| `fitGallery(spans, area, metrics)` | Fit: the largest whole-px cell that fits `area`, and its rows. A downward scan, because rows change with the cell, so "fits" is not monotone in it. |
| `spotSeed(index, reroll)` | `"decoration-<index>-<reroll>"`. Fixed by position and reroll count, so an edit redraws each spot with the same seed and before/after can be compared. |
| `decorationErrors(file, span, cellSize)` | `reshapeErrors` with the decoration preset's shape (`bleed: 0, yOffset: 0`): the style half of the package's development check (`decorationErrors`), asked first. |
| `boundOperations(file, numbered?)` | The coordinate-bound operations, as `{ id, index, labels }`: the card's number (counted in `numbered`, the saved stack, so hidden operations do not shift it) and the pinning layers' labels ("Drag", "Handpick"). |
| `spanLabel(span)` | `"columns × rows"`, as the package's decoration errors read. |
| `FALLBACK_MAX`, `MAX_COUNT` | `12`: the max a fill axis uses when the file has none, and the largest Count. Past a dozen tiles a decoration is a page tileset. |
| `parseCount(text)` | A whole number in `[1, MAX_COUNT]`, else `null`: refused, never clamped (**E5**). |
| `galleryMax(file, spans?)` | Every Gallery spot's `maxRows`/`maxColumns`: the file's max, else `FALLBACK_MAX`, never below the largest spot. |
| `Placement`, `PlacementAxis`, `DEFAULT_PLACEMENT` | Per axis `{ mode: "fill" \| "count", count }`; the default is a margin band, columns Fill and 2 rows. |
| `FILE_CELL`, `PlacementCell`, `placementTileSize(file, cell)` | `"file"` or px; the tile size drawn. |
| `maxField(file, axis)`, `axisMax(...)` | The strip's max field (`{ value, inFile }`), and an axis's generated size. |
| `placementProps(file, placement)` | The axes for `<TileDecoration>`, plus `max*` only where a fill axis has none in the file. |
| `fileEdges(file)` | The file's `decoration.edges`, else `"whole"`. |
| `placementCounts`, `placementTiles` | Tiles shown, by the package's `visibleCount` under the file's edges, and the stage's readout (`7 × 2 tiles (max 12 × 2)`, plus `last column cut` when one is). |
| `placementGeometry(file, placement, room, cell)` | `{ box, window, cut }` in container px: the `<TileDecoration>` box (the container on a fill axis, `n × cell` capped at the container's width on a count axis), the window that shows (pinned to its anchor corner, clipped to the box under `edges: "cut"`), and on which axes a tile is cut. The stage's outlines and grid lattice. |
| `samplePlace(pos, text, room)`, `sampleFraction(px, room)` | The sample text's centre in px, held so the text stays inside (centred on an axis narrower than it); and px back to the stored fraction. |
| `placementRoomErrors(file, placement, room)` | The package's `roomErrors` for the container: App shows them as a failure notice. |
| `placementCode(file, placement, seed, cell)` | Copy code: `{ markup, css }`. Writes `style`, axes, seed, and `max*` only where the file lacks it; never `anchor`, `edges` or `cellSize`. A fixed cell is written as `--tile-size` CSS. |
| `defaultContainer(area, cell)`, `clampContainer(size, area)` | The container before the first drag (60% wide, three tiles tall), and the clamp to `0…area`. 0 is allowed so the zero-room notice can be reached. |

### `document.ts`

| Transition | Rule |
| --- | --- |
| `setDecorationMax(key, text)` | Writes `decoration.maxColumns` or `maxRows`: an integer `1…MAX_AXIS` (`parseDecorationMax` in `fields.ts`), else the file unchanged. |
| `setDecorationAnchor(anchor)` | Writes `decoration.anchor`. |
| `setDecorationEdges(edges)` | Writes `decoration.edges`. |

All three return the file itself when nothing changes, so `session.apply` pushes no empty undo entry.

### `DecorationPreview`

| Prop | Meaning |
| --- | --- |
| `style` | App's `shown`. |
| `options` | `TilesetOptions` less `seed`: `loadSalt`, `provider`, `onAssetError`. Each spot adds its own seed. |
| `operations` | The saved stack, for numbering in the note. |

- **Checked once before anything mounts.** If `decorationErrors` is non-empty nothing draws and
  one note names the operations ("Operation 3 · Drag") and says hiding them previews the rest.
  Once, not per spot: no shape the view offers can fail on its own, and seven copies of one
  message (seen on Collage) said nothing more. Each `<TileDecoration>` still checks itself as it
  mounts.
- **Fit measures, the spots follow.** The area is measured with `bind:clientWidth`/`clientHeight`.
  The gaps and the caption height are read from the CSS, so a token change cannot desync them.
  Under Fit the spots are placed absolutely over the area, so their height cannot grow the area
  they were fitted to. At a fixed cell they stay in the flow and the preview scrolls. The cell
  drawn goes to `preview.drawnDecorationCell` for the readout.
- **Grid on** draws each spot's edge and cell lattice over it, a cell apart in px from the
  anchor corner, so the lines stay on cell edges, including a column the spot's edge cuts.
- **A spot wider than the column shows the columns that fit** (`shownColumns`, the package's
  `visibleCount`), as it would in a narrow page: tiles keep their size. Under the file's
  `edges: "cut"` the last one is cut at the spot's edge, and the caption says `last cut`.
- **No overlays.** Selection overlay, brush and rectangle are Page-only.

### `PlacementStage` and `PlacementStrip`

- **The container is the host's element.** Its width is the author's; its height only on a fill
  rows axis (a count axis has its own height, `rows × cell`). It sits out of the flow over the
  area, so its height cannot grow the room it is clamped to. Handles on the right, the bottom and
  the corner (fill rows only), pointer and arrow keys (10 px, 100 with Shift).
- **Measured, then said.** The container's size gives the readout and the zero-room errors, both
  by the package's own rules. The readout and the container's px tab are drawn on the stage; the
  errors go to `preview.placementErrors`, read by App's notices.
- **Three outlines.** The container's dashed edge, the box's solid one (`placementGeometry`; on
  a fill axis the two coincide), and the anchor square centred on the box corner, ringed in the
  paper colour so it shows on a dark tile. All `pointer-events: none`.
- **Sample text** is a text in the container, `options.avoid`'s target, so the tiles under it
  clear, whole. It is a `role="button"` you can drag (pointer capture) or move with the arrow keys
  (10 px, 100 with Shift); its place is a fraction of the container, so a resize keeps it. The
  package's `MutationObserver` sees its inline `left` / `top` change and the mask follows.
- **The strip** sits in App's `.canvas` above the picture area, not in the top bar, which shares a
  subgrid row with the sidebar's. Two groups, each with its name and what it means written beside
  it (not in a hint): "This preview only" and, after a hairline, "In the file". The max field
  commits on Enter or blur, so a typed value is one undo step. The anchor picker is a radio group
  over a 2 × 2 grid, 24 px targets.
- **Copy code** opens a popup with the markup and, for a fixed cell, the CSS, each with its own
  Copy button; the text stays selectable if the clipboard refuses.

### Tests

`decorations.test.ts`: the gallery's shapes are distinct and parse; the default cell is Fit;
`packRows` keeps the order and gives an over-wide spot its own row; `fitGallery`'s cell fits its
area and one px more does not, it wraps more in a tall area, and it holds to `MAX_FIT_CELL` and
`MIN_FIT_CELL`;
`parseCount` takes 1–12 and refuses empty, zero, negatives, fractions, exponents and 13; seeds
differ per spot and per reroll and are stable; `decorationErrors` is empty for a procedural file
at every shape and names a `rect`; `boundOperations` numbers by the saved stack and labels Drag
and Handpick; `galleryMax` falls back and floors at the largest spot; `placementProps` adds a max
only where the file lacks one; counts, readout and room errors follow the package's rules (room
less than a tile is not an error); `placementGeometry` pins the window to each anchor corner of
the box, not the container, caps a count box at the container's width, and under `edges: "cut"`
clips the window to the box and flags the cut axes (never for a subpixel-short box); `samplePlace` keeps
the text inside and centres it on an axis narrower than it; `placementCode` leaves out what the file says and writes a
fixed cell as CSS; the container clamps to `0…area`. `document.test.ts`: the max, anchor and edges
transitions write, refuse out-of-range text, and are the identity when nothing changes.
