<!--
  `<TileDecoration>` in a container you resize. Each axis is a count of tiles
  or `"fill"`; a fill axis shows as many tiles as the container gives room for,
  up to its max, from one picture generated at the max size (the window,
  `render/window.ts`). Drag the width and watch tiles appear and disappear on
  the side away from the anchor while the ones on screen stay put. The readout's
  counts come from the package's own `visibleCount` (`./decoration-story.ts`).
-->
<script lang="ts">
  import { loadTilesetFile, ANCHORS, EDGES, type Anchor, type Edges } from "@vit-foundation/gen-tilesets";
  import { prefixedProvider } from "@vit-foundation/gen-tilesets/render";
  import TileDecoration from "@vit-foundation/gen-tilesets/TileDecoration.svelte";
  import raw from "../fixtures/basic.json";
  import { axisOf, shownCount, type AxisMode } from "./decoration-story.js";

  const style = loadTilesetFile(raw, "fixtures/basic.json");
  const provider = prefixedProvider(import.meta.env.BASE_URL);

  let rowMode = $state<AxisMode>("count");
  let columnMode = $state<AxisMode>("fill");
  let rows = $state(2);
  let columns = $state(3);
  let maxRows = $state(6);
  let maxColumns = $state(12);
  let anchor = $state<Anchor>("top-left");
  let edges = $state<Edges>("whole");
  let cellSize = $state(40);
  let width = $state(300);
  let height = $state(160);
  let seed = $state("corner-1");
  // The stage as laid out: `max-width: 100%` makes it narrower than `width` in a
  // narrow column, and the decoration counts the room it really has.
  let stageWidth = $state(0);
  let stageHeight = $state(0);

  const rowAxis = $derived(axisOf(rowMode, rows));
  const columnAxis = $derived(axisOf(columnMode, columns));
  const shownColumns = $derived(shownCount(columnAxis, maxColumns, stageWidth, cellSize, edges, true));
  const shownRows = $derived(shownCount(rowAxis, maxRows, stageHeight, cellSize, edges, false));
</script>

<div class="not-content">
  <div class="controls">
    <fieldset>
      <legend>columns</legend>
      <select bind:value={columnMode}><option value="count">Count</option><option value="fill">Fill</option></select>
      {#if columnMode === "count"}
        <input type="number" min="1" max="12" bind:value={columns} aria-label="columns" />
      {:else}
        <label>max <input type="number" min="1" max="64" bind:value={maxColumns} /></label>
      {/if}
    </fieldset>
    <fieldset>
      <legend>rows</legend>
      <select bind:value={rowMode}><option value="count">Count</option><option value="fill">Fill</option></select>
      {#if rowMode === "count"}
        <input type="number" min="1" max="8" bind:value={rows} aria-label="rows" />
      {:else}
        <label>max <input type="number" min="1" max="64" bind:value={maxRows} /></label>
      {/if}
    </fieldset>
    <label>anchor <select bind:value={anchor}>{#each ANCHORS as a (a)}<option value={a}>{a}</option>{/each}</select></label>
    <label>edges <select bind:value={edges}>{#each EDGES as e (e)}<option value={e}>{e}</option>{/each}</select></label>
    <label>cellSize <input type="number" min="8" max="120" bind:value={cellSize} /></label>
    <label>seed <input bind:value={seed} /></label>
  </div>
  <div class="controls">
    <label>container width <input type="range" min="0" max="640" bind:value={width} /> {width}px</label>
    {#if rowMode === "fill"}
      <label>container height <input type="range" min="0" max="400" bind:value={height} /> {height}px</label>
    {/if}
  </div>

  <p class="note">Shows {shownColumns} × {shownRows} tiles{edges === "cut" ? ", the far ones cut by the box" : ""}.</p>
  <div class="stage" bind:clientWidth={stageWidth} bind:clientHeight={stageHeight} style:width="{width}px" style:height={rowMode === "fill" ? `${height}px` : null}>
    <TileDecoration
      {style}
      rows={rowAxis}
      columns={columnAxis}
      maxRows={rowMode === "fill" ? maxRows : undefined}
      maxColumns={columnMode === "fill" ? maxColumns : undefined}
      {anchor}
      {edges}
      {cellSize}
      options={{ seed, provider }}
    />
  </div>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.25rem; font-size: 0.875rem; margin-bottom: 0.5rem; }
  .controls input[type="number"] { width: 4.5rem; }
  fieldset { display: flex; gap: 0.5rem; align-items: center; border: 1px solid var(--sl-color-gray-5); padding: 0.25rem 0.5rem; margin: 0; }
  legend { font-size: 0.75rem; padding: 0 0.25rem; }
  .note { font-size: 0.8rem; color: var(--sl-color-gray-3); }
  .stage { outline: 1px dashed var(--sl-color-gray-4); max-width: 100%; }
</style>
