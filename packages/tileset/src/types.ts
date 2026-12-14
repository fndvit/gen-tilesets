/**
 * The nouns. Key names are `06-config-schema.md` §3, §5, §6, §7, §8 verbatim;
 * `TileState` is `03-domain-model.md` §6.
 *
 * Terminology is fixed (`CONVENTIONS.md` §10.1): `TileState` not `CellState`, `Tile` not
 * `TileType`, `TileAsset` not `Variant`.
 */

/** An integer in `[0, 2^32)`. Narrowed from `number` by `06` §5.2, **C9**. */
export type Uint32 = number;

/** `[A-Za-z0-9_-]+`, unique within its scope — `06` §5.3, **C10**. */
export type Identifier = string;

// ---------------------------------------------------------------------------
// Attributes and Targets
// ---------------------------------------------------------------------------

/**
 * The attribute set. Closed by `03` **D7** — an addition is a schema change, not
 * a registration.
 *
 * `scale` arrived by that route in ADR-005 and carried `schemaVersion` to 2. It
 * is uniform and **composes with** the two axes rather than replacing them:
 * `S(scaleX · scale, scaleY · scale)`.
 *
 * `translateX` and `translateY` arrived by the same route in 0.8.0 and carried
 * `schemaVersion` to 4. They move the drawn tile off its home cell, in **cell
 * units** and grid axes — see {@link TileState.translateX}.
 */
export type AttributeName =
  | "scale"
  | "scaleX"
  | "scaleY"
  | "rotation"
  | "opacity"
  | "translateX"
  | "translateY";

/** `06` §7. The attributes plus the structural `tileId`. Closed by `05` §4.2. */
export type TargetName = "tileId" | AttributeName;

/** `04` §7.2. Two Target types, and only two — see `03` §5.4's note. */
export type TargetType = "numeric" | "tile";

// ---------------------------------------------------------------------------
// TileState — `02` §8, `03` §6
// ---------------------------------------------------------------------------

/**
 * The resolved state occupying a Cell. Plain serializable data: no DOM nodes,
 * no asset references, no functions (`02` §8).
 *
 * `assetId` is written only by the resolution step of `02` §9 — no Operation
 * can target it (`03` **D9**).
 */
export interface TileState {
  tileId: string | null;
  assetId: string | null;
  /** Uniform, multiplied into both axes at render — ADR-005, `07` §10.1. */
  scale: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  opacity: number;
  /**
   * How far the drawn tile is moved off its home cell, in **cells** — `1` is one
   * cell side, whatever the cell's size in pixels. Grid axes, `y` increasing
   * downward (`02` §5), applied *after* scale and rotation: the tile turns about
   * its own centre and the result moves. Per-cell scale does not multiply it.
   *
   * Cell units because the engine never sees a pixel (`02` §4.2): a design-px
   * value would make the renderer read `cellSize` to interpret an attribute, and
   * would change meaning whenever a responsive rule changed `cellSize`.
   *
   * **Not `Layout.yOffset`'s sign.** That shifts the whole grid *up* for a
   * positive value; this moves one tile *down*. The names differ on purpose.
   *
   * The cell stays where it is in every other sense — its Selection membership,
   * its hashes, its index, its paint order (`07` **R10**). Only the drawing moves.
   */
  translateX: number;
  translateY: number;
}

/**
 * `rows × columns` of `TileState`, flat and row-major.
 *
 * Row-major matches `07` **R10**'s paint order, so drawing is one pass. Kept as
 * plain data rather than a class because `02` §8 requires the engine's output to
 * be serializable — read it with {@link tileStateAt}.
 *
 * `02` §9's "cells may be evaluated in any order or in parallel" is unaffected:
 * the container fixes storage, not evaluation order.
 */
export interface Grid<T = TileState> {
  rows: number;
  columns: number;
  /** Length `rows * columns`. Index `y * columns + x`. */
  cells: T[];
}

/**
 * Grid-absolute lookup. Coordinates are never viewport-relative (`02` §5).
 * Out-of-range coordinates return `undefined` rather than wrapping.
 */
export function tileStateAt<T>(grid: Grid<T>, x: number, y: number): T | undefined {
  if (x < 0 || y < 0 || x >= grid.columns || y >= grid.rows) return undefined;
  return grid.cells[y * grid.columns + x];
}

// ---------------------------------------------------------------------------
// Tiles — `03` §3, §4; `06` §6
// ---------------------------------------------------------------------------

/**
 * One concrete drawable within a Tile family, plus the weight deciding how often
 * it is chosen.
 *
 * Carries no sprite data of any kind (`03` **D2**, `02` **G5**). Whatever it
 * needs to become a drawable lives in `meta`, which the engine never inspects.
 */
export interface TileAsset {
  id: Identifier;
  /** `>= 0`, finite. Zero means listed but never chosen (`03` §4.1). */
  weight: number;
  /** Renderer-facing, opaque to the engine. `06` **C4**'s sole strictness exception. */
  meta?: Record<string, unknown>;
}

/** A tile identifier / family. The unit the engine reasons about (`02` §3). */
export interface Tile {
  id: Identifier;
  /** Authoring only. Never affects generation output (`03` **D1**). */
  name: string;
  /** At least one (`03` §4.1). */
  assets: TileAsset[];
}

// ---------------------------------------------------------------------------
// Operations — `04` §3; `06` §7
// ---------------------------------------------------------------------------

/**
 * The recursive tagged shape of `04` §4.5. Parameters are spread siblings of
 * `type` because the registry knows the keys (`06` §7.1); `type` is reserved in
 * the parameter namespace.
 */
export interface Selection {
  type: string;
  [param: string]: unknown;
}

/**
 * A half-open rectangle of grid coordinates, in cell units — the same discipline
 * as `07` **R11**'s cell boxes and the `rect` Selection's own bounds.
 *
 * **What it is for.** A spanning Source normalizes over an extent rather than
 * over the grid, so that a gradient confined to a Selection sweeps its full
 * range inside it. A Selection declares its extent; `operationCtx` resolves it
 * once per Operation. See `EvalCtx.extent`.
 *
 * **It may lie outside the grid**, because `rect` may (`04` §4.2) and clamping it
 * would silently resize an author's rectangle. That is also what keeps **G2**:
 * an overhanging rect still sweeps its whole declared width, so its midpoint does
 * not drift by the bleed.
 */
export interface Extent {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Same shape, same reasoning — `06` §7.1. */
export interface Source {
  type: string;
  [param: string]: unknown;
}

/** A bare string, never a tagged object — `06` §7.2. No V1 Blend takes parameters. */
export type BlendName = string;

/** `04` §6.2. `min > max` is legal and reverses the map. */
export interface NumericMapping {
  range: [min: number, max: number];
  /** Absent means continuous, which is a meaning rather than a default (`06` §5.1). */
  steps?: number;
}

/** `04` §6.3. `tileId: null` is legal and means clear this cell. */
export interface PaletteEntry {
  tileId: Identifier | null;
  weight: number;
}

/** `04` §6.3. Entry order is authored and semantically significant (**O6**). */
export interface TileMapping {
  palette: PaletteEntry[];
}

/**
 * One slot, two shapes, no kind tag — the shape is discriminated by the
 * Operation's `target` (`06` §7.3, **C8**).
 */
export type Mapping = NumericMapping | TileMapping;

/**
 * One `(Selection, Source, Blend, Target)` unit plus the mapping `04` §6 adds.
 *
 * Read as a sentence: for the cells in `selection`, take a number from `source`,
 * interpret it through `mapping`, and combine it into `target` with `blend`.
 */
export interface Operation {
  /** Stable, generated. Never derived from stack position (`02` §6.3). */
  id: Identifier;
  /** `02` §6.4. Incrementing re-rolls this Operation's randomness and nothing else. */
  salt?: Uint32;
  /** `04` §8. Selects which seed this Operation hashes against (**O8**). */
  reseedOnLoad?: boolean;
  /**
   * The selection's **layers** (B-033, schema v6): the Operation affects every
   * cell any layer selects. At least one. **Always a list**, even of one — one
   * shape rather than "a Selection, or a union of them", so nothing downstream
   * has to ask which it holds (Pol, B-033).
   *
   * Order is not meaningful for *which* cells are selected, only for `random`
   * layers' hash channels, which are by position: layer 0 keeps the Operation's
   * own `opId:selection`, so a migrated v5 file draws byte-identically; layer
   * i >= 1 hashes on `opId:i:selection` (`selection.ts` `selectionPredicate`).
   */
  selection: Selection[];
  source: Source;
  target: TargetName;
  mapping: Mapping;
  blend: BlendName;
}

// ---------------------------------------------------------------------------
// The file — `06` §3, §5, §8
// ---------------------------------------------------------------------------

/**
 * The engine's first argument. Nothing in here, at any depth, is a pixel
 * measurement or any other input `02` §4.2 prohibits — the engine boundary is a
 * property of this shape, not of the caller's discipline (`06` **C1**).
 */
export interface TilesetConfig {
  rows: number;
  columns: number;
  /**
   * A caller instruction, and the only field the engine carries and never reads
   * (`02` §4.1). Required so a config renders standalone.
   */
  defaultSeed: string;
  /** `02` §6.4. Re-rolls variant distribution without disturbing any Operation. */
  assetSalt?: Uint32;
  /** `02` §6.7. Read by the engine to resolve the asset channel's effective seed. */
  reseedAssetsOnLoad?: boolean;
  /** May be empty — a fresh editor document (`06` §5). */
  tiles: Tile[];
  /** An array, and its order is the stack order of `02` §9. Never canonicalized. */
  operations: Operation[];
}

/** Design-space measurements, used only by the renderer. Never an engine input (`02` §7). */
export interface Layout {
  /** Design px. Cells are square. */
  cellSize: number;
  /** Design px. NOT `columns * cellSize` — the difference is the intentional bleed (`02` §7.2). */
  referenceWidth: number;
  /** Fraction of cell height, `[0, 1)`. Shifts the grid up, clipping row 0's top. */
  yOffset: number;
  /** Authoring metadata. Read by neither engine nor renderer (`02` §7.3, `06` §3.3). */
  horizontalAlignment: "column" | "gutter";
}

/**
 * Every overridable number of a tileset — `shape.ts`. Spans `config` (`rows`,
 * `columns`) and `layout` (the rest), because that is where the engine and the
 * renderer respectively read them; an override never has to know which.
 */
export interface Shape {
  /** Integer, `>= 1`. */
  rows: number;
  /** Integer, `>= 1`. */
  columns: number;
  /**
   * Design px per cell. Under `sizing: "fixed"` that is CSS px. Under `"fluid"`
   * only its ratio to the box is visible, so changing it alone changes nothing —
   * the density knob under fluid is `columns`.
   */
  cellSize: number;
  /**
   * How many columns overhang the box, in cells: `columns - referenceWidth /
   * cellSize`. Stands in for `referenceWidth` in every override, so changing
   * `columns` never means redoing that sum by hand — see `reshape`. `0` is a
   * grid that exactly fits its box; negative is a grid narrower than its box,
   * centred, which is legal in a file too.
   */
  bleed: number;
  /** Fraction of a cell, `[0, 1)`. Shifts the grid up, clipping row 0's top. */
  yOffset: number;
}

/**
 * A shape override with a width condition — `responsive.ts`.
 *
 * The width is the **render box's**, in CSS px, never the viewport's: a tileset in
 * a sidebar responds to the sidebar. Both bounds are inclusive, as in CSS
 * `(max-width: 500px)`. Every matching rule applies, in array order, and a later
 * rule wins field by field — the cascade CSS authors already know.
 */
export interface ResponsiveRule extends Partial<Shape> {
  minWidth?: number;
  maxWidth?: number;
}

/** The corner a decoration is pinned to; it grows away from both of its sides (decoration sizing §4). */
export type Anchor = "top-left" | "top-right" | "bottom-left" | "bottom-right";

/**
 * What a decoration does with room on an axis that is not a whole number of
 * tiles (decoration sizing §3, revised 2026-12-14).
 *
 * - `"whole"` (the default): only whole tiles show; the leftover, less than one
 *   tile, stays empty on the side away from the anchor.
 * - `"cut"`: one more tile is drawn on that side and the box's edge cuts it, so
 *   the box is filled to its edge, up to `max*` tiles.
 *
 * Either way nothing is drawn outside the decoration's box and nothing is
 * scaled: the cut is the box's `overflow: hidden`, not a smaller tile.
 */
export type Edges = "whole" | "cut";

/**
 * A decoration style's own defaults — the optional `decoration` block of a
 * `TilesetFile` (decoration sizing §6). A file is one style used by many
 * decorations; the designer knows the size it was drawn for, so the file can say
 * it once instead of every call site repeating it.
 *
 * **Defaults only.** Each field loses to the host's own input
 * (`TileDecorationInputs`), and `cellSize` loses to the host's `--tile-size`
 * too. `columns`/`rows` (a count or `"fill"`) are not here: whether an axis
 * fills depends on where the host puts the decoration, which the designer cannot
 * know. `render/decoration.ts`'s `effectivePlacement` is the one place the order
 * is resolved.
 *
 * Read by decorations only: `generate()` and `TilesetRenderer` ignore it, so a
 * file with the block draws as a page tileset exactly as one without.
 */
export interface DecorationDefaults {
  /** CSS px per tile when the host gives neither `cellSize` nor `--tile-size`. Beats `layout.cellSize`. */
  cellSize?: number | undefined;
  /** The picture's width, in tiles, on a **fill** axis the host gives no `maxColumns`. `1..MAX_AXIS`. */
  maxColumns?: number | undefined;
  /** The picture's height, in tiles, on a **fill** axis the host gives no `maxRows`. `1..MAX_AXIS`. */
  maxRows?: number | undefined;
  /** The corner, when the host gives none. */
  anchor?: Anchor | undefined;
  /** Whole tiles only, or fill the box and cut the far tile, when the host gives none ({@link Edges}). */
  edges?: Edges | undefined;
}

/** The only name in the package for the thing on disk (`06` §3). */
export interface TilesetFile {
  /**
   * Required. Absent or unknown is a load failure (`06` **C2**).
   *
   * **7 since B-041/B-042** (decoration sizing), which added the optional
   * `decoration` block; `migrate()`'s 6 -> 7 row has nothing to rewrite.
   * 6 was B-033's, which made `Operation.selection` a list of layers;
   * `migrate()`'s 5 -> 6 row wraps every older selection in a one-item list.
   * 5 was B-009's, which renamed the
   * `everyNth` Selection `rowColumn` and gave `everyNth` a row-major count;
   * `migrate()`'s 4 -> 5 row renames it in every older file. 4 was 0.8.0's, which added the `translateX`/`translateY`
   * attributes and so widened `Operation.target`. 3 was 0.7.0's, which added
   * `responsive`; 2 was ADR-005's, which added the `scale` attribute. Those
   * three steps have nothing to rewrite. An older engine rejects a newer file by
   * its version, which is what **C2** says an unknown version is.
   */
  schemaVersion: 7;
  /** Required, advisory, never validated against anything (`06` **C3**). */
  engineVersion: string;
  config: TilesetConfig;
  layout: Layout;
  /**
   * The designer's breakpoints: shape overrides by render-box width. Absent means
   * the file draws one shape at every width, as before 0.7.0.
   *
   * Shape only, never the design: a breakpoint that changed `tiles` or
   * `operations` would be a second design, which is a second file. A host's
   * `options.responsive` replaces these wholesale, and `reshape()` drops them.
   */
  responsive?: ResponsiveRule[];
  /**
   * Defaults for this file used as a decoration style ({@link DecorationDefaults}).
   * Absent means the built-in defaults. Unlike `responsive`, `reshape()` keeps it:
   * it says nothing about the shape a reshape replaces.
   */
  decoration?: DecorationDefaults | undefined;
}
