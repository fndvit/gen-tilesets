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
  It can be dragged (Pol, Block 5b), so `avoid` can be tried anywhere; its
  place is a fraction of the container (`samplePlace`). Moving it changes
  only its inline `left`/`top`, and the package's `MutationObserver` watches
  `style` in the scope, so the mask follows with no call from here.

  **Three boxes, all outlined** (Pol, Block 5b: "we should be able to see the
  decoration container, as it is what gets affected by the anchor"). The
  container, dashed, labelled with its px on a tab; the decoration's own box,
  solid (`placementGeometry`: it differs from the container on a Count axis);
  and the anchor, a filled square in the box's corner, drawn as the strip's
  picker draws it so the two read as one control. The tiles readout sits under
  the container, out of the top bar, which then keeps one row.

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
    placementGeometry,
    placementProps,
    placementRoomErrors,
    placementTileSize,
    placementTiles,
    sampleFraction,
    samplePlace,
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
  const geometry = $derived(placementGeometry(style, preview.placement, room, cell));

  // Only once the container has been laid out at the size just applied: on
  // mount the area is measured a frame before the container takes its width,
  // and a zero-room notice would flash for a box nobody has laid out yet. A
  // container the author dragged to 0 matches its size, so the error shows.
  const measured = $derived(areaWidth > 0 && Math.abs(roomWidth - size.width) < 1);
  $effect(() => {
    preview.placementErrors = measured ? placementRoomErrors(style, preview.placement, room) : [];
  });
  $effect(() => () => {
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

  /** The sample text's own size, for keeping it inside the container. */
  let textWidth = $state(0);
  let textHeight = $state(0);
  const text = $derived<Room>({ width: textWidth, height: textHeight });
  const sampleAt = $derived(samplePlace(preview.samplePosition, text, room));

  interface TextDrag {
    pointerId: number;
    startX: number;
    startY: number;
    start: { x: number; y: number };
  }

  let textDrag: TextDrag | null = null;

  /** Moves the centre to `px`, held inside the container, and stores it as a fraction. */
  function moveText(px: { x: number; y: number }): void {
    preview.samplePosition = sampleFraction(samplePlace(sampleFraction(px, room), text, room), room);
  }

  function onTextDown(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    textDrag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, start: sampleAt };
  }

  function onTextMove(event: PointerEvent): void {
    if (textDrag === null || event.pointerId !== textDrag.pointerId) return;
    moveText({ x: textDrag.start.x + event.clientX - textDrag.startX, y: textDrag.start.y + event.clientY - textDrag.startY });
  }

  function onTextUp(event: PointerEvent): void {
    if (textDrag === null || event.pointerId !== textDrag.pointerId) return;
    (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    textDrag = null;
  }

  /** Keyboard equivalent, the handles' steps: 10 px, 100 with Shift. */
  function onTextKey(event: KeyboardEvent): void {
    const step = event.shiftKey ? 100 : 10;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (d === undefined) return;
    event.preventDefault();
    moveText({ x: sampleAt.x + d[0]!, y: sampleAt.y + d[1]! });
  }

  /**
   * The lattice covers the window that shows (`placementGeometry`), pinned to
   * the box's anchor corner. Its lines are a cell apart in px, counted from
   * that corner, so under `edges: "cut"` the cut tile's line lands where the
   * box cuts it, not a fraction of the way across.
   */
  const lattice = $derived(geometry.window);
  const latticeFrom = $derived(anchor.split("-").reverse().join(" "));

  /** The anchor mark's place: the box corner the anchor names. */
  const mark = $derived.by(() => {
    const [v, h] = anchor.split("-") as ["top" | "bottom", "left" | "right"];
    const b = geometry.box;
    return { left: h === "right" ? b.width : 0, top: v === "bottom" ? b.height : 0, h, v };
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
    <!--
      Mounted only once the area is measured: before that `clampContainer`
      gives the container 0 px, and the package's own development check could
      see a fill axis with zero room that the author never made. Not seen in
      Chromium (from the branch review, 2026-12-14); cheap to rule out.
    -->
    {#if areaWidth > 0}
      <TileDecoration
        {style}
        {...axes}
        options={{ ...options, seed: spotSeed(0, preview.reroll), avoid }}
      />
    {/if}

    {#if preview.sampleText}
      <!--
        Focusable and draggable, so it is a control: arrow keys move it, as
        they resize the container. It has no role that would say "drag", so
        its label says how.
      -->
      <div
        class="sample-text t-body"
        role="button"
        tabindex="0"
        aria-label="Sample text. Drag, or use the arrow keys, to move it."
        bind:offsetWidth={textWidth}
        bind:offsetHeight={textHeight}
        style:left="{sampleAt.x}px"
        style:top="{sampleAt.y}px"
        onpointerdown={onTextDown}
        onpointermove={onTextMove}
        onpointerup={onTextUp}
        onpointercancel={onTextUp}
        onkeydown={onTextKey}
      >Sample text. Tiles under it are cleared.</div>
    {/if}

    <!-- The decoration's own box and its anchor corner; the container's dashed edge is its outline. -->
    <div
      class="box"
      aria-hidden="true"
      style="width: {geometry.box.width}px; height: {geometry.box.height}px;"
    >
      <span class="anchor-mark {mark.v} {mark.h}"></span>
    </div>

    <span class="tab t-xs" aria-hidden="true">Container {Math.round(roomWidth)} × {Math.round(roomHeight)} px</span>
    {#if measured}
      <p class="tiles t-xs">
        <span class="swatch-solid" aria-hidden="true"></span>Decoration box ·
        {placementTiles(style, preview.placement, room, cell)}
      </p>
    {/if}

    {#if preview.showGrid && counts.columns > 0 && counts.rows > 0}
      <div
        class="lattice"
        aria-hidden="true"
        style="left: {lattice.left}px; top: {lattice.top}px; width: {lattice.width}px; height: {lattice.height}px;
               --cell: {cell}px; background-position: {latticeFrom};"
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
    /*
      Above: room for the container's label tab. Below: the handles' hit area,
      then the tiles readout under it (Block 5b moved both out of the top bar).
    */
    padding: var(--stage-tab-h) var(--handle-w) calc(var(--handle-w) + var(--stage-tab-h)) 0;
    --stage-tab-h: calc(var(--space-7) + var(--space-4));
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
    translate: -50% -50%;
    z-index: 1;
    margin: 0;
    /*
      Room around the letters: `.t-body` trims its box to cap height (9 px),
      too small to grab or to outline. The padding is also in the rect `avoid`
      clears, so the clear edge sits a little further from the words.
    */
    padding: var(--space-3) var(--space-4);
    /* One line, so a narrow container shows the text it clears rather than a column of words. */
    white-space: nowrap;
    color: var(--color-ink);
    cursor: move;
    touch-action: none;
    user-select: none;
    border-radius: var(--radius-sm);
  }

  .sample-text:hover {
    box-shadow: inset 0 0 0 var(--rule-w) var(--color-muted);
  }

  .sample-text:focus-visible {
    outline: var(--focus-w) solid var(--color-ink);
    outline-offset: var(--focus-offset);
  }

  /*
    The decoration's box: a solid hairline, so it reads apart from the dashed
    container it sits in (on a Fill axis the two edges coincide, which is the
    point: there the box is the container).
  */
  .box {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 2;
    pointer-events: none;
    box-shadow: inset 0 0 0 var(--rule-w) var(--color-ink);
  }

  /*
    The anchor: the strip picker's chosen dot, centred on the box corner it
    names, so half of it sits outside the tiles. Ringed in the paper colour so
    it shows on a dark tile as on the white ground.
  */
  .anchor-mark {
    position: absolute;
    width: 10px;
    height: 10px;
    border-radius: 1px;
    background: var(--color-ink);
    box-shadow: 0 0 0 2px var(--color-panel);
  }

  .anchor-mark.top { top: 0; }
  .anchor-mark.bottom { bottom: 0; }
  .anchor-mark.left { left: 0; }
  .anchor-mark.right { right: 0; }
  .anchor-mark.top.left { translate: -50% -50%; }
  .anchor-mark.top.right { translate: 50% -50%; }
  .anchor-mark.bottom.left { translate: -50% 50%; }
  .anchor-mark.bottom.right { translate: 50% 50%; }

  /* The container's name and size on a tab above its top-left corner, as a design tool labels a frame. */
  .tab {
    position: absolute;
    bottom: calc(100% + var(--space-2));
    left: 0;
    padding: 0 var(--space-2);
    white-space: nowrap;
    color: var(--color-muted);
  }

  /* The tiles readout, under the container, clear of the bottom handle's hit area. */
  .tiles {
    position: absolute;
    top: calc(100% + var(--handle-w));
    left: 0;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    white-space: nowrap;
    color: var(--color-ink);
  }

  .swatch-solid {
    width: 12px;
    height: 8px;
    box-shadow: inset 0 0 0 var(--rule-w) var(--color-ink);
  }

  .lattice {
    position: absolute;
    pointer-events: none;
    z-index: 2;
    background-image:
      linear-gradient(to right, var(--color-grid) var(--rule-w), transparent var(--rule-w)),
      linear-gradient(to bottom, var(--color-grid) var(--rule-w), transparent var(--rule-w));
    background-size: var(--cell) var(--cell);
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
