<!--
  The Placement view's stage (decoration sizing §8): one `<TileDecoration>` in
  a container the author resizes, set up as a host would set it up. The strip
  above (`PlacementStrip`) says how; this draws it, measures it and says what it
  measured.

  **The container is the host's element.** Its width is always the author's;
  its height is the author's only on a fill rows axis. On a count axis the
  decoration has an intrinsic height (`rows × cell`), and a container height
  there would be a box the decoration overflows, which no host would write
  (§5's "I have my own size"). A fixed Cell px is set here as `--tile-size`,
  the way a host's own CSS would set it; File sets nothing, so the style's
  `decoration.cellSize` is what shows.

  **Handles, not the page frame's.** `PreviewFrame`'s handles are centred on a
  viewport and move both edges; this box grows from its top-left like an
  element in a page column, so its handles are on the right, the bottom (fill
  rows only) and the corner. Pointer capture, arrow keys and step sizes are
  `PreviewFrame`'s. It may be dragged to 0: that is how the author reaches the
  zero-room error, which App shows as a notice (`placementRoomErrors`).

  **The readout and the error use the package's own rules** (`visibleCount`,
  `roomErrors`, Pol 2026-11-25), so neither can disagree with the picture.

  **Sample text** is the `avoid` target: the selector resolves in the
  container, the section the decoration sits in (`RESPONSIVE-HOSTING.md` §8.2),
  so the tiles under it clear, whole, and the edge `avoid` makes is visible.

  Grid on: the box's cell lattice over the drawn window, pinned to the anchor
  corner as the package pins its frame (`frameStyle`).
-->
<script lang="ts">
  import type { TilesetFile } from "@vit-foundation/gen-tilesets";
  import TileDecoration from "@vit-foundation/gen-tilesets/TileDecoration.svelte";
  import type { TilesetOptions } from "@vit-foundation/gen-tilesets/render";
  import {
    clampContainer,
    defaultContainer,
    FILE_CELL,
    placementCounts,
    placementProps,
    placementReadout,
    placementRoomErrors,
    placementTileSize,
    spotSeed,
    type Room,
  } from "./decorations.js";
  import { preview } from "./view.svelte.js";

  interface Props {
    style: TilesetFile;
    options: Omit<TilesetOptions, "seed">;
  }

  let { style, options }: Props = $props();

  /** The room the container may take: the stage's. */
  let areaWidth = $state(0);
  let areaHeight = $state(0);
  /** The container as laid out: the room the decoration actually gets. */
  let roomWidth = $state(0);
  let roomHeight = $state(0);

  const area = $derived<Room>({ width: areaWidth, height: areaHeight });
  const cell = $derived(placementTileSize(style, preview.placementCell));
  const fillRows = $derived(preview.placement.rows.mode === "fill");

  /** The author's size, or the default until the first drag; held inside the area either way. */
  const size = $derived(clampContainer(preview.container ?? defaultContainer(area, cell), area));

  const axes = $derived(placementProps(style, preview.placement));
  const room = $derived<Room>({ width: roomWidth, height: roomHeight });
  const counts = $derived(placementCounts(style, preview.placement, room, cell));
  const anchor = $derived(style.decoration?.anchor ?? "top-left");

  // Only once the container has been laid out at the size just applied: on
  // mount the area is measured a frame before the container takes its width,
  // and a zero-room notice would flash for a box nobody has laid out yet. A
  // container the author dragged to 0 matches its size, so the error shows.
  $effect(() => {
    const measured = areaWidth > 0 && Math.abs(roomWidth - size.width) < 1;
    preview.placementReadout = measured ? placementReadout(style, preview.placement, room, cell) : "";
    preview.placementErrors = measured ? placementRoomErrors(style, preview.placement, room) : [];
  });
  $effect(() => () => {
    preview.placementReadout = "";
    preview.placementErrors = [];
  });

  const avoid = $derived(preview.sampleText ? { targets: ".sample-text", padding: 4 } : undefined);

  interface Drag {
    pointerId: number;
    startX: number;
    startY: number;
    start: Room;
    /** Which sizes the handle moves. */
    x: boolean;
    y: boolean;
  }

  let drag: Drag | null = null;

  function resize(next: Room): void {
    preview.container = clampContainer(next, area);
  }

  function onPointerDown(event: PointerEvent, x: boolean, y: boolean): void {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    drag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, start: size, x, y };
  }

  function onPointerMove(event: PointerEvent): void {
    if (drag === null || event.pointerId !== drag.pointerId) return;
    resize({
      width: drag.start.width + (drag.x ? event.clientX - drag.startX : 0),
      height: drag.start.height + (drag.y ? event.clientY - drag.startY : 0),
    });
  }

  function onPointerUp(event: PointerEvent): void {
    if (drag === null || event.pointerId !== drag.pointerId) return;
    (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    drag = null;
  }

  /** Keyboard equivalent, `PreviewFrame`'s steps: 10 px, 100 with Shift. */
  function onKeyDown(event: KeyboardEvent, x: boolean, y: boolean): void {
    const step = event.shiftKey ? 100 : 10;
    const d = { dx: 0, dy: 0 };
    if (x && event.key === "ArrowRight") d.dx = step;
    else if (x && event.key === "ArrowLeft") d.dx = -step;
    else if (y && event.key === "ArrowDown") d.dy = step;
    else if (y && event.key === "ArrowUp") d.dy = -step;
    else return;
    event.preventDefault();
    resize({ width: size.width + d.dx, height: size.height + d.dy });
  }

  /**
   * The lattice's place in the container: over the drawn window, which the
   * package pins to the anchor corner of the **decoration box**, not of the
   * container. On a count axis the box is `n × cell` (capped by the room) and
   * sits at the container's start, so a right anchor's window ends at the
   * box's right edge, not the container's.
   */
  const lattice = $derived.by(() => {
    const [v, h] = anchor.split("-") as ["top" | "bottom", "left" | "right"];
    const p = preview.placement;
    const boxW = p.columns.mode === "fill" ? roomWidth : Math.min(p.columns.count * cell, roomWidth);
    const boxH = p.rows.mode === "fill" ? roomHeight : p.rows.count * cell;
    const w = counts.columns * cell;
    const hgt = counts.rows * cell;
    return { left: h === "right" ? boxW - w : 0, top: v === "bottom" ? boxH - hgt : 0, width: w, height: hgt };
  });
</script>

<div class="stage">
  <div class="room" bind:clientWidth={areaWidth} bind:clientHeight={areaHeight}>
  <div
    class="container"
    bind:clientWidth={roomWidth}
    bind:clientHeight={roomHeight}
    style:width="{size.width}px"
    style:height={fillRows ? `${size.height}px` : null}
    style:--tile-size={preview.placementCell === FILE_CELL ? null : `${preview.placementCell}px`}
  >
    <TileDecoration
      {style}
      {...axes}
      options={{ ...options, seed: spotSeed(0, preview.reroll), avoid }}
    />

    {#if preview.sampleText}
      <p class="sample-text t-body">Sample text. Tiles under it are cleared.</p>
    {/if}

    {#if preview.showGrid && counts.columns > 0 && counts.rows > 0}
      <div
        class="lattice"
        aria-hidden="true"
        style="left: {lattice.left}px; top: {lattice.top}px; width: {lattice.width}px; height: {lattice.height}px;
               --columns: {counts.columns}; --rows: {counts.rows};"
      ></div>
    {/if}

    <button
      type="button"
      class="handle right"
      aria-label="Container width. Arrow keys resize."
      onpointerdown={(e) => onPointerDown(e, true, false)}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
      onkeydown={(e) => onKeyDown(e, true, false)}
    ><span class="mark" aria-hidden="true"></span></button>
    {#if fillRows}
      <button
        type="button"
        class="handle bottom"
        aria-label="Container height. Arrow keys resize."
        onpointerdown={(e) => onPointerDown(e, false, true)}
        onpointermove={onPointerMove}
        onpointerup={onPointerUp}
        onpointercancel={onPointerUp}
        onkeydown={(e) => onKeyDown(e, false, true)}
      ><span class="mark" aria-hidden="true"></span></button>
      <button
        type="button"
        class="handle corner"
        aria-label="Container size. Arrow keys resize."
        onpointerdown={(e) => onPointerDown(e, true, true)}
        onpointermove={onPointerMove}
        onpointerup={onPointerUp}
        onpointercancel={onPointerUp}
        onkeydown={(e) => onKeyDown(e, true, true)}
      ><span class="mark" aria-hidden="true"></span></button>
    {/if}
  </div>
  </div>
</div>

<style>
  /*
    Out of the flow over the preview area, as the Gallery's Fit layer is
    (`DecorationPreview`): the container's height must never feed the area it
    is clamped to, or a tall container would grow the room that allows it. It
    keeps a gutter for the handles' hit areas, which lie outside the container.
  */
  .stage {
    position: absolute;
    inset: 0;
    display: flex;
    min-width: 0;
    min-height: 0;
    padding: 0 var(--handle-w) var(--handle-w) 0;
  }

  /* The room the container may take, measured inside the gutter (`clientWidth` would count padding). */
  .room {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    /*
      From the top, not centred: the container grows from its top-left like an
      element in a page column. Centred, a bottom drag would move the bottom
      edge by half the pointer's travel and the handle would slip off it.
    */
    justify-content: flex-start;
  }

  /*
    The host's element. Its edge is an outline, not a border, so the size the
    decoration measures is exactly the size the author dragged (a border would
    be inside `clientWidth`'s reach on one side and not the other).
  */
  .container {
    position: relative;
    flex: none;
    max-width: 100%;
    outline: var(--rule-w) dashed var(--color-muted);
  }

  .sample-text {
    position: absolute;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    z-index: 1;
    margin: 0;
    /* One line, so a narrow container shows the text it clears rather than a column of words. */
    white-space: nowrap;
    color: var(--color-ink);
  }

  .lattice {
    position: absolute;
    pointer-events: none;
    z-index: 2;
    background-image:
      linear-gradient(to right, var(--color-grid) var(--rule-w), transparent var(--rule-w)),
      linear-gradient(to bottom, var(--color-grid) var(--rule-w), transparent var(--rule-w));
    background-size: calc(100% / var(--columns)) calc(100% / var(--rows));
    box-shadow: inset 0 0 0 var(--rule-w) var(--color-grid);
    opacity: 0.6;
  }

  /*
    Hit areas wholly outside the box, as `PreviewFrame`'s are, so a handle never
    covers a tile. The mark is an ink square at the middle of the edge (or the
    corner), the shape Figma's handle ends in; hover and focus double it.
  */
  .handle {
    position: absolute;
    z-index: 3;
    padding: 0;
    border: 0;
    background: none;
    touch-action: none;
    --mark-size: var(--handle-square);
  }

  .handle.right {
    top: 0;
    bottom: 0;
    left: 100%;
    width: var(--handle-w);
    cursor: ew-resize;
  }

  .handle.bottom {
    left: 0;
    right: 0;
    top: 100%;
    height: var(--handle-w);
    cursor: ns-resize;
  }

  .handle.corner {
    left: 100%;
    top: 100%;
    width: var(--handle-w);
    height: var(--handle-w);
    cursor: nwse-resize;
  }

  .handle:hover,
  .handle:focus-visible {
    --mark-size: calc(2 * var(--handle-square));
  }

  .handle:active .mark {
    background: var(--color-muted);
  }

  .mark {
    position: absolute;
    width: var(--mark-size);
    height: var(--mark-size);
    background: var(--color-ink);
    pointer-events: none;
  }

  .handle.right .mark {
    left: 0;
    top: 50%;
    translate: -50% -50%;
  }

  .handle.bottom .mark {
    top: 0;
    left: 50%;
    translate: -50% -50%;
  }

  .handle.corner .mark {
    left: 0;
    top: 0;
    translate: -50% -50%;
  }
</style>
