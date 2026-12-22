/**
 * `TileDecorationRenderer` — a decoration as a plain class, with no framework.
 *
 * **One authored style, one placement of it.** A decoration is a small block of
 * tiles sitting in a page's margin — a 2x2 in a corner, a band beside a heading —
 * drawn from a style that a dozen other decorations on the same page share.
 * `../shape.ts` carries the whole argument for why one config can serve every
 * size; `../gen-tileset-spec-archive/decoration-sizing/decoration-sizing.md` carries this file's.
 *
 * ```ts
 * const d = new TileDecorationRenderer(el, { style, rows: 2, columns: "fill", maxColumns: 12 });
 * d.update({ options: { seed: "corner" } });
 * d.destroy();
 * ```
 *
 * **CSS owns the area, the package owns whole tiles** (§2). Per axis, a number is
 * an intrinsic size (`n × cellSize`), and `"fill"` takes whatever the host's
 * layout gives. The style is generated **once**, at `maxRows × maxColumns`, and
 * shown as a window pinned to `anchor` (§3, `./window.ts`): whole tiles, or
 * under `edges: "cut"` filled to the box's edge with the far tile cut. Resizing
 * reveals or hides tiles on the side away from the anchor; tiles already on
 * screen never change, and nothing is ever scaled to fit.
 *
 * **The elements, and why each is there:**
 *
 * ```
 * div.decoration      the box: per-axis size, as data (decorationBox)
 *   div.decoration-probe   width: var(--tile-size, …) — only without a cellSize
 *   div.decoration-window  the frame: absolute, rect × cell px, in the anchor's corner
 *     div.tileset          the TilesetRenderer's render box, width 100% of the frame
 * ```
 *
 * The probe and the frame are both `position: absolute`, so neither gives the
 * box any size: on a fill axis it has none of its own, and on an intrinsic axis
 * it declares one. That is what keeps the count from feeding back into the room
 * it is counted from (`./room.ts`).
 *
 * **It is `reshape` with one preset, plus a box.** The preset is `bleed: 0,
 * yOffset: 0`: a decoration is a block of whole cells with an edge the page can
 * see, so there is no design for a bleed to belong to, and a `yOffset` would
 * shave its visible top.
 *
 * **It is not a second renderer, and does not weaken S1.** `TilesetRenderer`
 * remains the one thing that draws and the one thing that calls `generate()`
 * (through `WindowCache`, in its model). This derives a `TilesetFile`, sizes a
 * frame, and hands both over.
 */

import { DEV } from "../dev.js";
import { reshape, reshapeErrors, shapeFieldProblem } from "../shape.js";
import type { TilesetFile } from "../types.js";
import { validate } from "../validate.js";
import { WRAPPER_ATTRIBUTE } from "./measure.js";
import { copyOptions, optionErrors, type TilesetOptions } from "./options.js";
import { TilesetRenderer, WINDOW, type InternalInit } from "./renderer.js";
import { raiseLater, watchRoom, type Room } from "./room.js";
import {
  MAX_AXIS,
  placementErrors,
  ROOM_SLACK_PX,
  visibleCount,
  windowRect,
  type Anchor,
  type Axis,
  type Edges,
  type WindowRect,
} from "./window.js";

/** What a host hands a decoration. */
export interface TileDecorationInputs {
  /**
   * The decoration style: an ordinary `TilesetFile`, parsed, valid and held
   * stable by the host (**S3**), using only procedural Selections. Shared
   * across every decoration on the page — that sharing is the point. Its own
   * `responsive` rules are dropped, as `reshape` drops any file's.
   */
  style: TilesetFile;
  /** A whole number of tiles (intrinsic), or `"fill"` to take the container's height. */
  rows: Axis;
  /** A whole number of tiles (intrinsic), or `"fill"` to take the container's width. */
  columns: Axis;
  /**
   * The generated picture's size on each axis, and the most it can show.
   * **Required on a fill axis**, here or in the style's `decoration` block. On
   * an intrinsic axis it defaults to the count — never to the file's — and a
   * larger one generates a wider picture of which the count is the window.
   */
  maxRows?: number | undefined;
  maxColumns?: number | undefined;
  /**
   * The corner the tiles are pinned to; they grow away from it. Default: the
   * style's `decoration.anchor`, else `"top-left"`.
   */
  anchor?: Anchor | undefined;
  /**
   * Room on an axis that is not a whole number of tiles: `"whole"` leaves it
   * empty on the side away from the anchor, `"cut"` draws one more tile there
   * and lets the box's edge cut it ({@link Edges}). Default: the style's
   * `decoration.edges`, else `"whole"`.
   */
  edges?: Edges | undefined;
  /**
   * CSS px per tile. Left out, the tile size is the host's `--tile-size`
   * custom property on the decoration's container, failing that the style's
   * `decoration.cellSize`, and failing that its `layout.cellSize`.
   */
  cellSize?: number | undefined;
  /**
   * `TilesetRenderer`'s options, passed straight through — `TilesetOptions`,
   * except `sizing: "fixed"` and `responsive` rules, which have no meaning here
   * ({@link decorationOptionErrors}).
   *
   * **`options.seed` is what makes two decorations of the same size differ.**
   * `generate()` is pure in `(config, seed, loadSalt)`, so a distinct seed per
   * spot re-rolls every Operation and the asset walk alike.
   */
  options?: TilesetOptions | undefined;
}

export interface TileDecorationInit extends TileDecorationInputs {
  /** The inner renderer's id — `TilesetRendererInit.id`. */
  id?: string;
}

/** What the box needs to know: the two axes and where the tile size comes from. */
export interface BoxPlacement {
  rows: Axis;
  columns: Axis;
  /** The `cellSize` input, or `undefined` to read `--tile-size`. */
  cellSize: number | undefined;
  /**
   * The tile size when neither of the above is set: the style's
   * `decoration.cellSize`, else its `layout.cellSize` ({@link effectivePlacement}).
   */
  fallbackCellSize: number;
}

/** A decoration's settings once the style's `decoration` defaults are filled in. */
export interface EffectivePlacement extends BoxPlacement {
  /** As given, or the file's on a fill axis; `undefined` still means "the count" ({@link resolvedMax}). */
  maxRows: number | undefined;
  maxColumns: number | undefined;
  anchor: Anchor;
  edges: Edges;
}

/**
 * **The one place the order of resolution is decided** (decoration sizing §4,
 * §6): the host's input, then the style's `decoration` block, then the built-in
 * default. The class, `decorationErrors`, the box and the Svelte server
 * placeholder all read this, so the server and the live box cannot disagree.
 * `--tile-size` sits between the input and the file for the tile size only;
 * it is CSS, resolved by the box's `calc` and the probe, so here it is the
 * `fallbackCellSize` both of those carry inside `var(--tile-size, …)`.
 *
 * - **A file `max*` fills in a fill axis only** (Pol, 2026-11-25). On an
 *   intrinsic axis the max is the count itself (§4). Rejected, applying it
 *   there too: `columns: 3` beside a file `maxColumns: 12` would generate a
 *   picture 12 wide to show 3 of it, and a file `maxColumns: 4` beside
 *   `columns: 6` would be an error the host never wrote. A host who wants a
 *   larger picture behind an intrinsic count passes `max*` itself.
 * - **`decoration.cellSize` is separate from `layout.cellSize`** (Pol,
 *   2026-11-25): a style drawn for a page at 60 px tiles can default to 32 px
 *   as a decoration without changing the page design. Absent, the design size
 *   is the fallback, as before Block 3.
 */
export function effectivePlacement(i: Pick<TileDecorationInputs, "style" | "rows" | "columns"> &
  Partial<Pick<TileDecorationInputs, "maxRows" | "maxColumns" | "anchor" | "edges" | "cellSize">>): EffectivePlacement {
  const file = i.style.decoration;
  const max = (axis: Axis, input: number | undefined, key: "maxRows" | "maxColumns"): number | undefined =>
    input !== undefined || axis !== "fill" ? input : file?.[key];
  const maxRows = max(i.rows, i.maxRows, "maxRows");
  const maxColumns = max(i.columns, i.maxColumns, "maxColumns");
  return {
    rows: i.rows,
    columns: i.columns,
    maxRows,
    maxColumns,
    anchor: i.anchor ?? file?.anchor ?? "top-left",
    // "whole" by default: a cut tile is the author's choice, and every
    // decoration placed before `edges` existed keeps drawing as it did.
    edges: i.edges ?? file?.edges ?? "whole",
    cellSize: i.cellSize,
    fallbackCellSize: file?.cellSize ?? i.style.layout.cellSize,
  };
}

/**
 * The `max*` an axis generates at. Explicit, or the intrinsic count itself (§4).
 *
 * A fill axis without one is a development error (`placementErrors`); in
 * production it is taken as {@link MAX_AXIS}, the largest picture the cap
 * allows, so the decoration still draws rather than silently showing nothing.
 */
export function resolvedMax(axis: Axis, max: number | undefined): number {
  if (max !== undefined) return max;
  return axis === "fill" ? MAX_AXIS : axis;
}

/** `n` tiles as a CSS length: px from a `cellSize`, else from `--tile-size` by `calc`. */
function tiles(n: number, p: BoxPlacement): string {
  return p.cellSize !== undefined ? `${n * p.cellSize}px` : `calc(${n} * var(--tile-size, ${p.fallbackCellSize}px))`;
}

/**
 * The decoration box's inline style — the box contract of §5, per axis.
 *
 * - **Fill: "you give me a size".** `100%` of the host's element on that axis,
 *   and no size of its own: the frame inside is absolute and gives it none.
 * - **Intrinsic width: "I have my own size"**, `n × cellSize`, with
 *   `max-width: 100%` so the page never scrolls sideways. When the box is
 *   narrower than that, the window shows fewer whole tiles; nothing is scaled
 *   (B-042(b): until Block 2 the tiles drew smaller, silently).
 * - **Intrinsic height**, explicit `n × cellSize`. It came from the render box's
 *   `aspect-ratio` until Block 2; declaring it makes the box's size independent
 *   of anything inside it, which is what lets the server write the same box.
 *
 * **Without a `cellSize`, the size is `calc(n * var(--tile-size, …))`**: the CSS
 * resolves the host's tile size with no script and no measurement, so the server
 * placeholder and the live box are the same string. Only the window count needs
 * the tile size in px, and the probe supplies it.
 */
export function decorationBoxStyle(p: BoxPlacement): string {
  const width = p.columns === "fill" ? "width: 100%;" : `width: ${tiles(p.columns, p)}; max-width: 100%;`;
  const height = p.rows === "fill" ? "height: 100%;" : `height: ${tiles(p.rows, p)};`;
  return `${width} ${height}`;
}

/**
 * The decoration box's attributes — everything the box is, as data. The
 * renderer writes them onto the element it builds, and a framework wrapper's
 * server placeholder writes the same record, so the two cannot drift apart and
 * hydration moves nothing (`decoration.test.ts` holds them equal). No attribute
 * here depends on a measurement.
 *
 * `data-tileset-wrapper` marks the box as the package's, so an `options.avoid`
 * selector resolves in the section the decoration sits in rather than in here
 * (`measure.ts`'s `scopeOf`; `RESPONSIVE-HOSTING.md` §8.2).
 */
export function decorationBox(p: BoxPlacement): Record<string, string> {
  return {
    class: "decoration",
    style: decorationBoxStyle(p),
    "data-tileset-decoration": "",
    [WRAPPER_ATTRIBUTE]: "",
  };
}

/**
 * The frame's inline style: the window's size in px, pinned to the anchor's
 * corner. Leftover space smaller than a tile therefore lands on the far sides
 * (§3).
 *
 * **Absolute positioning, not flex alignment on the box.** A flex item adds its
 * size to the box's min-content, so in a shrink-to-fit parent the frame's width
 * would become the room it is counted from — the loop `./room.ts` rules out.
 *
 * **Under `edges: "cut"` the frame may be larger than the box**, by less than a
 * tile on each axis. It is still pinned to the anchor's corner, so the excess
 * lies on the far sides, and the box's `overflow: hidden` (`tileset.css`) cuts
 * it there. Being absolute, the larger frame gives the box no size, so the cut
 * tile cannot feed back into the room it was counted from (`./room.ts`).
 *
 * An empty window (0 on either axis) is `display: none`, and the renderer keeps
 * its last non-empty window: a hidden render box measures 0 and draws nothing,
 * and the model never meets a 0-row grid (`naturalRatio` would divide by 0).
 */
export function frameStyle(rect: WindowRect, cell: number, anchor: Anchor): string {
  if (rect.rows === 0 || rect.columns === 0) return "display: none;";
  const [v, h] = anchor.split("-") as ["top" | "bottom", "left" | "right"];
  return `width: ${rect.columns * cell}px; height: ${rect.rows * cell}px; ${v}: 0; ${h}: 0;`;
}

/**
 * The development error for an axis that measures zero while it wants at least
 * one tile (§5, §11.1), or none. Fill or intrinsic: §11.1 found an intrinsic
 * axis reaches it too, inside a shrink-to-fit size container.
 *
 * A fill axis with *some* room but less than one tile is not an error: it shows
 * zero tiles, because the host made the room that small (§4).
 */
export function roomErrors(name: "rows" | "columns", axis: Axis, max: number, roomPx: number): string[] {
  const wants = visibleCount(axis, max, Infinity, 1) > 0;
  if (!wants || roomPx >= ROOM_SLACK_PX) return [];
  const across = name === "columns" ? "wide" : "tall";
  const dimension = name === "columns" ? "width" : "height";
  const container =
    "If the container is a size container (`container-type`) that sizes itself from its content " +
    "(absolute without insets, float, inline-block, flex item), it gets no size from its content: " +
    `give it a ${dimension}.`;
  return [
    axis === "fill"
      ? `\`${name}: "fill"\` has no room: the decoration's box measures 0 px ${across}. Give the container ` +
        `a size on this axis (insets, width, height), or give \`${name}\` a number. ${container}`
      : `\`${name}: ${axis}\` has no room: the decoration's box measures 0 px ${across}, so no tile shows. ${container}`,
  ];
}

/**
 * A percentage `--tile-size`, refused (§11.2's open point). It would resolve
 * against a different box in each place it is read — the probe against the
 * decoration box, the box's own `calc` against its parent — so the window would
 * count tiles of one size inside a box of another. Rejected: placing the probe
 * so a percentage resolves to 0, which falls back silently.
 */
export function tileSizeErrors(raw: string, probePx: number | null, isLength?: boolean): string[] {
  const value = raw.trim();
  if (value === "") return [];
  if (value.includes("%")) {
    return [`\`--tile-size\` is a percentage (${JSON.stringify(value)}). Give it a length (px, rem, …): ` +
      "a percentage resolves against a different box in each place it is read."];
  }
  // Set but not a length (`big`, `44pxx`): `var()` substitutes it, the width is
  // then invalid at computed-value time, and the box's `calc` falls back to
  // `auto` — a box 0 tall whose room error would point at the container. The
  // probe's width is the same expression, so a 0 there names the real cause.
  //
  // A probe at 0 has a second cause: a length that resolves to 0 (`0px`,
  // `calc(1rem - 16px)`). `isLength` is the browser's own answer
  // (`CSS.supports`), so the message names the cause that holds; without one,
  // the "not a length" reading stands, as before.
  if (probePx !== null && probePx <= 0 && isLength === true) {
    return [`\`--tile-size\` (${JSON.stringify(value)}) resolves to 0, so no tile can show. Give it a length ` +
      "above 0. To hide the decoration at some sizes, hide its container (`display: none`) instead."];
  }
  if (probePx !== null && probePx <= 0) {
    return [`\`--tile-size\` (${JSON.stringify(value)}) is not a length, so the decoration's size cannot be ` +
      "computed. Give it a length (px, rem, …)."];
  }
  return [];
}

/**
 * The two `TilesetOptions` with no meaning on a decoration. Each is an error in
 * development and ignored in production ({@link rendererOptions}).
 *
 * - `sizing: "fixed"` would draw each tile at the style's design size instead of
 *   the window's cell.
 * - `responsive` rules key on the render box's width, which the decoration now
 *   sets from its own tile count — a loop. An empty list is no rule and passes.
 */
export function decorationOptionErrors(o: TilesetOptions | undefined): string[] {
  const errors: string[] = [];
  if (o?.sizing === "fixed") {
    errors.push(
      '`options.sizing: "fixed"` has no meaning on a decoration: the window already draws each tile at the ' +
        "decoration's tile size. Leave it out, and set the tile size with `cellSize` or `--tile-size`.",
    );
  }
  if (o?.responsive !== undefined && o.responsive.length > 0) {
    errors.push(
      "`options.responsive` has no meaning on a decoration: its rules key on the render box, whose width the " +
        'decoration sets from its own tile count, so they would loop. Use `columns: "fill"` (or `rows`) to follow ' +
        "the container, and set `--tile-size` from your own `@media` or `@container` rules.",
    );
  }
  return errors;
}

/**
 * The options the inner renderer gets: the host's, without the two above.
 *
 * Dropping them in production is the package's usual development-loud,
 * production-trusting arrangement (`assertDecoration`), not a repair: the
 * development build has already refused them, and the only thing left to
 * decide is whether a visitor sees a picture or a loop.
 */
function rendererOptions(o: TilesetOptions | undefined): TilesetOptions | undefined {
  if (o === undefined || (o.sizing === undefined && o.responsive === undefined)) return o;
  return { ...o, sizing: undefined, responsive: undefined };
}

/**
 * Everything wrong with a decoration's inputs, as messages: the style as a
 * file, the placement, the `cellSize`, the style at its max size, and the
 * options. Never throws.
 *
 * The reshape is checked at the **max** size, which is what is generated; the
 * visible count is `placementErrors`' to check, since nothing else sees it.
 */
export function decorationErrors(i: TileDecorationInputs): string[] {
  // **The whole style first.** The inner renderer validates the file too, but
  // only inside `update()` after this class has committed its own fields, so a
  // style invalid anywhere -- including a `decoration` default the placement
  // does not use -- would throw half way through and break `update()`'s promise
  // that a throw changes nothing. Checked here, it throws before anything moves.
  // It also means every file default read below is known to be in its domain,
  // so a message about a setting never has to say which of the two wrote it.
  const invalid = validate(i.style);
  if (invalid.length > 0) {
    return ["The `style` is not a valid TilesetFile:", ...invalid.map((e) => `  ${e.path || "/"} [${e.code}] ${e.message}`)];
  }
  // The **effective** placement, so a fill axis whose max is the file's is not
  // reported as missing one.
  const p = effectivePlacement(i);
  const errors = placementErrors(p);
  if (i.cellSize !== undefined) {
    const problem = shapeFieldProblem("cellSize", i.cellSize);
    if (problem !== null) errors.push(`\`cellSize\` ${problem.message}.`);
  }
  if (errors.length > 0) return errors;
  const maxRows = resolvedMax(p.rows, p.maxRows);
  const maxColumns = resolvedMax(p.columns, p.maxColumns);
  const reshaping = reshapeErrors(i.style, { rows: maxRows, columns: maxColumns, bleed: 0, yOffset: 0 });
  if (reshaping.length > 0) {
    errors.push(`The \`style\` cannot be placed at ${maxColumns} x ${maxRows}:`, ...reshaping.map((e) => `  ${e}`));
  }
  errors.push(...optionErrors(copyOptions(i.options)), ...decorationOptionErrors(i.options));
  return errors;
}

/**
 * Throws {@link decorationErrors} in a development build — **development-loud,
 * production-trusting**, the arrangement the renderer has with
 * `assertValidFile` (`05` §6.3, `08` **S3**). A `rect` or `cellList` Selection
 * in a decoration style is the one thing that cannot be made to work at another
 * size, and it fails *quietly*. `DEV` folds to `false` in a production build and
 * takes the checks with it — see `../dev.ts`.
 */
export function assertDecoration(i: TileDecorationInputs): void {
  if (!DEV) return;
  const errors = decorationErrors(i);
  if (errors.length > 0) {
    throw new Error("TileDecorationRenderer: the decoration is not valid:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  }
}

/**
 * The file a decoration draws: `style` reshaped to its **max** size by the
 * preset, keeping the style's own `cellSize`.
 *
 * **The tile size is not in this file.** It is the *picture*: `WindowCache`
 * keys on its config, and reshaping it at the actual tile size would make a new
 * config, and a regeneration, on every `--tile-size` change. The tile size goes
 * in with the window instead (`DrawnWindow.cell`), and the model reshapes the
 * *drawn* file at it, downstream of the cache — `TilesetModel`'s `#drawnFile`
 * says why that size has to be exact rather than reached by scaling this one.
 */
export function reshapeDecoration(style: TilesetFile, maxRows: number, maxColumns: number): TilesetFile {
  return reshape(style, { rows: maxRows, columns: maxColumns, bleed: 0, yOffset: 0 });
}

function sameRect(a: WindowRect, b: WindowRect): boolean {
  return a.x === b.x && a.y === b.y && a.rows === b.rows && a.columns === b.columns;
}

export class TileDecorationRenderer {
  /**
   * The decoration box ({@link decorationBox}). No public getter, unlike
   * `TilesetRenderer.box`: that exists so an editor can convert a pointer event
   * into render space (`07` §8.2), and a decoration is `aria-hidden` ornament.
   */
  readonly #el: HTMLDivElement;
  /** The frame the render box fills ({@link frameStyle}). */
  readonly #frame: HTMLDivElement;
  /** Present while there is no `cellSize` input. */
  #probe: HTMLDivElement | null = null;
  readonly #renderer: TilesetRenderer;
  #inputs: TileDecorationInputs;
  /** {@link effectivePlacement} of `#inputs`, kept beside them. */
  #placement: EffectivePlacement;
  /**
   * The reshaped file, kept until the style or the max size changes. A fresh
   * file per `update()` would regenerate the grid, because the model memoizes on
   * the file's identity.
   */
  #file: TilesetFile;
  #maxRows: number;
  #maxColumns: number;
  /** The last non-empty window handed to the renderer. */
  #rect: WindowRect;
  /**
   * The tile size handed with it. Tracked apart from `#rect` because it changes
   * on its own: a `cellSize` or `--tile-size` change keeps the rect and must
   * still reach the renderer, which draws the window's file at this size.
   */
  #rectCell: number;
  #room: Room = { width: 0, height: 0, probe: null, observed: false };
  #frameStyle: string | null = null;
  #unwatch: () => void = () => {};
  /** Development errors raised and still true; each is raised once until it clears. */
  #reported = new Set<string>();
  #destroyed = false;

  /**
   * Appends the decoration box to `host` and draws into it. In a development
   * build an invalid placement, style or options object throws here, before any
   * element is added.
   */
  constructor(host: HTMLElement, init: TileDecorationInit) {
    const inputs: TileDecorationInputs = {
      style: init.style,
      rows: init.rows,
      columns: init.columns,
      maxRows: init.maxRows,
      maxColumns: init.maxColumns,
      anchor: init.anchor,
      edges: init.edges,
      cellSize: init.cellSize,
      options: init.options,
    };
    assertDecoration(inputs);
    this.#inputs = inputs;
    const placement = effectivePlacement(inputs);
    this.#placement = placement;
    this.#maxRows = resolvedMax(placement.rows, placement.maxRows);
    this.#maxColumns = resolvedMax(placement.columns, placement.maxColumns);
    this.#file = reshapeDecoration(inputs.style, this.#maxRows, this.#maxColumns);
    this.#rect = this.#nominal();
    this.#rectCell = this.#cell();

    const doc = host.ownerDocument;
    const el = doc.createElement("div");
    for (const [name, value] of Object.entries(decorationBox(placement))) el.setAttribute(name, value);
    const frame = doc.createElement("div");
    frame.className = "decoration-window";
    frame.setAttribute("data-tileset-window", "");
    // Marked as the package's too, so `scopeOf` walks past it to the host's section.
    frame.setAttribute(WRAPPER_ATTRIBUTE, "");
    el.append(frame);
    this.#el = el;
    this.#frame = frame;
    this.#syncProbe();
    // Attached before anything is measured, so the room is the page's and
    // `avoid` resolves in the page at once.
    host.append(el);
    try {
      // The room first, synchronously, so the frame has its size before the
      // renderer measures its render box inside it.
      this.#watch();
      const rendererInit: InternalInit = {
        file: this.#file,
        options: rendererOptions(inputs.options),
        ...(init.id !== undefined ? { id: init.id } : {}),
        [WINDOW]: { ...this.#rect, cell: this.#rectCell },
      };
      this.#renderer = new TilesetRenderer(frame, rendererInit);
    } catch (cause) {
      this.#unwatch();
      el.remove();
      throw cause;
    }
  }

  /**
   * Replaces any of the inputs; a field left out keeps its value, and an
   * optional field passed as `undefined` returns to its default. The style is
   * reshaped again only if it or a max size changed. In a development build an
   * invalid input throws here, and nothing changes.
   */
  update(next: Partial<TileDecorationInputs>): void {
    if (this.#destroyed) {
      if (DEV) throw new Error("TileDecorationRenderer: `update()` after `destroy()`.");
      return;
    }
    const was = this.#inputs;
    const now: TileDecorationInputs = {
      style: next.style ?? was.style,
      rows: next.rows ?? was.rows,
      columns: next.columns ?? was.columns,
      maxRows: "maxRows" in next ? next.maxRows : was.maxRows,
      maxColumns: "maxColumns" in next ? next.maxColumns : was.maxColumns,
      anchor: "anchor" in next ? next.anchor : was.anchor,
      edges: "edges" in next ? next.edges : was.edges,
      cellSize: "cellSize" in next ? next.cellSize : was.cellSize,
      options: "options" in next ? next.options : was.options,
    };
    // Everything that can throw runs before anything is committed, so a throw
    // leaves the old picture in the old box.
    assertDecoration(now);
    const placement = effectivePlacement(now);
    const maxRows = resolvedMax(placement.rows, placement.maxRows);
    const maxColumns = resolvedMax(placement.columns, placement.maxColumns);
    const reshaped = now.style !== was.style || maxRows !== this.#maxRows || maxColumns !== this.#maxColumns;
    const file = reshaped ? reshapeDecoration(now.style, maxRows, maxColumns) : this.#file;

    this.#inputs = now;
    this.#placement = placement;
    this.#maxRows = maxRows;
    this.#maxColumns = maxColumns;
    const box = decorationBoxStyle(placement);
    if (this.#el.getAttribute("style") !== box) this.#el.setAttribute("style", box);
    // The room was measured against the old box. Until the observer reports the
    // new one it is not layout: re-checking it would raise a zero-room error
    // for a box the host has just fixed (`columns: "fill"` to `columns: 3`).
    this.#room = { ...this.#room, observed: false };
    this.#syncProbe();
    if (reshaped) {
      // The old window may lie outside the new picture; one inside it goes in
      // with the file, before the render the two trigger.
      this.#file = file;
      this.#rect = this.#nominal();
      this.#renderer.update({ file, options: rendererOptions(now.options) });
      this.#renderer[WINDOW]({ ...this.#rect, cell: this.#rectCell });
    } else {
      this.#renderer.update({ options: rendererOptions(now.options) });
    }
    // **Watched afresh on every update, not only when the probe changes**, and
    // last, because watching lays out synchronously (`#onRoom`) and must see
    // the new file and max. Marking the room unobserved above is only half the
    // job: if the box's size does not change, no ResizeObserver entry follows
    // and the development checks would stay silent for good -- a 0-wide
    // container switched from `columns: 3` to `"fill"` would keep the old
    // message and never get the fill axis's advice. A new watch is always
    // answered: the observer's first notification for a box with any size, or
    // `RoomObserver.watch`'s one-frame read for a 0 x 0 one. Rejected: reading
    // `layoutSize` here and checking at once, which would raise for a box the
    // host is still in the middle of re-laying out.
    this.#unwatch();
    this.#watch();
  }

  /** Stops the renderer and removes the decoration box, leaving `host` as it was found. Idempotent. */
  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.#unwatch();
    this.#renderer.destroy();
    this.#el.remove();
  }

  // ------------------------------------------------------------- internals ---

  /** The window shown before any room is known: the intrinsic counts, or the max. */
  #nominal(): WindowRect {
    const i = this.#inputs;
    const rows = i.rows === "fill" ? this.#maxRows : Math.min(i.rows, this.#maxRows);
    const columns = i.columns === "fill" ? this.#maxColumns : Math.min(i.columns, this.#maxColumns);
    return windowRect(this.#maxRows, this.#maxColumns, rows, columns, this.#placement.anchor);
  }

  /**
   * Adds the probe when the tile size comes from CSS, removes it when a
   * `cellSize` is given, and keeps its fallback current. Returns whether the
   * probe element changed, i.e. whether the room must be watched afresh.
   */
  #syncProbe(): boolean {
    const wanted = this.#placement.cellSize === undefined;
    if (!wanted) {
      if (this.#probe === null) return false;
      this.#probe.remove();
      this.#probe = null;
      return true;
    }
    const style = `width: var(--tile-size, ${this.#placement.fallbackCellSize}px);`;
    if (this.#probe !== null) {
      if (this.#probe.getAttribute("style") !== style) this.#probe.setAttribute("style", style);
      return false;
    }
    const probe = this.#el.ownerDocument.createElement("div");
    probe.className = "decoration-probe";
    probe.setAttribute("data-tileset-probe", "");
    probe.setAttribute("style", style);
    this.#el.prepend(probe);
    this.#probe = probe;
    return true;
  }

  #watch(): void {
    this.#unwatch = watchRoom(this.#el, this.#probe, this.#onRoom);
  }

  readonly #onRoom = (room: Room): void => {
    if (this.#destroyed) return;
    this.#room = room;
    this.#layout();
  };

  /**
   * The tile size in px: the input, else the probe's resolved `--tile-size`,
   * else the fallback the probe carries (the file's, then the design size).
   */
  #cell(): number {
    const p = this.#placement;
    if (p.cellSize !== undefined) return p.cellSize;
    const probe = this.#room.probe;
    return probe !== null && probe > 0 ? probe : p.fallbackCellSize;
  }

  /** The window for the room as last measured: the frame's style, and the renderer's rect. */
  #layout(): void {
    const i = this.#inputs;
    const { anchor, edges } = this.#placement;
    const cell = this.#cell();
    const room = this.#room;
    const rect = windowRect(
      this.#maxRows,
      this.#maxColumns,
      visibleCount(i.rows, this.#maxRows, room.height, cell, edges),
      visibleCount(i.columns, this.#maxColumns, room.width, cell, edges),
      anchor,
    );
    const style = frameStyle(rect, cell, anchor);
    if (style !== this.#frameStyle) {
      this.#frameStyle = style;
      this.#frame.setAttribute("style", style);
    }
    if (rect.rows > 0 && rect.columns > 0 && (!sameRect(rect, this.#rect) || cell !== this.#rectCell)) {
      this.#rect = rect;
      this.#rectCell = cell;
      // Absent only during the constructor's first, synchronous read: the
      // renderer is then built with `#rect` as its initial window.
      (this.#renderer as TilesetRenderer | undefined)?.[WINDOW]({ ...rect, cell });
    }
    if (DEV) this.#devChecks();
  }

  /**
   * Development only: the zero-room and percentage errors, raised once each
   * until they clear (`raiseLater` says why not thrown here).
   *
   * Only for a measurement of real layout (`Room.observed`), and never under
   * `display: none`: a box with no layout box has no client rects, while a box
   * laid out 0 wide has one. Both cases are Block 0's (§11.1): a detached build
   * and a hidden one, neither of them the host's mistake.
   */
  #devChecks(): void {
    const room = this.#room;
    let errors: string[] = [];
    if (room.observed && this.#el.getClientRects().length > 0) {
      const i = this.#inputs;
      errors = [
        ...roomErrors("columns", i.columns, this.#maxColumns, room.width),
        ...roomErrors("rows", i.rows, this.#maxRows, room.height),
      ];
      if (this.#probe !== null) {
        const view = this.#el.ownerDocument.defaultView;
        if (view !== null) {
          const raw = view.getComputedStyle(this.#el).getPropertyValue("--tile-size");
          const tileSize = tileSizeErrors(raw, room.probe, view.CSS?.supports?.("width", raw.trim()));
          // A bad `--tile-size` explains the room too; reporting both would
          // send the developer to the container first.
          if (tileSize.length > 0) errors = tileSize;
        }
      }
    } else {
      // No check ran (not real layout yet): what was reported stands, so an
      // error that still holds is not raised a second time once it is checked.
      return;
    }
    for (const e of errors) if (!this.#reported.has(e)) raiseLater(new Error(`TileDecorationRenderer: ${e}`));
    this.#reported = new Set(errors);
  }
}
