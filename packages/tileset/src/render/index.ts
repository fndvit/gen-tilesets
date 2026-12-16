/**
 * `@vit-foundation/gen-tilesets/render` — the renderer's public surface.
 *
 * **Invariant S10** — `cellBox` and `cellAt` are exported pure functions,
 * independent of the component. The component computes placement from them, and
 * `09` draws every overlay from them. Neither reimplements the arithmetic
 * (`07` **R1**).
 */

export {
  alignFraction,
  cellAt,
  cellBox,
  cellCentre,
  cellPlacementAffine,
  cellPlacementPercent,
  cssLength,
  gridWidth,
  latticeRange,
  naturalHeight,
  naturalRatio,
  originX,
  originY,
  scaleFactor,
  visibleColumns,
  type Affine,
  type AlignX,
  type AlignY,
  type CellBox,
  type CellPlacement,
  type CellPlacementAffine,
  type CellRange,
  type GridGeometry,
  type Lattice,
  type Sizing,
} from "./geometry.js";

/**
 * `<Tileset>`'s one settings object. `TilesetOptions` documents every field and
 * its default; `resolveOptions` is the only place a default is written, and
 * `optionErrors` is the separate check the component runs in a development build.
 */
export {
  DEFAULT_OPTIONS,
  LEGACY_PROPS,
  legacyPropErrors,
  normalizeTargets,
  optionErrors,
  resolveOptions,
  sameTargets,
  type AvoidTargets,
  type NormalizedTargets,
  type ResolvedOptions,
  effectiveRules,
  renderOverride,
  type HostRule,
  type Overflow,
  type Substrate,
  type TilesetOptions,
} from "./options.js";

/**
 * What `<Tileset>` does with responsive rules, as pure functions: the height it
 * reserves before measurement, per band. Exported for a host rendering its own
 * shell around a tileset, and so the claim is checkable without a component.
 */
export { reservationCss } from "./breakpoints.js";

/**
 * Client coordinates to render space — `07` §8.2's caller work, done once. The
 * editor's brush and the keep-out tracker both convert through this (**R1**).
 */
export {
  metricsOf,
  rectToRenderSpace,
  toRenderSpace,
  type BoxMetrics,
  type RenderRect,
} from "./space.js";

/**
 * The keep-out mask, as pure functions — what `options.avoid` computes, exported
 * so a host drawing its own overlay can show exactly which cells are hidden.
 */
export { occlusionMask, sameMask, stableMask, type OcclusionMask } from "./occlusion.js";

/**
 * `refresh()` re-measures every tileset on the page on the next frame: the host's
 * handle for a keep-out element moved by a CSS animation, which the tracker
 * cannot see. `track` is the tracker itself, for a host that wants a keep-out
 * measurement without a `<Tileset>`.
 */
export { refresh, track, type Measurement } from "./measure.js";

export {
  applyMatrix,
  cssTransform,
  drawnHalfExtents,
  isIdentityTransform,
  maxSpill,
  sincos,
  transformMatrix,
  translationDev,
  type Matrix,
  type TransformAttributes,
  type Translation,
} from "./transform.js";

export { coverRect, snap } from "./edges.js";

/**
 * The uniform square cell — `SUBPIXEL-GEOMETRY.md`, *The recommendation*.
 *
 * This is the geometry the `"canvas"` substrate draws from, and it is
 * exported for the same reason `cellBox` is (**S10**, **R1**): a host that needs
 * to know what was actually rasterised — a tool sizing an export, a diagnostic
 * reporting the residual — must read the one implementation rather than restate it.
 *
 * **`domGeometry` is the same ideal cell quantised the other way**, and it is what
 * the `"dom"` substrate places cells with. It rounds the cell *up*, because that
 * substrate has already given the residual to the box and so can only feel the
 * residual's sign: `round` gutters at about half of all widths, and `ceil` cannot.
 * Its comment carries the measurements and the cost.
 *
 * **An overlay wants `cellPlacementPercent`, not either of these.** Under the
 * canvas substrate the presentation scale exactly cancels the quantisation, so a
 * cell lands at `originX + k * s * cellSize` — the ideal fractional geometry. See
 * `uniform.ts` and the two editor overlays.
 */
export {
  canvasPresentation,
  domGeometry,
  domLattice,
  uniformDrawList,
  uniformGeometry,
  type CanvasPresentation,
  type DomGeometry,
  type UniformGeometry,
  type UniformItem,
} from "./uniform.js";

/**
 * The two asset rules, as checks. `<Tileset>` runs these in a development build;
 * a host that wants to surface them in its own UI (the editor freezes intrinsic
 * dimensions at attach, **E13**, so it has what it needs) can call them directly.
 */
export { assetTooSmall, cellTooSmall, SOFT_CELL_DEV, WarnOnce } from "./warn.js";

/**
 * The natural-size rule both substrates apply to a loaded picture, exported so
 * the editor refuses at attach exactly what the renderer refuses at draw.
 */
export { NO_NATURAL_SIZE, requireNaturalSize, type Probe } from "./images.js";

export {
  assetKey,
  defaultProvider,
  parseAssetKey,
  prefixedProvider,
  type AssetProvider,
  type AssetRef,
  type Drawable,
} from "./provider.js";

/**
 * The renderer itself — what `<Tileset>` and `<TileDecoration>` wrap, for a host
 * with no Svelte (Observable, plain HTML, another framework). `new
 * TilesetRenderer(host, { file, options })` draws into `host`; `update()` takes
 * any change; `destroy()` removes everything it added.
 *
 * The styles are injected at mount when they do not already reach the box, so
 * linking `@vit-foundation/gen-tilesets/tileset.css` is optional. `injectStyles` and
 * `TILESET_CSS` are here for a host that wants them in place before the first
 * mount (a shadow root, a server-rendered shell).
 *
 * `TilesetModel`, the placeholder helpers and the box-style functions stay
 * unexported on purpose: they are the wrappers' plumbing, and exporting them
 * would freeze code that is still being reshaped.
 */
export { TilesetRenderer, type TilesetRendererInit, type TilesetRendererInputs } from "./renderer.js";
export {
  TileDecorationRenderer,
  type TileDecorationInit,
  type TileDecorationInputs,
} from "./decoration.js";
/**
 * One axis of a decoration: a whole number of tiles, or `"fill"` (decoration
 * sizing, Block 4). Exported so a host can type a value it builds. `Anchor` and
 * `Edges`, the other placement words, are the engine's and are exported from
 * the root.
 */
export type { Axis } from "./window.js";
/**
 * The two rules a tool that hosts a decoration may need to state beside it
 * (decoration sizing, Block 5): how many whole tiles show on an axis, and the
 * zero-room development error. The editor's Placement view shows the count in
 * its readout and the error as a notice in place, where a dev error raised to
 * the console would go unseen. Exported rather than copied so there is one
 * statement of each; pure, with no DOM, so exporting freezes no plumbing.
 */
export { visibleCount } from "./window.js";
export { roomErrors } from "./decoration.js";
export { injectStyles, TILESET_CSS } from "./styles.js";

/**
 * A tileset as a PNG at a chosen width and density, with no element on the page
 * (0.11.0). It draws with the live canvas's tile loop, and rejects naming every
 * picture that failed. `imageSize` is the PNG's size from the same model, for a
 * host that shows it before exporting.
 */
export { imageSize, renderImage, type ImageOptions, type ImageSize } from "./image.js";
