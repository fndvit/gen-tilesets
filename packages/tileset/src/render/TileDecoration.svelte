<!--
  `<TileDecoration>` — `TileDecorationRenderer` (`./decoration.ts`) as a Svelte
  component. The decoration's reasoning — one style at many sizes, the preset,
  the box's width — lives there; this mounts it, hands it every prop change and
  destroys it on teardown, as `<Tileset>` does its renderer.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import "./tileset.css";
  import type { TilesetFile } from "../types.js";
  import { assertDecoration, decorationBox, effectivePlacement, TileDecorationRenderer } from "./decoration.js";
  import { copyOptions, type TilesetOptions } from "./options.js";
  import { setAside } from "./placeholder.js";
  import type { Anchor, Axis, Edges } from "./window.js";

  interface Props {
    /**
     * The decoration style — `TileDecorationInputs.style`: a valid file using
     * only procedural Selections, shared by every decoration on the page.
     */
    style: TilesetFile;
    /** Tiles, or `"fill"` to take the container's height — `TileDecorationInputs.rows`. */
    rows: Axis;
    /** Tiles, or `"fill"` to take the container's width — `TileDecorationInputs.columns`. */
    columns: Axis;
    /** The picture's size on each axis; required on a fill axis, here or in the style — `TileDecorationInputs.maxRows`. */
    maxRows?: number | undefined;
    maxColumns?: number | undefined;
    /** The corner the tiles grow from — `TileDecorationInputs.anchor`. */
    anchor?: Anchor | undefined;
    /** Whole tiles only, or fill the box and let its edge cut the far tile — `TileDecorationInputs.edges`. */
    edges?: Edges | undefined;
    /**
     * CSS px per tile. Left out: `--tile-size`, then the style's
     * `decoration.cellSize`, then its `layout.cellSize` — `TileDecorationInputs.cellSize`.
     */
    cellSize?: number | undefined;
    /**
     * `<Tileset>`'s options, passed straight through. **`options.seed` is what
     * makes two decorations of the same size differ** — `TileDecorationInputs`.
     */
    options?: TilesetOptions | undefined;
  }

  // No `box` prop, unlike `<Tileset>`. That exists so an editor can convert a
  // pointer event into render space (`07` §8.2); a decoration is `aria-hidden`
  // ornament that nothing points at. A host that needs the element can wrap this.
  let { style, rows, columns, maxRows, maxColumns, anchor, edges, cellSize, options }: Props = $props();

  const id = $props.id();

  let host: HTMLDivElement;
  let renderer: TileDecorationRenderer | null = null;
  let mounted = $state(false);

  // `<Tileset>`'s effects, for the same reasons: one effect that builds the
  // renderer on its first run (and again after a constructor threw) and feeds
  // it `update()` on every later one, reading `options` through `copyOptions`
  // so an edit made in place is seen; and one that only tears down. **Every key
  // is passed every time**, `undefined` included: `update()` reads a present
  // `undefined` as "back to the default", so a prop the host removes is removed.
  // The renderer keeps the reshaped file until the style or a max size changes,
  // so an options-only update does not regenerate the grid.
  $effect(() => {
    const next = { style, rows, columns, maxRows, maxColumns, anchor, edges, cellSize, options: copyOptions(options) };
    untrack(() => {
      if (renderer !== null) {
        renderer.update(next);
        return;
      }
      setAside(host);
      renderer = new TileDecorationRenderer(host, { id, ...next });
      mounted = true;
    });
  });

  $effect(() => () => {
    renderer?.destroy();
    renderer = null;
  });

  /**
   * The server's reserved space: the decoration box alone. Its size is its own
   * inline style, which depends on no measurement (`decorationBoxStyle`), so it
   * is exactly the box the renderer builds and hydration moves nothing. No
   * render box and no second reshape, as there were until Block 2. Throws an
   * invalid decoration in development, as the renderer does.
   */
  const reserved = $derived.by(() => {
    if (mounted) return null;
    const inputs = { style, rows, columns, maxRows, maxColumns, anchor, edges, cellSize, options };
    assertDecoration(inputs);
    // The same resolution of the style's `decoration` defaults as the renderer's.
    return decorationBox(effectivePlacement(inputs));
  });
</script>

<!-- The host is `<Tileset>`'s: no box of its own, and marked as the package's. -->
<div bind:this={host} data-tileset-host="" data-tileset-wrapper="" style="display: contents">
  {#if reserved !== null}
    <!-- The renderer's own decoration box, from the same record (`decorationBox`). -->
    <div {...reserved}></div>
  {/if}
</div>
