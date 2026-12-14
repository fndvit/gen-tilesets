# Changelog

What was built, in the order it happened, and what each thing cost. Moved out of `CLAUDE.md`
on 2026-08-21 so that file could become a standing brief rather than a running narrative.

**This is history, and it goes stale.** Where it describes a rule, the code is the authority;
the spec section it cites says why. Where it describes a decision, `DECISIONS.md` or `adr/`
says why. Both are in the frozen archive, `../gen-tileset-spec-archive/`.

**From 0.12.0 on, this file records the package only.** Each task writes a change entry in
`docs/changes/`; at release, `pnpm changelog draft` turns the unreleased `Package: yes` entries
into a new section, which is then edited into this file's voice. The `<!-- change: … -->`
comments mark which entries a section was built from: keep them. Editor-only changes are
recorded in `docs/changes/` and not here, except for one short `### Editor` paragraph per release
that names the headlines and points there. The sections up to 0.11.0 were written by hand before
that, cover the editor too, and are not edited.

---

## 0.13.0 — Decorations that fill their container

**Output changes for decorations, and it is breaking under 0.x.** Nothing is scaled to fit any
more: a decoration with less room than its tiles shows fewer tiles at the size asked for, where it
used to draw smaller ones. A style that uses `gradient` or `everyNth` draws differently on a
decoration, because its picture is now generated at the max size. A decoration with two counts
and room for its box draws as before. Page tilesets are untouched. The schema goes from 6 to 7,
and a v6 file migrates with nothing to rewrite.

### Added: `"fill"` axes, a window, an anchor, and `edges`
<!-- change: docs/changes/decoration-sizing/package.md -->

`<TileDecoration>` and `TileDecorationRenderer` take their size per axis. `rows` and `columns` are
each a number of tiles, as before, or `"fill"`: as many tiles as the host's layout gives room for,
up to `maxRows` / `maxColumns` (required on a fill axis, here or in the file; at most 64). The
style is generated **once**, at the max size, and shown as a **window** pinned to an `anchor`
corner (`"top-left"`, `"top-right"`, `"bottom-left"`, `"bottom-right"`). Resizing reveals or hides
tiles on the sides away from the anchor, and the tiles already on screen never change. The
principle is that CSS owns the area and the package owns whole tiles.
- **`edges`**: `"whole"` (default) shows whole tiles only and leaves the rest empty; `"cut"` draws
  one more tile and lets the box's edge cut it, so the box is filled to its edge.
- **The tile size** is the `cellSize` prop, or the host's `--tile-size` custom property, so the
  host's own `@media` and `@container` rules change it; else the file's `decoration.cellSize`,
  else `layout.cellSize`.
- **Decoration defaults in the file**: an optional top-level `decoration` block with `cellSize`,
  `maxColumns`, `maxRows`, `anchor`, `edges`. This is schema 7; `migrate()`'s 6 → 7 row only bumps
  the version, and `validate()` checks the block.
- **New exports**: `Anchor`, `ANCHORS`, `MAX_AXIS`, `Edges`, `EDGES` and `DecorationDefaults` from
  the root; `Axis`, `visibleCount` and `roomErrors` from `/render`.

What it costs: one `generate()` per decoration at its max size (64 × 64 at most), and one shared
`ResizeObserver` for every decoration's room (`render/room.ts`). The decoration box becomes
`position: relative; overflow: hidden`, with an absolute frame and probe inside it.

### Changed: development errors instead of silent fixes

- A fill axis whose container gives it zero room, on any axis. That includes B-042(a), a
  shrink-to-fit parent that is also a size container, where the box used to collapse.
- A `--tile-size` that is a percentage, not a length, or resolves to 0.
- `options.sizing: "fixed"` and `options.responsive` on a decoration: the window already draws
  whole tiles at the tile size, and the host's own CSS queries do what `responsive` did. Both are
  ignored in production.

Rejected, with reasons in the design record: a global auto/manual mode, a `breakpoints` array,
`min*`, a `shrink` flag, drawing past the box. Deferred: falloff from the anchor (B-046).

### Editor

The editor's changes are in `docs/changes/decorations-preview/` and
`docs/changes/decoration-sizing/`. The headlines:
- a Decorations mode in the preview, which draws the file through `<TileDecoration>` (B-037)
- Decorations Gallery spots are windows onto one picture at the file's max size
- Placement: one decoration in a container you resize, with Fill or Count per axis, Max, Anchor and
  Edges, a readout, draggable Sample text, and Copy code for the host's markup
- "How decorations work", an (i) explainer that says which settings are saved in the file

---

## 0.12.0 — selection layers and a row-major Every Nth

**The first version on npm.** 0.10.0 and 0.11.0 were never published, so this one carries their
changes too (see those sections).

**Output changes, and it is breaking under 0.x.** A config built in TypeScript, or passed to
`generate()` without `migrate()`, must now write `selection: [...]`, and an `everyNth` in it counts
row after row. A file that goes through `migrate()` or `loadTilesetFile` draws exactly as before:
the two new migration rows rewrite it. The schema goes from 4 to 6.

### Changed: an operation's selection is a list of layers
<!-- change: docs/changes/b-033/selection-layers.md -->

`Operation.selection` is an array of one or more Selections, called layers, and an Operation
affects every cell that any layer selects. `migrate()`'s 5 → 6 row wraps each older selection in a
one-item list, so a migrated file draws byte-identically. `random` layers are channelled by
position: layer 0 keeps `opId:selection`, as the lone Selection did, and layer i ≥ 1 uses
`opId:i:selection`. The extent is the bounding box of the layers, skipping a layer whose extent
has zero area, or the whole grid if any layer has none, and an Operation is coordinate-bound if any layer is. `validate()` refuses a selection
that is not an array, and an empty list. The coordinate-bound message, which `reshapeErrors` and
`validate()`'s `COORDINATE_BOUND_RESIZE` error both use, now names every coordinate-bound layer type,
so its text changed.

The cost: every consumer that builds an Operation by hand changes its `selection`, even for one
layer. A `union` Selection beside the plain one would have spared that. It was built first
(61d6c74) and undone (11a71c7) when Pol chose one shape for every selection.

### Added: `isCoordinateBound(layers)`
<!-- change: docs/changes/b-033/selection-layers.md -->

Exported from the package root. It says whether a list of layers is tied to cell coordinates, the
question `coordinateBoundOperations` asks of each Operation. The editor's orphan notice uses it.

### Changed: Every Nth counts row after row; the old rule is `rowColumn`
<!-- change: docs/changes/b-009/every-nth.md -->

`everyNth` now counts cells left to right, row after row: it selects
`(y · columns + x − offset) % n === 0`, with `n` and `offset` and no `axis`. The old
every-Nth-column-or-row Selection is `rowColumn`, with the same params and rule as before.
`migrate()`'s 4 → 5 row renames an old file's `everyNth` to `rowColumn`. It is the first migration
row that rewrites content, not only the version number.

The cost: Every Nth's picture now depends on the column count. With N = 3, 10 columns make
diagonals and 9 make vertical stripes, so a responsive tileset whose column count changes changes
its pattern. Counting against the design width instead was rejected: the count is over the grid as
drawn (Pol).

### Editor

The editor is not part of the package, and its changes since 0.9.0 are recorded in `docs/changes/`
(batch-01 to batch-03, `starters-onboarding`, `tour-operations`, `b-024`, `b-004`). The headlines:
- the sidebar's new order and sticky section headers
- (i) explainers
- dragging to draw a Rect
- hiding operations
- templates, the Tile gallery, and Mosaic opening on a first visit
- the tour, which rebuilds Mosaic one operation at a time
- Reseed on load as a checkbox
- the window after an export
- the Selection step's layers
- the sidebar tile motif, removed

---

## 0.11.0 — `renderImage`: a tileset as a PNG

### Added: `renderImage` and `imageSize`
<!-- change: docs/changes/pre-batch/editor-redesign.md -->

From `@vit-foundation/gen-tilesets/render`, with their `ImageOptions` and `ImageSize` types.
`renderImage(file, { width, density, background?, seed?, loadSalt?, provider?, sizing?, align?,
responsive? })` resolves with a PNG `Blob`. The image is the box at `width` CSS px, as tall as
the grid, with the bleed clipped. It is `round(width × density)` px wide: the density stands in
for the screen's DPR, so the same options give the same PNG on any machine. `imageSize` returns
the same size without loading a picture. The editor's image export is built on them.

It drives the model directly, with nothing put on the page, and draws with the live canvas's own
tile loop (`drawItems`, moved out of `TilesetRenderer`'s paint into `render/paint.ts` with no
change in behaviour). If any picture fails to resolve or load, it rejects with one error naming
every failed `tileId/assetId`, and no PNG is made. It loads pictures with
`crossOrigin = "anonymous"`, so a server without CORS headers fails that picture by name instead
of tainting the canvas. The live renderer still requests no CORS: `ImageBank` has a new
`crossOrigin` option, and it is off by default.

Additive: generated and drawn output is unchanged for every existing call.

---

## 0.10.0 — public on npm, as `@vit-foundation/gen-tilesets`

*Correction, 2026-11-13: neither 0.10.0 nor 0.11.0 was ever published. 0.12.0 is the first version
on npm.*

The package is renamed from `@fndvit/gen-tilesets` to **`@vit-foundation/gen-tilesets`** and
published **publicly on npmjs.com**. Installing it needs no token and no `.npmrc`, and CDNs
(jsDelivr, unpkg) and Observable's `npm:` can reach it. The `fndvit` scope is obsolete. Versions
up to 0.9.0 stay on GitHub Packages under the old name, and nothing further goes there.

The rename is the only change: same code, same output. Consumers change `@fndvit/` to
`@vit-foundation/` in their imports and drop the GitHub Packages lines from `.npmrc`. The private
apps were renamed too (`@vit-foundation/tileset-editor`, `-demo`, `-docs`). The GitHub repository
stays at `fndvit/gen-tilesets`.

`publish.yml` now packs with pnpm and publishes with npm through trusted publishing (GitHub OIDC),
with `id-token: write` in place of `packages: write`. 0.10.0 itself was published by hand, because
npm only lets trusted publishing be configured on a package that exists.

---

## 0.9.0 — the framework-agnostic core

The renderer is now a plain TypeScript class, `TilesetRenderer`, and `<Tileset>` and
`<TileDecoration>` are thin Svelte wrappers over it. So the package draws in Observable Framework,
plain HTML or any other framework, with the same implementation. What a Svelte client draws is
unchanged; the markup a host can select on changed in the ways listed below.

### Added: `TilesetRenderer` and `TileDecorationRenderer` are exported

From `@fndvit/gen-tilesets/render`, with their `Init` and `Inputs` types, `injectStyles` and
`TILESET_CSS`. `new TilesetRenderer(host, { file, options })` draws into `host`; `update()` takes
any change and `destroy()` removes everything it added. The README has an Observable Framework
example and a ten-line wrapper pattern for other frameworks, both copied from projects that ran.
`TilesetModel`, the placeholder helpers and the box-style functions stay unexported: they are the
wrappers' plumbing, and exporting them would freeze code that is still being reshaped.

### Changed: the `data-tileset-*` attributes are the public DOM hooks

`data-tileset-box`, `data-measured`, `data-tileset-canvas`, `data-tileset-cell`, `data-x`,
`data-y`, `data-masked`, `data-tileset-extent`, `data-tileset-wrapper`, `data-tileset-decoration`,
`data-tileset-host` and `data-tileset-placeholder`. Renaming one is now a changelog line. The
classes stay through `0.x` for compatibility, but select on the attribute.

### Changed: the responsive wrapper's class is `tileset-container`

It was `container`. Bootstrap and Tailwind both style `.container` (centred, capped, padded), and
nothing kept those rules off the package's element. Nothing drawn changes (screenshots 32/32 at
0 px); host CSS that selected `.container[data-tileset-wrapper]` should select
`.tileset-container[data-tileset-wrapper]`. Not `[data-tileset-wrapper]` alone: the decoration box
and the wrapper components' host elements carry it too.

### Changed: development errors name the tileset, not `<Tileset>`

The model's messages read "The tileset's options are not valid", "The tileset's `file` is not a
valid TilesetFile" and "The tileset's `options.responsive` cannot be applied", since a host may
have no Svelte. The decoration's reads "The decoration's `style` cannot be placed at…". `<Tileset>`'s
own prop check still names `<Tileset>`.

### Fixed: a renderer built detached ignored a linked `tileset.css`

Found by the Observable proof, where the idiom is to build into ``html`<div>` `` and then display
it. `injectStyles` sees a linked copy through the box's computed style, which a detached box does
not have, so it injected the rules anyway. Under a strict CSP that sent them to the adopted-sheet
fallback, which cascades after the host's CSS, so host overrides at equal specificity lost even
though linking the file is the CSP advice. For a detached box `injectStyles` now asks a hidden
stand-in with the box's class and attribute, appended for one read and removed. Waiting to inject
until the box was attached was tried first and rejected: the first measurement was then of an
unstyled box (154 px tall instead of 79 on canvas, 40,675 px on DOM, in Chrome).

### Fixed: the `.svelte.d.ts` files carried `import "./tileset.css"`

`svelte-package` copies a component's side-effect imports into its type file. TypeScript 6 checks
side-effect imports by default, so a consumer with `skipLibCheck: false` failed its typecheck in our
file (measured: `svelte-check` in a throwaway Vite app, TypeScript 6.0.3). `pnpm build` now removes
the line from the type files; the `.js` keeps it.

### Removed: the parity page

`apps/demo/parity.html` drew every case with a frozen copy of the pre-0.9.0 component beside the
renderer. With the component now the wrapper, the copy went with it. `scripts/ssr.mjs` checks the
server render against a table of reserved heights measured from that copy's last run.

### Changed: the renderer's styles are one global stylesheet, `tileset.css`

The `<style>` blocks of `<Tileset>` and `<TileDecoration>` are now `src/render/tileset.css`,
shipped as `@fndvit/gen-tilesets/tileset.css`. Each selector is the element's old class plus a
`data-tileset-*` attribute (`.cell[data-tileset-cell]`, `.tileset[data-tileset-box]`, …). The
attribute keeps the rule off a host's own `.cell` or `.container`, and the class keeps the
specificity Svelte's scoped selectors had. An attribute-only version was tried first: a theme's
`.card div { padding: 1rem }` beat it and gave the box padding.

The Svelte components import the file, so the bundler styles server-rendered HTML.
`injectStyles` adds the rules at mount only when they do not already reach the box. It detects
them by a sentinel, `--gen-tilesets: v<hash of the rules>`, so a Svelte host still loads them
once, and another package version's copy does not count. It adds a `<style data-gen-tilesets>`
first in the document, iframe or shadow root, so a host override at equal specificity wins. If a
strict CSP blocks that `<style>`, it adopts a constructed sheet instead, once per document.

`sideEffects` is now `["**/*.css"]`. Vite keeps a CSS import from a side-effect-free package
anyway (measured), but webpack drops it.

### Changed: `<Tileset>` and `<TileDecoration>` are wrappers over `TilesetRenderer`

`<Tileset>` now mounts a `TilesetRenderer` in an effect, passes every prop change to `update()`,
and exposes `renderer.box` through `bind:box`. `<TileDecoration>` wraps `TileDecorationRenderer`
(`render/decoration.ts`), which keeps the reshaped file until the style or the shape changes.
What a client draws is unchanged: the demo's screenshots match `main` at 0 px (32 of 32), and a
parity page compares every case with the old component node for node. Script time per resize on
the demo fell by 32% (canvas) and 50% (DOM). What a host can see:

- **The component's root element is new**: a `div[data-tileset-host]` with `display: contents`,
  holding the render box. Layout is unchanged, since the div has no box of its own. But host CSS
  that selected the box by position (`.hero > .tileset`, `:first-child`) no longer matches it. Use
  `[data-tileset-box]`.
- **A server render reserves the space, but the DOM substrate's server HTML no longer holds
  cells.** On the server both components write a placeholder: the renderer's box as it is before
  its first measurement. The page keeps the reserved height it had (checked against the old
  component's server HTML, `apps/demo/scripts/ssr.mjs`). Cells, and their `<img>` requests, now
  arrive at hydration. Cells in server HTML wait on a server-side `renderHtml()`.
- **Development warnings say `TilesetRenderer:`** where they said `<Tileset>:`. The prop errors
  still name `<Tileset>`.
- `svelte` is an optional peer dependency.
- Importing the package no longer calls `Math.random()`. The renderer draws its instance-id prefix
  on the first instance built without an `id`, and the wrappers always pass one. Drawn at module
  load, it shifted any host that seeds `Math.random`, which is how the screenshot harness found it.
- A renderer `id` containing `"` or `\` throws in every build, not only in development. The id is
  written into a stylesheet's selectors.


### Fixed: a host's `canvas { max-width: 100% }` reset shrank the canvas substrate

The presented canvas is wider than its box by the bleed, and its inline `width` is what places
it. A common reset (`img, canvas { max-width: 100%; height: auto }`) clamped it to the box and
scaled the whole picture down. The canvas now sets `max-width: none`. Measured: a canvas 100 px
wider than its box drew at 777 px of 877 before, and at 877 px now.

## 0.8.1 — the possible bugs from the docs review

**The case.** Writing the contributor docs (`apps/docs`) turned up fifteen findings that looked like
bugs (`review-findings.md`). Each was re-checked against the source; this release fixes the ones
that held, and says which did not.

### Changed: an SVG with no natural size is refused, on both substrates

An SVG with a `viewBox` and no `width`/`height` drew **shrunk** on the canvas substrate in Chrome (a
15 px tile in a 48 px cell) and, cover-cropped, **not at all**: Chrome reports it as 150 × 150 but
lays it out at the destination size when given a source rect. The DOM substrate drew it correctly,
so the two disagreed silently. Now both refuse it once it loads: the cell is a hole and
`onAssetError` says to add `width` and `height`. The editor refuses the same pictures at attach
(**E13**) by running the same check, `requireNaturalSize`, now exported from `render`; its own
`naturalWidth > 0` test had let Chrome's 150 × 150 through. **This changes output** for a host that
used such SVGs on the DOM substrate.

Detected with `createImageBitmap`, and only for a picture no larger than the CSS default object size
(300 × 150) whose probe fails with an `InvalidStateError` naming the missing dimensions. Anything
else passes: a larger picture is never probed (no second decode of a photo, and Chromium's
"could not be allocated" error cannot be misread), and an engine that refuses SVG sources for another
reason draws them as before. `images.ts` records the Chromium 153 measurements and the rejected
fixes.

### Fixed: renderer

- **An async provider's rejection is reported** through `onAssetError`, as the option promised.
  Canvas swallowed it and DOM rendered it as nothing.
- **A synchronous provider throw no longer crashes a host that writes state** in `onAssetError`.
  It was reported from inside a `$derived`, where Svelte throws `state_unsafe_mutation`; it now
  arrives on a microtask, like every other failure. Its stored rejection is marked handled, so a
  fully culled asset no longer logs an unhandled rejection.
- **A DOM `<img>` failure is keyed by `src`**, as canvas's `ImageBank` already was. A key that
  failed once is retried when the host's `provider` or `file` gives it a new `src`. A lazy
  provider's cell whose drawable rejected or whose `<img>` failed is unmounted whole, so it takes no
  hits; it used to stay mounted, empty.
- **A provider failure is reported once**, not again on every reseed or column change. Resolutions
  are remembered across re-derivations (`DrawableCache`) until the provider or the asset's `meta`
  changes.
- **The no-natural-size check binds its cell and `src` when the picture loads**, so a reseed during
  the probe cannot record the failure against the asset that replaced it.
- **The first measurement is the laid-out width**, not the on-screen rect, so a tileset under a
  scaled ancestor no longer starts at the wrong `Wpx`. An unscaled box still takes the exact,
  fractional rect, so its first frame's keep-out rects are not skewed by `offsetWidth`'s rounding.
- **`reshapeErrors`** names the effective bleed instead of printing "bleed undefined" when the
  bleed was inherited, rounded for reading, and quotes an explicit bleed as given.

### Fixed: editor

- **Deleting the last weighted asset is refused**, as zeroing its weight already was; it used to
  leave a file `validate()` rejects.
- **Undoing a Tile or asset delete brings its picture back.** Deletes no longer free the bytes
  (the store is reclaimed whole on import or New document), and new ids skip ids the store still
  holds, so a reused id cannot overwrite them.
- **New document asks first, and cannot be undone.** It discards everything and reclaims every
  picture the session held, so ids start again at `t1`. A deliberate exception to **E6**: undoing it
  would have restored a document whose pictures were gone, and keeping them for undo meant the store
  was never reclaimed.
- **Export stamps the current `engineVersion`** (**E2**); an imported file kept the old one.
- **A repeated asset failure is listed once**; a repeat was a duplicate `{#each}` key. The renderer
  no longer repeats it on a reseed either (above); the editor keeps its check as a guard.
- **A parameter's range readout** brackets each end by whether it is admitted, and a slider's
  exclusive end is inset by one step, so every position it can rest on is admitted. `slide` still
  checks `admits` before committing.

### Accepted and left open

- The highest Operation id comes back after it is deleted. Accepted: it only ever matches an
  Operation that no longer exists. `ids.ts` says why scanning undo history was rejected.
- Two overlapping tile drops can allocate the same id (confirmed by reading, not reproduced), and
  `download.ts` revokes its URL straight after the click (not reproduced). Both are still open.

---

## 0.8.0 — `translateX` / `translateY`, and the drawn tile as the unit of hiding and hitting

**The case.** A tile could be scaled, flipped, turned and faded, but always sat centred on its own
cell. Jitter, staggered rows and hand-placed looks needed it to move. And once a tile can move, two
things that had quietly meant "the home square" have to mean "the tile where it is drawn": what the
pointer hits, and what the keep-out mask hides.

### New: the `translateX` and `translateY` attributes — schema v4

- **Cell units** (`1` is one cell side), grid axes, `y` down. Default `0`, open domain, every
  numeric Blend accepted (`multiply` acts only on a translation an earlier `set`/`add` wrote).
  Named so as not to collide with `Layout.yOffset`, whose positive shifts the grid *up*.
- **`transform(pos) + t`:** the tile scales and turns about its own centre, then moves. Applied to
  the cell's **placement**, rounded to a whole device pixel (`translationDev`), not to its matrix or
  CSS `transform` — so a translate-only cell keeps its snapped box and equally-translated
  neighbours keep their shared edge. Canvas `dx`/`dy`, DOM margins after measurement, and the
  affine placement before it all go through it.
- **Never changes the tileset's size.** No box dimension takes the grid; a tile moved past the
  edge is cut or not visible. `maxSpill` counts translation, so culling still builds a tile moved
  into view from a hidden column — one number for the grid, so one far-moved tile widens culling
  for all (work, never layout).
- `migrate()` lifts a v3 file to 4 with nothing to rewrite. **`TileState` gains two fields**, so a
  grid is a structurally different object even where no value moved; every existing value is
  unchanged (hash channels are keyed by Operation and position, not by the attribute set).
  `Translation`, `translationDev` and `drawnHalfExtents` are exported from `/render`.

### Changed: the keep-out mask tests the drawn tile, not the lattice cell

A cell is hidden when its **drawn tile at rest** — its bounding box after the generated scale,
rotation and translation — meets a keep-out rect. A tile moved over a heading disappears; one whose
home is under it but which is drawn clear of it stays. **This changes existing output** for a page
combining `avoid` with scaled or turned tiles: neighbours spilling over the text are now hidden too,
where before `padding` was the workaround. Untransformed grids get the old mask byte for byte.
Rotated tiles are tested by their bounding box (hidden slightly early). Animations never reach it,
which is what keeps it per-layout rather than per-frame. `occlusion.ts`'s header records the rule
it replaced.

### New: `data-x` / `data-y` on DOM cells

The DOM substrate was already hit-testable by the drawn tile — the browser follows margins and
transforms, and resolves overlaps in paint order — but a host could not tell which cell it hit. The
rule for the hover work is recorded at the template: the hit area is the rest pose, so animate the
`<img>`, never `.cell`. Canvas stays decorative.

### New: `options.overflow` — the DOM box can stop clipping

- `"hidden"` (default, unchanged output) or `"visible"`. Under `"visible"` the DOM substrate's box
  drops **R9**'s `overflow: hidden`, so a tile translated or scaled past the edge is drawn whole
  instead of cut. The clip goes to the host: `overflow: hidden` on an ancestor puts one back.
- It lifts the whole clip, not just the moved tiles: the side bleed, the `maxSpill` columns culling
  builds outside the box, and row 0's `yOffset` crop all show. That was chosen over clipping only
  cells whose home lies outside the box, which would need a second, per-cell boundary.
- **DOM only.** `"visible"` with `substrate: "canvas"` (or the default) is an `optionErrors` error.
  An enlarged canvas raster was rejected because it moves `uniform.ts`'s presentation geometry.
- `Overflow` is exported from `/render`.

### Editor

`translateX`/`translateY` tracks of `[−1, 1]` cells, soft. New documents are schema v4.

### Docs: a contributor reference site — `apps/docs`

- Astro Starlight, private, port 5175. One page per non-test `.ts`/`.svelte` file in
  `packages/tileset/src` and `apps/editor/src` (70 module pages), six Concepts pages, and the
  TypeDoc API reference generated at build time from the two entry points and not committed.
- **Written from source only:** `.ts`, `.svelte` and tests, never the repository's Markdown or the
  spec archive. Each page names the files it was written from and opens with a plain-language
  Overview. Live stories render the real components: `<Tileset>`, `<TileDecoration>`, `reshape`,
  the responsive cascade, `hash`, the pointer-to-cell path, and four editor controls.
- `scripts/coverage.ts` runs before every docs build and fails if a source file has no page. CI
  builds the site. The docs `typecheck` adds `svelte-check`, because `astro check` skips islands.
- **113 review findings** on `/review-findings/`, 15 of them possible bugs. Nothing in the source
  was changed by this work.

---

## 0.7.0 — one design, many shapes: `reshape`, and responsive rules

**The case.** A tileset that should look different at a breakpoint — more rows on a phone, fewer
columns on a tablet — needed a second complete file and reactive switching in the host, duplicating
the tiles and Operations for what is a change of shape. Separately, "the same design at another
size" existed only as decorations: always zero-bleed, always `yOffset: 0`, only through
`<TileDecoration>`.

**One mechanism serves both.** A tileset is a *design* (`tiles`, `operations`, seed, salts) and a
*shape* (`rows`, `columns`, `cellSize`, `bleed`, `yOffset`). `reshape(file, override)` changes the
shape and shares the design by reference. A responsive rule is a reshape with a width condition.
A decoration is `reshape` with `bleed: 0, yOffset: 0`, plus a box.

### New: `reshape`, `shapeOf`, `reshapeErrors` (`shape.ts`)

- An override speaks `bleed` (columns overhanging the box), never `referenceWidth`, which is derived.
  An absent `bleed` keeps the base's bleed in cells; unchanged `columns` and `cellSize` keep
  `referenceWidth` verbatim, to the bit.
- Same `config` object when `rows`/`columns` are unchanged — how `<Tileset>` tells density from size.
- `reshape` drops the file's own `responsive` rules; they were written for the shape it replaces.
- `reshapeErrors` reports bad values, unknown keys (naming `bleed` for a `referenceWidth`), a bleed
  that leaves no box, and — when the override names `rows` or `columns` — each coordinate-bound
  Operation. `cellSize`, `bleed` and `yOffset` are always allowed, `rect` or not.

### New: responsive rules — schema v3

- `TilesetFile.responsive?: ResponsiveRule[]` — `{ minWidth?, maxWidth?, ...shape fields }`. The
  width is the **render box's**; bounds are inclusive; every matching rule applies in order, a later
  one winning field by field (CSS's cascade). `responsive.ts` holds the pure resolution.
- `options.responsive` — host rules, which **replace** the file's (`[]` disables them) and may also
  set `sizing` and `align`.
- `validate()` walks the rules: fields, conditions, a rule that says nothing, and
  **`COORDINATE_BOUND_RESIZE`** (new code) for a rule naming `rows`/`columns` over a `rect` or
  `cellList`. It also resolves every band (`bandWidths`) and rejects one whose bleed leaves no box.
- **Cost of a crossing:** nothing inside a band; geometry only for a density change; one
  `generate()` per new `(rows, columns)`, cached per instance (`GridCache`).
- **Before measurement** the box reserves each band's height by container query (`reservationCss`),
  on a wrapper rendered only when rules exist; tiles wait for the measurement, as under `avoid`.
  **A responsive tileset's parent needs a definite width.**
- Development warnings: a breakpoint flipping on its own (the scrollbar loop — use
  `scrollbar-gutter: stable`), and a fluid rule that changes only `cellSize` (a no-op).

### Fixed: `avoid` selectors inside `<TileDecoration>` matched nothing

`RESPONSIVE-HOSTING.md` §8.2. The selector scope is now the nearest ancestor the package did not
add (`scopeOf`, skipping `data-tileset-wrapper`).

### Editor

A Breakpoints section edits the file's rules; the preview handle shows the rules in force and a
button per bound; overlays follow the shape at the preview width. Every rule transition is refused
if the file would not validate (**E5**), and `rect`/`cellList` are disabled while a rule resizes the
grid, with the reason.

### Breaking

- **`schemaVersion` is 3.** `migrate()` lifts v2 with nothing to rewrite; 0.6.0 refuses a v3 file.
- **Removed `decorationFile`, `Decoration`, `decorationStyleErrors`.** No aliases.
  `decorationFile(s, {rows, columns, cellSize})` is `reshape(s, {rows, columns, cellSize, bleed: 0,
  yOffset: 0})`; `decorationStyleErrors(s)` is `reshapeErrors(s, {rows, columns})`.
- **Peer dependency `svelte ^5.20`**, for `$props.id()`.
- DOM cells are keyed by `(x, y)` rather than by flat index. No pixel changes; a breakpoint that
  changes `columns` no longer remounts every cell.

**Output** for an unchanged file with no rules and no new options is unchanged.

---

## 0.6.0 — hosting over content: one options object, fixed cells, and a keep-out mask

**The case.** A tileset behind a hero's text had its gaps painted in the editor against a
screenshot. The text rewraps and the gaps do not, because the tileset scales as one proportional
picture while text wraps in steps (`RESPONSIVE-HOSTING.md` §1). Separately, a tileset could only
ever scale with its box; there was no way to keep cells a constant size and crop instead.

**No engine change and no schema change.** `generate()`, `hash.ts`, the registries and
`validate.ts` are untouched, and so is generated output for any `(config, seed, loadSalt)`. The
changes are all in the renderer and its props.

### Breaking: every setting is one `options` object

`<Tileset>` has three props now: `file`, `options?: TilesetOptions`, and the bindable `box`.

```svelte
<!-- 0.5.0 -->
<Tileset {file} {seed} {loadSalt} {provider} {onAssetError} substrate="dom" />
<!-- 0.6.0 -->
<Tileset {file} options={{ seed, loadSalt, provider, onAssetError, substrate: "dom" }} />
```

`<TileDecoration>` takes the same `options` beside `style`, `rows`, `columns` and `cellSize`. Named
`options` rather than `config`, because `file.config` already owns that word. Defaults live in
`resolveOptions` and nowhere else. A development build throws on an unknown field or value, and on
any of the five old top-level props, naming where each went — Svelte drops an unknown prop
silently, and a seed or provider vanishing into a plausible picture is the failure this package
refuses to have.

### Breaking: `substrate: "svg"` is removed

It showed a backdrop hairline at every shared edge (+52% leak), was never going to be the default,
and every feature below would have had to be built a third time for it. `"canvas" | "dom"` remain.

### `options.avoid` — the keep-out mask

`avoid: { targets, padding? }` hides every tile whose cell overlaps the named elements (a selector
resolved inside the tileset's parent, or elements), and follows them through resizes, rewraps,
font loads, elements added or removed and class toggles. It is **render space**, not a config
rewrite — `RESPONSIVE-HOSTING.md` §7 records why it replaced Route B. Works on both substrates;
the tileset draws nothing over the page until the first mask exists.

The measurement moved to one page-wide scheduler (`measure.ts`): one `ResizeObserver`, flushed
inside its own callback so geometry and mask land in the frame that caused them; one
`MutationObserver`; one `IntersectionObserver` so off-screen tilesets skip their reads; every read
before any write. The client-to-render conversion moved from the editor's `paint.ts` into the
package (`space.ts`) now that it has two callers.

### `options.sizing` and `options.align`

`sizing: "fixed"` keeps cells at `layout.cellSize` CSS px and crops the grid; `align.x` chooses the
side. `align.y` chooses which rows a host-imposed height crops, which was top-only. `"fluid"`
with default alignment reproduces 0.5.0's geometry and server HTML **bit for bit**, asserted in
`sizing.test.ts` against the 0.5.0 expressions. Columns outside the box are culled — not mounted
under `"dom"`, not rasterised under `"canvas"` — widened by `maxSpill` so a spilling neighbour is
never cut.

### Verified

- `pnpm test` and `pnpm typecheck` green. New: `sizing.test.ts`, `occlusion.test.ts` (against a
  brute-force reference), `options.test.ts`, `measure.test.ts` (fake observers).
- `apps/demo`'s new Hosting fixture, driven headless at DPR 1 and 2 on both substrates and both
  sizings, six widths from 1440 to 300 px and every `align.x`. Checked: no visible tile paint
  inside any target (cell rects for DOM, canvas pixels for canvas); crop edges where `align` puts
  them; fixed cells exactly 60 px; typed text, added and removed paragraphs, a class-shifted
  heading, padding, a host-imposed height under each `align.y`, and `avoid` switched off. **And
  120 frames of continuous resize with zero frames showing a tile over the text** — the condition
  canvas masking was admitted on.

---

## 0.5.0 — one style, many decorations

**The case.** A page wants more than one tileset: a couple of tailor-made ones, plus a dozen small
tile blocks scattered around it — a 2x2 in a corner, a stepped 3x4 beside a heading. They are one
visual language and differ only in **how many cells they occupy**.

Each of those needed its own file, because `rows`/`columns` are `TilesetConfig` fields and
`cellSize`/`referenceWidth` are `Layout` fields. A dozen decorations was a dozen copies of one
`tiles` array and one set of assets, which drift apart the first time one is edited — the same
duplicated-payload pain `RESPONSIVE-HOSTING.md` §4 names as C2's gate, arriving from a different
direction.

**What was already true.** The data model is size-independent everywhere except two Selections.
`rect` and `cellList` are declared `coordinateBound` and are orphaned by a resize; `all`,
`checkerboard`, `everyNth` and `random` are rule-based and survive one. Everything else — `tiles`,
every `TileAsset`, `defaultSeed`, `assetSalt`, every mapping, blend and target — needs no rewrite
at another size. So "the same Operations at another size" was expressible in the *model* all
along; it was not expressible in the *file*, because the size sits inside the thing being shared.

**What was added is that expression and nothing more.** `decorationFile(style, {rows, columns,
cellSize})` overrides four numbers and passes every other field through **by reference** — twelve
decorations hold one `tiles` array between them, which is the whole point and is asserted by
identity rather than by deep equality, so a later `structuredClone` added for tidiness cannot
quietly cost it.

**No engine change, no schema change, and no output change for any existing file.** `generate()`,
`hash.ts`, every registry and `validate.ts` are untouched. This is additive.

### Variation is the `seed` prop, which already existed

Two spots of the same size differ because they are generated under different seeds — `generate()`
is pure in `(config, seed, loadSalt)`, so one string re-rolls every Operation *and* the asset walk
through `effectiveSeeds`. Nothing in `decoration.ts` touches a salt, and there is no per-spot mask:
emptiness comes from a `{tileId: null}` palette entry, so a spot's **silhouette** is a function of
its seed. That is what replaces a hand-painted `cellList` per decoration, and it is only affordable
because the hashing is positional — a bigger spot *extends* the picture instead of reshuffling it,
which `decoration.test.ts` pins cell by cell.

### It lands on the zero-bleed case on purpose

`referenceWidth` is derived as `columns * cellSize` and `yOffset` is forced to 0. In a page-scale
tileset `referenceWidth` is stored precisely *because* it differs from `columns * cellSize` — `02`
§7.2 calls the difference the intentional bleed — but a small block of whole cells in a margin has
no design for a bleed to belong to, and `yOffset` would shave the top of an edge the page can see.

Three exactnesses follow by construction: `originX` is exactly 0, `s` is exactly 1, and
`presentScale` is exactly 1 at integer DPR. **`SUBPIXEL-GEOMETRY.md`'s subject is absent here
rather than minimised** — the full-bleed case `ARCHITECTURE.md` says "is served by no substrate
here" is served by there being no bleed to fit. Asserted with strict equality in
`decoration.test.ts` and measured in Chromium at DPR 1 and 2, where every box came out
`columns * 44` by `rows * 44` CSS px with a backing store exactly `dpr` times that.

### The check is separate, and loud in the right build

`decorationStyleErrors(style)` returns one message per Operation whose Selection is
`coordinateBound`. It is a **separate function** for exactly `06` **C5**'s reason: `decorationFile`
trusts its input as `generate()` does, and the check is what makes that trust earned.
`<TileDecoration>` runs it under `DEV` and throws, the same development-loud / production-trusting
arrangement `<Tileset>` has with `assertValidFile` — verified to fold out of a production build,
where the message string is absent from the bundle.

It reads the **registry flag**, never a list of names, for the reason `selections.ts` gives on the
declaration itself: the registry is open, so a name table here would misclassify anything
registered later, and in the safe-looking direction. It returns `string[]` rather than
`ValidationError[]` because `ErrorCode` is a closed union and a coordinate-bound Selection is
perfectly valid in a *tileset* — the failure belongs to the decoration contract, not to the schema,
so it stays out of the schema's vocabulary.

### `<TileDecoration>` is not a second entry point

**S1** is intact: `<Tileset>` remains the one thing that draws and the one thing that calls
`generate()`. `<TileDecoration>` derives a file above it and renders it, exactly as the editor's
preview does. What it earns its place with is the **box** — `columns * cellSize` px, the same
product written into `referenceWidth`. That is one number in two places, and a host that gets them
to disagree reintroduces a bleed silently: the grid still draws, just not at the tile size the
author asked for. `max-width: 100%` is on it deliberately, because a 6-column decoration at 96px
overflows a phone and a sideways-scrolling page is a worse failure than smaller tiles.

`decorationFile` is exported for a host that would rather own the box itself.

### The fixture, and what it caught

`apps/demo/src/Decorations.svelte` is a third fixture and the first that is a **use case** rather
than a geometry instrument: nine decorations off one style, on a light backdrop because a
decoration in a margin is the case where the page's own background shows on all four sides of the
grid.

Two things were found by looking at it in a browser rather than by reasoning:

- **The atlas's asset ids are not the obvious sequence.** `t1`–`t4` run `a1, a3, a4, a5, a6` — there
  is no `a2` — and only `t5` runs `a1..a5`. Assuming otherwise produced four 404s and an
  `EncodingError` per spot, reported through `onAssetError` and visible **nowhere else**, because
  **R3** substitutes nothing and the cell simply drew empty. That is the asset rules working as
  designed, and a good argument for wiring `onAssetError` in anything real.
- **`onAssetError` fires once per cell, so a failure list keyed on the message throws.** The same
  missing asset arrives dozens of times across nine decorations, and `{#each failures as f (f)}`
  then dies with `each_key_duplicate`, taking the page with it. The fixture dedupes: the fact is
  *which* asset failed, not how many cells noticed. `apps/demo/src/App.svelte` had the same
  latent bug, hidden only because its assets all resolve, and now dedupes the same way.

The fixture is **a new picture on every reload**. `App.svelte` draws a `loadSalt` once per page
load and hands it to the fixture, and the style sets `reseedOnLoad` on both Operations and
`reseedAssetsOnLoad` — without those flags the salt reaches nothing (`hash.ts` `pickSeed`). The
per-spot seeds still separate spots within a load. This is the existing **R12** mechanism used as
intended; `<TileDecoration>` still defaults `loadSalt` to 0 and the package is unchanged.

Verified by packing the tarball with `pnpm pack` and installing it into a throwaway Vite 8 +
Svelte 5 app: `svelte-check` reports 0 errors and 0 warnings and `vite build` succeeds over
`@fndvit/gen-tilesets/TileDecoration.svelte`. Worth recording that **`npm pack` is the wrong tool**
for that check — it does not apply pnpm's `publishConfig` substitution, so its tarball carries the
workspace's source-pointing export map and *every* subpath fails to resolve, including the ones
that were already correct.

---

## 0.4.0 — a gradient that reaches both ends of its range

**The bug**, found in the demo fixture. A `gradient` at `angle: 90` over ten rows, mapped
continuously onto `scale` with `range: [0, 1]`, produced this:

| row | 0 | 1 | 2 | ... | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- |
| scale | 0.05 | 0.15 | 0.25 | | 0.85 | 0.95 |

Row 0 was not 0, so its tiles were visible when they should have vanished; row 9 was not 1, so
adjacent tiles missed touching by five percent of a cell. **R7** makes `scale = 1` occupy exactly
the cell box, so 1 is the value at which neighbours meet — and it was unreachable.

**Two independent causes.**

*It measured the grid's outer edges while sampling cells.* The domain was the projection of
`(0, 0) .. (columns, rows)` and the sample was a cell centre, `(x + 0.5, y + 0.5)` — so
`t = (y + 0.5) / rows`. Ten rows have ten cells but only **nine gaps** between their indexes;
dividing by ten left exactly half a cell unreachable at each end. The inset went as `0.5 / N`, worst
on the small grids where it shows most.

*The domain was the whole grid, never the Selection.* `EvalCtx` carried only `rows`/`columns`, so a
Source structurally could not see the Selection. A seven-row `rect` band inside that ten-row grid
received only the slice `t` in `[0.05, 0.65]` of a grid-wide sweep, so `range: [0.3, 1]` with
`steps: 7` came out as five distinct bands — two of them duplicated — topping out at **0.767**
instead of 1.

**The fix.** `gradient` now projects plain **cell indexes**, and takes its domain from the first and
last cell index of `ctx.extent`:

    xs = [ex, ex + ew - 1]        // not [0, columns]
    p0 = project(x, y)            // not project(x + 0.5, y + 0.5)

The half-cell offset was not merely unnecessary but counterproductive: it is a constant added to the
sample and to both ends of the domain, where it cancels — so carrying it bought nothing and lost
last bits, since it added the constant only to subtract it again.

**It holds at every angle, not just the axis-aligned ones.** The sampled cells form a lattice inside
the domain box, a linear functional attains its extremes over a box at the box's corners, and those
corners *are* lattice points — real cells that really get sampled. Pinned over fifteen angles
including diagonals, with strict equality rather than `toBeCloseTo`.

**`sincos` moved down to `src/angle.ts`**, out of `render/transform.ts`, because the engine cannot
import from `render/` and copying the quadrant table would leave two to drift. It is not a
tidy-up: `cos(90deg)` is `6.12e-17`, and with `Math.cos` a vertical sweep's endpoints come out
`2.47e-17` and `0.9999999999999994` — the same defect two decimal orders down — while a single-row
extent gets a spurious non-zero span and sweeps a band with nothing to sweep across.
`render/transform.ts` re-exports it, so no import site changed.

**Selections declare an extent.** A third declaration on `SelectionRegistration` beside
`stochastic` and `coordinateBound`, for the reason those two already give: the registry is open, so
a table of names in the editor would silently misclassify anything registered later. `rect` returns
its own four numbers **unclamped**; `cellList` returns the bounding box of the painted cells; the
four procedural Selections declare nothing and get the grid — which is the split `04` §4.4's
`coordinateBound` table already draws, arrived at independently. `operationCtx` resolves it once per
Operation, so `generate()` and `selection()` cannot disagree about it.

**G2 is intact, and the distinction is the point.** G2's argument is that a gradient normalized over
*the visible region* would drift its midpoint off the viewport centre by exactly the bleed. A
Selection is not a viewport — it is something the author drew. Because `rect`'s extent is unclamped,
a rect dragged past the grid edge still sweeps its whole declared width, its midpoint stays put, and
the clipped columns still consume their share of the range; the visible part of such a rect
deliberately does *not* reach the ends. A gradient over `selection: {type: "all"}` is unchanged in
domain and moves only by the endpoint fix.

**X6 opened from `[0, 1)` to `[0, 1]`**, which is the real cost and was paid rather than dodged. The
two ways round it are worse: nudging the endpoint to just under 1 leaves `scale` at
`0.9999999999999999`, which is not 1 for `isIdentityTransform`'s exact comparison and so silently
reintroduces seams on a whole row; and normalizing over cell edges to keep `t < 1` is the defect
being fixed. Two sites in `mapping.ts` relied on the strictness:

- the stepped `index = floor(t * steps)` reached `steps` at `t = 1` and overshot `max` by a whole
  step — `[0, 270]` with `steps: 4` would emit 360deg, which `rotation` wraps to 0deg, the *lowest*
  value in the set. Clamped.
- the palette walk's `cumulative > target` was never strictly true for the last entry at `t = 1`, so
  it fell out of the loop and returned `null` — which means *clear this cell*. The top row of every
  palette gradient would have been blanked rather than taking its last entry. It now falls back to
  the last **positive-weight** entry, so a trailing zero-weight entry still cannot win.

`random` and `valueNoise` still return `[0, 1)`; a closed interval is a superset, so neither moved.

**Both mapping branches now return `max` exactly at the top**, rather than the arithmetic that
should equal it. `min + (steps - 1) * (max - min) / (steps - 1)` is `max` algebraically and is not
`max` in floating point — over `[0.3, 1]` with `steps: 7` it comes out `0.9999999999999998`. That is
invisible for most Targets and is not invisible for `scale`, where a value one ulp short takes the
matrix path instead of the pixel-snapped box, and the matrix path is where seams come from.

**The demo fixture needed no edits** and becomes the regression case: its `op3` now yields
`0, 1/9, ... , 1` and its `op2` yields `0.3, 0.4167, 0.5333, 0.65, 0.7667, 0.8833, 1.0` — one band
per row, reaching 1.

**One public-API note.** `operationCtx` now resolves the Selection registration, so it throws
**X7**'s unknown-type error where it previously could not. Neither in-tree caller changes behaviour
— `generate()` and `selection()` both resolve the same registration a line earlier and already threw
first — but a consumer calling `operationCtx` directly on an unvalidated config sees the throw move
one call earlier.

**This is an output change for every gradient config**, not only the ones with a `rect`. At `0.x`
that is a version bump and this entry, per `CLAUDE.md`.

---

## 0.3.0 — one uniform square cell, and a third substrate

**The bug.** `edges.ts` snapped every grid line to a whole device pixel independently. Seams
measured 0%, and that half was right. But a *cell* pairs `xEdges[x]` with `yEdges[y]` — two members
of two independently snapped sequences — so it came out 133x132 where the ideal cell is square, and
**R8**'s centre-crop answered that half pixel with a flat chord tangent to the curve: up to
**19.5px on a 190px cell, a 39x amplification**.

**The fix**, in `render/uniform.ts`, and it changes no crop code:

    cellDev = round(scaleFactor * cellSize * dpr)      // one integer, both axes

A cell is square by construction, so `coverRect` and `object-fit: cover` crop a square asset by
nothing. The crop was never wrong — the rect it was handed was.

**`substrate` gains `"svg"`**, and all three now draw from the same cell. `"canvas"` (default)
rasterises at exactly `columns * cellDev` and presents at the ideal fractional width, so the residual
becomes one isotropic resample where no internal edge can seam; `"dom"` gives the residual to the
box; `"svg"` has no residual and pays at every shared edge instead — visibly, so it is documented
rather than defaulted.

**`"dom"` cuts at the sides, and never gutters.** `round` leaves the residual's *sign* free, and that substrate is
the one that can feel it: it has no presentation to cancel the quantisation with, so at some widths
the grid overhung its box and was clipped (wanted) and at others it fell short and showed the page
backdrop down each side (not). Swept over 3,000 widths of the 76-column zero-bleed footer preset,
**about half of them guttered** — up to 19 device px per side. `domGeometry` rounds the cell **up**
and floors the `y` origin, so the grid always covers its box and **R9** clips the overhang: 0 of
3,000 widths gutter at every DPR. The cost is a shift rather than a saving — the clip's range goes
from a signed `[-19, +19]` device px per side to `[0, 38]`, so the worst-case cut doubles. A second
function rather than a parameter on `uniformGeometry`, because the difference belongs to the
presentation and not to the caller; `"canvas"` and `"svg"` are byte-for-byte unchanged.

**And `"dom"` no longer cuts the bottom row**, which `ceil` exposed rather than caused. The box
declared its height from `naturalRatio` — the *ideal*, unquantised height — while the grid inside it
was quantised, and because the grid is top-anchored the whole vertical disagreement landed on one
edge: up to `rows` device px off the bottom row, **60% of it** at 1000px and DPR 1. Horizontally the
same residual is centred and each side gets half; vertically there is no second edge to share with.
So after measurement the box drops the declared ratio and takes its height from
`domGeometry.gridHeightDev` — the last horizontal edge — through one in-flow child, exactly as the
canvas wrapper takes its height from its canvas. **Layout change:** a `"dom"` box is now up to `rows`
device px taller than `naturalHeight` (and at a fractional `yOffset`, up to half a device pixel
shorter). `08` **S8** has always made `naturalHeight` a default rather than a constraint, and host
CSS still overrides the height, but a host that measured the old number will see a different one.

**Breaking:** `xEdges`, `yEdges`, `snappedGrid`, `drawList`, `blitRect`, `DrawItem` and
`SnappedGrid` are removed from `@fndvit/gen-tilesets/render`. `snap` and `coverRect` stay. Added:
`uniformGeometry`, `uniformDrawList`, `domGeometry`, `parseAssetKey`, and the asset-rule checks in
`render/warn.ts`.
`blitRect` has no successor — it transposed the fill rect under a quarter turn, and a square rect
quarter-turned is the same rect.

**`apps/demo` gains a second fixture**, `Square2x2.svelte`: 2x2 solid-colour square tiles at a
~350 device px cell, in an absolutely-positioned box, with a substrate selector and a 0.1px width
control. It is the opposite regime from the footer preset — a sub-pixel error costs *more* as cells
grow, so this is where geometry shows and the footer is where softness and seams do. Its readout
prints the package's own exported geometry beside the **measured** rect of the render box, because
the last instrument was wrong in half its panels while it was being trusted (`SUBPIXEL-GEOMETRY.md`,
attempt 12) and **R1** forbids a second copy of the mapping.

**And the host draws a real export.** `apps/demo/public/atlas/` is a committed export of the footer
preset, fetched and passed through `loadTilesetFile` exactly as a consumer's would be, so the demo
now exercises the documented loading path rather than an object literal. The inline `fixture.ts` and
its five tiles are gone with it — nothing imported them once both fixtures read the archive.

**Fixed, and unrelated to the above:** `assetKey` joins with `\0`, but two call sites split on
`" "`. `assetId` came back `undefined`, the guard returned, and **a failed image decode reported
nothing through `onAssetError`**. `parseAssetKey` is now its inverse, with a round-trip test.

This changes drawn output for every config, which at `0.x` is a bump and a line here.

---

## 0.2.0 — one call to load a file, and a development build that tells you when you didn't

Setup was three hand-written files and roughly eighty lines before the README's "two imports, and
no more" bought anything. Two of those files were boilerplate this package should have owned.

**`loadTilesetFile(raw)` replaces the twenty lines every consumer copied.** `0.1.1`'s README told
the reader to write a `parseTilesetFile` and closed by admitting it: "yours to copy for now. If
enough consumers write the same twenty lines it belongs in the package, but adding it is a feature
and a version bump, not a doc change." This is that version bump.

The sequence is the value, not the saved keystrokes. `migrate()` runs **before** `validate()`,
because rewriting a `schemaVersion` is a coercion and `06` §9.2 forbids `validate()` from coercing
— and left in a README that ordering is unenforceable. Reverse the two calls and nothing complains:
the file is validated against a version it does not yet claim, and the failure is silent. Inside a
function it is a property of the package.

It corrects the snippet it replaces in one respect. The README threw a bespoke error on `migrate()`'s
`"unrecognized"` outcome; `loadTilesetFile` falls through to `validate()`, which reports it at
`/schemaVersion` as `SCHEMA_VERSION_MISSING` or `SCHEMA_VERSION_UNKNOWN` like any other error. That
is what `migrate.ts` always said should happen and what the editor already did — one error format
instead of two. `"newer"` still gets its own throw, because it is the one case where the advice is
*update the code, not the file*.

`assertValidFile` is exported alongside it, and `migrate()`/`validate()` are untouched. A host that
needs the migration steps or the structured `ValidationError[]` — the editor wants both, for `09`'s
**E16** advisory and for reporting each error at its path — keeps using them directly.

**`<Tileset>` now validates its `file` in a development build, and throws.** This softens
**S3**, which said the component validates nothing, full stop. `08` §3.4 gave the reason: "a
component that validated would be doing at sixty frames per second what belongs at load, once."
That is an argument against validating **per frame**, and a `$derived` keyed on `file` does not —
it runs when the file changes, at the same cadence as `generate()`. The cost the objection names is
not the cost this pays.

**C5** is untouched: `generate()` still trusts its input, and validation is still a separate
function. What it buys is that skipping the loader stops being silent. Undefined behaviour was the
one failure in this package that reported nothing, which sits badly next to *failure is loud* — and
the throw names the offending paths and the fix, so it teaches the API instead of just refusing.
In production the posture is unchanged: an invalid file is still undefined behaviour.

Every derived in the component reads the checked file rather than the prop, which makes
"assert before generating" structural. The alternative — a `$derived` existing only for its throw,
read back with a discarded `void` — is the line a later refactor deletes as dead.

**`src/dev.ts` was rewritten, because its central claim was false.** Its comment said both branches
were "statically analysable, so a bundler can eliminate the assertions from a production build."
They were not: `DEV` was computed in a `try`/`catch` IIFE, which no bundler folds. That cost nothing
while `DEV`'s only consumer was one inline comparison in `registry/sources.ts`. It stopped being
free the moment `<Tileset>` imported `assertValidFile`, which reaches the whole of `validate.ts`.

Measured on `apps/demo` built for production: **68.77 kB before, 58.56 kB after**, 3.2 kB of it
gzipped — ten kilobytes of validator that could never run. The fix is that both reads of
`import.meta.env` are inline. Hoisting them into a `const` costs the entire ten kilobytes back,
because the substitution puts an object *literal* there and esbuild folds the expression it can see
rather than propagating through a binding. `dev.ts` records that, and how to re-measure: build
`apps/demo` and grep the output for `SCHEMA_VERSION_MISSING`. If it is there, the fold broke.

`08` **open question 3** now has its component half, but is **not** closed — the detection is still
two sniffed bundler signals, defaulting to off, and still the provisional answer it says it is.

**`prefixedProvider(prefix)` retires the second copied file.** `defaultProvider` already shipped
with identical logic and was already the component's default, so the README's provider snippet was
a re-typing of it that changed one thing: the base path. Both now share one `meta.src` read and one
throw site.

Its join is normalised, which is the part worth having. SvelteKit's `base` carries no trailing
slash and Vite's `import.meta.env.BASE_URL` always does, a difference `0.1.1` explained twice in
prose and left to the caller to get right. Writing a test for it caught a bug in the first
implementation: treating an empty prefix as *no* prefix returned the bare relative path for
`prefixedProvider("/")` — reintroducing the 404 the function exists to prevent, in Vite's default
configuration. The separator is now always emitted.

**Cost.** Two new exports on the root entry, one on `/render`, and no removals. `packages/tileset/src/`
changed, but nothing in the generation path did: no hash, no channel, no attribute. Generated
output is byte-identical to `0.1.1`. Steps 5 and 6 of the README lose about seventy lines of
copy-paste between them, and the walkthrough is still six steps.

`src/load.test.ts` and `src/render/provider.test.ts` are new — the latter covering
`defaultProvider`, which had shipped with no test at all. The component's branch cannot be
unit-tested here (Vitest 2 bundles Vite 5, the Svelte plugin needs Vite 8), which is why the
assertion lives in a `.ts`. `apps/editor`'s `newDocument` gained the `validate()` assertion it
never had: the starting document being legal is now load-bearing at runtime, since an invalid one
would throw on the editor's first paint rather than drawing `08` §3.4's blank preview.

---

## 0.1.1 — the README the package page shows

Documentation only. Nothing under `packages/tileset/src/` moved, so generated output is
byte-identical to `0.1.0` and no consumer's picture changes.

Published anyway, because **the package page renders the README from the published tarball**.
`v0.1.0` was tagged at `87153f9`; the README that explains how to render an exported tileset
landed in `d6687ce`, one commit later. Everyone reading
`github.com/fndvit/gen-tilesets/pkgs/npm/gen-tilesets` was therefore being shown a first snippet
that imported `cellBox` and `cellAt` — a pairing with, between them, exactly one runtime caller in
this repository, and that one the editor's brush. A consumer following it imports machinery they
will never call, from a subpath the snippet gets right only by accident.

**The opening snippet is now the two imports the demo actually uses**, and the surface behind it is
split by subpath rather than listed as one: `generate`/`selection`/`validate`/`migrate` on the root
entry, `cellBox`/`cellAt` on `/render`. `## The renderer` said "exported as pure functions" without
saying from where, which sends a reader to the root entry and a resolution error.

**`How to use it` is six numbered steps**, from creating the token to tiles on screen. The step
that was missing entirely is the one in the middle: press **"Download tileset.zip"** in the editor.
The guide described the archive's shape without ever saying where the archive comes from.

Two things the steps now state that the prose only implied:

- **`tiles/` moves as one folder.** Showing a single asset's destination reads as an instruction to
  place files individually, which is the one thing that must not happen — the export writes each
  file at the path it read back out of `meta.src`, so flattening the folder breaks the JSON's
  pointers silently.
- **The editor's asset store is session-scoped.** After a reload the export throws rather than
  shipping an incomplete folder. That is correct behaviour and it looks like a bug, so it is
  documented where the author meets it.

**A plain Vite + Svelte variant**, derived from `apps/demo` — the only working consumer in this
repository, and not a SvelteKit app. It differs in three places, and one of them is a slash:
SvelteKit's `base` carries no trailing slash while `import.meta.env.BASE_URL` does, so the two
providers concatenate differently and copying one into the other yields `//tiles/…`.

---

## 0.1.0 — the package becomes installable

The engine and renderer stopped being a workspace-internal package and became one another fndvit
project can install. Four things changed; the generated output is byte-identical, because nothing
under `src/` moved.

**Renamed `@tileset/core` → `@fndvit/gen-tilesets`.** Not a preference. GitHub Packages resolves a
package by its scope and requires the scope to equal the org, so the org name is the package name.
61 references across ~48 files, almost all editor imports. The two private apps followed
(`@fndvit/tileset-editor`, `@fndvit/tileset-demo`) for consistency only.

**A build step, and two export maps.** `svelte-package` emits `dist/` — `.js`, `.d.ts`, and a
`Tileset.svelte` with its `.d.ts`. The top-level `exports` still point at `src`, and
`publishConfig.exports` overrides them at publish time, so the workspace keeps compiling source
with no build step while consumers get built output. The alternative — `exports` pointing straight
at `dist` — publishes the identical tarball and costs a build before every `pnpm dev`.

Two things fell out of this that are worth knowing:

- **Svelte 5 needs no preprocessor for `lang="ts"`.** `vitePreprocess()` returns the script
  unchanged; the compiler strips the types itself. So this package has no `svelte.config.js`, and
  the published component ships `lang="ts"` — verified by building a throwaway consumer with a
  bare `svelte()` plugin and no config of its own.
- **`svelte-check` now runs in the package**, not just the two apps — the first type coverage
  `Tileset.svelte` has ever had inside its own package. It needed `src/**/*.svelte` added to
  `tsconfig.json`'s `include`, without which it finds no input and `--fail-on-warnings` fails on
  that warning alone.
- **The build was quietly doubling the test run.** `svelte-package` stages a compiled copy of the
  package in `.svelte-kit/__package__/` and leaves it there, and Vitest's default `include`
  matched its `.test.js` files: after any build, 11 test files ran as 22 and 284 tests as 568,
  the second half against an artifact that goes stale as soon as a source file changes. They
  passed, so nothing went red — the failure mode was a green run covering code nobody edited.
  `vitest.config.ts` now excludes the directory and `build:prune` deletes it.

**CI, where there was none.** `.github/workflows/ci.yml` runs `pnpm test`, `pnpm typecheck` and the
package build on every push. `.github/workflows/publish.yml` publishes on a `v*` tag using the
Actions `GITHUB_TOKEN` — `packages: write` is already granted for its own repo, so there is no
personal token to mint or rotate.

Version moved `0.0.0` → `0.1.0`, which also moves what the editor stamps into `engineVersion`;
`apps/editor/vite.config.ts` reads it from the manifest (**E2**), so that followed on its own.

---

## V1 — the engine, the renderer, and the editor

**The engine and the renderer are built.** All nine engine units pass — hash core, attribute
table, the weight walk, `TileState`, Selection and Source presets, mapping, Blend/Target, and
`generate()` — as do `cellBox` / `cellAt` and a `<Tileset>` that resolves each cell to a
`Drawable` and nothing more. `pnpm test` and `pnpm typecheck` are green from the repo root.

Three additions to the package's exported surface, all recorded in `DECISIONS.md`:

- **`selection()`** — `02` §12, `09` §6.2, **E8**. The overlay's cell set, so the editor
  implements no Selection's test.
- **`SelectionRegistration.coordinateBound`** — `04` §4.4, `09` **E12**. Which Selections a
  resize orphans, declared rather than listed in the editor. **X5**'s reasoning transplanted.
- **`<Tileset>` exposes its render box element** — `08` §7. The editor needs it to convert a
  pointer event into render space, which `07` §8.2 assigns to the caller. **R5** was untouched
  *by this* — ADR-006 is what later contradicted it. See *The seams* below.

**The editor is complete.** All twelve steps of the plan, 0–11, are done:

| Done | Step                                                                             |
| ---- | -------------------------------------------------------------------------------- |
| ✅   | 0 · `selection()` · 1 · new document, memorable seed · 2 · `yOffset`             |
| ✅   | 3 · preview width (**E11**) · 4 · tile library, drops, ids · 5 · operation stack |
| ✅   | 6a–6c · the create-operation workflow, all four steps, and its commit           |
| ✅   | 7 · the `cellList` brush (§7.3) · 8 · the Selection overlay (**E7**, **E8**)    |
| ✅   | 9 · seed, both salts, the load flags, and the load preview (§8.1's four rows)   |
| ✅   | 10 · undo (**E6**) and **E12**'s confirmation, with §9.4's orphan advisories    |
| ✅   | 11 · export (**E14**) — `tileset.json` and its asset folder, as a zip          |

`fflate` is the repo's only runtime dependency, taken on at Step 11 because a browser cannot
write a folder unaided — and cannot read one back unaided either, which is what import uses it for.

### Five additions after the plan

The first three were planned together and sorted by difficulty; the fourth and fifth came out of
using them. All are done, `pnpm test` and `pnpm typecheck` are green, and the reasoning for each is
in `DECISIONS.md` or `/adr`.

1. **Operations are editable in place.** The four-step panel reopens an existing Operation and
   commits through `replaceOperation`, preserving its id, index, `salt` and `reseedOnLoad`.
   Before this a parameter change meant delete-and-rebuild, and **G3** keys randomness to the
   `operationId`, so the rebuilt Operation moved every cell it touched. `fromOperation` is the
   inverse of `toOperation`; the overlay's shadow config now *replaces* by id rather than
   appending, or an edit-draft would put two Operations with one id in a stack.
2. **`scale`, a fifth attribute — ADR-005, and `schemaVersion` is now 2.** Uniform, default `1`,
   bounding `none`, folded into the same matrix as `S(scaleX · scale, scaleY · scale)` at
   ordinal 1 in `07` §10.1. It composes with the axes rather than replacing them, so `03` §5.4's
   flip argument is untouched. Two Operations cannot substitute: **G3** hashes them on different
   channels, so the axes disagree under any stochastic Source. The bump is justified by
   `Operation.target`'s admissible set widening — **not** by `TileState`'s shape, which `06` §4.2
   puts outside `schemaVersion`'s remit. ADR-005 carries that correction.
3. **`validate()` ships, and with it import.** The full module of `06` §5–§10: all fifteen codes,
   strict unknown keys at every depth, registry-driven parameter validation, JSON Pointer paths.
   Import reads the exported `.zip` **or the folder it unzips to**, matches assets by reading
   `meta.src` back, refuses on any `ValidationError` (§12.4), and reports a missing picture as an
   advisory rather than a refusal. It is a new `Import` section at the end of the sidebar, and it
   is undoable.
4. **`migrate()`, and with it the v1 → v2 path** — `06` §4.3, §4.5, and §12's discharged
   `[EXTENSION POINT]`. It runs **before** `validate()`, because §9.2 forbids validation from
   coercing anything and rewriting a version is a coercion; `validate()` is untouched and still
   knows one version. The table's only row is *nothing to do*: ADR-005's sole reach into the file
   was widening an enum, so every legal v1 file was already a structurally legal v2 file. Old
   exports open with an advisory. `SCHEMA_VERSION_UNKNOWN` means what `09` §12.4 says it means —
   a file from a **newer** build — and the editor branches on `migrate()`'s outcome rather than
   inferring it from an error code.
5. **The operation stack is re-sortable — `moveOperation(id, index)` and ▲/▼ on each row, D44.**
   Order *is* the program (`02` §9) and there was no way to change it; getting it wrong meant the
   delete-and-rebuild that addition 1 removed, with the same **G3** cost. The transition touches no
   field of any Operation — G3 already guarantees each "retains its own randomness as it moves", so
   only the composition changes. **Arrows rather than a drag**, against `09` §7.6's preference for
   the palette bar: that argument is about fixed-height segments, and a stack row varies in height
   (`.flags`, and addition 1's panel renders *inside* the row), is dense with controls a pointer
   capture would swallow, and needs the arrows anyway as its keyboard path. One click is also one
   undo entry, where a drag pushes one per boundary crossed.

### The seams, and what they cost — ADR-006 and two decisions after it

Adjacent tiles showed hairlines of the backdrop. Two fixes shipped before the real one and the
geometry was never wrong: `cellBox` derives both sides of every seam from one expression and has
a test asserting it. What remained were causes correct arithmetic does not reach — an asset that
antialiases its own outer edge, and **any ancestor transform**, which re-rasterizes the subtree
and defeats every snap below it. `PreviewFrame` does that to itself with its display zoom, and on
a host page it arrives as a parent's `transform`, `filter`, or animation the component has no say
in. A grid of separate elements cannot promise seamlessness on a page we do not control.

1. **ADR-006 — a canvas substrate, and the renderer measures.** `edges.ts` computes one array of
   **integer device-pixel** edges per axis, so cell `x`'s right edge and cell `x+1`'s left edge
   are *the same array element* — a gap is unrepresentable, not merely unlikely. Device pixels
   rather than CSS pixels, because that also lands the asset's own boundary on the device grid.
   `<Tileset>` takes `substrate?: "canvas" | "dom"`, and **the render box *is* the `<canvas>`**:
   one element, no per-cell nodes, no boundary for a backdrop to show through. `"dom"` keeps the
   `<img>`-per-cell path from the same snapped edges and is what SSR emits.
   **This contradicts `07` **R5** and §5.3's flat "no measurement is required"** — read the ADR's
   cost table before citing either, and before citing **S5**, `08` §4.2, or `07` §6.4. Not given
   up: `cellBox`, `cellAt`, `originX`, `originY`, `scaleFactor`, `naturalRatio`, **R10**, **R9**,
   **R7**/**D11**, **R3**, **S6**, and **R15**'s two tables.
2. **`substrate` defaults to `"canvas"`** — `DECISIONS.md`, not the ADR. The tie-breaker is who a
   wrong default hurts: a consumer needing SSR knows it at build time, where a consumer silently
   given `"dom"` gets hairlines attributed to anything but the tileset. Reversing it is one word
   and no migration — `substrate` writes no field and is not in `TilesetFile`.
3. **A quarter-turned cell is drawn into the cell rect's *pre-image*.** The seams that survived
   ADR-006 appeared **only under a rotation that varies**: snapping two axes against different
   fractional origins makes the snapped rect non-square by one device pixel, and a quarter turn
   transposes its extents. `blitRect` in `edges.ts` supplies the transposed rect, spent by both
   substrates; `coverRect` follows it. `07` §6.2 is untouched — the same matrix, a different rect.
   Non-multiples of 90° are deliberately left alone (`07` §7.1 makes spilling the point).
   `sincos` came with it, so a quarter turn is *exactly* axis-aligned rather than 6.12e-17 off.

**A reference image of the destination page**, added after the plan from using the editor. It is
a **viewing control** in the same category as the backdrop colour — **E11**, it changes what the
author looks at and writes no field; `09` §4.1 puts such state beside the file, never in it and
never in `meta` (**E4**). So `schemaVersion` does not move, `validate()`'s key set is untouched,
nothing joins the export zip, and there is no transition and no undo entry for it. Drawn at `Wpx`,
proportional, never cropped or fitted; the viewport reserves the union of it and the render box.
`reference.ts`, `ReferenceLayer.svelte`, `ReferenceControls.svelte`, and four pieces of state in
`PreviewFrame.svelte`. It is the only thing in the preview stack that names a `z-index`, because
it is the only layer that may need to go *underneath* the picture.
