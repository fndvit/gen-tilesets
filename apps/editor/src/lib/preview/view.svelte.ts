/**
 * The preview's own state: its width, its backdrop, whether the grid shows, and
 * which load it previews.
 *
 * Shared by two surfaces: the top bar sets the width (presets, breakpoints)
 * and the backdrop, and `PreviewFrame` measures the column, drags the edges and
 * draws at the result. They are siblings in `App.svelte`, because the bar stays
 * put while the picture scrolls, so the state lives here rather
 * than in any one of them.
 *
 * **Transient UI state, never written to the file** (**E11**, §4.1, **E4**).
 * Session-scoped and gone on a reload, like `drafting.svelte.ts`. The arithmetic
 * is in `width.ts`, which is tested; this module only holds runes.
 */

import {
  DEFAULT_CELL,
  DEFAULT_PLACEMENT,
  DEFAULT_SAMPLE,
  FILE_CELL,
  type CellSetting,
  type Placement,
  type PlacementCell,
  type SamplePosition,
} from "./decorations.js";
import { roomFor, WHITE, widthFor, zoomFor } from "./width.js";

/** How much room the preview column has, from `PreviewFrame`'s track. */
let available = $state(0);

/** `null` means *fill the column*: a fresh editor's state, kept right by a window resize. */
let requested = $state<number | null>(null);

/**
 * The colour behind the picture, across the whole column (Pol, Stage 2).
 *
 * White is the default and stays the right one: `07` §4.5 makes the output
 * decorative, so a tileset is drawn over whatever a host page puts behind it,
 * and a tinted preview would have the author judging every tile's edge against
 * a colour no visitor gets. That is also why the control exists — a tileset for
 * a dark page cannot be judged against white either. The editor offers the
 * choice and decides nothing.
 */
let background = $state(WHITE);

/**
 * Whether the grid behind the picture is drawn. **Off by default** (improvement
 * plan, Phase 0, block 4). It was on, and a visitor's first sight of a pattern
 * was that pattern under a sheet of dashed lines: the plan's audit found "a
 * grid on a grey table" where the picture should be. The grid is a tool for
 * placing cells, so it is one press away in the preview's bar, not the first
 * thing shown. The one flag serves Page and Decorations alike.
 */
let showGrid = $state(false);

/**
 * §8.5's load preview. **Writes no field** — §8.1's fourth row is the one that
 * is not an edit, so it lives here and reaches `<Tileset>` through its `options`.
 *
 * **R12** — one value per session, held for its duration. `08` **S7** makes
 * that structural rather than disciplinary: the component draws no random
 * number at all, so a regeneration has nothing to redraw. Only the footer's
 * Fresh load button moves it, which is what makes it a *preview of another load*
 * rather than noise under every edit.
 *
 * Here rather than in `App.svelte` because three surfaces read it that are not
 * nested in one another: `<Tileset>` and its overlay, the footer's Fresh load
 * button, and the palette's measured coverage (T3), which must count the same
 * load the picture draws.
 */
let loadSalt = $state(0);

/**
 * The operations hidden from the picture (batch 02 T-02, B-012), by id.
 *
 * **Only while the editor is open** (D-02 A), like everything here: never in the
 * file, so export, undo and a reload all show every operation. Here rather than
 * in `OperationsSection` because the card toggles it while `App.svelte` and
 * Export image draw through it (`visibility.ts` `withoutHidden`). Replaced, never
 * mutated, so a reader re-runs on a toggle and on nothing else.
 */
let hidden = $state.raw<ReadonlySet<string>>(new Set());

/**
 * What the preview draws the file as: a page tileset at a width (`<Tileset>`),
 * or a decoration style at fixed shapes (`<TileDecoration>`, `decorations.ts`).
 * Page is a fresh editor's state; the rest of the decoration fields below are
 * read only in Decorations mode, and kept across a switch back and forth.
 */
let mode = $state<"page" | "decorations">("page");
/**
 * Gallery: the fixed shapes side by side. Placement: one decoration in a
 * container the author resizes, set up as a host would (decoration sizing §8).
 */
let decorationView = $state<"gallery" | "placement">("gallery");
/** CSS px per tile in the Gallery, for every spot, or Fit (`fitGallery`). */
let decorationCell = $state<CellSetting>(DEFAULT_CELL);
/**
 * The px the spots are drawn at: `decorationCell`, or what Fit chose. Written
 * by `DecorationPreview`, which alone knows the area, and read by the bar's
 * readout, as `available` is written by `PreviewFrame`.
 */
let drawnDecorationCell = $state(0);
/**
 * Placement's axes: Fill or Count, and the count. Replaced, never mutated.
 * View state, not a file default: whether an axis fills depends on where a
 * host puts the decoration (§6). The max and the anchor are the file's.
 */
let placement = $state.raw<Placement>(DEFAULT_PLACEMENT);
/**
 * Placement's tile size: the file's own (`"file"`, the default, so the style's
 * `decoration.cellSize` shows), or a px set as `--tile-size` on the container.
 * Its own setting, not the Gallery's: Fit has no meaning for a container the
 * author sizes, and File none for a gallery that must fit the area.
 */
let placementCell = $state<PlacementCell>(FILE_CELL);
/**
 * The container's size in px as the author dragged it, or `null` before the
 * first drag: then it takes a default from the area (`PlacementStage`).
 */
let container = $state.raw<{ width: number; height: number } | null>(null);
/** Whether the sample paragraph, the `avoid` target, shows. On, so `avoid` is seen at once. */
let sampleText = $state(true);
/**
 * Where the sample text sits, its centre as a fraction of the container
 * (`samplePlace`), so it keeps its place when the container is resized.
 */
let samplePosition = $state.raw<SamplePosition>(DEFAULT_SAMPLE);
/**
 * The zero-room errors Placement measured, written by `PlacementStage` (which
 * alone has the container) and read by App's notices, as
 * `drawnDecorationCell` is. The readout is drawn on the stage itself.
 */
let placementErrors = $state.raw<readonly string[]>([]);
/** How many times Reroll spots was pressed: half of each spot's seed (`spotSeed`). */
let reroll = $state(0);

const room = $derived(roomFor(available));
const width = $derived(widthFor(requested, room));
const zoom = $derived(zoomFor(width, room, available));

export const preview = {
  get available(): number {
    return available;
  },
  set available(next: number) {
    available = next;
  },

  get requested(): number | null {
    return requested;
  },
  set requested(next: number | null) {
    requested = next;
  },

  get background(): string {
    return background;
  },
  set background(next: string) {
    background = next;
  },

  get showGrid(): boolean {
    return showGrid;
  },
  set showGrid(next: boolean) {
    showGrid = next;
  },

  get loadSalt(): number {
    return loadSalt;
  },
  set loadSalt(next: number) {
    loadSalt = next;
  },

  get hidden(): ReadonlySet<string> {
    return hidden;
  },
  set hidden(next: ReadonlySet<string>) {
    hidden = next;
  },

  get mode(): "page" | "decorations" {
    return mode;
  },
  set mode(next: "page" | "decorations") {
    mode = next;
  },

  get decorationView(): "gallery" | "placement" {
    return decorationView;
  },
  set decorationView(next: "gallery" | "placement") {
    decorationView = next;
  },

  get decorationCell(): CellSetting {
    return decorationCell;
  },
  set decorationCell(next: CellSetting) {
    decorationCell = next;
  },

  get drawnDecorationCell(): number {
    return drawnDecorationCell;
  },
  set drawnDecorationCell(next: number) {
    drawnDecorationCell = next;
  },

  get placement(): Placement {
    return placement;
  },
  set placement(next: Placement) {
    placement = next;
  },

  get placementCell(): PlacementCell {
    return placementCell;
  },
  set placementCell(next: PlacementCell) {
    placementCell = next;
  },

  get container(): { width: number; height: number } | null {
    return container;
  },
  set container(next: { width: number; height: number } | null) {
    container = next;
  },

  get sampleText(): boolean {
    return sampleText;
  },
  set sampleText(next: boolean) {
    sampleText = next;
  },

  get samplePosition(): SamplePosition {
    return samplePosition;
  },
  set samplePosition(next: SamplePosition) {
    samplePosition = next;
  },

  get placementErrors(): readonly string[] {
    return placementErrors;
  },
  set placementErrors(next: readonly string[]) {
    placementErrors = next;
  },

  get reroll(): number {
    return reroll;
  },
  set reroll(next: number) {
    reroll = next;
  },

  /** The column less the handle gutters: what Fill fills. */
  get room(): number {
    return room;
  },

  /** `Wpx`. */
  get width(): number {
    return width;
  },

  /** The display zoom, at most 1. */
  get zoom(): number {
    return zoom;
  },
};
