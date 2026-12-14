# Decoration sizing (B-041, B-042)

Design record for how a decoration takes its size and how it behaves when the room it has changes.

- 2026-11-18: first design, agreed with Pol in discussion.
- 2026-11-23: open questions resolved and the editor designed.
- 2026-11-23: **simplified after a blank-slate review.** The review asked: if decorations did not
  exist yet, would we design all of this? The answer was no. The earlier version (global
  auto/manual mode, 8 anchors, `min*`, a `shrink` flag, a `breakpoints` array, overflow past the
  box, falloff) is in git at `a96b566` (the 2026-11-18 version; the 2026-11-23 resolutions were
  never committed). §9 says what was dropped or deferred, and why, and keeps the falloff design.
- 2026-12-14: **`edges: "whole" | "cut"` added** (Pol, from the Placement view). "Whole tiles
  only" (§3) becomes the default rather than an invariant: with `"cut"`, a box is filled to its
  edge and the far tile is cut there. §3, §4, §6 and §9 are updated to match.

- 2026-12-14: **built** on branch `decoration-sizing` (Blocks 0–6 and the two `edges` blocks),
  for release 0.13.0. The open questions (§10) are all closed. This file is now a record of why
  the design is what it is; the code and the docs site describe what it does.

**Built.** Where the build changed a decision, the section says so. §11 is the investigation that
came before the first line of code (build step 0), kept for its measurements.

## 1. The problem

A decoration is a small block of tiles in a page margin, drawn from a shared style
(`apps/docs/src/content/docs/guides/decorations.md`). Today the host gives it `rows`, `columns`
and `cellSize`. `decorationBox` (`packages/tileset/src/render/decoration.ts:118`) fixes the box at
`columns × cellSize` px, and `tileset.css` adds `max-width: 100%` so a box wider than its parent
shrinks instead of making the page scroll sideways.

First use (2026-11-16) found three problems:

- **B-041: it cannot adapt to the page.** `options.responsive` rules reach a decoration, but they
  key on the render box's width (`render/options.ts:162`) and cannot change the box itself. "Use
  2 columns on a phone" cannot be written. The only adaptation is the shrink.
- **B-042(a): it collapsed to zero width inside an absolutely positioned parent**, although the
  box carries a width. **Reproduced in build step 0 (§11.1).** The suspect was the mixed rule "N px wide, but never
  wider than 100% of you": a parent that sizes itself to its child gets a circular question back.
- **B-042(b): the shrink is silent.** Tiles draw smaller than the declared `cellSize` and nothing
  says so.

The underlying issue is that the box is half "I decide my size" and half "you decide my size".

**Build step 0 is reproducing B-042(a)** in `apps/demo`. If it turns out to be a one-line CSS
interaction, that is recorded, and this design stands on B-041 alone.

## 2. Design principle

**CSS owns the area. The package owns whole tiles.**

A host page already has a complete system for deciding how big things are: containers, insets,
`@media`, `@container`, custom properties. A decoration should take its area from that system and
add only what CSS cannot do: fit whole tiles into the area, and keep the picture stable while the
area changes.

Every feature below was measured against one question: *does CSS already do this?* If it does,
the package does not offer a second way.

## 3. Invariants

These hold in every case.

- **Whole tiles by default; a cut only at the box's edge.** With `edges: "whole"` (the default),
  no tile is ever cut. When there is less room than the full picture, whole tiles are hidden, and
  space left over that is smaller than one tile stays empty, on the side away from the anchor.
  With `edges: "cut"` (2026-12-14), that space gets one more tile, which the box's edge cuts, so the
  box is filled to its edge, up to `max*` tiles. Either way a tile is never cut by anything but
  the decoration's own box. The screen edge never cuts one: the next invariant still holds.
- **One tile size.** All cells in a decoration are the same size. Nothing scales the tiles down to
  fit; the tile size changes only when `cellSize` changes (§4).
- **Never draws outside its box.** The box is what the host laid out, and the tiles stay inside
  it. So the layout never moves, and there is no sideways scrollbar to prevent.
- **Window, no reshuffle.** Each spot is generated once, at its largest size, and shows a window of
  that picture. Resizing reveals or hides whole tiles at the side away from the anchor; tiles
  already visible never change.
  - Tile choice is positional (`hash.ts`). Only two pieces of the engine depend on grid size:
    - `gradient`, which normalises over the extent (`registry/sources.ts:242`);
    - `everyNth`, which counts over `ctx.columns` (`registry/selections.ts:217`).
  - Generating at the max size makes both stable. Their pattern no longer depends on the
    *current* size, because the picture is always the max-size one. Today they depend on each
    spot's size (decorations guide, "A style must be reusable at any size").

## 4. The model

Four settings, plus the existing `avoid`.

| Setting | Values | Meaning |
|---|---|---|
| `columns`, `rows` | a number, or `"fill"` | **Per axis.** A number is an intrinsic size: the box is `n × cellSize` on that axis. `"fill"` means the container gives the size and the decoration shows as many whole tiles as fit. |
| `maxColumns`, `maxRows` | a number | **Required on a fill axis.** The size of the generated picture on that axis, and the most tiles it can show. On an intrinsic axis it is the count itself. |
| `anchor` | `"top-left"` (default), `"top-right"`, `"bottom-left"`, `"bottom-right"` | The corner the decoration is pinned to. It grows away from both sides of that corner; leftover space (less than one tile) goes to the far sides. |
| `edges` | `"whole"` (default), `"cut"` | What the leftover space gets: nothing, or one more tile cut by the box. Both axes, fill or intrinsic (Pol, 2026-12-14). |
| `cellSize` | px, or read from `--tile-size` | The tile size. See below. |
| `options.avoid` | `{ targets, padding }` (`render/options.ts:154`), unchanged | Clears tiles under the target elements. Because of the window, cleared tiles leave holes and nothing reshuffles. |

The common case, a margin band, is a fill width and a fixed number of rows:

```svelte
<TileDecoration {style} columns="fill" rows={2} maxColumns={12} anchor="top-right"
  options={{ provider, seed: "hero" }} />
```

Today's call, `rows={3} columns={2} cellSize={44}`, keeps working and means what it means now:
both axes intrinsic.

### The tile size comes from CSS

`cellSize` is either a number of px or, when it is not given, the value of the `--tile-size`
custom property on the decoration's container, read when the renderer measures. So the host
changes the tile size with its own queries:

```css
.hero-deco { --tile-size: 44px; }
@media (max-width: 600px) { .hero-deco { --tile-size: 32px; } }
/* or @container, keyed on whatever container the host likes */
```

**Why this does not loop.** The earlier design keyed a `breakpoints` array on the viewport,
because a tile size keyed on the box would loop: on an intrinsic axis the box is
`columns × cellSize`, so changing `cellSize` changes what was measured. A custom property set by
the host's queries is decided outside the decoration, by conditions the decoration cannot change
(the viewport, or a container that the host sizes). If a host writes a container query on a
container that is itself sized by the decoration's intrinsic width, it has made a CSS cycle, and
CSS containment rules already forbid a size container from taking its size from its children.

**Why not a package `breakpoints` array.** It would be a second responsive system beside the
host's own, with its own syntax, beside `options.responsive` as well. A custom property uses the
one the host already has.

### Order of resolution

1. **Tile size:** the `cellSize` prop, otherwise `--tile-size`, otherwise the file default (§6).
2. **Count per axis:** an intrinsic axis takes its number. A fill axis takes
   `min(floor(container / cellSize), max)`, or `ceil` under `edges: "cut"`. A squeezed intrinsic
   axis is counted the same way.
3. **Window:** show the tiles of the max-size picture that fit, counted from the anchor; hide the
   rest, whole.
4. **Avoid:** clear tiles under the `avoid` targets (`occlusionMask`, `render/occlusion.ts:150`).

A fill axis with less room than one tile shows zero tiles on that axis. That is not an error: the
host made the room that small.

## 5. The box contract

Per axis:

- **Fill: "you give me a size".** The decoration has no intrinsic size on that axis and fills its
  element. The host sizes the element with any positioning, including absolute with insets
  (`position: absolute; top: 0; right: 0; bottom: 0; width: 20%`).
- **Intrinsic: "I have my own size"**, `n × cellSize`, with any positioning, including a
  shrink-to-fit absolute box.

Because the contract is per axis, the common placement just works: in an ordinary block-level
`div`, a fill width takes the div's width and an intrinsic height of `rows × cellSize` gives the
div its height. The earlier design filled both axes by default and failed in exactly this
placement.

- **An axis that measures zero while it wants at least one tile is a development error**, fill or
  intrinsic (§11.1: an intrinsic axis in a shrink-to-fit size container reaches it too), naming the fix: "give the container
  a size on this axis (insets, width, height), or give `columns`/`rows` a number"; and, when the
  container is a size container (`container-type`), that it gets no size from its content. This is
  B-042(a) made loud: an absolute box with an auto size asks its child how big it is, and a fill
  axis has no answer.
- **In a production build** the same case draws nothing on that axis and the box keeps the size
  the host gave it. It does not throw. This is the package's usual arrangement: development-loud,
  production-trusting (`decoration.ts`, `reshapeDecoration`).
- **An intrinsic axis wider than its parent** keeps `max-width: 100%`, so the page never scrolls
  sideways. But instead of scaling the tiles down, the box shows fewer tiles, each one
  whole; the ones furthest from the anchor are hidden, exactly like a fill axis. This replaces the silent shrink of B-042(b):
  the tiles keep their declared size, and the host who wants smaller tiles on a phone sets
  `--tile-size`.

## 6. Where the settings live

A file is one style, used by many decorations that the host places differently. The designer
knows the size the style was drawn for, so the file holds a few **defaults** in an optional
`decoration` block:

- `cellSize`
- `maxColumns`, `maxRows`
- `anchor`
- `edges` (2026-12-14). Whether a cut tile is acceptable is a judgement about how the style looks,
  which the designer makes, so it is a file default that a host can override with a prop. Schema 7
  was not yet released, so it went into schema 7 with no new version.

`columns`/`rows` (fill or a number) are not in the file: whether an axis fills depends on where
the host puts the decoration, which the designer cannot know.

Order: `<TileDecoration>` props > `--tile-size` (for the tile size only) > file defaults >
built-in defaults. The block is optional, so this needs a schema version bump but `migrate()` only
bumps the version.

**Copy code** in the editor writes `style`, `seed`, `columns`/`rows`, and only the fields that
differ from the file. A prop overrides the file, so a call site that repeated every default would
stop following later edits to the file.

## 7. Cost of the window

- It costs one `generate()` per (style, seed, max size), and resizing never regenerates. That is
  cheaper than today, where `GridCache` (`render/breakpoints.ts:42`) generates once per new shape.
- `generate()` is `O(rows × columns × operations)`. The only measurement is a loose test (40×40,
  2 operations, under 500 ms).
- So `max*` is **required** on a fill axis. The build adds a benchmark (e.g. 64×64 with a heavy
  style) and a per-axis cap on `max*` set from it.
- Changing `cellSize` does not regenerate either: the picture is in cells, and only the window and
  the drawing change.

## 8. Editor

Files: `preview/PreviewTopBar.svelte`, `preview/DecorationPreview.svelte`,
`preview/decorations.ts`.

- **Gallery: uses the window.** It still shows the 7 shapes, but each one is a window of one
  max-size picture, as a host would see it. Without this the Gallery would renormalise `gradient`
  and `everyNth` per shape, and the same style would look different in the Gallery and in
  Placement.
- **Custom becomes Placement.** A **strip under the top bar**, shown only in the Placement view.
  - Columns: `Fill | Count` (`Toggle`), and a `NumericInput` for the count or the max.
  - Rows: the same.
  - A 4-corner anchor picker.
  - Sample text (`Checkbox`).
  - Copy code (§6).
  - The max fields and the anchor edit the file's `decoration` defaults through `session.apply`,
    so edits can be undone. Fill or Count is a placement choice, not a file default, so it stays
    view state (`view.svelte.ts`).
- **A container you can resize** on both axes, with handles taken from `PreviewFrame.svelte`.
  It has a dashed outline and a readout: "312 × 180 px → 7 × 2 tiles (max 12 × 2)".
- **Sample text:** a paragraph you can switch on. It is the `avoid` target, so the edge that
  `avoid` makes by clearing whole tiles around the text is visible.
- **The zero-size error** (§5) shows as a `Notice`.
- Cell px, Reroll and Grid are unchanged. Cell px stands in for `--tile-size`.

```
 Page|Decorations   Gallery|Placement   Cell 24|44|64|96   ↻ Reroll   Grid ●
 ─────────────────────────────────────────────────────────────────────────────
 Columns Fill|Count  max [12]   Anchor ┌─┬─┐   ☑ Sample text   ⧉ Copy code
 Rows    Fill|Count  [2]               └─┴─┘
 ─────────────────────────────────────────────────────────────────────────────
     ┌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┐
     ╎ ■ ■ ■ ■ ■ ■ ■               ╎◂▸   container 312 × 88 px
     ╎ ■ ■ ■   ■ ■                 ╎     → 7 × 2 tiles (max 12 × 2)
     └╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┘◢
```

## 9. What this replaces, rejected and deferred

### Replaced

- **B-041(a), per-placement rules that change `rows`/`columns`/`cellSize`:** dropped. A fill axis
  plus `--tile-size` covers it, using the page's own layout and queries.
- **B-041(b), fill mode:** this is the fill axis, made per axis and given an anchor and a window.
- **B-042(b), a warning when the shrink draws tiles smaller than declared:** replaced. Nothing
  shrinks any more: an intrinsic axis that does not fit shows fewer whole tiles (§5).
- **B-042(a):** reproduced first (§1), then checked that the new contract cannot reach it.

### Rejected

- **A global auto/manual mode.** Auto filled both axes, so it failed in a plain block `div`, the
  most common placement, and its default `shrink` differed from manual's. Per axis, one setting
  (`columns: "fill"`) does the same work and fails nowhere common.
- **A package `breakpoints` array.** A second responsive system beside the host's CSS and beside
  `options.responsive`. `--tile-size` reaches the host's own `@media` and `@container` (§4).
- **`minColumns` / `minRows`.** They only mattered as the threshold for shrink or overflow. With
  neither, below the max the decoration shows fewer tiles, down to zero.
- **A `shrink` flag.** It broke "one tile size" and existed mostly to keep today's behaviour. The
  tile size now changes only by `cellSize`, which the host controls by CSS. Today's
  `max-width: 100%` stays, but it hides whole tiles instead of scaling them (§5).
- **Overflow past the box, with the screen edge as an avoid target.** The aim, tiles spilling
  into the content and cleared around the text, is real, but CSS already expresses it: the host makes
  the **container** overlap the text (positioned, behind it, `pointer-events: none` if needed),
  and the window plus `avoid` clears whole tiles around the words. Drawing outside the box would need
  a screen-edge rule, a layout rule and a warning, and its default combination covered content on
  a phone.
- **Hide on overflow.** Never needed: nothing overflows.
- **Letting a tile be cut by the page edge, so the decoration runs off the page.** Revised
  2026-12-14: what stays rejected is the screen or page cutting a tile, which would need drawing
  outside the box. A tile cut by the **box's own edge** is now `edges: "cut"`. It draws nothing
  outside the box (`overflow: hidden` cuts it), so neither invariant it seemed to threaten is
  touched. The first rejection had folded the two cases together, and the Placement view showed
  what that cost: a fill box always had a gap of up to one tile.
- **Breakpoints keyed on the box's own width.** They loop (§4).
- **Placement only as host props.** The file holds the style's defaults (§6).

### Deferred

Each is independent of the sizing fix and can be built on top of it later without changing it.

- **Edge anchors** (`"top"`, `"right"`, `"bottom"`, `"left"`): pinned on one axis and centred on
  the other. On the centred axis they must grow in steps of 2 cells (growing by 1 would shift the
  centre by half a tile and move every visible tile), and an odd max then needs explaining in the
  readout. No host has asked for one yet. Add when one does.
- **Floating** (the centre, growing in every direction). Same reason.
- **Falloff by distance from the anchor.** Probably the most valuable *visual* addition (dense at
  the corner, sparse outward), but it is an engine change, not sizing. Tracked as its own backlog
  item (B-046). The agreed design, kept here so it is not lost:
  - A mode of the `gradient` Source, not a renderer-side list of kinds and not a separate
    `distance` Source. It is an ordinary Operation, so any Target can fall off: `scale`,
    `opacity`, `rotation`, or density (a palette with a `null` entry).
  - `gradient` gains `from: "angle" | "anchor"`, default `"angle"` (today's output unchanged, no
    migration). `"anchor"` returns `min(d / reach, 1)`, where `d` is the distance in whole cells
    from the anchor and `reach` is an integer. Rounded bands from a corner (Euclidean is the
    working assumption), straight from an edge. `angle` is ignored in this mode.
  - Distance is in whole cells, never a fraction of the current size, so falloff respects the
    window. The same choice `valueNoise` makes.
  - `EvalCtx` gains `anchor`, set by the decoration's reshape like `rows` and `columns`; a page
    tileset's anchor is `"top-left"`. This widens O4 (`ctx.ts:1-28`) and passes the test `extent`
    passed: pure config, never a measurement. The anchor comes from the placement, so one style
    mirrors its falloff between a top-left and a top-right spot.
  - Editor: a `From: Angle | Anchor` switch on the Gradient card; in Anchor mode the angle slider
    becomes `Reach (cells)`, with its own pattern icon.
  - To check while building: how validation treats a param that only applies in one mode.
  - Until then, the window alone already makes an angle gradient stable across sizes.

## 10. Questions for the build plan, and how they closed

1. **B-042(a):** reproduced. A shrink-to-fit parent that is also a size container, with the
   box's `max-width: 100%`. See §11.1, which proposes widening §5's zero-room error to
   intrinsic axes. Closed: Pol widened the zero-room error to every axis (Block 0).
2. **Reading `--tile-size`:** settled. A probe element whose width is `var(--tile-size)`, watched
   by the existing `ResizeObserver` (§11.2). Built in Block 2.
3. **The Gallery window** (§8): a small change in `preview/decorations.ts`, but it changes what the
   Gallery shows for styles that use `gradient` or `everyNth`. Closed: built in Block 5; every
   Gallery spot is a window onto one picture at the file's max size, and Pol kept that on
   2026-12-14, knowing a fixed-count host's picture is generated at its own count and can differ.
4. **`options.responsive` on a decoration:** today a style's own rules are dropped and the host's
   are applied. With fill axes and `--tile-size`, is there anything left that a decoration needs
   them for? If not, ignore them on decorations and say so in the guide. Closed: nothing is left.
   `options.responsive` (and `sizing: "fixed"`) on a decoration is a development error and is
   ignored in production (Block 2); the guide and the `tile-decoration` page say so.

## 11. Build step 0 — findings (2026-11-24)

Investigation only; no package code changed. Measured in Chromium, WebKit and Firefox (Playwright
1.56.1) on an Apple M2 Pro, Node 22.

### 11.1 B-042(a): reproduced, and the cause is one CSS rule pair

Fixture: `apps/demo/repro.html` (`src/BoxRepro.svelte`), removed in Block 4; its zero-room
cases live on in the "Zero room" toggle of `apps/demo/src/Placements.svelte`. It held one 3 × 2 decoration at 40 px
(so 120 × 80) in each of 21 parent arrangements, each mounted 6 ways: Svelte or vanilla
`TileDecorationRenderer`, with or without `options.responsive` (the inner `container-type`
wrapper), and for vanilla, built attached, built detached and appended a frame later, or built
under `display: none`. That is 126 cases.

**Result, the same in all three engines.** 114 cases draw at 120 × 80. The 12 that collapse are
exactly the two parent arrangements where the **absolutely positioned parent is also a size
container**: `position: absolute; top: 0; right: 0; container-type: inline-size` (or `size`).
There the parent, the decoration box and the render box are all 0 wide, in every mount variant.
Mount path, timing and the package's own responsive wrapper make no difference.

**Minimal pair, with no package code (also the same in all three engines):**

| Parent | Child | Parent | Child |
|---|---|---|---|
| `position:absolute; container-type:inline-size` | `width:120px; max-width:100%` | 0 × 0 | **0 × 0** |
| same | `width:120px` (no max-width) | 0 × 80 | 120 × 80, overflowing |
| `position:absolute` (no container) | `width:120px; max-width:100%` | 120 × 80 | 120 × 80 |
| `display:block; container-type:inline-size` | same | 360 × 80 | 120 × 80 |
| `position:absolute; container-type:inline-size; width:120px` | same | 120 × 80 | 120 × 80 |
| `inline-block` / `float` / flex item, each with `container-type:inline-size` | same | 0 wide | **0 wide** |

**Cause.** A size container is laid out as if it had no content on that axis (size containment),
so its intrinsic width is 0. A shrink-to-fit parent (absolute without both insets or a width, a
float, inline-block, a flex item, an `auto` grid track) therefore resolves to 0 wide. The
decoration box's `max-width: 100%` (`tileset.css:145`) then clamps it to 0. Without the
`max-width` it would draw at full size and overflow its 0-wide parent. Giving the parent a width,
which is what the host did, fixes it. That matches the report: "I had to set my element to
`columns × cellSize`".

The host's page is not available, so *why* their parent was a size container is not known. Likely
reasons: the host wanted an `@container` rule there, or a framework sets `container-type` on its
layout cells. Worth asking.

**Consequence for the design (agreed with Pol, 2026-11-24; §5 is updated to match):**

- §5 says an intrinsic axis works "with any positioning, including a shrink-to-fit absolute box".
  That does not hold when that box is a size container. CSS gives the child no way to give it a
  size. Under the new design, `max-width: 100%` would hide every tile, without a sound, so the
  bug would come back as "zero tiles" instead of "zero width".
- So the zero-room development error in §5 should cover **any axis whose room measures zero while
  it wants at least one tile**, intrinsic or fill, not only a fill axis. The message should name
  this cause: "the container measures 0 wide. If it is a size container (`container-type`) that
  sizes itself from its content (absolute without insets, float, inline-block, flex item), give it
  a width."
- The production behaviour is unchanged: draw nothing on that axis, never throw.
- The fixture stays (agreed) and is cut down in Block 4 to the container case and the §5 placements.
  Done as: `repro.html` deleted, and `Placements.svelte` holds the §5 placements plus a "Zero
  room" toggle with this container case and a fill axis in an absolute box with no insets.

### 11.2 Reading `--tile-size`: a probe element watched by the `ResizeObserver`

Prototype (scratch script, not committed) comparing three approaches across ten triggers:

| Trigger | 1. `getComputedStyle` re-read on box/window resize | 2. `@property` registered `<length>` | 3. Probe element |
|---|---|---|---|
| `@media` (viewport) | fires; value right | value px; fires only via approach 1's listener | fires; px |
| `@container` | **no event** | **no event** | fires; px |
| class on an ancestor | **no event** | **no event** | fires; px |
| inline `style` on the host | **no event** | **no event** | fires; px |
| `2.5rem` | raw `"2.5rem"` | `40px` | fires; 40 px |
| root `font-size` change (rem) | **no event**, still `"2.5rem"` | no event | fires; 50 px |
| `calc(10px + 1.5rem)` | raw string | `40px` | fires; 40 px |
| unset | `""` | `0px` | fires; 0 px |

The table is the same in Chromium, WebKit and Firefox.

**Chosen: 3, the probe element.** It is a child of the decoration box with `position: absolute;
height: 0; visibility: hidden; pointer-events: none; width: var(--tile-size, 0px)`, observed by
the `Scheduler`'s existing `ResizeObserver` (`render/measure.ts`). Any change to the resolved value
changes the probe's width, whatever caused it, so it needs no listener of its own, and the browser
resolves every unit to px. 0 means unset, so the next source in §4's order is used.

Rejected:
- **1** misses 6 of the 10 triggers and returns tokens that would need a CSS parser.
- **2** registers a property on the host's page globally and still notices no change.
- **Requiring the host to call `update()`** puts on the host a job that the browser already does.

To settle while building (Block 2): a percentage `--tile-size` would resolve against the probe's
containing block, which on an intrinsic axis is a loop. It should be refused in development, or
the probe placed so that a percentage is meaningless.

### 11.3 `generate()` cost and the cap on `max*`

`generate()` on a square grid, reshaped from the Mosaic template (3 operations, including 3-octave
`valueNoise`), and from a heavy style (Mosaic plus 5 operations covering `gradient`, `everyNth`,
`checkerboard`, `rowColumn`, a two-layer selection, and two more 3-octave `valueNoise`), 8
operations in all. Median of 9 runs after one warm-up, in ms:

| Size | Cells | Mosaic (3 ops) | Heavy (8 ops) |
|---|---|---|---|
| 16 × 16 | 256 | 0.50 | 0.86 |
| 32 × 32 | 1,024 | 0.77 | 2.78 |
| 48 × 48 | 2,304 | 2.13 | 6.32 |
| 64 × 64 | 4,096 | 2.94 | 11.3 |
| 96 × 96 | 9,216 | 6.39 | 26.2 |
| 128 × 128 | 16,384 | 12.5 | 46.5 |

The cost is linear in cells: about 0.7 µs per cell for Mosaic and 2.8 µs per cell for the heavy
style. The first run costs the same as later ones.

**Cap: 64 per axis** (agreed with Pol, 2026-11-24). 64 × 64 is the worst case, 11 ms here for the heavy style, perhaps
40–50 ms on a slow phone, and it runs once per spot, never on resize. 64 tiles is 1,536 px at a
24 px tile, wider than most screens, so a larger max shows nothing more. Real decorations are far
below the cap: a 64 × 3 margin band is 192 cells, under 1 ms.

Drawing is a separate cost. The window draws only the visible tiles, so drawing is bounded by the
box, not by `max*`. Block 1 should keep it that way: draw the window, never the whole max-size
picture.
