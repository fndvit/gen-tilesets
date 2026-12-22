/**
 * The window — a decoration generated once at its largest size, shown as the
 * part of that picture its room and anchor allow (`../gen-tileset-spec-archive/decoration-sizing/decoration-sizing.md`
 * §3, §4).
 *
 * **Why a window.** Tile choice is positional (`hash.ts`), but two pieces of the
 * engine depend on grid size: `gradient` normalises over its extent and
 * `everyNth` counts over `ctx.columns`. A decoration regenerated at each size
 * (what `GridCache` in `./breakpoints.ts` does for the page tileset) shows
 * a different pattern at each size, and resizing reshuffles tiles already on
 * screen. Generating at `maxRows × maxColumns` and slicing makes the pattern a
 * property of the max size alone: resizing reveals or hides tiles on the side
 * away from the anchor, and the visible ones never change.
 *
 * **Whole tiles, or a cut far edge** ({@link Edges}). How many tiles an axis
 * shows is decided in one place, {@link visibleCount}; everything after it — the
 * rect, the frame, the slice — works for any count. So `"cut"` is that one
 * function taking a ceiling instead of a floor: the frame is then up to a tile
 * larger than the box, pinned to the anchor, and the box's `overflow: hidden`
 * cuts the far tile. The picture and the tiles already on screen are the same
 * in both modes.
 *
 * Pure plain functions with no DOM, so a test can import them (CLAUDE.md). Only
 * the `Axis` type is public (`render/index.ts`, decided in Block 4): a host
 * types its props with it. The functions stay plumbing, like the model helpers,
 * so exporting them does not freeze code that is still being reshaped.
 */

import { generate } from "../generate.js";
import { ANCHORS, EDGES, MAX_AXIS, shapeFieldProblem } from "../shape.js";
import type { Anchor, Edges, Grid, TileState, TilesetConfig } from "../types.js";

// `Anchor`, `ANCHORS` and `MAX_AXIS` are the engine's (`../shape.ts` says why);
// re-exported so the renderer's code keeps one import for its placement words.
export { ANCHORS, EDGES, MAX_AXIS } from "../shape.js";
export type { Anchor, Edges } from "../types.js";

/** One axis of a placement: an intrinsic count of tiles, or "fill the container" (§4). */
export type Axis = number | "fill";

/** Which cells of the max-size picture show, in cell units. Half-open. */
export interface WindowRect {
  x: number;
  y: number;
  rows: number;
  columns: number;
}

/**
 * A window as the renderer draws it: the rect, and the frame's tile size in CSS
 * px. The model reshapes the drawn file at `cell` so that `s` is exactly 1 —
 * `TilesetModel`'s `#drawnFile` says why that has to be exact.
 *
 * A separate type rather than a field on `WindowRect`, because the tile size is
 * no part of *which cells show*: `WindowCache` slices by the rect alone, and a
 * `--tile-size` change must not reach it.
 */
export interface DrawnWindow extends WindowRect {
  cell: number;
}

/**
 * Slack between the room and a tile count, in CSS px: added before flooring it
 * (`"whole"`), taken away before taking its ceiling (`"cut"`).
 *
 * Layout widths are subpixel (`SUBPIXEL-GEOMETRY.md`): a box laid out at
 * `3 × 44 = 132px` measures `131.9886` at 110% zoom, because Chromium snaps
 * 145.2 device px to 1/64 steps, and `131.9965` at 90%. A bare `floor` would
 * then hide a whole tile the host gave room for. The error is in px, not cells,
 * so the slack is too: a fraction of a cell would be too small for small tiles'
 * neighbours and too large for big ones.
 *
 * 0.05 px is several 1/64 snaps, and well under one device pixel even at 3x
 * (0.33 CSS px), so a room genuinely a pixel short still loses its tile.
 * Rejected: 1e-6 of a cell (the first version), which covered float noise only
 * and lost a tile at ordinary zoom levels.
 *
 * Under `"cut"` the same error points the other way: a box laid out at exactly
 * 132px can measure `132.0035`, and a bare `ceil` would add a fourth tile of
 * which a sliver too thin to see is drawn. The slack is taken away, so only a
 * room more than 0.05 px past a whole tile gets the cut tile.
 */
export const ROOM_SLACK_PX = 0.05;

/**
 * How many tiles show on one axis (§3, §5): the whole tiles that fit, or under
 * `edges: "cut"` the tiles that cover the room, the last of them cut by the box.
 *
 * - An intrinsic axis is laid out at `n × cellSize`, but `max-width: 100%` can
 *   give it less room; then the tiles furthest from the anchor are hidden
 *   rather than scaled down (§5, replacing B-042(b)'s silent shrink) — whole
 *   ones, or all but the one the box's edge cuts.
 * - A fill axis shows as many tiles as fit (or cover), up to `max`. Past
 *   `max × cellSize` the far side stays empty in both modes: `max` is the size
 *   of the picture, and there is nothing beyond it to show.
 *
 * `"cut"` applies to every axis alike (Pol, 2026-12-14): it means "fill the box
 * to its edge", and a squeezed intrinsic axis has an edge as much as a fill one.
 *
 * Never below 0. Zero room is not an error **here**: whether it is a
 * development error depends on what the host laid out, which is the renderer's
 * to judge (Block 2, §5).
 */
export function visibleCount(
  axis: Axis,
  max: number,
  roomPx: number,
  cellSize: number,
  edges: Edges = "whole",
): number {
  // An intrinsic count is capped by `max` too: the picture is `max` wide, and a
  // window wider than it would read cells that do not exist. `placementErrors`
  // reports `n > max` in development; this keeps production in bounds.
  const cap = Math.floor(axis === "fill" ? max : Math.min(axis, max));
  if (!(cap > 0) || !(roomPx > 0) || !(cellSize > 0)) return 0;
  if (roomPx === Infinity) return cap;
  if (edges === "cut") {
    // A room within the slack of zero is zero room, not a sliver of one tile.
    if (roomPx <= ROOM_SLACK_PX) return 0;
    return Math.min(cap, Math.ceil((roomPx - ROOM_SLACK_PX) / cellSize));
  }
  return Math.min(cap, Math.floor((roomPx + ROOM_SLACK_PX) / cellSize));
}

/**
 * The visible part of a `maxRows × maxColumns` picture for a window of
 * `rows × columns` pinned to `anchor`. A left anchor keeps column 0, a right
 * anchor keeps the last column; top and bottom do the same for rows.
 *
 * Counts are clamped to `0..max`, so the rect always lies inside the picture.
 * {@link visibleCount} already returns counts in range; the clamp is what makes
 * that a property of this function rather than of its caller.
 */
export function windowRect(
  maxRows: number,
  maxColumns: number,
  rows: number,
  columns: number,
  anchor: Anchor,
): WindowRect {
  const r = Math.max(0, Math.min(rows, maxRows));
  const c = Math.max(0, Math.min(columns, maxColumns));
  // Each corner named, so a misspelt anchor throws instead of quietly becoming
  // top-left (CLAUDE.md, "Failure is loud").
  let right: boolean;
  let bottom: boolean;
  switch (anchor) {
    case "top-left":
      [right, bottom] = [false, false];
      break;
    case "top-right":
      [right, bottom] = [true, false];
      break;
    case "bottom-left":
      [right, bottom] = [false, true];
      break;
    case "bottom-right":
      [right, bottom] = [true, true];
      break;
    default:
      throw new Error(`Unknown anchor ${JSON.stringify(anchor)} (${ANCHORS.join(", ")}).`);
  }
  return { x: right ? maxColumns - c : 0, y: bottom ? maxRows - r : 0, rows: r, columns: c };
}

/**
 * A copy of the cells `rect` covers, row-major (`types.ts` `Grid`). Cell objects
 * are shared with `grid`, not cloned: a `TileState` is never mutated after
 * `generate()` returns it.
 *
 * A rect covering the whole grid returns `grid` itself, so the commonest window
 * (room for everything) keeps the generated grid's identity at no cost.
 *
 * A rect outside the grid throws. Reading past a row would wrap into the next
 * one and hand back wrong cells with no sign of it; `tileStateAt` refuses to wrap
 * for the same reason.
 */
export function windowGrid(grid: Grid<TileState>, rect: WindowRect): Grid<TileState> {
  const { x, y, rows, columns } = rect;
  if (
    ![x, y, rows, columns].every(Number.isInteger) ||
    x < 0 ||
    y < 0 ||
    rows < 0 ||
    columns < 0 ||
    x + columns > grid.columns ||
    y + rows > grid.rows
  ) {
    throw new RangeError(
      `Window ${JSON.stringify(rect)} is not inside a ${grid.rows} x ${grid.columns} grid.`,
    );
  }
  if (rect.x === 0 && rect.y === 0 && rect.rows === grid.rows && rect.columns === grid.columns) {
    return grid;
  }
  const cells: TileState[] = [];
  for (let j = 0; j < rect.rows; j++) {
    const base = (rect.y + j) * grid.columns + rect.x;
    for (let i = 0; i < rect.columns; i++) cells.push(grid.cells[base + i]!);
  }
  return { rows: rect.rows, columns: rect.columns, cells };
}

/** The per-axis settings `placementErrors` checks; the same names the props will use. */
export interface Placement {
  rows: Axis;
  columns: Axis;
  maxRows?: number | undefined;
  maxColumns?: number | undefined;
  anchor?: Anchor | undefined;
  edges?: Edges | undefined;
}

/**
 * What is wrong with a placement's axes, as messages. Never throws, never
 * coerces (CLAUDE.md "`generate()` trusts its input"; `migrate()`/`validate()`).
 *
 * Per axis: a fill axis needs its `max*`; each `max*` is an integer in
 * `1..MAX_AXIS`; an intrinsic count is a legal `rows`/`columns`
 * (`shapeFieldProblem`, the one statement of that domain), at most `MAX_AXIS`,
 * and not above a `max*` given beside it. And the anchor and the edges, if
 * given, are one of {@link ANCHORS} and {@link EDGES}.
 *
 * The intrinsic count is checked **here** because nothing else sees it: the
 * renderer reshapes the style to the max size, so `reshapeErrors` checks
 * `max*`, not the count. Coordinate-bound operations are left to
 * `reshapeErrors`, which does see them, so they are not printed twice.
 */
export function placementErrors(p: Placement): string[] {
  const errors: string[] = [];
  const axis = (name: "rows" | "columns", maxName: "maxRows" | "maxColumns"): void => {
    const n = p[name];
    const max = p[maxName];
    if (max !== undefined && !(Number.isInteger(max) && max >= 1 && max <= MAX_AXIS)) {
      errors.push(`\`${maxName}\` must be an integer from 1 to ${MAX_AXIS} (got ${String(max)}).`);
      return;
    }
    if (n === "fill") {
      if (max === undefined) {
        errors.push(
          `\`${name}: "fill"\` needs \`${maxName}\`, here or in the style's \`decoration\` block: the picture is ` +
            "generated once at that size and shown as a window.",
        );
      }
      return;
    }
    const problem = shapeFieldProblem(name, n);
    if (problem !== null) {
      errors.push(`\`${name}\` must be a whole number of tiles or "fill": ${problem.message}.`);
    } else if (max !== undefined && n > max) {
      errors.push(`\`${name}\` (${n}) is larger than \`${maxName}\` (${max}).`);
    } else if (max === undefined && n > MAX_AXIS) {
      errors.push(`\`${name}\` must be at most ${MAX_AXIS} (got ${n}).`);
    }
  };
  axis("rows", "maxRows");
  axis("columns", "maxColumns");
  if (p.anchor !== undefined && !ANCHORS.includes(p.anchor)) {
    errors.push(`\`anchor\` must be one of ${ANCHORS.join(", ")} (got ${JSON.stringify(p.anchor)}).`);
  }
  if (p.edges !== undefined && !EDGES.includes(p.edges)) {
    errors.push(`\`edges\` must be one of ${EDGES.join(", ")} (got ${JSON.stringify(p.edges)}).`);
  }
  return errors;
}

/**
 * One generated grid per `(base, seed, loadSalt, maxRows × maxColumns)`, and one
 * slice of it per window rect.
 *
 * **Where this sits, and what was rejected.** A separate class beside
 * `GridCache` (`./breakpoints.ts`) rather than a `window` argument on it. `GridCache` is "one
 * grid per shape" for the page tileset's breakpoints, where a new shape is
 * supposed to be a new picture; this is "one picture, many views", where it must
 * not be. Folding both into one class would put a decoration concern on the page
 * tileset's path and make each cache's invariant harder to state.
 *
 * **S1 holds**: only the renderer's model calls this (wired in Block 2); it is
 * still `generate()` on a reshaped config, exactly as `GridCache` is.
 *
 * The max config follows `reshape`'s config rule (`../shape.ts`): the base itself
 * when the size already matches, otherwise the base with `rows`/`columns`
 * replaced and every other field shared by reference. So the same reasoning as
 * `GridCache`'s key applies: under one `(base, seed, loadSalt)` the max size is
 * the whole engine input that varies.
 *
 * Only the **last** slice is kept. Its job is that an unchanged rect returns the
 * same `Grid`, so paint does no work on a frame where nothing moved; a resize
 * that changes the rect does new paint work anyway, and re-slicing is cheaper
 * than that paint. Rejected: a map of every rect seen, which on a fill × fill
 * axis dragged in the editor grows to thousands of slices held until the seed
 * changes.
 */
export class WindowCache {
  #base: TilesetConfig | null = null;
  #seed = "";
  #loadSalt = 0;
  #maxRows = 0;
  #maxColumns = 0;
  #grid: Grid<TileState> | null = null;
  #rect: WindowRect | null = null;
  #slice: Grid<TileState> | null = null;
  /** How many times `generate()` has run. Read by tests, and by nothing else. */
  generations = 0;

  get(
    base: TilesetConfig,
    seed: string,
    loadSalt: number,
    maxRows: number,
    maxColumns: number,
    rect: WindowRect,
  ): Grid<TileState> {
    if (
      this.#grid === null ||
      base !== this.#base ||
      seed !== this.#seed ||
      loadSalt !== this.#loadSalt ||
      maxRows !== this.#maxRows ||
      maxColumns !== this.#maxColumns
    ) {
      const config =
        base.rows === maxRows && base.columns === maxColumns
          ? base
          : { ...base, rows: maxRows, columns: maxColumns };
      this.#grid = generate(config, seed, loadSalt);
      this.generations++;
      this.#rect = null;
      this.#slice = null;
      this.#base = base;
      this.#seed = seed;
      this.#loadSalt = loadSalt;
      this.#maxRows = maxRows;
      this.#maxColumns = maxColumns;
    }
    const last = this.#rect;
    if (
      this.#slice === null ||
      last === null ||
      last.x !== rect.x ||
      last.y !== rect.y ||
      last.rows !== rect.rows ||
      last.columns !== rect.columns
    ) {
      this.#slice = windowGrid(this.#grid, rect);
      this.#rect = { ...rect };
    }
    return this.#slice;
  }
}
