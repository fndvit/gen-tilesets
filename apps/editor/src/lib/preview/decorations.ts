/**
 * The preview's Decorations mode: the file drawn as a decoration style, through
 * the package's own `<TileDecoration>`: a Gallery of fixed shapes, and a
 * Placement the author sets up and resizes (decoration sizing §8).
 *
 * A file meant only for decorations used to be authored blind: the preview
 * drew it as a page tileset at a width, never at the 1×1, 3×2, 1×4 a host
 * places it at. This module is the arithmetic of that view; it holds no runes
 * so the tests can load it (`CLAUDE.md`, *Testing*). It writes nothing to the
 * file (**E11**): the Placement settings that are file defaults, the max, the
 * anchor and the edges, are edited by `document.ts` transitions through
 * `session.apply`, so they can be undone.
 */

import {
  coordinateBoundOperations,
  isCoordinateBound,
  reshapeErrors,
  type Edges,
  type Operation,
  type TilesetFile,
} from "@vit-foundation/gen-tilesets";
import { roomErrors, visibleCount, type Axis } from "@vit-foundation/gen-tilesets/render";
import { labelFor } from "../operations/labels.js";

export interface Span {
  rows: number;
  columns: number;
}

/**
 * The Gallery's shapes. One of each kind a host actually gives a decoration:
 * a single tile, squares, portrait and landscape blocks (beside a heading or a
 * paragraph), and the two strips (a rule under a title, a margin down a page).
 * Seven, because at a fixed cell size of 44 they fit two rows of a 1024px
 * column, and at Fit they still read as tiles rather than as specks; more
 * would turn the gallery into a scroll. Fixed rather than editable:
 * the Placement view is where a specific placement is asked for (Pol), and a gallery
 * that changes under you is no longer a stable reference to judge edits by.
 */
export const GALLERY: readonly Span[] = [
  { rows: 1, columns: 1 },
  { rows: 2, columns: 2 },
  { rows: 3, columns: 2 },
  { rows: 2, columns: 3 },
  { rows: 3, columns: 3 },
  { rows: 1, columns: 4 },
  { rows: 4, columns: 1 },
];

/** CSS px per tile the bar offers beside Fit. 44 is the demo's and the docs' size. */
export const CELL_SIZES = [24, 44, 64, 96] as const;

/**
 * The cell setting that fills the preview area (`fitGallery`). The default:
 * at a fixed size the gallery was one strip across a mostly empty area (Pol).
 * The fixed sizes stay, because a cell size is what a host passes and an
 * author sometimes needs to see that exact one.
 */
export const FIT = "fit";
export type CellSetting = number | typeof FIT;
export const DEFAULT_CELL: CellSetting = FIT;

/**
 * Fit never goes past this. Uncapped, a 1×1 spot fills the whole area
 * and stops reading as a decoration — ornament beside content — and becomes a
 * poster. 160 is a bit over the largest fixed size (96) by the same ratio the
 * fixed sizes step by.
 */
export const MAX_FIT_CELL = 160;

/** Fit never goes under this; below it the area scrolls, as at a fixed size. */
export const MIN_FIT_CELL = 8;

/** The layout's own lengths, measured from the CSS by the component (px). */
export interface GalleryMetrics {
  /** Between spots in a row, and between rows. */
  gap: number;
  /** A caption's height. */
  captionHeight: number;
  /** Between a spot and its caption. */
  captionGap: number;
}

export interface GalleryLayout {
  /** CSS px per tile. */
  cell: number;
  /** Indices into the spans, row by row, in order. */
  rows: number[][];
}

/**
 * The spans split into rows at `cell`: greedy, in order, a row taking spots
 * while they fit `width`. A spot wider than `width` on its own still gets a
 * row, and shows the whole columns that fit ({@link shownColumns}).
 *
 * **Computed here and drawn as is, not left to `flex-wrap`**: Fit chooses a
 * cell by how many rows the spots take, so the rows drawn must be the rows it
 * counted. A browser wrapping by its own sub-pixel sums could break a row Fit
 * thought fitted, and the gallery would overflow.
 */
export function packRows(spans: readonly Span[], cell: number, width: number, gap: number): number[][] {
  const rows: number[][] = [];
  let used = 0;
  spans.forEach((span, i) => {
    const w = span.columns * cell;
    const row = rows[rows.length - 1];
    if (row && used + gap + w <= width) {
      row.push(i);
      used += gap + w;
    } else {
      rows.push([i]);
      used = w;
    }
  });
  return rows;
}

/** How tall the gallery is when `rows` are drawn at `cell`, captions and gaps included. */
export function galleryHeight(
  spans: readonly Span[],
  rows: readonly (readonly number[])[],
  cell: number,
  metrics: GalleryMetrics,
): number {
  const tallest = rows.map((row) => Math.max(...row.map((i) => spans[i]!.rows)) * cell);
  const spots = tallest.reduce((sum, h) => sum + h + metrics.captionGap + metrics.captionHeight, 0);
  return spots + Math.max(0, rows.length - 1) * metrics.gap;
}

/**
 * Fit: the largest whole-px cell, up to `MAX_FIT_CELL`, at which the spans
 * fit `area` without a scroll, and the rows they take there. Whole px so tile
 * edges land on pixels, as at the fixed sizes.
 *
 * A downward scan over every cell, not a bisection: rows change with the
 * cell, so "fits" is not monotone in it (a bigger cell can wrap into a shape
 * that fits where a smaller one did not). At most ~150 tries of seven spans.
 *
 * Nothing fits even at `MIN_FIT_CELL` (a tiny window): that cell, and the
 * area scrolls. The bar's readout says the cell actually used.
 */
export function fitGallery(
  spans: readonly Span[],
  area: { width: number; height: number },
  metrics: GalleryMetrics,
): GalleryLayout {
  for (let cell = MAX_FIT_CELL; cell > MIN_FIT_CELL; cell--) {
    const rows = packRows(spans, cell, area.width, metrics.gap);
    const fitsWidth = rows.every((row) => rowWidth(spans, row, cell, metrics.gap) <= area.width);
    if (fitsWidth && galleryHeight(spans, rows, cell, metrics) <= area.height) return { cell, rows };
  }
  return { cell: MIN_FIT_CELL, rows: packRows(spans, MIN_FIT_CELL, area.width, metrics.gap) };
}

function rowWidth(spans: readonly Span[], row: readonly number[], cell: number, gap: number): number {
  return row.reduce((sum, i) => sum + spans[i]!.columns * cell, 0) + (row.length - 1) * gap;
}

/**
 * The seed a spot draws with. `options.seed` is what makes two decorations of
 * one size differ (`TileDecorationInputs.options`), so each spot gets its own,
 * and Reroll spots moves them all.
 *
 * **A string fixed by position and reroll count, never random**: an edit to
 * the file must redraw each spot with the *same* seed, or every weight drag
 * would reshuffle the gallery and nothing could be compared before and after.
 * Determinism in `(style, seed, loadSalt)` is the package's; this keeps the
 * seed half of it still.
 */
export function spotSeed(index: number, reroll: number): string {
  return `decoration-${index}-${reroll}`;
}

/**
 * Why the file cannot be drawn as a decoration at this shape, or `[]`.
 *
 * The style half of the package's development check (`decorationErrors` in
 * `packages/tileset/src/render/decoration.ts`: `reshapeErrors` at the preset's
 * shape), asked first so the preview can say it in place instead of the
 * component throwing. The rest of that check — the placement, the `cellSize`
 * domain, `options.sizing`/`responsive` — is about inputs this preview writes
 * itself, always valid, so it is not repeated here. In practice it fires for a `rect` or `cellList` operation, and its
 * message names it. Nothing is drawn then: drawing the file without that
 * operation would show a picture no host could get (failure is loud).
 */
export function decorationErrors(file: TilesetFile, span: Span, cellSize: number): string[] {
  return reshapeErrors(file, { rows: span.rows, columns: span.columns, cellSize, bleed: 0, yOffset: 0 });
}

/**
 * An operation a decoration cannot place, named as its card names it: its
 * number in the stack and its pinning layers' labels ("Drag", "Handpick"),
 * never its id or registry type, which the editor shows nowhere.
 */
export interface BoundOperation {
  id: string;
  /** 1-based, as the card's index square. */
  index: number;
  labels: string[];
}

/**
 * The operations that stop the file being a decoration style: those with a
 * coordinate-bound selection layer (`rect`, `cellList`). Read from the
 * registry's own declaration through the package's `coordinateBoundOperations`
 * / `isCoordinateBound`, never a list of names, as `orphans.ts` `atRisk` does
 * and for the same reason.
 *
 * `numbered` is the stack the cards number. The preview draws a file with
 * the hidden operations left out, and counting in that file would give a card
 * below a hidden one the wrong number; so the caller passes the saved stack.
 *
 * This is what the preview *says*; whether it draws is `decorationErrors`'s
 * call. They are kept apart because `reshapeErrors` is the package's authority
 * and could one day refuse for another reason, which must still stop the draw
 * even though this list would be empty.
 */
export function boundOperations(
  file: TilesetFile,
  numbered: readonly Operation[] = file.config.operations,
): BoundOperation[] {
  return coordinateBoundOperations(file.config.operations).map((op) => ({
    id: op.id,
    index: numbered.findIndex((o) => o.id === op.id) + 1,
    labels: [
      ...new Set(op.selection.filter((layer) => isCoordinateBound([layer])).map((layer) => labelFor(layer.type))),
    ],
  }));
}

/**
 * The file's `decoration.edges`, else the package's default. The editor never
 * passes `edges` as a prop: the strip edits the file's, so the preview reads it
 * exactly as a host's page does (`effectivePlacement`).
 */
export function fileEdges(file: TilesetFile): Edges {
  return file.decoration?.edges ?? "whole";
}

/**
 * How many of a spot's columns show in `width` px at `cell`: all of them, or the
 * columns that fit. Since decoration sizing Block 2 a decoration narrower than
 * `columns × cell` keeps its tile size and hides columns instead of scaling
 * down, so the spot's frame, grid lattice and caption follow this count rather
 * than `span.columns`. Under `edges: "cut"` the last of them is cut by the box.
 *
 * The package's own `visibleCount`, so the Gallery and a host's page round the
 * same way (it held a copy of the 0.05 px slack until 2026-12-14). Never below
 * 1 for a measured width, as before: the caption reports at least one column.
 */
export function shownColumns(span: Span, cell: number, width: number, edges: Edges = "whole"): number {
  if (!(width > 0) || !(cell > 0)) return span.columns;
  return Math.max(1, visibleCount(span.columns, span.columns, width, cell, edges));
}

/**
 * A spot's caption, columns first: width × height, as an image size reads and
 * as the package's own decoration errors put it ("cannot be placed at 2 x 3").
 */
export function spanLabel(span: Span): string {
  return `${span.columns} × ${span.rows}`;
}

// ---------------------------------------------------------------------------
// The window — decoration sizing §8, §10 item 3
// ---------------------------------------------------------------------------

/**
 * The picture size a fill axis uses when the file has no `decoration.max*`:
 * Placement passes it as the host's `max*` (view state, never written; Pol,
 * 2026-11-25), and the Gallery generates at it, so the two show one picture.
 *
 * 12 because a decoration is ornament beside content: past a dozen tiles it is
 * a page tileset, which the Page mode already previews. Rejected: switching an
 * axis to Fill writing the count into the file, which would make a view toggle
 * an undo entry; and refusing to draw until a max is set, which hides the very
 * picture the author is choosing a max for.
 */
export const FALLBACK_MAX = 12;

/** The largest count the Placement view's Count field takes. Same reasoning as {@link FALLBACK_MAX}. */
export const MAX_COUNT = 12;

/**
 * Placement's Count field: a whole number in `[1, MAX_COUNT]`, else `null` —
 * refused, never clamped, as every numeric field in the editor (`fields.ts`,
 * **E5**): the field holds the text and the view keeps its last good value.
 */
export function parseCount(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= 1 && n <= MAX_COUNT ? n : null;
}

/**
 * The size every Gallery spot generates at: per axis, the file's
 * `decoration.max*`, else {@link FALLBACK_MAX}, and never below the largest
 * spot on that axis.
 *
 * **Why a window, not a picture per shape** (§8): `gradient` normalises over
 * its extent and `everyNth` counts over the columns, so a spot generated at its
 * own size shows a different pattern from the same style at a host's max size.
 * Generated at the max a host gets (the file's, or Placement's fallback) and
 * windowed from the file's anchor, each spot is what a host would see. The
 * floor at the largest spot is because an intrinsic count above its max is a
 * placement error; a file max that small shows the spot's own size instead.
 */
export function galleryMax(file: TilesetFile, spans: readonly Span[] = GALLERY): { maxRows: number; maxColumns: number } {
  const d = file.decoration;
  return {
    maxRows: Math.max(d?.maxRows ?? FALLBACK_MAX, ...spans.map((s) => s.rows)),
    maxColumns: Math.max(d?.maxColumns ?? FALLBACK_MAX, ...spans.map((s) => s.columns)),
  };
}

// ---------------------------------------------------------------------------
// Placement — decoration sizing §8
// ---------------------------------------------------------------------------

/**
 * One axis as the Placement strip holds it. Both fields are kept across a
 * switch, so Fill → Count → Fill returns to the same count. View state (§8):
 * whether an axis fills depends on where a host puts the decoration, which the
 * file cannot know (§6).
 */
export interface PlacementAxis {
  mode: "fill" | "count";
  /** The intrinsic count, used when `mode` is `"count"`. */
  count: number;
}

export interface Placement {
  columns: PlacementAxis;
  rows: PlacementAxis;
}

/** A margin band, the common case (§4): the width fills, two rows. */
export const DEFAULT_PLACEMENT: Placement = {
  columns: { mode: "fill", count: 4 },
  rows: { mode: "count", count: 2 },
};

/**
 * Placement's tile size: `"file"` passes neither `cellSize` nor `--tile-size`,
 * so the style's own default shows (`decoration.cellSize`, else
 * `layout.cellSize`); a number is set as `--tile-size` on the container, the
 * way a host's CSS would (§4, §8 "Cell px stands in for `--tile-size`"). Fit has
 * no meaning here: the container is the size the author drags it to.
 */
export const FILE_CELL = "file";
export type PlacementCell = number | typeof FILE_CELL;

/** The tile size in px a placement draws at. */
export function placementTileSize(file: TilesetFile, cell: PlacementCell): number {
  return cell === FILE_CELL ? (file.decoration?.cellSize ?? file.layout.cellSize) : cell;
}

type MaxKey = "maxColumns" | "maxRows";
const MAX_KEY = { columns: "maxColumns", rows: "maxRows" } as const satisfies Record<keyof Placement, MaxKey>;

/** The strip's max field on a fill axis: the file's default, or the view's fallback, which the file lacks. */
export function maxField(file: TilesetFile, axis: keyof Placement): { value: number; inFile: boolean } {
  const v = file.decoration?.[MAX_KEY[axis]];
  return v === undefined ? { value: FALLBACK_MAX, inFile: false } : { value: v, inFile: true };
}

/** The `max*` an axis generates at: its count, or the fill axis's max ({@link maxField}). */
export function axisMax(file: TilesetFile, placement: Placement, axis: keyof Placement): number {
  const a = placement[axis];
  return a.mode === "count" ? a.count : maxField(file, axis).value;
}

/**
 * What the Placement view hands `<TileDecoration>` besides the style and
 * options: the two axes, and a `max*` only where a fill axis has none in the
 * file (the fallback). Everything else — the max the file does have, the
 * anchor — is left to the package's own resolution (`effectivePlacement`), so
 * the preview reads the file defaults exactly as a host's page does.
 */
export interface PlacementProps {
  columns: Axis;
  rows: Axis;
  maxColumns?: number;
  maxRows?: number;
}

export function placementProps(file: TilesetFile, placement: Placement): PlacementProps {
  const props: PlacementProps = {
    columns: placement.columns.mode === "fill" ? "fill" : placement.columns.count,
    rows: placement.rows.mode === "fill" ? "fill" : placement.rows.count,
  };
  for (const axis of ["columns", "rows"] as const) {
    if (placement[axis].mode === "fill" && !maxField(file, axis).inFile) props[MAX_KEY[axis]] = FALLBACK_MAX;
  }
  return props;
}

/** The container's measured size, in CSS px. */
export interface Room {
  width: number;
  height: number;
}

/**
 * How many whole tiles show on each axis, by the package's own rule
 * (`visibleCount`), so the readout cannot disagree with the picture.
 *
 * The container's size stands in for the decoration box's. On a fill axis the
 * box is the container; on an intrinsic one it is `min(n × cell, container)`
 * wide and `n × cell` tall (the container's height is then the box's), and
 * `visibleCount` caps an intrinsic axis at `n` anyway.
 */
export function placementCounts(
  file: TilesetFile,
  placement: Placement,
  room: Room,
  cell: number,
): { columns: number; rows: number } {
  const props = placementProps(file, placement);
  const edges = fileEdges(file);
  return {
    columns: visibleCount(props.columns, axisMax(file, placement, "columns"), room.width, cell, edges),
    rows: visibleCount(props.rows, axisMax(file, placement, "rows"), room.height, cell, edges),
  };
}

/**
 * The tiles part of the readout (§8): "7 × 2 tiles (max 12 × 2)", columns first
 * as every size here. Shown under the container on the stage (Block 5b): the
 * container's px are on its own label tab, so the top bar keeps one row.
 *
 * Under `edges: "cut"` it says which line of tiles the box cuts, so a count one
 * higher than the whole tiles in sight reads as meant: "8 × 2 tiles, last
 * column cut (max 12 × 2)".
 */
export function placementTiles(file: TilesetFile, placement: Placement, room: Room, cell: number): string {
  const n = placementCounts(file, placement, room, cell);
  const { cut } = placementGeometry(file, placement, room, cell);
  const max = `${axisMax(file, placement, "columns")} × ${axisMax(file, placement, "rows")}`;
  const lines = [cut.columns ? "column" : null, cut.rows ? "row" : null].filter((l) => l !== null);
  const cutNote = lines.length > 0 ? `, last ${lines.join(" and ")} cut` : "";
  return `${n.columns} × ${n.rows} tiles${cutNote} (max ${max})`;
}

/** A rect in the container's own px, from its top-left. */
export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * The two boxes the Placement stage outlines (Block 5b), in the container's px:
 *
 * - **box**, the `<TileDecoration>` element: the container on a fill axis; on a
 *   count axis `n × cell`, capped by the container's width (the element is a
 *   block, so it cannot be wider than its parent) and not by its height (the
 *   container has no height of its own then: the box gives it one).
 * - **window**, the tiles drawn: `counts × cell`, pinned to the anchor corner
 *   of the **box**, as the package pins its frame (`frameStyle`). This is what
 *   the anchor moves, and why the stage shows the box: on a count axis a right
 *   anchor ends at the box's right edge, not the container's.
 *
 * Under `edges: "cut"` the package's frame overhangs the box by less than a
 * tile, and the box cuts it. **The window here is what shows**, the frame
 * clipped to the box, so the stage's outline and lattice never draw past the
 * decoration; `cut` says on which axes a tile is cut. The lattice then runs
 * from the anchor corner, where the window's whole tiles are.
 *
 * Computed, not measured from the element: the component exposes no handle to
 * its box, and these are the same rules the package lays it out by.
 */
export function placementGeometry(
  file: TilesetFile,
  placement: Placement,
  room: Room,
  cell: number,
): { box: Rect; window: Rect; cut: { columns: boolean; rows: boolean } } {
  const anchor = file.decoration?.anchor ?? "top-left";
  const [v, h] = anchor.split("-") as ["top" | "bottom", "left" | "right"];
  const { columns, rows } = placement;
  const boxW = columns.mode === "fill" ? room.width : Math.min(columns.count * cell, room.width);
  const boxH = rows.mode === "fill" ? room.height : rows.count * cell;
  const n = placementCounts(file, placement, room, cell);
  // A tile is cut where "cut" counts more tiles than "whole" would: the
  // package's own rounding, slack included. Rejected: `n × cell > box`, which a
  // box laid out a subpixel short of its tiles (131.99 for 3 × 44) would call
  // cut under "whole" too.
  const whole = placementCounts({ ...file, decoration: { ...file.decoration, edges: "whole" } }, placement, room, cell);
  const cut = { columns: n.columns > whole.columns, rows: n.rows > whole.rows };
  const w = cut.columns ? boxW : n.columns * cell;
  const hgt = cut.rows ? boxH : n.rows * cell;
  return {
    box: { left: 0, top: 0, width: boxW, height: boxH },
    window: { left: h === "right" ? boxW - w : 0, top: v === "bottom" ? boxH - hgt : 0, width: w, height: hgt },
    cut,
  };
}

/** Where the sample text sits: its centre, as a fraction of the container on each axis. View state. */
export interface SamplePosition {
  x: number;
  y: number;
}

export const DEFAULT_SAMPLE: SamplePosition = { x: 0.5, y: 0.5 };

/**
 * The sample text's centre in container px, held so the whole text stays
 * inside the container. Stored as a fraction so a resize keeps it in the same
 * place relative to the container; clamped here, at draw time, so a container
 * shrunk under it pushes it in rather than cutting it. A container narrower
 * than the text centres it on that axis: there is no place it fits.
 */
export function samplePlace(pos: SamplePosition, text: Room, room: Room): { x: number; y: number } {
  const one = (f: number, size: number, span: number): number => {
    const half = size / 2;
    if (span <= size) return span / 2;
    return Math.min(Math.max(f * span, half), span - half);
  };
  return { x: one(pos.x, text.width, room.width), y: one(pos.y, text.height, room.height) };
}

/** A centre in container px back to the stored fraction; the middle for an axis with no room. */
export function sampleFraction(px: { x: number; y: number }, room: Room): SamplePosition {
  return { x: room.width > 0 ? px.x / room.width : 0.5, y: room.height > 0 ? px.y / room.height : 0.5 };
}

/**
 * The zero-room development error (§5), by the package's own `roomErrors`, for
 * the container as measured. The package raises it to the console in a
 * development build only, where an author in the editor would never see it;
 * the editor shows it as a notice instead (Pol, 2026-11-25).
 */
export function placementRoomErrors(file: TilesetFile, placement: Placement, room: Room): string[] {
  const props = placementProps(file, placement);
  return [
    ...roomErrors("columns", props.columns, axisMax(file, placement, "columns"), room.width),
    ...roomErrors("rows", props.rows, axisMax(file, placement, "rows"), room.height),
  ];
}

/** What Copy code shows: the markup, and the CSS a fixed tile size needs, or `null`. */
export interface PlacementCode {
  markup: string;
  css: string | null;
}

/**
 * Copy code (§6, §8): `style`, `seed`, `columns`/`rows`, and **only the fields
 * that differ from the file**. A prop overrides the file, so a call site that
 * repeated every default would stop following later edits to the style. So:
 *
 * - `max*` only on a fill axis the file gives none (the preview's fallback).
 * - No `anchor` and no `edges`: the strip edits the file's, so they are the
 *   file's by definition.
 * - No `cellSize`: a fixed Cell px is `--tile-size` here, so it is written as
 *   the CSS a host would put on its own container, and "File" writes nothing.
 */
export function placementCode(file: TilesetFile, placement: Placement, seed: string, cell: PlacementCell): PlacementCode {
  const p = placementProps(file, placement);
  const attr = (name: string, v: Axis): string => (v === "fill" ? `${name}="fill"` : `${name}={${v}}`);
  const lines = [
    "<TileDecoration",
    "  {style}",
    `  ${attr("columns", p.columns)}`,
    `  ${attr("rows", p.rows)}`,
    ...(p.maxColumns !== undefined ? [`  maxColumns={${p.maxColumns}}`] : []),
    ...(p.maxRows !== undefined ? [`  maxRows={${p.maxRows}}`] : []),
    `  options={{ seed: ${JSON.stringify(seed)} }}`,
    "/>",
  ];
  const css =
    cell === FILE_CELL
      ? null
      : ["/* On the element that holds the decoration. */", ".decoration-holder {", `  --tile-size: ${cell}px;`, "}"].join("\n");
  return { markup: lines.join("\n"), css };
}

/**
 * The container before the author first drags it: 60% of the area's width,
 * so the fill axis visibly has room to grow and to shrink, and three of the
 * file's tiles tall for a fill height. Within the area, never negative.
 */
export function defaultContainer(area: Room, cell: number): Room {
  return clampContainer({ width: Math.round(area.width * 0.6), height: Math.round(3 * cell) }, area);
}

/**
 * The container held inside the area, and at least 0. **0 is allowed on
 * purpose**: a fill axis with no room is the zero-room error (§5), and the
 * author can only see the notice for it by reaching it.
 */
export function clampContainer(size: Room, area: Room): Room {
  const clamp = (v: number, max: number): number => Math.round(Math.max(0, Math.min(v, Math.max(0, max))));
  return { width: clamp(size.width, area.width), height: clamp(size.height, area.height) };
}
