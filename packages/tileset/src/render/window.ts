/**
 * The window — a decoration generated once at its largest size, shown as the
 * part of that picture its room and anchor allow (`docs/plans/decoration-sizing.md`
 * §3, §4).
 *
 * **Why a window.** Tile choice is positional (`hash.ts`), but two pieces of the
 * engine depend on grid size: `gradient` normalises over its extent and
 * `everyNth` counts over `ctx.columns`. A decoration regenerated at each size
 * (what `GridCache` in `./breakpoints.ts` does for the page tileset) shows
 * a different pattern at each size, and resizing reshuffles tiles already on
 * screen. Generating at `maxRows × maxColumns` and slicing makes the pattern a
 * property of the max size alone: resizing reveals or hides whole tiles on the
 * side away from the anchor, and the visible ones never change.
 *
 * Pure plain functions with no DOM, so a test can import them (CLAUDE.md). Not
 * exported from `render/index.ts` yet: like the model helpers, this is plumbing
 * until the public surface is decided (decoration sizing, Block 4).
 */

import { generate } from "../generate.js";
import { shapeFieldProblem } from "../shape.js";
import type { Grid, TileState, TilesetConfig } from "../types.js";

/** The corner a decoration is pinned to; it grows away from both of its sides (§4). */
export type Anchor = "top-left" | "top-right" | "bottom-left" | "bottom-right";

/** Every {@link Anchor}, for checking a value that arrived without types. */
export const ANCHORS: readonly Anchor[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

/** One axis of a placement: an intrinsic count of tiles, or "fill the container" (§4). */
export type Axis = number | "fill";

/**
 * The largest `maxRows` / `maxColumns` a placement may ask for.
 *
 * Set from the Block 0 measurement (§11.3): `generate()` is linear in cells, about
 * 2.8 µs per cell for an 8-operation style on an M2 Pro, so 64 × 64 is ~11 ms —
 * once per (style, seed, max size), never on resize. The cap exists because `max*`
 * on a fill axis is a promise about generation cost; without one, `maxColumns:
 * 10000` would be a page-load stall that looks like a valid placement.
 */
export const MAX_AXIS = 64;

/** Which cells of the max-size picture show, in cell units. Half-open. */
export interface WindowRect {
  x: number;
  y: number;
  rows: number;
  columns: number;
}

/**
 * Slack added to the room before flooring it into a tile count, in CSS px.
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
 */
export const ROOM_SLACK_PX = 0.05;

/**
 * How many whole tiles show on one axis (§3 "whole tiles only", §5).
 *
 * - An intrinsic axis is laid out at `n × cellSize`, but `max-width: 100%` can
 *   give it less room; then the tiles furthest from the anchor are hidden,
 *   whole, rather than scaled down (§5, replacing B-042(b)'s silent shrink).
 * - A fill axis shows as many whole tiles as fit, up to `max`.
 *
 * Never below 0. Zero room is not an error **here**: whether it is a
 * development error depends on what the host laid out, which is the renderer's
 * to judge (Block 2, §5).
 */
export function visibleCount(axis: Axis, max: number, roomPx: number, cellSize: number): number {
  // An intrinsic count is capped by `max` too: the picture is `max` wide, and a
  // window wider than it would read cells that do not exist. `placementErrors`
  // reports `n > max` in development; this keeps production in bounds.
  const cap = Math.floor(axis === "fill" ? max : Math.min(axis, max));
  if (!(cap > 0) || !(roomPx > 0) || !(cellSize > 0)) return 0;
  if (roomPx === Infinity) return cap;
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
}

/**
 * What is wrong with a placement's axes, as messages. Never throws, never
 * coerces (CLAUDE.md "`generate()` trusts its input"; `migrate()`/`validate()`).
 *
 * Per axis: a fill axis needs its `max*`; each `max*` is an integer in
 * `1..MAX_AXIS`; an intrinsic count is a legal `rows`/`columns`
 * (`shapeFieldProblem`, the one statement of that domain), at most `MAX_AXIS`,
 * and not above a `max*` given beside it. And the anchor, if given, is one of
 * {@link ANCHORS}.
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
          `\`${name}: "fill"\` needs \`${maxName}\`: the picture is generated once at that size and shown as a window.`,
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
