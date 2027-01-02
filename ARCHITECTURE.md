# Architecture

How the system is built. For *why* a rule exists, follow the citation — `/spec` is
authoritative and this document restates nothing normative.

## The shape of it

One pure engine and one renderer, published together as `@vit-foundation/gen-tilesets`. The editor is a
consumer of that package with no privileged access: its preview is an ordinary `<Tileset>`.

**The renderer is three layers** (0.9.0), and only the outermost knows a framework:

```
TilesetModel (model.ts)        pure: file, options, measurement, dpr → grid, geometry, mask, draw lists
      ▲
TilesetRenderer (renderer.ts)  plain DOM: owns the elements, measurement, image bank, paint, cells
      ▲
<Tileset>, <TileDecoration>    Svelte wrappers: props, bind:box, the server placeholder
```

`TilesetRenderer` and `TileDecorationRenderer` are exported from `@vit-foundation/gen-tilesets/render`,
so Observable, plain HTML or another framework's wrapper uses the same implementation the Svelte
components do. `TilesetModel` is not exported: it is the renderer's plumbing.

```
TilesetFile ──migrate()──> validate() ──> reshape(file, rules at box width) ──> generate(config, seed, loadSalt)
   │                                        shape.ts, responsive.ts               │
   │  layout                                  ▲ box width                         ▼
   │                                          │                             Grid<TileState>
   ▼                                          │                                   │
placement: sizing, align ─────────────────────┼───────────────────────────────────┤  geometry.ts / uniform.ts
   ▲ box size, dpr                            │                                   │
keep-out rects ──> occlusion mask ────────────┼───────────────────────────────────┤  occlusion.ts (options.avoid only)
   ▲ measure.ts ──────────────────────────────┘                                   ▼
                                                  AssetProvider: (tileId, assetId) -> Drawable
                                                                                  │
                                                                                  ▼
                                                                  <canvas> or one <img> per cell
```

**Four stages, and only the last is a substrate.** Responsive rules come first, and are not a
stage of their own: they pick a shape override from the measured box width and `reshape` applies it,
so what reaches the engine is an ordinary config. The engine makes the grid; the geometry places
it for the box, the sizing and the alignment; the keep-out mask hides the cells under page content
the host named; and a substrate paints. The mask is render space: it never reaches the config, so
the grid is generated exactly as often with it as without it. See `occlusion.ts`'s header for the
route it replaced (`RESPONSIVE-HOSTING.md` Route B, which rewrote the config instead).

`loadTilesetFile()` is the first two boxes, in that order, throwing on either — the plain
consumer's door. A host that needs the migration steps or the structured errors (the editor needs
both) calls `migrate()` and `validate()` itself. `<Tileset>` re-runs `validate()` on its `file` in
a development build only; in production it trusts it (**S3**).

`generate()` is a pure function of `(config, seed, loadSalt)` and nothing else (`02` **G1**).
It never sees a pixel, a viewport, or an asset (`02` §4.2, **G5**). Everything on the left of
the arrow is design-space; everything on the right is render-space, and `07` §5 is the only
place they meet.

## Workspaces

| Path | Package | What |
| --- | --- | --- |
| `packages/tileset` | `@vit-foundation/gen-tilesets` | Engine and renderer. **The only published package.** |
| `apps/editor` | `@vit-foundation/tileset-editor` | The authoring tool. Svelte 5, Vite, `fflate`. Dev server 5174. |
| `apps/demo` | `@vit-foundation/tileset-demo` | A fixture page for the renderer. Port 5173. |
| `apps/docs` | `@vit-foundation/tileset-docs` | The documentation site (Astro, Starlight): guides and the API reference for users, and a page per source file for contributors. Port 5175. |

**One deployment holds the editor and the docs.** `pnpm build:site` (`scripts/build-site.mjs`)
builds both and copies the docs' output inside the editor's, so the editor is at `/` and the docs
are under `/docs`; `vercel.json` runs it. The docs' pages write their links without that base, and
`apps/docs/src/base-links.ts` adds it to the rendered HTML; `apps/docs/scripts/links.ts` fails the
docs build on a link that is outside the base or points at nothing.

pnpm workspace. Root scripts: `pnpm test` and `pnpm typecheck`, both recursive. CI runs both on
every push; a `v*` tag publishes the package (`.github/workflows/`). There is no `pnpm citations`
here — `citations.mjs` went with the spec to `../gen-tileset-spec-archive/scripts/`, and the
citations in the source are no longer checked by anything.

`@vit-foundation/gen-tilesets` is at `0.8.0`. Everything `05` §10 says about version bumps describes a
future state; `05` §10.3 puts all of V1 at `0.x`, where no bump kind binds. **ADR-004 is the
release valve that makes vector tables generatable before then, and it expires at 1.0.0.**

The version is not written down twice: `apps/editor/vite.config.ts` reads it out of
`packages/tileset/package.json` and defines `__ENGINE_VERSION__` from it, which is Invariant
**E2** — the editor stamps the version of the engine it previews with, or it stamps a lie.

### Two export maps, on purpose

`packages/tileset` resolves **two different ways**, and which one you get depends on whether you
are inside this workspace:

| Consumer | `exports` in force | Resolves to |
| --- | --- | --- |
| `apps/editor`, `apps/demo` | top-level `exports` | `src/**/*.ts`, `src/render/Tileset.svelte` — unbuilt |
| anyone installing the tarball | `publishConfig.exports` | `dist/**/*.js` + `.d.ts` — built by `svelte-package` |

pnpm replaces `exports` and `types` at publish time, so the two apps never need a build step and
the tarball never ships TypeScript. `packages/tileset/RELEASING.md` records why, and what was
rejected.

## `packages/tileset/src` — the engine

| Module | What |
| --- | --- |
| `index.ts` | Public entry. Nothing reachable from here touches the DOM, a measurement, or an asset. |
| `types.ts` | Every noun. Key names transcribed verbatim from `06` §3, §5–§8. |
| `generate.ts` | `generate(config, seed, loadSalt) → Grid<TileState>`. Per cell, in stack order, asset resolution last (`02` §9). |
| `hash.ts` | Positional hashing — `hash`, `hashU32`, `mixLoad`, `stage1`, `selectionChannel`. Portability rules in `02` §6.6 are the contract, not the function choice. |
| `ctx.ts` | The closed `EvalCtx` a Source receives (**O4**). Deliberately narrow — it is the doorway a pixel measurement would enter through. Carries `extent`, the Selection rectangle a *spanning* Source normalizes over; `rows`/`columns` are the grid and are not interchangeable with it. |
| `attributes.ts` | The attribute table: domain, default, bounding. `bound`, `writeAttribute`. |
| `angle.ts` | `sincos` — degrees, exact on the axes. Shared, because `gradient` needs the same exactness the render matrix does and the engine cannot import from `render/`. `render/transform.ts` re-exports it. |
| `assets.ts` | The weight walk — resolves a cell's `assetId`. Order-independent (`03` §4.2). |
| `shape.ts` | **One design, any shape.** `reshape(file, {rows, columns, cellSize, bleed, yOffset})` overrides shape fields and shares the design by reference — the same `config` object when `rows`/`columns` are unchanged, which is how `<Tileset>` tells density from size. `bleed` stands in for `referenceWidth` in every override. `reshapeErrors` is the separate check, for **C5**'s reason; `shapeFieldProblem` is the one statement of each field's domain, read by it and by `validate()`. Engine-space despite writing a `Layout` — it reads the `selections` registry and nothing in `render/`. Replaced `decoration.ts` (0.5.0) in 0.7.0. |
| `responsive.ts` | **Which override holds at a width.** `activeRules`, `activeKey`, `ruleOverride` — CSS's cascade, pure, the width an argument. `bandWidths` gives one width per band, which makes `validate()`'s check of every band exhaustive. `rulesReshapeErrors` checks a host's rules against a file. |
| `mapping.ts` | Numeric and tile mapping — gives units to a Source's bare `[0,1]`. Both branches return `max` exactly at the top, and both have a `t = 1` boundary case since **X6** closed. |
| `selection.ts` | `selection(config, operationId, …) → (x,y) => boolean`. Exists so the editor implements no Selection test (**E8**). `selectionPredicate` ORs an Operation's selection layers (B-033) and gives each later layer its own hash channel; `generate()` shares it. |
| `validate.ts` | Sixteen error codes, strict at every depth, never coerces. Separate from `generate()`, which trusts its input (**C5**). Walks `responsive` too: each rule's fields, `COORDINATE_BOUND_RESIZE`, and every band resolving to a box. |
| `migrate.ts` | The v1 → v2 → v3 → v4 → v5 → v6 table and its walk; 4 → 5 is the first row that rewrites content (`everyNth` → `rowColumn`); 5 → 6 (B-033) wraps each Operation's `selection` in a list, since a selection is a list of layers. Runs **before** `validate()`, because rewriting a version is a coercion (`06` §9.2). |
| `dev.ts` | Development-build detection. A **provisional** answer to `08` Q3, which is still open. |
| `registry/` | `registry.ts` (name → type, no public registration API), `sources.ts`, `selections.ts`, `blends.ts`. A Selection declares `coordinateBound` and, optionally, its `extent` here. `stochastic` is declared only by Sources (`sources.ts`, **X5**). The `random` Selection does depend on the seed, but it declares nothing: the editor finds it by name (`draft.svelte.ts` `shiftsScatter`). |

**`vignette` is registered nowhere on purpose.** `04` §5.2 lists five Sources and specifies
four; implementing it would mean coining a formula in code, which `04` §5.3 rejects. See the
header of `registry/sources.ts` and `spec/FREEZE.md` A-5.

## `packages/tileset/src/render` — the renderer

| Module | What |
| --- | --- |
| `renderer.ts` | **`TilesetRenderer` — the renderer, with no framework.** The one entry point (**S1**): takes a `TilesetFile` and calls `generate()` (through the model) itself; nothing accepts a bare grid. `new TilesetRenderer(host, { file, options, id? })`, `update()`, `box`, `destroy()`. Derives nothing itself: it feeds `TilesetModel` and owns what the model cannot — the elements, the measurement subscription, asset settling, the image bank, the canvas paint and the DOM cells. Every trigger queues one microtask render. Exported. |
| `Tileset.svelte` | The Svelte wrapper. Mounts a `TilesetRenderer` in an effect, hands it every prop change, exposes `renderer.box` through `bind:box`. Its root is a `div[data-tileset-host]` with `display: contents`. On the server it writes `Placeholder.svelte` instead. |
| `placeholder.ts`, `Placeholder.svelte` | The render box as the renderer builds it before its first measurement, computed without a grid, so server HTML reserves the tileset's space (**S8**). `setAside` retires it on mount. |
| `styles.ts`, `tileset.css` | The one global stylesheet (class *and* `data-tileset-*` attribute per selector), shipped as `@vit-foundation/gen-tilesets/tileset.css`, bundled by the Svelte components, and injected by `injectStyles` once a box is in a page and the rules do not already reach it. `TILESET_CSS` is generated from the file. |
| `model.ts` | **`TilesetModel` — everything the renderer derives, with no DOM.** Inputs `(file, options, measured width/height/rects, dpr)`; outputs the resolved options, the S3 assertion, the rules in force (keyed on `activeKey`, so a resize inside a band touches nothing), the grid via `GridCache`, the geometry for each substrate, the keep-out mask, the canvas draw list and the DOM cell list. Each stage is a `Memo` that recomputes like a `$derived` (`Object.is` per input, read lazily) on a clock that moves only when an input changed. `cellStyle` / `affineCellStyle` are the DOM cell's placement; the affine one is what a server-side render would write. The first step of making the renderer framework-free. |
| `breakpoints.ts` | What `<Tileset>` does with rules, testable: `GridCache` (one grid per `(rows, columns)`, so crossing a breakpoint twice generates once), `reservationCss` (the container-query height reserved before measurement), `FlipFlop` (names the scrollbar feedback loop), `inertCellSizeRules`. |
| `options.ts` | **`TilesetOptions`** — every setting in one typed object, each field documented. `resolveOptions` is the only place a default is written; `optionErrors` and `legacyPropErrors` are the development-build checks. `copyOptions` turns an in-place edit of deeply reactive options into a new object the model can see. Named `options` because `file.config` already owns `config`. |
| `decoration.ts`, `TileDecoration.svelte` | One placement of a decoration style: `reshape` with `bleed: 0, yOffset: 0`. **Not a second entry point** — `TileDecorationRenderer` derives a `TilesetFile` and draws it with a `TilesetRenderer`, so **S1** is intact. What it owns is the **box**, per axis: a number is an intrinsic size (`n` tiles), `"fill"` takes what the host's layout gives. The tile size is the `cellSize` prop, else the host's `--tile-size` custom property (read through an absolute probe child, so `@media`/`@container` rules reach it), else the file's `decoration.cellSize`, else `layout.cellSize`. `effectivePlacement` is the one precedence function between props and the file's `decoration` defaults (schema 7). Inside the box sits an absolute **frame** pinned to the anchor, sized to the window. The dev errors are here: a fill axis with zero room (`roomErrors`), a bad `--tile-size`, and `sizing`/`responsive` in a decoration's options. Nothing is scaled to fit any more. The `.svelte` file is its wrapper. |
| `window.ts` | **The window.** A decoration is generated once at `maxRows × maxColumns` and shown as the part its room and anchor allow, so resizing reveals or hides tiles away from the anchor and never reshuffles the ones on screen (`gradient` and `everyNth` depend on grid size, which is why it is not regenerated per size). `visibleCount` is the one place an axis's count is decided: a floor under `edges: "whole"`, a ceiling under `"cut"` (the frame then overhangs, and the box's `overflow: hidden` cuts the far tile), both with a 0.05 px slack for subpixel layout widths. `windowRect`, `windowGrid`, `placementErrors` (cap `MAX_AXIS` = 64), and `WindowCache`, one picture and one slice per decoration. `Axis` is the only public type; `visibleCount` and `roomErrors` are exported for the editor. |
| `room.ts` | **The room** a decoration has: its box's size and its probe's width, from one shared `ResizeObserver` for the page. Separate from `measure.ts`'s scheduler because it needs no layout read: both sizes arrive in the entries. A box laid out 0 × 0 gets no first entry, so only that box is read again one frame later. A throwing callback is raised on a later microtask so the other decorations in the batch still update. |
| `geometry.ts` | The ideal fractional mapping: `cellBox`, `cellAt`, `originX/Y`, `scaleFactor`. Pure, no measurement. Carries **sizing and alignment** — `"fixed"` is `s = 1` plus a pinned origin, and the fluid defaults are the 0.5.0 expressions verbatim. Also `cellPlacementAffine` (pre-measurement CSS in every mode), and `Lattice`/`latticeRange`/`visibleColumns`, which the mask and culling share. |
| `uniform.ts` | **The uniform square cell.** One integer side on both axes, plus the split between raster and presentation, and the draw list. `canvasPresentation` restricts the raster to the visible columns; `domLattice` is where the DOM actually places cells. `uniformGeometry` quantises with `round` for `"canvas"`; `domGeometry` quantises with `ceil` for `"dom"` so its side residual is always a clip and never a gutter, and reports `gridHeightDev` so that box can take its height from the grid instead of cutting the bottom row. Every substrate draws from this module. |
| `edges.ts` | What survives of ADR-006: `snap` and `coverRect`. The per-edge snapping it was built around is gone — see `SUBPIXEL-GEOMETRY.md` attempt 1 before reintroducing it. |
| `warn.ts` | The two asset rules, as development-build warnings. Silent in production. |
| `transform.ts` | Scale-then-rotate about the centre (**D11**). `sincos` makes quarter turns exact rather than `6.12e-17` off. `translationDev` is the one statement of `translateX`/`translateY` in device px: translation is added to a cell's *placement*, never its matrix or CSS `transform`, so a translate-only cell keeps its snapped box. `drawnHalfExtents` is the drawn tile's bounding box at rest; `maxSpill` (how far any drawable reaches past its cell, translation included, which culling widens by) and the keep-out mask both read it. |
| `occlusion.ts` | **The keep-out mask.** Measured rects → one byte per cell, on the lattice the substrate paints. The test is the **drawn tile at rest** (its bounding box after the generated scale, rotation and translation), not the lattice cell — since 0.8.0; the header says why the old rule went. `drawnTiles` is its per-grid input. `stableMask` keeps an unchanged mask's identity, which is what makes a resize touch nothing. |
| `space.ts` | Client → render space, including an ancestor's CSS zoom. Moved here from the editor's `paint.ts` when the tracker became its second caller (**R1**). |
| `measure.ts` | **One scheduler for the page** (an `avoid` selector resolves in `scopeOf(box)`: the nearest ancestor the package did not add, skipping `data-tileset-wrapper`): one `ResizeObserver` (flushed inside its own callback, so geometry and mask land in the frame that caused them), one `MutationObserver` and `document.fonts` (batched to one `requestAnimationFrame`), one `IntersectionObserver` (off-screen tilesets skip their reads). Reads every tracker before writing any. **This is ADR-006's concession, extended** — `07` **R5** says the renderer never measures, and with `options.avoid` it now measures other elements too. |
| `images.ts` | Decoded bitmaps for the canvas substrate. |
| `provider.ts` | Resolves `(tileId, assetId)` → `Drawable`. Keyed on the **pair**, never on `assetId` alone. |

### Two substrates

`options.substrate: "canvas" | "dom"`, defaulting to `"canvas"`. There were three until 0.6.0 — see the end of this section.

**One geometry, two presentations.** Both compute the *same* uniform square cell —
`scaleFactor * cellSize * dpr`, quantised to one integer on both axes, so a cell is square by
construction and **R8**'s crop has nothing left to remove. `coverRect` and `object-fit: cover` are
unchanged and still crop; against a square destination they crop by nothing. The substrates differ
only in where the quantisation residual goes, which is a property of the *geometry* and not of the
painter — every substrate faces it.

They differ in **which way the cell is quantised**, and that is the one thing that is not
shared. `"canvas"` reads `uniformGeometry`, which takes `round`: the presentation cancels
the quantisation exactly, so what is left to minimise is the residual's *magnitude*. `"dom"` reads
`domGeometry`, which takes `ceil` — see its bullet.

- **canvas** — the raster is exactly `columns * cellDev` device px (since 0.6.0, the *visible*
  columns' worth — `canvasPresentation`), so the canvas *is* the grid: no
  origin to round, no box to centre in. It is then presented at the **ideal fractional** width, which
  turns the whole residual into one isotropic resample of a single bitmap, where no internal edge
  exists to seam. **The choice for proportion**, and the default. It is also the only substrate that
  can promise seamlessness structurally rather than carefully — adjacent tiles are neighbouring
  pixels of one bitmap, so no host-page CSS can open a boundary. It requires assets carrying at least
  as many pixels as the largest cell they are drawn into.
- **dom** — one `<img>` per cell, from `domGeometry`'s cell. **The choice for interactivity**,
  because a canvas is one element and cannot be hit-tested per cell, and it is what SSR emits: before
  measurement it places cells by percentage, so the initial HTML carries complete geometry. Its cost
  is that the residual goes to the *box*: the grid does not fit it exactly, so the tileset does not
  start on exactly the right cell. The full-bleed case — exact box, every column present — is served
  by no substrate here.

  **Hit-testing is the browser's, and it hits the drawn tile.** Each `.cell` is placed by margin
  (translation included) and carries its scale and rotation as a CSS `transform`, and browser
  hit-testing follows both — so the hit area is the tile where it is drawn, overlaps resolve by
  document order (which is paint order, **R10**), and a masked cell takes no hits. `data-x`/`data-y`
  say which cell was hit. **The hit area is the rest pose:** a hover effect belongs on the `<img>`
  inside the cell, never on `.cell`, or the hit area moves under the pointer.

  **What it does guarantee is the direction of the misfit, on the axis the host owns.** Its cell is
  `ceil(idealCell)`, so the grid always covers its box horizontally and **R9** clips the overhang: the
  outer columns are cut, by an amount that varies with width, and no gutter of page backdrop can open
  at the sides. `round` left the residual's sign free, and about half of all widths guttered instead —
  up to 19 device px down each side of a zero-bleed design, which is what made this substrate look
  like it was padding the grid at some widths and cutting it at others. Fixing the sign doubles the
  worst-case side cut, and that trade is the reason `domGeometry` is a second function rather than a
  change to the shared one.

  **Vertically it cuts nothing, because that box is the component's.** After measurement the box drops
  its declared ratio and takes its height from `domGeometry.gridHeightDev` — the last horizontal edge,
  the same expression the cells are placed by — through one in-flow child, exactly as the canvas
  wrapper takes its height from its canvas. Declaring `naturalRatio` while the grid was quantised put
  the *whole* vertical residual on the bottom edge (the grid is top-anchored, so unlike the horizontal
  one it is not split between two edges), which shaved up to `rows` device px off the bottom row. The
  box is now up to `rows` device px taller than `naturalHeight`, which **S8** makes a default rather
  than a constraint; a host that overrides the height gets **R9** back by its own choice.

  **`options.overflow: "visible"` gives the clip up (0.8.0).** The box keeps its size and stops
  clipping, so a translated tile past the edge shows whole, along with the side bleed and the columns
  culling builds outside the box for spill. The host's own ancestors become the clip, if any. DOM only:
  `optionErrors` rejects it with `"canvas"`, which cannot paint outside its bitmap.

The default is `"canvas"` because of who a wrong default hurts: a consumer needing SSR knows it at
build time, where a consumer silently given `"dom"` gets a fit that is off by a cell, attributed to anything but the
tileset (`DECISIONS.md` D41).

**Everything added in 0.6.0 works on both**, and that was the condition for keeping two: fixed
sizing and alignment are geometry, so both substrates read them from the same functions, and the
keep-out mask is applied when painting — the canvas skips a masked cell, the DOM hides it with
`data-masked`. Canvas masking was admitted on one condition, that it never shows a frame of tiles
over the text while a page resizes; `apps/demo`'s Hosting fixture was driven through 120 frames of
continuous resize at DPR 1 and 2 on both substrates and found none.

**`"svg"` was removed in 0.6.0.** One inline `<svg>` under a single `viewBox`: no per-cell layout
rounding, nothing measured, the most SSR-complete of the three — and **+52%** backdrop leak, a
hairline at every shared edge in a flat field. It was never going to be the default, and sizing,
alignment and masking would each have had to be built a third time for it; leaving it behind at a
lower feature level would have made "which options work on which substrate" a question for every
user. `SUBPIXEL-GEOMETRY.md` keeps its measurements.



**Overlays read `cellPlacementPercent`, not `uniform.ts`.** Under the canvas presentation the scale
exactly cancels the quantisation, so a cell lands at `originX + k * s * cellSize` — the ideal
fractional geometry. That is why the editor's two overlays reverted from the snapped edges they read
under ADR-006, and `uniform.test.ts` asserts the identity so the claim is checked rather than
believed.

`SUBPIXEL-GEOMETRY.md` is the investigation record and carries the reasoning, the fifteen attempts,
and the two laws worth knowing before touching any of this: the residual is geometry rather than
paint, and apparent crispness of a curve goes as `1 / cellDev` rather than as the asset-to-cell
ratio. Read it before changing `uniform.ts`, a crop policy, or the substrate default — several
plausible-looking fixes there are measured dead ends, and four of them were confident claims about
browser mechanisms that turned out to be false.

### Shapes, rules, and decorations as the zero-bleed corner

`shape.ts` exists because `rows`/`columns` are `TilesetConfig` fields and `cellSize`/
`referenceWidth` are `Layout` fields, so "the same design at another size" was a different file —
and a page with a dozen small tile blocks in its margins then carried a dozen copies of one `tiles`
array. The data model was already size-independent everywhere except the two `coordinateBound`
Selections; the size was simply not separable from the thing being shared. `reshape` separates it.

**A responsive rule is a reshape with a width condition**, so rules add no concept. The file's
rules (schema v3 and later) or the host's (`options.responsive`, which replace them) cascade as CSS does;
`<Tileset>` resolves them against the render box's measured width, never the viewport. What a
crossing costs is in `breakpoints.ts`'s header: nothing inside a band, geometry only for a density
change, one cached `generate()` per new `(rows, columns)`. Before measurement the box's height comes
from `reservationCss`, a container query per band on a wrapper that exists only when rules do.

**Decorations are one preset of it** — `bleed: 0, yOffset: 0` — and land on an exact case.
A decoration draws through a **window** (`window.ts`): one picture generated at the max size, of
which the frame shows `rows × columns` whole tiles at the anchor. The model reshapes the file to
the window, so `referenceWidth = columns * cellSize` for the frame's cell and `yOffset = 0`, so `originX` is 0, `s` is 1 and `presentScale` is 1 at
integer DPR: the quantisation residual is *zero* rather than minimised, and the full-bleed case
`ARCHITECTURE.md` says "is served by no substrate here" is served here by there being no bleed to
fit. That is a property of the derivation and is asserted in `shape.test.ts`, not assumed.

**CSS owns the area, the package owns whole tiles.** The box's size on a fill axis, and the tile
size through `--tile-size`, come from the host's own CSS, so the host's `@media` and `@container`
rules do what `options.responsive` does for a page tileset; a decoration refuses `responsive`
(and `sizing: "fixed"`) in development and ignores them in production. An axis with less room than
its tiles shows fewer whole tiles instead of shrinking them, or, under `edges: "cut"`, one more tile
cut by the box's edge. The probe and the frame are both `position: absolute`, so a count derived
from the room never feeds back into it (`room.ts`).

Variation between two spots is the **`seed` prop**, which already existed. Nothing in
`shape.ts` touches a salt.

## `apps/editor/src` — the editor

State is the file itself. There is no second document model (**E3**).

| Module | What |
| --- | --- |
| `session.svelte.ts` | The live `$state` document and **the only write path**. `file` is readable but not assignable; `apply()` is the only mutator, so **E5** is structural rather than a rule to remember. Undo lands inside `apply()`. |
| `document.ts` | Every transition — `TilesetFile → TilesetFile`. Includes `moveOperation`. |
| `history.ts` | Whole-file snapshots (**E6**). No inverse operations, because there is nothing beside the file to roll back. |
| `draft.svelte.ts` / `drafting.svelte.ts` | The create/edit-operation draft. Split for a tooling reason — see below. |
| `assets.ts` | The editor's asset store and its provider. Blobs plus object URLs, held in the tab; `keep.ts` is what carries them across a reload. |
| `adopt.ts` | Swapping a prepared document in, once `prepareArchive` (`import.ts`) says it is `ready`. Import, a template and the reopening after a reload all go through it, and each starts a fresh history. |
| `starters.ts` / `starters-client.ts` | Templates and the Tile gallery's pictures, listed in `public/starters.json`. `starters.ts` is the pure half (manifest shape, parser, fetch passed in); `starters-client.ts` binds the real `fetch` and base URL. |
| `lib/tiles/gallery.ts` | The Tile gallery's logic: picks from the starters and from My tiles, into one new group or an existing one. |
| `browser-db.ts` | The editor's one IndexedDB database, shared by `my-tiles.ts` and `keep.ts`. |
| `my-tiles.ts` | My tiles: the author's gallery uploads, kept across reloads. |
| `keep.ts` / `keeping.svelte.ts` | Keeping the open tileset and its pictures across reloads. `keep.ts` holds the rules and is tested; `keeping.svelte.ts` holds the store, the save timer and the rune. Undo starts empty after a reload. |
| `tour.ts` | The tour's model: its steps (text in `DESIGN_SYSTEM.md` § "Onboarding: the tour"), where it is, and whether it has been seen. The steps walk the sidebar top to bottom. On a first visit, steps 4 to 10 rebuild Mosaic one operation at a time (`mosaicOperations` guards it, `runFor` falls back to a replay). The Grid & size step holds its section open (`hold`: the tour closes only what it opened). `lib/Tour.svelte` draws it. |
| `tour-layout.ts` | Where the tour draws: the cut-outs (a stacked build step cuts out the picture alone, `cutsAlone`), the holes in the scrim, the scroll to a target, the room a ring needs at the window's edge, the bubble's place. Pure; `Tour.svelte` measures and passes numbers in. |
| `tour-preview.svelte.ts` | What the tour asks of the editor behind it on each step. How many operations the preview draws while it rebuilds Mosaic (steps 4 to 10), or `null` for all: `App.svelte`'s `shown` reads it through `stagedFile` (`tour.ts`), and only the picture is staged, so the file, undo and the export never see it. And the section it holds open (Grid & size, on its step), which `GridSection` reads. `Tour.svelte` writes both. |
| `shell.ts` / `shell.svelte.ts` | The order the shell's two regions take in the document: sidebar then preview in two columns, preview then sidebar stacked (below 40rem, where a phone pins the picture over the controls). Document order is Tab order, so it has to change with the layout; `App.svelte` draws the regions through a keyed `{#each}` over `regionOrder`. The order waits while a modal dialog is open in the shell (`stackedNext`): moving an open dialog's ancestor drops it from the top layer. `shell.ts` is the pure half; `shell.svelte.ts` follows `matchMedia`. |
| `first-visit.ts` | The first visit: Mosaic opens before the editor mounts (`FIRST_VISIT_TEMPLATE`), then the tour runs over it. |
| `export.ts` / `download.ts` / `import.ts` | `tileset.json` plus an asset folder, as a zip (**E14**), and its inverse. Import matches assets by reading `meta.src` back, never by parsing a path. |
| `export-next.ts` | The window after a zip export (B-030): the prompt for a coding agent it shows and copies (`agentPrompt`, which sends the agent to the docs' page for agents, `guides/agents.md`), and its "Don't show again" flag, kept the way the tour's seen flag is. |
| `links.ts` | The product's name as the editor shows it, the Help menu's links (Docs, GitHub, npm) and version line, and the addresses of the docs (the front page, the getting-started guide, its "No build step" section, the page for agents), which are site-relative because the docs are built into the editor's site under `/docs` (`scripts/build-site.mjs`). `onOrigin` makes one a full address for the post-export prompt, which is pasted outside the page. One place for each address. |
| `site.ts` | The origin the built editor is served from, from the host's build variables, so the link-preview tags in `index.html` are absolute. `vite.config.ts` calls it; it has no imports. |
| `layers.ts` | Selection layers as the editor reads them (B-033): a layer's painted `cells`, and the layer types joined for a notice. Every question about "the painted cells" asks it of every layer. |
| `orphans.ts` | The destructive re-derive: at-risk before, orphaned after (**E12**). |
| `reseed.ts` / `seed.ts` | Seed, both salts, the load flags, and the memorable seed generator. |
| `paint.ts` | The `cellList` brush and client → render-space conversion. |
| `reference.ts` | Reference-image geometry. A **viewing control** — writes no field, joins no export. |
| `derive.ts` | The one derivation in editor code: `columns = ceil(referenceWidth / cellSize)`. |
| `lib/preview/visibility.ts` | Hidden operations (B-012). View state only, never a field of the file: the preview and Export image draw `withoutHidden(…)`; advisories, the `.json` export and undo read the saved file. |
| `lib/ui/reveal.ts` | How far to scroll so a section the user just opened can be seen (B-020, B-027), without its header leaving the top of the view. |
| `controls/affordance.ts` | `ParamSpec` → control. Total by construction (**E9**). |

Components live in `lib/` and `controls/`. `App.svelte` holds the shell and the shadow config
the overlay resolves against.

### Why `draft.svelte.ts` and `drafting.svelte.ts` are separate

Not a design preference — a tooling constraint. `apps/editor/vitest.config.ts` drops the
Svelte plugin deliberately: Vitest 2 bundles Vite 5 and the plugin needs Vite 8, so a module
holding a rune cannot be imported by a test. `drafting.svelte.ts` holds the `$state`;
`draft.svelte.ts` holds the logic and is therefore testable. **`.svelte` components cannot be
unit-tested at all**, which is why logic is pulled into plain `.ts` wherever it matters.

## Testing

Test files are all Vitest. They assert **properties**, never fixed expected values — the five
vector tables of `05` §11 and `07` §11.3 do not exist yet. Do not mistake `geometry.test.ts`
or `hash.test.ts` for them; see `spec/FREEZE.md` before generating any.

About half the invariants have no test at all, and some of those never will — an invariant
that constrains how decisions get made cannot be asserted by a running program.
`spec/INVARIANTS.md` is the census that keeps *untestable* and *absent* distinguishable.

**The renderer is tested below its wrappers.** `.svelte` components cannot be unit-tested here
(Vitest 2 bundles Vite 5; the Svelte plugin needs Vite 8), which is why the Svelte components are
thin. `model.test.ts` runs in node; `renderer.test.ts`, `decoration.test.ts`, `styles.test.ts` and
`placeholder.test.ts` run under happy-dom with the measurement faked. The wrappers and the drawn
picture are covered outside Vitest, by `apps/demo`:

- `svelte-check`;
- the screenshot harness (`pnpm --filter @vit-foundation/tileset-demo shots:capture <dir>`, then
  `shots:diff`): 32 captures of both substrates, fluid and fixed, `avoid` on and off, fractional
  cell sizes, DPR 1 and 2, compared to a git-ignored baseline at 0 px;
- `scripts/ssr.mjs`: the server HTML reserves a pinned height per case, and hydration leaves one
  measured box and logs nothing.

`pnpm citations` resolves every `§`, invariant, ADR and decision id cited in source against
the documents. It exists because a renumbered section silently redirects a citation that still
parses and still reads plausibly (`spec/CONVENTIONS.md` §11.4).
